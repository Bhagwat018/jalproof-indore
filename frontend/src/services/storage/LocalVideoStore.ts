import { LocalStorageStats, LocalVideoRecord, VideoStatus } from '../../types';

export interface LocalVideoStoreAdapter {
  saveVideo(params: {
    id: string;
    sourceUriOrBlob: string | Blob;
    thumbnailUri: string;
    sha256Hash: string;
    durationSec: number;
  }): Promise<LocalVideoRecord>;
  listVideos(): Promise<LocalVideoRecord[]>;
  updateVerification(
    id: string,
    update: {
      status: VideoStatus;
      actionName?: string;
      litresSaved?: number;
      pointsEarned?: number;
      reason?: string;
    }
  ): Promise<void>;
  deleteVideoFile(id: string): Promise<void>;
  deleteVideoRecord(id: string): Promise<void>;
  getAutoDeleteSetting(): Promise<boolean>;
  setAutoDeleteSetting(enabled: boolean): Promise<void>;
  getLocalStorageStats(): Promise<LocalStorageStats>;
  purgeVerifiedVideoFiles(): Promise<number>;
}

export declare const LocalVideoStore: LocalVideoStoreAdapter;
