import { DatabaseSync } from 'node:sqlite';
import { copyFileSync, existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';

/**
 * @typedef {Object} RestoreResult
 * @property {'ok' | 'error'} status
 * @property {string} [restoredFrom]
 * @property {string} [targetDbPath]
 * @property {string} [safetyBackupPath]
 * @property {string} [integrity]
 * @property {string} timestamp
 * @property {string} [error]
 */

/**
 * Restores the SQLite database from a backup file with pre-restore safety snapshot
 * @param {{ backupFile?: string, targetDbPath?: string }} [options]
 * @returns {RestoreResult}
 */
export function performRestore(options = {}) {
  const targetDbPath = path.resolve(options.targetDbPath || process.env.DATABASE_PATH || './data/fashionkart.sqlite');
  const backupDir = path.join(path.dirname(targetDbPath), 'backups');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  let backupFilePath = options.backupFile;
  if (!backupFilePath) {
    if (!existsSync(backupDir)) {
      return { status: 'error', timestamp, error: `Backup directory not found at ${backupDir}` };
    }
    const backupFiles = readdirSync(backupDir)
      .filter(f => f.startsWith('fashionkart-backup-') && f.endsWith('.sqlite'))
      .map(f => {
        const full = path.join(backupDir, f);
        return { file: f, path: full, mtime: statSync(full).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);

    if (backupFiles.length === 0) {
      return { status: 'error', timestamp, error: 'No backups found to restore from' };
    }
    backupFilePath = backupFiles[0].path;
  } else {
    backupFilePath = path.resolve(backupFilePath);
  }

  if (!existsSync(backupFilePath)) {
    return { status: 'error', timestamp, error: `Backup file does not exist: ${backupFilePath}` };
  }

  try {
    // 1. Verify backup file integrity first
    const testDb = new DatabaseSync(backupFilePath);
    const integrityRow = testDb.prepare('PRAGMA integrity_check;').get();
    testDb.close();

    const integrity = integrityRow?.integrity_check || 'unknown';
    if (integrity !== 'ok') {
      throw new Error(`Backup file failed integrity check: ${integrity}`);
    }

    // 2. Safety copy of current active database if it exists
    let safetyBackupPath;
    if (existsSync(targetDbPath)) {
      safetyBackupPath = path.join(path.dirname(targetDbPath), `safety-pre-restore-${timestamp}.sqlite`);
      copyFileSync(targetDbPath, safetyBackupPath);
    }

    // 3. Remove stale WAL and SHM files to ensure clean state
    const walFile = `${targetDbPath}-wal`;
    const shmFile = `${targetDbPath}-shm`;
    if (existsSync(walFile)) unlinkSync(walFile);
    if (existsSync(shmFile)) unlinkSync(shmFile);

    // 4. Copy backup to target
    copyFileSync(backupFilePath, targetDbPath);

    return {
      status: 'ok',
      restoredFrom: backupFilePath,
      targetDbPath,
      safetyBackupPath,
      integrity,
      timestamp,
    };
  } catch (err) {
    return {
      status: 'error',
      timestamp,
      error: err?.message || String(err),
    };
  }
}

// CLI execution
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('restore-db.mjs')) {
  const fileArg = process.argv[2];
  const result = performRestore({ backupFile: fileArg });
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'ok') process.exit(1);
}
