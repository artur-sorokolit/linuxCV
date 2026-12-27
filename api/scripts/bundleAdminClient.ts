import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const outputDir = path.join(root, 'src/generated');
const clientDir = path.join(root, 'admin-client');
const outputs = path.join(clientDir, 'bundled');

const { outputFiles, metafile } = await build({
  absWorkingDir: clientDir,
  entryPoints: ['admin.css', 'applications.ts', 'claude.ts', 'sessions.ts'],
  outdir: outputs,
  entryNames: '[name]-[hash]',
  assetNames: '[name]-[hash]',
  publicPath: '/assets',
  loader: { '.woff2': 'file' },
  bundle: true,
  minify: true,
  write: false,
  metafile: true,
  format: 'esm',
  target: 'es2023',
});

const assets = outputFiles.map((file) => ({
  name: path.basename(file.path),
  kind: path.extname(file.path).slice(1),
  base64: Buffer.from(file.contents).toString('base64'),
}));

const bundles = Object.fromEntries(
  Object.entries(metafile.outputs).flatMap(([file, { entryPoint, cssBundle }]) =>
    entryPoint
      ? [
          [
            path.parse(entryPoint).name,
            [file, cssBundle].flatMap((output) => (output ? [path.basename(output)] : [])),
          ],
        ]
      : []
  )
);

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  path.join(outputDir, 'adminAssets.ts'),
  [
    'export interface AdminAsset {',
    '  name: string;',
    "  kind: 'js' | 'css' | 'woff2';",
    '  base64: string;',
    '}',
    '',
    `export const ADMIN_ASSETS: readonly AdminAsset[] = ${JSON.stringify(assets, null, 2)};`,
    '',
    `export const ADMIN_BUNDLES = ${JSON.stringify(bundles, null, 2)};`,
    '',
  ].join('\n')
);
