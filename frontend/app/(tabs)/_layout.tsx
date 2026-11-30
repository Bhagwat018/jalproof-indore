import React from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Tabs, usePathname, useRouter } from 'expo-router';
import { Archive, Droplets, Trophy, User as UserIcon, Video } from 'lucide-react-native';
import { COLORS } from '../../src/theme/tokens';

const NAV_ITEMS = [
  { href: '/(tabs)', path: '/', label: 'Record', Icon: Video },
  { href: '/(tabs)/vault', path: '/vault', label: 'Local Vault', Icon: Archive },
  { href: '/(tabs)/leaderboard', path: '/leaderboard', label: 'Leaderboard', Icon: Trophy },
  { href: '/(tabs)/profile', path: '/profile', label: 'Profile', Icon: UserIcon },
] as const;

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width >= 768;
  const pathname = usePathname();
  const router = useRouter();

  if (isDesktopWeb) {
    return (
      <View style={styles.desktopRoot}>
        <View style={styles.desktopShell}>
          <View style={styles.sidebar}>
            <View style={styles.brand}>
              <View style={styles.brandIcon}>
                <Droplets size={20} color={COLORS.primary} strokeWidth={1.75} />
              </View>
              <View>
                <Text style={styles.brandTitle}>JalProof</Text>
                <Text style={styles.brandSub}>Indore Civic</Text>
              </View>
            </View>

            <View style={styles.navList}>
              {NAV_ITEMS.map(({ href, path, label, Icon }) => {
                const active =
                  path === '/'
                    ? pathname === '/' || pathname === '/index'
                    : pathname.startsWith(path);
                return (
                  <Pressable
                    key={href}
                    style={[styles.navItem, active && styles.navItemActive]}
                    onPress={() => router.push(href as never)}
                  >
                    <Icon
                      size={18}
                      color={active ? COLORS.primary : COLORS.textSecondary}
                      strokeWidth={1.75}
                    />
                    <Text style={[styles.navLabel, active && styles.navLabelActive]}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.desktopContent}>
            <Tabs
              screenOptions={{
                headerShown: false,
                tabBarStyle: { display: 'none' },
              }}
            >
              <Tabs.Screen name="index" />
              <Tabs.Screen name="vault" />
              <Tabs.Screen name="leaderboard" />
              <Tabs.Screen name="profile" />
            </Tabs>
          </View>
        </View>
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: COLORS.surface },
        headerShadowVisible: false,
        headerTitleStyle: { color: COLORS.textPrimary, fontWeight: '600', fontSize: 16 },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Record',
          tabBarIcon: ({ color, size }) => (
            <Video size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="vault"
        options={{
          title: 'Local Vault',
          tabBarIcon: ({ color, size }) => (
            <Archive size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: 'Leaderboard',
          tabBarIcon: ({ color, size }) => (
            <Trophy size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <UserIcon size={size} color={color} strokeWidth={1.75} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  desktopRoot: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
  },
  desktopShell: {
    flex: 1,
    width: '100%',
    maxWidth: 1080,
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
  },
  sidebar: {
    width: 240,
    backgroundColor: COLORS.surface,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
    padding: 20,
    gap: 24,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  brandSub: { fontSize: 12, color: COLORS.textSecondary },
  navList: { gap: 4 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 6,
  },
  navItemActive: { backgroundColor: COLORS.primaryLight },
  navLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary },
  navLabelActive: { color: COLORS.primary, fontWeight: '600' },
  desktopContent: { flex: 1, backgroundColor: COLORS.bg },
});
