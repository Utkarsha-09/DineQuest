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
import {
  partnerApi,
  PartnerParticipantVerificationResponse,
} from "@/services/partnerApi";
import { BookingVerificationSuccessModal } from "@/components/BookingVerificationSuccessModal";
import { Nocturne } from "@/constants/nocturne";

type ScannerMode = "qr" | "pin";

export default function PartnerBookingScannerScreen() {
  const router = useRouter();
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const { token } = usePartnerAuth();

  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<ScannerMode>("qr");
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pinCode, setPinCode] = useState("");

  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [verificationResult, setVerificationResult] =
    useState<PartnerParticipantVerificationResponse | null>(null);

  // Perform pass verification with payload
  const handleVerify = async (payload: { qrSecret?: string; code?: string }) => {
    if (loading) return;

    if (!token) {
      Alert.alert("Session Expired", "Please sign in again to verify passes.");
      router.replace("/(auth)/login");
      return;
    }

    try {
      setLoading(true);
      const result = await partnerApi.verifyParticipantPass(payload, token);
      setVerificationResult(result);
      setSuccessModalVisible(true);
    } catch (err: any) {
      console.error("Pass verification error:", err);
      let title = "Verification Failed";
      let message = err?.message || "Failed to verify participant pass.";

      if (message.toLowerCase().includes("already verified")) {
        title = "Already Verified";
        message = "This participant pass has already been checked in.";
      } else if (message.toLowerCase().includes("not valid for this venue")) {
        title = "Wrong Venue";
        message = "This pass belongs to a different venue or experience.";
      } else if (message.toLowerCase().includes("expired")) {
        title = "Pass Expired";
        message = "This member pass has expired.";
      } else if (message.toLowerCase().includes("ended")) {
        title = "Slot Ended";
        message = "The scheduled time slot for this booking has ended.";
      }

      Alert.alert(title, message, [
        {
          text: "Try Again",
          onPress: () => {
            setScanned(false);
          },
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Barcode scanned event
  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || loading) return;
    setScanned(true);

    const rawData = data.trim();
    let qrSecret = rawData;

    try {
      const parsed = JSON.parse(rawData);
      if (parsed.qrSecret) qrSecret = parsed.qrSecret;
      else if (parsed.token) qrSecret = parsed.token;
      else if (parsed.code) {
        // Fallback code provided inside QR JSON
        await handleVerify({ code: parsed.code });
        return;
      }
    } catch {
      // Plain text QR token
    }

    await handleVerify({ qrSecret });
  };

  // Manual PIN submission
  const handleManualPinSubmit = async () => {
    if (loading) return;
    const cleanPin = pinCode.trim();
    if (cleanPin.length !== 6) {
      Alert.alert("Incomplete Code", "Please enter the full 6-digit member code.");
      return;
    }
    await handleVerify({ code: cleanPin });
  };

  const handleResetForAnotherScan = () => {
    setSuccessModalVisible(false);
    setVerificationResult(null);
    setScanned(false);
    setPinCode("");
  };

  const handleDismissToDashboard = () => {
    setSuccessModalVisible(false);
    setVerificationResult(null);
    router.replace("/(tabs)");
  };

  const handleViewBooking = (targetBookingId: string) => {
    setSuccessModalVisible(false);
    setVerificationResult(null);
    router.replace({
      pathname: "/bookings/[id]",
      params: { id: targetBookingId },
    });
  };

  // Camera permission states
  if (mode === "qr" && !permission) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="small" color={Nocturne.colors.primary} />
        <Text style={styles.loadingText}>Initializing camera...</Text>
      </SafeAreaView>
    );
  }

  if (mode === "qr" && !permission?.granted) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionEmoji}>📷</Text>
          <Text style={styles.permissionTitle}>Camera Access Required</Text>
          <Text style={styles.permissionDescription}>
            Camera permission is required to scan participant QR passes at your venue.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
            activeOpacity={0.8}
          >
            <Text style={styles.permissionButtonText}>GRANT CAMERA ACCESS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.permissionSecondaryBtn}
            onPress={() => setMode("pin")}
            activeOpacity={0.8}
          >
            <Text style={styles.permissionSecondaryText}>ENTER 6-DIGIT PIN INSTEAD</Text>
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
          <View style={styles.topHeader}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
              activeOpacity={0.7}
            >
              <Text style={styles.backButtonText}>← BACK</Text>
            </TouchableOpacity>
            <Text style={styles.screenTitle}>Member Pass Scanner</Text>
            <Text style={styles.screenSub}>
              Scan member QR or enter 6-digit PIN to mark attendance atomically
            </Text>
            {bookingId ? (
              <Text style={styles.bookingFilterHint}>
                Targeting Booking #{bookingId.slice(-6).toUpperCase()}
              </Text>
            ) : null}
          </View>

          {/* Mode Tabs */}
          <View style={styles.modeContainer}>
            <TouchableOpacity
              style={[styles.modeTab, mode === "qr" && styles.modeTabActive]}
              onPress={() => {
                setMode("qr");
                setScanned(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeTabText, mode === "qr" && styles.modeTabTextActive]}>
                Scan QR Pass
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeTab, mode === "pin" && styles.modeTabActive]}
              onPress={() => setMode("pin")}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeTabText, mode === "pin" && styles.modeTabTextActive]}>
                Enter 6-Digit PIN
              </Text>
            </TouchableOpacity>
          </View>

          {/* QR Camera Scanner Mode */}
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
                <View style={styles.reticle}>
                  <View style={styles.cornerTL} />
                  <View style={styles.cornerTR} />
                  <View style={styles.cornerBL} />
                  <View style={styles.cornerBR} />
                </View>
              </View>

              <View style={styles.statusBox}>
                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator size="small" color={Nocturne.colors.primary} />
                    <Text style={styles.statusText}>
                      Verifying participant pass atomically on backend...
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
                    Position member pass QR within the frame
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* 6-Digit PIN Entry Mode */}
          {mode === "pin" && (
            <View style={styles.pinCard}>
              <Text style={styles.pinLabel}>PARTICIPANT 6-DIGIT PASS CODE</Text>
              <TextInput
                style={styles.pinInput}
                placeholder="000000"
                placeholderTextColor="#44413B"
                value={pinCode}
                onChangeText={(val) => {
                  const digits = val.replace(/[^0-9]/g, "");
                  setPinCode(digits);
                }}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                editable={!loading}
              />
              <Text style={styles.pinHint}>
                Ask the attendee for their 6-digit fallback pass code displayed on their
                ticket.
              </Text>

              <TouchableOpacity
                style={[
                  styles.pinSubmitBtn,
                  (loading || pinCode.length < 6) && styles.pinSubmitBtnDisabled,
                ]}
                onPress={handleManualPinSubmit}
                disabled={loading || pinCode.length < 6}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                ) : (
                  <Text style={styles.pinSubmitBtnText}>VERIFY ATTENDANCE</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Booking Verification Success Modal */}
      <BookingVerificationSuccessModal
        visible={successModalVisible}
        result={verificationResult}
        onDismiss={handleDismissToDashboard}
        onScanAnother={handleResetForAnotherScan}
        onViewBooking={handleViewBooking}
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
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Nocturne.colors.bg,
    padding: 24,
  },
  loadingText: {
    color: Nocturne.colors.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  topHeader: {
    marginBottom: 18,
  },
  backButton: {
    marginBottom: 6,
  },
  backButtonText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: Nocturne.colors.primary,
  },
  screenTitle: {
    ...Nocturne.typography.title1,
    fontSize: 22,
    color: Nocturne.colors.textPrimary,
  },
  screenSub: {
    ...Nocturne.typography.body,
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  bookingFilterHint: {
    fontSize: 11,
    color: Nocturne.colors.primary,
    marginTop: 4,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  modeContainer: {
    flexDirection: "row",
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.md,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: Nocturne.radii.sm,
  },
  modeTabActive: {
    backgroundColor: Nocturne.colors.primary,
  },
  modeTabText: {
    color: Nocturne.colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  modeTabTextActive: {
    color: Nocturne.colors.textInverse,
    fontWeight: "800",
  },
  scannerSection: {
    flex: 1,
  },
  cameraContainer: {
    height: 320,
    borderRadius: Nocturne.radii.lg,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    backgroundColor: "#000",
    marginBottom: 16,
  },
  camera: {
    flex: 1,
  },
  reticle: {
    position: "absolute",
    width: 210,
    height: 210,
    top: "50%",
    left: "50%",
    marginLeft: -105,
    marginTop: -105,
  },
  cornerTL: {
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
  cornerTR: {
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
  cornerBL: {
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
  cornerBR: {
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
    paddingVertical: 10,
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
  pinCard: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 22,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  pinLabel: {
    ...Nocturne.typography.caption,
    textAlign: "center",
    marginBottom: 12,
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
    textAlign: "center",
    lineHeight: 16,
    marginBottom: 20,
    paddingHorizontal: 8,
  },
  pinSubmitBtn: {
    backgroundColor: Nocturne.colors.primary,
    height: 48,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
  },
  pinSubmitBtnDisabled: {
    opacity: 0.4,
  },
  pinSubmitBtnText: {
    color: Nocturne.colors.textInverse,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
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
  permissionButton: {
    backgroundColor: Nocturne.colors.primary,
    height: 48,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    marginBottom: 10,
  },
  permissionButtonText: {
    color: Nocturne.colors.textInverse,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  permissionSecondaryBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    height: 44,
    borderRadius: Nocturne.radii.md,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  permissionSecondaryText: {
    color: Nocturne.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
});
