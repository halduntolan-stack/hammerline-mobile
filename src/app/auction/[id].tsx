import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { GlobalBrand, LotTile, StatusPill } from '@/components/global-ui';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuctionClock } from '@/hooks/use-auction-clock';
import { useRemote } from '@/hooks/use-remote';
import { categoryName } from '@/lib/category';
import { fetchAuctions, fetchLots } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/config';
import { formatCountdown, formatDate } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { mergeLotsWithLive, useLive } from '@/lib/live';

export default function AuctionDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { t, locale, localizeAuction, localizeLot } = useI18n();
  const { width } = useWindowDimensions();
  const { lots: liveLots } = useLive();
  const remote = useRemote(
    async (signal) => {
      const [auctions, lotData] = await Promise.all([fetchAuctions(signal), fetchLots(signal)]);
      return { auctions, lots: lotData.lots };
    },
    [id],
  );

  const auction = useMemo(() => {
    const found = remote.data?.auctions.find((a) => String(a.id) === String(id));
    return found ? localizeAuction(found) : null;
  }, [remote.data, id, localizeAuction]);
  const { labelKey, countdown, known } = useAuctionClock(auction?.status, auction?.startsAt, auction?.biddingClosesAt);
  const lots = useMemo(() => {
    const merged = mergeLotsWithLive(remote.data?.lots ?? [], liveLots);
    return merged
      .filter((lot) => String(lot.auctionId) === String(id))
      .map(localizeLot);
  }, [remote.data, liveLots, id, localizeLot]);
  const image = resolveMediaUrl(auction?.bannerImage || auction?.coverImage);
  const contentWidth = Math.min(width, 720) - Spacing.lg * 2;
  const tileWidth = (contentWidth - Spacing.md) / 2;

  if (remote.loading && !auction) {
    return <ScrollScreen><LoadingState label={t('common.loading')} /></ScrollScreen>;
  }
  if (!auction) {
    return (
      <ScrollScreen>
        <EmptyState title={t('notfound.title')} message={t('notfound.text')} actionLabel={t('common.back')} onAction={() => router.replace('/auctions')} />
      </ScrollScreen>
    );
  }
  if (remote.error) {
    return <ScrollScreen><ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /></ScrollScreen>;
  }

  return (
    <ScrollScreen refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/auctions'))} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <AppText variant="body" color={Colors.cream}>‹</AppText>
        </Pressable>
        <GlobalBrand compact />
        <View style={{ width: 36 }} />
      </View>
      {auction.sellerName ? (
        <AppText variant="title" color={Colors.gold} style={{ marginBottom: Spacing.sm }}>{auction.sellerName}</AppText>
      ) : null}
      <View style={styles.hero}>
        {/* Many covers carry the house's own lettering: the title stands under the picture, not on it. */}
        {image ? <Image source={{ uri: image }} style={styles.heroImage} contentFit="contain" transition={200} accessibilityLabel={auction.name} /> : null}
        <View style={styles.heroText}>
          <View style={styles.heroPill}><StatusPill status={auction.status} /></View>
          <AppText variant="display" color={Colors.white} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontSize: 24, lineHeight: 29, marginTop: Spacing.sm }}>
            {auction.name}
          </AppText>
        </View>
      </View>
      <View style={styles.meta}>
        {[
          ...(categoryName(auction.category, t) ? [[t('common.category'), categoryName(auction.category, t)]] : []),
          ...(auction.status === 'upcoming' && auction.startsAt ? [[t('auctions.opens'), formatDate(auction.startsAt, true, locale)]] : []),
          [t('auctions.closes'), auction.biddingClosesAt ? formatDate(auction.biddingClosesAt, true, locale) : '—'],
          ...(known ? [[t(labelKey), countdown.ended ? t('common.ended') : formatCountdown(countdown, locale)]] : []),
          [t('common.lots'), String(auction.lotCount ?? lots.length)],
        ].map(([label, value]) => (
          <View key={label} style={styles.metaRow}>
            <AppText variant="tiny" color={Colors.creamFaint}>{label}</AppText>
            <AppText variant="small" color={Colors.cream} style={{ flex: 1, textAlign: 'right' }}>{value}</AppText>
          </View>
        ))}
      </View>
      {auction.description ? (
        <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.md }}>
          {auction.description}
        </AppText>
      ) : null}
      <AppText variant="subtitle" color={Colors.cream} style={{ marginTop: Spacing.xl, marginBottom: Spacing.md }}>
        {t('auction.catalog')}
      </AppText>
      <View style={styles.grid}>
        {lots.map((lot) => (
          <LotTile key={lot.id} lot={lot} width={tileWidth} hideStatus startsAt={auction.startsAt} countdownAt={lot.endsAt || Number(auction.biddingClosesAt) || null} onPress={() => router.push(`/lot/${lot.id}` as never)} />
        ))}
      </View>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.lg }}>
        {t('auction.termsText')}
      </AppText>
      <View style={{ height: Spacing.xxl }} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.navySoft },
  hero: { width: '100%', borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.navyDeep },
  heroImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.navySoft },
  heroText: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  heroPill: { alignSelf: 'flex-start', borderRadius: Radius.pill, backgroundColor: Colors.paper },
  meta: { marginTop: Spacing.md, borderTopWidth: 1, borderTopColor: 'rgba(23,19,15,0.1)' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
