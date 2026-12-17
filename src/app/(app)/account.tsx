import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { cardStyles } from '@/components/budget-view';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { AVATAR_IDS } from '@/constants/avatars';
import { Palette, Spacing } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { getMyProfile, setMyAvatar, setMyFirstName, type Profile } from '@/lib/profile';
import { supabase } from '@/lib/supabase';

export default function AccountScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The name as typed; saved on its own a moment after the last keystroke.
  const [name, setName] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const savedName = useRef('');

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      getMyProfile(userId)
        .then((p) => {
          setProfile(p);
          savedName.current = p?.first_name ?? '';
          setName(savedName.current);
        })
        .catch((e: Error) => setError(e.message));
    }, [userId]),
  );

  const trimmed = name.trim();
  useEffect(() => {
    if (!userId || !trimmed || trimmed === savedName.current) return;
    const timer = setTimeout(() => {
      setSaveState('saving');
      setMyFirstName(userId, trimmed)
        .then(() => {
          savedName.current = trimmed;
          setProfile((p) => (p ? { ...p, first_name: trimmed } : p));
          setSaveState('saved');
        })
        .catch((e: Error) => {
          setError(e.message);
          setSaveState('failed');
        });
    }, 700);
    return () => clearTimeout(timer);
  }, [userId, trimmed]);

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
          <ThemedText type="subtitle">{profile.first_name}</ThemedText>
        </View>
      )}
      <ThemedText themeColor="textSecondary">
        {t('account.signedInAs', { email: session?.user.email ?? '' })}
      </ThemedText>

      {profile && (
        <TextField
          label={t('account.name')}
          labelExtra={
            saveState !== 'idle' ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t(`action.${saveState}`)}
              </ThemedText>
            ) : undefined
          }
          value={name}
          onChangeText={setName}
          autoComplete="name"
        />
      )}
      {profile && !trimmed ? <ErrorText message={t('account.nameRequired')} /> : null}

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

      <View style={styles.signOut}>
        <Button
          title={t('account.signOut')}
          variant="secondary"
          onPress={() => supabase.auth.signOut()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  signOut: { alignSelf: 'flex-start' },
  choice: { padding: Spacing.one, borderRadius: 12, borderWidth: 3, borderColor: 'transparent' },
  choiceOn: { borderColor: Palette.primary, backgroundColor: '#ffffff' },
});
