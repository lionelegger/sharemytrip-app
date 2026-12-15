// Native: a localStorage backed by SQLite, as the Expo Supabase guide recommends.
import 'expo-sqlite/localStorage/install';

export const authStorage = globalThis.localStorage;
