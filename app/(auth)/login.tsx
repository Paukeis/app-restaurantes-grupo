import { Link, router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { signIn } from "@/src/features/auth/api";
import { Button, Card, Field, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { getSupabaseConfigurationError } from "@/src/lib/supabase/client";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const configurationError = getSupabaseConfigurationError();

  async function handleLogin() {
    try {
      setIsSubmitting(true);
      setError(null);
      await signIn(email, password);
      router.replace("/(tabs)/groups");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible iniciar sesion");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <SectionTitle>Salir a comer, sin desorden</SectionTitle>
      <Card>
        <Text>Inicia sesion para ver tus grupos, girar la ruleta y registrar la salida del mes.</Text>
        <Field
          autoCapitalize="none"
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="Email"
          value={email}
        />
        <Field onChangeText={setPassword} placeholder="Password" secureTextEntry value={password} />
        {configurationError ? <InlineMessage text={configurationError} tone="error" /> : null}
        {error ? <InlineMessage text={error} tone="error" /> : null}
        <Button disabled={isSubmitting || Boolean(configurationError)} label="Entrar" onPress={handleLogin} />
        <Link href="/(auth)/signup">Crear cuenta</Link>
      </Card>
    </Screen>
  );
}
