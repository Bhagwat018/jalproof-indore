import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { CheckCircle2, ShieldCheck, Sparkles, XCircle } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { CameraRecorder, RecordedClip } from '../../src/services/camera/CameraRecorder';
import { MediaProcessor } from '../../src/services/media/MediaProcessor';
import { LocalVideoStore } from '../../src/services/storage/LocalVideoStore';
import { verifyFramesWithAI } from '../../src/services/api';
import { COLORS, FONTS, SHADOW_CARD } from '../../src/theme/tokens';
import { VerificationResult } from '../../src/types';

export default function RecordScreen() {
  const { token, setUser } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;

  const [processing, setProcessing] = useState(false);
  const [statusStep, setStatusStep] = useState<string | null>(null);
  const [lastHash, setLastHash] = useState<string | null>(null);
  const [lastRecordId, setLastRecordId] = useState<string | null>(null);
  const [framesCount, setFramesCount] = useState<number>(0);
  const [verdict, setVerdict] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRecordingComplete = async (clip: RecordedClip) => {
    setProcessing(true);
    setError(null);
    setVerdict(null);
    setFramesCount(0);

    try {
      setStatusStep('Computing SHA-256 fingerprint...');
      const sha256Hash = await MediaProcessor.computeSha256(clip.source);
      setLastHash(sha256Hash);

      setStatusStep('Extracting 4 keyframes (1s, 4s, 7s, 9s) in memory...');
      const { thumbnailUri, frames } = await MediaProcessor.extractThumbnailAndFrames(
        clip.source
      );
      setFramesCount(frames.length);

      setStatusStep('Saving raw video to local device storage...');
      const id = `vid_${Date.now()}`;
      await LocalVideoStore.saveVideo({
        id,
        sourceUriOrBlob: clip.source,
        thumbnailUri,
        sha256Hash,
        durationSec: clip.durationSec,
      });
      setLastRecordId(id);

      if (token) {
        setStatusStep('Verifying 4 keyframes with Gemini Vision...');
        const res = await verifyFramesWithAI(token, sha256Hash, frames);
        setVerdict(res.verification);
        setUser(res.user);

        await LocalVideoStore.updateVerification(id, {
          status: res.verification.isValid ? 'verified' : 'rejected',
          actionName: res.verification.actionName,
          litresSaved: res.verification.litresSaved,
          pointsEarned: res.verification.points,
          reason: res.verification.reason,
        });

        const autoDelete = await LocalVideoStore.getAutoDeleteSetting();
        if (res.verification.isValid && autoDelete) {
          await LocalVideoStore.deleteVideoFile(id);
        }
      }
      setStatusStep(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Processing failed');
      setStatusStep(null);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Live Water-Saving Proof</Text>
        <Text style={styles.subtitle}>
          Videos stay 100% on your device. Only 4 compressed keyframes are inspected.
        </Text>
      </View>

      <View style={[styles.grid, isWide && styles.gridWide]}>
        <View style={[styles.card, isWide && { flex: 1.2 }]}>
          <CameraRecorder onRecordingComplete={handleRecordingComplete} disabled={processing} />
        </View>

        <View style={[styles.card, isWide && { flex: 1 }]}>
          <View style={styles.inspectorHeader}>
            <ShieldCheck size={18} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.inspectorTitle}>Local & AI Inspector</Text>
          </View>

          {processing && (
            <View style={styles.statusBox}>
              <ActivityIndicator size="small" color={COLORS.primary} />
              <Text style={styles.statusText}>{statusStep}</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>SHA-256 Fingerprint</Text>
            <Text style={styles.monoValue} numberOfLines={1}>
              {lastHash ? `${lastHash.slice(0, 20)}...${lastHash.slice(-8)}` : 'Waiting for clip'}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Keyframes Extracted</Text>
            <Text style={styles.tabularValue}>{framesCount} / 4</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Local Vault ID</Text>
            <Text style={styles.monoValue}>{lastRecordId || '—'}</Text>
          </View>

          {verdict && (
            <View
              style={[
                styles.verdictBox,
                verdict.isValid ? styles.verdictValid : styles.verdictRejected,
              ]}
            >
              <View style={styles.verdictTop}>
                {verdict.isValid ? (
                  <CheckCircle2 size={18} color={COLORS.verifiedText} strokeWidth={1.75} />
                ) : (
                  <XCircle size={18} color={COLORS.rejectedText} strokeWidth={1.75} />
                )}
                <Text
                  style={[
                    styles.verdictTitle,
                    { color: verdict.isValid ? COLORS.verifiedText : COLORS.rejectedText },
                  ]}
                >
                  {verdict.isValid ? verdict.actionName : 'Verification Rejected'}
                </Text>
              </View>
              <Text style={styles.verdictReason}>{verdict.reason}</Text>
              {verdict.isValid && (
                <View style={styles.metricsRow}>
                  <View style={styles.metricPill}>
                    <Text style={styles.metricText}>+{verdict.litresSaved} L</Text>
                  </View>
                  <View style={styles.metricPill}>
                    <Sparkles size={13} color={COLORS.primary} strokeWidth={1.75} />
                    <Text style={styles.metricText}>+{verdict.points} pts</Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, gap: 16 },
  header: { gap: 4 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },
  grid: { gap: 16 },
  gridWide: { flexDirection: 'row', alignItems: 'flex-start' },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 16,
    gap: 12,
    ...SHADOW_CARD,
  },
  inspectorHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inspectorTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.primaryLight,
    padding: 10,
    borderRadius: 6,
  },
  statusText: { fontSize: 13, color: COLORS.primary, fontWeight: '500', flex: 1 },
  errorBox: { backgroundColor: COLORS.rejectedBg, padding: 10, borderRadius: 6 },
  errorText: { fontSize: 13, color: COLORS.rejectedText },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  metaLabel: { fontSize: 13, color: COLORS.textSecondary },
  monoValue: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.textPrimary,
    maxWidth: 180,
  },
  tabularValue: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: COLORS.textPrimary,
  },
  verdictBox: { padding: 12, borderRadius: 8, gap: 6, marginTop: 4 },
  verdictValid: { backgroundColor: COLORS.verifiedBg },
  verdictRejected: { backgroundColor: COLORS.rejectedBg },
  verdictTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  verdictTitle: { fontSize: 14, fontWeight: '700' },
  verdictReason: { fontSize: 13, color: COLORS.textPrimary },
  metricsRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metricText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.textPrimary,
  },
});
