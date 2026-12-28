import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

import { AppText } from './ui/text';

export function SectionHeader({
  title,
  eyebrow,
  actionLabel,
  onAction,
}: {
  title: string;
  eyebrow?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.titleWrap}>
        {eyebrow ? (
          <AppText variant="label" color={Colors.gold}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="title" color={Colors.cream} numberOfLines={2}>
          {title}
        </AppText>
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button">
          <AppText variant="tiny" weight="700" color={Colors.gold}>
            {actionLabel.toLocaleUpperCase('tr-TR')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  titleWrap: { gap: 2, flexShrink: 1 },
});
