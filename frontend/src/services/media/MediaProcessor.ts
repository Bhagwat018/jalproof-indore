export interface ExtractedMedia {
  thumbnailUri: string;
  frames: string[];
}

export interface MediaProcessorAdapter {
  computeSha256(sourceUriOrBlob: string | Blob): Promise<string>;
  extractThumbnailAndFrames(sourceUriOrBlob: string | Blob): Promise<ExtractedMedia>;
}

export declare const MediaProcessor: MediaProcessorAdapter;
