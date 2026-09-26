import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useUser } from "../context/UserContext";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestButton } from "../components/dinequest";
import {
  ActivitySlot,
  createBooking,
  fetchActivitySlots,
} from "../services/booking";

export default function BookActivityScreen() {
  const router = useRouter();
  const { user } = useUser();
  const params = useLocalSearchParams<{
    activityId?: string;
    experienceId?: string;
    experienceName?: string;
    activityTitle?: string;
    category?: string;
    basePrice?: string;
    pricingType?: string;
    minMembers?: string;
    maxMembers?: string;
    slotDurationMinutes?: string;
  }>();

  const activityId = String(params.activityId || "");
  const experienceName = String(params.experienceName || "Venue");
  const activityTitle = String(params.activityTitle || "Bookable Activity");
  const category = String(params.category || "Activity");
  const basePrice = Number(params.basePrice || 0);
  const pricingType = String(params.pricingType || "PER_SLOT");
  const minMembers = Math.max(1, Number(params.minMembers || 1));
  const maxMembers = Math.max(minMembers, Number(params.maxMembers || 10));
  const slotDurationMinutes = Number(params.slotDurationMinutes || 60);

  // 1. Generate 7-day date list
  const dateOptions = useMemo(() => {
    const list = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      const dateStr = `${year}-${month}-${day}`;

      let label = "";
      if (i === 0) label = "Today";
      else if (i === 1) label = "Tomorrow";
      else {
        const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
        const monthName = d.toLocaleDateString("en-US", { month: "short" });
        label = `${weekday}, ${monthName} ${d.getDate()}`;
      }

      list.push({ date: dateStr, label, dayNumber: d.getDate() });
    }
    return list;
  }, []);

  const [selectedDate, setSelectedDate] = useState(dateOptions[0].date);
  const [slots, setSlots] = useState<ActivitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [selectedSlot, setSelectedSlot] = useState<ActivitySlot | null>(null);
  const [slotError, setSlotError] = useState<string | null>(null);

  // 2. Member Count State
  const [memberCount, setMemberCount] = useState<number>(minMembers);

  // 3. Participant Names State
  const [participantNames, setParticipantNames] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Initialize participant names when memberCount changes
  useEffect(() => {
    setParticipantNames((prev) => {
      const updated = [...prev];
      // Participant 1 is lead explorer
      const leadName = user?.name || user?.username || "Lead Explorer";
      updated[0] = leadName;

      for (let i = 1; i < memberCount; i++) {
        if (!updated[i] || updated[i].trim() === "") {
          updated[i] = `Guest ${i + 1}`;
        }
      }
      return updated.slice(0, memberCount);
    });
  }, [memberCount, user?.name, user?.username]);

  // Load slots for selected date
  const loadSlots = useCallback(
    async (targetDate: string) => {
      if (!activityId) return;
      try {
        setLoadingSlots(true);
        setSlotError(null);
        setSelectedSlot(null);

        const res = await fetchActivitySlots(activityId, targetDate);

        if (res && Array.isArray(res.slots)) {
          setSlots(res.slots);
        } else {
          setSlots([]);
        }
      } catch (err: any) {
        console.error("Failed to fetch slots:", err);
        setSlotError(
          err.message || "Unable to check slot availability. Please try again."
        );
        setSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    },
    [activityId]
  );

  useEffect(() => {
    loadSlots(selectedDate);
  }, [selectedDate, loadSlots]);

  // Calculate pricing preview
  const estimatedPrice = useMemo(() => {
    if (pricingType === "PER_PERSON") {
      return basePrice * memberCount;
    }
    if (pricingType === "PER_HOUR") {
      const hours = Math.max(1, slotDurationMinutes / 60);
      return Math.round(basePrice * hours);
    }
    return basePrice;
  }, [basePrice, pricingType, memberCount, slotDurationMinutes]);

  // Handle booking submission
  const handleConfirmBooking = async () => {
    if (!selectedSlot) {
      Alert.alert("Select a Slot", "Please select a time slot to continue.");
      return;
    }

    try {
      setSubmitting(true);

      const participantsPayload = participantNames.map((name, idx) => ({
        displayName: name.trim() || `Member ${idx + 1}`,
        ...(idx === 0 && user?.id ? { registeredUser: user.id } : {}),
      }));

      const res = await createBooking({
        activityId,
        date: selectedDate,
        startTime: selectedSlot.startTime,
        numberOfMembers: memberCount,
        participants: participantsPayload,
        notes: notes.trim() || undefined,
      });

      if (!res || !res.booking) {
        throw new Error("Invalid booking confirmation received from server.");
      }

      // Navigate to confirmation screen
      router.replace({
        pathname: "/booking-confirmed" as any,
        params: {
          bookingId: res.booking._id,
          bookingReference: res.booking.bookingReference,
          activityTitle,
          experienceName,
          bookingDate: res.booking.bookingDate,
          startTime: res.booking.startTime,
          endTime: res.booking.endTime,
          numberOfMembers: String(res.booking.numberOfMembers),
          totalPrice: String(res.booking.totalPrice),
        },
      });
    } catch (err: any) {
      console.error("Booking creation failed:", err);
      if (err.message && err.message.includes("no longer available")) {
        Alert.alert(
          "Slot Unavailable",
          "That slot was just booked. Please choose another time.",
          [
            {
              text: "REFRESH SLOTS",
              onPress: () => loadSlots(selectedDate),
            },
          ]
        );
      } else {
        Alert.alert(
          "Booking Error",
          err.message || "Failed to confirm your booking. Please try again."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
      {/* Top Bar */}
      <View style={styles.topNav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backBtn,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
          <Text style={styles.backBtnText}>ACTIVITIES</Text>
        </Pressable>

        <View style={styles.categoryPill}>
          <Text style={styles.categoryPillText}>{category.toUpperCase()}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.headerBlock}>
            <Text style={styles.venueEyebrow}>{experienceName.toUpperCase()}</Text>
            <Text style={styles.screenTitle}>{activityTitle}</Text>
            <Text style={styles.screenSubtitle}>
              Select your date, time slot, and party size to reserve.
            </Text>
          </View>

          {/* STEP 1: DATE SELECTOR */}
          <View style={styles.stepSection}>
            <View style={styles.stepTitleRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>1</Text>
              </View>
              <Text style={styles.stepTitle}>SELECT DATE</Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.dateStrip}
            >
              {dateOptions.map((opt) => {
                const isSelected = opt.date === selectedDate;
                return (
                  <TouchableOpacity
                    key={opt.date}
                    style={[
                      styles.dateCard,
                      isSelected && styles.dateCardActive,
                    ]}
                    onPress={() => setSelectedDate(opt.date)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.dateCardLabel,
                        isSelected && styles.dateCardLabelActive,
                      ]}
                    >
                      {opt.label.split(",")[0]}
                    </Text>
                    <Text
                      style={[
                        styles.dateCardDay,
                        isSelected && styles.dateCardDayActive,
                      ]}
                    >
                      {opt.dayNumber}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* STEP 2: AVAILABLE SLOTS */}
          <View style={styles.stepSection}>
            <View style={styles.stepTitleRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>2</Text>
              </View>
              <Text style={styles.stepTitle}>SELECT TIME SLOT</Text>
            </View>

            {loadingSlots ? (
              <View style={styles.slotLoadingBox}>
                <ActivityIndicator size="small" color={Colors.accentPrimary} />
                <Text style={styles.slotLoadingText}>Checking live availability...</Text>
              </View>
            ) : slotError ? (
              <View style={styles.slotErrorBox}>
                <Text style={styles.slotErrorText}>{slotError}</Text>
                <TouchableOpacity
                  style={styles.retryBtn}
                  onPress={() => loadSlots(selectedDate)}
                >
                  <Text style={styles.retryBtnText}>RETRY</Text>
                </TouchableOpacity>
              </View>
            ) : slots.length === 0 ? (
              <View style={styles.slotEmptyBox}>
                <Ionicons
                  name="time-outline"
                  size={24}
                  color={Colors.textTertiary}
                />
                <Text style={styles.slotEmptyText}>
                  No slots available for this date.
                </Text>
              </View>
            ) : (
              <View style={styles.slotGrid}>
                {slots.map((slot) => {
                  const isSelected =
                    selectedSlot?.startTime === slot.startTime;
                  const isAvailable = slot.status !== "FULL";

                  return (
                    <TouchableOpacity
                      key={`${slot.startTime}-${slot.endTime}`}
                      style={[
                        styles.slotCard,
                        isSelected && styles.slotCardActive,
                        !isAvailable && styles.slotCardDisabled,
                      ]}
                      disabled={!isAvailable}
                      onPress={() => setSelectedSlot(slot)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.slotHeaderRow}>
                        <Text
                          style={[
                            styles.slotTimeText,
                            isSelected && styles.slotTimeTextActive,
                            !isAvailable && styles.slotTextDisabled,
                          ]}
                        >
                          {slot.startTime} – {slot.endTime}
                        </Text>

                        <View
                          style={[
                            styles.slotStatusBadge,
                            slot.status === "AVAILABLE" && styles.statusBadgeAvailable,
                            slot.status === "LIMITED" && styles.statusBadgeLimited,
                            slot.status === "FULL" && styles.statusBadgeFull,
                          ]}
                        >
                          <Text
                            style={[
                              styles.slotStatusText,
                              slot.status === "AVAILABLE" && styles.statusTextAvailable,
                              slot.status === "LIMITED" && styles.statusTextLimited,
                              slot.status === "FULL" && styles.statusTextFull,
                            ]}
                          >
                            {slot.status === "FULL"
                              ? "FULL"
                              : slot.status === "LIMITED"
                              ? "LIMITED"
                              : "OPEN"}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.slotCapacityRow}>
                        <Ionicons
                          name="people-outline"
                          size={11}
                          color={isAvailable ? Colors.textTertiary : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.slotCapacityText,
                            !isAvailable && styles.slotTextDisabled,
                          ]}
                        >
                          {isAvailable
                            ? `${slot.remainingCapacity} of ${slot.totalCapacity} capacity`
                            : "Fully Booked"}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* STEP 3: NUMBER OF MEMBERS */}
          <View style={styles.stepSection}>
            <View style={styles.stepTitleRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>3</Text>
              </View>
              <Text style={styles.stepTitle}>PARTY SIZE</Text>
            </View>

            <View style={styles.memberStepperCard}>
              <View style={styles.memberStepperInfo}>
                <Text style={styles.memberStepperTitle}>
                  {memberCount} {memberCount === 1 ? "Person" : "Persons"}
                </Text>
                <Text style={styles.memberStepperRange}>
                  Allowed range: {minMembers} to {maxMembers} members
                </Text>
              </View>

              <View style={styles.stepperButtonsRow}>
                <TouchableOpacity
                  style={[
                    styles.stepperBtn,
                    memberCount <= minMembers && styles.stepperBtnDisabled,
                  ]}
                  disabled={memberCount <= minMembers}
                  onPress={() => setMemberCount((prev) => Math.max(minMembers, prev - 1))}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="remove"
                    size={20}
                    color={
                      memberCount <= minMembers
                        ? Colors.textTertiary
                        : Colors.textPrimary
                    }
                  />
                </TouchableOpacity>

                <View style={styles.stepperDisplay}>
                  <Text style={styles.stepperDisplayText}>{memberCount}</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.stepperBtn,
                    memberCount >= maxMembers && styles.stepperBtnDisabled,
                  ]}
                  disabled={memberCount >= maxMembers}
                  onPress={() => setMemberCount((prev) => Math.min(maxMembers, prev + 1))}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="add"
                    size={20}
                    color={
                      memberCount >= maxMembers
                        ? Colors.textTertiary
                        : Colors.textPrimary
                    }
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* STEP 4: PARTICIPANT DETAILS */}
          <View style={styles.stepSection}>
            <View style={styles.stepTitleRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>4</Text>
              </View>
              <Text style={styles.stepTitle}>PARTICIPANT PASS NAMES</Text>
            </View>
            <Text style={styles.participantHelper}>
              Each participant receives an individual scannable pass and fallback PIN.
            </Text>

            <View style={styles.participantsList}>
              {Array.from({ length: memberCount }).map((_, idx) => {
                const isLead = idx === 0;
                return (
                  <View key={`part-input-${idx}`} style={styles.participantInputCard}>
                    <View style={styles.participantBadge}>
                      <Text style={styles.participantBadgeText}>#{idx + 1}</Text>
                    </View>

                    <View style={styles.participantFieldCol}>
                      <Text style={styles.participantRoleLabel}>
                        {isLead ? "LEAD EXPLORER (YOU)" : `PARTICIPANT #${idx + 1}`}
                      </Text>
                      <TextInput
                        style={styles.participantInput}
                        value={participantNames[idx] || ""}
                        onChangeText={(txt) => {
                          const updated = [...participantNames];
                          updated[idx] = txt;
                          setParticipantNames(updated);
                        }}
                        placeholder={`Name for Member ${idx + 1}`}
                        placeholderTextColor={Colors.textTertiary}
                        maxLength={40}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* STEP 5: SPECIAL NOTES (OPTIONAL) */}
          <View style={styles.stepSection}>
            <Text style={styles.stepTitlePlain}>SPECIAL INSTRUCTIONS (OPTIONAL)</Text>
            <TextInput
              style={styles.notesInput}
              value={notes}
              onChangeText={setNotes}
              placeholder="e.g. Bringing equipment, birthday reservation..."
              placeholderTextColor={Colors.textTertiary}
              multiline
              maxLength={200}
            />
          </View>

          {/* BOOKING SUMMARY CARD */}
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>BOOKING SUMMARY</Text>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Activity</Text>
              <Text style={styles.summaryValue}>{activityTitle}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Venue</Text>
              <Text style={styles.summaryValue}>{experienceName}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Date</Text>
              <Text style={styles.summaryValue}>{selectedDate}</Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Time</Text>
              <Text style={styles.summaryValue}>
                {selectedSlot
                  ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                  : "Not Selected"}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Party Size</Text>
              <Text style={styles.summaryValue}>{memberCount} Members</Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRowTotal}>
              <View>
                <Text style={styles.totalLabel}>TOTAL PRICE</Text>
                <Text style={styles.payAtVenueText}>Pay at Venue</Text>
              </View>
              <Text style={styles.totalValue}>₹{estimatedPrice.toLocaleString()}</Text>
            </View>
          </View>

          {/* CONFIRM BUTTON */}
          <View style={styles.actionBlock}>
            <DineQuestButton
              label={submitting ? "CONFIRMING..." : "CONFIRM BOOKING →"}
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={!selectedSlot || submitting}
              onPress={handleConfirmBooking}
            />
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
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  backBtnText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.semiBold,
  },
  categoryPill: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  categoryPillText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  contentContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  headerBlock: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  venueEyebrow: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: 4,
  },
  screenTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  screenSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: 4,
  },
  stepSection: {
    marginBottom: Spacing.xl,
  },
  stepTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  stepNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.extraBold,
  },
  stepTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
  },
  stepTitlePlain: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.sm,
  },
  dateStrip: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  dateCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    alignItems: "center",
    minWidth: 74,
  },
  dateCardActive: {
    backgroundColor: Colors.surfaceElevated,
    borderColor: Colors.accentPrimary,
    borderWidth: Borders.medium,
  },
  dateCardLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
  },
  dateCardLabelActive: {
    color: Colors.accentPrimary,
    fontWeight: Typography.weights.bold,
  },
  dateCardDay: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
    marginTop: 2,
  },
  dateCardDayActive: {
    color: Colors.accentPrimary,
  },
  slotLoadingBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
    justifyContent: "center",
  },
  slotLoadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  slotErrorBox: {
    backgroundColor: Colors.surfaceCard,
    padding: Spacing.md,
    borderRadius: Radii.md,
    alignItems: "center",
  },
  slotErrorText: {
    color: Colors.accentDanger,
    fontSize: Typography.sizes.bodySm,
    textAlign: "center",
  },
  retryBtn: {
    marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.sm,
  },
  retryBtnText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  slotEmptyBox: {
    backgroundColor: Colors.surfaceCard,
    padding: Spacing.lg,
    borderRadius: Radii.md,
    alignItems: "center",
    gap: Spacing.xs,
  },
  slotEmptyText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  slotGrid: {
    gap: Spacing.sm,
  },
  slotCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
  },
  slotCardActive: {
    borderColor: Colors.accentPrimary,
    borderWidth: Borders.medium,
    backgroundColor: Colors.surfaceElevated,
  },
  slotCardDisabled: {
    opacity: 0.45,
    backgroundColor: "#131311",
  },
  slotHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  slotTimeText: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
  },
  slotTimeTextActive: {
    color: Colors.accentPrimary,
  },
  slotTextDisabled: {
    color: Colors.textTertiary,
  },
  slotStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.sm,
  },
  statusBadgeAvailable: {
    backgroundColor: "rgba(207, 255, 63, 0.12)",
  },
  statusBadgeLimited: {
    backgroundColor: "rgba(245, 185, 66, 0.15)",
  },
  statusBadgeFull: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  slotStatusText: {
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  statusTextAvailable: {
    color: Colors.accentPrimary,
  },
  statusTextLimited: {
    color: Colors.accentReward,
  },
  statusTextFull: {
    color: Colors.textTertiary,
  },
  slotCapacityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  slotCapacityText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
  },
  memberStepperCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  memberStepperInfo: {
    flex: 1,
  },
  memberStepperTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
  },
  memberStepperRange: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    marginTop: 2,
  },
  stepperButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnDisabled: {
    opacity: 0.35,
  },
  stepperDisplay: {
    minWidth: 32,
    alignItems: "center",
  },
  stepperDisplayText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h2,
    fontWeight: Typography.weights.bold,
  },
  participantHelper: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginBottom: Spacing.md,
  },
  participantsList: {
    gap: Spacing.sm,
  },
  participantInputCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  participantBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
  },
  participantBadgeText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  participantFieldCol: {
    flex: 1,
  },
  participantRoleLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wide,
    marginBottom: 2,
  },
  participantInput: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.body,
    paddingVertical: 2,
  },
  notesInput: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    minHeight: 60,
    textAlignVertical: "top",
  },
  summaryCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    marginBottom: Spacing.xl,
    ...Elevation.card,
  },
  summaryTitle: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
  },
  summaryValue: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },
  summaryRowTotal: {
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
  payAtVenueText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.medium,
  },
  totalValue: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.statSm,
    fontWeight: Typography.weights.bold,
  },
  actionBlock: {
    marginTop: Spacing.xs,
  },
});
