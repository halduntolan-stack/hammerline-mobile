import type { ReactNode } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

type ScreenProps = {
  children: ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
  /** İçeriğin en fazla genişliği (tablet/web). */
  centered?: boolean;
};

/** Güvenli alan + koyu lacivert zemin. */
export function Screen({ children, edges = ['top'], style, centered = true }: ScreenProps) {
  return (
    <SafeAreaView edges={edges} style={[styles.safe, style]}>
      <View style={[styles.body, centered && styles.centered]}>{children}</View>
    </SafeAreaView>
  );
}

type ScrollScreenProps = ScreenProps & {
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** Sekme çubuğunun altında kalmamak için ek alt boşluk. */
  bottomPadding?: number;
  keyboardShouldPersistTaps?: 'always' | 'handled' | 'never';
};

export function ScrollScreen({
  children,
  edges = ['top'],
  refreshing = false,
  onRefresh,
  contentStyle,
  bottomPadding = Spacing.xxl,
  keyboardShouldPersistTaps = 'handled',
}: ScrollScreenProps) {
  return (
    <SafeAreaView edges={edges} style={styles.safe}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }, contentStyle]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.gold}
              colors={[Colors.gold]}
              progressBackgroundColor={Colors.navySoft}
            />
          ) : undefined
        }>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.navy },
  body: { flex: 1 },
  centered: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  scroll: { flex: 1 },
  scrollContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
});
