// main.ts — program penyerahan entry "Sepak Senja" (make.fun).
// Menyalin game/ dan screenshots/ dari repo ke /output (atau MAKEFUN_OUTPUT_DIR),
// lalu menulis /output/dossier.json. Node 22, standard library saja, deterministik.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

function copyTree(name: string): void {
  const src = join(repoRoot, name);
  const dest = join(outDir, name);
  if (!existsSync(src)) throw new Error(`main.ts: ${name}/ tidak ditemukan di repo`);
  cpSync(src, dest, { recursive: true });
}

// Bersihkan output lama agar dua kali jalan menghasilkan byte yang identik.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

// Dossier: byte untuk byte sama dengan yang ditulis buildDossier dari game/ + screenshots/.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
