import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuctionTile, GlobalBrand, HeaderActions, LanguagePicker, SectionHead } from '@/components/global-ui';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchAuctions } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function AuctionsScreen() {
  const router = useRouter();
  const { t, settings, localizeAuction } = useI18n();
  const { isAuthenticated } = useAuth();
  const [langOpen, setLangOpen] = useState(false);
  const remote = useRemote((signal) => fetchAuctions(signal), []);
  const auctions = (remote.data ?? []).map(localizeAuction);
  const ongoing = auctions.filter((a) => a.status === 'open' || a.status === 'live');
  const upcoming = auctions
    .filter((a) => a.status === 'upcoming')
    .sort((a, b) => (Number(a.startsAt) || Number.MAX_SAFE_INTEGER) - (Number(b.startsAt) || Number.MAX_SAFE_INTEGER));
  const past = auctions.filter((a) => {
    if (a.status !== 'past') return false;
    const end = Number(a.biddingClosesAt) || 0;
    const sellerSetting = a.sellerId != null ? settings?.sellers?.[String(a.sellerId)] : null;
    const days = a.sellerId != null ? (sellerSetting?.keepPastAuctions ? 3 : 0) : settings?.platformArchiveDays ?? 3;
    return days > 0 && end > 0 && Date.now() - end <= days * 86400000;
  });

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => router.push(isAuthenticated ? '/profile' : '/login')} />
      </View>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.md }}>
        {t('auctions.title')}
      </AppText>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 4, marginBottom: Spacing.lg }}>
        {t('auctions.subtitle')}
      </AppText>
      {remote.loading && !auctions.length ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {!remote.loading && !remote.error && ongoing.length + upcoming.length + past.length === 0 ? <EmptyState title={t('auctions.empty')} /> : null}
      {ongoing.length > 0 ? (
        <>
          <SectionHead title={t('home.ongoingTitle')} eyebrow={t('home.ongoingEyebrow')} />
          <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
            {t('home.ongoingSubtitle')}
          </AppText>
          {ongoing.map((auction) => (
            <AuctionTile key={auction.id} auction={auction} onPress={() => router.push(`/auction/${auction.id}` as never)} />
          ))}
        </>
      ) : null}
      {upcoming.length > 0 ? (
        <>
          <SectionHead title={t('home.upcomingTitle')} eyebrow={t('home.upcomingEyebrow')} />
          <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
            {t('home.upcomingSubtitle')}
          </AppText>
          {upcoming.map((auction) => (
            <AuctionTile key={auction.id} auction={auction} onPress={() => router.push(`/auction/${auction.id}` as never)} />
          ))}
        </>
      ) : null}
      {past.length > 0 ? (
        <>
          <SectionHead title={t('home.pastTitle')} eyebrow={t('home.pastEyebrow')} />
          <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
            {t('home.pastSubtitle')}
          </AppText>
          {past.map((auction) => (
            <AuctionTile key={auction.id} auction={auction} onPress={() => router.push(`/auction/${auction.id}` as never)} />
          ))}
          <AppText variant="tiny" color={Colors.creamFaint}>{t('home.pastNote')}</AppText>
        </>
      ) : null}
      <Pressable
        onPress={() => router.push('/after-the-hammer' as never)}
        style={{ backgroundColor: Colors.navyDeep, borderRadius: 18, padding: 18, marginTop: 20, marginBottom: 20 }}
        accessibilityRole="button"
        accessibilityLabel={t('ath.explore')}>
        <AppText variant="tiny" color={Colors.gold} style={{ letterSpacing: 1.2 }}>{t('ath.eyebrow').toUpperCase()}</AppText>
        <AppText variant="subtitle" color={Colors.paper} style={{ marginTop: 6 }}>{t('ath.homeTitle')}</AppText>
        <AppText variant="small" color={Colors.paperMuted} style={{ marginTop: 4 }}>{t('ath.homeText')}</AppText>
        <AppText variant="small" color={Colors.gold} style={{ marginTop: 10 }}>{t('ath.explore')} →</AppText>
      </Pressable>
      <View style={{ height: Spacing.xxl }} />
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}
