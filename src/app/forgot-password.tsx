import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { authErrorKey, forgotPassword } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(t('auth.emailError'));
    setBusy(true);
    try { await forgotPassword(email.trim(), locale); setSent(true); }
    catch (e) { setError(t(authErrorKey(e, 'auth.generic'))); }
    finally { setBusy(false); }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.flex}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.inner}>
          <GlobalBrand />
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 36, marginTop: Spacing.lg }}>{t('auth.forgotTitle')}</AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, marginBottom: Spacing.lg }}>{t('auth.forgotSubtitle')}</AppText>
          {sent ? (
            <View style={styles.card}>
              <AppText variant="subtitle" color={Colors.cream}>{t('auth.forgotSentTitle')}</AppText>
              <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('auth.forgotSentText')}</AppText>
              <Button label={t('auth.toLogin')} onPress={() => router.replace('/login')} style={{ marginTop: Spacing.lg }} fullWidth />
            </View>
          ) : (
            <View style={styles.card}>
              <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" textContentType="emailAddress" />
              {error ? <AppText variant="small" color={Colors.danger} style={{ marginBottom: Spacing.sm }}>{error}</AppText> : null}
              <Button label={busy ? t('common.loading') : t('auth.forgotSubmit')} onPress={() => void submit()} loading={busy} fullWidth />
              <Pressable onPress={() => router.replace('/login')} style={{ marginTop: Spacing.lg }}>
                <AppText variant="small" color={Colors.gold} align="center">{t('auth.toLogin')}</AppText>
              </Pressable>
            </View>
          )}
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
  card: { backgroundColor: Colors.navySoft, borderRadius: 18, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg },
});
