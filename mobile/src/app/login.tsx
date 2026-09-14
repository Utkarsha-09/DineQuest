import React, { useState } from "react";
import {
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
import { DineQuestButton, DineQuestCard } from "../components/dinequest";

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
        "Please enter your email and password to proceed."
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
        "Authentication Failed",
        error instanceof Error ? error.message : "Unable to log in."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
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
              A. BRAND IDENTITY HERO
          =================================================== */}
          <View style={styles.brandHero}>
            <View style={styles.brandBadgeRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.brandBadgeText}>EXPLORER AUTHENTICATION</Text>
            </View>

            <Text style={styles.logoTitle}>DINEQUEST</Text>

            <Text style={styles.mottoText}>
              YOUR CITY. YOUR PLAYGROUND.
            </Text>

            <Text style={styles.heroDescription}>
              Sign in to resume active operations, record mission telemetry, and
              advance on city leaderboards.
            </Text>
          </View>

          {/* ===================================================
              B. AUTHENTICATION CREDENTIALS FORM
          =================================================== */}
          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.formCard}
          >
            {/* Email Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>EMAIL OR CALLSIGN</Text>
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
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>ACCESS KEY (PASSWORD)</Text>
              <View
                style={[
                  styles.inputContainer,
                  passwordFocused && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="key-outline"
                  size={18}
                  color={passwordFocused ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="Enter your access key"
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

            {/* Primary Action Button */}
            <DineQuestButton
              label={loading ? "AUTHENTICATING..." : "ENTER DINEQUEST →"}
              variant="primary"
              size="lg"
              icon="log-in"
              loading={loading}
              onPress={handleLogin}
              style={styles.loginBtn}
            />
          </DineQuestCard>

          {/* ===================================================
              C. CREATE ACCOUNT LINK
          =================================================== */}
          <View style={styles.registerPromptRow}>
            <Text style={styles.registerPromptText}>
              New explorer to the city?
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/register")}
              disabled={loading}
              style={styles.registerTouch}
              accessibilityRole="button"
              accessibilityLabel="Create explorer account"
            >
              <Text style={styles.registerLinkText}>CREATE ACCOUNT →</Text>
            </TouchableOpacity>
          </View>

          {/* Security Protocol Footnote */}
          <View style={styles.securityFootnote}>
            <Ionicons
              name="shield-checkmark-outline"
              size={14}
              color={Colors.textTertiary}
            />
            <Text style={styles.securityFootnoteText}>
              DineQuest Authoritative Network • Secure Explorer Protocol
            </Text>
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

  /* ---------------------------------------------------
     BRAND HERO
  --------------------------------------------------- */
  brandHero: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  brandBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  brandBadgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  logoTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.display,
    lineHeight: Typography.lineHeights.display,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
    textAlign: "center",
    marginBottom: Spacing.xxs,
  },
  mottoText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    textAlign: "center",
    marginBottom: Spacing.md,
  },
  heroDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    textAlign: "center",
    maxWidth: 320,
  },

  /* ---------------------------------------------------
     FORM CARD
  --------------------------------------------------- */
  formCard: {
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

  /* ---------------------------------------------------
     FOOTER LINKS & FOOTNOTE
  --------------------------------------------------- */
  registerPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xl,
  },
  registerPromptText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  registerTouch: {
    paddingVertical: Spacing.xxs,
  },
  registerLinkText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  securityFootnote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  securityFootnoteText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textAlign: "center",
  },
});