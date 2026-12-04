#!/usr/bin/env node
// Télécharge les images des souvenirs réels depuis Wikimedia Commons (licences libres uniquement),
// les réduit à 1024 px de large et les enregistre en WebP dans public/assets/souvenirs/.
// Usage : node scripts/fetch-souvenirs.mjs [--force]
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SOUVENIRS_CIEL } from '../src/data/souvenirs.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public/assets/souvenirs');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = { 'User-Agent': 'MuseeDuTemps-NuitInfo/1.0 (student project)' };
const force = process.argv.includes('--force');

// Licences acceptées : CC0, CC BY, CC BY-SA, domaine public.
const LIBRE = /^(CC0|CC BY(-SA)? [\d.]+( [A-Z]+)?|Public domain|PD.*)$/i;
const texte = (html) => (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const existe = (p) => access(p).then(() => true, () => false);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Appel à l'API Commons, avec attente et nouvelles tentatives si elle limite le débit. */
async function api(url) {
  for (let essai = 0; essai < 5; essai++) {
    if (essai) await pause(3000 * essai);
    const rep = await fetch(url, { headers: UA });
    if (rep.ok && rep.headers.get('content-type')?.includes('json')) return rep.json();
  }
  throw new Error("l'API Commons refuse les requêtes (trop de requêtes), relancer plus tard");
}

await mkdir(OUT, { recursive: true });
const rapport = [];

for (const s of SOUVENIRS_CIEL.filter((x) => x.reel && x.commons)) {
  const dest = join(OUT, s.fichier);
  await pause(1200); // politesse envers Wikimedia
  try {
    const url = `${API}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1024&titles=${encodeURIComponent(s.commons)}`;
    const page = Object.values((await api(url)).query.pages)[0];
    const info = page.imageinfo?.[0];
    if (!info) throw new Error('fichier introuvable sur Commons');
    const licence = info.extmetadata?.LicenseShortName?.value ?? '?';
    if (!LIBRE.test(licence)) throw new Error(`licence refusée : ${licence}`);
    const credit = { auteur: texte(info.extmetadata?.Artist?.value), licence, lien: info.descriptionurl };

    if (force || !(await existe(dest))) {
      // Commons renvoie parfois une page d'erreur HTML (miniature en cours de génération) : on réessaie.
      let brut;
      for (let essai = 0; essai < 4 && !brut; essai++) {
        if (essai) await new Promise((r) => setTimeout(r, 2000 * essai));
        const rep = await fetch(info.thumburl, { headers: UA });
        if (rep.ok && rep.headers.get('content-type')?.startsWith('image/')) brut = Buffer.from(await rep.arrayBuffer());
      }
      if (!brut) throw new Error('miniature indisponible, relancer plus tard');
      const webp = await sharp(brut).resize({ width: 1024, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      await writeFile(dest, webp);
      rapport.push(`✔ ${s.fichier.padEnd(20)} ${(webp.length / 1024).toFixed(0)} Ko  ${licence}  ${credit.auteur}`);
    } else {
      rapport.push(`· ${s.fichier.padEnd(20)} (déjà là)  ${licence}  ${credit.auteur}`);
    }
    rapport.push(`    ${JSON.stringify(credit)}`);
  } catch (e) {
    rapport.push(`✘ ${s.fichier}: ${e.message}`);
  }
}
console.log(rapport.join('\n'));
