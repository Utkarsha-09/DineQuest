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
import {
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import {
  Stack,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import * as SecureStore from "expo-secure-store";
import { BASE_URL } from "@/config/api";

type VerifyMode = "qr" | "pin";

export default function ScannerScreen() {
  // Get the session ID passed from the Home screen
  const { sessionId: routeSessionId } =
    useLocalSearchParams<{
      sessionId?: string;
    }>();

  const router = useRouter();

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [mode, setMode] = useState<VerifyMode>("qr");

  // Automatically fill the session ID received from Home
  const [sessionId, setSessionId] = useState(routeSessionId || "");
  const [manualPin, setManualPin] = useState("");
  const [loading, setLoading] = useState(false);

  // ======================================================
  // CORE VERIFICATION FUNCTION
  // ======================================================

  const performVerification = async (targetSessionId: string, codeToVerify: string) => {
    if (!targetSessionId.trim()) {
      Alert.alert(
        "Session ID Required",
        "Please enter or select a valid Quest Session ID."
      );
      return;
    }

    if (!codeToVerify.trim()) {
      Alert.alert(
        "Code Required",
        "Please scan a QR code or enter the 6-digit PIN."
      );
      return;
    }

    try {
      setLoading(true);

      const partnerToken = await SecureStore.getItemAsync("partnerToken");
      if (!partnerToken) {
        throw new Error("Partner session expired. Please log in again.");
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      let response: Response;
      try {
        response = await fetch(
          `${BASE_URL}/api/quest-completions/partner/verify`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${partnerToken}`,
            },
            body: JSON.stringify({
              sessionId: targetSessionId.trim(),
              verificationCode: codeToVerify.trim(),
            }),
            signal: controller.signal,
          }
        );
      } finally {
        clearTimeout(timeoutId);
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Quest verification failed");
      }

      // SUCCESS
      Alert.alert(
        "Quest Completed 🎉",
        `${result.participant?.name || "Participant"} completed ${
          result.quest?.title || "the quest"
        }!\n\nXP Awarded: +${result.reward?.totalXPEarned || 0} XP`,
        [
          {
            text: "Back to Explorers",
            onPress: () => router.replace("/(tabs)"),
          },
        ]
      );
    } catch (error: any) {
      console.error("Verification error:", error);
      const displayMessage =
        error?.name === "AbortError"
          ? "Request timed out. Please check your internet connection and try again."
          : error instanceof Error
          ? error.message
          : "Unable to verify the quest.";

      Alert.alert("Verification Failed", displayMessage);
      setScanned(false);
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // HANDLE QR SCAN
  // ======================================================

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    setScanned(true);

    let effectiveSessionId = sessionId.trim();
    let codeToVerify = data.trim();

    // Check if QR data contains JSON with sessionId and token/pin
    try {
      const parsed = JSON.parse(data);
      if (parsed.sessionId) effectiveSessionId = parsed.sessionId;
      if (parsed.token || parsed.pin || parsed.verificationCode || parsed.code) {
        codeToVerify = parsed.token || parsed.pin || parsed.verificationCode || parsed.code;
      }
    } catch {
      // Plain string token or PIN
    }

    await performVerification(effectiveSessionId, codeToVerify);
  };

  // ======================================================
  // HANDLE MANUAL PIN SUBMISSION
  // ======================================================

  const handleManualPinSubmit = async () => {
    if (loading) return;
    if (manualPin.trim().length < 4) {
      Alert.alert("Invalid PIN", "Please enter the complete PIN shown on the explorer's screen.");
      return;
    }
    await performVerification(sessionId, manualPin.trim());
  };

  // ======================================================
  // CAMERA PERMISSION CHECK (Only if QR mode selected)
  // ======================================================

  if (mode === "qr" && !permission) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>Checking camera permission...</Text>
      </SafeAreaView>
    );
  }

  if (mode === "qr" && !permission?.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>Camera Permission Required</Text>
        <Text style={styles.description}>
          DineQuest Partner needs camera access to scan participant dynamic QR codes.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>Allow Camera</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton, { marginTop: 12 }]}
          onPress={() => setMode("pin")}
        >
          <Text style={styles.secondaryButtonText}>Use 6-Digit PIN Instead</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ======================================================
  // MAIN RENDER
  // ======================================================

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: "Verify Quest Visit",
          headerShown: true,
          headerStyle: { backgroundColor: "#0B0B0A" },
          headerTintColor: "#F5F1E8",
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Partner Verification</Text>
            <Text style={styles.description}>
              Verify the explorer's visit using their 90-second dynamic QR code or 6-digit PIN.
            </Text>
          </View>

          {/* Mode Switcher */}
          <View style={styles.modeContainer}>
            <TouchableOpacity
              style={[styles.modeButton, mode === "qr" && styles.modeButtonActive]}
              onPress={() => {
                setMode("qr");
                setScanned(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeText, mode === "qr" && styles.modeTextActive]}>
                Scan Dynamic QR
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeButton, mode === "pin" && styles.modeButtonActive]}
              onPress={() => setMode("pin")}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeText, mode === "pin" && styles.modeTextActive]}>
                Enter 6-Digit PIN
              </Text>
            </TouchableOpacity>
          </View>

          {/* Session ID Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>ACTIVE SESSION ID</Text>
            <TextInput
              style={[styles.input, routeSessionId ? styles.inputLocked : null]}
              placeholder="e.g. 64f1... or select from Explorers list"
              placeholderTextColor="#666"
              value={sessionId}
              onChangeText={setSessionId}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!routeSessionId && !loading}
            />
          </View>

          {/* MODE: SCANNER */}
          {mode === "qr" && (
            <View style={styles.scannerSection}>
              <View style={styles.cameraContainer}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  barcodeScannerSettings={{
                    barcodeTypes: ["qr"],
                  }}
                  onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                />

                {/* Scan box */}
                <View style={styles.scanBox}>
                  <View style={styles.cornerTopLeft} />
                  <View style={styles.cornerTopRight} />
                  <View style={styles.cornerBottomLeft} />
                  <View style={styles.cornerBottomRight} />
                </View>
              </View>

              <View style={styles.statusBox}>
                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color="#CFFF3F" />
                    <Text style={styles.statusText}>Verifying token atomically...</Text>
                  </View>
                ) : scanned ? (
                  <Text style={styles.statusText}>Processing QR code...</Text>
                ) : (
                  <Text style={styles.statusText}>
                    Point camera at customer's dynamic QR code
                  </Text>
                )}

                {scanned && !loading && (
                  <TouchableOpacity
                    style={[styles.button, { marginTop: 12 }]}
                    onPress={() => setScanned(false)}
                  >
                    <Text style={styles.buttonText}>Scan Again</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* MODE: PIN ENTRY */}
          {mode === "pin" && (
            <View style={styles.pinSection}>
              <Text style={styles.inputLabel}>EXPLORER 6-DIGIT PIN</Text>
              <TextInput
                style={styles.pinInput}
                placeholder="000000"
                placeholderTextColor="#444"
                value={manualPin}
                onChangeText={setManualPin}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                editable={!loading}
              />
              <Text style={styles.pinHint}>
                Ask the customer to tap "VERIFY VISIT" on their active quest screen to show their 6-digit PIN.
              </Text>

              <TouchableOpacity
                style={[
                  styles.button,
                  (loading || manualPin.length < 6 || !sessionId.trim()) && styles.buttonDisabled,
                ]}
                onPress={handleManualPinSubmit}
                disabled={loading || manualPin.length < 6 || !sessionId.trim()}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#0B0B0A" />
                ) : (
                  <Text style={styles.buttonText}>VERIFY & CLAIM XP</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0A",
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#0B0B0A",
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#F5F1E8",
    marginBottom: 6,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: "#B2AEA4",
  },
  text: {
    color: "#F5F1E8",
    fontSize: 15,
  },
  modeContainer: {
    flexDirection: "row",
    backgroundColor: "#171715",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#262622",
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  modeButtonActive: {
    backgroundColor: "#CFFF3F",
  },
  modeText: {
    color: "#B2AEA4",
    fontSize: 13,
    fontWeight: "600",
  },
  modeTextActive: {
    color: "#0B0B0A",
    fontWeight: "700",
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#77756F",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  input: {
    paddingHorizontal: 16,
    height: 48,
    borderRadius: 10,
    backgroundColor: "#171715",
    color: "#F5F1E8",
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#262622",
  },
  inputLocked: {
    backgroundColor: "#1E1E1B",
    borderColor: "#3D3D36",
    color: "#CFFF3F",
  },
  scannerSection: {
    flex: 1,
  },
  cameraContainer: {
    height: 320,
    overflow: "hidden",
    borderRadius: 16,
    position: "relative",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#262622",
  },
  camera: {
    flex: 1,
  },
  scanBox: {
    position: "absolute",
    width: 200,
    height: 200,
    top: "50%",
    left: "50%",
    marginLeft: -100,
    marginTop: -100,
  },
  cornerTopLeft: {
    position: "absolute",
    width: 32,
    height: 32,
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: "#CFFF3F",
  },
  cornerTopRight: {
    position: "absolute",
    width: 32,
    height: 32,
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: "#CFFF3F",
  },
  cornerBottomLeft: {
    position: "absolute",
    width: 32,
    height: 32,
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: "#CFFF3F",
  },
  cornerBottomRight: {
    position: "absolute",
    width: 32,
    height: 32,
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: "#CFFF3F",
  },
  statusBox: {
    alignItems: "center",
    paddingVertical: 8,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusText: {
    color: "#B2AEA4",
    fontSize: 14,
    textAlign: "center",
  },
  pinSection: {
    backgroundColor: "#171715",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#262622",
  },
  pinInput: {
    backgroundColor: "#0B0B0A",
    borderWidth: 1.5,
    borderColor: "#CFFF3F",
    borderRadius: 12,
    height: 64,
    fontSize: 32,
    fontWeight: "700",
    color: "#CFFF3F",
    textAlign: "center",
    letterSpacing: 12,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginBottom: 12,
  },
  pinHint: {
    fontSize: 12,
    color: "#77756F",
    lineHeight: 16,
    marginBottom: 20,
    textAlign: "center",
  },
  button: {
    height: 48,
    borderRadius: 10,
    backgroundColor: "#CFFF3F",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#0B0B0A",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    backgroundColor: "#1E1E1B",
    borderWidth: 1,
    borderColor: "#3D3D36",
  },
  secondaryButtonText: {
    color: "#F5F1E8",
    fontSize: 14,
    fontWeight: "600",
  },
});