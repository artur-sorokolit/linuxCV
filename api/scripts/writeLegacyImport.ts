import { writeFile } from 'node:fs/promises';
import { toImportStatements } from './legacyImport/importStatements';
import { readLegacyData } from './legacyImport/readLegacyData';

const USAGE =
  'Usage: LEGACY_DATABASE_URL=<postgres url> tsx scripts/writeLegacyImport.ts <out.sql>';

const [outputPath] = process.argv.slice(2);
const connectionString = process.env.LEGACY_DATABASE_URL;

if (!outputPath || !connectionString) {
  throw new Error(USAGE);
}

const data = await readLegacyData(connectionString);
await writeFile(outputPath, `${toImportStatements(data).join('\n')}\n`);

console.log({
  event: 'legacy_import.written',
  outputPath,
  ...Object.fromEntries(Object.entries(data).map(([table, rows]) => [table, rows.length])),
});
