import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
import { DineQuestButton } from "../components/dinequest";

export default function BookingConfirmedScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    bookingId?: string;
    bookingReference?: string;
    activityTitle?: string;
    experienceName?: string;
    bookingDate?: string;
    startTime?: string;
    endTime?: string;
    numberOfMembers?: string;
    totalPrice?: string;
  }>();

  const bookingId = String(params.bookingId || "");
  const bookingReference = String(params.bookingReference || "DQ-BOOKING");
  const activityTitle = String(params.activityTitle || "Bookable Activity");
  const experienceName = String(params.experienceName || "Venue");
  const bookingDate = String(params.bookingDate || "");
  const startTime = String(params.startTime || "");
  const endTime = String(params.endTime || "");
  const numberOfMembers = Number(params.numberOfMembers || 1);
  const totalPrice = Number(params.totalPrice || 0);

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Celebration Hero Badge */}
        <View style={styles.celebrationHero}>
          <View style={styles.celebrationCircle}>
            <Ionicons name="checkmark-done" size={38} color={Colors.textInverse} />
          </View>
          <Text style={styles.eyebrow}>RESERVATION SUCCESSFUL</Text>
          <Text style={styles.mainTitle}>Booking Confirmed!</Text>
          <Text style={styles.mainSubtitle}>
            Your slot has been reserved. Individual member passes are ready.
          </Text>
        </View>

        {/* Reference Number Card */}
        <View style={styles.referenceCard}>
          <Text style={styles.referenceLabel}>BOOKING REFERENCE</Text>
          <Text style={styles.referenceCode}>{bookingReference}</Text>
          <View style={styles.statusPill}>
            <View style={styles.statusDot} />
            <Text style={styles.statusPillText}>CONFIRMED</Text>
          </View>
        </View>

        {/* Details Card */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsSectionTitle}>RESERVATION DETAILS</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Activity</Text>
            <Text style={styles.detailValue}>{activityTitle}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Venue</Text>
            <Text style={styles.detailValue}>{experienceName}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>{bookingDate}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Time Slot</Text>
            <Text style={styles.detailValue}>
              {startTime && endTime ? `${startTime} – ${endTime}` : "Scheduled Slot"}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Party Size</Text>
            <Text style={styles.detailValue}>{numberOfMembers} Members</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>TOTAL AMOUNT</Text>
              <Text style={styles.payBadge}>Pay at Venue</Text>
            </View>
            <Text style={styles.totalAmount}>₹{totalPrice.toLocaleString()}</Text>
          </View>
        </View>

        {/* Instructions Alert Box */}
        <View style={styles.instructionsBox}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.accentPrimary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.instructionsTitle}>Single-Use Member Passes</Text>
            <Text style={styles.instructionsBody}>
              Each participating member has a unique single-use QR pass and 6-digit fallback PIN. Staff will verify attendance at the venue.
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionBlock}>
          <DineQuestButton
            label="VIEW MEMBER PASSES →"
            variant="primary"
            size="lg"
            onPress={() => {
              if (bookingId) {
                router.replace({
                  pathname: "/member-passes" as any,
                  params: { bookingId },
                });
              } else {
                router.replace("/(tabs)/profile");
              }
            }}
          />

          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace("/(tabs)")}
            style={({ pressed }) => [
              styles.secondaryLink,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={styles.secondaryLinkText}>Back to Home</Text>
          </Pressable>
        </View>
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
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.huge,
  },
  celebrationHero: {
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  celebrationCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
    ...Elevation.glowLime,
  },
  eyebrow: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  mainTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.display,
    fontWeight: Typography.weights.bold,
    textAlign: "center",
  },
  mainSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: Spacing.lg,
  },
  referenceCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    alignItems: "center",
    marginBottom: Spacing.lg,
    ...Elevation.card,
  },
  referenceLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  referenceCode: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginVertical: 4,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(207, 255, 63, 0.12)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
    marginTop: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accentPrimary,
  },
  statusPillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.normal,
  },
  detailsCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  detailsSectionTitle: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.md,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.sm,
  },
  detailLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  detailValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  payBadge: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  totalAmount: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.statSm,
    fontWeight: Typography.weights.bold,
  },
  instructionsBox: {
    flexDirection: "row",
    gap: Spacing.md,
    backgroundColor: "rgba(207, 255, 63, 0.06)",
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: "rgba(207, 255, 63, 0.2)",
    marginBottom: Spacing.xxl,
  },
  instructionsTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    marginBottom: 2,
  },
  instructionsBody: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: 16,
  },
  actionBlock: {
    gap: Spacing.md,
  },
  secondaryLink: {
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  secondaryLinkText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
});
