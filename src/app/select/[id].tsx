import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/ui/feedback';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchPrivateSale, submitPrivateEnquiry } from '@/lib/api';
import { resolveMediaUrl } from '@/lib/config';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';

export default function SelectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t, locale } = useI18n();
  const remote = useRemote((signal) => fetchPrivateSale(String(id), signal), [id]);
  const sale = remote.data;
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [imageOpen, setImageOpen] = useState(false);

  const send = async () => {
    setError('');
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !consent) { setError(t('select.required')); return; }
    setBusy(true);
    try { await submitPrivateEnquiry(String(id), { ...form, consent: true }); setSent(true); }
    catch { setError(t('select.error')); }
    finally { setBusy(false); }
  };

  if (remote.loading && !sale) return <View style={styles.center}><LoadingState label={t('common.loading')} /></View>;
  if (remote.error || !sale) return <View style={styles.center}><ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /></View>;

  const image = resolveMediaUrl(sale.images?.[0]);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: Colors.navy }} contentContainerStyle={{ padding: Spacing.lg, paddingTop: 48, paddingBottom: 80, gap: Spacing.lg }}>
      <Pressable onPress={() => router.back()}><AppText variant="small" color={Colors.gold}>← {t('common.back')}</AppText></Pressable>
      {image ? (
        <Pressable onPress={() => setImageOpen(true)}>
          <Image source={{ uri: image }} style={styles.hero} contentFit="contain" />
        </Pressable>
      ) : null}
      <AppText variant="tiny" weight="700" color={Colors.gold}>{sale.artistName?.toUpperCase()}</AppText>
      <AppText variant="display" color={Colors.cream}>{sale.title}</AppText>
      <AppText variant="small" color={Colors.creamMuted}>{[sale.year, sale.technique, sale.dims].filter(Boolean).join(' · ')}</AppText>
      {sale.sellerName ? <AppText variant="small" color={Colors.creamMuted}>{t('select.presented')} {sale.sellerName}</AppText> : null}
      <AppText variant="numeric" color={Colors.cream}>{formatMoney(sale.askingPrice, locale, 0, { currency: sale.currency || 'USD', noConvert: true })}</AppText>
      {sale.description ? <AppText variant="body" color={Colors.creamMuted}>{sale.description}</AppText> : null}
      <View style={styles.card}>
        {sent ? (
          <View style={{ gap: Spacing.sm }}>
            <AppText variant="title" color={Colors.cream}>{t('select.sent')}</AppText>
            <AppText variant="small" color={Colors.creamMuted}>{t('select.sentText')}</AppText>
            <Button label={t('common.back')} onPress={() => router.back()} />
          </View>
        ) : (
          <View style={{ gap: Spacing.md }}>
            <AppText variant="title" color={Colors.cream}>{t('select.enquiryTitle')}</AppText>
            <TextField label={t('select.name')} value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
            <TextField label={t('select.email')} value={form.email} onChangeText={(email) => setForm({ ...form, email })} autoCapitalize="none" keyboardType="email-address" />
            <TextField label={t('select.phone')} value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} keyboardType="phone-pad" />
            <TextField label={t('select.message')} value={form.message} onChangeText={(message) => setForm({ ...form, message })} multiline />
            <Pressable onPress={() => setConsent(!consent)} style={styles.checkRow}>
              <View style={[styles.checkbox, consent && styles.checkboxOn]}>{consent ? <AppText variant="tiny" color={Colors.navyDeep}>✓</AppText> : null}</View>
              <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>{t('select.consent')}</AppText>
            </Pressable>
            {error ? <AppText variant="small" color={Colors.danger}>{error}</AppText> : null}
            <Button label={t('select.send')} onPress={send} loading={busy} />
          </View>
        )}
      </View>
      <Modal visible={imageOpen} transparent animationType="fade" onRequestClose={() => setImageOpen(false)}>
        <Pressable style={styles.imageModal} onPress={() => setImageOpen(false)}>
          {image ? <Image source={{ uri: image }} style={styles.imageModalImg} contentFit="contain" /> : null}
          <AppText variant="tiny" color={Colors.cream} style={{ textAlign: 'center', marginTop: 12 }}>{t('common.tapToClose')}</AppText>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, backgroundColor: Colors.navy, padding: Spacing.lg, justifyContent: 'center' },
  hero: { width: '100%', height: 340, borderRadius: Radius.md, backgroundColor: Colors.navySoft },
  imageModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center', padding: Spacing.lg },
  imageModalImg: { width: '100%', height: '78%' },
  card: { borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.md, padding: Spacing.lg, backgroundColor: Colors.navySoft },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
  checkbox: { width: 20, height: 20, borderRadius: 3, borderWidth: 1, borderColor: Colors.creamFaint, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkboxOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
