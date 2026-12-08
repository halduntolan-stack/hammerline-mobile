/**
 * Push bildirimleri (Expo Notifications).
 *
 * Sunucu, teklifi geçilen kullanıcıya /api/push/register ile kaydedilen Expo
 * push token'ına bildirim yollar. Bu dosya:
 *  1) İzin isteyip Expo push token'ı alır,
 *  2) token'ı sunucuya (Bearer oturum) kaydeder,
 *  3) ön planda bildirimin gösterilmesi için handler kurar.
 *
 * Not: `expo-notifications` paketi kurulu değilse (veya Expo Go kısıtı varsa)
 * tüm adımlar sessizce atlanır; uygulamanın geri kalanı etkilenmez.
 * Kurulum: `npx expo install expo-notifications`
 */
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { API_URL } from './config';

// Dinamik yükleme: paket yoksa derleme/çalışma kırılmasın.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let Notifications: any = null;
let registeredToken: string | undefined;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

export function configureNotificationHandler(): void {
  if (!Notifications?.setNotificationHandler) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    /* yoksay */
  }
}

export async function registerForPushNotifications(authToken: string | null): Promise<void> {
  if (!Notifications || !authToken) return;
  try {
    const existing = await Notifications.getPermissionsAsync();
    let status: string = existing?.status ?? 'undetermined';
    if (status !== 'granted') {
      const asked = await Notifications.requestPermissionsAsync();
      status = asked?.status ?? 'undetermined';
    }
    if (status !== 'granted') return;

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId ??
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

    // iOS: native APNs device token. The API signs directly with the APNs .p8,
    // so push does not depend on an Expo push credential.
    // Android continues to use the Expo push service until FCM is configured.
    let pushToken: string | undefined;
    if (Platform.OS === 'ios') {
      const device = await Notifications.getDevicePushTokenAsync?.();
      pushToken = typeof device?.data === 'string' ? device.data : undefined;
    } else {
      const result = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
      pushToken = result?.data;
    }
    if (!pushToken) return;
    registeredToken = pushToken;

    await fetch(`${API_URL}/api/push/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ token: pushToken, platform: Platform.OS }),
    });

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notifications',
        importance: Notifications.AndroidImportance?.HIGH ?? 4,
      });
    }
  } catch {
    // Sessiz: bildirim izni/token alınamazsa uygulama çalışmaya devam eder.
  }
}

/** Remove this device token on sign-out so the next user never receives the previous user's alerts. */
export async function unregisterForPushNotifications(): Promise<void> {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = undefined;
  try {
    await fetch(`${API_URL}/api/push/register`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  } catch {
    /* ignore */
  }
}

/** Uygulama açılışında (onboarding) bildirim izni istemek için. */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!Notifications) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current?.status === 'granted') return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked?.status === 'granted';
  } catch {
    return false;
  }
}


/** Deep-link a push tap to the relevant lot or notification centre. */
export function onNotificationResponse(handler: (data: Record<string, unknown>) => void): () => void {
  if (!Notifications?.addNotificationResponseReceivedListener) return () => {};
  try {
    const sub = Notifications.addNotificationResponseReceivedListener((response: any) => {
      const data = response?.notification?.request?.content?.data;
      if (data && typeof data === 'object') handler(data as Record<string, unknown>);
    });
    return () => { try { sub?.remove?.(); } catch { /* ignore */ } };
  } catch { return () => {}; }
}
