import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { StatusPill, GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import { useBidActions } from '@/hooks/use-bid-actions';
import { useRemote } from '@/hooks/use-remote';
import { fetchLot } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resolveMediaUrl } from '@/lib/config';
import { formatCountdown, formatDate, formatMoney, initials } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { getLotArtistName, getNextBidAmount, isBiddingOpen, sortBids } from '@/lib/lot';
import { useLive, useLiveLot } from '@/lib/live';
import type { Lot } from '@/lib/types';

export default function LotDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const lotId = rawId ?? '';
  const { t, locale, localizeLot } = useI18n();
  const { isAuthenticated } = useAuth();
  const { mergeLot, isOnline } = useLive();
  const remote = useRemote<Lot>((signal) => fetchLot(lotId, signal), [lotId]);
  const cached = useLiveLot(lotId);
  const [tab, setTab] = useState<'description' | 'bids'>('description');
  const [maxBid, setMaxBid] = useState('');

  useEffect(() => {
    if (remote.data) mergeLot(remote.data);
  }, [mergeLot, remote.data]);

  const raw = cached ?? remote.data;
  const lot = raw ? localizeLot(raw) : null;
  const countdown = useCountdown(lot?.endsAt);
  const bids = useMemo(() => sortBids(lot?.bids ?? []), [lot?.bids]);
  const open = lot ? isBiddingOpen(lot) : false;
  const hosted = lot?.hosting === 'platform';
  const bidActions = useBidActions(lot);
  const nextBid = lot ? getNextBidAmount(lot) : 0;
  const image = resolveMediaUrl(lot?.images?.[0] || lot?.img);
  const artist = lot ? getLotArtistName(lot) : '';
  const price = lot?.currentBid ?? lot?.startPrice ?? 0;

  if (remote.loading && !lot) {
    return (
      <ScrollScreen>
        <LoadingState label={t('common.loading')} />
      </ScrollScreen>
    );
  }
  if (!lot) {
    return (
      <ScrollScreen>
        <EmptyState title={t('notfound.title')} message={t('notfound.text')} actionLabel={t('common.back')} onAction={() => router.replace('/lots')} />
      </ScrollScreen>
    );
  }
  if (remote.error && !raw) {
    return (
      <ScrollScreen>
        <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} />
      </ScrollScreen>
    );
  }

  return (
    <ScrollScreen refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/lots'))} style={styles.back}>
          <AppText variant="body" color={Colors.cream}>‹</AppText>
        </Pressable>
        <GlobalBrand compact />
        <View style={{ width: 36 }} />
      </View>
      {!isOnline ? (
        <AppText variant="tiny" color={Colors.danger} style={{ marginBottom: Spacing.sm }}>
          {t('common.offline')}
        </AppText>
      ) : null}

      <View style={styles.imageWrap}>
        {image ? <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={220} /> : null}
        <View style={styles.imageBadge}>
          <StatusPill status={lot.status} />
        </View>
      </View>
      <View style={styles.metaRow}>
        <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
          {artist.toUpperCase()}
        </AppText>
        <AppText variant="tiny" color={Colors.creamFaint}>
          {t('common.lot')} {lot.lotNo}
        </AppText>
      </View>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 34, lineHeight: 38, marginTop: 4 }}>
        {lot.title}
      </AppText>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 6 }}>
        {[lot.year, lot.technique, lot.dims].filter(Boolean).join(' · ')}
      </AppText>

      <View style={styles.pricePanel}>
        <View style={styles.priceTop}>
          <AppText variant="tiny" color={Colors.creamFaint}>{t(lot.bidCount ? 'common.currentBid' : 'common.startingBid')}</AppText>
          <StatusPill status={open ? 'open' : lot.status} />
        </View>
        <AppText variant="display" color={Colors.cream} style={{ fontSize: 40, lineHeight: 44 }}>
          {formatMoney(price, locale)}
        </AppText>
        {hosted ? (
          <>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>
              {t('lot.hostedSaleText')}
            </AppText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm }}>
              <AppText variant="tiny" color={Colors.creamFaint}>{t('common.nextBid')}</AppText>
              <AppText variant="small" weight="700" color={Colors.gold}>{formatMoney(nextBid, locale)}</AppText>
            </View>
            <Button
              label={!isAuthenticated ? t('common.signInToBid') : open ? t('common.placeBid') : t('common.closed')}
              onPress={() => {
                if (!isAuthenticated) {
                  router.push('/login' as never);
                  return;
                }
                void bidActions.submitBid();
              }}
              disabled={!open || bidActions.pending === 'bid'}
              fullWidth
              style={{ marginTop: Spacing.md }}
            />
            {bidActions.feedback ? (
              <AppText variant="tiny" color={bidActions.feedback.tone === 'success' ? Colors.tealSoft : Colors.danger} style={{ marginTop: Spacing.sm }}>
                {bidActions.feedback.message}
              </AppText>
            ) : null}
            {isAuthenticated && open ? (
              <>
                <TextInput
                  value={maxBid}
                  onChangeText={setMaxBid}
                  keyboardType="number-pad"
                  placeholder={t('lot.autoBid')}
                  placeholderTextColor={Colors.creamFaint}
                  style={styles.autoInput}
                />
                <Button
                  label={t('lot.autoBid')}
                  onPress={() => void bidActions.submitAutobid(Number(maxBid))}
                  disabled={bidActions.pending === 'autobid' || !maxBid.trim()}
                  variant="outline"
                  fullWidth
                />
                <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.xs }}>{t('lot.autoBidHint')}</AppText>
              </>
            ) : null}
          </>
        ) : (
          <>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>
              {t('lot.partnerSaleText')}
            </AppText>
            <Button
              label={t('lot.openHouseSale')}
              onPress={() => {
                const url = lot.sellerWebsite || `https://hammerline.bid/${locale}/auctions/${lot.auctionId}`;
                void Linking.openURL(url);
              }}
              fullWidth
              style={{ marginTop: Spacing.md }}
            />
            <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.sm }}>
              {t('common.platformNotice')}
            </AppText>
          </>
        )}
      </View>

      <View style={styles.tabs}>
        {(['description', 'bids'] as const).map((key) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabActive]}>
            <AppText variant="tiny" weight="700" color={tab === key ? Colors.gold : Colors.creamFaint}>
              {(key === 'description' ? t('common.description') : t('lot.bidHistory')).toUpperCase()}
            </AppText>
          </Pressable>
        ))}
      </View>

      {tab === 'description' ? (
        <View style={{ gap: Spacing.md }}>
          <AppText variant="body" color={Colors.creamMuted}>
            {lot.desc || t('common.demo')}
          </AppText>
          <View style={styles.specs}>
            {[
              [t('common.estimate'), `${formatMoney(lot.estLow, locale)} – ${formatMoney(lot.estHigh, locale)}`],
              [t('common.startingBid'), formatMoney(lot.startPrice, locale)],
              [t('common.artist'), artist],
              [t('common.year'), String(lot.year ?? '—')],
              [t('common.technique'), lot.technique || '—'],
              [t('common.dimensions'), lot.dims || '—'],
              [t('auctions.closes'), lot.endsAt ? formatDate(lot.endsAt, true, locale) : '—'],
            ].map(([label, value]) => (
              <View key={label} style={styles.specRow}>
                <AppText variant="tiny" color={Colors.creamFaint}>{label}</AppText>
                <AppText variant="small" color={Colors.cream} style={{ flex: 1, textAlign: 'right' }}>{value}</AppText>
              </View>
            ))}
          </View>
          <AppText variant="small" color={Colors.creamMuted}>{t('auction.termsText')}</AppText>
          <AppText variant="small" color={Colors.creamMuted}>{t('lot.conditionText')}</AppText>
        </View>
      ) : (
        <View>
          {bids.length === 0 ? (
            <AppText variant="small" color={Colors.creamFaint}>{t('lot.noBids')}</AppText>
          ) : (
            bids.map((bid, i) => (
              <View key={`${bid.at}-${i}`} style={styles.bidRow}>
                <View style={styles.avatar}>
                  <AppText variant="tiny" color={Colors.gold}>{initials(bid.bidderName || bid.userName || '—')}</AppText>
                </View>
                <AppText variant="small" color={Colors.cream} style={{ flex: 1 }}>
                  {bid.isMine ? t('lot.you') : t('lot.privacy')}
                </AppText>
                <AppText variant="small" weight="700" color={Colors.cream}>{formatMoney(bid.amount ?? bid.price, locale)}</AppText>
              </View>
            ))
          )}
        </View>
      )}
      <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.md }}>
        {t('lot.shippingText')}
      </AppText>
      <View style={{ height: Spacing.xxl }} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.navySoft },
  imageWrap: { width: '100%', aspectRatio: 4 / 5, borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.navySoft },
  image: { width: '100%', height: '100%' },
  imageBadge: { position: 'absolute', left: 12, top: 12 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.md },
  eyebrow: { letterSpacing: 1.4, fontSize: 9 },
  pricePanel: { marginTop: Spacing.lg, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.navySoft, borderWidth: 1, borderColor: Colors.navyLine },
  priceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  autoInput: { height: 46, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navyDeep, color: Colors.cream, paddingHorizontal: Spacing.md, fontSize: 14, marginTop: Spacing.md, marginBottom: Spacing.sm },
  tabs: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.lg, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.1)' },
  tab: { paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.gold },
  specs: { borderTopWidth: 1, borderTopColor: 'rgba(23,19,15,0.1)' },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  bidRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.goldDim, alignItems: 'center', justifyContent: 'center' },
});
