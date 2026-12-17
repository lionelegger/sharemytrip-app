import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';

import { useMyFirstName } from '@/lib/profile';
import { FontFamily, Palette } from '@/constants/theme';

export default function AppTabs() {
  const { t } = useTranslation();
  const firstName = useMyFirstName();

  return (
    <NativeTabs
      tintColor={Palette.primary}
      backgroundColor="#ffffff"
      labelStyle={{ fontFamily: FontFamily.bold }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t('tabs.trips')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="globe" md="public" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="account">
        <NativeTabs.Trigger.Label>{firstName ?? t('tabs.account')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.fill" md="person" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
