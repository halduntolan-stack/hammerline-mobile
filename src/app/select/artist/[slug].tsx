import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { SelectCard } from '@/components/select-card';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchSelectArtist } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function SelectArtistScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const remote = useRemote((signal) => fetchSelectArtist(String(slug), locale, signal), [slug, locale]);
  const artist = remote.data;
  const works = artist?.works ?? [];
  const inner = Math.min(width, 720) - Spacing.lg * 2;
  const cardWidth = works.length === 1 ? inner : (inner - Spacing.md) / 2;
  const bio = String(artist?.bio || '').trim();

  return (
    <ScrollScreen bottomPadding={80} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
        <AppText variant="body" weight="600" color={Colors.gold}>← {t('common.back')}</AppText>
      </Pressable>
      {remote.loading && !artist ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error && !artist ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {artist ? (
        <>
          <AppText variant="tiny" weight="700" color={Colors.gold} style={{ letterSpacing: 1.2 }}>{t('select.eyebrow').toUpperCase()}</AppText>
          <AppText variant="display" color={Colors.cream} style={{ marginTop: 4 }}>{artist.name}</AppText>
          {bio ? (
            <>
              <AppText variant="body" color={Colors.creamMuted} numberOfLines={open ? undefined : 2} style={{ marginTop: Spacing.sm }}>{bio}</AppText>
              {bio.length > 100 ? (
                <Pressable accessibilityRole="button" onPress={() => setOpen(!open)} hitSlop={8} style={{ alignSelf: 'flex-start', paddingVertical: 8 }}>
                  <AppText variant="body" weight="700" color={Colors.gold} style={{ textDecorationLine: 'underline' }}>{t(open ? 'select.bioLess' : 'select.bioMore')}</AppText>
                </Pressable>
              ) : null}
            </>
          ) : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.xl, marginTop: Spacing.md }}>
            {works.map((work) => (
              <SelectCard key={work.saleId} id={work.saleId} title={work.title} image={work.images?.[0] || work.image} price={work.askingPrice} currency={work.currency} width={cardWidth} />
            ))}
          </View>
          {artist.sellerName ? <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.xl }}>{t('select.presented')} {artist.sellerName}</AppText> : null}
        </>
      ) : null}
    </ScrollScreen>
  );
}
