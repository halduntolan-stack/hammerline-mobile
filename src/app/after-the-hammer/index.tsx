import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { categoryName } from '@/lib/category';
import { fetchAfterHammerLots } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/config';
import { formatLotMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { AfterHammerLot } from '@/lib/types';

function timeLeft(ms?: number, label = 'left') {
  if (!ms) return '';
  const diff = Math.max(0, Number(ms) - Date.now());
  if (diff <= 0) return 'Ended';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}h ${m}m ${label}`;
}

export default function AfterHammerListScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const remote = useRemote((signal) => fetchAfterHammerLots(signal), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');

  const lots = remote.data ?? [];
  const categories = useMemo(() => [...new Set(lots.map((l) => String(l.category || '')).filter(Boolean))], [lots]);
  const filtered = lots.filter((l) => {
    const hay = `${l.title || ''} ${l.artist || ''} ${l.category || ''} ${categoryName(l.category, t)}`.toLowerCase();
    return (!query.trim() || hay.includes(query.trim().toLowerCase())) && (!category || l.category === category);
  });

  const go = (lot: AfterHammerLot) => router.push(`/after-the-hammer/${lot.id}` as never);

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/' as never))} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <AppText variant="body" color={Colors.cream}>‹</AppText>
        </Pressable>
        <GlobalBrand compact />
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.hero}>
        <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>{t('ath.eyebrow').toUpperCase()}</AppText>
        <AppText variant="display" color={Colors.paper} style={styles.heroTitle}>{t('ath.title')}</AppText>
        <AppText variant="small" color={Colors.paperMuted} style={{ marginTop: Spacing.sm, lineHeight: 20 }}>{t('ath.subtitle')}</AppText>
        <View style={styles.heroRule} />
        <AppText variant="tiny" color={Colors.paperMuted}>{t('ath.notAuction')}</AppText>
      </View>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('common.search')}
        placeholderTextColor={Colors.creamFaint}
        style={styles.search}
      />
      {categories.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.md }}>
          <Pressable onPress={() => setCategory('')} style={[styles.chip, !category && styles.chipActive]}>
            <AppText variant="tiny" color={!category ? Colors.navyDeep : Colors.creamMuted} weight="700">{t('common.all')}</AppText>
          </Pressable>
          {categories.map((c) => (
            <Pressable key={c} onPress={() => setCategory(c)} style={[styles.chip, category === c && styles.chipActive]}>
              <AppText variant="tiny" color={category === c ? Colors.navyDeep : Colors.creamMuted} weight="700">{categoryName(c, t)}</AppText>
            </Pressable>
          ))}
        </ScrollView>
      ) : <View style={{ height: Spacing.sm }} />}

      {remote.loading && !lots.length ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error && !lots.length ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {!remote.loading && !remote.error && filtered.length === 0 ? <EmptyState title={t('ath.empty')} /> : null}

      {filtered.map((lot) => {
        const img = resolveMediaUrl(lot.image);
        const money = formatLotMoney(Number(lot.allInPrice || lot.askingPrice || 0), locale, lot.currency);
        return (
          <Pressable key={lot.id} onPress={() => go(lot)} style={styles.card}>
            <View style={styles.imageWrap}>
              {img ? <Image source={{ uri: img }} style={styles.image} contentFit="contain" transition={220} /> : <View style={styles.imageFallback}><AppText variant="tiny" color={Colors.creamFaint}>{t('ath.noImage')}</AppText></View>}
              <View style={styles.allInPill}><AppText variant="tiny" weight="700" color={Colors.navyDeep}>{t('ath.allIn').toUpperCase()}</AppText></View>
            </View>
            <View style={{ padding: Spacing.lg }}>
              <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
                {(categoryName(lot.category, t) || t('ath.art')).toUpperCase()} · {lot.houseLabel || t('ath.house')}
              </AppText>
              <AppText variant="title" color={Colors.cream} style={{ marginTop: 6 }} numberOfLines={2}>{lot.title || t('ath.untitled')}</AppText>
              <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 4 }} numberOfLines={1}>
                {[lot.artist, lot.year, lot.technique, lot.dimensions].filter(Boolean).join(' · ')}
              </AppText>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: Spacing.md, gap: Spacing.sm }}>
                <View>
                  <AppText variant="tiny" color={Colors.creamFaint}>{t('ath.allIn')}</AppText>
                  <AppText variant="subtitle" color={Colors.gold}>{money}</AppText>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <AppText variant="tiny" color={Colors.creamFaint}>{timeLeft(lot.saleEndsAt, t('ath.hoursLeft'))}</AppText>
                  <AppText variant="tiny" weight="700" color={Colors.cream} style={{ marginTop: 4 }}>{t('ath.makeOffer')} →</AppText>
                </View>
              </View>
            </View>
          </Pressable>
        );
      })}
      {lots.length > 0 ? <AppText variant="tiny" color={Colors.creamFaint} style={{ textAlign: 'center', marginTop: Spacing.md }}>{t('ath.buyerFee')}</AppText> : null}
      <View style={{ height: Spacing.xxl }} />
      {remote.loading ? null : null}
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.pill },
  hero: { backgroundColor: Colors.navyDeep, borderRadius: Radius.xl, padding: Spacing.xl, marginBottom: Spacing.lg },
  eyebrow: { letterSpacing: 1.2 },
  heroTitle: { fontSize: 34, lineHeight: 38, marginTop: 8 },
  heroRule: { width: 48, height: 2, backgroundColor: Colors.gold, marginVertical: Spacing.md },
  search: { borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 46, color: Colors.cream, backgroundColor: Colors.navySoft, marginBottom: Spacing.sm, fontSize: 15 },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill, borderWidth: 1, borderColor: Colors.navyLine },
  chipActive: { backgroundColor: Colors.gold, borderColor: Colors.gold },
  card: { backgroundColor: Colors.navySoft, borderRadius: Radius.lg, overflow: 'hidden', marginBottom: Spacing.lg, borderWidth: 1, borderColor: 'rgba(23,19,15,0.08)' },
  imageWrap: { position: 'relative', backgroundColor: Colors.navyDeep, aspectRatio: 16 / 10 },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  allInPill: { position: 'absolute', left: Spacing.md, bottom: Spacing.md, backgroundColor: Colors.gold, paddingHorizontal: Spacing.sm, paddingVertical: 4, borderRadius: Radius.sm },
});
