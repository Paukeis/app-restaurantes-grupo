import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button, Card, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { signOut } from "@/src/features/auth/api";

export default function ProfileScreen() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    try {
      setError(null);
      await signOut();
      setMessage("Sesion cerrada.");
      router.replace("/(auth)/login");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible cerrar sesion");
    }
  }

  return (
    <Screen>
      <SectionTitle>Perfil</SectionTitle>
      <Card>
        <Text>Desde aqui puedes cerrar sesion. La edicion de perfil queda lista para una siguiente iteracion.</Text>
        {error ? <InlineMessage text={error} tone="error" /> : null}
        {message ? <InlineMessage text={message} tone="success" /> : null}
        <Button label="Cerrar sesion" onPress={handleSignOut} />
      </Card>
    </Screen>
  );
}
