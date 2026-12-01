import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { liveStatusLabel, useLive, type LiveStatus } from '@/lib/live';

import { AppText } from './ui/text';

const TONE: Record<LiveStatus, string> = {
  live: Colors.tealSoft,
  connecting: Colors.gold,
  retrying: Colors.gold,
  offline: Colors.danger,
  paused: Colors.creamFaint,
  idle: Colors.creamFaint,
};

/** Canlı yayın bağlantısının durumunu gösteren küçük gösterge. */
export function LiveIndicator() {
  const { status, isOnline, reconnect } = useLive();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (status !== 'live') {
      pulse.setValue(1);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.35,
          duration: 900,
          // Web'de native animasyon modülü yok; JS sürücüsüne düş.
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, status]);

  const color = TONE[status];
  const label = liveStatusLabel(status, isOnline);

  return (
    <Pressable
      onPress={reconnect}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Canlı bağlantı durumu: ${label}. Yeniden bağlanmak için dokunun.`}
      style={styles.wrap}>
      {status === 'live' ? (
        <Animated.View style={[styles.dot, { backgroundColor: color, opacity: pulse }]} />
      ) : (
        <View style={[styles.dot, { backgroundColor: color }]} />
      )}
      <AppText variant="tiny" color={color} style={styles.label}>
        {label.toLocaleUpperCase('tr-TR')}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(23,19,15,0.12)',
    backgroundColor: 'rgba(245,239,227,0.85)',
    marginTop: Spacing.xs,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: { letterSpacing: 1 },
});
