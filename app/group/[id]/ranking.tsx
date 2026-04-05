import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Text } from "react-native";

import { Card, InlineMessage, LoadingBlock, Screen, SectionTitle } from "@/src/components/ui";
import { getCurrentPeriod } from "@/src/lib/date";
import { getYearlyRanking } from "@/src/features/groups/api";
import type { YearlyRestaurantRanking } from "@/src/types/domain";

export default function GroupRankingScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const [ranking, setRanking] = useState<YearlyRestaurantRanking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { year } = getCurrentPeriod();

  useFocusEffect(
    useCallback(() => {
      async function loadRanking() {
        try {
          setIsLoading(true);
          setError(null);
          setRanking(await getYearlyRanking(params.id, year));
        } catch (nextError) {
          setError(nextError instanceof Error ? nextError.message : "No fue posible cargar el ranking");
        } finally {
          setIsLoading(false);
        }
      }

      loadRanking();
    }, [params.id, year]),
  );

  return (
    <Screen>
      <SectionTitle>{`Ranking ${year}`}</SectionTitle>
      {error ? <InlineMessage text={error} tone="error" /> : null}
      {isLoading ? <LoadingBlock /> : null}
      {!isLoading && ranking.length === 0 ? (
        <Card>
          <Text>No hay suficientes datos para el ranking anual.</Text>
        </Card>
      ) : null}
      {ranking.map((item, index) => (
        <Card key={item.restaurant_id}>
          <Text style={{ fontWeight: "700" }}>{`${index + 1}. ${item.restaurant_name}`}</Text>
          <Text>Promedio: {item.avg_rating ?? "Sin rating"}</Text>
          <Text>Reseñas: {item.reviews_count}</Text>
          <Text>Visitas: {item.visits_count}</Text>
        </Card>
      ))}
    </Screen>
  );
}
