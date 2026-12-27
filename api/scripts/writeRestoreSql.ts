import { readFileSync, writeFileSync } from 'node:fs';
import { databaseSnapshotSchema } from '../src/backup/databaseSnapshot';
import { restoreSql } from '../src/backup/restoreSql';

const [backupFile, sqlFile] = process.argv.slice(2);

if (!backupFile || !sqlFile) {
  throw new Error('Usage: npm run backup:sql -- <backup.json> <restore.sql>');
}

const snapshot = databaseSnapshotSchema.parse(JSON.parse(readFileSync(backupFile, 'utf8')));
writeFileSync(
  sqlFile,
  restoreSql(snapshot)
    .map((statement) => `${statement};\n`)
    .join('')
);
