import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { RefreshCw, Video, Square } from 'lucide-react-native';
import { COLORS, FONTS } from '../../theme/tokens';
import { CameraRecorderProps } from './CameraRecorder';

const MAX_SECONDS = 10;

export function CameraRecorder({ onRecordingComplete, disabled }: CameraRecorderProps) {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const cameraRef = useRef<CameraView | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!camPerm || !micPerm) {
    return <View style={styles.permissionBox} />;
  }

  if (!camPerm.granted || !micPerm.granted) {
    return (
      <View style={styles.permissionBox}>
        <Text style={styles.permissionTitle}>Camera & Microphone Access Required</Text>
        <Text style={styles.permissionSub}>
          JalProof records live 10-second clips locally on your device. Gallery uploads are disabled.
        </Text>
        <Pressable
          style={styles.grantBtn}
          onPress={async () => {
            await requestCamPerm();
            await requestMicPerm();
          }}
        >
          <Text style={styles.grantBtnText}>Allow Camera Access</Text>
        </Pressable>
      </View>
    );
  }

  const startRecording = async () => {
    if (!cameraRef.current || isRecording || disabled) return;
    setIsRecording(true);
    setElapsed(0);

    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const sec = Math.min(MAX_SECONDS, Math.floor((Date.now() - startTime) / 1000));
      setElapsed(sec);
    }, 250);

    try {
      const video = await cameraRef.current.recordAsync({ maxDuration: MAX_SECONDS });
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
      if (video?.uri) {
        const finalDur = Math.max(1, Math.min(MAX_SECONDS, Math.round((Date.now() - startTime) / 1000)));
        onRecordingComplete({ source: video.uri, durationSec: finalDur });
      }
    } catch {
      if (timerRef.current) clearInterval(timerRef.current);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (cameraRef.current && isRecording) {
      cameraRef.current.stopRecording();
    }
  };

  const remaining = MAX_SECONDS - elapsed;
  const progressPct = (elapsed / MAX_SECONDS) * 100;

  return (
    <View style={styles.container}>
      <View style={styles.previewWrap}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          mode="video"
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
            onPress={() => setFacing((f) => (f === 'back' ? 'front' : 'back'))}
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
