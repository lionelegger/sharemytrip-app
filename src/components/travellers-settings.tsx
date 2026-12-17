import { SymbolView } from 'expo-symbols';
import lightSymbol from 'expo-symbols/androidWeights/light';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { cardStyles } from '@/components/budget-view';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, TextField } from '@/components/ui/form';
import { Palette, Spacing } from '@/constants/theme';
import { confirm } from '@/lib/confirm';
import { createInvite, inviteUrl, removeMember, shareInvite } from '@/lib/invites';
import { addMemberByEmail, listMembers, type Member, type Trip } from '@/lib/trips';

/** The owner's view of who travels: invite by link, and remove a traveller. */
export function TravellersSettings({ trip, me }: { trip: Trip; me: string }) {
  const { t } = useTranslation();
  const [members, setMembers] = useState<Member[]>([]);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    listMembers(trip.id)
      .then(setMembers)
      .catch((e: Error) => setError(e.message));
  }, [trip.id]);
  useEffect(load, [load]);

  async function invite() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const url = inviteUrl(await createInvite(trip.id, me));
      const how = await shareInvite(url, t('invite.shareMessage', { trip: trip.name }));
      if (how === 'copied') setInfo(t('invite.copied'));
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  async function addByEmail() {
    if (!email.trim()) return;
    setError(null);
    setInfo(null);
    try {
      if (await addMemberByEmail(trip.id, email)) {
        setEmail('');
        load();
      } else setError(t('trips.memberNotFound'));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(member: Member) {
    const name = member.first_name || member.email || '?';
    const ok = await confirm(
      t('invite.removeTitle', { name }),
      t('invite.removeMessage', { trip: trip.name }),
      t('action.remove'),
      t('action.cancel'),
    );
    if (!ok) return;
    setError(null);
    setInfo(null);
    try {
      const result = await removeMember(trip.id, member.user_id);
      if (result === 'in_use') setError(t('invite.inUse', { name }));
      else load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <ThemedText type="smallBold" style={cardStyles.section}>
        {t('trips.members')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={cardStyles.card}>
        {members.map((m) => (
          <View key={m.user_id} style={[cardStyles.row, styles.member]}>
            <Avatar avatar={m.avatar} name={m.first_name || m.email || '?'} size={40} />
            <ThemedText style={styles.grow}>{m.first_name || m.email}</ThemedText>
            {m.user_id === trip.owner_id ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('trips.owner')}
              </ThemedText>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('action.remove')} ${m.first_name || m.email || ''}`}
                onPress={() => remove(m)}
                style={({ pressed }) => [styles.remove, pressed && styles.pressed]}>
                <SymbolView
                  name={{ ios: 'trash', android: 'delete', web: 'delete' }}
                  weight={{ ios: 'light', android: lightSymbol }}
                  size={16}
                  tintColor={Palette.primary}
                />
                <ThemedText type="small" style={styles.removeText}>
                  {t('action.remove')}
                </ThemedText>
              </Pressable>
            )}
          </View>
        ))}
      </ThemedView>

      <ThemedText type="small" themeColor="textSecondary">
        {t('invite.explain')}
      </ThemedText>
      <Button title={t('invite.create')} onPress={invite} busy={busy} />
      {info ? <ThemedText type="small">{info}</ThemedText> : null}
      {/* The email and its Add button on one line. */}
      <View style={styles.addRow}>
        <View style={styles.grow}>
          <TextField
            label={t('trips.addMember')}
            placeholder="friend@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            onSubmitEditing={addByEmail}
          />
        </View>
        <Button title={t('trips.add')} onPress={addByEmail} variant="secondary" />
      </View>
      <ErrorText message={error} />
    </>
  );
}

const styles = StyleSheet.create({
  member: { alignItems: 'center', gap: Spacing.three },
  grow: { flex: 1 },
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  remove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#cccccc',
    backgroundColor: '#ffffff',
  },
  removeText: { color: Palette.primary },
  pressed: { opacity: 0.6 },
});
