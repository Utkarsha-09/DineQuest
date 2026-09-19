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
import { CameraView, useCameraPermissions } from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { partnerApi, VerificationResult } from "@/services/partnerApi";
import { VerificationSuccessModal } from "@/components/VerificationSuccessModal";
import { Nocturne } from "@/constants/nocturne";

type VerifyMode = "qr" | "pin";

export default function PartnerScannerScreen() {
  const router = useRouter();
  const { token } = usePartnerAuth();

  const { sessionId: routeSessionId } = useLocalSearchParams<{
    sessionId?: string;
  }>();

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<VerifyMode>("qr");
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);

  const [sessionId, setSessionId] = useState(routeSessionId || "");
  const [manualPin, setManualPin] = useState("");

  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);

  const [prevRouteSessionId, setPrevRouteSessionId] = useState(routeSessionId);
  if (routeSessionId !== prevRouteSessionId) {
    setPrevRouteSessionId(routeSessionId);
    setSessionId(routeSessionId || "");
    setScanned(false);
  }

  // Core verification routine
  const performVerification = async (targetSessionId: string, codeToVerify: string) => {
    const cleanSession = targetSessionId.trim();
    const cleanCode = codeToVerify.trim();

    if (!cleanSession) {
      Alert.alert(
        "Session ID Required",
        "Please enter or select an active Quest Session ID from the Dashboard."
      );
      setScanned(false);
      return;
    }

    if (!cleanCode) {
      Alert.alert(
        "Code Required",
        "Please scan the customer's dynamic QR code or enter their 6-digit PIN."
      );
      setScanned(false);
      return;
    }

    if (!token) {
      Alert.alert("Session Error", "Partner session expired. Please sign in again.");
      router.replace("/(auth)/login");
      return;
    }

    try {
      setLoading(true);

      const result = await partnerApi.verifyQuestVisit(cleanSession, cleanCode, token);

      setVerificationResult(result);
      setSuccessModalVisible(true);
    } catch (error: any) {
      console.error("Verification error:", error);

      let title = "Verification Failed";
      let displayMessage =
        error?.name === "AbortError"
          ? "Request timed out. Please check your network connection and retry."
          : error?.message || "Unable to verify the quest visit.";

      if (displayMessage.toLowerCase().includes("expired")) {
        title = "Code Expired";
        displayMessage =
          "The customer's verification code has expired (90-second limit). Please ask them to tap 'Verify Visit' again.";
      } else if (displayMessage.toLowerCase().includes("already been used")) {
        title = "Code Already Used";
        displayMessage =
          "This verification code has already been claimed. Please ask the customer to generate a new code.";
      } else if (displayMessage.toLowerCase().includes("already completed")) {
        title = "Already Completed";
        displayMessage = "This explorer has already completed this quest.";
      }

      Alert.alert(title, displayMessage, [
        {
          text: "Try Again",
          onPress: () => setScanned(false),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // QR Scan handler
  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    setScanned(true);

    let effectiveSessionId = sessionId.trim();
    let codeToVerify = data.trim();

    // Parse JSON if QR contains structured payload
    try {
      const parsed = JSON.parse(data);
      if (parsed.sessionId) effectiveSessionId = parsed.sessionId;
      if (parsed.token || parsed.pin || parsed.verificationCode || parsed.code) {
        codeToVerify =
          parsed.token || parsed.pin || parsed.verificationCode || parsed.code;
      }
    } catch {
      // Plain text code
    }

    await performVerification(effectiveSessionId, codeToVerify);
  };

  // Manual PIN submission handler
  const handleManualPinSubmit = async () => {
    if (loading) return;
    if (manualPin.trim().length < 6) {
      Alert.alert(
        "Incomplete PIN",
        "Please enter the complete 6-digit PIN shown on the customer's screen."
      );
      return;
    }
    await performVerification(sessionId, manualPin.trim());
  };

  const handleResetForAnotherScan = () => {
    setSuccessModalVisible(false);
    setVerificationResult(null);
    setScanned(false);
    setManualPin("");
    if (!routeSessionId) {
      setSessionId("");
    }
  };

  const handleDismissToDashboard = () => {
    setSuccessModalVisible(false);
    setVerificationResult(null);
    router.replace("/(tabs)");
  };

  // Camera Permission Guard
  if (mode === "qr" && !permission) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="small" color={Nocturne.colors.primary} />
        <Text style={[styles.text, { marginTop: 12 }]}>Checking camera status...</Text>
      </SafeAreaView>
    );
  }

  if (mode === "qr" && !permission?.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionEmoji}>📷</Text>
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionDescription}>
            DineQuest Partner requires camera access to scan customer dynamic QR codes.
          </Text>

          <TouchableOpacity style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>GRANT CAMERA PERMISSION</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.secondaryButton, { marginTop: 12 }]}
            onPress={() => setMode("pin")}
          >
            <Text style={styles.secondaryButtonText}>ENTER 6-DIGIT PIN INSTEAD</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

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
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTag}>VISIT VERIFICATION</Text>
            <Text style={styles.title}>Confirm Quest Visit</Text>
            <Text style={styles.description}>
              Verify customer check-ins via their 90-second dynamic QR code or 6-digit PIN.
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

          {/* Active Session ID Input & Target Indicator */}
          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.inputLabel}>ACTIVE QUEST SESSION ID</Text>
              {routeSessionId && (
                <TouchableOpacity onPress={() => router.replace("/(tabs)/scanner")}>
                  <Text style={styles.clearRouteText}>CLEAR TARGET</Text>
                </TouchableOpacity>
              )}
            </View>
            <TextInput
              style={[styles.input, routeSessionId ? styles.inputLocked : null]}
              placeholder="e.g. 64f1... (or select from Dashboard)"
              placeholderTextColor={Nocturne.colors.textMuted}
              value={sessionId}
              onChangeText={setSessionId}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />
            {routeSessionId && (
              <Text style={styles.routeHint}>
                Targeting session selected directly from Dashboard queue.
              </Text>
            )}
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

                {/* Reticle */}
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
                    <ActivityIndicator size="small" color={Nocturne.colors.primary} />
                    <Text style={styles.statusText}>
                      Verifying token atomically on blockchain / ACID ledger...
                    </Text>
                  </View>
                ) : scanned ? (
                  <View style={styles.scannedBox}>
                    <Text style={styles.statusText}>Processing QR Code...</Text>
                    <TouchableOpacity
                      style={styles.rescanBtn}
                      onPress={() => setScanned(false)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.rescanBtnText}>SCAN AGAIN</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <Text style={styles.statusText}>
                    Point camera at customer&apos;s active quest QR code
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* MODE: PIN ENTRY */}
          {mode === "pin" && (
            <View style={styles.pinSection}>
              <Text style={styles.pinLabel}>EXPLORER 6-DIGIT PIN</Text>
              <TextInput
                style={styles.pinInput}
                placeholder="000000"
                placeholderTextColor="#44413B"
                value={manualPin}
                onChangeText={(val) => {
                  const digits = val.replace(/[^0-9]/g, "");
                  setManualPin(digits);
                }}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                editable={!loading}
              />
              <Text style={styles.pinHint}>
                Ask the customer to tap &quot;VERIFY VISIT&quot; on their active quest screen to
                view their dynamic PIN.
              </Text>

              <TouchableOpacity
                style={[
                  styles.button,
                  (loading || manualPin.length < 6 || !sessionId.trim()) &&
                    styles.buttonDisabled,
                ]}
                onPress={handleManualPinSubmit}
                disabled={loading || manualPin.length < 6 || !sessionId.trim()}
                activeOpacity={0.8}
              >
                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                    <Text style={styles.buttonText}>VERIFYING PIN...</Text>
                  </View>
                ) : (
                  <Text style={styles.buttonText}>VERIFY & CLAIM REWARD</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Celebratory Success Modal */}
      <VerificationSuccessModal
        visible={successModalVisible}
        result={verificationResult}
        onDismiss={handleDismissToDashboard}
        onScanAnother={handleResetForAnotherScan}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: Nocturne.colors.bg,
  },
  header: {
    marginBottom: 16,
  },
  headerTag: {
    ...Nocturne.typography.caption,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  title: {
    ...Nocturne.typography.title1,
    marginBottom: 4,
  },
  description: {
    ...Nocturne.typography.body,
    fontSize: 13,
    lineHeight: 18,
    color: Nocturne.colors.textMuted,
  },
  text: {
    color: Nocturne.colors.textPrimary,
    fontSize: 14,
  },
  modeContainer: {
    flexDirection: "row",
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.md,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: Nocturne.radii.sm,
  },
  modeButtonActive: {
    backgroundColor: Nocturne.colors.primary,
  },
  modeText: {
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  modeTextActive: {
    color: Nocturne.colors.textInverse,
    fontWeight: "800",
  },
  inputContainer: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  inputLabel: {
    ...Nocturne.typography.caption,
    fontSize: 10,
  },
  clearRouteText: {
    fontSize: 10,
    fontWeight: "800",
    color: Nocturne.colors.primary,
    letterSpacing: 0.5,
  },
  input: {
    paddingHorizontal: 16,
    height: 48,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.surface,
    color: Nocturne.colors.textPrimary,
    fontSize: 14,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  inputLocked: {
    borderColor: Nocturne.colors.primary,
    color: Nocturne.colors.primary,
  },
  routeHint: {
    fontSize: 11,
    color: Nocturne.colors.success,
    marginTop: 4,
    fontWeight: "500",
  },
  scannerSection: {
    flex: 1,
  },
  cameraContainer: {
    height: 310,
    overflow: "hidden",
    borderRadius: Nocturne.radii.lg,
    position: "relative",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    backgroundColor: "#000",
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
    width: 28,
    height: 28,
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderColor: Nocturne.colors.primary,
    borderTopLeftRadius: 6,
  },
  cornerTopRight: {
    position: "absolute",
    width: 28,
    height: 28,
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderColor: Nocturne.colors.primary,
    borderTopRightRadius: 6,
  },
  cornerBottomLeft: {
    position: "absolute",
    width: 28,
    height: 28,
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderColor: Nocturne.colors.primary,
    borderBottomLeftRadius: 6,
  },
  cornerBottomRight: {
    position: "absolute",
    width: 28,
    height: 28,
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderColor: Nocturne.colors.primary,
    borderBottomRightRadius: 6,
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
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  scannedBox: {
    alignItems: "center",
    gap: 10,
  },
  rescanBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  rescanBtnText: {
    color: Nocturne.colors.primary,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  pinSection: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  pinLabel: {
    ...Nocturne.typography.caption,
    textAlign: "center",
    marginBottom: 10,
  },
  pinInput: {
    backgroundColor: Nocturne.colors.bg,
    borderWidth: 1.5,
    borderColor: Nocturne.colors.primary,
    borderRadius: Nocturne.radii.md,
    height: 64,
    fontSize: 32,
    fontWeight: "800",
    color: Nocturne.colors.primary,
    textAlign: "center",
    letterSpacing: 10,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    marginBottom: 12,
  },
  pinHint: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    lineHeight: 16,
    marginBottom: 20,
    textAlign: "center",
  },
  button: {
    height: 50,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  secondaryButton: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  secondaryButtonText: {
    color: Nocturne.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  permissionCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.xl,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    width: "100%",
  },
  permissionEmoji: {
    fontSize: 40,
    marginBottom: 12,
  },
  permissionTitle: {
    ...Nocturne.typography.title2,
    marginBottom: 8,
    textAlign: "center",
  },
  permissionDescription: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
  },
});