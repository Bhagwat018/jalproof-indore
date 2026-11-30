import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RefreshCw, Video, Square } from 'lucide-react-native';
import { COLORS, FONTS } from '../../theme/tokens';
import { CameraRecorderProps } from './CameraRecorder';

const MAX_SECONDS = 10;

export function CameraRecorder({ onRecordingComplete, disabled }: CameraRecorderProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const startCamera = async (mode: 'environment' | 'user') => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasPermission(true);
      setErrorMsg(null);
    } catch (err) {
      setHasPermission(false);
      setErrorMsg(err instanceof Error ? err.message : 'Camera access denied');
    }
  };

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [facingMode]);

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = () => {
    if (!streamRef.current || isRecording || disabled) return;
    const chunks: BlobPart[] = [];
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';
    const recorder = new MediaRecorder(streamRef.current, { mimeType });
    recorderRef.current = recorder;

    const startTime = Date.now();
    setIsRecording(true);
    setElapsed(0);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType });
      const finalDur = Math.max(1, Math.min(MAX_SECONDS, Math.round((Date.now() - startTime) / 1000)));
      onRecordingComplete({ source: blob, durationSec: finalDur });
    };

    recorder.start(250);

    timerRef.current = setInterval(() => {
      const sec = Math.floor((Date.now() - startTime) / 1000);
      setElapsed(Math.min(MAX_SECONDS, sec));
      if (sec >= MAX_SECONDS) {
        stopRecording();
      }
    }, 200);
  };

  const remaining = MAX_SECONDS - elapsed;
  const progressPct = (elapsed / MAX_SECONDS) * 100;

  if (hasPermission === false) {
    return (
      <View style={styles.permissionBox}>
        <Text style={styles.permissionTitle}>Camera Access Required</Text>
        <Text style={styles.permissionSub}>{errorMsg || 'Please allow camera access in your browser.'}</Text>
        <Pressable style={styles.grantBtn} onPress={() => startCamera(facingMode)}>
          <Text style={styles.grantBtnText}>Retry Camera</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.previewWrap}>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <View style={styles.gridOverlay} pointerEvents="none">
          <View style={[styles.gridLineV, { left: '33.3%' }]} />
          <View style={[styles.gridLineV, { left: '66.6%' }]} />
          <View style={[styles.gridLineH, { top: '33.3%' }]} />
          <View style={[styles.gridLineH, { top: '66.6%' }]} />
        </View>
        <View style={styles.topBar}>
          <View style={styles.timerPill}>
            <View style={[styles.recDot, isRecording && styles.recDotActive]} />
            <Text style={styles.timerText}>
              00:{String(remaining).padStart(2, '0')}
            </Text>
          </View>
          <Pressable
            style={styles.flipBtn}
            onPress={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
            disabled={isRecording}
          >
            <RefreshCw size={18} color="#FFFFFF" strokeWidth={1.75} />
          </Pressable>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable
          style={[
            styles.recordBtn,
            isRecording && styles.stopBtn,
            disabled && styles.btnDisabled,
          ]}
          onPress={isRecording ? stopRecording : startRecording}
          disabled={disabled}
        >
          {isRecording ? (
            <Square size={18} color="#FFFFFF" strokeWidth={1.75} />
          ) : (
            <Video size={18} color="#FFFFFF" strokeWidth={1.75} />
          )}
          <Text style={styles.recordBtnText}>
            {isRecording ? 'Stop Recording' : 'Record 10s Proof'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  previewWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: COLORS.border,
    position: 'relative',
  },
  gridOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  topBar: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#94A3B8' },
  recDotActive: { backgroundColor: '#EF4444' },
  timerText: {
    color: '#FFFFFF',
    fontFamily: FONTS.mono,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  flipBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    padding: 8,
    borderRadius: 6,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  progressFill: { height: 4, backgroundColor: COLORS.primary },
  controls: { flexDirection: 'row', justifyContent: 'center' },
  recordBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 13,
    borderRadius: 8,
  },
  stopBtn: { backgroundColor: COLORS.danger },
  btnDisabled: { opacity: 0.5 },
  recordBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  permissionBox: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  permissionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  permissionSub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  grantBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 6,
    marginTop: 6,
  },
  grantBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
});
