import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button, Card, Field, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { createGroup } from "@/src/features/groups/api";

export default function CreateGroupScreen() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleCreate() {
    try {
      setIsSubmitting(true);
      setError(null);
      const groupId = await createGroup(name);
      router.replace(`/group/${groupId}`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible crear el grupo");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <SectionTitle>Crear grupo</SectionTitle>
      <Card>
        <Text>Modo demo: el creador queda como `owner` y se genera un `invite_code` local.</Text>
        <Field onChangeText={setName} placeholder="Nombre del grupo" value={name} />
        {error ? <InlineMessage text={error} tone="error" /> : null}
        <Button disabled={isSubmitting} label="Crear" onPress={handleCreate} />
      </Card>
    </Screen>
  );
}
