import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

import { Button } from './button';
import { AppText } from './text';

export type Tone = 'gold' | 'teal' | 'muted' | 'danger' | 'live';

const TONES: Record<Tone, { bg: string; fg: string; border: string }> = {
  gold: { bg: Colors.goldDim, fg: Colors.gold, border: 'rgba(201,162,39,0.4)' },
  teal: { bg: Colors.tealDim, fg: Colors.tealSoft, border: 'rgba(20,184,166,0.4)' },
  muted: { bg: 'rgba(23,19,15,0.06)', fg: Colors.creamMuted, border: 'rgba(23,19,15,0.14)' },
  danger: { bg: Colors.dangerDim, fg: Colors.danger, border: 'rgba(224,97,79,0.4)' },
  live: { bg: 'rgba(20,184,166,0.14)', fg: Colors.tealSoft, border: 'rgba(20,184,166,0.5)' },
};

export function Badge({
  label,
  tone = 'muted',
  dot = false,
}: {
  label: string;
  tone?: Tone;
  dot?: boolean;
}) {
  const colors = TONES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: colors.fg }]} /> : null}
      <AppText variant="tiny" weight="700" color={colors.fg} style={styles.badgeLabel}>
        {label}
      </AppText>
    </View>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={Colors.gold} />
      <AppText variant="small" color={Colors.creamFaint} style={styles.centerText}>
        {label ?? t('common.loading')}
      </AppText>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
  title,
}: {
  message: string;
  onRetry?: () => void;
  title?: string;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.panel}>
      <AppText variant="subtitle" color={Colors.cream}>
        {title ?? t('common.error')}
      </AppText>
      <AppText variant="small" color={Colors.creamMuted} style={styles.centerText}>
        {message}
      </AppText>
      {onRetry ? (
        <Button label={t('common.retry')} variant="outline" size="sm" onPress={onRetry} style={styles.panelButton} />
      ) : null}
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.panel}>
      <View style={styles.emptyMark}>
        <AppText variant="title" color={Colors.gold}>
          ✦
        </AppText>
      </View>
      <AppText variant="subtitle" align="center" color={Colors.cream}>
        {title}
      </AppText>
      {message ? (
        <AppText variant="small" align="center" color={Colors.creamMuted} style={styles.centerText}>
          {message}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="outline" size="sm" onPress={onAction} style={styles.panelButton} />
      ) : null}
    </View>
  );
}

/** Çevrimdışı / SSE koptu uyarı şeridi. */
export function ConnectionBanner({
  title,
  description,
  onRetry,
  tone = 'danger',
}: {
  title: string;
  description?: string;
  onRetry?: () => void;
  tone?: 'danger' | 'muted' | 'gold';
}) {
  const { t } = useI18n();
  const palette = TONES[tone];
  return (
    <View style={[styles.banner, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <View style={styles.bannerText}>
        <AppText variant="small" weight="700" color={palette.fg}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="tiny" color={Colors.creamMuted}>
            {description}
          </AppText>
        ) : null}
      </View>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={10} accessibilityRole="button">
          <AppText variant="tiny" weight="700" color={palette.fg}>
            {t('common.retry').toUpperCase()}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeLabel: { letterSpacing: 0.6 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    gap: Spacing.md,
  },
  centerText: { textAlign: 'center', marginTop: Spacing.xs },
  panel: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.navyLine,
    backgroundColor: Colors.navySoft,
  },
  panelButton: { marginTop: Spacing.sm },
  emptyMark: {
    width: 52,
    height: 52,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(201,162,39,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  bannerText: { flex: 1, gap: 2 },
});
