import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';

import { StatusPill, GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useAuctionClock } from '@/hooks/use-auction-clock';
import { useBidActions, type BidPlan } from '@/hooks/use-bid-actions';
import { useRemote } from '@/hooks/use-remote';
import { buyerFees, vatLabel, vatNote } from '@/lib/fees';
import { fetchAuctions, fetchLot, fetchLots } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resolveMediaUrl } from '@/lib/config';
import { formatCountdown, formatDate, formatLotMoney, initials } from '@/lib/format';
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
  const { isAuthenticated, user } = useAuth();
  const { mergeLot, isOnline } = useLive();
  const remote = useRemote<Lot>((signal) => fetchLot(lotId, signal), [lotId]);
  const cached = useLiveLot(lotId);
  const [tab, setTab] = useState<'description' | 'condition' | 'shipping' | 'bids'>('description');
  const [typed, setTyped] = useState<string | null>(null);
  const [plan, setPlan] = useState<BidPlan | null>(null);
  const [bidError, setBidError] = useState('');
  const [imageOpen, setImageOpen] = useState(false);
  const [priceAlert, setPriceAlert] = useState(false);

  useEffect(() => {
    if (remote.data) mergeLot(remote.data);
  }, [mergeLot, remote.data]);

  const raw = cached ?? remote.data;
  const lot = raw ? localizeLot(raw) : null;
  const bids = useMemo(() => sortBids(lot?.bids ?? []), [lot?.bids]);
  const open = lot ? isBiddingOpen(lot) : false;
  const hosted = lot?.hosting === 'platform';
  const upcoming = lot?.status === 'upcoming';
  const auctionId = lot?.auctionId;
  const [opensAt, setOpensAt] = useState<string | number | null>(null);
  useEffect(() => {
    if (!upcoming || auctionId == null) { setOpensAt(null); return; }
    const controller = new AbortController();
    fetchAuctions(controller.signal)
      .then((list) => { if (!controller.signal.aborted) setOpensAt(list.find((a) => String(a.id) === String(auctionId))?.startsAt ?? null); })
      .catch(() => undefined);
    return () => controller.abort();
  }, [upcoming, auctionId]);
  const clock = useAuctionClock(lot?.status, opensAt, lot?.endsAt || lot?.auctionClosesAt);
  const opensLater = opensAt != null && new Date(opensAt).getTime() > Date.now();
  const bidActions = useBidActions(lot);
  const nextBid = lot ? getNextBidAmount(lot) : 0;
  const bidAmount = typed ?? String(nextBid || '');
  const image = resolveMediaUrl(lot?.images?.[0] || lot?.img);
  const artist = lot ? getLotArtistName(lot) : '';
  const price = Number(lot?.bidCount) > 0 ? (lot?.currentBid ?? lot?.startPrice ?? 0) : (lot?.startPrice ?? lot?.currentBid ?? 0);
  const money = (v: number | null | undefined) => formatLotMoney(v, locale, lot?.currency);
  const costHammer = Number(bidAmount || 0);
  const cost = buyerFees(costHammer, lot?.currentFees);
  const costVatNote = vatNote(cost, t);

  const amount = Number(bidAmount || 0);
  const step = lot?.nextIncrement || 100;
  // The box shows the next bid until the member enters an amount of their own.
  const choose = (value: string) => { setTyped(value); bidActions.clearFeedback(); setBidError(''); };
  const review = () => {
    if (!isAuthenticated) { router.push('/login' as never); return; }
    if (!(amount >= nextBid)) { setBidError(t('lot.minimumBid', { amount: money(nextBid) })); return; }
    setPlan({ now: bidActions.leading ? null : nextBid, max: Math.round(amount) });
  };
  const confirm = async () => {
    if (!plan) return;
    const confirmed = plan;
    setPlan(null);
    if (await bidActions.submitBid(confirmed)) setTyped(null);
  };
  const planCost = buyerFees(plan?.max ?? 0, lot?.currentFees);

  // When this live lot closes, automatically continue with the next live lot
  // of the same auction (sequential live round).
  useEffect(() => {
    if (!lot || !['sold', 'unsold', 'closed'].includes(String(lot.status))) return;
    let alive = true;
    const timer = setTimeout(() => {
      fetchLots()
        .then((res) => {
          const next = res.lots
            .filter((l) => String(l.auctionId) === String(lot.auctionId) && l.status === 'live')
            .sort((a, b) => (parseInt(String(a.lotNo), 10) || 0) - (parseInt(String(b.lotNo), 10) || 0))[0];
          if (alive && next && String(next.id) !== String(lot.id)) router.replace(`/lot/${next.id}` as never);
        })
        .catch(() => undefined);
    }, 600);
    return () => { alive = false; clearTimeout(timer); };
  }, [lot?.status, lot?.auctionId, lot?.id, router]);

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
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/lots'))} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.back')}>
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

      <Pressable onPress={() => image && setImageOpen(true)} style={styles.imageWrap}>
        {image ? <Image source={{ uri: image }} style={styles.image} contentFit="contain" transition={220} /> : null}
        <View style={styles.imageBadge}>
          <StatusPill status={lot.status} />
        </View>
      </Pressable>
      <View style={styles.metaRow}>
        <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
          {artist.toUpperCase()}
        </AppText>
        <AppText variant="tiny" color={Colors.creamFaint}>
          {t('common.lot')} {lot.lotNo}
        </AppText>
      </View>
      {lot.endsAt || lot.auctionClosesAt ? (
        <View style={styles.countdownRow}>
          <AppText variant="tiny" color={Colors.creamMuted}>{t(upcoming && !clock.known ? 'common.opensIn' : clock.labelKey)}</AppText>
          <AppText variant="small" weight="700" color={Colors.gold}>{clock.known ? formatCountdown(clock.countdown, locale) : '—'}</AppText>
        </View>
      ) : null}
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
          {money(price)}
        </AppText>
        {hosted ? (
          <>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('lot.hostedSaleText')}</AppText>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm }}>
              <AppText variant="tiny" color={Colors.creamFaint}>{t('common.nextBid')}</AppText>
              <AppText variant="small" weight="700" color={Colors.gold}>{money(nextBid)}</AppText>
            </View>
            <AppText variant="tiny" weight="700" color={Colors.cream} style={{ marginTop: Spacing.md, marginBottom: 6 }}>{t(bidActions.leading ? 'lot.increaseBid' : 'lot.placeBid').toUpperCase()}</AppText>
            <View style={[styles.bidStepper, !open && { opacity: 0.45 }]}>
              <Pressable disabled={!open} style={styles.stepBtn} onPress={() => choose(String(Math.max(nextBid, (amount || nextBid) - step)))}><AppText variant="subtitle" color={Colors.cream}>−</AppText></Pressable>
              <TextInput editable={open} accessibilityState={{ disabled: !open }} value={open ? bidAmount : String(nextBid || '')} onChangeText={(v) => choose(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" style={styles.bidInput} />
              <Pressable disabled={!open} style={styles.stepBtn} onPress={() => choose(String((amount || nextBid) + step))}><AppText variant="subtitle" color={Colors.cream}>+</AppText></Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md }}>
              {open ? <Button label={t('common.cancel')} variant="outline" onPress={() => choose(String(nextBid))} style={{ flex: 1 }} /> : null}
              <Button
                label={open ? t(isAuthenticated ? 'common.continue' : 'common.signInToBid') : upcoming ? (opensLater ? t('lot.biddingOpens', { date: formatDate(opensAt, true, locale) }) : t('lot.biddingNotOpen')) : t('common.closed')}
                onPress={review}
                loading={bidActions.pending === 'bid'}
                disabled={!open || bidActions.pending === 'bid'}
                style={{ flex: 1 }}
              />
            </View>
            <AppText variant="tiny" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('lot.autoBidHint')}</AppText>
            {open && bidActions.leading ? <AppText variant="small" weight="700" color={Colors.tealSoft} style={{ marginTop: Spacing.sm }}>{t('lot.alreadyHighest')}</AppText> : null}
            {open && bidActions.maximum ? (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm }}>
                <AppText variant="small" color={Colors.creamMuted}>{t('lot.yourMaximum')}</AppText>
                <AppText variant="small" weight="700" color={Colors.cream}>{money(bidActions.maximum)}</AppText>
              </View>
            ) : null}
            {bidError ? <AppText variant="small" weight="700" color={Colors.danger} style={{ marginTop: Spacing.sm }}>{bidError}</AppText> : null}
            {bidActions.feedback ? (
              <AppText variant="small" weight="700" color={bidActions.feedback.tone === 'success' ? Colors.tealSoft : Colors.danger} style={{ marginTop: Spacing.sm }}>{bidActions.feedback.message}</AppText>
            ) : null}
          </>
        ) : (
          <>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('lot.partnerSaleText')}</AppText>
            <Button label={t('lot.openHouseSale')} onPress={() => { const url = lot.sellerWebsite || `https://hammerline.bid/${locale}/auctions/${lot.auctionId}`; void Linking.openURL(url); }} fullWidth style={{ marginTop: Spacing.md }} />
            <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.sm }}>{t('common.platformNotice')}</AppText>
          </>
        )}
      </View>

      <View style={styles.actionsRow}>
        <Pressable onPress={() => void bidActions.follow()}><AppText variant="tiny" weight="700" color={lot.following ? Colors.gold : Colors.creamMuted}>{lot.following ? t('lot.following') : t('lot.follow')}</AppText></Pressable>
        <Pressable onPress={() => setPriceAlert((v) => !v)}><AppText variant="tiny" weight="700" color={priceAlert ? Colors.gold : Colors.creamMuted}>{t('lot.priceAlert')}</AppText></Pressable>
        <Pressable onPress={() => void Share.share({ message: `${lot.title} — ${money(price)} · ${lot.auction || ''}` })}><AppText variant="tiny" weight="700" color={Colors.creamMuted}>{t('lot.share')}</AppText></Pressable>
      </View>

      <View style={styles.costCalc}>
        <AppText variant="tiny" weight="700" color={Colors.cream} style={{ marginBottom: 6 }}>{t('lot.costCalculator')}</AppText>
        <AppText variant="tiny" color={Colors.creamMuted} style={{ marginBottom: 8 }}>{t('lot.costCalculatorText')}</AppText>
        <View style={{ flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' }}>
          <TextInput value={bidAmount} onChangeText={(v) => choose(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" style={[styles.bidInput, { flex: 1 }]} />
          <AppText variant="small" weight="700" color={Colors.cream}>{money(cost.total)}</AppText>
        </View>
        <View style={{ marginTop: 8, gap: 4 }}>
          {[
            [`${t('common.buyersPremium')} (${cost.commissionRatePct}%)`, money(cost.commission)],
            [cost.vatSet ? vatLabel(cost, t) : t('common.vat'), cost.vatSet ? money(cost.vat) : '—'],
          ].map(([label, value]) => (
            <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }}>
              <AppText variant="tiny" color={Colors.creamMuted} style={{ flex: 1 }}>{label}</AppText>
              <AppText variant="tiny" color={Colors.creamMuted}>{value}</AppText>
            </View>
          ))}
        </View>
        {costVatNote ? <AppText variant="tiny" color={Colors.creamMuted} style={{ marginTop: 6 }}>{costVatNote}</AppText> : null}
        <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: 6 }}>{t('lot.costCalculatorNote')}</AppText>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {(['description', 'condition', 'shipping', 'bids'] as const).map((key) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabActive]}>
            <AppText variant="tiny" weight="700" color={tab === key ? Colors.gold : Colors.creamFaint}>
              {(({ description: t('common.description'), condition: t('lot.condition'), shipping: t('lot.shippingCollection'), bids: t('lot.bidHistory') } as Record<string, string>)[key]).toUpperCase()}
            </AppText>
          </Pressable>
        ))}
      </ScrollView>

      {tab === 'description' ? (
        <View style={{ gap: Spacing.md }}>
          <AppText variant="body" color={Colors.creamMuted}>
            {lot.desc || '—'}
          </AppText>
          <View style={styles.specs}>
            {[
              [t('common.estimate'), `${money(lot.estLow)} – ${money(lot.estHigh)}`],
              [t('common.startingBid'), money(lot.startPrice)],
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
      ) : tab === 'condition' ? (
        <AppText variant="body" color={Colors.creamMuted}>{String(lot.condition || t('lot.conditionText'))}</AppText>
      ) : tab === 'shipping' ? (
        <AppText variant="body" color={Colors.creamMuted}>{t('lot.shippingText')}</AppText>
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
                  {bid.isMine || (user?.id != null && String(bid.userId) === String(user.id)) ? t('lot.you') : t('lot.privacy')}
                </AppText>
                <AppText variant="small" weight="700" color={Colors.cream}>{money(bid.amount ?? bid.price)}</AppText>
              </View>
            ))
          )}
        </View>
      )}
      <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.md }}>
        {t('lot.shippingText')}
      </AppText>
      <Modal visible={imageOpen} transparent animationType="fade" onRequestClose={() => setImageOpen(false)}>
        <Pressable style={styles.imageModal} onPress={() => setImageOpen(false)}>
          {image ? <Image source={{ uri: image }} style={styles.imageModalImg} contentFit="contain" /> : null}
          <AppText variant="tiny" color={Colors.cream} style={{ textAlign: 'center', marginTop: 12 }}>{t('common.tapToClose')}</AppText>
        </Pressable>
      </Modal>

      <Modal visible={!!plan} transparent animationType="fade" onRequestClose={() => setPlan(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <AppText variant="title" color={Colors.cream}>{t('lot.confirmBidTitle')}</AppText>
            {plan && plan.now != null ? (
              <>
                <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.md }}>{t('lot.bidNow')}</AppText>
                <AppText variant="display" color={Colors.cream} style={{ fontSize: 32 }}>{money(plan.now)}</AppText>
              </>
            ) : <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.md }}>{t('lot.alreadyHighest')}</AppText>}
            {plan && plan.max !== plan.now ? (
              <>
                <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.md }}>{t('lot.yourMaximum')}</AppText>
                <AppText variant="display" color={Colors.cream} style={{ fontSize: 32 }}>{money(plan.max)}</AppText>
                <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 4 }}>{t('lot.autoBidHint')}</AppText>
              </>
            ) : null}
            <View style={{ marginTop: Spacing.md, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.navyLine, gap: 4 }}>
              {[
                [`${t('common.buyersPremium')} (${planCost.commissionRatePct}%)`, money(planCost.commission)],
                ...(planCost.vatSet ? [[vatLabel(planCost, t), money(planCost.vat)]] : []),
                [plan && plan.max !== plan.now ? t('lot.totalAtMaximum') : t('common.total'), money(planCost.total)],
              ].map(([label, value], i, rows) => (
                <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }}>
                  <AppText variant="small" weight={i === rows.length - 1 ? '700' : undefined} color={i === rows.length - 1 ? Colors.cream : Colors.creamMuted} style={{ flex: 1 }}>{label}</AppText>
                  <AppText variant="small" weight={i === rows.length - 1 ? '700' : undefined} color={i === rows.length - 1 ? Colors.cream : Colors.creamMuted}>{value}</AppText>
                </View>
              ))}
              {vatNote(planCost, t) ? <AppText variant="tiny" color={Colors.creamMuted} style={{ marginTop: 4 }}>{vatNote(planCost, t)}</AppText> : null}
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg }}>
              <Button label={t('common.cancel')} variant="outline" onPress={() => setPlan(null)} style={{ flex: 1 }} />
              <Button label={t('lot.confirmBid')} onPress={() => void confirm()} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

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
  countdownRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.sm, paddingVertical: 8, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.md, backgroundColor: Colors.navySoft },
  eyebrow: { letterSpacing: 1.4, fontSize: 9 },
  pricePanel: { marginTop: Spacing.lg, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.navySoft, borderWidth: 1, borderColor: Colors.navyLine },
  priceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  bidStepper: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stepBtn: { width: 46, height: 46, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.navy },
  bidInput: { minWidth: 0, flex: 1, height: 46, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navy, color: Colors.cream, paddingHorizontal: Spacing.md, fontSize: 16, textAlign: 'center' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm, paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.1)' },
  costCalc: { marginTop: Spacing.lg, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navySoft },
  imageModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: Spacing.lg },
  imageModalImg: { width: '100%', height: '78%' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: Spacing.lg },
  modalCard: { backgroundColor: Colors.navy, borderRadius: Radius.lg, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.navyLine },
  tabs: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.lg, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.1)', paddingRight: Spacing.lg },
  tab: { paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: Colors.gold },
  specs: { borderTopWidth: 1, borderTopColor: 'rgba(23,19,15,0.1)' },
  specRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  bidRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  avatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.goldDim, alignItems: 'center', justifyContent: 'center' },
});
