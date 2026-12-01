import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { Colors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { resolveMediaUrl } from '@/lib/config';
import type { HeroSlide } from '@/lib/types';

import { AppText } from './ui/text';

const AUTO_ADVANCE_MS = 6500;

function slideTitle(slide: HeroSlide): string {
  return (slide.title ?? '').trim();
}

function slideSub(slide: HeroSlide): string {
  return (slide.sub ?? slide.subtitle ?? slide.description ?? '').trim();
}

/**
 * Ana sayfa hero slaytları. Sunucu `/api/hero` yanıtındaki `bg` alanı çıplak
 * dosya adıdır; görseller `<API_URL>/images/` altında servis edilir.
 *
 * Not: Bazı slayt görselleri metni kendi içinde taşıyan afişlerdir (title/sub
 * boş gelir). Bu durumda üstüne metin bindirmiyoruz; aksi halde başlıklar
 * birbirine karışıyor. Metin varsa görselin üzerine marka tipografisiyle
 * yerleştirilir.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const { width } = useWindowDimensions();
  const cardWidth = Math.max(260, Math.min(width - Spacing.lg * 2, MaxContentWidth - Spacing.lg * 2));
  const listRef = useRef<FlatList<HeroSlide> | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;

  const goTo = useCallback(
    (next: number) => {
      if (!count) return;
      const target = ((next % count) + count) % count;
      setIndex(target);
      listRef.current?.scrollToIndex({ index: target, animated: true });
    },
    [count],
  );

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => goTo(index + 1), AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [count, goTo, index, paused]);

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(cardWidth, 1));
    setIndex(Math.min(Math.max(next, 0), Math.max(count - 1, 0)));
  };

  const renderSlide = ({ item: slide, index: i }: { item: HeroSlide; index: number }) => {
    const imageUrl = resolveMediaUrl(slide.bg ?? slide.image ?? slide.imageUrl ?? slide.coverImage);
    const rawTitle = slideTitle(slide);
    const rawSub = slideSub(slide);
    const eyebrow = (slide.eyebrow ?? '').trim();
    const hasText = Boolean(rawTitle || rawSub || eyebrow);

    return (
      <View style={[styles.slide, { width: cardWidth }]}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
            cachePolicy="memory-disk"
          />
        ) : (
          <LinearGradient colors={[Colors.navySoft, Colors.navy]} style={StyleSheet.absoluteFill} />
        )}
        <LinearGradient
          colors={['rgba(11,27,43,0.02)', 'rgba(11,27,43,0.55)', 'rgba(23,19,15,0.82)']}
          locations={[0, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        {hasText ? (
          <View style={styles.slideBody}>
            {eyebrow ? (
              <AppText variant="label" color={Colors.gold}>
                {eyebrow}
              </AppText>
            ) : null}
            {rawTitle ? (
              <AppText variant="display" color={imageUrl ? Colors.paper : Colors.cream} numberOfLines={2}>
                {rawTitle}
              </AppText>
            ) : null}
            {rawSub ? (
              <AppText variant="small" color={imageUrl ? Colors.paperMuted : Colors.creamMuted} numberOfLines={2}>
                {rawSub}
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };

  if (!count) {
    return (
      <View style={[styles.fallback, { width: cardWidth }]}>
        <LinearGradient
          colors={[Colors.navySoft, Colors.navy]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.fallbackBorder} />
        <View style={styles.slideBody}>
          <AppText variant="label" color={Colors.gold}>
            HAMMERLINE
          </AppText>
          <AppText variant="display" color={Colors.cream}>
            Sanatın ve koleksiyonun buluştuğu yer
          </AppText>
          <AppText variant="small" color={Colors.creamMuted}>
            Canlı açık artırmalar, sunucu tarafında doğrulanan teklifler.
          </AppText>
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: cardWidth }}>
      <FlatList
        ref={listRef}
        data={slides}
        keyExtractor={(slide, i) => String(slide.id ?? `slide-${i}`)}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        getItemLayout={(_, i) => ({ length: cardWidth, offset: cardWidth * i, index: i })}
        onScrollBeginDrag={() => setPaused(true)}
        onScrollEndDrag={() => setPaused(false)}
        onMomentumScrollEnd={onMomentumEnd}
        scrollEnabled={count > 1}
        style={{ width: cardWidth }}
      />

      {count > 1 ? (
        <View style={styles.dots}>
          {slides.map((slide, i) => (
            <Pressable
              key={`dot-${slide.id ?? i}`}
              onPress={() => goTo(i)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`Slayt ${i + 1}`}>
              <View style={[styles.dot, i === index && styles.dotActive]} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slide: {
    height: 240,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: Colors.navySoft,
  },
  slideBody: {
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  fallback: {
    height: 220,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignSelf: 'center',
  },
  fallbackBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(201,162,39,0.28)',
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(23,19,15,0.28)',
  },
  dotActive: {
    backgroundColor: Colors.gold,
    width: 18,
  },
});
