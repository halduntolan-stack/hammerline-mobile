import { Platform } from 'react-native';

/**
 * Müzayede Dünyası tasarım dili.
 *
 * Renkler web sitesinin paletinden alınmıştır:
 *  - krem         #f5efe3  (ana zemin)
 *  - mürekkep     #17130f  (metin)
 *  - altın        #aa7c24  (vurgu / birincil eylem)
 *  - teal         #0f766e  (canlı / ikincil vurgu)
 */
export const Colors = {
  navy: '#f5efe3',
  navyDeep: '#17130f',
  navySoft: '#fffaf0',
  navyLine: 'rgba(23, 19, 15, 0.16)',
  gold: '#aa7c24',
  goldSoft: '#c9a24f',
  goldDim: 'rgba(170, 124, 36, 0.12)',
  paper: '#f5efe3',
  paperMuted: 'rgba(245, 239, 227, 0.74)',
  cream: '#17130f',
  creamMuted: 'rgba(23, 19, 15, 0.66)',
  creamFaint: 'rgba(23, 19, 15, 0.46)',
  teal: '#0f766e',
  tealSoft: '#14b8a6',
  tealDim: 'rgba(15, 118, 110, 0.18)',
  danger: '#e0614f',
  dangerDim: 'rgba(224, 97, 79, 0.16)',
  white: '#ffffff',
  black: '#000000',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

/**
 * Başlıklarda serif (müzayede prestiji), gövdede sistem sans-serif kullanıyoruz.
 * Platforma özel font aileleri seçildi; ek font dosyası indirmeye gerek yok.
 */
export const Fonts = {
  serif: Platform.select({
    ios: 'ui-serif',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }) as string,
  sans: Platform.select({
    ios: 'system-ui',
    android: 'sans-serif',
    web: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
    default: 'sans-serif',
  }) as string,
  mono: Platform.select({
    ios: 'ui-monospace',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    default: 'monospace',
  }) as string,
};

export const Typography = {
  display: { fontFamily: Fonts.serif, fontSize: 30, lineHeight: 36, letterSpacing: 0.2 },
  title: { fontFamily: Fonts.serif, fontSize: 23, lineHeight: 29 },
  subtitle: { fontFamily: Fonts.serif, fontSize: 19, lineHeight: 25 },
  body: { fontFamily: Fonts.sans, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 18 },
  tiny: { fontFamily: Fonts.sans, fontSize: 11, lineHeight: 15 },
  label: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.0,
  },
  numeric: {
    fontFamily: Fonts.sans,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700' as const,
    fontVariant: ['tabular-nums' as const],
  },
};

export const Shadow = {
  card: Platform.select({
    ios: {
      shadowColor: Colors.black,
      shadowOpacity: 0.28,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 4 },
    default: {},
  }),
  float: Platform.select({
    ios: {
      shadowColor: Colors.black,
      shadowOpacity: 0.35,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
    },
    android: { elevation: 8 },
    default: {},
  }),
};

/** İçerik genişliği — tablet/web'de okunabilirlik için sınırlıyoruz. */
export const MaxContentWidth = 720;
