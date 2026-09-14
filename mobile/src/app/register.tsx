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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BASE_URL } from "../config/api";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestButton, DineQuestCard } from "../components/dinequest";

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // Field focus states
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleRegister = async () => {
    if (loading) {
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCity = city.trim();

    if (!cleanName || !cleanEmail || !password) {
      Alert.alert(
        "Missing Information",
        "Please enter your explorer callsign, email, and access key."
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        "Password Too Short",
        "Your access key must be at least 6 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        "Keys Do Not Match",
        "Please ensure both access key fields are identical."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          password,
          city: cleanCity,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to create your account.");
      }

      Alert.alert(
        "Explorer Commissioned 🎉",
        "Your DineQuest Explorer profile has been registered. Please sign in to activate your dossier.",
        [
          {
            text: "SIGN IN",
            onPress: () => {
              router.replace("/login");
            },
          },
        ]
      );
    } catch (error) {
      console.error("Explorer registration error:", error);

      Alert.alert(
        "Registration Failed",
        error instanceof Error ? error.message : "Unable to create your account."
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
              A. TOP NAVIGATION
          =================================================== */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.75}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel="Go back to login"
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={Colors.textPrimary}
            />
            <Text style={styles.backButtonText}>RETURN</Text>
          </TouchableOpacity>

          {/* ===================================================
              B. HEADER BRAND HERO
          =================================================== */}
          <View style={styles.headerHero}>
            <View style={styles.badgeRow}>
              <View style={styles.pulseDot} />
              <Text style={styles.badgeText}>COMMISSION PROTOCOL</Text>
            </View>

            <Text style={styles.title}>Create Explorer Profile</Text>

            <Text style={styles.subtitle}>
              Register your credentials to commence real-world urban exploration
              and unlock mission rewards.
            </Text>
          </View>

          {/* ===================================================
              C. REGISTRATION FORM
          =================================================== */}
          <DineQuestCard
            variant="default"
            padding="lg"
            style={styles.formCard}
          >
            {/* Callsign / Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>EXPLORER CALLSIGN (NAME)</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "name" && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focusedField === "name" ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. Maya Lin"
                  placeholderTextColor={Colors.textTertiary}
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setFocusedField("name")}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>AUTHORITATIVE EMAIL</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "email" && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField === "email" ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="name@example.com"
                  placeholderTextColor={Colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  onFocus={() => setFocusedField("email")}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* City / Sector */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>HOME CITY / SECTOR</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "city" && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="location-outline"
                  size={18}
                  color={focusedField === "city" ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="e.g. San Francisco"
                  placeholderTextColor={Colors.textTertiary}
                  value={city}
                  onChangeText={setCity}
                  onFocus={() => setFocusedField("city")}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="next"
                />
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>ACCESS KEY (MIN. 6 CHARACTERS)</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "password" && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="key-outline"
                  size={18}
                  color={focusedField === "password" ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="Create secure access key"
                  placeholderTextColor={Colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField("password")}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="next"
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

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>CONFIRM ACCESS KEY</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === "confirmPassword" && styles.inputFocused,
                ]}
              >
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={focusedField === "confirmPassword" ? Colors.accentPrimary : Colors.textTertiary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.inputField}
                  placeholder="Repeat access key"
                  placeholderTextColor={Colors.textTertiary}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setFocusedField("confirmPassword")}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  returnKeyType="done"
                  onSubmitEditing={handleRegister}
                />
              </View>
            </View>

            {/* Register Action CTA */}
            <DineQuestButton
              label={loading ? "COMMISSIONING AGENT..." : "COMMISSION EXPLORER →"}
              variant="primary"
              size="lg"
              icon="person-add"
              loading={loading}
              onPress={handleRegister}
              style={styles.registerBtn}
            />
          </DineQuestCard>

          {/* ===================================================
              D. SIGN IN LINK
          =================================================== */}
          <View style={styles.loginPromptRow}>
            <Text style={styles.loginPromptText}>
              Already an active explorer?
            </Text>
            <TouchableOpacity
              onPress={() => router.replace("/login")}
              disabled={loading}
              style={styles.loginTouch}
              accessibilityRole="button"
              accessibilityLabel="Sign in with existing account"
            >
              <Text style={styles.loginLinkText}>SIGN IN →</Text>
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.xxl,
  },

  /* ---------------------------------------------------
     TOP NAVIGATION
  --------------------------------------------------- */
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
    marginBottom: Spacing.md,
  },
  backButtonText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginLeft: 2,
  },

  /* ---------------------------------------------------
     HEADER HERO
  --------------------------------------------------- */
  headerHero: {
    marginBottom: Spacing.lg,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
    alignSelf: "flex-start",
    marginBottom: Spacing.sm,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  badgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    lineHeight: Typography.lineHeights.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xxs,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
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
  registerBtn: {
    width: "100%",
    marginTop: Spacing.sm,
  },

  /* ---------------------------------------------------
     FOOTER LINKS
  --------------------------------------------------- */
  loginPromptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  loginPromptText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  loginTouch: {
    paddingVertical: Spacing.xxs,
  },
  loginLinkText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
});