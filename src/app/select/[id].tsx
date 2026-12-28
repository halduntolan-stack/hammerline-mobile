import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';

import { SelectEnquiry } from '@/components/select-enquiry';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchPrivateSale, fetchSelectArtists } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/config';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { artistSlugOf } from '@/lib/select';

export default function SelectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const { width } = useWindowDimensions();
  const remote = useRemote((signal) => fetchPrivateSale(String(id), signal), [id]);
  const artistsRemote = useRemote((signal) => fetchSelectArtists(signal), []);
  const [index, setIndex] = useState(0);
  const [imageOpen, setImageOpen] = useState(false);
  const [mode, setMode] = useState<'enquiry' | 'offer' | null>(null);
  const sale = remote.data;

  if (!sale) {
    return (
      <View style={styles.center}>
        {remote.loading ? <LoadingState label={t('common.loading')} /> : <ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} />}
        {!remote.loading ? <Button label={t('common.back')} variant="outline" onPress={() => router.back()} /> : null}
      </View>
    );
  }

  const images = (sale.images ?? []).map((src) => resolveMediaUrl(src)).filter(Boolean) as string[];
  const artistSlug = artistSlugOf(sale, artistsRemote.data ?? []);
  const slide = Math.min(width, 720) - Spacing.lg * 2;
  const terms = [
    [t('assure.shipL'), t('assure.ship')],
    [t('assure.taxL'), t('assure.tax')],
    [t('assure.lossL'), t(sale.standardTerms ? 'assure.lossStd' : 'assure.loss')],
    [t('assure.retL'), `${t(sale.standardTerms ? 'assure.retStd' : 'assure.ret')} ${t('assure.rights')}`],
    [t('assure.certL'), t('assure.cert')],
  ];

  return (
    <ScrollScreen bottomPadding={80} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
        <AppText variant="body" weight="600" color={Colors.gold}>← {t('common.back')}</AppText>
      </Pressable>
      {images.length > 0 ? (
        <>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} style={styles.gallery} onScroll={(e) => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(e.nativeEvent.contentOffset.x / slide))))}>
            {images.map((uri) => (
              <Pressable key={uri} accessibilityRole="imagebutton" accessibilityLabel={sale.title} onPress={() => setImageOpen(true)}>
                <Image source={{ uri }} style={{ width: slide, height: Math.min(slide * 1.1, 520) }} contentFit="contain" transition={200} cachePolicy="memory-disk" />
              </Pressable>
            ))}
          </ScrollView>
          {images.length > 1 ? (
            <View style={styles.dots}>
              {images.map((uri, i) => <View key={uri} style={[styles.dot, i === index && styles.dotOn]} />)}
              <AppText variant="small" color={Colors.creamMuted}>{index + 1} / {images.length}</AppText>
            </View>
          ) : null}
        </>
      ) : null}
      <Pressable accessibilityRole="link" disabled={!artistSlug} onPress={() => router.push(`/select/artist/${artistSlug}` as never)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}>
        <AppText variant="body" weight="700" color={Colors.gold}>{sale.artistName}{artistSlug ? '  →' : ''}</AppText>
      </Pressable>
      <AppText variant="display" color={Colors.cream}>{sale.title}</AppText>
      <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: 4 }}>{[sale.year, sale.technique, sale.dims].filter(Boolean).join(' · ')}</AppText>
      <View style={styles.priceRow}>
        <AppText variant="small" color={Colors.creamMuted}>{t('select.asking')}</AppText>
        <AppText variant="display" color={Colors.cream}>{formatMoney(sale.askingPrice, locale, 0, { currency: sale.currency || 'USD', noConvert: true })}</AppText>
      </View>
      <View style={{ gap: Spacing.sm }}>
        <Button label={t('select.enquire')} size="lg" onPress={() => setMode('enquiry')} />
        {sale.acceptsOffers !== false && Number(sale.askingPrice) > 1 ? <Button label={t('offer.cta')} variant="outline" size="lg" onPress={() => setMode('offer')} /> : null}
      </View>
      {sale.description ? <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.xl }}>{sale.description}</AppText> : null}
      {sale.condition ? <View style={styles.block}><AppText variant="subtitle">{t('select.condition')}</AppText><AppText variant="body" color={Colors.creamMuted}>{sale.condition}</AppText></View> : null}
      {sale.provenance ? <View style={styles.block}><AppText variant="subtitle">{t('select.provenance')}</AppText><AppText variant="body" color={Colors.creamMuted}>{sale.provenance}</AppText></View> : null}
      <View style={styles.card}>
        <AppText variant="title" color={Colors.cream}>{t('assure.title')}</AppText>
        <AppText variant="body" color={Colors.creamMuted}>{t('assure.intro')}</AppText>
        {terms.map(([label, text]) => (
          <View key={label} style={styles.term}>
            <AppText variant="body" weight="700" color={Colors.cream}>{label}</AppText>
            <AppText variant="body" color={Colors.creamMuted}>{text}</AppText>
          </View>
        ))}
      </View>
      {sale.sellerName ? <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.lg }}>{t('select.presented')} {sale.sellerName}</AppText> : null}
      {mode ? <SelectEnquiry sale={sale} mode={mode} onClose={() => setMode(null)} /> : null}
      <Modal visible={imageOpen} transparent animationType="fade" onRequestClose={() => setImageOpen(false)}>
        <Pressable style={styles.imageModal} onPress={() => setImageOpen(false)}>
          {images[index] ? <Image source={{ uri: images[index] }} style={styles.imageModalImg} contentFit="contain" /> : null}
          <AppText variant="small" color={Colors.paper} align="center" style={{ marginTop: 12 }}>{t('common.tapToClose')}</AppText>
        </Pressable>
      </Modal>
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: Colors.navy, padding: Spacing.lg, justifyContent: 'center', gap: Spacing.lg },
  back: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  gallery: { borderRadius: Radius.md, backgroundColor: Colors.navySoft, flexGrow: 0 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, paddingTop: Spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.creamFaint },
  dotOn: { backgroundColor: Colors.gold },
  priceRow: { marginVertical: Spacing.lg },
  block: { marginTop: Spacing.lg, gap: 4 },
  card: { marginTop: Spacing.xl, borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.md, padding: Spacing.lg, backgroundColor: Colors.navySoft, gap: Spacing.md },
  term: { borderTopWidth: 1, borderTopColor: Colors.navyLine, paddingTop: Spacing.md, gap: 2 },
  imageModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: Spacing.lg },
  imageModalImg: { width: '100%', height: '78%' },
});
