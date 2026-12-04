#!/usr/bin/env node
// Télécharge les images des souvenirs réels depuis Wikimedia Commons (licences libres uniquement),
// les réduit à 512 px de large et les enregistre en WebP dans public/assets/souvenirs/.
// Usage : node scripts/fetch-souvenirs.mjs [--force]
import { mkdir, writeFile, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SOUVENIRS } from '../src/data/souvenirs.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public/assets/souvenirs');
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = { 'User-Agent': 'MuseeDuTemps-NuitInfo/1.0 (student project)' };
const force = process.argv.includes('--force');

// Licences acceptées : CC0, CC BY, CC BY-SA, domaine public.
const LIBRE = /^(CC0|CC BY(-SA)? [\d.]+( [A-Z]+)?|Public domain|PD.*)$/i;
const texte = (html) => (html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const existe = (p) => access(p).then(() => true, () => false);

await mkdir(OUT, { recursive: true });
const rapport = [];

for (const s of SOUVENIRS.filter((x) => x.reel && x.commons)) {
  const dest = join(OUT, s.fichier);
  try {
    const url = `${API}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=512&titles=${encodeURIComponent(s.commons)}`;
    const page = Object.values((await (await fetch(url, { headers: UA })).json()).query.pages)[0];
    const info = page.imageinfo?.[0];
    if (!info) throw new Error('fichier introuvable sur Commons');
    const licence = info.extmetadata?.LicenseShortName?.value ?? '?';
    if (!LIBRE.test(licence)) throw new Error(`licence refusée : ${licence}`);
    const credit = { auteur: texte(info.extmetadata?.Artist?.value), licence, lien: info.descriptionurl };

    if (force || !(await existe(dest))) {
      const brut = Buffer.from(await (await fetch(info.thumburl, { headers: UA })).arrayBuffer());
      const webp = await sharp(brut).resize({ width: 512, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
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
