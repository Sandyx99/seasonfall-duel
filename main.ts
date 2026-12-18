// Seasonfall Duel — hand-in program.
// Copies the playable game and its screenshots to the output directory and
// writes the dossier the judge reads, using the kit's own library unchanged.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The caps this competition publishes: 160 KiB of source text in the dossier,
// at most 4 screenshots of at most 256 KiB each.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
};

function handInSeasonfallDuel(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(here, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outputDir, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Seasonfall Duel handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
}

handInSeasonfallDuel();
