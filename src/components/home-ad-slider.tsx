import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchSliderAds } from '@/lib/api';
import { API_URL, resolveMediaUrl } from '@/lib/config';
import { useI18n } from '@/lib/i18n';
import type { Auction, SliderAd, UpcomingPreview } from '@/lib/types';

import { AppText } from './ui/text';

type HomeSlide = {
  key: string;
  image: string | null;
  label?: string;
  title: string;
  seller?: string;
  href: { kind: 'internal' | 'external'; value: string } | null;
};

const AUTO_ADVANCE_MS = 6000;

function externalUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized.startsWith('/en/') || normalized.startsWith('/tr/')) return `${API_URL}${normalized}`;
  return `${API_URL}/en${normalized}`;
}

function adHref(ad: SliderAd): HomeSlide['href'] {
  const link = (ad.link || '').trim();
  const auctionId = ad.auctionId ?? (link.match(/\/auctions?\/(\d+)/)?.[1] || null);
  if (auctionId) return { kind: 'internal', value: `/auction/${String(auctionId)}` };
  if (!link) return null;
  if (/^https?:\/\//i.test(link)) return { kind: 'external', value: link };
  if (link.startsWith('/select') || link.startsWith('/previews')) return { kind: 'external', value: externalUrl(link) };
  if (link.startsWith('/auction/')) return { kind: 'internal', value: link };
  return { kind: 'external', value: externalUrl(link) };
}

/**
 * Site ana sayfasındaki tanıtım slider'ının mobil karşılığı.
 * Sitedeki sırayı korur: önce yaklaşan önizleme, sonra aktif slider reklamları
 * (order alanına göre). Reklam yoksa yayındaki müzayedelere düşer.
 */
export function HomeAdSlider({ auctions, previews }: { auctions?: Auction[]; previews?: UpcomingPreview[] }) {
  const router = useRouter();
  const { t } = useI18n();
  const adsRemote = useRemote((signal) => fetchSliderAds(signal), []);
  const [index, setIndex] = useState(0);

  const slides = useMemo<HomeSlide[]>(() => {
    const preview = previews?.[0];
    const previewSlides: HomeSlide[] = preview?.img
      ? [
          {
            key: `preview-${preview.slug}`,
            image: resolveMediaUrl(preview.img) ?? null,
            label: t('home.sliderPreview').toUpperCase(),
            title: preview.title,
            seller: preview.dates || preview.tag || undefined,
            href: { kind: 'external', value: externalUrl(`/en/previews/${preview.slug}`) },
          },
        ]
      : [];

    const adSlides: HomeSlide[] = (adsRemote.data ?? [])
      .filter((ad) => ad.status === 'active' && Boolean(ad.bannerImage))
      .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      .map((ad) => {
        const link = ad.link || '';
        const isSelect = link.startsWith('/select');
        const title = (ad.title || ad.auctionName || '').trim();
        return {
          key: `ad-${String(ad.id)}`,
          image: resolveMediaUrl(ad.bannerImage) ?? null,
          label: isSelect ? 'HAMMERLINE SELECT' : undefined,
          title,
          seller: (ad.sellerName || ad.displaySellerName || '').trim() || undefined,
          href: adHref(ad),
        };
      });

    if (previewSlides.length || adSlides.length) return [...previewSlides, ...adSlides];

    return (auctions ?? [])
      .filter((auction) => Boolean(auction.bannerImage || auction.coverImage))
      .slice(0, 5)
      .map((auction) => ({
        key: `auction-${String(auction.id)}`,
        image: resolveMediaUrl(auction.bannerImage || auction.coverImage) ?? null,
        label: 'HAMMERLINE',
        title: (auction.name || '').trim(),
        seller: auction.sellerName?.trim() || undefined,
        href: { kind: 'internal' as const, value: `/auction/${String(auction.id)}` },
      }));
  }, [adsRemote.data, auctions, previews, t]);

  useEffect(() => {
    setIndex((current) => (slides.length ? Math.min(current, slides.length - 1) : 0));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % slides.length), AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (!slides.length) return null;

  const slide = slides[Math.min(index, slides.length - 1)];
  const open = () => {
    if (!slide.href) return;
    if (slide.href.kind === 'external') {
      void Linking.openURL(slide.href.value);
    } else {
      router.push(slide.href.value as never);
    }
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={slide.title || slide.label || 'Hammerline'}
        onPress={open}
        style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}>
        <View style={styles.imageWrap}>
          {slide.image ? (
            <Image
              source={{ uri: slide.image }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={250}
              cachePolicy="memory-disk"
              accessibilityLabel={slide.title || 'Hammerline'}
            />
          ) : null}
          <LinearGradient
            colors={['rgba(23,19,15,0.02)', 'rgba(23,19,15,0.18)', 'rgba(23,19,15,0.84)']}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.overlay}>
            {slide.label ? (
              <AppText variant="tiny" weight="700" color={Colors.goldSoft} style={styles.label}>
                {slide.label}
              </AppText>
            ) : null}
            {slide.title ? (
              <AppText variant="title" color={Colors.paper} numberOfLines={2}>
                {slide.title}
              </AppText>
            ) : null}
            {slide.seller ? (
              <AppText variant="tiny" color={Colors.paperMuted} numberOfLines={1} style={{ marginTop: 4 }}>
                {slide.seller}
              </AppText>
            ) : null}
          </View>
        </View>
      </Pressable>
      {slides.length > 1 ? (
        <View style={styles.dots}>
          {slides.map((item, i) => (
            <Pressable
              key={item.key}
              onPress={() => setIndex(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: i === index }}
              accessibilityLabel={`${i + 1} / ${slides.length}`}
              style={styles.dotTouch}>
              <View style={[styles.dot, i === index && styles.dotActive]} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: Spacing.md, marginBottom: Spacing.lg },
  card: { borderRadius: Radius.lg, overflow: 'hidden', backgroundColor: Colors.navyDeep, ...Shadow.card },
  imageWrap: { width: '100%', aspectRatio: 16 / 9, backgroundColor: Colors.navyDeep },
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: Spacing.lg, gap: 2 },
  label: { letterSpacing: 1.3, fontSize: 8, marginBottom: 4 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 2, marginTop: Spacing.xs },
  dotTouch: { width: 32, height: 40, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.navyLine },
  dotActive: { backgroundColor: Colors.gold, width: 18 },
});
