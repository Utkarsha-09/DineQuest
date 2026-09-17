import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../../services/api";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../../constants/tokens";
import {
  DineQuestButton,
  DineQuestCard,
  DineQuestTransitionLoader,
} from "../../components/dinequest";
import { useScreenTransition } from "../../hooks/useScreenTransition";

export default function ScanScreen() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Quest Check-In",
    category = "Adventure",
    xp = "100",
    distance = "0 km",
    icon = "⭐",
  } = useLocalSearchParams<{
    id?: string;
    sessionId?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
  }>();

  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [torch, setTorch] = useState(false);
  const showLoader = useScreenTransition(600);

  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = Number(xp) || 100;
  const questDistance = String(distance);
  const hasActiveSession = Boolean(id && sessionId);

  const handleBarcodeScanned = async ({
    data,
    type,
  }: BarcodeScanningResult) => {
    if (scanned || verifying) {
      return;
    }

    if (type !== "qr") {
      return;
    }

    if (!id || !sessionId) {
      setScanned(true);

      Alert.alert(
        "Active Quest Required",
        "Please select and start a quest before scanning the QR code.",
        [
          {
            text: "Go to Explore",
            onPress: () => {
              router.push("/explore");
            },
          },
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => {
              setScanned(false);
            },
          },
        ]
      );

      return;
    }

    try {
      setScanned(true);
      setVerifying(true);

      console.log("QR scanned:", data);
      console.log("Quest ID:", id);
      console.log("Session ID:", sessionId);

      const result = await apiRequest(
        `/api/quest-completions/${String(id)}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            qrCode: data,
          }),
        }
      );

      console.log("Quest completion response:", result);

      if (!result) {
        throw new Error("No response received from server.");
      }

      router.replace({
        pathname: "/quest-complete",
        params: {
          title: questTitle,
          category: questCategory,
          xp: String(questXP),
          distance: questDistance,
          icon: String(icon),
          sessionId: String(sessionId),
          questId: String(id),
          totalXP: String(result.reward?.totalXP ?? ""),
          level: String(result.reward?.level ?? ""),
          adventureScore: String(result.reward?.adventureScore ?? ""),
          totalXPEarned: String(result.reward?.totalXPEarned ?? ""),
        },
      });
    } catch (error) {
      console.error("Quest verification error:", error);

      let message = "Unable to verify the check-in. Please make sure you are scanning the official QR code at this venue.";

      if (error instanceof Error) {
        message = error.message;
      }

      setVerifying(false);

      Alert.alert("Couldn't Verify Check-In", message, [
        {
          text: "Try Again",
          onPress: () => {
            setScanned(false);
          },
        },
        {
          text: "Go Back",
          style: "cancel",
          onPress: () => {
            router.back();
          },
        },
      ]);
    }
  };

  /* ===================================================
     1. CAMERA PERMISSION INITIALIZING
  =================================================== */
  if (!permission) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.accentPrimary} />
          <Text style={styles.loadingTitle}>Setting Up Camera</Text>
          <Text style={styles.loadingSubtitle}>
            Preparing scanner for quest check-in...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  /* ===================================================
     2. CAMERA PERMISSION REQUIRED / DENIED
  =================================================== */
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.permissionContent}>
          <DineQuestCard variant="accent" padding="lg" style={styles.permissionCard}>
            <View style={styles.permissionIconRing}>
              <Ionicons name="camera" size={38} color={Colors.accentPrimary} />
            </View>

            <Text style={styles.permissionTag}>CAMERA PERMISSION</Text>
            <Text style={styles.permissionHeading}>Enable Camera Access</Text>
            <Text style={styles.permissionDescription}>
              DineQuest needs camera access to scan QR codes at venues and verify your
              quest check-in.
            </Text>

            <DineQuestButton
              label="ENABLE CAMERA"
              variant="primary"
              size="lg"
              icon="camera"
              onPress={requestPermission}
              style={styles.permissionActionBtn}
            />

            <DineQuestButton
              label="GO BACK"
              variant="ghost"
              size="md"
              onPress={() => router.back()}
              style={styles.permissionBackBtn}
            />
          </DineQuestCard>
        </View>
      </SafeAreaView>
    );
  }

  /* ===================================================
     3. NIGHT LUXE CAMERA VIEWER & SCANNER
  =================================================== */
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {showLoader && (
        <DineQuestTransitionLoader
          visible={showLoader}
          icon="qr-code-outline"
          title="Opening Scanner"
          duration={600}
        />
      )}
      <View style={styles.container}>
        {/* TOP BAR: BACK + TITLE + TORCH TOGGLE */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            <Text style={styles.backLabel}>Back</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>SCAN QUEST</Text>

          <TouchableOpacity
            style={[
              styles.torchButton,
              torch ? styles.torchButtonActive : undefined,
            ]}
            activeOpacity={0.75}
            onPress={() => setTorch((prev) => !prev)}
            accessibilityLabel="Toggle Torch"
          >
            <Ionicons
              name={torch ? "flash" : "flash-outline"}
              size={18}
              color={torch ? Colors.canvas : Colors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        {/* ACTIVE QUEST CONTEXT CARD */}
        {hasActiveSession ? (
          <View style={styles.questSummaryCard}>
            <View style={styles.questSummaryInner}>
              <View style={styles.questIconBox}>
                <Text style={styles.questIconEmoji}>{icon}</Text>
              </View>

              <View style={styles.questMetaCol}>
                <View style={styles.questMetaTop}>
                  <Text style={styles.targetLabel}>ACTIVE QUEST</Text>
                  <View style={styles.xpPill}>
                    <Ionicons name="sparkles" size={11} color={Colors.accentReward} />
                    <Text style={styles.xpText}>+{questXP} XP</Text>
                  </View>
                </View>

                <Text style={styles.questName} numberOfLines={1}>
                  {questTitle}
                </Text>

                <View style={styles.questSubRow}>
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryText}>{questCategory.toUpperCase()}</Text>
                  </View>
                  {questDistance ? (
                    <Text style={styles.questDistance}>{questDistance}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.standbyCard}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color={Colors.accentPrimary}
            />
            <View style={styles.standbyTextCol}>
              <Text style={styles.standbyTitle}>NO ACTIVE QUEST</Text>
              <Text style={styles.standbySubtitle}>
                Select a quest first to earn XP and claim rewards.
              </Text>
            </View>
          </View>
        )}

        {/* CAMERA SCANNER VIEWFINDER */}
        <View style={styles.viewportContainer}>
          <View style={styles.scannerFrame}>
            <CameraView
              style={styles.camera}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
              onBarcodeScanned={
                scanned || verifying ? undefined : handleBarcodeScanned
              }
              onCameraReady={() => setCameraReady(true)}
            />

            {/* MINIMAL LIME CORNER RETICLES */}
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            {/* STATUS BANNER IN VIEWFINDER */}
            <View style={styles.reticleBanner}>
              {verifying ? (
                <View style={styles.verifyingRow}>
                  <ActivityIndicator size="small" color={Colors.accentPrimary} />
                  <Text style={styles.bannerText}>Verifying check-in...</Text>
                </View>
              ) : (
                <Text style={styles.bannerText}>
                  {cameraReady
                    ? scanned
                      ? "Processing scan..."
                      : "Point camera at DineQuest QR code"
                    : "Starting camera..."}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* BOTTOM HELPER SECTION */}
        <View style={styles.footerSection}>
          <Text style={styles.instructionPrompt}>
            Scan the QR code displayed at the venue counter, table, or reception.
          </Text>

          <View style={styles.securitySeal}>
            <Ionicons
              name="shield-checkmark"
              size={13}
              color={Colors.accentPrimary}
            />
            <Text style={styles.securitySealText}>
              Verified DineQuest Check-In
            </Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  container: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },

  /* Top Navigation Bar */
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    height: 44,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
    gap: 2,
  },
  backLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  torchButton: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  torchButtonActive: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },

  /* Active Quest Summary Card */
  questSummaryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    ...Elevation.card,
  },
  questSummaryInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  questIconBox: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  questIconEmoji: {
    fontSize: 22,
  },
  questMetaCol: {
    flex: 1,
  },
  questMetaTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  targetLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  xpPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  questName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    marginBottom: 4,
  },
  questSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  questDistance: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
  },

  /* Standby Card */
  standbyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  standbyTextCol: {
    flex: 1,
  },
  standbyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginBottom: 2,
  },
  standbySubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
  },

  /* Camera Viewport */
  viewportContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: Spacing.xs,
  },
  scannerFrame: {
    width: 280,
    height: 280,
    borderRadius: Radii.xl,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    overflow: "hidden",
    position: "relative",
    ...Elevation.card,
  },
  camera: {
    width: "100%",
    height: "100%",
  },

  /* Lime Corner Reticles */
  corner: {
    position: "absolute",
    width: 32,
    height: 32,
    borderColor: Colors.accentPrimary,
    zIndex: 10,
  },
  topLeft: {
    top: 14,
    left: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: Radii.sm,
  },
  topRight: {
    top: 14,
    right: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: Radii.sm,
  },
  bottomLeft: {
    bottom: 14,
    left: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: Radii.sm,
  },
  bottomRight: {
    bottom: 14,
    right: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: Radii.sm,
  },

  /* Viewfinder Status Banner */
  reticleBanner: {
    position: "absolute",
    bottom: 16,
    left: 14,
    right: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(11, 11, 10, 0.85)",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    zIndex: 10,
  },
  verifyingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  bannerText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },

  /* Footer Section */
  footerSection: {
    alignItems: "center",
    paddingTop: Spacing.sm,
  },
  instructionPrompt: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    lineHeight: Typography.lineHeights.bodySm,
    marginBottom: Spacing.sm,
    maxWidth: 300,
  },
  securitySeal: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  securitySealText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
  },

  /* Permission & Loading States */
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  loadingTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.lg,
    marginBottom: Spacing.xs,
  },
  loadingSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
  },
  permissionContent: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionCard: {
    width: "100%",
    alignItems: "center",
  },
  permissionIconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.accentPrimaryMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  permissionTag: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.xs,
  },
  permissionHeading: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  permissionDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.body,
    lineHeight: Typography.lineHeights.body,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  permissionActionBtn: {
    width: "100%",
    marginBottom: Spacing.sm,
  },
  permissionBackBtn: {
    width: "100%",
  },
});