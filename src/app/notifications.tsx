import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { fetchNotifications, markNotificationsRead } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import type { NotificationItem } from '@/lib/types';
import { BellIcon } from '@/components/ui/icons';

function mobilePath(link?: string): string | null {
  if (!link) return null;
  if (link.startsWith('/lots/')) return `/lot/${link.slice(6)}`;
  if (link.startsWith('/auctions/')) return `/auction/${link.slice(10)}`;
  if (link.startsWith('/account')) return '/profile';
  return link.startsWith('/') ? link : null;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const res = await fetchNotifications();
      setItems(res.notifications);
      if (res.unread > 0) await markNotificationsRead();
    } catch {
      setError(t('common.error'));
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 10 }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel={t('common.back')}>
          <AppText variant="body" color={Colors.cream}>‹</AppText>
        </Pressable>
        <AppText variant="subtitle" color={Colors.cream}>{t('notifications.title')}</AppText>
        <View style={{ width: 42 }} />
      </View>
      {!user ? (
        <View style={styles.empty}>
          <BellIcon size={32} color={Colors.gold} />
          <AppText variant="subtitle" color={Colors.cream} style={{ marginTop: 14 }}>{t('notifications.title')}</AppText>
          <AppText variant="small" color={Colors.creamMuted} style={{ textAlign: 'center', marginTop: 6 }}>{t('notifications.signIn')}</AppText>
          <Button label={t('common.signIn')} onPress={() => router.push('/login')} style={{ marginTop: 18 }} />
        </View>
      ) : loading ? (
        <ActivityIndicator color={Colors.gold} style={{ marginTop: 60 }} />
      ) : error ? (
        <View style={styles.empty}>
          <AppText variant="small" color={Colors.danger}>{error}</AppText>
          <Button label={t('common.retry')} onPress={() => void load()} variant="outline" style={{ marginTop: 14 }} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <BellIcon size={32} color={Colors.creamFaint} />
          <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 12 }}>{t('notifications.empty')}</AppText>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: Spacing.md, paddingBottom: insets.bottom + 30 }} showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => void markNotificationsRead()} style={styles.markAll}>
            <AppText variant="tiny" color={Colors.gold}>✓</AppText>
            <AppText variant="tiny" color={Colors.gold}>{t('notifications.markRead')}</AppText>
          </Pressable>
          {items.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => {
                const path = mobilePath(item.link);
                if (path) router.push(path as never);
              }}
              style={[styles.card, !item.readAt && styles.cardUnread]}
            >
              <View style={styles.row}>
                <AppText variant="small" weight="700" color={Colors.cream} style={{ flex: 1 }}>{item.type === 'outbid' ? t('notifications.outbidTitle') : item.type === 'won' ? t('notifications.wonTitle') : item.type === 'bid' ? t('notifications.bidTitle') : item.title}</AppText>
                {!item.readAt ? <View style={styles.dot} /> : null}
              </View>
              {item.body ? <AppText variant="tiny" color={Colors.creamMuted} style={{ marginTop: 5, lineHeight: 18 }}>{item.body}</AppText> : null}
              {item.createdAt ? <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: 8 }}>{new Date(item.createdAt).toLocaleString(locale)}</AppText> : null}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.navy },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  markAll: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 4 },
  card: { backgroundColor: Colors.navySoft, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.md, marginBottom: Spacing.sm },
  cardUnread: { borderColor: 'rgba(185,146,79,.55)' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.gold },
});
