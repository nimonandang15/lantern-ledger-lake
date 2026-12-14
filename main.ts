// Lantern Ledger Lake — hand-in program for the make.fun fishing bounty.
// The game itself is the static site under game/ (index.html plus plain ES
// modules, no build step, no network). This program copies game/ and
// screenshots/ beside it into the output directory and writes dossier.json
// with the vendored make.fun library, so the judge reads exactly the files
// that were played and photographed. Outside the grader, the environment
// variable MAKEFUN_OUTPUT_DIR stands in for the output directory:
//   MAKEFUN_OUTPUT_DIR=/tmp/lantern-out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored so a local run refuses exactly what the
// grader would refuse: dossier text, screenshot count and size, and the
// game tree's file count, total bytes, and longest path.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(folderName: string): void {
  const source = join(repoRoot, folderName);
  const destination = join(outputDir, folderName);
  mkdirSync(destination, { recursive: true });
  if (existsSync(source)) {
    cpSync(source, destination, { recursive: true });
  }
}

function handInTheLake(): void {
  // Fail loudly and early if the game page is missing, rather than
  // handing in an empty lake with a dossier nobody can play.
  const gamePage = join(repoRoot, 'game', 'index.html');
  if (!existsSync(gamePage)) {
    console.error(`main.ts: ${gamePage} is missing; build the game before handing it in.`);
    process.exitCode = 1;
    return;
  }
  mkdirSync(outputDir, { recursive: true });
  copyTreeIntoOutput('game');
  copyTreeIntoOutput('screenshots');
  try {
    const dossierText = buildDossier(outputDir, scorerCaps);
    writeFileSync(join(outputDir, 'dossier.json'), dossierText);
    console.log(`Lantern Ledger Lake handed in: dossier.json (${dossierText.length} chars) in ${outputDir}`);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  }
}

handInTheLake();
