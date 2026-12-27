import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const outputDir = path.join(root, 'src/generated');
const clientDir = path.join(root, 'admin-client');

const { outputFiles } = await build({
  entryPoints: ['applications.ts', 'claude.ts'].map((entry) => path.join(clientDir, entry)),
  outdir: clientDir,
  bundle: true,
  minify: true,
  write: false,
  format: 'esm',
  target: 'es2023',
});

const assets = outputFiles.map((file) => ({
  name: path.basename(file.path),
  kind: file.path.endsWith('.css') ? 'css' : 'js',
  content: file.text,
}));

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  path.join(outputDir, 'adminAssets.ts'),
  [
    'export interface AdminAsset {',
    '  name: string;',
    "  kind: 'js' | 'css';",
    '  content: string;',
    '}',
    '',
    `export const ADMIN_ASSETS: readonly AdminAsset[] = ${JSON.stringify(assets, null, 2)};`,
    '',
  ].join('\n')
);
