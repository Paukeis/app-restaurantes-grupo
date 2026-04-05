import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ComponentProps, PropsWithChildren } from "react";

export function Screen({ children }: PropsWithChildren) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenContent}>
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children }: PropsWithChildren) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function Field(props: ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor="#8b7967" style={styles.input} {...props} />;
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        variant === "secondary" ? styles.buttonSecondary : styles.buttonPrimary,
        disabled && styles.buttonDisabled,
      ]}
    >
      <Text style={variant === "secondary" ? styles.buttonSecondaryLabel : styles.buttonPrimaryLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

export function InlineMessage({
  text,
  tone = "muted",
}: {
  text: string;
  tone?: "muted" | "error" | "success";
}) {
  return (
    <Text
      style={[
        styles.message,
        tone === "error" && styles.messageError,
        tone === "success" && styles.messageSuccess,
      ]}
    >
      {text}
    </Text>
  );
}

export function LoadingBlock() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="small" color="#9f3a1d" />
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f7f0e8",
  },
  screenContent: {
    padding: 20,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#2d1f14",
  },
  card: {
    backgroundColor: "#fffaf5",
    borderRadius: 20,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: "#eadccf",
  },
  input: {
    borderWidth: 1,
    borderColor: "#d8c2ae",
    borderRadius: 14,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: "#2d1f14",
  },
  button: {
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    alignItems: "center",
  },
  buttonPrimary: {
    backgroundColor: "#9f3a1d",
  },
  buttonSecondary: {
    backgroundColor: "#eadccf",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPrimaryLabel: {
    color: "#fff7f0",
    fontWeight: "700",
    fontSize: 16,
  },
  buttonSecondaryLabel: {
    color: "#4d2c1c",
    fontWeight: "700",
    fontSize: 16,
  },
  message: {
    color: "#6c5b4a",
    fontSize: 14,
  },
  messageError: {
    color: "#b42318",
  },
  messageSuccess: {
    color: "#1d6f42",
  },
  loading: {
    paddingVertical: 24,
    alignItems: "center",
  },
});
