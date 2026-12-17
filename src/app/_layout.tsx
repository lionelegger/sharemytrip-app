import {
  OpenSansCondensed_300Light,
  OpenSansCondensed_300Light_Italic,
  OpenSansCondensed_700Bold,
  useFonts,
} from '@expo-google-fonts/open-sans-condensed';
import { DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import '@/i18n';
import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { HeaderBack } from '@/components/header-back';
import { FontFamily, NavbarHeight, Palette } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();

/** Light grey pages and a black navbar, as in the original app. */
const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Palette.primary,
    background: '#eeeeee',
    card: Palette.navbar,
    text: '#ffffff',
    border: '#080808',
  },
};

/** Page headers: the original black navbar with white condensed titles. */
const headerOptions = {
  headerShown: true,
  title: '',
  // The web header takes a height; on phones the system sets it.
  headerStyle: (Platform.OS === 'web'
    ? { backgroundColor: Palette.navbar, height: NavbarHeight }
    : { backgroundColor: Palette.navbar }) as { backgroundColor: string },
  headerTintColor: '#ffffff',
  headerTitleStyle: { fontFamily: FontFamily.bold, fontSize: 20 },
  headerBackButtonDisplayMode: 'minimal',
  statusBarStyle: 'light',
} as const;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    OpenSansCondensed_300Light,
    OpenSansCondensed_300Light_Italic,
    OpenSansCondensed_700Bold,
    'map-icons': require('@/assets/fonts/map-icons.ttf'),
  });
  if (!fontsLoaded && !fontError) return null;

  return (
    <AuthProvider>
      <ThemeProvider value={navigationTheme}>
        <AnimatedSplashOverlay />
        <RootNavigator />
      </ThemeProvider>
    </AuthProvider>
  );
}

function RootNavigator() {
  const { session, loading } = useAuth();
  const { t } = useTranslation();
  if (loading) return null;
  const signedIn = session !== null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
        {['trip/[id]', 'trip-map/[id]', 'trip-budget/[id]', 'trip-settings/[id]'].map((name) => (
          <Stack.Screen
            key={name}
            name={name}
            options={({ navigation }) => ({
              ...headerOptions,
              headerLeft: navigation.canGoBack()
                ? undefined
                : () => <HeaderBack href="/" label={t('tabs.trips')} />,
            })}
          />
        ))}
        <Stack.Screen name="action/[id]" options={headerOptions} />
      </Stack.Protected>
      <Stack.Screen name="invite/[token]" options={headerOptions} />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
