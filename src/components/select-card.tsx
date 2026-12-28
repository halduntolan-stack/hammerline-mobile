import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { resolveMediaUrl } from '@/lib/config';
import { formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { ID } from '@/lib/types';

import { AppText } from './ui/text';

type Props = { id: ID; title: string; artistName?: string; image?: string; price?: number; currency?: string; width: number };

export function SelectCard({ id, title, artistName, image, price, currency, width }: Props) {
  const router = useRouter();
  const { locale } = useI18n();
  const uri = resolveMediaUrl(image);
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [{ width }, pressed && { opacity: 0.85 }]} onPress={() => router.push(`/select/${id}` as never)}>
      <View style={[styles.imageWrap, { height: width * 1.05 }]}>
        {uri ? <Image source={{ uri }} style={styles.image} contentFit="contain" transition={200} cachePolicy="memory-disk" /> : null}
      </View>
      {artistName ? <AppText variant="small" weight="700" color={Colors.gold} numberOfLines={1} style={{ marginTop: Spacing.sm }}>{artistName}</AppText> : null}
      <AppText variant="subtitle" color={Colors.cream} numberOfLines={2} style={{ marginTop: 4 }}>{title}</AppText>
      <AppText variant="body" weight="700" color={Colors.cream} style={{ marginTop: 4 }}>
        {formatMoney(price, locale, 0, { currency: (currency || 'USD') as 'USD', noConvert: true })}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  imageWrap: { backgroundColor: Colors.navySoft, borderRadius: Radius.md, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
});
