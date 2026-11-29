// Ember Clash — make.fun entry program (Node 22, standard library only).
// Copies game/ and screenshots/ from beside this file into /output
// (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's gate: at most 4 screenshots of 256 KiB, a
// game/ of at most 993 entries and 48 MiB, paths under 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function listTree(dir: string, prefix: string, outList: string[]): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const rel = prefix ? prefix + '/' + name : name;
    const st = statSync(path);
    if (st.isDirectory()) listTree(path, rel, outList);
    else outList.push(rel);
  }
}

function main(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }

  try {
    writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    const lines: string[] = ['main.ts: no dossier.json written: ' + err.message];
    const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')) : [];
    if (shots.length > 4) lines.push('  screenshots/: ' + shots.length + ' files (max 4)');
    for (const name of shots) {
      const bytes = statSync(join(out, 'screenshots', name)).size;
      if (bytes > 262144) lines.push('  screenshots/' + name + ' is ' + bytes + ' bytes (max 262144)');
    }
    const gameFiles: string[] = [];
    listTree(join(out, 'game'), '', gameFiles);
    if (gameFiles.length > 993) lines.push('  game/: ' + gameFiles.length + ' entries (max 993)');
    console.error(lines.join('\n'));
    process.exitCode = 1;
    return;
  }

  const gameFiles: string[] = [];
  listTree(join(out, 'game'), '', gameFiles);
  console.log('main.ts: wrote ' + out + ' (game/' + gameFiles.length + ' files, '
    + readdirSync(join(out, 'screenshots')).length + ' screenshots, dossier.json)');
}

main();
