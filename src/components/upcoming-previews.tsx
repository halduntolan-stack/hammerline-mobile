import { Image } from 'expo-image';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { SectionHead } from '@/components/global-ui';
import { API_URL, resolveMediaUrl } from '@/lib/config';
import { useI18n } from '@/lib/i18n';
import type { UpcomingPreview } from '@/lib/types';

import { AppText } from './ui/text';

/**
 * Ana sayfada “Ongoing auctions”tan hemen sonra gelen yaklaşan önizlemeler.
 * Kartlar site ile aynı içeriktedir; ayrıntılı önizleme sayfaları web'dedir.
 */
export function UpcomingPreviews({ previews }: { previews: UpcomingPreview[] }) {
  const { t, locale } = useI18n();
  if (!previews.length) return null;

  const openAll = () => {
    void Linking.openURL(`${API_URL}/${locale}/previews`);
  };

  return (
    <View style={styles.wrap}>
      <SectionHead
        eyebrow={t('home.previewsEyebrow')}
        title={t('home.previewsTitle')}
        action={t('home.previewsAction')}
        onAction={openAll}
      />
      <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.md }}>
        {t('home.previewsSubtitle')}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {previews.map((item) => {
          const image = resolveMediaUrl(item.img);
          return (
            <Pressable
              key={item.slug}
              accessibilityRole="button"
              accessibilityLabel={`${item.title} — ${t('home.previewsBadge')}`}
              onPress={() => void Linking.openURL(`${API_URL}/${locale}/previews/${item.slug}`)}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}>
              <View style={styles.imageWrap}>
                {image ? (
                  <Image source={{ uri: image }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} cachePolicy="memory-disk" />
                ) : null}
                <View style={styles.badge}>
                  <AppText variant="tiny" weight="700" color={Colors.navyDeep} style={styles.badgeText}>
                    {t('home.previewsBadge')}
                  </AppText>
                </View>
              </View>
              <View style={styles.body}>
                <AppText variant="tiny" weight="700" color={Colors.gold} style={styles.tag} numberOfLines={1}>
                  {(item.tag || t('home.previewsEyebrow')).toUpperCase()}
                </AppText>
                <AppText variant="subtitle" color={Colors.cream} numberOfLines={2}>
                  {item.title}
                </AppText>
                {item.desc ? (
                  <AppText variant="small" color={Colors.creamMuted} numberOfLines={2} style={{ marginTop: 4 }}>
                    {item.desc}
                  </AppText>
                ) : null}
                {item.dates ? (
                  <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: 8 }}>
                    {item.dates}
                  </AppText>
                ) : null}
                <AppText variant="tiny" weight="700" color={Colors.gold} style={{ marginTop: 10 }}>
                  {t('home.previewsView')} →
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: Spacing.xl },
  row: { gap: Spacing.md, paddingRight: Spacing.lg, paddingBottom: 4 },
  card: { width: 264, backgroundColor: Colors.navySoft, borderRadius: Radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: Colors.navyLine, ...Shadow.card },
  imageWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.navyLine },
  badge: { position: 'absolute', left: 10, bottom: 10, backgroundColor: Colors.gold, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, maxWidth: '92%' },
  badgeText: { fontSize: 7, letterSpacing: 0.7 },
  body: { padding: Spacing.md, gap: 3 },
  tag: { letterSpacing: 1.1, fontSize: 8, marginBottom: 4 },
});
