import { Platform } from 'react-native';

export const COLORS = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  primary: '#0F766E',
  primaryLight: '#CCFBF1',
  secondary: '#0369A1',
  secondaryLight: '#E0F2FE',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  verifiedBg: '#DCFCE7',
  verifiedText: '#166534',
  pendingBg: '#FEF3C7',
  pendingText: '#92400E',
  rejectedBg: '#FEE2E2',
  rejectedText: '#991B1B',
  danger: '#DC2626',
} as const;

export const FONTS = {
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    default: 'monospace',
  }),
};

export const SHADOW_CARD = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 1 },
  shadowOpacity: 0.04,
  shadowRadius: 2,
  elevation: 1,
};
