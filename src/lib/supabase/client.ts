import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const isPlaceholderUrl = supabaseUrl === "https://your-project.supabase.co";
const isPlaceholderKey = supabaseAnonKey === "your-anon-key";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !isPlaceholderUrl &&
    !isPlaceholderKey,
);

export function getSupabaseConfigurationError() {
  if (!supabaseUrl || !supabaseAnonKey || isPlaceholderUrl || isPlaceholderKey) {
    return "Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env y reinicia Expo.";
  }

  return null;
}

export function assertSupabaseConfigured() {
  const error = getSupabaseConfigurationError();

  if (error) {
    throw new Error(error);
  }
}

if (!isSupabaseConfigured) {
  console.warn(getSupabaseConfigurationError());
}

export const supabase = createClient(
  supabaseUrl ?? "https://invalid.supabase.local",
  supabaseAnonKey ?? "invalid-anon-key",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);
