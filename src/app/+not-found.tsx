import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

export default function NotFoundScreen() {
  const router = useRouter();
  const { t } = useI18n();
  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.wrap}>
        <AppText variant="label" color={Colors.gold}>
          404
        </AppText>
        <AppText variant="display" color={Colors.cream} align="center">
          {t('notfound.title')}
        </AppText>
        <AppText variant="small" color={Colors.creamMuted} align="center">
          {t('notfound.text')}
        </AppText>
        <Button label={t('tabs.home')} onPress={() => router.replace('/')} style={styles.button} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.xl },
  button: { marginTop: Spacing.lg },
});
