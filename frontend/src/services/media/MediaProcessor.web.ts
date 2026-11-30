import { MediaProcessorAdapter } from './MediaProcessor';

const FRAME_TIMES_SEC = [2, 7];

function bufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const MediaProcessor: MediaProcessorAdapter = {
  async computeSha256(sourceUriOrBlob) {
    let arrayBuffer: ArrayBuffer;
    if (sourceUriOrBlob instanceof Blob) {
      arrayBuffer = await sourceUriOrBlob.arrayBuffer();
    } else {
      const resp = await fetch(sourceUriOrBlob);
      arrayBuffer = await resp.arrayBuffer();
    }
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    return bufferToHex(hashBuffer);
  },

  async extractThumbnailAndFrames(sourceUriOrBlob) {
    const url =
      sourceUriOrBlob instanceof Blob
        ? URL.createObjectURL(sourceUriOrBlob)
        : sourceUriOrBlob;

    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error('Failed to load video metadata'));
    });

    const targetWidth = 256;
    const aspect =
      video.videoWidth && video.videoHeight
        ? video.videoHeight / video.videoWidth
        : 9 / 16;
    const targetHeight = Math.round(targetWidth * aspect);

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    const frames: string[] = [];
    let thumbnailUri = '';
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;

    for (let i = 0; i < FRAME_TIMES_SEC.length; i++) {
      const seekTime = Math.min(FRAME_TIMES_SEC[i], Math.max(0.2, duration - 0.2));
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = seekTime;
      });

      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.55);
      if (i === 0) {
        thumbnailUri = dataUrl;
      }
      frames.push(dataUrl.replace(/^data:image\/jpeg;base64,/, ''));
    }

    if (sourceUriOrBlob instanceof Blob) {
      URL.revokeObjectURL(url);
    }

    return { thumbnailUri, frames };
  },
};
