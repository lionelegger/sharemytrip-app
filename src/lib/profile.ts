import { useEffect, useState } from 'react';

import { useAuth } from './auth';
import { supabase } from './supabase';

export type Profile = {
  id: string;
  first_name: string;
  email: string | null;
  avatar: number | null;
};

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, first_name, email, avatar')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data as Profile | null;
}

// Screens showing the user's name hear about a new one at once.
const nameListeners = new Set<(userId: string, name: string) => void>();

export async function setMyFirstName(userId: string, firstName: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ first_name: firstName })
    .eq('id', userId);
  if (error) throw new Error(error.message);
  nameListeners.forEach((listener) => listener(userId, firstName));
}

export async function setMyAvatar(userId: string, avatar: number): Promise<void> {
  const { error } = await supabase.from('profiles').update({ avatar }).eq('id', userId);
  if (error) throw new Error(error.message);
}

/**
 * The signed-in user's first name, for the account tab: the one given at
 * sign-up straight away, then the profile's once it has loaded. Null until
 * either is known.
 */
export function useMyFirstName(): string | null {
  const { session } = useAuth();
  const userId = session?.user.id;
  const fromSignUp = (session?.user.user_metadata?.first_name as string | undefined) || null;
  const [loaded, setLoaded] = useState<{ userId: string; name: string } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    getMyProfile(userId)
      .then((p) => {
        if (live && p?.first_name) setLoaded({ userId, name: p.first_name });
      })
      .catch(() => {});
    const listener = (id: string, name: string) => setLoaded({ userId: id, name });
    nameListeners.add(listener);
    return () => {
      live = false;
      nameListeners.delete(listener);
    };
  }, [userId]);

  return (loaded?.userId === userId ? loaded?.name : null) ?? fromSignUp;
}
