import { DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GlobalFooter } from '@/components/global-footer';
import { UpdateGate } from '@/components/update-gate';

import { Colors } from '@/constants/theme';
import { AuthProvider } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import { LiveProvider } from '@/lib/live';
import { configureNotificationHandler, onNotificationResponse } from '@/lib/push';

SplashScreen.preventAutoHideAsync().catch(() => {
  /* zaten gizlenmiş olabilir */
});

const navigationTheme = {
  ...DefaultTheme, dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.gold,
    background: Colors.navy,
    card: Colors.navy,
    text: Colors.cream,
    border: Colors.navyLine,
    notification: Colors.gold,
  },
};

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    configureNotificationHandler();
    void SplashScreen.hideAsync().catch(() => {});
    return onNotificationResponse((data) => {
      if (data.type === 'outbid' && data.lotId) router.push(`/lot/${data.lotId}` as never);
      else if (data.type === 'won' && data.lotId) router.push(`/lot/${data.lotId}` as never);
      else router.push('/notifications' as never);
    });
  }, [router]);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme}>
        <I18nProvider>
          <AuthProvider>
            <LiveProvider>
              <UpdateGate />
              <StatusBar style="dark" />
            <View style={{ flex: 1 }}>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: styles.content,
                animation: 'slide_from_right',
              }}>
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="lot/[id]" />
              <Stack.Screen name="after-the-hammer/index" />
              <Stack.Screen name="after-the-hammer/[id]" />
              <Stack.Screen name="auction/[id]" />
              <Stack.Screen name="select/[id]" />
              <Stack.Screen name="select/artist/[slug]" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="login" options={{ animation: 'slide_from_bottom', presentation: 'modal' }} />
              <Stack.Screen name="register" options={{ animation: 'slide_from_bottom', presentation: 'modal' }} />
              <Stack.Screen name="forgot-password" options={{ animation: 'slide_from_bottom', presentation: 'modal' }} />
              <Stack.Screen name="about" />
              </Stack>
              <GlobalFooter />
            </View>
            </LiveProvider>
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  content: { backgroundColor: Colors.navy },
});
