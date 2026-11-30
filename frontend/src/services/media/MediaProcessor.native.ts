import * as VideoThumbnails from 'expo-video-thumbnails';
import * as FileSystem from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { MediaProcessorAdapter } from './MediaProcessor';

const FRAME_TIMES_MS = [1000, 4000, 7000, 9000];

export const MediaProcessor: MediaProcessorAdapter = {
  async computeSha256(sourceUriOrBlob) {
    if (typeof sourceUriOrBlob !== 'string') {
      throw new Error('Native MediaProcessor expects a file URI string');
    }
    const base64 = await FileSystem.readAsStringAsync(sourceUriOrBlob, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, base64);
  },

  async extractThumbnailAndFrames(sourceUriOrBlob) {
    if (typeof sourceUriOrBlob !== 'string') {
      throw new Error('Native MediaProcessor expects a file URI string');
    }
    const frames: string[] = [];
    let thumbnailUri = '';

    for (let i = 0; i < FRAME_TIMES_MS.length; i++) {
      const time = FRAME_TIMES_MS[i];
      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(sourceUriOrBlob, {
          time,
          quality: 0.65,
        });
        if (i === 0) {
          thumbnailUri = uri;
        }
        const b64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        frames.push(b64);
      } catch {
        // Fallback if video is slightly shorter than 9s
      }
    }

    if (!thumbnailUri) {
      const { uri } = await VideoThumbnails.getThumbnailAsync(sourceUriOrBlob, {
        time: 0,
        quality: 0.7,
      });
      thumbnailUri = uri;
    }

    return { thumbnailUri, frames };
  },
};
