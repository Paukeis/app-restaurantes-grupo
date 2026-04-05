import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { Button, Card, Field, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { createRestaurantVisit, getGroupSelection } from "@/src/features/groups/api";
import { getCurrentPeriod } from "@/src/lib/date";

export default function RegisterRestaurantScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [menuUrl, setMenuUrl] = useState("");
  const [locationName, setLocationName] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit() {
    try {
      setIsSubmitting(true);
      setError(null);
      const { year, month } = getCurrentPeriod();
      const selection = await getGroupSelection(params.id, year, month);

      if (!selection) {
        throw new Error("Primero debes girar la ruleta del mes");
      }

      await createRestaurantVisit({
        groupId: params.id,
        chosenByUserId: selection.selected_user_id,
        year,
        month,
        name,
        instagramUrl,
        menuUrl,
        locationName,
        address,
        notes,
        visitDate,
      });

      router.replace(`/group/${params.id}`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible registrar el restaurante");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <SectionTitle>Registrar restaurante</SectionTitle>
      <Card>
        <Text>Se guarda un restaurante y una visita unica para `grupo + ano + mes`.</Text>
        <Field onChangeText={setName} placeholder="Nombre" value={name} />
        <Field autoCapitalize="none" onChangeText={setInstagramUrl} placeholder="Instagram URL" value={instagramUrl} />
        <Field autoCapitalize="none" onChangeText={setMenuUrl} placeholder="Menu URL" value={menuUrl} />
        <Field onChangeText={setLocationName} placeholder="Ubicacion" value={locationName} />
        <Field onChangeText={setAddress} placeholder="Direccion" value={address} />
        <Field onChangeText={setVisitDate} placeholder="Fecha de visita YYYY-MM-DD" value={visitDate} />
        <Field multiline numberOfLines={4} onChangeText={setNotes} placeholder="Notas" value={notes} />
        {error ? <InlineMessage text={error} tone="error" /> : null}
        <Button disabled={isSubmitting} label="Guardar" onPress={handleSubmit} />
      </Card>
    </Screen>
  );
}
