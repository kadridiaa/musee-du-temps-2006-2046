#!/usr/bin/env node
// Télécharge les assets du manifeste dans public/assets et génère CREDITS.md.
// Usage : node scripts/fetch-assets.mjs [--only=id1,id2] [--skip-optional] [--force]
// Node 18+ (fetch natif). Pour les textures ambientCG : npm i -D adm-zip
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UA = { 'User-Agent': 'NuitInfo2026-MuseeTemporel/1.0' }; // Poly Haven demande un User-Agent identifiable
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const only = args.only ? new Set(args.only.split(',')) : null;

const manifest = JSON.parse(await readFile(join(ROOT, 'assets.manifest.json'), 'utf8'));
const OUT = join(ROOT, manifest.outDir);
const credits = [];
const manual = [];
const report = [];

const exists = p => access(p).then(() => true, () => false);
const mb = n => (n / 1048576).toFixed(2) + ' Mo';

async function download(url, dest) {
  if (!args.force && await exists(dest)) return 0;
  const res = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} sur ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return buf.length;
}

async function getJSON(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`${res.status} sur ${url}`);
  return res.json();
}

async function github(a) {
  const size = await download(a.url, join(OUT, a.dest));
  credits.push({ title: a.name, author: a.author, license: a.license, link: a.url });
  return size;
}

async function polyhavenModel(a) {
  const [files, info] = await Promise.all([
    getJSON(`https://api.polyhaven.com/files/${a.id}`),
    getJSON(`https://api.polyhaven.com/info/${a.id}`),
  ]);
  const g = files.gltf?.[a.res] ?? files.gltf?.['1k'];
  if (!g) throw new Error(`pas de glTF ${a.res} pour ${a.id}`);
  const base = join(OUT, a.dest, a.id);
  let total = await download(g.gltf.url, join(base, `${a.id}.gltf`));
  for (const [rel, f] of Object.entries(g.gltf.include ?? {})) total += await download(f.url, join(base, rel));
  const authors = Object.keys(info.authors ?? {}).join(', ');
  credits.push({ title: info.name, author: authors, license: 'CC0', link: `https://polyhaven.com/a/${a.id}` });
  report.push(`  ${a.id}: ${info.polycount ?? '?'} polygones`);
  return total;
}

async function polyhavenHdri(a) {
  const [files, info] = await Promise.all([
    getJSON(`https://api.polyhaven.com/files/${a.id}`),
    getJSON(`https://api.polyhaven.com/info/${a.id}`),
  ]);
  const h = files.hdri?.[a.res]?.hdr;
  if (!h) throw new Error(`pas de HDR ${a.res} pour ${a.id}`);
  const size = await download(h.url, join(OUT, a.dest, `${a.id}_${a.res}.hdr`));
  credits.push({ title: info.name, author: Object.keys(info.authors ?? {}).join(', '), license: 'CC0', link: `https://polyhaven.com/a/${a.id}` });
  return size;
}

async function ambientcg(a) {
  let AdmZip;
  try { AdmZip = (await import('adm-zip')).default; }
  catch { throw new Error('installe adm-zip : npm i -D adm-zip'); }
  const dir = join(OUT, a.dest, a.id);
  if (!args.force && await exists(dir)) return 0;
  let url = `https://ambientcg.com/get?file=${a.id}_${a.res}.zip`;
  let res = await fetch(url, { headers: UA });
  if (!res.ok && a.res !== '2K-JPG') { // repli en 2K si le 1K n'existe pas
    url = `https://ambientcg.com/get?file=${a.id}_2K-JPG.zip`;
    res = await fetch(url, { headers: UA });
  }
  if (!res.ok) throw new Error(`${res.status} sur ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const zip = new AdmZip(buf);
  await mkdir(dir, { recursive: true });
  let kept = 0;
  for (const e of zip.getEntries()) {
    // on garde seulement les maps utiles au web (pas de displacement/EXR/preview)
    if (/_(Color|NormalGL|Roughness|Metalness|AmbientOcclusion)\.jpg$/i.test(e.entryName)) {
      await writeFile(join(dir, e.entryName.split('/').pop()), e.getData());
      kept += e.header.size;
    }
  }
  credits.push({ title: a.id, author: 'ambientCG (Lennart Demes)', license: 'CC0', link: `https://ambientcg.com/view?id=${a.id}` });
  return kept;
}

const handlers = { github, 'polyhaven-model': polyhavenModel, 'polyhaven-hdri': polyhavenHdri, ambientcg };

let grand = 0;
for (const a of manifest.assets) {
  if (only && !only.has(a.id)) continue;
  if (a.optional && args['skip-optional'] !== undefined) continue;
  if (a.type === 'manual') {
    manual.push(a);
    if (a.license !== 'CC0' && a.license !== 'Domaine public') credits.push({ title: a.name ?? a.id, author: a.author, license: a.license, link: a.page });
    continue;
  }
  try {
    const n = await handlers[a.type](a);
    grand += n;
    console.log(`✔ ${a.id.padEnd(32)} ${n ? mb(n) : '(déjà là)'}`);
  } catch (e) {
    console.error(`✘ ${a.id}: ${e.message}`);
  }
}

console.log(`\nTotal téléchargé : ${mb(grand)}`);
if (report.length) console.log('\nPolygones Poly Haven :\n' + report.join('\n'));
if (manual.length) {
  console.log('\nÀ télécharger à la main (zip derrière un bouton ou login) :');
  for (const a of manual) console.log(`  - ${a.id}: ${a.download ?? a.page}${a.note ? '  → ' + a.note : ''}`);
}

// Photos des souvenirs (Wikimedia Commons), lues dans src/data/souvenirs.js.
const { SOUVENIRS_CIEL } = await import('../src/data/souvenirs.js');
const photos = SOUVENIRS_CIEL.filter(s => s.credit);

const lines = ['# Crédits des assets 3D', '', '| Titre | Auteur | Licence | Lien |', '|---|---|---|---|',
  ...credits.map(c => `| ${c.title} | ${c.author} | ${c.license} | ${c.link} |`), '',
  'Les assets CC0 ne demandent pas de crédit, on les liste quand même par politesse.', '',
  '## Photos des souvenirs (Wikimedia Commons)', '',
  'Images réduites à 512 px et légèrement teintées sépia dans le musée.', '',
  '| Souvenir | Fichier | Auteur | Licence | Source |', '|---|---|---|---|---|',
  ...photos.map(s => `| ${s.annee} · ${s.titre} | public/assets/souvenirs/${s.fichier} | ${s.credit.auteur} | ${s.credit.licence} | ${s.credit.lien} |`)];
await writeFile(join(ROOT, 'CREDITS.md'), lines.join('\n'));
console.log('\nCREDITS.md généré.');
