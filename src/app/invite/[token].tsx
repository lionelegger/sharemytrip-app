import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText } from '@/components/ui/form';
import { FontFamily, Palette, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import {
  acceptInvite,
  forgetPendingInvite,
  getInvite,
  rememberInvite,
  type InviteInfo,
} from '@/lib/invites';

/**
 * Where an invite link lands. Signed out: keep the invite and go sign in or
 * sign up; the trip list brings you back here afterwards. Signed in: join.
 */
export default function InviteScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { t } = useTranslation();
  const { session } = useAuth();
  const signedIn = session !== null;
  const [invite, setInvite] = useState<InviteInfo | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    forgetPendingInvite();
    getInvite(token)
      .then(setInvite)
      .catch((e: Error) => setError(e.message));
  }, [token, signedIn]);

  function signIn() {
    rememberInvite(token);
    router.replace('/sign-in');
  }

  async function join() {
    setBusy(true);
    setError(null);
    try {
      const tripId = await acceptInvite(token);
      if (tripId) router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
      else setInvite(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  function openTrip(tripId: string) {
    router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
  }

  return (
    <Screen inTabs={false}>
      <Stack.Screen options={{ title: t('invite.title') }} />
      <View style={styles.box}>
        <ThemedText style={styles.brand}>{t('app.name')}</ThemedText>

        {!signedIn ? (
          <>
            <ThemedText style={styles.center}>{t('invite.signInFirst')}</ThemedText>
            <Button title={t('invite.signIn')} onPress={signIn} />
          </>
        ) : invite === undefined && !error ? (
          <ActivityIndicator />
        ) : invite === null ? (
          <ThemedText style={styles.center}>{t('invite.invalid')}</ThemedText>
        ) : invite ? (
          <>
            <ThemedText style={styles.center}>
              {t('invite.invitedBy', { name: invite.invited_by })}
            </ThemedText>
            <ThemedText style={styles.trip}>{invite.trip_name}</ThemedText>
            {invite.already_member ? (
              <Button title={t('invite.open')} onPress={() => openTrip(invite.trip_id)} />
            ) : (
              <Button title={t('invite.join')} onPress={join} busy={busy} />
            )}
          </>
        ) : null}
        <ErrorText message={error} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { gap: Spacing.three, paddingVertical: Spacing.five },
  brand: {
    fontFamily: FontFamily.bold,
    fontSize: 22,
    color: Palette.darkgrey,
    textAlign: 'center',
  },
  center: { textAlign: 'center' },
  trip: {
    fontFamily: FontFamily.bold,
    fontSize: 40,
    lineHeight: 46,
    color: Palette.primary,
    textAlign: 'center',
  },
});
