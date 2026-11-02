import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import path from 'node:path';

/**
 * @typedef {Object} BackupResult
 * @property {'ok' | 'error'} status
 * @property {string} [backupPath]
 * @property {number} [sizeBytes]
 * @property {string} [integrity]
 * @property {string} timestamp
 * @property {number} [rotatedCount]
 * @property {string} [error]
 */

/**
 * Performs an atomic online backup of the SQLite database using VACUUM INTO
 * @param {{ dbPath?: string, backupDir?: string, maxBackups?: number }} [options]
 * @returns {BackupResult}
 */
export function performBackup(options = {}) {
  const sourceDbPath = path.resolve(options.dbPath || process.env.DATABASE_PATH || './data/fashionkart.sqlite');
  const backupDir = path.resolve(options.backupDir || path.join(path.dirname(sourceDbPath), 'backups'));
  const maxBackups = options.maxBackups ?? 7;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  if (!existsSync(sourceDbPath)) {
    return {
      status: 'error',
      timestamp,
      error: `Source database not found at ${sourceDbPath}`,
    };
  }

  mkdirSync(backupDir, { recursive: true });
  const backupFileName = `fashionkart-backup-${timestamp}.sqlite`;
  const backupPath = path.join(backupDir, backupFileName);

  try {
    // Open source database and run VACUUM INTO for consistent point-in-time snapshot
    const db = new DatabaseSync(sourceDbPath);
    const escapedTarget = backupPath.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escapedTarget}';`);
    db.close();

    // Verify integrity of the backup file
    const backupDb = new DatabaseSync(backupPath);
    const integrityRow = backupDb.prepare('PRAGMA integrity_check;').get();
    backupDb.close();

    const integrity = integrityRow?.integrity_check || 'unknown';
    if (integrity !== 'ok') {
      throw new Error(`Backup integrity check failed: ${integrity}`);
    }

    const stat = statSync(backupPath);

    // Rotate old backups
    let rotatedCount = 0;
    const backupFiles = readdirSync(backupDir)
      .filter(f => f.startsWith('fashionkart-backup-') && f.endsWith('.sqlite'))
      .map(f => {
        const fullPath = path.join(backupDir, f);
        return { file: f, path: fullPath, mtime: statSync(fullPath).mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime); // newest first

    if (backupFiles.length > maxBackups) {
      const filesToDelete = backupFiles.slice(maxBackups);
      for (const item of filesToDelete) {
        unlinkSync(item.path);
        rotatedCount++;
      }
    }

    return {
      status: 'ok',
      backupPath,
      sizeBytes: stat.size,
      integrity,
      timestamp,
      rotatedCount,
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
if (import.meta.url === `file:///${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('backup-db.mjs')) {
  const result = performBackup();
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'ok') process.exit(1);
}
