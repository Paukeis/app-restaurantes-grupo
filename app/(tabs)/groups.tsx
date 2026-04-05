import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button, Card, InlineMessage, LoadingBlock, Screen, SectionTitle } from "@/src/components/ui";
import { listMyGroups } from "@/src/features/groups/api";
import type { GroupOverview } from "@/src/types/domain";
import { getCurrentPeriod, getMonthLabel } from "@/src/lib/date";

export default function GroupsScreen() {
  const [groups, setGroups] = useState<GroupOverview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadGroups = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setGroups(await listMyGroups());
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible cargar los grupos");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadGroups();
    }, [loadGroups]),
  );

  const { month } = getCurrentPeriod();

  return (
    <Screen>
      <SectionTitle>{`Mis grupos de ${getMonthLabel(month)}`}</SectionTitle>
      <Button label="Crear grupo" onPress={() => router.push("/group/create")} />
      <Button label="Unirme con codigo" onPress={() => router.push("/group/join")} variant="secondary" />
      {error ? <InlineMessage text={error} tone="error" /> : null}
      {isLoading ? <LoadingBlock /> : null}
      {!isLoading && groups.length === 0 ? (
        <Card>
          <Text>No perteneces a ningun grupo todavia.</Text>
        </Card>
      ) : null}
      {groups.map((group) => (
        <Pressable key={group.id} onPress={() => router.push(`/group/${group.id}`)}>
          <Card>
            <Text style={{ fontSize: 18, fontWeight: "700" }}>{group.name}</Text>
            <View style={{ gap: 4 }}>
              <Text>{group.id.startsWith("fake-group-") ? "Modo demo" : "Datos reales"}</Text>
              <Text>
                Seleccionado: {group.monthly_selection ? "si" : "no"}
              </Text>
              <Text>
                Restaurante registrado: {group.monthly_visit ? "si" : "no"}
              </Text>
              <Text>Codigo: {group.invite_code}</Text>
            </View>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
