/**
 * İlk açılışta bildirim izni için "ön izin" ekranı.
 *
 * Doğrudan sistem izni penceresi göstermek yerine önce nedenini anlatıyoruz;
 * kullanıcı "Bildirimleri Aç" derse sistem izni isteniyor, "Şimdi Değil" derse
 * bir daha (kullanıcı ayarlardan açmadıkça) sorulmuyor. Seçim AsyncStorage'da
 * tutulur; uygulama güncellemelerinde tekrar sorulmaz.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { requestNotificationPermission } from '@/lib/push';

const ASKED_KEY = 'notif_permission_asked_v1';

export function NotificationGate() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(ASKED_KEY)
      .then((v: string | null) => {
        if (!cancelled && !v) setVisible(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const answer = async (grant: boolean) => {
    setVisible(false);
    await AsyncStorage.setItem(ASKED_KEY, '1').catch(() => {});
    if (grant) await requestNotificationPermission();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void answer(false)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>Bildirimleri aç</Text>
          <Text style={styles.body}>
            Teklifiniz geçildiğinde, müzayedeniz başladığında ve kazandığınız lotlarda anında haber
            verelim. Bildirimleri dilediğiniz zaman telefon ayarlarınızdan kapatabilirsiniz.
          </Text>
          <Pressable style={[styles.btn, styles.primary]} onPress={() => void answer(true)}>
            <Text style={styles.primaryText}>Bildirimleri Aç</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={() => void answer(false)}>
            <Text style={styles.secondaryText}>Şimdi Değil</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.navy,
    borderRadius: 18,
    padding: 22,
    borderWidth: 1,
    borderColor: Colors.navyLine,
  },
  title: { color: Colors.cream, fontSize: 20, fontWeight: '700', marginBottom: 10 },
  body: { color: '#c9c2b4', fontSize: 14, lineHeight: 21, marginBottom: 18 },
  btn: { paddingVertical: 13, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  primary: { backgroundColor: Colors.gold },
  primaryText: { color: '#17130f', fontWeight: '700', fontSize: 15 },
  secondaryText: { color: '#c9c2b4', fontSize: 14 },
});
