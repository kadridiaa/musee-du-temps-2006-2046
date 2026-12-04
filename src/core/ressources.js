import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Cartes disponibles pour chaque texture ambientCG téléchargée.
const TEXTURES = {
  Plaster001: ['Color', 'NormalGL', 'Roughness'],
  Marble012: ['Color', 'NormalGL', 'Roughness'],
  WoodFloor051: ['Color', 'NormalGL', 'Roughness'],
  Concrete034: ['Color', 'NormalGL', 'Roughness'],
  MetalPlates006: ['Color', 'NormalGL', 'Roughness', 'Metalness'],
  Terrazzo013: ['Color', 'NormalGL', 'Roughness'],
};
const PROPRIETE = { Color: 'map', NormalGL: 'normalMap', Roughness: 'roughnessMap', Metalness: 'metalnessMap' };

/**
 * Chemins « /assets/... » écrits dans le code → préfixés par la base du site
 * (ex. /musee-du-temps-2006-2046/ sur GitHub Pages). Sans effet en local (base « / »).
 */
const BASE = import.meta.env.BASE_URL;
export const versUrlDuSite = (url) => (BASE !== '/' && url.startsWith('/') && !url.startsWith(BASE) ? BASE + url.slice(1) : url);
// Aussi pour les chargeurs créés ailleurs (souvenirs, inventions) avec le gestionnaire par défaut.
THREE.DefaultLoadingManager.setURLModifier(versUrlDuSite);

/** Chargement et cache de tous les assets (modèles, HDRI, textures). */
export function creerRessources(renderer) {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier(versUrlDuSite);
  const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const hdr = new HDRLoader(manager);
  const textures = new THREE.TextureLoader(manager);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const cache = new Map();
  const anisotropie = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // Progression en octets des gros fichiers (modèles, HDRI) pour l'écran de chargement.
  const octets = new Map();
  const abonnes = new Set();
  const signaler = () => {
    let charge = 0;
    let total = 0;
    for (const f of octets.values()) {
      charge += f.charge;
      total += f.total;
    }
    const pourcent = total ? Math.round((100 * charge) / total) : 0;
    for (const cb of abonnes) cb(pourcent);
  };
  const suivre = (loader, url) =>
    new Promise((resolve, reject) => {
      octets.set(url, { charge: 0, total: 1 });
      loader.load(
        url,
        (resultat) => {
          const f = octets.get(url);
          f.charge = f.total;
          signaler();
          resolve(resultat);
        },
        (evt) => {
          if (!evt.lengthComputable) return;
          octets.set(url, { charge: evt.loaded, total: evt.total });
          signaler();
        },
        reject,
      );
    });

  const memo = (cle, fabrique) => {
    if (!cache.has(cle)) cache.set(cle, fabrique());
    return cache.get(cle);
  };

  return {
    manager,

    /** Abonnement au pourcentage de chargement global (0 → 100). */
    surProgression(cb) {
      abonnes.add(cb);
      return () => abonnes.delete(cb);
    },

    glb: (url) => memo(`glb:${url}`, () => suivre(gltf, url)),

    /** Retire un modèle du cache (ex. scène libérée qui avait modifié ses modèles) : il sera rechargé. */
    oublier: (url) => cache.delete(`glb:${url}`),

    hdri: (url) =>
      memo(`hdri:${url}`, async () => {
        const tex = await suivre(hdr, url);
        tex.mapping = THREE.EquirectangularReflectionMapping;
        return tex;
      }),

    /** Environnement pré-filtré (reflets PBR) à partir d'un HDRI équirectangulaire. */
    environnement: (equirect) => memo(`env:${equirect.uuid}`, () => pmrem.fromEquirectangular(equirect).texture),

    /** Matériau PBR ambientCG, avec répétition de texture. */
    materiau: (nom, { repetition = [1, 1], ...options } = {}) =>
      memo(`mat:${nom}:${repetition}:${JSON.stringify(options)}`, () => {
        const cartes = TEXTURES[nom];
        if (!cartes) throw new Error(`Texture inconnue : ${nom}`);
        const mat = new THREE.MeshStandardMaterial({ ...options });
        for (const carte of cartes) {
          const base = memo(`tex:${nom}:${carte}`, async () => {
            const t = await textures.loadAsync(`/assets/textures/${nom}/${nom}_1K-JPG_${carte}.jpg`);
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = anisotropie;
            if (carte === 'Color') t.colorSpace = THREE.SRGBColorSpace;
            return t;
          });
          base.then((t) => {
            const copie = t.clone(); // partage l'image, répétition propre à ce matériau
            copie.repeat.set(...repetition);
            mat[PROPRIETE[carte]] = copie;
            mat.needsUpdate = true;
          }, console.error);
        }
        if (cartes.includes('Metalness')) mat.metalness = 1;
        return mat;
      }),
  };
}
