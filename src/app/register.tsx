import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { CountryField } from '@/components/ui/country-field';
import { authErrorKey } from '@/lib/api';

export default function RegisterScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('');
  const [age, setAge] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim()) return setError(t('auth.nameError'));
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('auth.emailError'));
    if (password.length < 6) return setError(t('auth.passwordError'));
    if (!country) return setError(t('auth.selectCountry'));
    if (!age) return setError(t('auth.ageError'));
    if (!consent) return setError(t('auth.consentError'));
    setLoading(true);
    setError(null);
    try {
      // Same rules as the site: no phone, address or identity document is asked for.
      await register({ name: name.trim(), email: email.trim(), password, country, ageConfirmed: true, consent: true, lang: locale });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (err) {
      const message = (err as Error).message || '';
      if (/already_registered|already/i.test(message)) setError(t('auth.alreadyRegistered'));
      else if (/invalid_email/i.test(message)) setError(t('auth.emailError'));
      else if (/invalid_password/i.test(message)) setError(t('auth.passwordError'));
      else if (/age_confirmation/i.test(message)) setError(t('auth.ageError'));
      else setError(t(authErrorKey(err, 'auth.generic')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.flex}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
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
          <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secure textContentType="newPassword" hint={t('auth.passwordHint')} />
          <CountryField label={t('auth.country')} value={country} onChange={setCountry} />
          <Pressable onPress={() => setAge((v) => !v)} style={styles.consent} accessibilityRole="checkbox" accessibilityState={{ checked: age }} accessibilityLabel={t('auth.age')}>
            <View style={[styles.check, age && styles.checkOn]}>{age ? <AppText variant="tiny" color={Colors.navyDeep}>✓</AppText> : null}</View>
            <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>
              {t('auth.age')}
            </AppText>
          </Pressable>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.navy },
  content: { flexGrow: 1, padding: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 110 },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.xs },
  legalLinks: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: Spacing.md },
  check: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  checkOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
