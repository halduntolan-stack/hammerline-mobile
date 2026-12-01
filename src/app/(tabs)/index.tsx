import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { AuctionTile, GlobalBrand, HeaderActions, LanguagePicker, LotTile, SectionHead, StatusPill } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { ConnectionBanner, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchAuctions, fetchLots } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resolveMediaUrl } from '@/lib/config';
import { formatCountdown, computeCountdown } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { mergeLotsWithLive, useLive } from '@/lib/live';
import type { Auction, Lot } from '@/lib/types';

export default function HomeScreen() {
  const router = useRouter();
  const { t, locale, translations, settings, localizeLot, localizeAuction } = useI18n();
  const { isAuthenticated } = useAuth();
  const { lots: liveLots, status, isOnline } = useLive();
  const [langOpen, setLangOpen] = useState(false);
  const lotsRemote = useRemote((signal) => fetchLots(signal), []);
  const auctionsRemote = useRemote((signal) => fetchAuctions(signal), []);

  const allLots = mergeLotsWithLive(lotsRemote.data?.lots ?? [], liveLots);
  const translatedIds = new Set(Object.keys(translations?.lots ?? {}));
  const lots = allLots
    .filter((lot) => translatedIds.size === 0 || translatedIds.has(String(lot.id)))
    .map(localizeLot);
  const translatedAuctionIds = new Set(Object.keys(translations?.auctions ?? {}));
  const auctions = (auctionsRemote.data ?? [])
    .filter((a) => translatedAuctionIds.size === 0 || translatedAuctionIds.has(String(a.id)))
    .map(localizeAuction);
  const ongoing = auctions.filter((a) => a.status === 'open' || a.status === 'live');
  const feature = ongoing[0] ?? null;
  const featureLots = feature ? lots.filter((l) => String(l.auctionId) === String(feature.id)) : lots;
  const heroLot = featureLots.find((l) => l.images?.length) ?? lots.find((l) => l.images?.length);
  const heroImage = resolveMediaUrl(heroLot?.images?.[0]);
  const countdown = computeCountdown(feature?.biddingClosesAt ?? null);
  const past = auctions.filter((auction) => {
    if (auction.status !== 'past') return false;
    const end = Number(auction.biddingClosesAt) || Math.max(0, ...lots.filter((l) => String(l.auctionId) === String(auction.id) && l.endsAt).map((l) => Number(l.endsAt)));
    const sellerSetting = auction.sellerId != null ? settings?.sellers?.[String(auction.sellerId)] : null;
    const days = auction.sellerId != null ? (sellerSetting?.keepPastAuctions ? 3 : 0) : settings?.platformArchiveDays ?? 3;
    return days > 0 && end > 0 && Date.now() - end <= days * 86400000;
  });

  return (
    <ScrollScreen bottomPadding={110} refreshing={lotsRemote.refreshing} onRefresh={() => { lotsRemote.refresh(); auctionsRemote.refresh(); }}>
      <View style={styles.header}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => router.push(isAuthenticated ? '/profile' : '/login')} />
      </View>

      {!isOnline ? (
        <ConnectionBanner title={t('common.offline')} description={t('error.network')} tone="danger" />
      ) : null}

      <View style={styles.hero}>
        <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
          {t('home.eyebrow').toUpperCase()}
        </AppText>
        <AppText variant="display" color={Colors.cream} style={styles.heroTitle}>
          {t('home.title')} <AppText variant="display" color={Colors.gold} style={styles.heroTitle}>{t('home.accent')}</AppText>
        </AppText>
        <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.md }}>
          {t('home.subtitle')}
        </AppText>
        <View style={styles.heroActions}>
          <Button label={t('home.how')} onPress={() => router.push('/about' as never)} />
        </View>
      </View>

      {heroImage ? (
        <View style={styles.heroImageWrap}>
          <Image source={{ uri: heroImage }} style={styles.heroImage} contentFit="cover" transition={250} />
          <View style={styles.heroOverlay}>
            <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
              {t('home.liveEyebrow').toUpperCase()}
            </AppText>
            <AppText variant="title" color={Colors.paper} numberOfLines={2}>
              {feature?.name ?? t('home.liveTitle')}
            </AppText>
            {feature ? (
              <View style={styles.heroMeta}>
                <StatusPill status={feature.status} />
                <AppText variant="small" color={Colors.paper}>
                  {formatCountdown(countdown, locale)}
                </AppText>
              </View>
            ) : null}
          </View>
        </View>
      ) : null}

      {lotsRemote.loading && !lots.length ? <LoadingState label={t('common.loading')} /> : null}

      <SectionHead title={t('home.ongoingTitle')} eyebrow={t('home.ongoingEyebrow')} action={t('home.viewAll')} onAction={() => router.push('/auctions' as never)} />
      <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
        {t('home.ongoingSubtitle')}
      </AppText>
      {ongoing.slice(0, 4).map((auction) => {
        const boardLots = lots.filter((lot) => String(lot.auctionId) === String(auction.id)).slice(0, 10);
        return (
          <View key={auction.id} style={{ marginBottom: Spacing.xl }}>
            <AuctionTile auction={auction} onPress={() => router.push(`/auction/${auction.id}` as never)} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: Spacing.lg, gap: Spacing.md }}>
              {boardLots.map((lot) => (
                <LotTile key={lot.id} lot={lot} onPress={() => router.push(`/lot/${lot.id}` as never)} />
              ))}
            </ScrollView>
            <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.sm }}>
              {boardLots.length} {t('common.lots')}
            </AppText>
          </View>
        );
      })}

      {past.length > 0 ? (
        <>
          <SectionHead title={t('home.pastTitle')} eyebrow={t('home.pastEyebrow')} action={t('home.viewAll')} onAction={() => router.push('/auctions' as never)} />
          <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
            {t('home.pastSubtitle')}
          </AppText>
          {past.slice(0, 2).map((auction) => (
            <AuctionTile key={auction.id} auction={auction} onPress={() => router.push(`/auction/${auction.id}` as never)} />
          ))}
          <AppText variant="tiny" color={Colors.creamFaint} style={{ marginBottom: Spacing.lg }}>
            {t('home.pastNote')}
          </AppText>
        </>
      ) : null}

      <SectionHead title={t('home.howTitle')} />
      {[
        ['01', t('home.step1'), t('home.step1Desc')],
        ['02', t('home.step2'), t('home.step2Desc')],
        ['03', t('home.step3'), t('home.step3Desc')],
      ].map(([num, title, desc]) => (
        <View style={styles.step} key={num}>
          <AppText variant="title" color={Colors.gold} style={{ width: 38 }}>
            {num}
          </AppText>
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle" color={Colors.cream}>
              {title}
            </AppText>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 2 }}>
              {desc}
            </AppText>
          </View>
        </View>
      ))}

      <View style={styles.cta}>
        <AppText variant="title" color={Colors.cream}>
          {t('home.ctaSub')}
        </AppText>
        <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 6 }}>
          {t('home.cta')}
        </AppText>
        <Button
          label={isAuthenticated ? t('common.account') : t('common.register')}
          onPress={() => router.push(isAuthenticated ? '/profile' : '/register')}
          style={{ marginTop: Spacing.md }}
        />
      </View>
      <AppText variant="tiny" color={Colors.creamFaint} align="center" style={{ marginTop: Spacing.lg }}>
        {t('common.demo')} · {t('common.currencyNote')}
      </AppText>
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md, gap: Spacing.md },
  hero: { paddingTop: Spacing.md, paddingBottom: Spacing.lg },
  eyebrow: { letterSpacing: 1.6, fontSize: 9 },
  heroTitle: { fontSize: 46, lineHeight: 48, letterSpacing: -0.8, marginTop: Spacing.sm },
  heroActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.lg, flexWrap: 'wrap' },
  heroImageWrap: { borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.navySoft, marginTop: Spacing.sm, ...Shadow.card },
  heroImage: { width: '100%', aspectRatio: 4 / 3 },
  heroOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.lg, backgroundColor: 'rgba(7,19,31,0.72)', gap: 4 },
  heroMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.sm },
  step: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.md, borderTopWidth: 1, borderTopColor: 'rgba(23,19,15,0.1)' },
  cta: { marginTop: Spacing.xl, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.navySoft, borderWidth: 1, borderColor: Colors.navyLine },
});
