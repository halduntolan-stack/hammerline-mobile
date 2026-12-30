import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useMemberFill } from '@/hooks/use-member-fill';
import { applyHouse, authErrorKey } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { CountryField } from '@/components/ui/country-field';

export default function ApplyScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const [form, setForm] = useState({ companyName: '', contactName: '', email: '', phone: '', website: '', country: '', city: '', about: '' });
  useMemberFill(setForm, (m) => ({ contactName: m.name, email: m.email, phone: m.phone, country: m.country }));
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async () => {
    setError('');
    if (!form.companyName.trim() || !form.contactName.trim()) return setError(t('apply.required'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setError(t('apply.emailInvalid'));
    if (!consent) return setError(t('apply.consentRequired'));
    setBusy(true);
    try {
      await applyHouse({ ...form, companyName: form.companyName.trim(), contactName: form.contactName.trim(), email: form.email.trim() });
      setSent(true);
    } catch (err) {
      const key = authErrorKey(err, 'auth.generic'); setError(t(key === 'auth.generic' ? 'apply.error' : key));
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.back')}><AppText variant="body" color={Colors.cream}>‹</AppText></Pressable>
        <GlobalBrand compact />
        <View style={{ width: 36 }} />
      </View>
      {sent ? (
        <View style={styles.card}>
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 34 }}>{t('apply.success')}</AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('apply.successText')}</AppText>
          <Button label={t('common.back')} onPress={() => router.back()} style={{ marginTop: Spacing.lg }} fullWidth />
        </View>
      ) : (
        <>
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 36, marginTop: Spacing.md }}>{t('apply.title')}</AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, marginBottom: Spacing.lg }}>{t('apply.subtitle')}</AppText>
          <View style={styles.card}>
            <Field label={t('apply.company')} value={form.companyName} onChangeText={set('companyName')} />
            <Field label={t('apply.contact')} value={form.contactName} onChangeText={set('contactName')} />
            <Field label={t('apply.email')} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
            <Field label={t('apply.phone')} value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
            <Field label={t('apply.website')} value={form.website} onChangeText={set('website')} autoCapitalize="none" placeholder="https://" />
            <CountryField labelStyle="tiny" label={t('auth.country').toUpperCase()} value={form.country} onChange={set('country')} />
            <Field label={t('apply.city')} value={form.city} onChangeText={set('city')} />
            <Field label={t('apply.about')} value={form.about} onChangeText={set('about')} multiline />
            <Pressable onPress={() => setConsent(!consent)} style={styles.consent}>
              <View style={[styles.check, consent && styles.checkOn]}>{consent ? <AppText variant="tiny" color={Colors.paper}>✓</AppText> : null}</View>
              <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>{t('apply.consent')}</AppText>
            </Pressable>
            {error ? <AppText variant="small" color={Colors.danger} style={{ marginTop: Spacing.sm }}>{error}</AppText> : null}
            <Button label={busy ? t('common.loading') : t('apply.submit')} onPress={submit} disabled={busy} style={{ marginTop: Spacing.md }} fullWidth />
          </View>
        </>
      )}
      <View style={{ height: Spacing.xxl }} />
    </ScrollView>
    </SafeAreaView>
  );
}

function Field(props: { label: string; value: string; onChangeText: (v: string) => void; multiline?: boolean; keyboardType?: 'default' | 'email-address' | 'phone-pad'; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; placeholder?: string; maxLength?: number }) {
  const { label, multiline, ...input } = props;
  return (
    <View style={{ marginBottom: Spacing.md }}>
      <AppText variant="tiny" color={Colors.creamFaint} style={{ marginBottom: 5 }}>{label.toUpperCase()}</AppText>
      <TextInput {...input} multiline={multiline} placeholderTextColor={Colors.creamFaint} style={[styles.input, multiline && { height: 100, textAlignVertical: 'top' }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.navy },
  content: { paddingHorizontal: Spacing.lg, paddingBottom: 96 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.sm },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navySoft, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: Colors.navySoft, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg },
  input: { minHeight: 46, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.navyLine, backgroundColor: Colors.navy, color: Colors.cream, paddingHorizontal: Spacing.md, paddingVertical: 10, fontSize: 14 },
  consent: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm },
  check: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
