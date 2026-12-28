import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Radius } from '@/constants/theme';
import { resolveMediaUrl } from '@/lib/config';
import { getLotImage } from '@/lib/lot';
import type { Lot } from '@/lib/types';

import { AppText } from './ui/text';

const PALETTES: [string, string][] = [
  ['#16324a', '#07131f'],
  ['#12353a', '#07131f'],
  ['#2b2413', '#17130f'],
  ['#1d2a3f', '#07131f'],
];

function paletteFor(seed: string | number): [string, string] {
  const text = String(seed);
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 997;
  return PALETTES[hash % PALETTES.length];
}

/**
 * Lot görseli; görsel yoksa lot numarası ile markalı bir gradyan kapak gösterilir.
 * expo-image hem raster hem SVG kaynakları destekler (iOS/Android/web).
 */
export function LotArtwork({
  lot,
  style,
  imageUrl,
  contentFit = 'cover',
  showLotNo = true,
}: {
  lot: Lot;
  style?: StyleProp<ViewStyle>;
  imageUrl?: string;
  contentFit?: 'cover' | 'contain';
  showLotNo?: boolean;
}) {
  const raw = imageUrl ?? getLotImage(lot);
  const uri = resolveMediaUrl(raw);
  const palette = paletteFor(lot.id ?? lot.title ?? 'lot');

  return (
    <View style={[styles.wrapper, style]}>
      <LinearGradient colors={palette} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.decorRing} />
      {showLotNo && lot.lotNo !== undefined && lot.lotNo !== null ? (
        <View style={styles.lotNoWrap}>
          <AppText variant="tiny" color={Colors.creamFaint} style={styles.lotNoText}>
            LOT {lot.lotNo}
          </AppText>
        </View>
      ) : null}
      {!uri ? (
        <View style={styles.monogramWrap}>
          <AppText variant="title" color="rgba(201,162,39,0.55)" style={styles.monogram}>
            {String(lot.lotNo ?? '✦')}
          </AppText>
        </View>
      ) : null}
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit}
          transition={220}
          cachePolicy="memory-disk"
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: Colors.navySoft,
    borderRadius: Radius.md,
  },
  decorRing: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
    borderColor: 'rgba(201,162,39,0.16)',
  },
  lotNoWrap: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(7,19,31,0.6)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  lotNoText: { letterSpacing: 0.8 },
  monogramWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogram: { fontSize: 30, opacity: 0.85 },
});
