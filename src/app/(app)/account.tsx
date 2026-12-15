import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/form';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

export default function AccountScreen() {
  const { t } = useTranslation();
  const { session } = useAuth();

  return (
    <Screen>
      <ThemedText type="subtitle">{t('account.title')}</ThemedText>
      <ThemedText themeColor="textSecondary">
        {t('account.signedInAs', { email: session?.user.email ?? '' })}
      </ThemedText>
      <Button title={t('account.signOut')} variant="secondary" onPress={() => supabase.auth.signOut()} />
    </Screen>
  );
}
