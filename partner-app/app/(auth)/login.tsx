import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { Nocturne } from "@/constants/nocturne";

export default function PartnerLoginScreen() {
  const router = useRouter();
  const { login } = usePartnerAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        "Missing Credentials",
        "Please enter both your partner email and password."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      await login(email.trim(), password);
      router.replace("/(tabs)");
    } catch (error: any) {
      console.error("Login attempt failed:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to sign in. Please verify your credentials and network connection.";
      Alert.alert("Sign In Failed", errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Editorial Brand Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>DINEQUEST PARTNER</Text>
            <Text style={styles.title}>Venue Portal</Text>
            <Text style={styles.tagline}>Operate. Verify. Manage. Grow.</Text>
          </View>

          {/* Minimal Form Surface */}
          <View style={styles.formContainer}>
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>PARTNER EMAIL</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="e.g. partner@cafearoma.com"
                placeholderTextColor={Nocturne.colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!isSubmitting}
              />
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>PASSWORD</Text>
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.toggleText}>
                    {showPassword ? "HIDE" : "SHOW"}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your account password"
                placeholderTextColor={Nocturne.colors.textMuted}
                secureTextEntry={!showPassword}
                editable={!isSubmitting}
              />
            </View>

            {/* Primary Action Button (Amber) */}
            <TouchableOpacity
              style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                  <Text style={styles.primaryButtonText}>SIGNING IN...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>SIGN IN TO PORTAL</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerLabel}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Secondary Outlined Action (Become a Partner) */}
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => router.push("/(auth)/register")}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryButtonText}>BECOME A PARTNER</Text>
            </TouchableOpacity>
          </View>

          {/* Editorial Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              All partner applications undergo verification before portal activation.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingVertical: 36,
  },
  header: {
    marginBottom: 36,
  },
  kicker: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2.5,
    color: Nocturne.colors.primary,
    marginBottom: 8,
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: 0.5,
    color: Nocturne.colors.textPrimary,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 13,
    fontWeight: "500",
    letterSpacing: 1.2,
    color: Nocturne.colors.textMuted,
  },
  formContainer: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  inputGroup: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.textMuted,
    marginBottom: 8,
  },
  toggleText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.primary,
    marginBottom: 8,
  },
  input: {
    height: 50,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    backgroundColor: Nocturne.colors.bg,
    paddingHorizontal: 16,
    color: Nocturne.colors.textPrimary,
    fontSize: 15,
  },
  primaryButton: {
    height: 52,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  primaryButtonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 20,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Nocturne.colors.border,
  },
  dividerLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textMuted,
  },
  secondaryButton: {
    height: 50,
    borderRadius: Nocturne.radii.md,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: Nocturne.colors.textPrimary,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
  },
  footer: {
    marginTop: 36,
    paddingHorizontal: 12,
  },
  footerText: {
    color: Nocturne.colors.textMuted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
});
