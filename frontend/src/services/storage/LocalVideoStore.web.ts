import { LocalVideoRecord, VideoStatus } from '../../types';
import { LocalVideoStoreAdapter } from './LocalVideoStore';

const DB_NAME = 'jalproof_web_db';
const STORE_VIDEOS = 'videos';
const STORE_SETTINGS = 'settings';

interface StoredWebVideo extends Omit<LocalVideoRecord, 'localUri'> {
  blob: Blob | null;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        db.createObjectStore(STORE_VIDEOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const LocalVideoStore: LocalVideoStoreAdapter = {
  async saveVideo({ id, sourceUriOrBlob, thumbnailUri, sha256Hash, durationSec }) {
    let blob: Blob;
    if (sourceUriOrBlob instanceof Blob) {
      blob = sourceUriOrBlob;
    } else {
      const resp = await fetch(sourceUriOrBlob);
      blob = await resp.blob();
    }

    const createdAt = new Date().toISOString();
    const stored: StoredWebVideo = {
      id,
      blob,
      thumbnailUri,
      sha256Hash,
      durationSec,
      createdAt,
      status: 'pending',
      isFileDeleted: false,
    };

    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      tx.objectStore(STORE_VIDEOS).put(stored);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return {
      ...stored,
      localUri: URL.createObjectURL(blob),
    };
  },

  async listVideos() {
    const db = await openDB();
    const items = await new Promise<StoredWebVideo[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).getAll();
      req.onsuccess = () => resolve(req.result as StoredWebVideo[]);
      req.onerror = () => reject(req.error);
    });

    return items
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((item) => ({
        id: item.id,
        localUri: item.blob ? URL.createObjectURL(item.blob) : '',
        thumbnailUri: item.thumbnailUri,
        sha256Hash: item.sha256Hash,
        durationSec: item.durationSec,
        createdAt: item.createdAt,
        status: item.status,
        actionName: item.actionName,
        litresSaved: item.litresSaved,
        pointsEarned: item.pointsEarned,
        reason: item.reason,
        isFileDeleted: item.isFileDeleted,
      }));
  },

  async updateVerification(id, update) {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredWebVideo | undefined;
        if (existing) {
          store.put({
            ...existing,
            status: update.status,
            actionName: update.actionName,
            litresSaved: update.litresSaved,
            pointsEarned: update.pointsEarned,
            reason: update.reason,
          });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async deleteVideoFile(id) {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result as StoredWebVideo | undefined;
        if (existing) {
          store.put({ ...existing, blob: null, isFileDeleted: true });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async deleteVideoRecord(id) {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      tx.objectStore(STORE_VIDEOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getAutoDeleteSetting() {
    const db = await openDB();
    return new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get('auto_delete_after_verify');
      req.onsuccess = () => {
        const res = req.result as { key: string; value: boolean } | undefined;
        resolve(res ? res.value : true);
      };
      req.onerror = () => reject(req.error);
    });
  },

  async setAutoDeleteSetting(enabled) {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({
        key: 'auto_delete_after_verify',
        value: enabled,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async getLocalStorageStats() {
    const db = await openDB();
    const items = await new Promise<StoredWebVideo[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).getAll();
      req.onsuccess = () => resolve(req.result as StoredWebVideo[]);
      req.onerror = () => reject(req.error);
    });

    let totalBytes = 0;
    let videoCount = 0;
    for (const item of items) {
      if (item.blob && !item.isFileDeleted) {
        totalBytes += item.blob.size;
        videoCount += 1;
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
    const db = await openDB();
    const items = await new Promise<StoredWebVideo[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).getAll();
      req.onsuccess = () => resolve(req.result as StoredWebVideo[]);
      req.onerror = () => reject(req.error);
    });

    const toPurge = items.filter((i) => i.status === 'verified' && !i.isFileDeleted);
    if (toPurge.length === 0) return 0;

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      for (const item of toPurge) {
        store.put({ ...item, blob: null, isFileDeleted: true });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return toPurge.length;
  },
};
