// Rung & Riddle's hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and
// writes /output/dossier.json with the vendored make.fun dossier library,
// so the gate scorer can check the entry exactly as it was built.
//
// Run it locally first, outside the grader, with MAKEFUN_OUTPUT_DIR:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// It exits 0 and leaves out/dossier.json, out/game/ and out/screenshots/.
// Inside the grader the same run writes to /output instead.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

// The gate's own caps, as the kit's gate.json states them: the dossier
// text is capped at 160 KiB, at most 4 screenshots of 256 KiB each, and
// game/ holds at most 993 entries and 48 MiB in all.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shotCount = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length
    : 0;
  console.log(`dossier.json written (${dossier.length} bytes, ${shotCount} screenshots) to ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    for (const line of listRefusals(outDir)) console.error(`  ${line}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// Every refusal buildDossier would make of the copied tree, one line
// each, so a failed local run names all of them at once instead of
// stopping at the first. It reads only directory listings, file sizes
// and the first eight bytes of each screenshot.
function listRefusals(root) {
  const found = [];
  const fmt = (n) => n.toLocaleString('en-US');
  const gameRoot = join(root, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = -1;
  const walk = (dir, rel) => {
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${rel || 'game/'} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) found.push(`dossier cap: game/${path} is a path over 1000 bytes`);
      const full = join(gameRoot, path);
      let stat;
      try {
        stat = lstatSync(full);
      } catch {
        found.push(`dossier: game/${path} cannot be read`);
        continue;
      }
      if (stat.isDirectory()) walk(full, path);
      else if (stat.isFile()) {
        bytes += stat.size;
        if (path === 'index.html') indexBytes = stat.size;
      } else {
        found.push(`dossier: game/${path} is a symbolic link or special file`);
      }
    }
  };
  if (!existsSync(gameRoot)) found.push('dossier: game/ is missing or not a directory');
  else walk(gameRoot, '');
  if (entries > 993) found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max 48 MiB)`);
  if (indexBytes === -1) found.push('dossier: game/index.html is missing');
  else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${fmt(indexBytes)} bytes (max 1 MiB)`);
  const shotsRoot = join(root, 'screenshots');
  if (!existsSync(shotsRoot)) {
    found.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const names = readdirSync(shotsRoot, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) found.push('dossier: screenshots/ holds no image');
    if (names.length > 4) found.push(`dossier cap: screenshots/ has ${names.length} files (max 4)`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
      }
      const full = join(shotsRoot, name);
      const size = lstatSync(full).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max 256 KiB)`);
      const head = readFileSync(full).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}
