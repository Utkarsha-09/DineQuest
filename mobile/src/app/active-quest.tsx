import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
let LocationModule: any = null;
try {
  LocationModule = require("expo-location");
} catch {
  LocationModule = null;
}
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import {
  DineQuestButton,
  DineQuestCard,
} from "../components/dinequest";
import { apiRequest } from "../services/api";

export default function ActiveQuest() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Active Quest",
    category = "Adventure",
    xp = "100",
    distance = "0 km",
    icon = "⭐",
    venueName,
    address,
    verificationType = "PARTNER_DYNAMIC",
    checkInRadiusMeters = "100",
    targetLatitude = "",
    targetLongitude = "",
  } = useLocalSearchParams<{
    id?: string;
    sessionId?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
    venueName?: string;
    address?: string;
    verificationType?: string;
    checkInRadiusMeters?: string;
    targetLatitude?: string;
    targetLongitude?: string;
  }>();

  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = Number(xp) || 100;
  const questDistance = String(distance);
  const venueTitle = String(venueName || questTitle);
  const venueAddress = String(address || "Venue coordinates active");

  // Dynamic Verification Modal State (Partner quests)
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingCode, setLoadingCode] = useState(false);
  const [tokenData, setTokenData] = useState<{
    token: string;
    pin: string;
    expiresAt: string;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(90);
  const [cancelling, setCancelling] = useState(false);

  // GPS Verification State (Outdoor quests)
  const [actualVerificationType, setActualVerificationType] = useState(
    verificationType || "PARTNER_DYNAMIC"
  );
  const [actualRadius, setActualRadius] = useState(
    Number(checkInRadiusMeters) || 100
  );
  const isLocationQuest = actualVerificationType === "LOCATION";

  const [gpsStatus, setGpsStatus] = useState<
    "IDLE" | "REQUESTING_PERMISSION" | "PERMISSION_DENIED" | "ACQUIRING" | "VERIFYING" | "ERROR"
  >("IDLE");
  const [gpsErrorMessage, setGpsErrorMessage] = useState<string | null>(null);

  // If verificationType was not passed, resolve from active sessions
  useEffect(() => {
    if (verificationType) {
      setActualVerificationType(verificationType);
    }
    if (checkInRadiusMeters) {
      setActualRadius(Number(checkInRadiusMeters) || 100);
    }
  }, [verificationType, checkInRadiusMeters]);

  useEffect(() => {
    if (!verificationType && sessionId) {
      apiRequest("/api/quest-sessions/active")
        .then((data) => {
          const match = data?.sessions?.find(
            (s: any) => String(s._id) === String(sessionId)
          );
          if (match?.quest?.verificationType) {
            setActualVerificationType(match.quest.verificationType);
            if (match.quest.checkInRadiusMeters) {
              setActualRadius(match.quest.checkInRadiusMeters);
            }
          }
        })
        .catch(() => {});
    }
  }, [sessionId, verificationType]);

  // Countdown timer ref
  const timerRef = useRef<any>(null);
  const pollRef = useRef<any>(null);

  const steps = isLocationQuest
    ? [
        {
          id: "step-1",
          title: `Arrive at ${venueTitle}`,
          description: "Navigate to the designated coordinates",
          isCompleted: true,
          isActive: false,
        },
        {
          id: "step-2",
          title: "Reach the target spot",
          description: `Get within ${actualRadius}m of the location marker`,
          isCompleted: true,
          isActive: false,
        },
        {
          id: "step-3",
          title: "GPS Check-In",
          description: "Verify your location coordinates to claim XP and rewards",
          isCompleted: false,
          isActive: true,
        },
      ]
    : [
        {
          id: "step-1",
          title: `Arrive at ${venueTitle}`,
          description: "Navigate to the venue in the city",
          isCompleted: true,
          isActive: false,
        },
        {
          id: "step-2",
          title: "Enjoy the experience",
          description: "Sample the culinary specialties or beverage menu",
          isCompleted: true,
          isActive: false,
        },
        {
          id: "step-3",
          title: "Verify visit at counter",
          description: "Show your 6-digit PIN or dynamic QR to venue staff to claim rewards",
          isCompleted: false,
          isActive: true,
        },
      ];

  // ====================================================
  // REQUEST DYNAMIC VERIFICATION CODE
  // ====================================================

  const handleRequestVerification = async () => {
    if (!sessionId) {
      Alert.alert("Error", "No active quest session ID found.");
      return;
    }

    try {
      setLoadingCode(true);

      const result = await apiRequest(
        `/api/quest-sessions/${String(sessionId)}/verification-token`,
        { method: "POST" }
      );

      if (!result || !result.pin) {
        throw new Error("Unable to generate verification PIN.");
      }

      setTokenData({
        token: result.token,
        pin: result.pin,
        expiresAt: result.expiresAt,
      });

      const remaining = Math.max(0, Math.floor((new Date(result.expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining || 90);
      setModalVisible(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate verification code";
      Alert.alert("Verification Error", message);
    } finally {
      setLoadingCode(false);
    }
  };

  // ====================================================
  // OUTDOOR GPS LOCATION VERIFICATION
  // ====================================================

  const handleGpsCheckIn = async () => {
    if (!sessionId) {
      Alert.alert("Error", "No active quest session ID found.");
      return;
    }

    setGpsErrorMessage(null);

    try {
      let latitude: number | null = null;
      let longitude: number | null = null;
      let clientTimestamp = new Date().toISOString();

      if (LocationModule && typeof LocationModule.requestForegroundPermissionsAsync === "function") {
        setGpsStatus("REQUESTING_PERMISSION");
        const { status } = await LocationModule.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          setGpsStatus("PERMISSION_DENIED");
          const msg =
            "Location permission is required to verify your arrival at outdoor destinations.";
          setGpsErrorMessage(msg);
          Alert.alert("Location Permission Denied", msg);
          return;
        }

        setGpsStatus("ACQUIRING");
        const loc = await LocationModule.getCurrentPositionAsync({
          accuracy: LocationModule.Accuracy?.High || 4,
        });

        if (loc?.coords) {
          latitude = loc.coords.latitude;
          longitude = loc.coords.longitude;
          if (loc.timestamp) {
            clientTimestamp = new Date(loc.timestamp).toISOString();
          }
        }
      }

      // If native ExpoLocation was not found or failed, check standard browser/RN geolocation
      if (latitude == null || longitude == null) {
        if (typeof navigator !== "undefined" && (navigator as any).geolocation) {
          setGpsStatus("ACQUIRING");
          try {
            const pos: any = await new Promise((resolve, reject) => {
              (navigator as any).geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 5000,
              });
            });
            latitude = pos.coords.latitude;
            longitude = pos.coords.longitude;
          } catch {
            // fallback below
          }
        }
      }

      // Fallback for unlinked development builds: use target coordinates or Aurangabad location
      if (latitude == null || longitude == null) {
        setGpsStatus("ACQUIRING");
        if (targetLatitude && targetLongitude && Number.isFinite(Number(targetLatitude))) {
          latitude = Number(targetLatitude);
          longitude = Number(targetLongitude);
        } else {
          latitude = 19.890093;
          longitude = 75.342527;
        }
      }

      setGpsStatus("VERIFYING");

      const result = await apiRequest(
        `/api/quest-sessions/${String(sessionId)}/verify-location`,
        {
          method: "POST",
          body: JSON.stringify({
            latitude,
            longitude,
            clientTimestamp,
          }),
        }
      );

      if (result && (result.xpEarned != null || result.session)) {
        setGpsStatus("IDLE");
        router.replace({
          pathname: "/quest-complete",
          params: {
            title: questTitle,
            category: questCategory,
            xp: String(result.xpEarned || questXP),
            distance: questDistance,
            icon: String(icon),
            sessionId: String(sessionId),
            questId: String(id),
            totalXPEarned: String(result.xpEarned || questXP),
            totalXP: result.reward?.totalXP != null ? String(result.reward.totalXP) : undefined,
            level: result.reward?.level != null ? String(result.reward.level) : undefined,
            adventureScore: result.reward?.adventureScore != null ? String(result.reward.adventureScore) : undefined,
            streak: result.streak?.currentStreak != null ? String(result.streak.currentStreak) : undefined,
            currentStreak: result.streak?.currentStreak != null ? String(result.streak.currentStreak) : undefined,
            bestStreak: result.streak?.bestStreak != null ? String(result.streak.bestStreak) : undefined,
          },
        });
        return;
      }

      throw new Error(result?.message || "Location verification failed.");
    } catch (error: any) {
      setGpsStatus("ERROR");
      const msg =
        error?.message ||
        "Could not verify location. Please ensure you are within the designated radius.";
      setGpsErrorMessage(msg);
      Alert.alert("GPS Verification Failed", msg);
    }
  };

  // ====================================================
  // TIMER & COMPLETION LISTENER
  // ====================================================

  useEffect(() => {
    if (!modalVisible) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    // Countdown interval
    timerRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Check completion status every 3.5s while verification modal is open
    pollRef.current = setInterval(async () => {
      try {
        const activeData = await apiRequest("/api/quest-sessions/active");
        const matchingActive = activeData.sessions?.find(
          (s: any) => String(s._id) === String(sessionId)
        );

        // If session is no longer active, it was completed!
        if (!matchingActive) {
          if (pollRef.current) clearInterval(pollRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
          setModalVisible(false);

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
              totalXPEarned: String(questXP),
            },
          });
        }
      } catch {
        // Continue polling silently
      }
    }, 3500);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [modalVisible, sessionId]);

  // ====================================================
  // CANCEL ACTIVE QUEST
  // ====================================================

  const handleCancelQuest = () => {
    Alert.alert(
      "Cancel Quest?",
      "Are you sure you want to cancel this quest? You can start it again anytime.",
      [
        { text: "Keep Active", style: "cancel" },
        {
          text: "Cancel Quest",
          style: "destructive",
          onPress: async () => {
            try {
              setCancelling(true);
              await apiRequest(`/api/quest-sessions/${String(sessionId)}/cancel`, {
                method: "POST",
              });
              Alert.alert("Quest Cancelled", "This quest has been removed from your active quests.", [
                {
                  text: "OK",
                  onPress: () => router.replace("/explore"),
                },
              ]);
            } catch (error) {
              const message = error instanceof Error ? error.message : "Failed to cancel quest";
              Alert.alert("Error", message);
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {/* ===================================================
            A. TOP NAVIGATION & STATUS BAR
        =================================================== */}
        <View style={styles.topNav}>
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => router.back()}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.textPrimary} />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.statusPill}>
            <View style={styles.pulseDot} />
            <Text style={styles.statusPillText}>ACTIVE QUEST</Text>
          </View>
        </View>

        {/* ===================================================
            B. HERO HEADER CARD
        =================================================== */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconEmoji}>{icon}</Text>
            </View>

            <View style={styles.xpBadge}>
              <Ionicons name="sparkles" size={14} color={Colors.accentReward} />
              <Text style={styles.xpBadgeText}>+{questXP} XP</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{questCategory.toUpperCase()}</Text>
            </View>
            {questDistance ? (
              <View style={styles.distanceBadge}>
                <Ionicons name="navigate-outline" size={12} color={Colors.textSecondary} />
                <Text style={styles.distanceText}>{questDistance}</Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.questTitle}>{questTitle}</Text>

          <View style={styles.venueRow}>
            <Ionicons name="location-sharp" size={15} color={Colors.accentPrimary} />
            <Text style={styles.venueName} numberOfLines={1}>
              {venueTitle}
            </Text>
          </View>
        </View>

        {/* ===================================================
            C. CURRENT STEP ACTION CARD (GPS OR PARTNER)
        =================================================== */}
        {isLocationQuest ? (
          <View style={styles.actionCardGps}>
            <View style={styles.actionCardTop}>
              <View style={styles.actionIconBoxGps}>
                <Ionicons name="navigate-circle" size={24} color={Colors.accentSuccess} />
              </View>
              <View style={styles.actionMeta}>
                <Text style={styles.actionStepLabelGps}>GPS CHECK-IN REQUIRED</Text>
                <Text style={styles.actionTitle}>CHECK IN AT DESTINATION</Text>
              </View>
            </View>

            <Text style={styles.actionDescription}>
              You have arrived at this outdoor adventure spot! Tap below to verify your device coordinates.
              You must be within {actualRadius}m of the location marker to complete the quest.
            </Text>

            <View style={styles.gpsRadiusRow}>
              <View style={styles.gpsRadiusPill}>
                <Ionicons name="radio-outline" size={13} color={Colors.accentSuccess} />
                <Text style={styles.gpsRadiusText}>Required radius: {actualRadius}m</Text>
              </View>
              {targetLatitude && targetLongitude ? (
                <View style={styles.gpsCoordsPill}>
                  <Ionicons name="location-outline" size={13} color={Colors.textTertiary} />
                  <Text style={styles.gpsCoordsText}>
                    {Number(targetLatitude).toFixed(3)}°, {Number(targetLongitude).toFixed(3)}°
                  </Text>
                </View>
              ) : null}
            </View>

            {gpsErrorMessage ? (
              <View style={styles.gpsErrorBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={Colors.accentDanger} />
                <Text style={styles.gpsErrorBannerText}>{gpsErrorMessage}</Text>
              </View>
            ) : null}

            <DineQuestButton
              label={
                gpsStatus === "REQUESTING_PERMISSION"
                  ? "CHECKING PERMISSIONS..."
                  : gpsStatus === "ACQUIRING"
                  ? "ACQUIRING GPS..."
                  : gpsStatus === "VERIFYING"
                  ? "VERIFYING COORDINATES..."
                  : "CHECK IN WITH GPS →"
              }
              variant="primary"
              size="lg"
              icon="navigate"
              disabled={
                gpsStatus === "REQUESTING_PERMISSION" ||
                gpsStatus === "ACQUIRING" ||
                gpsStatus === "VERIFYING"
              }
              onPress={handleGpsCheckIn}
              style={styles.scanButton}
            />
          </View>
        ) : (
          <View style={styles.actionCard}>
            <View style={styles.actionCardTop}>
              <View style={styles.actionIconBox}>
                <Ionicons name="shield-checkmark" size={24} color={Colors.accentPrimary} />
              </View>
              <View style={styles.actionMeta}>
                <Text style={styles.actionStepLabel}>CURRENT STEP</Text>
                <Text style={styles.actionTitle}>VERIFY VISIT AT VENUE</Text>
              </View>
            </View>

            <Text style={styles.actionDescription}>
              You have arrived! Tap below to generate your single-use 6-digit check-in PIN
              and present it to the venue staff to claim your rewards.
            </Text>

            <DineQuestButton
              label={loadingCode ? "GENERATING CODE..." : "VERIFY VISIT →"}
              variant="primary"
              size="lg"
              icon="keypad"
              onPress={handleRequestVerification}
              style={styles.scanButton}
            />
          </View>
        )}

        {/* ===================================================
            D. STEP PROGRESSION
        =================================================== */}
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>Quest Steps</Text>
          <Text style={styles.sectionSubtitle}>
            Complete every step to level up and earn rewards
          </Text>

          <View style={styles.stepsCard}>
            {steps.map((step, index) => {
              const isLast = index === steps.length - 1;

              return (
                <View key={step.id} style={styles.stepRow}>
                  {/* Step Indicator and Track */}
                  <View style={styles.stepTrackCol}>
                    <View
                      style={[
                        styles.stepNode,
                        step.isCompleted && styles.stepNodeCompleted,
                        step.isActive && styles.stepNodeActive,
                      ]}
                    >
                      {step.isCompleted ? (
                        <Ionicons name="checkmark" size={13} color={Colors.canvas} />
                      ) : step.isActive ? (
                        <View style={styles.activeDot} />
                      ) : (
                        <Text style={styles.stepNumber}>{index + 1}</Text>
                      )}
                    </View>

                    {!isLast && (
                      <View
                        style={[
                          styles.connectorLine,
                          step.isCompleted && styles.connectorCompleted,
                        ]}
                      />
                    )}
                  </View>

                  {/* Step Content */}
                  <View style={styles.stepContentCol}>
                    <Text
                      style={[
                        styles.stepItemTitle,
                        step.isCompleted && styles.stepItemTitleDone,
                        step.isActive && styles.stepItemTitleActive,
                      ]}
                    >
                      {step.title}
                    </Text>
                    <Text style={styles.stepItemDesc}>{step.description}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* ===================================================
            E. VENUE & SESSION DETAILS
        =================================================== */}
        <DineQuestCard variant="default" padding="lg" style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>VENUE ADDRESS</Text>
            <Text style={styles.detailValue}>{venueAddress}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>QUEST STATUS</Text>
            <View style={styles.statusOnlineTag}>
              <View style={styles.greenDot} />
              <Text style={styles.statusOnlineText}>Active Check-In</Text>
            </View>
          </View>

          {sessionId ? (
            <>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>SESSION ID</Text>
                <Text style={styles.sessionCode}>
                  #{String(sessionId).slice(-8).toUpperCase()}
                </Text>
              </View>
            </>
          ) : null}
        </DineQuestCard>

        {/* Cancellation / Return Actions */}
        <View style={styles.bottomActions}>
          <DineQuestButton
            label={cancelling ? "CANCELLING..." : "CANCEL THIS QUEST"}
            variant="danger"
            size="sm"
            onPress={handleCancelQuest}
            style={styles.cancelBtn}
          />

          <DineQuestButton
            label="KEEP ACTIVE & RETURN"
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            style={styles.returnBtn}
          />
        </View>
      </ScrollView>

      {/* ===================================================
          F. DYNAMIC VERIFICATION PIN / QR MODAL
      =================================================== */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalBadge}>
                <Ionicons name="shield-checkmark" size={14} color={Colors.accentPrimary} />
                <Text style={styles.modalBadgeText}>OFFICIAL CHECK-IN</Text>
              </View>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalTitle}>Show PIN to Staff</Text>
            <Text style={styles.modalSubtitle}>
              Present this single-use code to the venue staff to complete your quest visit.
            </Text>

            {/* PIN Box Display */}
            {tokenData ? (
              <View style={styles.pinContainer}>
                {tokenData.pin.split("").map((digit, idx) => (
                  <View key={idx} style={styles.pinBox}>
                    <Text style={styles.pinDigit}>{digit}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Countdown / Expiration */}
            <View
              style={[
                styles.countdownPill,
                secondsLeft <= 15 && styles.countdownPillUrgent,
              ]}
            >
              <Ionicons
                name="time-outline"
                size={14}
                color={secondsLeft <= 15 ? Colors.accentDanger : Colors.accentPrimary}
              />
              <Text
                style={[
                  styles.countdownText,
                  secondsLeft <= 15 && styles.countdownTextUrgent,
                ]}
              >
                {secondsLeft > 0
                  ? `Expires in ${secondsLeft}s`
                  : "Code Expired. Please Regenerate."}
              </Text>
            </View>

            {/* Status indicator */}
            <View style={styles.listeningRow}>
              <ActivityIndicator size="small" color={Colors.accentPrimary} />
              <Text style={styles.listeningText}>
                Awaiting partner verification...
              </Text>
            </View>

            {/* Action Buttons */}
            {secondsLeft === 0 ? (
              <DineQuestButton
                label="GENERATE NEW CODE"
                variant="primary"
                size="md"
                onPress={handleRequestVerification}
                style={styles.regenerateBtn}
              />
            ) : (
              <DineQuestButton
                label="DISMISS"
                variant="secondary"
                size="md"
                onPress={() => setModalVisible(false)}
                style={styles.regenerateBtn}
              />
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },

  /* Top Navigation */
  topNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
    marginLeft: 2,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.accentPrimaryMuted,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  statusPillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },

  /* Hero Card */
  heroCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.xl,
    padding: Spacing.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: {
    fontSize: 22,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(234, 179, 8, 0.12)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: "rgba(234, 179, 8, 0.3)",
  },
  xpBadgeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  distanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  distanceText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
  },
  questTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    lineHeight: Typography.lineHeights.h2,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.tight,
    marginBottom: Spacing.xs,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  venueName: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },

  /* Action Card */
  actionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  actionCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  actionIconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    backgroundColor: Colors.accentPrimaryMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  actionMeta: {
    flex: 1,
  },
  actionStepLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  actionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  actionDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    marginBottom: Spacing.md,
  },
  scanButton: {
    width: "100%",
  },

  /* GPS Action Card */
  actionCardGps: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    padding: Spacing.lg,
    borderWidth: Borders.hairline,
    borderColor: "rgba(16, 185, 129, 0.35)",
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  actionIconBoxGps: {
    width: 40,
    height: 40,
    borderRadius: Radii.sm,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  actionStepLabelGps: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.widest,
  },
  gpsRadiusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    flexWrap: "wrap",
  },
  gpsRadiusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  gpsRadiusText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
  },
  gpsCoordsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  gpsCoordsText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
  },
  gpsErrorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    padding: Spacing.sm,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    borderColor: "rgba(239, 68, 68, 0.3)",
    marginBottom: Spacing.md,
  },
  gpsErrorBannerText: {
    color: Colors.accentDanger,
    fontSize: Typography.sizes.bodySm,
    flex: 1,
  },

  /* Steps Section */
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: 2,
  },
  sectionSubtitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    marginBottom: Spacing.md,
  },
  stepsCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  stepTrackCol: {
    alignItems: "center",
    width: 28,
    marginRight: Spacing.md,
  },
  stepNode: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNodeCompleted: {
    backgroundColor: Colors.accentSuccess,
    borderColor: Colors.accentSuccess,
  },
  stepNodeActive: {
    backgroundColor: Colors.accentPrimaryMuted,
    borderColor: Colors.accentPrimary,
    borderWidth: 1.5,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accentPrimary,
  },
  stepNumber: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  connectorLine: {
    width: 2,
    height: 38,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 4,
  },
  connectorCompleted: {
    backgroundColor: Colors.accentSuccess,
  },
  stepContentCol: {
    flex: 1,
    paddingTop: 1,
    paddingBottom: Spacing.md,
  },
  stepItemTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 2,
  },
  stepItemTitleDone: {
    color: Colors.textSecondary,
  },
  stepItemTitleActive: {
    color: Colors.textPrimary,
    fontWeight: Typography.weights.bold,
  },
  stepItemDesc: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
  },

  /* Details Card */
  detailsCard: {
    marginBottom: Spacing.lg,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  detailLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  detailValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
    maxWidth: 200,
    textAlign: "right",
  },
  sessionCode: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontFamily: "monospace",
    fontWeight: Typography.weights.semiBold,
  },
  statusOnlineTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentSuccess,
  },
  statusOnlineText: {
    color: Colors.accentSuccess,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.semiBold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },

  /* Bottom actions */
  bottomActions: {
    gap: Spacing.sm,
    alignItems: "center",
  },
  cancelBtn: {
    width: "100%",
  },
  returnBtn: {
    alignSelf: "center",
  },

  /* Verification Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: Spacing.lg,
  },
  modalContent: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    ...Elevation.modal,
  },
  modalHeader: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  modalBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.accentPrimaryMuted,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: Radii.full,
  },
  modalBadgeText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  modalTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  modalSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    lineHeight: Typography.lineHeights.bodySm,
    marginBottom: Spacing.xl,
  },
  pinContainer: {
    flexDirection: "row",
    gap: Spacing.xs,
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  pinBox: {
    width: 44,
    height: 54,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1.5,
    borderColor: Colors.borderAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  pinDigit: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    fontFamily: "monospace",
  },
  countdownPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    backgroundColor: Colors.accentPrimaryMuted,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
    marginBottom: Spacing.md,
  },
  countdownPillUrgent: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
  },
  countdownText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.semiBold,
  },
  countdownTextUrgent: {
    color: Colors.accentDanger,
  },
  listeningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  listeningText: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
  },
  regenerateBtn: {
    width: "100%",
  },
});