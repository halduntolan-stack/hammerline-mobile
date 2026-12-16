import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { resolveMediaUrl } from '@/lib/config';
import { formatDate } from '@/lib/format';
import type { Auction } from '@/lib/types';

import { Badge, type Tone } from './ui/feedback';
import { AppText } from './ui/text';

export function auctionStatusMeta(status?: string): { key: 'status.live' | 'status.open' | 'status.upcoming' | 'status.closed'; tone: Tone } {
  switch ((status ?? '').toLowerCase()) {
    case 'live':
      return { key: 'status.live', tone: 'live' };
    case 'open':
      return { key: 'status.open', tone: 'gold' };
    case 'scheduled':
    case 'upcoming':
      return { key: 'status.upcoming', tone: 'gold' };
    case 'past':
    case 'ended':
    case 'closed':
      return { key: 'status.closed', tone: 'muted' };
    default:
      return { key: 'status.closed', tone: 'muted' };
  }
}

/**
 * Müzayede kartı: üstte kapak görseli, altta lacivert bilgi paneli.
 * Metinler görselin üzerine binmediği için metinli kapak afişlerinde de okunaklı kalır.
 */
export function AuctionCard({
  auction,
  variant = 'large',
}: {
  auction: Auction;
  variant?: 'large' | 'compact';
}) {
  const router = useRouter();
  const { t } = useI18n();
  const meta = auctionStatusMeta(auction.status);
  const cover = resolveMediaUrl(auction.coverImage);
  const compact = variant === 'compact';
  const categoryLabel = auction.category === 'resim-heykel' ? t('category.resim-heykel') : auction.category;
  const dateText = (auction.dateLabel ?? '').trim() || (auction.startsAt ? formatDate(auction.startsAt, false) : '');
  const locationText = (auction.location ?? '').trim();

  return (
    <Pressable
      onPress={() => router.push(`/auction/${auction.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${auction.name ?? 'Auction'} details`}
      style={({ pressed }) => [styles.card, compact ? styles.compactCard : styles.largeCard, pressed && styles.pressed]}>
      <View style={[styles.cover, compact ? styles.coverCompact : styles.coverLarge]}>
        <LinearGradient
          colors={[Colors.navySoft, Colors.navy]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <AppText variant="display" color="rgba(201,162,39,0.18)" style={styles.watermark}>
          {(auction.category ?? auction.name ?? 'M').slice(0, 1).toLocaleUpperCase('tr-TR')}
        </AppText>
        {cover ? (
          <Image
            source={{ uri: cover }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            transition={200}
            cachePolicy="memory-disk"
          />
        ) : null}
        <LinearGradient
          colors={['rgba(7,19,31,0.55)', 'rgba(7,19,31,0.02)']}
          style={styles.topShade}
        />
        <View style={styles.topRow}>
          <Badge label={t(meta.key)} tone={meta.tone} dot={meta.tone === 'live'} />
          {categoryLabel ? <Badge label={categoryLabel} tone="muted" /> : null}
        </View>
      </View>

      <View style={styles.body}>
        <AppText variant={compact ? 'subtitle' : 'title'} color={Colors.cream} numberOfLines={2}>
          {auction.name ?? 'Auction'}
        </AppText>
        {dateText || locationText ? (
          <View style={styles.metaRow}>
            {dateText ? (
              <AppText variant="tiny" color={Colors.creamMuted} numberOfLines={1}>
                {dateText}
              </AppText>
            ) : null}
            {dateText && locationText ? (
              <AppText variant="tiny" color={Colors.creamFaint}>
                ·
              </AppText>
            ) : null}
            {locationText ? (
              <AppText variant="tiny" color={Colors.creamMuted} numberOfLines={1} style={styles.metaFlex}>
                {locationText}
              </AppText>
            ) : null}
          </View>
        ) : null}
        <View style={styles.footerRow}>
          <AppText variant="tiny" color={Colors.gold} weight="700">
            {auction.lotCount ?? 0} lot
          </AppText>
          {auction.sellerName ? (
            <AppText variant="tiny" color={Colors.creamFaint} numberOfLines={1} style={styles.metaFlex}>
              {auction.sellerName}
            </AppText>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.navyLine,
    backgroundColor: Colors.navySoft,
  },
  largeCard: { marginBottom: Spacing.md },
  compactCard: { width: 250 },
  pressed: { opacity: 0.88 },
  cover: { width: '100%', backgroundColor: Colors.navySoft, overflow: 'hidden' },
  coverLarge: { height: 150 },
  coverCompact: { height: 120 },
  topShade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 64,
  },
  topRow: {
    flexDirection: 'row',
    gap: 6,
    padding: Spacing.md,
    flexWrap: 'wrap',
  },
  body: {
    padding: Spacing.lg,
    gap: 5,
    borderTopWidth: 1,
    borderTopColor: 'rgba(23,19,15,0.06)',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaFlex: { flexShrink: 1 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 3,
    gap: 8,
  },
  watermark: {
    position: 'absolute',
    alignSelf: 'center',
    top: 12,
    fontSize: 96,
    opacity: 0.6,
  },
});
