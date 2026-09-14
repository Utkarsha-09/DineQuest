import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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
  QuestMeta,
} from "../../components/dinequest";

export default function ScanScreen() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Quest Verification",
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
        "Quest Session Error",
        "This quest session is missing. Please start the quest again.",
        [
          {
            text: "Go Back",
            onPress: () => {
              router.back();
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
      console.error("Quest completion error:", error);

      let message = "Unable to verify the quest. Please try again.";

      if (error instanceof Error) {
        message = error.message;
      }

      setVerifying(false);

      Alert.alert("Quest Verification Failed", message, [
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
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.accentPrimary} />
          <Text style={styles.loadingTitle}>INITIALIZING OPTICAL SENSORS</Text>
          <Text style={styles.loadingSubtitle}>
            Calibrating camera feed for QR verification...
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
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.permissionContent}>
          <DineQuestCard variant="accent" padding="lg" style={styles.permissionCard}>
            <View style={styles.permissionIconRing}>
              <Ionicons name="camera" size={38} color={Colors.accentPrimary} />
            </View>

            <Text style={styles.permissionTag}>OPTICAL SENSOR REQUIRED</Text>
            <Text style={styles.permissionHeading}>Enable Camera Access</Text>
            <Text style={styles.permissionDescription}>
              DineQuest requires camera access to optically scan partner QR codes at
              venues and verify your quest completion telemetry.
            </Text>

            <DineQuestButton
              label="GRANT CAMERA ACCESS"
              variant="primary"
              size="lg"
              icon="shield-checkmark"
              onPress={requestPermission}
              style={styles.permissionActionBtn}
            />

            <DineQuestButton
              label="‹ RETURN TO EXPLORE"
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
     3. TACTICAL CAMERA VIEWER & SCANNER
  =================================================== */
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* TOP BAR: RETURN + TACTICAL STATUS + TORCH TOGGLE */}
        <View style={styles.topHudBar}>
          <TouchableOpacity
            style={styles.backTouch}
            activeOpacity={0.75}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            <Text style={styles.backLabel}>RETURN</Text>
          </TouchableOpacity>

          <View style={styles.telemetryStatusPill}>
            <View
              style={[
                styles.telemetryPulseDot,
                verifying ? styles.pulseDotVerifying : undefined,
              ]}
            />
            <Text style={styles.telemetryStatusText}>
              {verifying
                ? "PROCESSING"
                : cameraReady
                ? "OPTICAL SENSORS ACTIVE"
                : "WARMING UP"}
            </Text>
          </View>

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

        {/* ACTIVE MISSION SUMMARY CARD */}
        {hasActiveSession ? (
          <DineQuestCard
            variant="default"
            padding="md"
            style={styles.missionSummaryCard}
          >
            <View style={styles.missionCardInner}>
              <View style={styles.questIconBox}>
                <Text style={styles.questIconEmoji}>{icon}</Text>
              </View>

              <View style={styles.questCardMeta}>
                <View style={styles.cardHeaderLine}>
                  <Text style={styles.targetLabel}>TARGET VERIFICATION</Text>
                  <View style={styles.xpTag}>
                    <Ionicons
                      name="flash"
                      size={12}
                      color={Colors.accentReward}
                    />
                    <Text style={styles.xpTagText}>+{questXP} XP</Text>
                  </View>
                </View>

                <Text style={styles.missionCardTitle} numberOfLines={1}>
                  {questTitle}
                </Text>

                <QuestMeta
                  category={questCategory}
                  distance={questDistance}
                  size="sm"
                  style={styles.metaRow}
                />
              </View>
            </View>
          </DineQuestCard>
        ) : (
          <DineQuestCard
            variant="default"
            padding="md"
            style={styles.missionSummaryCard}
          >
            <View style={styles.standbyRow}>
              <Ionicons
                name="information-circle-outline"
                size={22}
                color={Colors.accentPrimary}
              />
              <View style={styles.standbyTextCol}>
                <Text style={styles.standbyTitle}>STANDBY SCANNER MODE</Text>
                <Text style={styles.standbySubtitle}>
                  Select and start a mission first to claim rewards upon scan.
                </Text>
              </View>
            </View>
          </DineQuestCard>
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

            {/* TACTICAL RETICLE CORNERS (ELECTRIC LIME) */}
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            {/* RETICLE CENTER CROSSHAIRS */}
            <View style={styles.crosshairH} />
            <View style={styles.crosshairV} />

            {/* STATUS BADGE IN VIEWFINDER */}
            <View style={styles.reticleStatusBanner}>
              {verifying ? (
                <View style={styles.verifyingRow}>
                  <ActivityIndicator
                    size="small"
                    color={Colors.accentPrimary}
                  />
                  <Text style={styles.reticleBannerText}>
                    VERIFYING TELEMETRY...
                  </Text>
                </View>
              ) : (
                <Text style={styles.reticleBannerText}>
                  {cameraReady
                    ? scanned
                      ? "TRANSMISSION PAUSED"
                      : "ALIGN QR CODE WITHIN FRAME"
                    : "STARTING OPTICAL FEED..."}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* BOTTOM HUD FOOTER & SECURITY BADGE */}
        <View style={styles.footerSection}>
          <Text style={styles.instructionPrompt}>
            Aim your optical scanner at the official DineQuest QR code displayed at
            the partner venue.
          </Text>

          <View style={styles.securitySeal}>
            <Ionicons
              name="shield-checkmark"
              size={14}
              color={Colors.accentPrimary}
            />
            <Text style={styles.securitySealText}>
              Authoritative server-side verification enabled
            </Text>
          </View>

          <Text style={styles.securityNotice}>
            Telemetry is validated securely against the DineQuest verification engine.
          </Text>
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
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.md,
  },

  /* ---------------------------------------------------
     TOP HUD BAR
  --------------------------------------------------- */
  topHudBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
    height: 44,
  },
  backTouch: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  backLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginLeft: 2,
  },
  telemetryStatusPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceInteractive,
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  telemetryPulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  pulseDotVerifying: {
    backgroundColor: Colors.accentReward,
  },
  telemetryStatusText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  torchButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  torchButtonActive: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },

  /* ---------------------------------------------------
     MISSION SUMMARY CARD
  --------------------------------------------------- */
  missionSummaryCard: {
    marginBottom: Spacing.md,
  },
  missionCardInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  questIconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  questIconEmoji: {
    fontSize: 24,
  },
  questCardMeta: {
    flex: 1,
  },
  cardHeaderLine: {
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
  xpTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
    gap: 3,
  },
  xpTagText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wide,
  },
  missionCardTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    marginBottom: 3,
  },
  metaRow: {
    marginTop: 1,
  },

  /* STANDBY FALLBACK */
  standbyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  standbyTextCol: {
    flex: 1,
  },
  standbyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginBottom: 2,
  },
  standbySubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* ---------------------------------------------------
     CAMERA VIEWPORT & RETICLE
  --------------------------------------------------- */
  viewportContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: Spacing.xs,
  },
  scannerFrame: {
    width: 270,
    height: 270,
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

  /* TACTICAL RETICLE CORNERS */
  corner: {
    position: "absolute",
    width: 34,
    height: 34,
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

  /* CROSSHAIR WATERMARKS */
  crosshairH: {
    position: "absolute",
    top: "50%",
    left: "42%",
    width: "16%",
    height: 1,
    backgroundColor: "rgba(212, 255, 0, 0.3)",
    zIndex: 9,
  },
  crosshairV: {
    position: "absolute",
    top: "42%",
    left: "50%",
    width: 1,
    height: "16%",
    backgroundColor: "rgba(212, 255, 0, 0.3)",
    zIndex: 9,
  },

  /* RETICLE STATUS BANNER */
  reticleStatusBanner: {
    position: "absolute",
    bottom: 18,
    left: 14,
    right: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceScrim,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    zIndex: 10,
  },
  verifyingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  reticleBannerText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },

  /* ---------------------------------------------------
     FOOTER SECTION & SECURITY BADGE
  --------------------------------------------------- */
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
    backgroundColor: Colors.surfaceInteractive,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    gap: Spacing.xs,
  },
  securitySealText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  securityNotice: {
    color: Colors.textTertiary,
    textAlign: "center",
    fontSize: Typography.sizes.micro,
    marginTop: Spacing.xs,
  },

  /* ---------------------------------------------------
     PERMISSION & LOADING STATES
  --------------------------------------------------- */
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  loadingTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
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
    borderRadius: Radii.full,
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
    fontWeight: Typography.weights.black,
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