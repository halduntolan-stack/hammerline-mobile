import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';
import { useMemberFill } from '@/hooks/use-member-fill';
import { ApiError, submitPrivateEnquiry } from '@/lib/api';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import { selectOfferMin } from '@/lib/select';
import type { PrivateSale } from '@/lib/types';

import { Button } from './ui/button';
import { AppText } from './ui/text';
import { TextField } from './ui/text-field';

/** Purchase enquiry and "Make an offer" for a Select work; same rules as the site. */
export function SelectEnquiry({ sale, mode, onClose }: { sale: PrivateSale; mode: 'enquiry' | 'offer'; onClose: () => void }) {
  const { t, locale } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  useMemberFill(setForm, (m) => ({ name: m.name, email: m.email, phone: m.phone }));
  const [offer, setOffer] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const isOffer = mode === 'offer';
  const currency = sale.currency || 'USD';
  const money = (value: number) => formatMoney(value, locale, 0, { currency, noConvert: true });
  const min = selectOfferMin(sale.askingPrice);

  const send = async () => {
    setError('');
    if (!form.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) || !consent) { setError(t('select.required')); return; }
    const amount = Number(offer);
    if (isOffer && (!offer || amount < min)) { setError(t('offer.tooLow', { min: money(min) })); return; }
    if (isOffer && amount >= Number(sale.askingPrice)) { setError(t('offer.tooHigh')); return; }
    setBusy(true);
    try {
      await submitPrivateEnquiry(sale.id, { ...form, email: form.email.trim(), consent: true, ...(isOffer ? { offerAmount: amount } : {}) });
      setSent(true);
    } catch (err) {
      const code = err instanceof ApiError ? JSON.stringify(err.data ?? '') : '';
      if (/offer_too_low|invalid_offer/.test(code)) setError(t('offer.tooLow', { min: money(min) }));
      else if (/offer_too_high/.test(code)) setError(t('offer.tooHigh'));
      else setError(t('select.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
              <AppText variant="body" weight="600" color={Colors.gold}>{t('common.close')}</AppText>
            </Pressable>
            {sent ? (
              <View style={{ gap: Spacing.md }} accessibilityLiveRegion="polite">
                <AppText variant="display" color={Colors.cream}>{t(isOffer ? 'offer.successTitle' : 'select.sent')}</AppText>
                <AppText variant="body" color={Colors.creamMuted}>{t(isOffer ? 'offer.success' : 'select.sentText')}</AppText>
                <Button label={t('common.close')} onPress={onClose} />
              </View>
            ) : (
              <View style={{ gap: Spacing.md }}>
                <AppText variant="display" color={Colors.cream}>{t(isOffer ? 'offer.cta' : 'select.enquiryTitle')}</AppText>
                <AppText variant="body" color={Colors.creamMuted}>{sale.artistName} · {sale.title}</AppText>
                <View style={styles.price}>
                  <AppText variant="body" color={Colors.creamMuted}>{t('select.asking')}</AppText>
                  <AppText variant="subtitle" weight="700" color={Colors.cream}>{money(sale.askingPrice)}</AppText>
                </View>
                <AppText variant="small" color={Colors.creamMuted}>{t(isOffer ? 'offer.info' : 'select.info')} {t('assure.short')}</AppText>
                {isOffer ? <TextField label={t('offer.field', { currency })} hint={t('offer.min', { min: money(min) })} value={offer} onChangeText={(v) => setOffer(v.replace(/[^\d]/g, '').slice(0, 9))} keyboardType="number-pad" /> : null}
                <TextField label={t('select.name')} value={form.name} onChangeText={(name) => setForm({ ...form, name })} autoComplete="name" />
                <TextField label={t('select.email')} value={form.email} onChangeText={(email) => setForm({ ...form, email })} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" />
                <TextField label={t('select.phone')} value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} autoComplete="tel" keyboardType="phone-pad" />
                <TextField label={t('select.message')} value={form.message} onChangeText={(message) => setForm({ ...form, message })} multiline />
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(!consent)} style={styles.checkRow}>
                  <View style={[styles.checkbox, consent && styles.checkboxOn]}>{consent ? <AppText variant="small" weight="700" color={Colors.paper}>✓</AppText> : null}</View>
                  <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>{t('select.consent')}</AppText>
                </Pressable>
                {error ? <AppText variant="body" weight="600" color="#a43d2c" accessibilityLiveRegion="polite">{error}</AppText> : null}
                <Button label={t(isOffer ? 'offer.submit' : 'select.send')} onPress={send} loading={busy} size="lg" />
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.navy },
  content: { padding: Spacing.lg, paddingBottom: 60 },
  close: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center' },
  price: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderColor: Colors.navyLine, paddingVertical: Spacing.md },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, paddingVertical: Spacing.sm },
  checkbox: { width: 26, height: 26, borderRadius: 4, borderWidth: 1, borderColor: Colors.creamFaint, alignItems: 'center', justifyContent: 'center' },
  checkboxOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
