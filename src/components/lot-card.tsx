import { useRouter } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';
import { getLotArtistName, getLotStatusLabel, getPriceInfo, isBiddingOpen } from '@/lib/lot';
import type { Lot } from '@/lib/types';

import { LotArtwork } from './lot-artwork';
import { LotCountdown } from './countdown';
import { Badge } from './ui/feedback';
import { AppText } from './ui/text';

type Props = {
  lot: Lot;
  variant?: 'grid' | 'row';
  /** Canlı bağlantıdan güncellenen lotlarda küçük bir "canlı" işareti. */
  highlight?: boolean;
};

export const LotCard = memo(function LotCard({ lot, variant = 'grid', highlight = false }: Props) {
  const router = useRouter();
  const { t } = useI18n();
  const price = getPriceInfo(lot);
  const status = getLotStatusLabel(lot);
  const artist = getLotArtistName(lot);
  const biddingOpen = isBiddingOpen(lot);
  const endedLabel = biddingOpen ? 'Kapanış bekleniyor' : status.label;

  const open = () => router.push(`/lot/${lot.id}`);

  if (variant === 'row') {
    return (
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${lot.title ?? 'Lot'} details`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        <LotArtwork lot={lot} style={styles.rowImage} showLotNo={false} />
        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <AppText variant="tiny" color={Colors.gold} style={styles.lotNo}>
              LOT {lot.lotNo ?? '—'}
            </AppText>
            {highlight ? <Badge label={t('status.live')} tone="live" dot /> : null}
          </View>
          <AppText variant="small" weight="600" color={Colors.cream} numberOfLines={2}>
            {lot.title ?? 'İsimsiz lot'}
          </AppText>
          <AppText variant="tiny" color={Colors.creamFaint} numberOfLines={1}>
            {[artist, lot.auction ? String(lot.auction) : null].filter(Boolean).join(' · ')}
          </AppText>
          <View style={styles.rowBottom}>
            <View>
              <AppText variant="tiny" color={Colors.creamFaint}>
                {price.label}
              </AppText>
              <AppText variant="small" weight="700" color={Colors.gold}>
                {formatMoney(price.amount)}
              </AppText>
            </View>
            <View style={styles.rowRight}>
              <LotCountdown
                endsAt={lot.endsAt}
                compact
                endedLabel={endedLabel}
                endedTone={biddingOpen ? 'muted' : 'danger'}
              />
              <AppText variant="tiny" color={Colors.creamFaint}>
                {status.label} · {lot.bidCount ?? 0} teklif
              </AppText>
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${lot.title ?? 'Lot'} details`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <LotArtwork lot={lot} style={styles.gridImage} />
      <View style={styles.gridBody}>
        <View style={styles.gridMetaRow}>
          <AppText variant="tiny" color={Colors.creamFaint} numberOfLines={1} style={styles.flex}>
            {artist || String(lot.auction ?? '')}
          </AppText>
          {highlight ? <Badge label={t('status.live')} tone="live" dot /> : null}
        </View>
        <AppText variant="small" weight="600" color={Colors.cream} numberOfLines={2} style={styles.gridTitle}>
          {lot.title ?? 'İsimsiz lot'}
        </AppText>
        <View style={styles.gridBottom}>
          <View style={styles.gridPriceRow}>
            <AppText variant="tiny" color={Colors.creamFaint}>
              {price.label}
            </AppText>
            <AppText variant="tiny" color={Colors.creamFaint}>
              {lot.bidCount ?? 0} teklif
            </AppText>
          </View>
          <AppText variant="small" weight="700" color={Colors.gold} numberOfLines={1}>
            {formatMoney(price.amount)}
          </AppText>
          <View style={styles.gridCountdown}>
            <LotCountdown
              endsAt={lot.endsAt}
              compact
              endedLabel={endedLabel}
              endedTone={biddingOpen ? 'muted' : 'danger'}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    borderRadius: Radius.lg,
    backgroundColor: Colors.navySoft,
    borderWidth: 1,
    borderColor: Colors.navyLine,
    overflow: 'hidden',
  },
  gridImage: { width: '100%', aspectRatio: 1.18, borderRadius: 0 },
  gridBody: { padding: Spacing.md, gap: 5 },
  gridMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gridTitle: { minHeight: 38 },
  gridBottom: { gap: 2, marginTop: 2 },
  gridPriceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  gridCountdown: { marginTop: 1 },
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.lg,
    backgroundColor: Colors.navySoft,
    borderWidth: 1,
    borderColor: Colors.navyLine,
  },
  rowImage: { width: 96, height: 96, borderRadius: Radius.md },
  rowBody: { flex: 1, gap: 3, justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lotNo: { letterSpacing: 0.8 },
  rowBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 },
  rowRight: { alignItems: 'flex-end', gap: 2 },
  pressed: { opacity: 0.86 },
});
