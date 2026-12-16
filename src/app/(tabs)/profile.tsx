import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { GlobalBrand, HeaderActions, LanguagePicker } from '@/components/global-ui';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/feedback';
import { ScrollScreen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useRemote } from '@/hooks/use-remote';
import { fetchMyProfile, requestAccountDeletion } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatDate, formatLotMoney, formatMoney } from '@/lib/format';
import { useI18n } from '@/lib/i18n';

export default function ProfileScreen() {
  const router = useRouter();
  const { t, locale } = useI18n();
  const { user, isAuthenticated, logout, bootstrapping } = useAuth();
  const [langOpen, setLangOpen] = useState(false);
  const remote = useRemote((signal) => fetchMyProfile(signal), [isAuthenticated], { auto: isAuthenticated });

  if (bootstrapping) return <LoadingState label={t('common.loading')} />;
  const profileUser = remote.data?.user ?? user;

  return (
    <ScrollScreen bottomPadding={110}>
      <View style={styles.header}>
        <GlobalBrand />
        <HeaderActions onLanguage={() => setLangOpen(true)} onAccount={() => {}} />
      </View>

      {!isAuthenticated || !user ? (
        <View style={styles.guest}>
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 36 }}>
            {t('profile.guestTitle')}
          </AppText>
          <AppText variant="body" color={Colors.creamMuted} style={{ marginTop: Spacing.sm }}>
            {t('profile.guestText')}
          </AppText>
          <View style={{ gap: Spacing.sm, marginTop: Spacing.lg }}>
            <Button label={t('common.signIn')} onPress={() => router.push('/login')} fullWidth />
            <Button label={t('common.register')} variant="outline" onPress={() => router.push('/register')} fullWidth />
            <Button label={t('apply.cta')} variant="outline" onPress={() => router.push('/apply' as never)} fullWidth />
          </View>
        </View>
      ) : (
        <>
          <AppText variant="display" color={Colors.cream} style={{ fontSize: 38, marginTop: Spacing.md }}>
            {user.name}
          </AppText>
          <AppText variant="small" color={Colors.creamMuted} style={{ marginBottom: Spacing.lg }}>
            {user.email}
          </AppText>

          <View style={styles.card}>
            {[
              [t('profile.paddle'), String(profileUser?.paddleNo || '—')],
              [t('profile.kyc'), profileUser?.kycApproved ? t('profile.verified') : t('profile.pending')],
              [t('profile.limit'), profileUser?.biddingLimit ? formatMoney(Number(profileUser?.biddingLimit), locale) : '—'],
              [t('profile.member'), profileUser?.createdAt ? formatDate(Number(profileUser?.createdAt), false, locale) : '—'],
            ].map(([label, value]) => (
              <View key={label} style={styles.row}>
                <AppText variant="tiny" color={Colors.creamFaint}>
                  {label}
                </AppText>
                <AppText variant="small" weight="700" color={Colors.cream}>
                  {value}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <AppText variant="subtitle" color={Colors.cream} style={{ marginBottom: Spacing.sm }}>
              {t('profile.myBids')}
            </AppText>
            {remote.data?.bids?.length ? (
              remote.data.bids.slice(0, 6).map((bid) => (
                <Pressable key={`${bid.lotId}-${bid.at}`} onPress={() => router.push(`/lot/${bid.lotId}` as never)} style={styles.bidRow}>
                  <View style={{ flex: 1 }}>
                    <AppText variant="small" color={Colors.cream} numberOfLines={1}>
                      {bid.lotTitle || `Lot ${bid.lotId}`}
                    </AppText>
                    <AppText variant="tiny" color={Colors.creamFaint}>
                      {bid.auction || ''}
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="small" weight="700" color={Colors.gold}>
                      {formatLotMoney(bid.amount, locale, bid.currency)}
                    </AppText>
                    <AppText variant="tiny" color={bid.isWinning ? Colors.tealSoft : Colors.creamFaint}>
                      {bid.isWinning ? t('common.youAreWinning') : t('common.bids')}
                    </AppText>
                  </View>
                </Pressable>
              ))
            ) : (
              <AppText variant="small" color={Colors.creamFaint}>
                {t('profile.noBids')}
              </AppText>
            )}
          </View>

          <View style={styles.card}>
            <AppText variant="subtitle" color={Colors.cream} style={{ marginBottom: Spacing.sm }}>
              {t('profile.language')}
            </AppText>
            <Pressable onPress={() => setLangOpen(true)} style={styles.row}>
              <AppText variant="small" color={Colors.creamMuted}>
                {t('common.language')}
              </AppText>
              <AppText variant="small" weight="700" color={Colors.gold}>
                {locale.toUpperCase()}
              </AppText>
            </Pressable>
          </View>

          <View style={styles.card}>
            <Pressable onPress={() => router.push('/apply' as never)} style={styles.row}>
              <AppText variant="small" color={Colors.creamMuted}>{t('apply.cta')}</AppText>
              <AppText variant="small" color={Colors.gold}>›</AppText>
            </Pressable>
          </View>

          <View style={styles.card}>
            <AppText variant="subtitle" color={Colors.cream} style={{ marginBottom: Spacing.sm }}>{t('profile.legal')}</AppText>
            <Pressable onPress={() => Linking.openURL(`https://hammerline.bid/${locale}/legal/privacy`)} style={styles.row}>
              <AppText variant="small" color={Colors.creamMuted}>{t('legal.privacy')}</AppText><AppText variant="small" color={Colors.gold}>↗</AppText>
            </Pressable>
            <Pressable onPress={() => Linking.openURL(`https://hammerline.bid/${locale}/legal/terms`)} style={styles.row}>
              <AppText variant="small" color={Colors.creamMuted}>{t('legal.terms')}</AppText><AppText variant="small" color={Colors.gold}>↗</AppText>
            </Pressable>
            <Pressable onPress={() => Alert.alert(t('profile.deleteTitle'), t('profile.deleteText'), [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('profile.deleteConfirm'), style: 'destructive', onPress: async () => {
                try { await requestAccountDeletion(); Alert.alert(t('profile.deleteDoneTitle'), t('profile.deleteDoneText')); }
                catch { Alert.alert(t('common.error'), t('profile.deleteError')); }
              } },
            ])} style={styles.row}>
              <AppText variant="small" color={Colors.danger}>{t('profile.deleteAccount')}</AppText>
            </Pressable>
          </View>

          <Button label={t('profile.logout')} variant="outline" onPress={() => void logout()} style={{ marginTop: Spacing.md }} fullWidth />
        </>
      )}
      <View style={{ height: Spacing.xxl }} />
      <LanguagePicker visible={langOpen} onClose={() => setLangOpen(false)} />
    </ScrollScreen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Spacing.sm, paddingBottom: Spacing.md, gap: Spacing.md },
  guest: { marginTop: Spacing.xxl, padding: Spacing.lg, borderRadius: Radius.lg, backgroundColor: Colors.navySoft, borderWidth: 1, borderColor: Colors.navyLine },
  card: { backgroundColor: Colors.navySoft, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.navyLine, padding: Spacing.lg, marginBottom: Spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
  bidRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(23,19,15,0.08)' },
});
