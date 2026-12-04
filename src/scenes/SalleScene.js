import * as THREE from 'three';
import { HAUTEUR_YEUX, preparerPiece, creerControlesPiece, garderDansPiece, eclairerPiece, libererScene } from './objets/piece.js';

import { INVENTIONS } from '../inventions/liste.js';
import { ouvrirDock, fermerDock } from '../defis/dock.js';

const URL_HDRI = '/assets/hdri/qwantani_dusk_2_puresky_1k.hdr';
const URL_PIEDESTAL = '/assets/models/salles/piedestal.glb';
const HAUTEUR_PIEDESTAL = 1.0;
const HAUTEUR_MAX_INVENTION = 1.0; // mètres, sauf hauteurMax indiqué dans liste.js
const LARGEUR_MAX_INVENTION = 0.9;
const DECALAGE_CERCLE = Math.PI / 5; // aucun socle pile entre la caméra et le centre

/** Cartel de musée « année · titre » (papier ivoire, filet sépia), toujours tourné vers la caméra. */
function etiquette(inv) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 220;
  const ctx = c.getContext('2d');
  // Papier ivoire légèrement dégradé
  const fond = ctx.createLinearGradient(0, 0, 0, 220);
  fond.addColorStop(0, '#f8f1e0');
  fond.addColorStop(1, '#ebe0c6');
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, 1024, 220);
  // Double filet sépia, comme un cartel encadré
  ctx.strokeStyle = '#6b4f2e';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1004, 200);
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, 976, 172);
  ctx.textAlign = 'center';
  // Année en petites capitales espacées, filet doré dessous
  ctx.fillStyle = '#8a6a2f';
  ctx.font = '600 52px Georgia, serif';
  ctx.letterSpacing = '8px';
  ctx.fillText(String(inv.annee), 512, 86);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#b8892c';
  ctx.fillRect(452, 104, 120, 3);
  // Titre en italique encre sombre
  ctx.fillStyle = '#2b2118';
  ctx.font = 'italic 46px Georgia, serif';
  ctx.fillText(inv.nom, 512, 164, 950);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false }));
  sprite.name = 'etiquette';
  sprite.scale.set(1.0, 220 / 1024, 1);
  return sprite;
}

// Modules des inventions (src/inventions/<id>.js), chargés à la demande.
const MODULES = import.meta.glob('../inventions/*.js');

/** Inventions d'une salle : celles dont l'année tombe dans la période de la salle. */
export const inventionsDeLaSalle = (salle) => INVENTIONS.filter((i) => i.annee >= salle.debut && i.annee <= salle.fin);

/**
 * Une salle d'époque (salle1 … salle4) : le modèle de la pièce, caméra à hauteur d'yeux,
 * OrbitControls bornés à l'intérieur. Bouton « Retour » (HTML) vers le hall.
 * La salle est libérée quand on la quitte (main.js la recrée au besoin).
 */
export class SalleScene {
  ui = 'salle'; // calque HTML partagé par les 4 salles

  static async creer(ctx, salle) {
    const [gltf, gltfPiedestal, ciel, inventions] = await Promise.all([
      ctx.ressources.glb(salle.piece.url),
      ctx.ressources.glb(URL_PIEDESTAL),
      ctx.ressources.hdri(URL_HDRI).catch(() => null),
      Promise.all(
        inventionsDeLaSalle(salle).map(async (inv) => {
          const module = await MODULES[`../inventions/${inv.id}.js`]();
          const objet = module[inv.fonction]();
          if (objet.userData.chargement) await objet.userData.chargement;
          return { inv, objet, animer: module.animer };
        }),
      ),
    ]);
    const scene = new SalleScene(ctx, salle, gltf, ciel);
    scene.exposer(inventions, gltfPiedestal);
    return scene;
  }

  constructor(ctx, salle, gltf, ciel) {
    this.temps = 0;
    this.exposees = [];
    this.ctx = ctx;
    this.salle = salle;
    this.nom = `salle${salle.numero}`;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x15120f);
    this.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 200);

    const { boite, volume } = preparerPiece(gltf.scene, salle.piece.echelle);
    this.scene.add(gltf.scene);
    this.boite = boite;
    this.volume = volume;
    eclairerPiece(this.scene, boite, ciel ? ctx.ressources.environnement(ciel) : null);

    const profondeur = boite.max.z - boite.min.z;
    this.controles = creerControlesPiece(this.camera, ctx.renderer.domElement, {
      minDistance: 0.8,
      maxDistance: Math.max(1.5, Math.min(profondeur * 0.45, 6)),
    });
    // Position de départ de la caméra (près d'un bout de la pièce, tournée vers le centre).
    this.hauteurYeux = Math.min(HAUTEUR_YEUX, this.volume.max.y - 0.1);
    this.zCamera = Math.min(this.controles.maxDistance * 0.9, this.volume.max.z);
    // Salle longue avec cercle élargi : la caméra part du fond pour voir toute l'ellipse.
    if (salle.piece.cercle) {
      this.controles.maxDistance = Math.min(this.volume.max.z, 6);
      this.zCamera = this.volume.max.z;
    }
  }

  /**
   * Pose chaque invention sur un piédestal romain ; les piédestaux forment un cercle autour
   * du centre de la salle, tous tournés vers le centre. L'invention est mise à l'échelle
   * (au plus 1 m de haut, 0,9 m de large) et posée sur le dessus, avec son étiquette au-dessus.
   */
  exposer(inventions, gltfPiedestal) {
    const demiLargeur = Math.min(this.volume.max.x, this.volume.max.z);
    const rayon = Math.max(1.4, Math.min(3.5, demiLargeur * 0.6));
    // Les salles longues peuvent élargir le cercle en ellipse (rx en largeur, rz en longueur).
    const rx = this.salle.piece.cercle?.rx ?? rayon;
    const rz = this.salle.piece.cercle?.rz ?? rayon;
    inventions.forEach(({ inv, objet, animer }, i) => {
      const a = DECALAGE_CERCLE + (i / inventions.length) * Math.PI * 2;
      const support = new THREE.Group();
      support.name = `invention-${inv.id}`;
      support.position.set(Math.sin(a) * rx, 0, Math.cos(a) * rz);
      support.rotation.y = Math.atan2(-support.position.x, -support.position.z); // tourné vers le centre de la salle

      const piedestal = gltfPiedestal.scene.clone(true);
      let b = new THREE.Box3().setFromObject(piedestal);
      piedestal.scale.multiplyScalar(HAUTEUR_PIEDESTAL / (b.max.y - b.min.y));
      piedestal.updateMatrixWorld(true);
      b = new THREE.Box3().setFromObject(piedestal);
      const cp = b.getCenter(new THREE.Vector3());
      piedestal.position.x -= cp.x;
      piedestal.position.y -= b.min.y;
      piedestal.position.z -= cp.z;
      support.add(piedestal);

      b = new THREE.Box3().setFromObject(objet);
      const t = b.getSize(new THREE.Vector3());
      const echelle = Math.min(1, (inv.hauteurMax ?? HAUTEUR_MAX_INVENTION) / t.y, (inv.largeurMax ?? LARGEUR_MAX_INVENTION) / Math.max(t.x, t.z));
      objet.scale.multiplyScalar(echelle);
      objet.updateMatrixWorld(true);
      b = new THREE.Box3().setFromObject(objet);
      const co = b.getCenter(new THREE.Vector3());
      objet.position.x -= co.x;
      objet.position.z -= co.z;
      objet.position.y += HAUTEUR_PIEDESTAL - b.min.y; // posée sur le dessus du piédestal
      support.add(objet);

      const e = etiquette(inv);
      e.position.y = HAUTEUR_PIEDESTAL + (b.max.y - b.min.y) + 0.25; // juste au-dessus de l'invention
      support.add(e);

      this.scene.add(support);
      this.exposees.push({ inv, objet, animer, support });
    });
  }

  /** Caméra à hauteur d'yeux, près d'un bout de la pièce, tournée vers son centre. */
  #placerCamera() {
    const cible = new THREE.Vector3(0, this.hauteurYeux - 0.3, 0);
    this.camera.position.set(0, this.hauteurYeux, this.zCamera);
    this.camera.lookAt(cible);
    this.controles.target.copy(cible);
    this.controles.update();
  }

  /** Support (piédestal + invention) touché par le rayon, ou null. */
  #toucher(raycaster) {
    const supports = this.exposees.map((e) => e.support);
    const t = raycaster.intersectObjects(supports, true)[0];
    if (!t) return null;
    let o = t.object;
    while (o && !supports.includes(o)) o = o.parent;
    return this.exposees.find((e) => e.support === o) ?? null;
  }

  survol(raycaster) {
    return !this.transition && this.#toucher(raycaster) !== null;
  }

  clic(raycaster) {
    if (this.transition) return;
    const e = this.#toucher(raycaster);
    if (e && e !== this.focus) this.concentrer(e);
  }

  /** Glissement de caméra (position et cible) en `duree` secondes. */
  #glisser(position, cible, duree, fin) {
    this.controles.enabled = false;
    this.transition = { t: 0, duree, dePos: this.camera.position.clone(), deCible: this.controles.target.clone(), position, cible, fin };
  }

  /** Se concentre sur une invention : la caméra vient devant elle, le terminal du musée s'ouvre. */
  concentrer(e) {
    this.focus = e;
    const centre = new THREE.Vector3();
    new THREE.Box3().setFromObject(e.objet).getCenter(centre);
    const versCentre = new THREE.Vector3(-e.support.position.x, 0, -e.support.position.z).normalize();
    const position = centre.clone().addScaledVector(versCentre, 1.7);
    position.y = centre.y + 0.25;
    this.volume.clampPoint(position, position);
    this.#glisser(position, centre, 0.9, () => {
      this.controles.minDistance = 0.6;
      this.controles.maxDistance = 3;
    });
    this.boutonInventions.hidden = false;
    ouvrirDock(e.inv, this.salle, { surRetour: () => this.sortirFocus() });
  }

  /** Revient à la vue de toutes les inventions. */
  sortirFocus() {
    if (!this.focus) return;
    this.focus = null;
    fermerDock();
    this.boutonInventions.hidden = true;
    this.controles.minDistance = this.distancesDepart.min;
    this.controles.maxDistance = this.distancesDepart.max;
    this.#glisser(new THREE.Vector3(0, this.hauteurYeux, this.zCamera), new THREE.Vector3(0, this.hauteurYeux - 0.3, 0), 0.9);
  }

  entrer() {
    this.boutonInventions = document.querySelector('#retour-inventions');
    this.boutonInventions.hidden = true;
    this.surBoutonInventions = () => this.sortirFocus();
    this.boutonInventions.addEventListener('click', this.surBoutonInventions);
    this.distancesDepart = { min: this.controles.minDistance, max: this.controles.maxDistance };
    document.querySelector('#ui-salle h1').textContent = `Salle ${this.salle.numero} · ${this.salle.nom}`;
    document.querySelector('#ui-salle .propos').textContent = `${this.salle.debut} – ${this.salle.fin} · ${this.salle.nature}`;
    this.#placerCamera();
    this.controles.enabled = true;
  }

  quitter() {
    this.controles.enabled = false;
    this.focus = null;
    fermerDock();
    this.boutonInventions?.removeEventListener('click', this.surBoutonInventions);
    if (this.boutonInventions) this.boutonInventions.hidden = true;
  }

  redimensionner() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  update(dt) {
    this.temps += dt;
    for (const { objet, animer } of this.exposees) animer?.(objet, this.temps);
    if (this.transition) {
      const tr = this.transition;
      tr.t = Math.min(1, tr.t + dt / tr.duree);
      const k = tr.t < 0.5 ? 4 * tr.t ** 3 : 1 - (-2 * tr.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(tr.dePos, tr.position, k);
      this.controles.target.lerpVectors(tr.deCible, tr.cible, k);
      this.camera.lookAt(this.controles.target);
      if (tr.t >= 1) {
        this.transition = null;
        tr.fin?.();
        this.controles.enabled = true;
      }
      return;
    }
    this.controles.update(dt);
    garderDansPiece(this.camera, this.controles, this.volume);
  }

  /** Libère la salle ; le modèle (repositionné au chargement) est retiré du cache pour être rechargé proprement. */
  liberer() {
    this.controles.dispose();
    libererScene(this.scene);
    this.ctx.ressources.oublier(this.salle.piece.url);
  }
}
