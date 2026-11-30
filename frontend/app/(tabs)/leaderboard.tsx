import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Activity, RefreshCw, Trophy, Users } from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import {
  API_BASE_URL,
  fetchActivityFeed,
  fetchIndoreLeaderboard,
  fetchMyWardLeaderboard,
  fetchWardsBattle,
} from '../../src/services/api';
import { COLORS, FONTS, SHADOW_CARD } from '../../src/theme/tokens';
import { ActivityFeedItem, LeaderboardEntry, WardBattleEntry } from '../../src/types';

type Segment = 'all' | 'ward' | 'battle';

export default function LeaderboardScreen() {
  const { token } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = Platform.OS === 'web' && width >= 768;

  const [segment, setSegment] = useState<Segment>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [allIndore, setAllIndore] = useState<LeaderboardEntry[]>([]);
  const [myRank, setMyRank] = useState<{
    rank: number;
    total_points: number;
    total_litres: number;
    indore_ward: string;
  } | null>(null);
  const [myWardData, setMyWardData] = useState<{
    wardName: string;
    totalWardLitres: number;
    activeContributors: number;
    leaderboard: LeaderboardEntry[];
  } | null>(null);
  const [wardsBattle, setWardsBattle] = useState<WardBattleEntry[]>([]);
  const [feed, setFeed] = useState<ActivityFeedItem[]>([]);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      const [indoreRes, wardRes, battleRes, feedRes] = await Promise.all([
        fetchIndoreLeaderboard(token),
        fetchMyWardLeaderboard(token),
        fetchWardsBattle(token),
        fetchActivityFeed(token, 10),
      ]);
      setAllIndore(indoreRes.leaderboard);
      setMyRank(indoreRes.myRank);
      setMyWardData(wardRes);
      setWardsBattle(battleRes.wards);
      setFeed(feedRes.feed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const maxWardLitres = Math.max(1, ...wardsBattle.map((w) => w.total_litres));

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Indore Civic Leaderboard</Text>
            <Text style={styles.subtitle}>Live verified water-saving rankings</Text>
          </View>
          <Pressable
            style={styles.refreshBtn}
            onPress={() => {
              setRefreshing(true);
              loadData();
            }}
          >
            <RefreshCw size={15} color={COLORS.textSecondary} strokeWidth={1.75} />
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>

        {/* Live Indore Activity Ticker */}
        <View style={styles.tickerCard}>
          <View style={styles.tickerHeader}>
            <Activity size={15} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.tickerTitle}>Live Indore Activity</Text>
          </View>
          {feed.length === 0 ? (
            <Text style={styles.emptyText}>No verified actions logged yet.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {feed.map((item) => (
                  <View key={item.id} style={styles.tickerItem}>
                    <Text style={styles.tickerUser}>{item.userName}</Text>
                    <Text style={styles.tickerMeta}>
                      {item.indoreWard} • {item.litresSaved}L {item.actionName} • +{item.points} pts
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        {/* 3-Segment Switcher */}
        <View style={styles.segmentRow}>
          {(
            [
              { key: 'all', label: 'All Indore' },
              { key: 'ward', label: 'My Ward' },
              { key: 'battle', label: 'Ward Battle' },
            ] as const
          ).map((tab) => (
            <Pressable
              key={tab.key}
              style={[styles.segmentBtn, segment === tab.key && styles.segmentBtnActive]}
              onPress={() => setSegment(tab.key)}
            >
              <Text
                style={[styles.segmentText, segment === tab.key && styles.segmentTextActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 32 }} />
        ) : (
          <View style={[styles.mainGrid, isWide && styles.mainGridWide]}>
            <View style={{ flex: 1.4, gap: 12 }}>
              {segment === 'all' && (
                <>
                  {allIndore.slice(0, 3).length > 0 && (
                    <View style={styles.topThreeRow}>
                      {allIndore.slice(0, 3).map((entry) => (
                        <View key={entry.id} style={styles.topCard}>
                          <View style={styles.rankBadge}>
                            <Text style={styles.rankBadgeText}>#{entry.rank}</Text>
                          </View>
                          <Text style={styles.topName} numberOfLines={1}>
                            {entry.name}
                          </Text>
                          <Text style={styles.topWard}>{entry.indore_ward}</Text>
                          <Text style={styles.topPoints}>{entry.total_points} pts</Text>
                          <Text style={styles.topLitres}>{entry.total_litres} L</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.listCard}>
                    {allIndore.map((entry) => (
                      <View key={entry.id} style={styles.listRow}>
                        <Text style={styles.rowRank}>#{entry.rank}</Text>
                        {entry.profile_pic_url ? (
                          <Image
                            source={{ uri: `${API_BASE_URL}${entry.profile_pic_url}` }}
                            style={styles.rowAvatar}
                          />
                        ) : (
                          <View style={styles.rowAvatarPlaceholder} />
                        )}
                        <View style={{ flex: 1 }}>
                          <Text style={styles.rowName}>{entry.name}</Text>
                          <Text style={styles.rowWard}>{entry.indore_ward}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.rowPoints}>{entry.total_points} pts</Text>
                          <Text style={styles.rowLitres}>{entry.total_litres} L</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </>
              )}

              {segment === 'ward' && myWardData && (
                <View style={styles.listCard}>
                  <View style={styles.wardHeaderBox}>
                    <Text style={styles.wardHeaderTitle}>{myWardData.wardName}</Text>
                    <Text style={styles.wardHeaderSub}>
                      {myWardData.totalWardLitres} L saved • {myWardData.activeContributors} active
                      citizens
                    </Text>
                  </View>
                  {myWardData.leaderboard.map((entry) => (
                    <View key={entry.id} style={styles.listRow}>
                      <Text style={styles.rowRank}>#{entry.rank}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rowName}>{entry.name}</Text>
                        <Text style={styles.rowWard}>{entry.current_streak}d streak</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.rowPoints}>{entry.total_points} pts</Text>
                        <Text style={styles.rowLitres}>{entry.total_litres} L</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {segment === 'battle' && (
                <View style={styles.listCard}>
                  {wardsBattle.map((w) => {
                    const pct = Math.round((w.total_litres / maxWardLitres) * 100);
                    return (
                      <View key={w.wardId} style={styles.battleRow}>
                        <View style={styles.battleTop}>
                          <Text style={styles.rowName}>
                            #{w.rank} {w.wardName}
                          </Text>
                          <Text style={styles.rowLitres}>{w.total_litres} L</Text>
                        </View>
                        <View style={styles.barTrack}>
                          <View style={[styles.barFill, { width: `${pct}%` }]} />
                        </View>
                        <View style={styles.battleMeta}>
                          <Users size={12} color={COLORS.textMuted} strokeWidth={1.75} />
                          <Text style={styles.battleCitizens}>
                            {w.active_citizens} citizens • {w.total_points} pts
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {myRank && (
        <View style={styles.stickyBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Trophy size={16} color={COLORS.primary} strokeWidth={1.75} />
            <Text style={styles.stickyText}>Your Current Rank: #{myRank.rank}</Text>
          </View>
          <Text style={styles.stickyMetrics}>
            {myRank.total_points} pts • {myRank.total_litres} L
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  container: { padding: 20, gap: 14, paddingBottom: 80 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  refreshText: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  tickerCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    ...SHADOW_CARD,
  },
  tickerHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tickerTitle: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  emptyText: { fontSize: 12, color: COLORS.textMuted, marginTop: 6 },
  tickerItem: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tickerUser: { fontSize: 12, fontWeight: '600', color: COLORS.textPrimary },
  tickerMeta: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  segmentBtnActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  segmentTextActive: { color: '#FFFFFF', fontWeight: '600' },
  mainGrid: { gap: 14 },
  mainGridWide: { flexDirection: 'row' },
  topThreeRow: { flexDirection: 'row', gap: 10 },
  topCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    gap: 4,
    ...SHADOW_CARD,
  },
  rankBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.primary,
  },
  topName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 4 },
  topWard: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted },
  topPoints: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.primary,
    marginTop: 4,
  },
  topLitres: { fontSize: 12, fontVariant: ['tabular-nums'], color: COLORS.secondary },
  listCard: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    overflow: 'hidden',
    ...SHADOW_CARD,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  rowRank: {
    width: 32,
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.textSecondary,
  },
  rowAvatar: { width: 32, height: 32, borderRadius: 16 },
  rowAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rowName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  rowWard: { fontFamily: FONTS.mono, fontSize: 11, color: COLORS.textMuted },
  rowPoints: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.textPrimary,
  },
  rowLitres: { fontSize: 12, fontVariant: ['tabular-nums'], color: COLORS.secondary },
  wardHeaderBox: {
    padding: 14,
    backgroundColor: COLORS.bg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  wardHeaderTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary },
  wardHeaderSub: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  battleRow: {
    padding: 14,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  battleTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barTrack: { height: 8, backgroundColor: COLORS.bg, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: COLORS.secondary, borderRadius: 4 },
  battleMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  battleCitizens: { fontSize: 11, color: COLORS.textMuted, fontVariant: ['tabular-nums'] },
  stickyBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stickyText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  stickyMetrics: {
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: COLORS.primary,
  },
});
