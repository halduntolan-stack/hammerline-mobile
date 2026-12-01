import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim()) return setError(t('auth.nameError'));
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('auth.emailError'));
    if (password.length < 6) return setError(t('auth.passwordError'));
    if (!consent) return setError(t('auth.consentError'));
    setLoading(true);
    setError(null);
    try {
      await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim(), country: country.trim().toUpperCase(), consent: true });
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (err) {
      const message = (err as Error).message || '';
      if (/already_registered|already/i.test(message)) setError(t('auth.alreadyRegistered'));
      else if (/invalid_email/i.test(message)) setError(t('auth.emailError'));
      else if (/invalid_password/i.test(message)) setError(t('auth.passwordError'));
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
          <TextField label={`${t('auth.phone')} (optional)`} value={phone} onChangeText={setPhone} keyboardType="phone-pad" textContentType="telephoneNumber" />
          <TextField label={`${t('auth.country')} (optional)`} value={country} onChangeText={setCountry} autoCapitalize="characters" maxLength={3} />
          <Pressable onPress={() => setConsent((v) => !v)} style={styles.consent} accessibilityRole="checkbox" accessibilityState={{ checked: consent }} accessibilityLabel={t('auth.consent')}>
            <View style={[styles.check, consent && styles.checkOn]}>{consent ? <AppText variant="tiny" color={Colors.navyDeep}>✓</AppText> : null}</View>
            <AppText variant="small" color={Colors.creamMuted} style={{ flex: 1 }}>
              {t('auth.consent')}
            </AppText>
          </Pressable>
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
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginBottom: Spacing.md },
  check: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  checkOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
