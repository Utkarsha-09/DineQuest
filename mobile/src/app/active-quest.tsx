import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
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
  QuestMeta,
} from "../components/dinequest";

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
  }>();

  const questTitle = String(title);
  const questCategory = String(category);
  const questXP = Number(xp) || 100;
  const questDistance = String(distance);
  const venueTitle = String(venueName || questTitle);
  const venueAddress = String(address || "Venue coordinates active");

  const steps = [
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
      description: "Sample the food, drinks, or ambiance",
      isCompleted: true,
      isActive: false,
    },
    {
      id: "step-3",
      title: "Scan QR code to check in",
      description: "Locate the official DineQuest QR code to claim your rewards",
      isCompleted: false,
      isActive: true,
    },
  ];

  const handleOpenScanner = () => {
    router.push({
      pathname: "/scan",
      params: {
        id: String(id),
        sessionId: String(sessionId),
        title: questTitle,
        category: questCategory,
        xp: String(questXP),
        distance: questDistance,
        icon: String(icon),
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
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
            <Text style={styles.statusPillText}>YOUR QUEST</Text>
          </View>
        </View>

        {/* ===================================================
            B. QUEST CARD
        =================================================== */}
        <View style={styles.questCard}>
          <View style={styles.questCardHeader}>
            <View style={styles.iconBox}>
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
            C. CURRENT STEP ACTION CARD
        =================================================== */}
        <View style={styles.actionCard}>
          <View style={styles.actionCardTop}>
            <View style={styles.actionIconBox}>
              <Ionicons name="qr-code" size={24} color={Colors.accentPrimary} />
            </View>
            <View style={styles.actionMeta}>
              <Text style={styles.actionStepLabel}>CURRENT STEP</Text>
              <Text style={styles.actionTitle}>SCAN QR CODE AT VENUE</Text>
            </View>
          </View>

          <Text style={styles.actionDescription}>
            You have arrived! Locate the official DineQuest QR code displayed at the
            counter, table, or reception to complete your check-in.
          </Text>

          <DineQuestButton
            label="SCAN QUEST →"
            variant="primary"
            size="lg"
            icon="qr-code"
            onPress={handleOpenScanner}
            style={styles.scanButton}
          />
        </View>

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

        {/* Secondary Navigation */}
        <DineQuestButton
          label="KEEP QUEST ACTIVE & RETURN"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
          style={styles.returnBtn}
        />
      </ScrollView>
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
    paddingBottom: Spacing.huge,
  },

  /* Top Navigation */
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.lg,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
    gap: 2,
  },
  backText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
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

  /* Quest Card */
  questCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  questCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: Radii.lg,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  iconEmoji: {
    fontSize: 26,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xxs,
    backgroundColor: Colors.accentRewardMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderReward,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.full,
  },
  xpBadgeText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.bold,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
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
    letterSpacing: Typography.letterSpacing.snug,
    marginBottom: Spacing.xs,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  venueName: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },

  /* Current Step Hero Card */
  actionCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: "rgba(207, 255, 63, 0.3)",
    padding: Spacing.xl,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  actionCardTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  actionIconBox: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Colors.accentPrimaryMuted,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  actionMeta: {
    flex: 1,
  },
  actionStepLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: 2,
  },
  actionTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  actionDescription: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.body,
    lineHeight: Typography.lineHeights.body,
    marginBottom: Spacing.lg,
  },
  scanButton: {
    width: "100%",
  },

  /* Step Progression */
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
  returnBtn: {
    alignSelf: "center",
    marginTop: Spacing.xs,
  },
});