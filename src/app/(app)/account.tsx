import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText } from '@/components/ui/form';
import { AVATAR_IDS } from '@/constants/avatars';
import { Palette, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { getMyProfile, setMyAvatar, type Profile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';

export default function AccountScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      getMyProfile(userId)
        .then(setProfile)
        .catch((e: Error) => setError(e.message));
    }, [userId]),
  );

  async function pick(avatar: number) {
    if (!userId || !profile) return;
    const before = profile.avatar;
    setProfile({ ...profile, avatar });
    setError(null);
    try {
      await setMyAvatar(userId, avatar);
    } catch (e) {
      setProfile({ ...profile, avatar: before });
      setError((e as Error).message);
    }
  }

  return (
    <Screen>
      <ThemedText type="subtitle">{t('account.title')}</ThemedText>

      {profile && (
        <View style={styles.me}>
          <Avatar avatar={profile.avatar} name={profile.first_name} size={96} />
          <ThemedText type="smallBold">{profile.first_name}</ThemedText>
        </View>
      )}
      <ThemedText themeColor="textSecondary" style={styles.center}>
        {t('account.signedInAs', { email: session?.user.email ?? '' })}
      </ThemedText>

      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('account.chooseAvatar')}
      </ThemedText>
      <View style={styles.grid}>
        {AVATAR_IDS.map((id) => {
          const on = profile?.avatar === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t('account.avatarNumber', { number: id })}
              onPress={() => pick(id)}
              style={[styles.choice, on && styles.choiceOn]}>
              <Avatar avatar={id} name="" size={56} />
            </Pressable>
          );
        })}
      </View>
      <ErrorText message={error} />

      <Button
        title={t('account.signOut')}
        variant="secondary"
        onPress={() => supabase.auth.signOut()}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  me: { alignItems: 'center', gap: Spacing.one },
  center: { textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: Spacing.two },
  choice: { padding: Spacing.one, borderRadius: 12, borderWidth: 3, borderColor: 'transparent' },
  choiceOn: { borderColor: Palette.primary, backgroundColor: '#ffffff' },
});
