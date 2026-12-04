import * as THREE from 'three';

function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function canvas(l, h) {
  const c = document.createElement('canvas');
  c.width = l;
  c.height = h;
  return [c, c.getContext('2d')];
}

/** Petit générateur pseudo-aléatoire déterministe (mêmes toiles à chaque visite). */
function aleatoire(graine) {
  let s = graine * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** Toile abstraite aux couleurs d'une salle, en attendant les vraies œuvres. */
export function toileAbstraite(couleur, graine) {
  const [c, ctx] = canvas(256, 192);
  const rnd = aleatoire(graine);
  const base = new THREE.Color(couleur);
  const fonce = base.clone().multiplyScalar(0.35);
  const g = ctx.createLinearGradient(0, 0, 256, 192);
  g.addColorStop(0, `#${fonce.getHexString()}`);
  g.addColorStop(1, `#${base.getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 192);
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 0.25 + rnd() * 0.4;
    ctx.fillStyle = rnd() > 0.5 ? '#fff8e7' : `#${fonce.getHexString()}`;
    ctx.beginPath();
    ctx.arc(rnd() * 256, rnd() * 192, 15 + rnd() * 45, 0, Math.PI * 2);
    ctx.fill();
  }
  return texture(c);
}

/** Face d'un cube d'époque : numéro, nom, période, réel ou imaginé. */
export function faceSalle(salle) {
  const [c, ctx] = canvas(512, 512);
  const base = new THREE.Color(salle.couleur);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, `#${base.clone().multiplyScalar(0.55).getHexString()}`);
  g.addColorStop(1, `#${base.clone().multiplyScalar(0.18).getHexString()}`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,248,231,0.7)';
  ctx.lineWidth = 10;
  ctx.strokeRect(22, 22, 468, 468);

  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'center';
  ctx.font = '600 44px Georgia, serif';
  ctx.fillText(`SALLE ${salle.numero}`, 256, 120);
  ctx.font = 'italic 58px Georgia, serif';
  ctx.fillText(salle.nom, 256, 260, 440);
  ctx.font = '40px Georgia, serif';
  ctx.fillText(`${salle.debut} – ${salle.fin}`, 256, 345);
  ctx.font = '600 30px system-ui, sans-serif';
  ctx.fillStyle = salle.nature === 'réel' ? '#ffe2a8' : '#d7c4ff';
  ctx.fillText(salle.nature.toUpperCase(), 256, 430);
  return texture(c);
}
