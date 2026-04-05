import { router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button, Card, Field, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { joinGroupByCode } from "@/src/features/groups/api";

export default function JoinGroupScreen() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleJoin() {
    try {
      setIsSubmitting(true);
      setError(null);
      const groupId = await joinGroupByCode(code);
      router.replace(`/group/${groupId}`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible unirse al grupo");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <SectionTitle>Unirme a un grupo</SectionTitle>
      <Card>
        <Text>Modo demo: usa `GRPUNO01` o `GRPDOS02` para probar union por codigo.</Text>
        <Field autoCapitalize="characters" onChangeText={setCode} placeholder="Codigo" value={code} />
        {error ? <InlineMessage text={error} tone="error" /> : null}
        <Button disabled={isSubmitting} label="Unirme" onPress={handleJoin} />
      </Card>
    </Screen>
  );
}
