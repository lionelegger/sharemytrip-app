import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

import { authStorage } from './storage';
import { supabase } from './supabase';

export type InviteInfo = {
  trip_id: string;
  trip_name: string;
  invited_by: string;
  already_member: boolean;
};

/** Creates a 30-day invite link for the trip (owner only) and returns its token. */
export async function createInvite(tripId: string, userId: string): Promise<string> {
  const { data, error } = await supabase
    .from('trip_invites')
    .insert({ trip_id: tripId, created_by: userId })
    .select('token')
    .single();
  if (error) throw new Error(error.message);
  return (data as { token: string }).token;
}

/**
 * The link to share. On the web it is this site's address; in the app it opens
 * the app (in Expo Go, the development server's address).
 */
export function inviteUrl(token: string): string {
  return Linking.createURL(`/invite/${token}`);
}

/** Opens the share sheet, or copies the link on a browser without one. Returns 'copied' or 'shared'. */
export async function shareInvite(url: string, message: string): Promise<'copied' | 'shared'> {
  if (Platform.OS === 'web') {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text: message, url });
        return 'shared';
      } catch {
        // Cancelled or refused: fall back to copying.
      }
    }
    await navigator.clipboard.writeText(url);
    return 'copied';
  }
  await Share.share(Platform.OS === 'ios' ? { message, url } : { message: `${message}\n${url}` });
  return 'shared';
}

/** What a link invites to, or null when it is unknown or expired. */
export async function getInvite(token: string): Promise<InviteInfo | null> {
  const { data, error } = await supabase.rpc('get_trip_invite', { p_token: token });
  if (error) throw new Error(error.message);
  return ((data as InviteInfo[] | null) ?? [])[0] ?? null;
}

/** Joins the invite's trip; returns its id, or null when the link is no longer valid. */
export async function acceptInvite(token: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('accept_trip_invite', { p_token: token });
  if (error) throw new Error(error.message);
  return data as string | null;
}

/** Removes a traveller with no part in the accounts; returns 'removed' or 'in_use'. */
export async function removeMember(tripId: string, userId: string): Promise<'removed' | 'in_use'> {
  const { data, error } = await supabase.rpc('remove_trip_member', {
    p_trip_id: tripId,
    p_user_id: userId,
  });
  if (error) throw new Error(error.message);
  return data as 'removed' | 'in_use';
}

// An invite opened while signed out is kept until sign-in finishes.
const PENDING_KEY = 'sharemytrip.pendingInvite';

export function rememberInvite(token: string) {
  authStorage?.setItem(PENDING_KEY, token);
}

export function pendingInvite(): string | null {
  return authStorage?.getItem(PENDING_KEY) ?? null;
}

export function forgetPendingInvite() {
  authStorage?.removeItem(PENDING_KEY);
}
