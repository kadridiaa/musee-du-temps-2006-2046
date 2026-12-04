import * as THREE from 'three';
import { facteurAutorise } from './zones.js';

const MOIS = ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
const NB_TEXTURES = 8;
const MAX_PAGES = 2;
const alea = (min, max) => min + Math.random() * (max - min);

/** Petite page de calendrier papier avec une date entre 2006 et 2046. */
function texturePage() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 150;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6efe0';
  ctx.fillRect(0, 0, 128, 150);
  ctx.fillStyle = '#a8432f';
  ctx.fillRect(0, 0, 128, 34);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff6ea';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText(MOIS[Math.floor(Math.random() * 12)], 64, 25);
  ctx.fillStyle = '#2c2218';
  ctx.font = '600 64px Georgia, serif';
  ctx.fillText(String(1 + Math.floor(Math.random() * 28)), 64, 104);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(String(2006 + Math.floor(Math.random() * 41)), 64, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Quelques pages de calendrier s'envolent lentement depuis les bords du parvis et disparaissent
 * en haut. Elles s'effacent dans les zones interdites (façade, titre, bouton, horloge).
 */
export function creerCalendrier({ taille, vitesse }) {
  const groupe = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1, 150 / 128);
  const textures = Array.from({ length: NB_TEXTURES }, texturePage);
  const echelle = taille.x * 0.03;
  const hauteurMax = taille.y * 2.6;
  const pages = [];
  let attente = alea(3, 6);

  function lancer() {
    const mat = new THREE.MeshBasicMaterial({
      map: textures[Math.floor(Math.random() * NB_TEXTURES)],
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.setScalar(echelle);
    // Départ au bord du parvis, sur les côtés (jamais devant la façade).
    const cote = Math.random() < 0.5 ? -1 : 1;
    mesh.position.set(cote * alea(taille.x * 0.56, taille.x * 0.7), 0.2, alea(taille.z * 0.05, taille.z * 0.4));
    groupe.add(mesh);
    pages.push({ mesh, graine: Math.random() * 10, montee: hauteurMax / alea(16, 24), autorise: 0 });
  }

  return {
    groupe,
    update(dt, temps, camera, zones) {
      const c = new THREE.Vector3();
      attente -= dt * vitesse;
      if (attente <= 0 && pages.length < MAX_PAGES) {
        lancer();
        attente = alea(8, 12);
      }
      for (let i = pages.length - 1; i >= 0; i--) {
        const page = pages[i];
        const { mesh, graine, montee } = page;
        mesh.position.y += montee * dt * vitesse;
        mesh.position.x += Math.sin(temps * 0.6 + graine) * dt * vitesse * 0.4;
        mesh.rotation.set(Math.sin(temps * 1.3 + graine) * 0.6, temps * 0.5 + graine, Math.sin(temps * 0.9 + graine) * 0.4);
        const h = mesh.position.y / hauteurMax;
        c.copy(mesh.position).project(camera);
        const rayon = (echelle / camera.position.distanceTo(mesh.position)) * 1.5;
        const rect = { x0: c.x - rayon, x1: c.x + rayon, y0: c.y - rayon, y1: c.y + rayon };
        page.autorise = THREE.MathUtils.damp(page.autorise, facteurAutorise(rect, zones, 0.05), 5, dt);
        mesh.material.opacity = Math.min(1, h * 8) * (1 - THREE.MathUtils.smoothstep(h, 0.6, 1)) * 0.9 * page.autorise;
        mesh.visible = mesh.material.opacity > 0.01;
        if (h >= 1) {
          groupe.remove(mesh);
          mesh.material.dispose();
          pages.splice(i, 1);
        }
      }
    },
  };
}
