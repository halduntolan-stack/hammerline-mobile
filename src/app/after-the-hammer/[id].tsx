import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { GlobalBrand } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { categoryName } from '@/lib/category';
import { fetchAfterHammerLot, submitAfterHammerOffer } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { resolveMediaUrl } from '@/lib/config';
import { formatLotMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';
import type { AfterHammerLot } from '@/lib/types';

function timeLeft(ms?: number, label = 'left') {
  if (!ms) return '';
  const diff = Math.max(0, Number(ms) - Date.now());
  if (diff <= 0) return 'Ended';
  return `${Math.floor(diff / 3600000)}h ${Math.floor((diff % 3600000) / 60000)}m ${label}`;
}

export default function AfterHammerDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const id = rawId || '';
  const { t, locale } = useI18n();
  const { isAuthenticated, user } = useAuth();
  const remote = useRemote<AfterHammerLot>((signal) => fetchAfterHammerLot(id, signal), [id]);
  const lot = remote.data;
  const img = resolveMediaUrl(lot?.image);
  const money = (v?: number) => formatLotMoney(Number(v || 0), locale, lot?.currency);
  const [amount, setAmount] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!lot) return;
    setAmount((prev) => prev || String(Math.round(Number(lot.askingPrice || 0))));
  }, [lot]);
  useEffect(() => {
    if (user) { setName((p) => p || user.name || ''); setEmail((p) => p || user.email || ''); setPhone((p) => p || String(user.phone || '').trim()); }
  }, [user]);

  if (remote.loading && !lot) return <ScrollScreen><LoadingState label={t('common.loading')} /></ScrollScreen>;
  if (remote.error && !lot) return <ScrollScreen><ErrorState title={t('common.error')} message={t('error.load')} onRetry={remote.reload} /></ScrollScreen>;
  if (!lot) return <ScrollScreen><EmptyState title={t('notfound.title')} message={t('notfound.text')} actionLabel={t('ath.back')} onAction={() => router.replace('/after-the-hammer' as never)} /></ScrollScreen>;

  const hammer = Number(lot.askingPrice || 0);
  const premium = hammer * (Number(lot.buyerPremiumPct || 0) / 100);
  const vat = (hammer + premium) * (Number(lot.vatPct || 0) / 100);
  const shipping = Number(lot.shippingEstimate || 0);
  const allIn = Number(lot.allInPrice || hammer + premium + vat + shipping);
  const submit = async () => {
    setError('');
    if (!isAuthenticated) { router.push('/login' as never); return; }
    if (!name.trim() || !email.trim() || !(Number(amount) > 0) || !consent) { setError(t('ath.required')); return; }
    setBusy(true);
    try {
      await submitAfterHammerOffer({ lotId: lot.id, amount: Number(amount), name: name.trim(), email: email.trim(), phone: phone.trim(), message: message.trim(), consent: true });
      setSent(true);
    } catch { setError(t('ath.failed')); }
    finally { setBusy(false); }
  };

  return (
    <ScrollScreen bottomPadding={110} refreshing={remote.refreshing} onRefresh={remote.refresh}>
      <View style={styles.topBar}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/after-the-hammer' as never))} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('common.back')}>
          <AppText variant="body" color={Colors.cream}>‹</AppText>
        </Pressable>
        <GlobalBrand compact />
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.imageWrap}>
        {img ? <Image source={{ uri: img }} style={styles.image} contentFit="contain" transition={220} /> : <View style={styles.imageFallback}><AppText variant="small" color={Colors.creamFaint}>{t('ath.noImage')}</AppText></View>}
      </View>
      <AppText variant="tiny" color={Colors.gold} style={styles.eyebrow}>
        {(categoryName(lot.category, t) || t('ath.art')).toUpperCase()} · {lot.houseLabel || t('ath.house')}
      </AppText>
      <AppText variant="display" color={Colors.cream} style={{ fontSize: 34, lineHeight: 38, marginTop: 6 }}>{lot.title || t('ath.untitled')}</AppText>
      <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 6 }}>
        {[lot.artist, lot.year, lot.technique, lot.dimensions].filter(Boolean).join(' · ')}
      </AppText>
      {lot.description ? <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.md, lineHeight: 21 }}>{lot.description}</AppText> : null}

      <View style={styles.pricePanel}>
        <AppText variant="tiny" color={Colors.paperMuted}>{t('ath.allIn')}</AppText>
        <AppText variant="display" color={Colors.gold} style={{ fontSize: 36, marginTop: 2 }}>{money(allIn)}</AppText>
        <AppText variant="tiny" color={Colors.paperMuted} style={{ marginTop: 4 }}>{timeLeft(lot.saleEndsAt, t('ath.hoursLeft'))}</AppText>
        <View style={styles.breakdown}>
          <AppText variant="tiny" color={Colors.paperMuted} style={{ marginBottom: 8 }}>{t('ath.priceBreakdown').toUpperCase()}</AppText>
          {[
            [t('ath.hammer'), money(hammer)],
            [t('ath.premium'), money(premium)],
            [t('ath.vat'), money(vat)],
            [t('ath.shipping'), money(shipping)],
          ].map(([label, value]) => (
            <View key={label} style={styles.breakRow}>
              <AppText variant="small" color={Colors.paperMuted}>{label}</AppText>
              <AppText variant="small" color={Colors.paper}>{value}</AppText>
            </View>
          ))}
          <View style={[styles.breakRow, { borderTopWidth: 1, borderTopColor: Colors.navyLine, marginTop: 8, paddingTop: 8 }]}>
            <AppText variant="small" weight="700" color={Colors.paper}>{t('ath.allIn')}</AppText>
            <AppText variant="small" weight="700" color={Colors.gold}>{money(allIn)}</AppText>
          </View>
        </View>
      </View>

      <View style={styles.note}>
        <AppText variant="tiny" color={Colors.creamMuted}>{t('ath.notAuction')}</AppText>
        <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: 4 }}>{t('ath.buyerFee')}</AppText>
      </View>

      <View style={styles.note}>
        <AppText variant="tiny" color={Colors.creamMuted}>{t('ath.notAuction')}</AppText>
        <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: 4 }}>{t('ath.buyerFee')}</AppText>
      </View>

      {sent ? (
        <View style={styles.success}>
          <AppText variant="title" color={Colors.cream}>{t('ath.sentTitle')}</AppText>
          <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, lineHeight: 21 }}>{t('ath.sentText')}</AppText>
          <Button label={t('ath.back')} variant="outline" onPress={() => router.replace('/after-the-hammer' as never)} style={{ marginTop: Spacing.lg }} />
        </View>
      ) : (
        <View style={styles.offerCard}>
          <AppText variant="subtitle" color={Colors.cream}>{t('ath.makeOffer')}</AppText>
          {!isAuthenticated ? (
            <>
              <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: Spacing.sm, lineHeight: 20 }}>{t('ath.notAuction')}</AppText>
              <Button label={t('ath.signIn')} onPress={() => router.push('/login' as never)} style={{ marginTop: Spacing.md }} />
            </>
          ) : (
            <>
              <AppText variant="small" color={Colors.creamMuted} style={{ marginTop: 4 }}>{t('ath.notAuction')}</AppText>
              <AppText variant="tiny" color={Colors.creamFaint} style={{ marginTop: Spacing.md, marginBottom: 4 }}>{t('ath.offerAmount')}</AppText>
              <TextInput value={amount} onChangeText={setAmount} keyboardType="number-pad" style={styles.input} />
              <TextInput value={name} onChangeText={setName} placeholder={t('ath.fullName')} placeholderTextColor={Colors.creamFaint} style={styles.input} />
              <TextInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder={t('ath.email')} placeholderTextColor={Colors.creamFaint} style={styles.input} />
              <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t('ath.phone')} placeholderTextColor={Colors.creamFaint} style={styles.input} />
              <TextInput value={message} onChangeText={setMessage} placeholder={t('ath.message')} placeholderTextColor={Colors.creamFaint} multiline style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]} />
              <Pressable onPress={() => setConsent((v) => !v)} style={styles.consent}>
                <View style={[styles.checkbox, consent && styles.checkboxOn]}>{consent ? <AppText variant="tiny" color={Colors.navyDeep} weight="700">✓</AppText> : null}</View>
                <AppText variant="tiny" color={Colors.creamMuted} style={{ flex: 1, lineHeight: 18 }}>{t('ath.consent')}</AppText>
              </Pressable>
              {error ? <AppText variant="small" color={Colors.danger} style={{ marginTop: Spacing.sm }}>{error}</AppText> : null}
              <Button label={busy ? t('ath.sending') : t('ath.send')} onPress={() => void submit()} loading={busy} fullWidth style={{ marginTop: Spacing.md }} />
            </>
          )}
        </View>
      )}
      <View style={{ height: Spacing.xxl }} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.pill },
  eyebrow: { letterSpacing: 1.2, marginTop: Spacing.md },
  imageWrap: { backgroundColor: Colors.navyDeep, borderRadius: Radius.lg, aspectRatio: 4 / 3, overflow: 'hidden', marginBottom: Spacing.md },
  image: { width: '100%', height: '100%' },
  imageFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pricePanel: { backgroundColor: Colors.navyDeep, borderRadius: Radius.lg, padding: Spacing.lg, marginTop: Spacing.lg },
  breakdown: { borderTopWidth: 1, borderTopColor: 'rgba(245,239,227,0.18)', marginTop: Spacing.md, paddingTop: Spacing.md },
  breakRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3, gap: Spacing.md },
  note: { backgroundColor: 'rgba(170,124,36,0.08)', borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.md },
  offerCard: { backgroundColor: Colors.navySoft, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg, marginTop: Spacing.lg },
  success: { backgroundColor: Colors.navySoft, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg, marginTop: Spacing.lg },
  input: { borderWidth: 1, borderColor: Colors.navyLine, borderRadius: Radius.md, paddingHorizontal: Spacing.md, height: 46, color: Colors.cream, backgroundColor: Colors.navy, fontSize: 15, marginTop: Spacing.sm },
  consent: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, marginTop: Spacing.md },
  checkbox: { width: 20, height: 20, borderRadius: 4, borderWidth: 1, borderColor: Colors.navyLine, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkboxOn: { backgroundColor: Colors.gold, borderColor: Colors.gold },
});
