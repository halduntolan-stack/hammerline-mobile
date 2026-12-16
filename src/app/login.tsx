import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { login, sessionExpired, dismissSessionExpired } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t('auth.emailError'));
    if (!password) return setError(t('auth.passwordError'));
    setLoading(true);
    setError(null);
    try {
      await login(email.trim(), password);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setError(t('auth.invalid'));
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
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.xl }}>
            {t('auth.loginTitle')}
          </AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>
            {t('auth.loginSubtitle')}
          </AppText>
          {sessionExpired ? (
            <Pressable onPress={dismissSessionExpired} style={styles.notice}>
              <AppText variant="small" color={Colors.gold}>
                {t('auth.loginSubtitle')}
              </AppText>
            </Pressable>
          ) : null}
          <View style={{ marginTop: Spacing.lg }}>
            <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" />
            <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secure textContentType="password" />
            {error ? <AppText variant="small" color={Colors.danger} style={{ marginBottom: Spacing.sm }}>{error}</AppText> : null}
            <Button label={t('auth.submitLogin')} onPress={() => void submit()} loading={loading} fullWidth style={{ marginTop: 14 }} />
            <Pressable onPress={() => router.push('/forgot-password' as never)} style={{ marginTop: Spacing.md }}>
              <AppText variant="small" color={Colors.gold} align="center">{t('auth.forgot')}</AppText>
            </Pressable>
            <Pressable onPress={() => router.replace('/register')} style={{ marginTop: Spacing.lg }}>
              <AppText variant="small" color={Colors.gold} align="center">
                {t('auth.toRegister')}
              </AppText>
            </Pressable>
            <Pressable onPress={() => router.back()} style={{ marginTop: Spacing.md }}>
              <AppText variant="small" color={Colors.creamFaint} align="center">
                {t('common.back')}
              </AppText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.navy },
  content: { flexGrow: 1, justifyContent: 'center', padding: Spacing.lg },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  notice: { marginTop: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.goldDim, borderWidth: 1, borderColor: 'rgba(201,162,39,0.35)' },
});
