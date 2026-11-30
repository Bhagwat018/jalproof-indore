import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Copy, HardDrive, Share2, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { LocalVideoStore } from '../../src/services/storage/LocalVideoStore';
import { MediaProcessor } from '../../src/services/media/MediaProcessor';
import { API_BASE_URL, verifyFramesWithAI } from '../../src/services/api';
import { COLORS, FONTS, SHADOW_CARD } from '../../src/theme/tokens';
import { LocalStorageStats, LocalVideoRecord } from '../../src/types';
import { CivicCardData, CivicImpactCardModal } from '../../src/components/CivicImpactCard';

export default function VaultScreen() {
  const { user, token, setUser } = useAuth();
  const [videos, setVideos] = useState<LocalVideoRecord[]>([]);
  const [autoDelete, setAutoDelete] = useState(true);
  const [storageStats, setStorageStats] = useState<LocalStorageStats | null>(null);
  const [shareData, setShareData] = useState<CivicCardData | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadVault = useCallback(async () => {
    const [list, autoDel, stats] = await Promise.all([
      LocalVideoStore.listVideos(),
      LocalVideoStore.getAutoDeleteSetting(),
      LocalVideoStore.getLocalStorageStats(),
    ]);
    setVideos(list);
    setAutoDelete(autoDel);
    setStorageStats(stats);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadVault();
    }, [loadVault])
  );

  const toggleAutoDelete = async (val: boolean) => {
    setAutoDelete(val);
    await LocalVideoStore.setAutoDeleteSetting(val);
  };

  const handleVerify = async (item: LocalVideoRecord) => {
    if (!token || !item.localUri || item.isFileDeleted) return;
    setVerifyingId(item.id);
    setError(null);
    try {
      const { frames } = await MediaProcessor.extractThumbnailAndFrames(item.localUri);
      const res = await verifyFramesWithAI(token, item.sha256Hash, frames);
      setUser(res.user);

      await LocalVideoStore.updateVerification(item.id, {
        status: res.verification.isValid ? 'verified' : 'rejected',
        actionName: res.verification.actionName,
        litresSaved: res.verification.litresSaved,
        pointsEarned: res.verification.points,
        reason: res.verification.reason,
      });

      if (res.verification.isValid && autoDelete) {
        await LocalVideoStore.deleteVideoFile(item.id);
      }
      await loadVault();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    await LocalVideoStore.deleteVideoRecord(id);
    await loadVault();
  };

  const handleCopyHash = async (id: string, hash: string) => {
    if (Platform.OS === 'web' && navigator?.clipboard) {
      await navigator.clipboard.writeText(hash);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Local Video Vault</Text>
          <Text style={styles.subtitle}>Stored exclusively on this device.</Text>
        </View>
      </View>

      {storageStats && (
        <View style={styles.settingCard}>
          <HardDrive size={18} color={COLORS.secondary} strokeWidth={1.75} />
          <View style={{ flex: 1 }}>
            <Text style={styles.settingTitle}>{storageStats.formattedSize}</Text>
            <Text style={styles.settingSub}>Raw video files stored locally</Text>
          </View>
          <Pressable
            style={styles.purgeBtn}
            onPress={async () => {
              await LocalVideoStore.purgeVerifiedVideoFiles();
              await loadVault();
            }}
          >
            <Text style={styles.purgeBtnText}>Free Up Video Space (Keep Receipts)</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.settingCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.settingTitle}>Auto-delete video file after verification</Text>
          <Text style={styles.settingSub}>
            Keeps your thumbnail and receipt while freeing device storage.
          </Text>
        </View>
        <Switch
          value={autoDelete}
          onValueChange={toggleAutoDelete}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
        />
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {videos.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No local recordings yet</Text>
          <Text style={styles.emptySub}>
            Record a 10-second water-saving clip from the Record tab.
          </Text>
        </View>
      ) : (
        videos.map((item) => {
          const pillStyle =
            item.status === 'verified'
              ? { bg: COLORS.verifiedBg, text: COLORS.verifiedText, label: 'Verified' }
              : item.status === 'rejected'
                ? { bg: COLORS.rejectedBg, text: COLORS.rejectedText, label: 'Rejected' }
                : { bg: COLORS.pendingBg, text: COLORS.pendingText, label: 'Pending' };

          return (
            <View key={item.id} style={styles.videoCard}>
              <View style={styles.videoTop}>
                {item.thumbnailUri ? (
                  <Image source={{ uri: item.thumbnailUri }} style={styles.thumb} />
                ) : (
                  <View style={[styles.thumb, { backgroundColor: COLORS.bg }]} />
                )}
                <View style={styles.videoInfo}>
                  <View style={styles.statusRow}>
                    <View style={[styles.pill, { backgroundColor: pillStyle.bg }]}>
                      <Text style={[styles.pillText, { color: pillStyle.text }]}>
                        {pillStyle.label}
                      </Text>
                    </View>
                    <Text style={styles.durationText}>{item.durationSec}s</Text>
                  </View>

                  <Text style={styles.actionTitle}>
                    {item.actionName || 'Unverified Recording'}
                  </Text>
                  <Text style={styles.timestamp}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>

                  <Pressable
                    style={styles.hashRow}
                    onPress={() => handleCopyHash(item.id, item.sha256Hash)}
                  >
                    <Text style={styles.hashText} numberOfLines={1}>
                      {item.sha256Hash.slice(0, 14)}...{item.sha256Hash.slice(-6)}
                    </Text>
                    <Copy size={13} color={COLORS.textSecondary} strokeWidth={1.75} />
                    {copiedId === item.id && <Text style={styles.copied}>Copied</Text>}
                  </Pressable>
                </View>
              </View>

              {item.reason && <Text style={styles.reasonText}>{item.reason}</Text>}

              <View style={styles.actionsRow}>
                {item.status === 'pending' && !item.isFileDeleted && (
                  <Pressable
                    style={styles.verifyBtn}
                    onPress={() => handleVerify(item)}
                    disabled={verifyingId === item.id}
                  >
                    {verifyingId === item.id ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <ShieldCheck size={15} color="#FFFFFF" strokeWidth={1.75} />
                        <Text style={styles.verifyBtnText}>Verify with AI</Text>
                      </>
                    )}
                  </Pressable>
                )}

                {item.status === 'verified' && user && (
                  <Pressable
                    style={styles.verifyBtn}
                    onPress={() =>
                      setShareData({
                        citizenName: user.name,
                        avatarUrl: user.profile_pic_url
                          ? `${API_BASE_URL}${user.profile_pic_url}`
                          : null,
                        indoreWard: user.indore_ward,
                        totalLitres: item.litresSaved || user.total_litres,
                        streakDays: user.current_streak || 0,
                        indoreRank: null,
                        sha256Hash: item.sha256Hash,
                        verifiedDate: new Date(item.createdAt).toLocaleDateString(),
                      })
                    }
                  >
                    <Share2 size={15} color="#FFFFFF" strokeWidth={1.75} />
                    <Text style={styles.verifyBtnText}>Share Impact Card</Text>
                  </Pressable>
                )}

                <Pressable
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(item.id)}
                >
                  <Trash2 size={15} color={COLORS.danger} strokeWidth={1.75} />
                  <Text style={styles.deleteBtnText}>Delete Local Video</Text>
                </Pressable>
              </View>
            </View>
          );
        })
      )}

      <CivicImpactCardModal
        visible={Boolean(shareData)}
        data={shareData}
        onClose={() => setShareData(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },
  settingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    ...SHADOW_CARD,
  },
  settingTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  settingSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  errorBox: { backgroundColor: COLORS.rejectedBg, padding: 10, borderRadius: 6 },
  errorText: { fontSize: 13, color: COLORS.rejectedText },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 28,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  videoCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 14,
    gap: 10,
    ...SHADOW_CARD,
  },
  videoTop: { flexDirection: 'row', gap: 12 },
  thumb: { width: 108, height: 72, borderRadius: 6, borderWidth: 1, borderColor: COLORS.border },
  videoInfo: { flex: 1, gap: 4 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: '600' },
  durationText: {
    fontSize: 12,
    fontFamily: FONTS.mono,
    fontVariant: ['tabular-nums'],
    color: COLORS.textSecondary,
  },
  actionTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  timestamp: { fontSize: 11, color: COLORS.textMuted },
  hashRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  hashText: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textSecondary },
  copied: { fontSize: 11, color: COLORS.primary, fontWeight: '600' },
  reasonText: { fontSize: 12, color: COLORS.textSecondary },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  verifyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600' },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  deleteBtnText: { color: COLORS.danger, fontSize: 13, fontWeight: '500' },
  purgeBtn: {
    borderWidth: 1,
    borderColor: COLORS.secondary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  purgeBtnText: { color: COLORS.secondary, fontSize: 12, fontWeight: '600' },
});
