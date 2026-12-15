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

export async function setMyAvatar(userId: string, avatar: number): Promise<void> {
  const { error } = await supabase.from('profiles').update({ avatar }).eq('id', userId);
  if (error) throw new Error(error.message);
}
