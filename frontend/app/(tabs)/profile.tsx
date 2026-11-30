import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Award, Droplets, Flame, LogOut, MapPin, Share2, User as UserIcon } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { API_BASE_URL, fetchIndoreLeaderboard } from '../../src/services/api';
import { COLORS, FONTS, SHADOW_CARD } from '../../src/theme/tokens';
import { CivicImpactCardModal } from '../../src/components/CivicImpactCard';

export default function ProfileScreen() {
  const { user, token, logout } = useAuth();
  const [shareOpen, setShareOpen] = useState(false);
  const [indoreRank, setIndoreRank] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      fetchIndoreLeaderboard(token, 1, 0)
        .then((res) => setIndoreRank(res.myRank?.rank ?? null))
        .catch(() => {});
    }, [token])
  );

  if (!user) return null;

  const avatarUrl = user.profile_pic_url
    ? `${API_BASE_URL}${user.profile_pic_url}`
    : null;

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.container}>
      <Text style={styles.title}>Resident Profile</Text>

      <View style={styles.card}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            ) : (
              <UserIcon size={26} color={COLORS.textSecondary} strokeWidth={1.75} />
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <View style={styles.wardRow}>
              <MapPin size={14} color={COLORS.primary} strokeWidth={1.75} />
              <Text style={styles.wardText}>{user.indore_ward}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Droplets size={20} color={COLORS.secondary} strokeWidth={1.75} />
          <Text style={styles.statValue}>{user.total_litres} L</Text>
          <Text style={styles.statLabel}>Total Litres Saved</Text>
        </View>

        <View style={styles.statCard}>
          <Award size={20} color={COLORS.primary} strokeWidth={1.75} />
          <Text style={styles.statValue}>{user.total_points}</Text>
          <Text style={styles.statLabel}>Civic Points</Text>
        </View>

        <View style={styles.statCard}>
          <Flame size={20} color={COLORS.primary} strokeWidth={1.75} />
          <Text style={styles.statValue}>{user.current_streak ?? 0} d</Text>
          <Text style={styles.statLabel}>Current Streak</Text>
        </View>
      </View>

      <Pressable style={styles.shareBtn} onPress={() => setShareOpen(true)}>
        <Share2 size={16} color="#FFFFFF" strokeWidth={1.75} />
        <Text style={styles.shareBtnText}>Share Impact Card</Text>
      </Pressable>

      <Pressable style={styles.logoutBtn} onPress={logout}>
        <LogOut size={16} color={COLORS.danger} strokeWidth={1.75} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </Pressable>

      <CivicImpactCardModal
        visible={shareOpen}
        data={{
          citizenName: user.name,
          avatarUrl,
          indoreWard: user.indore_ward,
          totalLitres: user.total_litres,
          streakDays: user.current_streak ?? 0,
          indoreRank,
          verifiedDate: new Date().toLocaleDateString(),
        }}
        onClose={() => setShareOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, gap: 16 },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 16,
    ...SHADOW_CARD,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 60, height: 60 },
  name: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  wardRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  wardText: { fontFamily: FONTS.mono, fontSize: 12, color: COLORS.textSecondary },
  statsGrid: { flexDirection: 'row', gap: 12 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 16,
    gap: 6,
    ...SHADOW_CARD,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.textPrimary,
  },
  statLabel: { fontSize: 12, color: COLORS.textSecondary },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingVertical: 12,
  },
  logoutText: { color: COLORS.danger, fontSize: 14, fontWeight: '600' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 12,
  },
  shareBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
});
