import * as VideoThumbnails from 'expo-video-thumbnails';
import * as Crypto from 'expo-crypto';
import { MediaProcessorAdapter } from './MediaProcessor';

const FRAME_TIMES_MS = [500, 2000];

async function uriToBase64(uri: string): Promise<string> {
  const resp = await fetch(uri);
  const blob = await resp.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      const idx = dataUrl.indexOf(',');
      resolve(idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl);
    };
    reader.onerror = () => reject(new Error('Failed to read file as base64'));
    reader.readAsDataURL(blob);
  });
}

export const MediaProcessor: MediaProcessorAdapter = {
  async computeSha256(sourceUriOrBlob) {
    if (typeof sourceUriOrBlob !== 'string') {
      throw new Error('Native MediaProcessor expects a file URI string');
    }
    const base64 = await uriToBase64(sourceUriOrBlob);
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
        const b64 = await uriToBase64(uri);
        frames.push(b64);
      } catch {
        // Fallback if video is slightly shorter than 9s
      }
    }

    if (!thumbnailUri || frames.length === 0) {
      const { uri } = await VideoThumbnails.getThumbnailAsync(sourceUriOrBlob, {
        time: 0,
        quality: 0.55,
      });
      if (!thumbnailUri) thumbnailUri = uri;
      if (frames.length === 0) {
        const b64 = await uriToBase64(uri);
        frames.push(b64);
      }
    }

    return { thumbnailUri, frames };
  },
};
