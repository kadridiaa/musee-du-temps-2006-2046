import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RGBShiftShader } from 'three/addons/shaders/RGBShiftShader.js';

const DUREE_GLITCH = 0.2;
const prochainGlitch = () => 8 + Math.random() * 7; // toutes les 8 à 15 s

/**
 * Post-traitement de l'accueil :
 * - bloom sélectif : une première passe ne rend que les éléments lumineux
 *   (le reste en noir pour garder l'occlusion), puis on l'additionne à l'image normale ;
 * - glitch rare : décalage RVB de 0.003 pendant 0.2 s.
 */
export function creerEffets(renderer, scene, camera, { opaques, caches, ciel, glitchActif }) {
  const largeur = innerWidth;
  const hauteur = innerHeight;

  const passeBloom = new EffectComposer(renderer);
  passeBloom.renderToScreen = false;
  passeBloom.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(largeur / 2, hauteur / 2), 0.25, 0.4, 0.55); // léger, seuil haut
  passeBloom.addPass(bloom);

  const melange = new ShaderPass(
    new THREE.ShaderMaterial({
      uniforms: { baseTexture: { value: null }, bloomTexture: { value: passeBloom.renderTarget2.texture } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D baseTexture;
        uniform sampler2D bloomTexture;
        varying vec2 vUv;
        void main() { gl_FragColor = texture2D(baseTexture, vUv) + texture2D(bloomTexture, vUv); }
      `,
    }),
    'baseTexture',
  );
  melange.needsSwap = true;

  const decalageRVB = new ShaderPass(RGBShiftShader);
  decalageRVB.uniforms.amount.value = 0.003;
  decalageRVB.enabled = false;

  const final = new EffectComposer(renderer);
  final.addPass(new RenderPass(scene, camera));
  final.addPass(melange);
  final.addPass(decalageRVB);
  final.addPass(new OutputPass());

  // Meshes à rendre en noir pendant la passe de bloom.
  const noir = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const assombris = [];
  for (const o of opaques) o.traverse((m) => (m.isMesh || m.isInstancedMesh) && assombris.push(m));
  const originaux = new Map();

  let attente = prochainGlitch();
  let resteGlitch = 0;

  return {
    update(dt) {
      if (!glitchActif) return;
      if (resteGlitch > 0) {
        resteGlitch -= dt;
        if (resteGlitch <= 0) {
          decalageRVB.enabled = false;
          ciel.sauter(false);
          attente = prochainGlitch();
        }
        return;
      }
      attente -= dt;
      if (attente <= 0) {
        resteGlitch = DUREE_GLITCH;
        decalageRVB.uniforms.angle.value = Math.random() * Math.PI * 2;
        decalageRVB.enabled = true;
        ciel.sauter(true);
      }
    },

    rendre() {
      // 1. Passe de bloom : seuls les éléments lumineux restent visibles.
      const brouillard = scene.fog;
      scene.fog = null;
      for (const m of assombris) {
        originaux.set(m, m.material);
        m.material = noir;
      }
      for (const o of caches) o.visible = false;
      ciel.passeBloom(true);
      passeBloom.render();
      ciel.passeBloom(false);
      for (const o of caches) o.visible = true;
      for (const [m, mat] of originaux) m.material = mat;
      originaux.clear();
      scene.fog = brouillard;

      // 2. Image normale + bloom, glitch éventuel, puis tone mapping.
      final.render();
    },

    /** Libère les cibles de rendu des deux composeurs. */
    liberer() {
      passeBloom.dispose();
      final.dispose();
      noir.dispose();
    },

    redimensionner() {
      passeBloom.setPixelRatio(renderer.getPixelRatio());
      final.setPixelRatio(renderer.getPixelRatio());
      passeBloom.setSize(innerWidth, innerHeight);
      final.setSize(innerWidth, innerHeight);
      bloom.resolution.set(innerWidth / 2, innerHeight / 2);
    },
  };
}
