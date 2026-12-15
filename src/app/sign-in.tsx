import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet } from 'react-native';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Brand, Button, ErrorText, TextField } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import i18n from '@/i18n';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setInfo(null);
    if (!email || !password || (mode === 'signUp' && !firstName)) {
      setError(t('auth.missingFields'));
      return;
    }
    setBusy(true);
    if (mode === 'signIn') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { first_name: firstName.trim(), locale: i18n.language } },
      });
      if (error) setError(error.message);
      // No session means Supabase sent a confirmation email first.
      else if (!data.session) setInfo(t('auth.checkEmail'));
    }
    setBusy(false);
  }

  return (
    <Screen inTabs={false}>
      <ThemedText type="subtitle" style={styles.title}>
        {t('app.name')}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.tagline}>
        {t('app.tagline')}
      </ThemedText>

      {mode === 'signUp' && (
        <TextField label={t('auth.firstName')} value={firstName} onChangeText={setFirstName} autoComplete="given-name" />
      )}
      <TextField
        label={t('auth.email')}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <TextField
        label={t('auth.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
        onSubmitEditing={submit}
      />

      <ErrorText message={error} />
      {info && <ThemedText>{info}</ThemedText>}

      <Button title={t(mode === 'signIn' ? 'auth.signIn' : 'auth.signUp')} onPress={submit} busy={busy} />
      <Pressable onPress={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')} style={styles.switch}>
        <ThemedText type="small" style={{ color: Brand }}>
          {t(mode === 'signIn' ? 'auth.switchToSignUp' : 'auth.switchToSignIn')}
        </ThemedText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: Spacing.six },
  tagline: { marginBottom: Spacing.three },
  switch: { alignItems: 'center', paddingVertical: Spacing.two },
});
