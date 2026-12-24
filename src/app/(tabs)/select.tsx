import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { GlobalBrand, HeaderActions, LanguagePicker } from '@/components/global-ui';
import { SelectCard } from '@/components/select-card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchPrivateSales, fetchSelectCategories } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { salesInCategory } from '@/lib/select';

export default function SelectScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const [langOpen, setLangOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const remote = useRemote((signal) => fetchPrivateSales(signal), []);
  const categoriesRemote = useRemote((signal) => fetchSelectCategories(locale, signal), [locale]);
  const sales = remote.data ?? [];
  const categories = (categoriesRemote.data ?? []).filter((category) => salesInCategory(sales, category).length > 0);
  const active = categories.find((category) => category.slug === slug) ?? null;
  const shown = salesInCategory(sales, active);
  const cardWidth = (Math.min(width, 720) - Spacing.lg * 2 - Spacing.md) / 2;

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={() => { remote.refresh(); categoriesRemote.silentReload(); }}>
      <View style={styles.header}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => router.push(isAuthenticated ? '/profile' : '/login')} />
      </View>
      <AppText variant="tiny" weight="700" color={Colors.gold} style={{ letterSpacing: 1.2, marginTop: Spacing.sm }}>{t('select.eyebrow').toUpperCase()}</AppText>
      <AppText variant="display" color={Colors.cream} style={{ marginTop: 4 }}>{t('select.title')}</AppText>
      {categories.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={styles.chipRow}>
          {[{ slug: '', name: t('common.all') }, ...categories].map((category) => {
            const on = category.slug === (active?.slug ?? '');
            return (
              <Pressable key={category.slug || 'all'} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setSlug(category.slug)} style={[styles.chip, on && styles.chipOn]}>
                <AppText variant="body" weight="600" color={on ? Colors.paper : Colors.cream}>{category.name}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : <View style={{ height: Spacing.lg }} />}
      {remote.loading && !sales.length ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error && !sales.length ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {!remote.loading && !remote.error && sales.length === 0 ? <EmptyState title={t('select.empty')} /> : null}
      <View style={styles.grid}>
        {shown.map((sale) => (
          <SelectCard key={sale.id} id={sale.id} title={sale.title} artistName={sale.artistName} image={sale.images?.[0]} price={sale.askingPrice} currency={sale.currency} width={cardWidth} />
        ))}
      </View>
      {sales.length > 0 ? <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.xl }}>{t('select.subtitle')}</AppText> : null}
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.sm, gap: Spacing.md },
  chips: { marginHorizontal: -Spacing.lg, marginVertical: Spacing.lg, flexGrow: 0 },
  chipRow: { paddingHorizontal: Spacing.lg, gap: Spacing.sm },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navySoft },
  chipOn: { backgroundColor: Colors.navyDeep, borderColor: Colors.navyDeep },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md, rowGap: Spacing.xl },
});
