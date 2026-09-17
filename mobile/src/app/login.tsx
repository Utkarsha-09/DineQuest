import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BASE_URL } from "../config/api";
import { useUser } from "../context/UserContext";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestButton, DineQuestTransitionLoader } from "../components/dinequest";

export default function LoginScreen() {
  const router = useRouter();
  const { setUserFromLogin } = useUser();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (loading) {
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert(
        "Missing Credentials",
        "Please enter your email and password to continue."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${BASE_URL}/api/users/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to log in.");
      }

      if (!result.token) {
        throw new Error(
          "Login succeeded, but no authentication token was returned."
        );
      }

      // Save the Explorer JWT
      await AsyncStorage.setItem("explorerToken", result.token);

      // Save Explorer profile and hydrate UserContext
      if (result.user) {
        await setUserFromLogin(result.user);
      }

      console.log("Explorer login successful");
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Explorer login error:", error);

      Alert.alert(
        "Sign In Failed",
        error instanceof Error ? error.message : "Unable to log in."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Loader tied to real auth state — no artificial delay */}
      <DineQuestTransitionLoader
        visible={loading}
        icon="lock-closed-outline"
        title="Signing in..."
        duration={0}
      />
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ===================================================
              A. BRAND HERO
          =================================================== */}
          <View style={styles.brandHero}>
            {/* Logo / wordmark */}
            <Text style={styles.logoTitle}>DineQuest</Text>
            <Text style={styles.tagline}>Explore. Dine. Discover. Level Up.</Text>
          </View>

          {/* ===================================================
              B. SIGN IN FORM
          =================================================== */}
          <View style={styles.formCard}>
            <Text style={styles.formHeading}>Welcome back</Text>
            <Text style={styles.formSubheading}>Sign in to continue your adventure</Text>

            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>EMAIL</Text>
              <View
                style={[
                  styles.inputContainer,
                  emailFocused && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={emailFocused ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="next"
                  accessibilityLabel="Email address"
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>PASSWORD</Text>
              <View
                style={[
                  styles.inputContainer,
                  passwordFocused && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={passwordFocused ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  accessibilityLabel="Password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeButton}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color={Colors.textTertiary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Primary CTA */}
            <DineQuestButton
              label={loading ? "Signing in..." : "ENTER DINEQUEST →"}
              variant="primary"
              size="lg"
              loading={loading}
              onPress={handleLogin}
              style={styles.loginBtn}
            />
          </View>

          {/* ===================================================
              C. CREATE ACCOUNT LINK
          =================================================== */}
          <View style={styles.registerRow}>
            <Text style={styles.registerPrompt}>New to DineQuest?</Text>
            <TouchableOpacity
              onPress={() => router.push("/register")}
              disabled={loading}
              style={styles.registerTouch}
              accessibilityRole="button"
              accessibilityLabel="Create an account"
            >
              <Text style={styles.registerLink}>Create account →</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  keyboard: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xxl,
  },

  /* Brand Hero */
  brandHero: {
    alignItems: "center",
    marginBottom: Spacing.xxl,
  },
  logoTitle: {
    color: Colors.textPrimary,
    fontSize: 38,
    fontWeight: Typography.weights.bold,
    letterSpacing: -0.5,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  tagline: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    letterSpacing: Typography.letterSpacing.wide,
    textAlign: "center",
  },

  /* Form Card */
  formCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  formHeading: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xxs,
  },
  formSubheading: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginBottom: Spacing.xl,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  fieldLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
  },
  inputFocused: {
    borderColor: Colors.accentPrimary,
    backgroundColor: Colors.surfaceInteractive,
  },
  inputIcon: {
    marginRight: Spacing.sm,
  },
  inputField: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    height: "100%",
  },
  eyeButton: {
    padding: Spacing.xs,
  },
  loginBtn: {
    width: "100%",
    marginTop: Spacing.sm,
  },

  /* Register Link */
  registerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  registerPrompt: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  registerTouch: {
    paddingVertical: Spacing.xxs,
  },
  registerLink: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
  },
});