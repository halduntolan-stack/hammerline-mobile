import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

export default function AboutScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const steps = [
    ['01', t('home.step1'), t('home.step1Desc')],
    ['02', t('home.step2'), t('home.step2Desc')],
    ['03', t('home.step3'), t('home.step3Desc')],
  ];
  return (
    <ScrollScreen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.sm, paddingBottom: Spacing.md }}>
        <GlobalBrand />
        <Pressable onPress={() => router.back()} style={styles.close}>
          <AppText variant="tiny" color={Colors.gold}>{t('common.close').toUpperCase()}</AppText>
        </Pressable>
      </View>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.md }}>
        {t('home.how')}
      </AppText>
      <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, marginBottom: Spacing.lg }}>
        {t('home.subtitle')}
      </AppText>
      {steps.map(([num, title, desc]) => (
        <View key={num} style={styles.step}>
          <AppText variant="title" color={Colors.gold} style={{ width: 40 }}>{num}</AppText>
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle" color={Colors.cream}>{title}</AppText>
            <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 2 }}>{desc}</AppText>
          </View>
        </View>
      ))}
      <View style={styles.note}>
        <AppText variant="subtitle" color={Colors.cream}>{t('auction.terms')}</AppText>
        <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('auction.termsText')}</AppText>
        <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('lot.conditionText')}</AppText>
        <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>{t('lot.shippingText')}</AppText>
      </View>
      <View style={{ height: Spacing.xxl }} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  close: { borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.navySoft },
  step: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.md, borderTopWidth: 1, borderTopColor: 'rgba(23,19,15,0.1)' },
  note: { marginTop: Spacing.xl, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.navySoft, borderWidth: 1, borderColor: Colors.navyLine },
});
