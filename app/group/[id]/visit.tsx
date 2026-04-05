import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Text } from "react-native";

import { Button, Card, Field, InlineMessage, LoadingBlock, Screen, SectionTitle } from "@/src/components/ui";
import { listReviews, upsertReview } from "@/src/features/groups/api";
import type { Review } from "@/src/types/domain";

export default function VisitReviewsScreen() {
  const params = useLocalSearchParams<{ visitId: string }>();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setReviews(await listReviews(params.visitId));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible cargar las reseñas");
    } finally {
      setIsLoading(false);
    }
  }, [params.visitId]);

  useFocusEffect(
    useCallback(() => {
      loadReviews();
    }, [loadReviews]),
  );

  async function handleSubmitReview() {
    try {
      setError(null);
      setMessage(null);
      const parsedRating = Number(rating);
      if (Number.isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
        throw new Error("El rating debe estar entre 1 y 5");
      }

      await upsertReview(params.visitId, parsedRating, comment);
      setMessage("Reseña guardada.");
      setComment("");
      await loadReviews();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible guardar la reseña");
    }
  }

  return (
    <Screen>
      <SectionTitle>Reseñas de la salida</SectionTitle>
      <Card>
        <Text>Una reseña por usuario, con rating de 1 a 5 y comentario opcional.</Text>
        <Field keyboardType="number-pad" onChangeText={setRating} placeholder="Rating 1 a 5" value={rating} />
        <Field multiline numberOfLines={4} onChangeText={setComment} placeholder="Comentario" value={comment} />
        {error ? <InlineMessage text={error} tone="error" /> : null}
        {message ? <InlineMessage text={message} tone="success" /> : null}
        <Button label="Guardar reseña" onPress={handleSubmitReview} />
      </Card>
      {isLoading ? <LoadingBlock /> : null}
      {!isLoading && reviews.length === 0 ? (
        <Card>
          <Text>Aun no hay reseñas para esta salida.</Text>
        </Card>
      ) : null}
      {reviews.map((review) => (
        <Card key={review.id}>
          <Text style={{ fontWeight: "700" }}>
            {review.profile?.display_name ?? review.user_id} · {review.rating}/5
          </Text>
          <Text>{review.comment || "Sin comentario"}</Text>
        </Card>
      ))}
    </Screen>
  );
}
