import { Platform } from 'react-native';

/**
 * Oturum token'ı depolama katmanı.
 *
 * - iOS/Android: expo-secure-store (Keychain / Keystore, şifreli)
 * - Web: SecureStore desteklenmediği için localStorage (yalnızca geliştirme/web
 *   önizlemesi içindir; üretimde mobil uygulama hedeflenir).
 */
const TOKEN_KEY = 'muzayede.session.token';

function isWeb(): boolean {
  return Platform.OS === 'web';
}

async function getSecureStore() {
  // Dinamik import: web paketinde native modülün yüklenmesini engeller.
  return import('expo-secure-store');
}

export async function getStoredToken(): Promise<string | null> {
  try {
    if (isWeb()) {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(TOKEN_KEY);
    }
    const SecureStore = await getSecureStore();
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (error) {
    console.warn('[auth] Token okunamadı', error);
    return null;
  }
}

export async function saveToken(token: string): Promise<void> {
  try {
    if (isWeb()) {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(TOKEN_KEY, token);
      return;
    }
    const SecureStore = await getSecureStore();
    await SecureStore.setItemAsync(TOKEN_KEY, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch (error) {
    console.warn('[auth] Token kaydedilemedi', error);
  }
}

export async function clearStoredToken(): Promise<void> {
  try {
    if (isWeb()) {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(TOKEN_KEY);
      return;
    }
    const SecureStore = await getSecureStore();
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (error) {
    console.warn('[auth] Token silinemedi', error);
  }
}

/** The member's own maximum bid on a lot, kept on this phone only (the server does not send it back). */
const maximumKey = (userId: string | number, lotId: string | number) => `hammerline.maximum.${userId}.${lotId}`.replace(/[^\w.-]/g, '_');

export async function getSavedMaximum(userId: string | number, lotId: string | number): Promise<{ max: number; bidCount: number } | null> {
  try {
    const raw = isWeb() ? localStorage.getItem(maximumKey(userId, lotId)) : await (await getSecureStore()).getItemAsync(maximumKey(userId, lotId));
    const value = JSON.parse(raw || 'null');
    return value && Number(value.max) > 0 ? { max: Number(value.max), bidCount: Number(value.bidCount) || 0 } : null;
  } catch {
    return null;
  }
}

export async function saveMaximum(userId: string | number, lotId: string | number, value: { max: number; bidCount: number }): Promise<void> {
  try {
    const raw = JSON.stringify(value);
    if (isWeb()) localStorage.setItem(maximumKey(userId, lotId), raw);
    else await (await getSecureStore()).setItemAsync(maximumKey(userId, lotId), raw);
  } catch { /* the bid itself is safe on the server */ }
}
