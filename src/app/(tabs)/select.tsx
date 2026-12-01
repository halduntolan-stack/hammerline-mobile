import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { GlobalBrand, HeaderActions, LanguagePicker } from '@/components/global-ui';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchPrivateSales } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/config';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { useAuth } from '@/lib/auth';

export default function SelectScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const [langOpen, setLangOpen] = useState(false);
  const remote = useRemote((signal) => fetchPrivateSales(signal), []);
  const sales = remote.data ?? [];
  const cardWidth = (Math.min(width, 720) - Spacing.lg * 2 - Spacing.md) / 2;

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.header}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => router.push(isAuthenticated ? '/profile' : '/login')} />
      </View>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.sm }}>{t('select.eyebrow')}</AppText>
      <AppText variant="title" color={Colors.cream} style={{ marginTop: 4 }}>{t('select.title')}</AppText>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, marginBottom: Spacing.lg }}>{t('select.subtitle')}</AppText>
      {remote.loading && !sales.length ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {!remote.loading && !remote.error && sales.length === 0 ? <EmptyState title={t('select.empty')} /> : null}
      <View style={styles.grid}>
        {sales.map((sale) => {
          const image = resolveMediaUrl(sale.images?.[0]);
          return (
            <Pressable key={sale.id} style={[styles.card, { width: cardWidth }]} onPress={() => router.push(`/select/${sale.id}` as never)}>
              <View style={[styles.imageWrap, { height: cardWidth * 1.05 }]}>
                {image ? <Image source={{ uri: image }} style={styles.image} contentFit="cover" transition={200} /> : null}
                <View style={styles.badge}><AppText variant="tiny" weight="700" color={Colors.navyDeep}>{t('select.eyebrow').toUpperCase()}</AppText></View>
              </View>
              <AppText variant="tiny" weight="700" color={Colors.gold} numberOfLines={1} style={{ marginTop: Spacing.sm }}>{sale.artistName?.toUpperCase()}</AppText>
              <AppText variant="subtitle" color={Colors.cream} numberOfLines={2} style={{ marginTop: 4 }}>{sale.title}</AppText>
              {sale.sellerName ? <AppText variant="tiny" color={Colors.creamMuted} numberOfLines={1} style={{ marginTop: 4 }}>{t('select.presented')} {sale.sellerName}</AppText> : null}
              <AppText variant="small" weight="700" color={Colors.cream} style={{ marginTop: Spacing.sm }}>{formatMoney(sale.askingPrice, locale, 0, { currency: sale.currency || 'USD', noConvert: true })}</AppText>
            </Pressable>
          );
        })}
      </View>
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.sm, gap: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  card: { borderRadius: Radius.md, overflow: 'hidden' },
  imageWrap: { backgroundColor: Colors.navySoft, borderRadius: Radius.md, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  badge: { position: 'absolute', left: Spacing.sm, top: Spacing.sm, backgroundColor: Colors.gold, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 2 },
});
