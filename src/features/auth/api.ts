import { assertSupabaseConfigured, supabase } from "@/src/lib/supabase/client";

export async function signIn(email: string, password: string) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signUp(displayName: string, email: string, password: string) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: displayName,
      },
    },
  });
  if (error) throw error;
}

export async function signOut() {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
