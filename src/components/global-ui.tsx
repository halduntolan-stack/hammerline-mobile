import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import { categoryName } from '@/lib/category';
import { resolveMediaUrl } from '@/lib/config';
import { fetchNotifications } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatMoney, formatLotMoney, formatCountdown } from '@/lib/format';
import { useAuctionClock } from '@/hooks/use-auction-clock';
import { auctionSummary } from '@/lib/auction-summary';
import { useI18n, locales, type Locale } from '@/lib/i18n';
import type { Auction, Lot } from '@/lib/types';

import { AppText } from './ui/text';
import { Badge } from './ui/feedback';
import { BellIcon, PersonIcon } from './ui/icons';

export function GlobalBrand({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brand}>
      <AppText variant={compact ? 'subtitle' : 'title'} color={Colors.cream} style={styles.brandName}>
        HAMMERLINE
      </AppText>
      <View style={styles.brandRow}>
        <View style={styles.rule} />
        <AppText variant="tiny" color={Colors.gold} style={styles.brandGlobal}>
          GLOBAL
        </AppText>
      </View>
    </View>
  );
}

export function LanguagePicker({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { locale, setLocale, t } = useI18n();
  const names: Record<Locale, string> = { en: 'English', fr: 'Français', de: 'Deutsch', es: 'Español' };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {/* Not one element for the screen reader: otherwise the languages inside cannot be reached one by one. */}
      <Pressable accessible={false} style={styles.backdrop} onPress={onClose}>
        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          <AppText variant="subtitle" color={Colors.cream} style={{ marginBottom: Spacing.md }}>
            {t('common.language')}
          </AppText>
          {locales.map((code) => (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected: locale === code }}
              accessibilityLabel={names[code]}
              style={[styles.langRow, locale === code && styles.langRowActive]}
              onPress={() => {
                setLocale(code);
                onClose();
              }}>
              <AppText variant="body" color={Colors.cream}>
                {names[code]}
              </AppText>
              <AppText variant="tiny" color={locale === code ? Colors.gold : Colors.creamFaint}>
                {code.toUpperCase()}
              </AppText>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  );
}

export function HeaderActions({ onLanguage, onAccount }: { onLanguage: () => void; onAccount: () => void }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    if (!user) { setUnread(0); return; }
    let alive = true;
    const load = () => fetchNotifications().then((res) => { if (alive) setUnread(res.unread); }).catch(() => {});
    load();
    const timer = setInterval(load, 30000);
    return () => { alive = false; clearInterval(timer); };
  }, [user]);
  return (
    <View style={styles.actions}>
      <Pressable onPress={onLanguage} style={styles.actionPill} accessibilityLabel={t('common.language')}>
        <AppText variant="tiny" weight="700" color={Colors.gold}>
          {locale.toUpperCase()}
        </AppText>
      </Pressable>
      {user ? (
        <Pressable onPress={() => router.push('/notifications' as never)} style={styles.actionPill} accessibilityLabel={t('notifications.title')}>
          <BellIcon />
          {unread > 0 ? <View style={styles.bellBadge}><AppText variant="tiny" color={Colors.navy} style={{ fontSize: 8 }}>{unread > 9 ? '9+' : unread}</AppText></View> : null}
        </Pressable>
      ) : null}
      <Pressable onPress={onAccount} style={styles.actionPill} accessibilityLabel={t('common.account')}>
        <PersonIcon />
      </Pressable>
    </View>
  );
}

export function StatusPill({ status }: { status?: string }) {
  const { t } = useI18n();
  const tone = status === 'live' ? 'live' : status === 'open' ? 'teal' : status === 'sold' ? 'gold' : 'muted';
  return <Badge label={t(`status.${status || 'closed'}` as any)} tone={tone} dot={status === 'live' || status === 'open'} />;
}

export function LotTile({ lot, onPress, width = 172, hideStatus = false, countdownAt, startsAt }: { lot: Lot; onPress?: () => void; width?: number; hideStatus?: boolean; countdownAt?: number | null; startsAt?: string | number | null }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const image = resolveMediaUrl(lot.images?.[0] || lot.img);
  const targetEndsAt = countdownAt ?? lot.endsAt;
  const { labelKey, countdown, known } = useAuctionClock(lot.status, startsAt, targetEndsAt);
  const closed = ['closed', 'sold', 'unsold'].includes(String(lot.status));
  const price = Number(lot.bidCount) > 0 ? (lot.currentBid ?? lot.startPrice ?? 0) : (lot.startPrice ?? lot.currentBid ?? 0);
  const artist = typeof lot.artist === 'string' ? lot.artist : lot.artist?.name;

  return (
    <Pressable onPress={onPress ?? (() => router.push(`/lot/${lot.id}` as never))} style={({ pressed }) => [styles.lotTile, { width }, pressed && { opacity: 0.85 }]}>
      <View style={styles.lotImage}>
        {image ? (
          <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="contain" transition={180} cachePolicy="memory-disk" />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.navySoft }]} />
        )}
        {!hideStatus ? (
          <View style={styles.lotBadge}>
            <StatusPill status={lot.status} />
          </View>
        ) : null}
      </View>
      <View style={{ gap: 4, marginTop: Spacing.sm }}>
        <AppText variant="tiny" color={Colors.gold} numberOfLines={1} style={styles.eyebrow}>
          {String(artist || lot.artistSlug || '').toUpperCase()}
        </AppText>
        <AppText variant="subtitle" color={Colors.cream} numberOfLines={2}>
          {lot.title}
        </AppText>
        <View style={styles.lotMeta}>
          <View>
            <AppText variant="tiny" color={Colors.creamFaint}>
              {closed && lot.status === 'sold' ? t('common.soldFor') : t(lot.bidCount ? 'common.currentBid' : 'common.startingBid')}
            </AppText>
            <AppText variant="small" weight="700" color={Colors.cream}>
              {formatLotMoney(closed && lot.status === 'sold' ? lot.hammer ?? price : price, locale, lot.currency)}
            </AppText>
          </View>
          {!closed && known ? (
            <View style={{ alignItems: 'flex-end' }}>
              <AppText variant="tiny" color={Colors.creamFaint}>
                {t(labelKey)}
              </AppText>
              <AppText variant="small" weight="700" color={countdown.totalMs < 600_000 ? Colors.gold : Colors.creamMuted}>
                {formatCountdown(countdown, locale)}
              </AppText>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function AuctionTile({ auction, onPress }: { auction: Auction; onPress?: () => void }) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const image = resolveMediaUrl(auction.bannerImage || auction.coverImage);
  const { labelKey, countdown, known } = useAuctionClock(auction.status, auction.startsAt, auction.biddingClosesAt);
  const summary = auctionSummary(auction.description);
  const categoryLabel = categoryName(auction.category, t);
  return (
    <Pressable onPress={onPress ?? (() => router.push(`/auction/${auction.id}` as never))} style={({ pressed }) => [styles.auctionTile, pressed && { opacity: 0.9 }]}>
      <View style={styles.auctionImage}>
        {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="contain" transition={180} /> : null}
        <View style={styles.lotBadge}>
          <StatusPill status={auction.status} />
        </View>
      </View>
      <View style={{ padding: Spacing.lg, gap: Spacing.sm }}>
        <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
          {[categoryLabel, auction.location].filter(Boolean).join(' · ').toUpperCase()}
        </AppText>
        <AppText variant="title" color={Colors.cream} numberOfLines={2}>
          {auction.name}
        </AppText>
        {summary ? (
          <AppText variant="small" color={Colors.creamMuted} numberOfLines={2}>
            {summary}
          </AppText>
        ) : null}
        {auction.sellerName ? (
          <AppText variant="body" weight="700" color={Colors.gold}>
            {auction.sellerName}
          </AppText>
        ) : null}
        <View style={styles.auctionFoot}>
          <AppText variant="small" color={Colors.creamFaint}>
            {auction.lotCount ?? 0} {t('auctions.lots')}
          </AppText>
          {known ? (
            <AppText variant="small" weight="700" color={Colors.gold}>
              {labelKey === 'common.opensIn' ? `${t(labelKey)} ` : ''}{formatCountdown(countdown, locale)}
            </AppText>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function SectionHead({ eyebrow, title, action, onAction }: { eyebrow?: string; title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionHead}>
      <View style={{ flex: 1 }}>
        {eyebrow ? (
          <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
            {eyebrow.toUpperCase()}
          </AppText>
        ) : null}
        <AppText variant="title" color={Colors.cream} style={{ marginTop: 4 }}>
          {title}
        </AppText>
      </View>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText variant="tiny" weight="700" color={Colors.gold}>
            {action.toUpperCase()}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { gap: 2 },
  brandName: { letterSpacing: 1.4, fontSize: 18, lineHeight: 22 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  rule: { width: 18, height: 1, backgroundColor: Colors.gold },
  brandGlobal: { letterSpacing: 3, fontSize: 8 },
  actions: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  bellBadge: { position: 'absolute', top: 2, right: 2, minWidth: 14, height: 14, borderRadius: 7, backgroundColor: Colors.gold, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  actionPill: {
    minWidth: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: Colors.navyLine,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: Colors.navySoft,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end', padding: 18 },
  sheet: { backgroundColor: Colors.navy, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(23,19,15,0.08)',
  },
  langRowActive: { backgroundColor: 'rgba(201,162,39,0.06)', paddingHorizontal: 8, borderRadius: 8 },
  lotTile: {},
  lotImage: { width: '100%', aspectRatio: 4 / 5, borderRadius: Radius.md, overflow: 'hidden', backgroundColor: Colors.navySoft },
  lotBadge: { position: 'absolute', left: 8, top: 8 },
  lotMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 2 },
  eyebrow: { letterSpacing: 1.4, fontSize: 9 },
  auctionTile: {
    backgroundColor: Colors.navySoft,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.navyLine,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  auctionImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.navyDeep },
  auctionFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: Spacing.md, marginTop: Spacing.xl, marginBottom: Spacing.md },
});
