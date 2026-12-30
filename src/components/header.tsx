import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

import { AppText } from './ui/text';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <AppText
        variant={compact ? 'subtitle' : 'title'}
        color={Colors.cream}
        style={styles.brandText}>
        HAMMERLINE
      </AppText>
      <View style={styles.brandRow}>
        <View style={styles.rule} />
        <AppText variant="tiny" color={Colors.gold} style={styles.brandSub}>
          GLOBAL AUCTION PLATFORM
        </AppText>
      </View>
    </View>
  );
}

/** Ana sayfa üst alanı: marka + canlı durum. */
export function HomeHeader({ right }: { right?: ReactNode }) {
  return (
    <View style={styles.homeHeader}>
      <BrandMark />
      {right}
    </View>
  );
}

/** İç sayfa başlığı: geri butonu + başlık. */
export function PageHeader({
  title,
  subtitle,
  right,
  fallbackHref = '/',
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  fallbackHref?: string;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const canGoBack = router.canGoBack();

  return (
    <View style={styles.pageHeader}>
      <Pressable
        onPress={() => (canGoBack ? router.back() : router.replace(fallbackHref))}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
        <AppText variant="body" color={Colors.cream} style={styles.backGlyph}>
          ‹
        </AppText>
      </Pressable>
      <View style={styles.pageTitleWrap}>
        <AppText variant="subtitle" color={Colors.cream} numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="tiny" color={Colors.creamFaint} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={styles.rightSlot}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { gap: 1 },
  brandText: { letterSpacing: 2.4, fontSize: 20, lineHeight: 24 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rule: { width: 22, height: 1, backgroundColor: Colors.gold },
  brandSub: { letterSpacing: 3.2, fontSize: 9 },
  homeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
  },
  pageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 48,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.navyLine,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.navySoft,
  },
  backGlyph: { fontSize: 24, lineHeight: 26, marginTop: -3, marginLeft: -1 },
  pageTitleWrap: { flex: 1, gap: 1 },
  rightSlot: { minWidth: 36, alignItems: 'flex-end' },
  pressed: { opacity: 0.7 },
});
