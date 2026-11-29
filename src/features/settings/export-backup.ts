import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { buildBackup } from '@/data/backup';
import type { Database } from '@/data/db';

/**
 * File and share-sheet side of the backup.
 *
 * Kept apart from `@/data/backup` so serialization and import rules stay
 * testable under Jest, where the native file modules cannot load.
 */
export async function exportBackupFile(db: Database): Promise<string> {
  const backup = await buildBackup(db);
  const stamp = backup.exportedAt.slice(0, 10);
  const file = new File(Paths.cache, `goat-backup-${stamp}.json`);
  if (file.exists) {
    file.delete();
  }
  file.create();
  file.write(JSON.stringify(backup, null, 2));

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Respaldo de Goat',
    });
  }
  return file.uri;
}

export interface PickedBackupAsset {
  /** The cache copy the native document picker made of the chosen file. */
  uri: string;
}

export async function readPickedBackup(asset: PickedBackupAsset): Promise<string> {
  return new File(asset.uri).text();
}
