import { StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { useCountdown } from '@/hooks/use-countdown';
import type { Countdown } from '@/lib/format';

import { AppText } from './ui/text';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function TimeCell({ value, label, compact }: { value: string; label: string; compact: boolean }) {
  return (
    <View style={[styles.cell, compact && styles.cellCompact]}>
      <AppText
        variant={compact ? 'small' : 'subtitle'}
        weight="700"
        color={Colors.cream}
        style={styles.digits}>
        {value}
      </AppText>
      {!compact ? (
        <AppText variant="tiny" color={Colors.creamFaint} style={styles.cellLabel}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

/**
 * Kalan süre sayacı. `compact` modda sadece "02:14:09" biçiminde gösterilir.
 */
export function CountdownView({
  countdown,
  compact = false,
  suffix = 'kaldı',
  endedLabel = 'Müzayede sona erdi',
  endedTone = 'danger',
}: {
  countdown: Countdown;
  compact?: boolean;
  suffix?: string;
  endedLabel?: string;
  endedTone?: 'danger' | 'muted';
}) {
  if (countdown.ended) {
    return (
      <AppText
        variant="small"
        weight={endedTone === 'danger' ? '700' : '400'}
        color={endedTone === 'danger' ? Colors.danger : Colors.creamFaint}>
        {endedLabel}
      </AppText>
    );
  }

  if (compact) {
    const text =
      countdown.days > 0
        ? `${countdown.days}g ${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`
        : `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`;
    return (
      <AppText variant="small" weight="700" color={countdown.totalMs < 600_000 ? Colors.gold : Colors.creamMuted}>
        {text}
      </AppText>
    );
  }

  return (
    <View>
      <View style={styles.row}>
        {countdown.days > 0 ? (
          <>
            <TimeCell value={String(countdown.days)} label="GÜN" compact={false} />
            <AppText color={Colors.creamFaint} style={styles.colon}>
              :
            </AppText>
          </>
        ) : null}
        <TimeCell value={pad(countdown.hours)} label="SAAT" compact={false} />
        <AppText color={Colors.creamFaint} style={styles.colon}>
          :
        </AppText>
        <TimeCell value={pad(countdown.minutes)} label="DAKİKA" compact={false} />
        <AppText color={Colors.creamFaint} style={styles.colon}>
          :
        </AppText>
        <TimeCell value={pad(countdown.seconds)} label="SANİYE" compact={false} />
      </View>
      {suffix ? (
        <AppText variant="tiny" color={Colors.creamFaint} style={styles.suffix}>
          {suffix}
        </AppText>
      ) : null}
    </View>
  );
}

/** endsAt (ms) alıp kendi sayacını yöneten kısayol. */
export function LotCountdown({
  endsAt,
  compact = true,
  suffix,
  endedLabel = 'Müzayede sona erdi',
  endedTone = 'danger',
}: {
  endsAt?: number | null;
  compact?: boolean;
  suffix?: string;
  endedLabel?: string;
  endedTone?: 'danger' | 'muted';
}) {
  const countdown = useCountdown(endsAt);
  if (!endsAt) {
    return (
      <AppText variant="small" color={Colors.creamFaint}>
        —
      </AppText>
    );
  }
  return (
    <CountdownView
      countdown={countdown}
      compact={compact}
      suffix={suffix}
      endedLabel={endedLabel}
      endedTone={endedTone}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  cell: {
    minWidth: 54,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: 'rgba(23,19,15,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(23,19,15,0.09)',
    alignItems: 'center',
  },
  cellCompact: {
    minWidth: 0,
    paddingVertical: 0,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  digits: { fontVariant: ['tabular-nums'] },
  cellLabel: { letterSpacing: 1, marginTop: 2 },
  colon: { fontSize: 18, marginTop: 10 },
  suffix: { marginTop: Spacing.sm, letterSpacing: 0.6 },
});
