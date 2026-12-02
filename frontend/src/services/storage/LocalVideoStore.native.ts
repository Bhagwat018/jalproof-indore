import * as FileSystem from 'expo-file-system/legacy';
import * as SQLite from 'expo-sqlite';
import { LocalVideoRecord, VideoStatus } from '../../types';
import { LocalVideoStoreAdapter } from './LocalVideoStore';

const VIDEO_DIR = `${(FileSystem as unknown as { documentDirectory: string }).documentDirectory}jalproof_videos/`;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('jalproof_local.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS local_videos (
          id TEXT PRIMARY KEY,
          localUri TEXT NOT NULL,
          thumbnailUri TEXT NOT NULL,
          sha256Hash TEXT NOT NULL,
          durationSec INTEGER NOT NULL,
          createdAt TEXT NOT NULL,
          status TEXT NOT NULL,
          actionName TEXT,
          litresSaved INTEGER,
          pointsEarned INTEGER,
          reason TEXT,
          isFileDeleted INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(VIDEO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(VIDEO_DIR, { intermediates: true });
  }
}

export const LocalVideoStore: LocalVideoStoreAdapter = {
  async saveVideo({ id, sourceUriOrBlob, thumbnailUri, sha256Hash, durationSec }) {
    if (typeof sourceUriOrBlob !== 'string') {
      throw new Error('Native LocalVideoStore expects a file URI string');
    }
    await ensureDir();
    const destUri = `${VIDEO_DIR}${id}.mp4`;
    await FileSystem.copyAsync({ from: sourceUriOrBlob, to: destUri });

    const createdAt = new Date().toISOString();
    const record: LocalVideoRecord = {
      id,
      localUri: destUri,
      thumbnailUri,
      sha256Hash,
      durationSec,
      createdAt,
      status: 'pending',
      isFileDeleted: false,
    };

    const db = await getDb();
    await db.runAsync(
      `INSERT INTO local_videos (id, localUri, thumbnailUri, sha256Hash, durationSec, createdAt, status, isFileDeleted)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [id, destUri, thumbnailUri, sha256Hash, durationSec, createdAt, 'pending']
    );

    return record;
  },

  async listVideos() {
    const db = await getDb();
    const rows = await db.getAllAsync<Omit<LocalVideoRecord, 'isFileDeleted'> & { isFileDeleted: number }>(
      'SELECT * FROM local_videos ORDER BY createdAt DESC'
    );
    return rows.map((r) => ({
      ...r,
      isFileDeleted: Boolean(r.isFileDeleted),
    }));
  },

  async updateVerification(id, update) {
    const db = await getDb();
    await db.runAsync(
      `UPDATE local_videos
       SET status = ?, actionName = ?, litresSaved = ?, pointsEarned = ?, reason = ?
       WHERE id = ?`,
      [
        update.status,
        update.actionName ?? null,
        update.litresSaved ?? null,
        update.pointsEarned ?? null,
        update.reason ?? null,
        id,
      ]
    );
  },

  async deleteVideoFile(id) {
    const db = await getDb();
    const row = await db.getFirstAsync<{ localUri: string }>(
      'SELECT localUri FROM local_videos WHERE id = ?',
      [id]
    );
    if (row?.localUri) {
      const info = await FileSystem.getInfoAsync(row.localUri);
      if (info.exists) {
        await FileSystem.deleteAsync(row.localUri, { idempotent: true });
      }
    }
    await db.runAsync('UPDATE local_videos SET isFileDeleted = 1 WHERE id = ?', [id]);
  },

  async deleteVideoRecord(id) {
    await this.deleteVideoFile(id);
    const db = await getDb();
    await db.runAsync('DELETE FROM local_videos WHERE id = ?', [id]);
  },

  async getAutoDeleteSetting() {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM settings WHERE key = 'auto_delete_after_verify'"
    );
    return row ? row.value === 'true' : true;
  },

  async setAutoDeleteSetting(enabled) {
    const db = await getDb();
    await db.runAsync(
      "INSERT OR REPLACE INTO settings (key, value) VALUES ('auto_delete_after_verify', ?)",
      [enabled ? 'true' : 'false']
    );
  },

  async getLocalStorageStats() {
    const db = await getDb();
    const rows = await db.getAllAsync<{ localUri: string; isFileDeleted: number }>(
      'SELECT localUri, isFileDeleted FROM local_videos WHERE isFileDeleted = 0'
    );
    let totalBytes = 0;
    let videoCount = 0;
    for (const row of rows) {
      if (row.localUri) {
        const info = await FileSystem.getInfoAsync(row.localUri);
        if (info.exists && 'size' in info && typeof info.size === 'number') {
          totalBytes += info.size;
          videoCount += 1;
        }
      }
    }
    const mb = (totalBytes / (1024 * 1024)).toFixed(1);
    return {
      videoCount,
      totalBytes,
      formattedSize: `${mb} MB across ${videoCount} video${videoCount === 1 ? '' : 's'}`,
    };
  },

  async purgeVerifiedVideoFiles() {
    const db = await getDb();
    const rows = await db.getAllAsync<{ id: string; localUri: string }>(
      "SELECT id, localUri FROM local_videos WHERE status = 'verified' AND isFileDeleted = 0"
    );
    let purged = 0;
    for (const row of rows) {
      if (row.localUri) {
        await FileSystem.deleteAsync(row.localUri, { idempotent: true });
      }
      await db.runAsync('UPDATE local_videos SET isFileDeleted = 1 WHERE id = ?', [row.id]);
      purged += 1;
    }
    return purged;
  },
};
