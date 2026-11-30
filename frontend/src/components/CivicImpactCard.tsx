import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Share2, User as UserIcon, X } from 'lucide-react-native';
import { COLORS, FONTS } from '../theme/tokens';
import { shareCivicCard } from '../services/share/ShareCard';

export interface CivicCardData {
  citizenName: string;
  avatarUrl: string | null;
  indoreWard: string;
  totalLitres: number;
  streakDays: number;
  indoreRank: number | null;
  sha256Hash?: string;
  verifiedDate: string;
}

interface Props {
  visible: boolean;
  data: CivicCardData | null;
  onClose: () => void;
}

export function CivicImpactCardModal({ visible, data, onClose }: Props) {
  const cardRef = React.useRef<View | null>(null);

  if (!data) return null;

  const rupeeSavings = (data.totalLitres * 0.9).toFixed(2);

  const handleShare = async () => {
    await shareCivicCard(cardRef, data);
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.backdrop}>
        <View style={styles.modalWrap}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>JalProof Civic Card</Text>
            <Pressable onPress={onClose}>
              <X size={20} color={COLORS.textSecondary} strokeWidth={1.75} />
            </Pressable>
          </View>

          <View ref={cardRef} collapsable={false} style={styles.receiptCard}>
            <View style={styles.receiptHeader}>
              <Text style={styles.receiptHeaderText}>
                JALPROOF INDORE • AI-VERIFIED WATER CONSERVATION RECEIPT
              </Text>
            </View>

            <View style={styles.citizenRow}>
              <View style={styles.avatar}>
                {data.avatarUrl ? (
                  <Image source={{ uri: data.avatarUrl }} style={styles.avatarImg} />
                ) : (
                  <UserIcon size={22} color={COLORS.textSecondary} strokeWidth={1.75} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.citizenName}>{data.citizenName}</Text>
                <Text style={styles.wardCode}>{data.indoreWard}</Text>
              </View>
            </View>

            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{data.totalLitres} L</Text>
                <Text style={styles.metricLabel}>Total Litres Saved</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>₹{rupeeSavings}</Text>
                <Text style={styles.metricLabel}>Est. Tanker Savings</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>{data.streakDays} d</Text>
                <Text style={styles.metricLabel}>Current Streak</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricValue}>
                  {data.indoreRank ? `#${data.indoreRank}` : '—'}
                </Text>
                <Text style={styles.metricLabel}>Indore Rank</Text>
              </View>
            </View>

            <View style={styles.receiptFooter}>
              <Text style={styles.hashText} numberOfLines={1}>
                SHA-256:{' '}
                {data.sha256Hash
                  ? `${data.sha256Hash.slice(0, 16)}...${data.sha256Hash.slice(-8)}`
                  : 'CIVIC-LEDGER-VERIFIED'}
              </Text>
              <Text style={styles.dateText}>{data.verifiedDate}</Text>
            </View>
          </View>

          <Pressable style={styles.shareBtn} onPress={handleShare}>
            <Share2 size={16} color="#FFFFFF" strokeWidth={1.75} />
            <Text style={styles.shareBtnText}>Export / Share Impact Card</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalWrap: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary },
  receiptCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.textPrimary,
    borderRadius: 8,
    overflow: 'hidden',
  },
  receiptHeader: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  receiptHeaderText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  citizenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 44, height: 44 },
  citizenName: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  wardCode: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  metricBox: {
    width: '47%',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 10,
    gap: 2,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.textPrimary,
  },
  metricLabel: { fontSize: 11, color: COLORS.textSecondary },
  receiptFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  hashText: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textSecondary, flex: 1 },
  dateText: { fontFamily: FONTS.mono, fontSize: 10, color: COLORS.textMuted },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 6,
  },
  shareBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
