import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { GlobalBrand, HeaderActions, LanguagePicker, LotTile } from '@/components/global-ui';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchLots } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { mergeLotsWithLive, useLive } from '@/lib/live';

export default function LotsScreen() {
  const router = useRouter();
  const { t, translations, localizeLot } = useI18n();
  const { isAuthenticated } = useAuth();
  const { width } = useWindowDimensions();
  const { lots: liveLots } = useLive();
  const [query, setQuery] = useState('');
  const [langOpen, setLangOpen] = useState(false);
  const remote = useRemote((signal) => fetchLots(signal), []);
  const merged = mergeLotsWithLive(remote.data?.lots ?? [], liveLots);
  const translated = new Set(Object.keys(translations?.lots ?? {}));

  const lots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return merged
      .filter((lot) => translated.size === 0 || translated.has(String(lot.id)))
      .map(localizeLot)
      .filter((lot) => {
        if (!q) return true;
        const artist = typeof lot.artist === 'string' ? lot.artist : lot.artist?.name;
        return [lot.title, artist, lot.artistSlug, lot.lotNo].some((v) => String(v ?? '').toLowerCase().includes(q));
      })
      .sort((a, b) => (a.endsAt ?? Number.MAX_SAFE_INTEGER) - (b.endsAt ?? Number.MAX_SAFE_INTEGER));
  }, [merged, query, localizeLot, translated]);

  const contentWidth = Math.min(width, 720) - Spacing.lg * 2;
  const tileWidth = (contentWidth - Spacing.md) / 2;

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.header}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => router.push(isAuthenticated ? '/profile' : '/login')} />
      </View>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.sm }}>
        {t('lots.title')}
      </AppText>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 4, marginBottom: Spacing.md }}>
        {t('lots.subtitle')}
      </AppText>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder={t('lots.search')}
        placeholderTextColor={Colors.creamFaint}
        style={styles.search}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
      />
      {remote.loading && !lots.length ? <LoadingState label={t('common.loading')} /> : null}
      {remote.error ? <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /> : null}
      {!remote.loading && !remote.error && lots.length === 0 ? <EmptyState title={t('lots.empty')} /> : null}
      <View style={styles.grid}>
        {lots.map((lot) => (
          <LotTile key={lot.id} lot={lot} width={tileWidth} onPress={() => router.push(`/lot/${lot.id}` as never)} />
        ))}
      </View>
      <View style={{ height: Spacing.xxl }} />
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.sm, gap: Spacing.md },
  search: {
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.navyLine,
    backgroundColor: Colors.navySoft,
    color: Colors.cream,
    paddingHorizontal: Spacing.md,
    fontSize: 14,
    marginBottom: Spacing.lg,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
});
