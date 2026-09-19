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
import { partnerApi } from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

type VenueCategory =
  | "Restaurant"
  | "Cafe"
  | "Sports"
  | "Outdoor"
  | "Activity"
  | "Other";

const CATEGORIES: VenueCategory[] = [
  "Restaurant",
  "Cafe",
  "Sports",
  "Outdoor",
  "Activity",
  "Other",
];

const CITY_PRESETS = [
  { name: "Delhi", lat: 28.6315, lng: 77.2167 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Aurangabad", lat: 19.8762, lng: 75.3433 },
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
];

const STEPS = [
  { id: 1, label: "Venue" },
  { id: 2, label: "Contact" },
  { id: 3, label: "Location" },
  { id: 4, label: "Security" },
];

export default function PartnerRegisterScreen() {
  const router = useRouter();

  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState<VenueCategory>("Cafe");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Delhi");
  const [latitude, setLatitude] = useState("28.6315");
  const [longitude, setLongitude] = useState("77.2167");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const applyCityPreset = (preset: (typeof CITY_PRESETS)[0]) => {
    setCity(preset.name);
    setLatitude(preset.lat.toString());
    setLongitude(preset.lng.toString());
  };

  const validateStep = (step: number): boolean => {
    if (step === 1) {
      if (!businessName.trim()) {
        Alert.alert("Missing Name", "Please enter your venue or business name.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!ownerName.trim()) {
        Alert.alert("Missing Contact", "Please enter the manager or owner name.");
        return false;
      }
      if (!email.trim() || !email.includes("@")) {
        Alert.alert("Invalid Email", "Please enter a valid business email address.");
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (!address.trim()) {
        Alert.alert("Missing Address", "Please enter your venue street address.");
        return false;
      }
      if (!city.trim()) {
        Alert.alert("Missing City", "Please enter the operating city.");
        return false;
      }
      const latNum = parseFloat(latitude);
      const lngNum = parseFloat(longitude);
      if (isNaN(latNum) || latNum < -90 || latNum > 90) {
        Alert.alert("Invalid Latitude", "Latitude must be a valid number between -90 and 90.");
        return false;
      }
      if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        Alert.alert("Invalid Longitude", "Longitude must be a valid number between -180 and 180.");
        return false;
      }
      return true;
    }
    if (step === 4) {
      if (!password || password.length < 6) {
        Alert.alert("Weak Password", "Password must be at least 6 characters long.");
        return false;
      }
      if (password !== confirmPassword) {
        Alert.alert("Password Mismatch", "Passwords do not match.");
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNextStep = () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1);
    } else {
      handleFinalSubmit();
    }
  };

  const handlePrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      router.back();
    }
  };

  const handleFinalSubmit = async () => {
    if (!validateStep(4)) return;

    try {
      setIsSubmitting(true);

      const latNum = parseFloat(latitude);
      const lngNum = parseFloat(longitude);

      await partnerApi.register({
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        category,
        description: description.trim(),
        address: address.trim(),
        city: city.trim(),
        latitude: latNum,
        longitude: lngNum,
        password,
      });

      setIsSubmitted(true);
    } catch (error: any) {
      console.error("Registration error:", error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Unable to submit partner registration. Please check your network connection.";
      Alert.alert("Registration Failed", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ====================================================
  // POST-SUBMISSION CONFIRMATION VIEW
  // ====================================================
  if (isSubmitted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.confirmationContainer}>
          <View style={styles.confirmationBadge}>
            <Text style={styles.confirmationEmoji}>📋</Text>
          </View>

          <Text style={styles.confirmationTitle}>Application Submitted</Text>
          <Text style={styles.confirmationSubtitle}>
            Your venue onboarding application has been received and is under review.
          </Text>

          <View style={styles.statusCard}>
            <View style={styles.pendingPill}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingPillText}>STATUS: PENDING REVIEW</Text>
            </View>

            <Text style={styles.statusDescription}>
              All DineQuest partner venues undergo administrative verification to ensure
              experience safety and quality.
            </Text>

            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>VENUE</Text>
                <Text style={styles.summaryValue}>{businessName}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>ACCOUNT</Text>
                <Text style={styles.summaryValue}>{email}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>LOCATION</Text>
                <Text style={styles.summaryValue}>{city}</Text>
              </View>
            </View>

            <Text style={styles.timelineText}>
              Standard review turnaround is 24 to 48 hours. You will receive access upon approval.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.replace("/(auth)/login")}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryButtonText}>RETURN TO SIGN IN</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ====================================================
  // PROGRESSIVE MULTI-STEP ONBOARDING FORM
  // ====================================================
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Navigation */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={handlePrevStep}
            activeOpacity={0.7}
          >
            <Text style={styles.backButtonText}>
              {currentStep === 1 ? "← BACK TO SIGN IN" : "← PREVIOUS STEP"}
            </Text>
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>PARTNER ONBOARDING</Text>
            <Text style={styles.title}>Register Your Venue</Text>
            <Text style={styles.subtitle}>
              Host DineQuest experiences, welcome verified explorers, and drive venue footfall.
            </Text>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {STEPS.map((s, index) => {
              const isActive = s.id === currentStep;
              const isCompleted = s.id < currentStep;

              return (
                <View key={s.id} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepDot,
                      isActive && styles.stepDotActive,
                      isCompleted && styles.stepDotCompleted,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepDotText,
                        (isActive || isCompleted) && styles.stepDotTextActive,
                      ]}
                    >
                      {s.id}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      isActive && styles.stepLabelActive,
                    ]}
                  >
                    {s.label}
                  </Text>
                  {index < STEPS.length - 1 && (
                    <View
                      style={[
                        styles.stepConnector,
                        isCompleted && styles.stepConnectorCompleted,
                      ]}
                    />
                  )}
                </View>
              );
            })}
          </View>

          {/* STEP 1: VENUE PROFILE */}
          {currentStep === 1 && (
            <View style={styles.stepCard}>
              <Text style={styles.stepCardHeader}>STEP 1: VENUE INFORMATION</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>VENUE / ESTABLISHMENT NAME *</Text>
                <TextInput
                  style={styles.input}
                  value={businessName}
                  onChangeText={setBusinessName}
                  placeholder="e.g. Cafe Aroma"
                  placeholderTextColor={Nocturne.colors.textMuted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRIMARY CATEGORY *</Text>
                <View style={styles.categoryPills}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryPill,
                        category === cat && styles.categoryPillActive,
                      ]}
                      onPress={() => setCategory(cat)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.categoryPillText,
                          category === cat && styles.categoryPillTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>CONCEPT / VENUE DESCRIPTION</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="What unique culinary or experiential highlight do you offer?"
                  placeholderTextColor={Nocturne.colors.textMuted}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </View>
          )}

          {/* STEP 2: CONTACT & MANAGEMENT */}
          {currentStep === 2 && (
            <View style={styles.stepCard}>
              <Text style={styles.stepCardHeader}>STEP 2: MANAGEMENT & CONTACT</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>MANAGER / OWNER FULL NAME *</Text>
                <TextInput
                  style={styles.input}
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Legal or operational representative"
                  placeholderTextColor={Nocturne.colors.textMuted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>BUSINESS EMAIL *</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="e.g. manager@cafearoma.com"
                  placeholderTextColor={Nocturne.colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>TELEPHONE NUMBER</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="e.g. +91 98765 43210"
                  placeholderTextColor={Nocturne.colors.textMuted}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          )}

          {/* STEP 3: PHYSICAL LOCATION */}
          {currentStep === 3 && (
            <View style={styles.stepCard}>
              <Text style={styles.stepCardHeader}>STEP 3: VENUE LOCATION</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>STREET ADDRESS *</Text>
                <TextInput
                  style={styles.input}
                  value={address}
                  onChangeText={setAddress}
                  placeholder="e.g. 12 Connaught Place, Block B"
                  placeholderTextColor={Nocturne.colors.textMuted}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>OPERATING CITY *</Text>
                <TextInput
                  style={styles.input}
                  value={city}
                  onChangeText={setCity}
                  placeholder="e.g. Delhi"
                  placeholderTextColor={Nocturne.colors.textMuted}
                />
              </View>

              {/* City Presets */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>CITY PRESETS (AUTO-POPULATE COORDINATES)</Text>
                <View style={styles.presetsRow}>
                  {CITY_PRESETS.map((preset) => (
                    <TouchableOpacity
                      key={preset.name}
                      style={[
                        styles.presetButton,
                        city.toLowerCase() === preset.name.toLowerCase() &&
                          styles.presetButtonActive,
                      ]}
                      onPress={() => applyCityPreset(preset)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.presetButtonText,
                          city.toLowerCase() === preset.name.toLowerCase() &&
                            styles.presetButtonTextActive,
                        ]}
                      >
                        {preset.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.coordsRow}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>LATITUDE *</Text>
                  <TextInput
                    style={styles.input}
                    value={latitude}
                    onChangeText={setLatitude}
                    placeholder="28.6315"
                    placeholderTextColor={Nocturne.colors.textMuted}
                    keyboardType="numeric"
                  />
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.inputLabel}>LONGITUDE *</Text>
                  <TextInput
                    style={styles.input}
                    value={longitude}
                    onChangeText={setLongitude}
                    placeholder="77.2167"
                    placeholderTextColor={Nocturne.colors.textMuted}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>
          )}

          {/* STEP 4: SECURITY CREDENTIALS */}
          {currentStep === 4 && (
            <View style={styles.stepCard}>
              <Text style={styles.stepCardHeader}>STEP 4: PORTAL CREDENTIALS</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PASSWORD * (MIN 6 CHARACTERS)</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Create your portal password"
                  placeholderTextColor={Nocturne.colors.textMuted}
                  secureTextEntry
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>CONFIRM PASSWORD *</Text>
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Re-enter your password"
                  placeholderTextColor={Nocturne.colors.textMuted}
                  secureTextEntry
                />
              </View>
            </View>
          )}

          {/* Step Actions */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
              onPress={handleNextStep}
              disabled={isSubmitting}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                  <Text style={styles.primaryButtonText}>SUBMITTING APPLICATION...</Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>
                  {currentStep === 4 ? "SUBMIT PARTNER APPLICATION" : "CONTINUE TO NEXT STEP →"}
                </Text>
              )}
            </TouchableOpacity>

            <Text style={styles.disclaimer}>
              By submitting, your venue application will be queued for administrative review.
              Portal access is enabled once approved.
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
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 48,
  },
  backButton: {
    marginBottom: 16,
    alignSelf: "flex-start",
  },
  backButtonText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: Nocturne.colors.primary,
  },
  header: {
    marginBottom: 24,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 0.3,
    color: Nocturne.colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    lineHeight: 18,
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: Nocturne.colors.surface,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 20,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Nocturne.colors.bg,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: Nocturne.colors.primary,
    borderColor: Nocturne.colors.primary,
  },
  stepDotCompleted: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderColor: Nocturne.colors.primary,
  },
  stepDotText: {
    fontSize: 10,
    fontWeight: "800",
    color: Nocturne.colors.textMuted,
  },
  stepDotTextActive: {
    color: Nocturne.colors.textInverse,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
  stepLabelActive: {
    color: Nocturne.colors.textPrimary,
  },
  stepConnector: {
    width: 14,
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginLeft: 6,
  },
  stepConnectorCompleted: {
    backgroundColor: Nocturne.colors.primary,
  },
  stepCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 16,
  },
  stepCardHeader: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
    marginBottom: 18,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: Nocturne.colors.textMuted,
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    backgroundColor: Nocturne.colors.bg,
    paddingHorizontal: 16,
    color: Nocturne.colors.textPrimary,
    fontSize: 14,
  },
  textArea: {
    height: 80,
    paddingTop: 12,
    textAlignVertical: "top",
  },
  categoryPills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  categoryPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Nocturne.radii.sm,
    backgroundColor: Nocturne.colors.bg,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  categoryPillActive: {
    backgroundColor: Nocturne.colors.primary,
    borderColor: Nocturne.colors.primary,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: Nocturne.colors.textSecondary,
  },
  categoryPillTextActive: {
    color: Nocturne.colors.textInverse,
    fontWeight: "800",
  },
  presetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Nocturne.radii.sm,
    backgroundColor: Nocturne.colors.bg,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  presetButtonActive: {
    borderColor: Nocturne.colors.primary,
    backgroundColor: Nocturne.colors.surfaceElevated,
  },
  presetButtonText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
  presetButtonTextActive: {
    color: Nocturne.colors.primary,
  },
  coordsRow: {
    flexDirection: "row",
  },
  actionContainer: {
    marginTop: 8,
  },
  primaryButton: {
    height: 52,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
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
    letterSpacing: 0.8,
  },
  disclaimer: {
    marginTop: 14,
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 16,
    paddingHorizontal: 12,
  },

  // Confirmation screen styles
  confirmationContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 28,
  },
  confirmationBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  confirmationEmoji: {
    fontSize: 28,
  },
  confirmationTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
    marginBottom: 6,
    textAlign: "center",
  },
  confirmationSubtitle: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 24,
  },
  statusCard: {
    width: "100%",
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 24,
  },
  pendingPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.pendingBg,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: Nocturne.radii.xs,
    borderWidth: 1,
    borderColor: Nocturne.colors.pendingBorder,
    gap: 6,
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  pendingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Nocturne.colors.pending,
  },
  pendingPillText: {
    color: Nocturne.colors.pending,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  statusDescription: {
    fontSize: 13,
    color: Nocturne.colors.textPrimary,
    lineHeight: 18,
    marginBottom: 16,
  },
  summaryBox: {
    backgroundColor: Nocturne.colors.bg,
    padding: 14,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 14,
    gap: 8,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textMuted,
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: "600",
    color: Nocturne.colors.textPrimary,
  },
  timelineText: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    lineHeight: 16,
  },
});
