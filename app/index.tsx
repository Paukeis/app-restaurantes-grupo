import { Redirect } from "expo-router";
import { Text } from "react-native";

import { useAuth } from "@/src/features/auth/auth-context";
import { Card, InlineMessage, LoadingBlock, Screen, SectionTitle } from "@/src/components/ui";
import { getSupabaseConfigurationError } from "@/src/lib/supabase/client";

export default function IndexScreen() {
  const { session, isLoading } = useAuth();
  const configurationError = getSupabaseConfigurationError();

  if (configurationError) {
    return (
      <Screen>
        <SectionTitle>Falta configurar Supabase</SectionTitle>
        <Card>
          <Text>La app no puede autenticarse hasta que apuntes a tu proyecto real de Supabase.</Text>
          <InlineMessage text={configurationError} tone="error" />
        </Card>
      </Screen>
    );
  }

  if (isLoading) return <LoadingBlock />;

  return <Redirect href={session ? "/(tabs)/groups" : "/(auth)/login"} />;
}
