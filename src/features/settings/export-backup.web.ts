import { buildBackup } from '@/data/backup';
import type { Database } from '@/data/db';

/**
 * Browser twin of the file side of the backup.
 *
 * `expo-sharing` has no web implementation, so the native share-sheet path
 * silently cannot reach the user: nothing downloads. The web builds the same
 * JSON and hands it to the browser through an anchor download, which needs no
 * permissions and lands in the lifter's download folder.
 */
export async function exportBackupFile(db: Database): Promise<string> {
  const backup = await buildBackup(db);
  const stamp = backup.exportedAt.slice(0, 10);
  const name = `goat-backup-${stamp}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
  return name;
}

export interface PickedBackupAsset {
  /** The DOM file the browser picker hands back on web. */
  file?: { text(): Promise<string> };
}

export async function readPickedBackup(asset: PickedBackupAsset): Promise<string> {
  if (!asset.file) {
    throw new Error('El navegador no entregó el archivo elegido.');
  }
  return asset.file.text();
}
