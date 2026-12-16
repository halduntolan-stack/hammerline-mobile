import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { registerTr } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function RegisterScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { register, login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('GB');
  const [address, setAddress] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim()) return setError(t('auth.nameError'));
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('auth.emailError'));
    if (password.length < 6) return setError(t('auth.passwordError'));
    if (country.trim().length !== 2) return setError(t('auth.countryError'));
    if (address.trim().length < 5) return setError(t('auth.addressError'));
    if (!nationalId.trim()) return setError(t('auth.idError'));
    if (!/^\d{4}$/.test(birthYear.trim())) return setError(t('auth.birthError'));
    const isTrReg = country.trim().toUpperCase() === 'TR';
    if (!phone.trim() || !(isTrReg ? /^0?5\d{9}$/.test(phone.replace(/[\s()-]/g, '')) : /^\+[0-9]{7,15}$/.test(phone.replace(/[\s()-]/g, '')))) return setError(t('auth.phoneRequired'));
    if (!consent) return setError(t('auth.consentError'));
    setLoading(true);
    setError(null);
    try {
      if (country.trim().toUpperCase() === 'TR') {
        const parts = name.trim().split(/\s+/);
        const ad = parts[0] || name.trim();
        const soyad = parts.slice(1).join(' ') || '—';
        await registerTr({ ad, soyad, email: email.trim(), phone: phone.trim(), password, nationalId: nationalId.trim(), birthYear: Number(birthYear), address: address.trim() });
        await login(email.trim(), password);
      } else {
        await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim(), country: country.trim().toUpperCase(), address: address.trim(), nationalId: nationalId.trim(), idType: 'passport', idNumber: nationalId.trim(), birthYear: Number(birthYear), consent: true });
      }
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (err) {
      const message = (err as Error).message || '';
      if (/already_registered|already/i.test(message)) setError(t('auth.alreadyRegistered'));
      else if (/invalid_email/i.test(message)) setError(t('auth.emailError'));
      else if (/invalid_password/i.test(message)) setError(t('auth.passwordError'));
      else if (/phone_not_verified/i.test(message)) setError(t('auth.phoneVerifyError'));
      else if (/address_required|invalid_id|invalid_birth/i.test(message)) setError(t('auth.detailsError'));
      else setError(t('auth.generic'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <GlobalBrand />
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 36, marginTop: Spacing.lg }}>
            {t('auth.registerTitle')}
          </AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, marginBottom: Spacing.md }}>
            {t('auth.registerSubtitle')}
          </AppText>
          <TextField label={t('auth.name')} value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" />
          <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" />
          <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secure textContentType="newPassword" hint="6+" />
          <TextField label={t('auth.phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" textContentType="telephoneNumber" hint={country === 'TR' ? '05xx xxx xx xx' : '+44 20 7946 0958'} />
          <TextField label={t('auth.country')} value={country} onChangeText={(v) => setCountry(v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))} autoCapitalize="characters" maxLength={2} hint="GB, FR, US, TR" />
          <TextField label={t('auth.address')} value={address} onChangeText={setAddress} hint={country === 'TR' ? 'Mahalle, sokak, no, ilçe / il' : 'Street, city, postcode, country'} />
          <TextField label={t('auth.nationalId')} value={nationalId} onChangeText={setNationalId} />
          <TextField label={t('auth.birthYear')} value={birthYear} onChangeText={(v) => setBirthYear(v.replace(/[^0-9]/g, ''))} keyboardType="number-pad" maxLength={4} />
          <Pressable onPress={() => setConsent((v) => !v)} style={styles.consent} accessibilityRole="checkbox" accessibilityState={{ checked: consent }} accessibilityLabel={t('auth.consent')}>
            <View style={[styles.check, consent && styles.checkOn]}>{consent ? <AppText variant="tiny" color={Colors.navyDeep}>✓</AppText> : null}</View>
            <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>
              {t('auth.consent')}
            </AppText>
          </Pressable>
          <View style={styles.legalLinks}>
            <Pressable onPress={() => Linking.openURL(`https://hammerline.bid/${locale}/legal/terms`)}>
              <AppText variant="tiny" color={Colors.gold}>{t('legal.terms')}</AppText>
            </Pressable>
            <AppText variant="tiny" color={Colors.creamFaint}>·</AppText>
            <Pressable onPress={() => Linking.openURL(`https://hammerline.bid/${locale}/legal/privacy`)}>
              <AppText variant="tiny" color={Colors.gold}>{t('legal.privacy')}</AppText>
            </Pressable>
          </View>
          {error ? <AppText variant="small" color={Colors.danger} style={{ marginBottom: Spacing.sm }}>{error}</AppText> : null}
          <Button label={t('auth.submitRegister')} onPress={() => void submit()} loading={loading} fullWidth />
          <Pressable onPress={() => router.replace('/login')} style={{ marginTop: Spacing.lg }}>
            <AppText variant="small" color={Colors.gold} align="center">
              {t('auth.toLogin')}
            </AppText>
          </Pressable>
          <Pressable onPress={() => router.back()} style={{ marginTop: Spacing.md }}>
            <AppText variant="small" color={Colors.creamFaint} align="center">
              {t('common.back')}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.navy },
  content: { flexGrow: 1, padding: Spacing.lg, paddingTop: Spacing.xxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.xs },
  legalLinks: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.md },
  check: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  checkOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
