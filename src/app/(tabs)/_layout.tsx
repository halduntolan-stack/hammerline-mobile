import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Colors, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

function TabBar({ state, descriptors, insets, navigateToTab }: BottomTabBarProps) {
  const { t } = useI18n();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Spacing.sm) }]}>
      <View style={styles.barInner}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key]?.options;
          const label = options?.title ?? route.name;
          return (
            <Pressable
              key={route.key}
              onPress={() => {
                if (!focused) navigateToTab(route.key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={({ pressed }) => [styles.tab, pressed && styles.tabPressed]}>
              <View style={[styles.indicator, focused && styles.indicatorActive]} />
              <AppText variant="tiny" weight={focused ? '700' : '500'} color={focused ? Colors.gold : Colors.creamFaint} style={styles.tabLabel}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useI18n();
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: Colors.navy } }}
      tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="auctions" options={{ title: t('tabs.auctions') }} />
      <Tabs.Screen name="select" options={{ title: t('tabs.select') }} />
      <Tabs.Screen name="lots" options={{ title: t('tabs.lots') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: 'rgba(245,239,227,0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(201,162,39,0.18)',
    paddingTop: Spacing.sm,
  },
  barInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: Spacing.sm,
  },
  tab: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: Spacing.xs },
  tabPressed: { opacity: 0.6 },
  indicator: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'transparent' },
  indicatorActive: { backgroundColor: Colors.gold, width: 16 },
  tabLabel: { letterSpacing: 0.8 },
});
