import Constants from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { API_URL } from '@/lib/config';
import { useI18n } from '@/lib/i18n';

type VersionInfo = {
  latestVersion?: string;
  url?: string;
  notes?: string;
};

type VersionPayload = {
  ios?: VersionInfo;
  android?: VersionInfo;
};

const VERSION_RE = /^\d+(?:\.\d+)*$/;

/** "1.0.10" > "1.0.9" karşılaştırması; eksik parçalar 0 kabul edilir. */
function isNewerVersion(latest: string, current: string): boolean {
  if (!VERSION_RE.test(latest) || !VERSION_RE.test(current)) return false;
  const a = latest.split('.').map(Number);
  const b = current.split('.').map(Number);
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left > right) return true;
    if (left < right) return false;
  }
  return false;
}

/**
 * Açılışta sunucudaki en son sürümü kontrol eder; daha yeni bir sürüm varsa
 * kullanıcıya mağaza bağlantısını gösterir. Güncelleme uygulama içinden
 * kurulamaz (OTA yok); mağaza/APK indirme sayfası açılır.
 */
export function UpdateGate() {
  const { t } = useI18n();
  const say = useRef(t);
  say.current = t;
  const currentVersion = Constants.expoConfig?.version ?? '';

  useEffect(() => {
    if (!currentVersion) return;
    let cancelled = false;

    async function check() {
      try {
        const response = await fetch(`${API_URL}/api/app-version`, {
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) return;
        const payload = (await response.json()) as VersionPayload;
        if (cancelled) return;

        const info = Platform.OS === 'ios' ? payload.ios : payload.android;
        if (!info?.latestVersion || !info.url) return;
        if (!isNewerVersion(info.latestVersion, currentVersion)) return;

        Alert.alert(
          say.current('update.title'),
          say.current('update.text', { version: info.latestVersion }),
          [
            { text: say.current('update.later'), style: 'cancel' },
            { text: say.current('update.now'), onPress: () => void Linking.openURL(info.url as string) },
          ],
        );
      } catch {
        // Ağ yoksa veya uç nokta geçici olarak erişilemezse sessizce geç.
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [currentVersion]);

  return null;
}
