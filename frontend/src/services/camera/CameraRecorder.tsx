export interface RecordedClip {
  source: string | Blob;
  durationSec: number;
}

export interface CameraRecorderProps {
  onRecordingComplete: (clip: RecordedClip) => void;
  disabled?: boolean;
}

export declare function CameraRecorder(props: CameraRecorderProps): React.JSX.Element;
