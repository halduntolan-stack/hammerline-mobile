import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

/** Drawn from plain views: symbol characters are missing from the fonts of some phones. */
export function PersonIcon({ color = Colors.cream, size = 16 }: { color?: string; size?: number }) {
  const k = size / 16;
  return (
    <View style={[styles.box, { width: size, height: size }]} pointerEvents="none">
      <View style={{ width: 7 * k, height: 7 * k, borderRadius: 3.5 * k, borderWidth: 1.5 * k, borderColor: color }} />
      <View style={{ width: 14 * k, height: 7 * k, marginTop: 1.5 * k, borderTopLeftRadius: 7 * k, borderTopRightRadius: 7 * k, borderWidth: 1.5 * k, borderColor: color }} />
    </View>
  );
}

export function BellIcon({ color = Colors.cream, size = 16 }: { color?: string; size?: number }) {
  const k = size / 16;
  return (
    <View style={[styles.box, { width: size, height: size }]} pointerEvents="none">
      <View style={{ width: 2 * k, height: 2 * k, borderRadius: k, backgroundColor: color }} />
      <View style={{ width: 10 * k, height: 9 * k, borderTopLeftRadius: 5 * k, borderTopRightRadius: 5 * k, borderWidth: 1.5 * k, borderBottomWidth: 0, borderColor: color }} />
      <View style={{ width: 14 * k, height: 1.5 * k, borderRadius: k, backgroundColor: color }} />
      <View style={{ width: 4 * k, height: 2 * k, marginTop: k, borderBottomLeftRadius: 2 * k, borderBottomRightRadius: 2 * k, backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center' } });
