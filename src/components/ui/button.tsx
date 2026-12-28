import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Colors, Radius, Spacing, Typography } from '@/constants/theme';

import { AppText } from './text';

type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'teal' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

const HEIGHT: Record<ButtonSize, number> = { sm: 36, md: 46, lg: 54 };

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  style,
  accessibilityLabel,
}: Props) {
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary'
      ? Colors.gold
      : variant === 'teal'
        ? Colors.teal
        : variant === 'danger'
          ? Colors.dangerDim
          : 'transparent';

  const borderColor =
    variant === 'outline' ? 'rgba(23, 19, 15, 0.28)' : variant === 'danger' ? Colors.danger : 'transparent';

  const textColor =
    variant === 'primary'
      ? Colors.navyDeep
      : variant === 'ghost'
        ? Colors.creamMuted
        : variant === 'danger'
          ? Colors.danger
          : Colors.cream;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          height: HEIGHT[size],
          backgroundColor: background,
          borderColor,
          borderWidth: variant === 'outline' || variant === 'danger' ? 1 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1,
          paddingHorizontal: size === 'sm' ? Spacing.md : Spacing.xl,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={textColor} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <AppText
            variant="small"
            weight="700"
            color={textColor}
            style={[styles.label, size === 'lg' ? Typography.body : null]}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  icon: { marginRight: 2 },
  label: { letterSpacing: 0.4, textAlign: 'center', flexShrink: 1 },
});
