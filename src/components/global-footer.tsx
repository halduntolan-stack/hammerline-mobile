import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

const TABS = [
  { href: '/', key: 'tabs.home' as const },
  { href: '/auctions', key: 'tabs.auctions' as const },
  { href: '/select', key: 'tabs.select' as const },
  { href: '/profile', key: 'tabs.profile' as const },
];

export function GlobalFooter() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const visible = /^\/(lot\/|auction\/|select\/|apply|login|register|forgot-password|notifications|about)/.test(pathname);
  if (!visible) return null;
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Spacing.sm) }]}>
      {TABS.map((tab) => {
        const active = tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
        return (
          <Pressable key={tab.href} onPress={() => router.push(tab.href as never)} style={styles.tab}>
            <View style={[styles.dot, active && styles.dotActive]} />
            <AppText variant="tiny" weight={active ? '700' : '500'} color={active ? Colors.gold : Colors.creamFaint} style={{ letterSpacing: 0.8 }}>{t(tab.key)}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: 'rgba(245,239,227,0.98)', borderTopWidth: 1, borderTopColor: 'rgba(201,162,39,0.18)', paddingTop: Spacing.sm, zIndex: 20 },
  tab: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: Spacing.xs },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  dotActive: { width: 16, backgroundColor: Colors.gold },
});
