import { Link, router } from "expo-router";
import { useState } from "react";
import { Text } from "react-native";

import { signUp } from "@/src/features/auth/api";
import { Button, Card, Field, InlineMessage, Screen, SectionTitle } from "@/src/components/ui";
import { getSupabaseConfigurationError } from "@/src/lib/supabase/client";

export default function SignupScreen() {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const configurationError = getSupabaseConfigurationError();

  async function handleSignup() {
    try {
      setIsSubmitting(true);
      setError(null);
      await signUp(displayName, email, password);
      setMessage("Cuenta creada. Revisa tu email si tu proyecto exige confirmacion.");
      router.replace("/(auth)/login");
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "No fue posible crear la cuenta");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Screen>
      <SectionTitle>Crear cuenta</SectionTitle>
      <Card>
        <Text>Tu perfil se crea en `profiles` con el nombre visible del grupo.</Text>
        <Field onChangeText={setDisplayName} placeholder="Nombre visible" value={displayName} />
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
        {message ? <InlineMessage text={message} tone="success" /> : null}
        <Button
          disabled={isSubmitting || Boolean(configurationError)}
          label="Crear cuenta"
          onPress={handleSignup}
        />
        <Link href="/(auth)/login">Ya tengo cuenta</Link>
      </Card>
    </Screen>
  );
}
