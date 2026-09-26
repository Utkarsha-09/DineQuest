import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import {
  partnerApi,
  PartnerQuestItem,
  PartnerQuestPayload,
  VenueActivity,
  VenueExperience,
} from "@/services/partnerApi";
import { Nocturne } from "@/constants/nocturne";

type FilterTab = "ALL" | "LIVE" | "DRAFTS";
type DifficultyTier = "Easy" | "Medium" | "Hard";
type QuestTypeOption = "Daily" | "Weekend" | "Special";

export default function PartnerVenueScreen() {
  const { partner, token } = usePartnerAuth();

  const [quests, setQuests] = useState<PartnerQuestItem[]>([]);
  const [venue, setVenue] = useState<VenueExperience | null>(null);
  const [activities, setActivities] = useState<VenueActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterTab>("ALL");

  // Modal State for Create / Edit
  const [modalVisible, setModalVisible] = useState(false);
  const [editingQuestId, setEditingQuestId] = useState<string | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);

  // Form Fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<DifficultyTier>("Easy");
  const [questType, setQuestType] = useState<QuestTypeOption>("Daily");
  const [badgeName, setBadgeName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [isPublished, setIsPublished] = useState(true);

  // Toggling status loading tracker
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Load venue and partner quests
  const loadVenueData = useCallback(async () => {
    if (!token) return;

    try {
      const [venueRes, questsRes] = await Promise.allSettled([
        partnerApi.getVenue(token),
        partnerApi.getPartnerQuests(token),
      ]);

      if (venueRes.status === "fulfilled") {
        setVenue(venueRes.value.venue || null);
        setActivities(venueRes.value.activities || []);
      }

      if (questsRes.status === "fulfilled") {
        setQuests(questsRes.value.quests || []);
      }
    } catch (err: any) {
      console.warn("Error loading venue data:", err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      loadVenueData();
    }, [loadVenueData])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadVenueData();
  };

  // Open modal for creating new quest
  const handleOpenCreateModal = () => {
    setEditingQuestId(null);
    setTitle("");
    setDescription("");
    setDifficulty("Easy");
    setQuestType("Daily");
    setBadgeName("");
    setImageUrl("");
    setSelectedActivityId(null);
    setIsPublished(true);
    setModalVisible(true);
  };

  // Open modal for editing existing quest
  const handleOpenEditModal = (quest: PartnerQuestItem) => {
    setEditingQuestId(quest._id);
    setTitle(quest.title || "");
    setDescription(quest.description || "");
    setDifficulty(quest.difficulty || "Easy");
    setQuestType((quest.questType as QuestTypeOption) || "Daily");
    setBadgeName(quest.badgeName || "");
    setImageUrl(quest.imageUrl || "");
    setSelectedActivityId(
      typeof quest.bookingActivity === "object" && quest.bookingActivity?._id
        ? quest.bookingActivity._id
        : typeof quest.bookingActivity === "string"
        ? quest.bookingActivity
        : null
    );
    setIsPublished(Boolean(quest.isActive));
    setModalVisible(true);
  };

  // Toggle Publish / Pause
  const handleToggleStatus = async (quest: PartnerQuestItem) => {
    if (!token || togglingId) return;

    try {
      setTogglingId(quest._id);
      const res = await partnerApi.toggleQuestStatus(quest._id, token);

      // Optimistically update list
      setQuests((prev) =>
        prev.map((q) =>
          q._id === quest._id ? { ...q, isActive: res.quest.isActive } : q
        )
      );

      Alert.alert(
        res.quest.isActive ? "Quest Published 🎯" : "Quest Paused ⏸️",
        res.message
      );
    } catch (err: any) {
      Alert.alert("Status Update Failed", err?.message || "Could not toggle quest status");
    } finally {
      setTogglingId(null);
    }
  };

  // Save Quest Form (Create or Update)
  const handleSubmitForm = async () => {
    if (!token) return;

    if (!title.trim() || title.trim().length < 3) {
      Alert.alert("Missing Title", "Please enter a quest title (at least 3 characters).");
      return;
    }

    if (!description.trim() || description.trim().length < 10) {
      Alert.alert("Missing Description", "Please enter a quest description (at least 10 characters).");
      return;
    }

    try {
      setFormSubmitting(true);

      const payload: PartnerQuestPayload = {
        title: title.trim(),
        description: description.trim(),
        difficulty,
        questType,
        badgeName: badgeName.trim() || undefined,
        imageUrl: imageUrl.trim() || undefined,
        bookingActivity: selectedActivityId || undefined,
        publish: isPublished,
        isActive: isPublished,
      };

      if (editingQuestId) {
        // Update existing quest
        const res = await partnerApi.updateQuest(editingQuestId, payload, token);
        setQuests((prev) =>
          prev.map((q) => (q._id === editingQuestId ? res.quest : q))
        );
        Alert.alert("Quest Updated 🎯", res.message || "Quest updated successfully.");
      } else {
        // Create new quest
        const res = await partnerApi.createQuest(payload, token);
        setQuests((prev) => [res.quest, ...prev]);
        Alert.alert(
          isPublished ? "Quest Published! 🚀" : "Draft Saved 📝",
          res.message || "Your quest was created successfully."
        );
      }

      setModalVisible(false);
    } catch (err: any) {
      Alert.alert(
        "Save Failed",
        err?.response?.data?.message || err?.message || "Failed to save quest."
      );
    } finally {
      setFormSubmitting(false);
    }
  };

  // Filtered Quests list
  const filteredQuests = quests.filter((q) => {
    if (filter === "LIVE") return q.isActive === true;
    if (filter === "DRAFTS") return q.isActive === false;
    return true;
  });

  const liveCount = quests.filter((q) => q.isActive === true).length;
  const draftCount = quests.filter((q) => q.isActive === false).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Nocturne.colors.primary}
            colors={[Nocturne.colors.primary]}
          />
        }
      >
        {/* Screen Header */}
        <View style={styles.header}>
          <Text style={styles.headerTag}>VENUE & QUEST OPERATIONS</Text>
          <Text style={styles.title}>Venue Overview</Text>
          <Text style={styles.subtitle}>
            Create, manage and publish quests configured for your establishment.
          </Text>
        </View>

        {/* Venue Profile Card */}
        <View style={styles.venueCard}>
          <View style={styles.venueHeader}>
            <View style={styles.venueIconBox}>
              <Text style={styles.venueIcon}>🏪</Text>
            </View>
            <View style={styles.venueInfo}>
              <Text style={styles.venueTitle}>
                {venue?.name || partner?.businessName || "Venue"}
              </Text>
              <Text style={styles.venueMeta}>
                {venue?.category || partner?.category || "Venue"} • {venue?.city || partner?.city || "Active"}
              </Text>
            </View>
          </View>

          {venue?.address ? (
            <View style={styles.addressRow}>
              <Text style={styles.addressText}>📍 {venue.address}</Text>
            </View>
          ) : null}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{quests.length}</Text>
              <Text style={styles.statLabel}>TOTAL QUESTS</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: Nocturne.colors.success }]}>
                {liveCount}
              </Text>
              <Text style={styles.statLabel}>LIVE ON APP</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[styles.statNumber, { color: Nocturne.colors.pending }]}>
                {draftCount}
              </Text>
              <Text style={styles.statLabel}>DRAFTS / PAUSED</Text>
            </View>
          </View>
        </View>

        {/* Quests Section Header & Actions */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Quest Catalogue</Text>
              <Text style={styles.sectionSub}>
                {liveCount} Live • {draftCount} Drafts
              </Text>
            </View>

            <TouchableOpacity
              style={styles.createButton}
              onPress={handleOpenCreateModal}
              activeOpacity={0.85}
            >
              <Text style={styles.createButtonIcon}>＋</Text>
              <Text style={styles.createButtonText}>CREATE QUEST</Text>
            </TouchableOpacity>
          </View>

          {/* Filter Pills */}
          <View style={styles.filterBar}>
            <TouchableOpacity
              style={[styles.filterChip, filter === "ALL" && styles.filterChipActive]}
              onPress={() => setFilter("ALL")}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, filter === "ALL" && styles.filterTextActive]}>
                ALL ({quests.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterChip, filter === "LIVE" && styles.filterChipActive]}
              onPress={() => setFilter("LIVE")}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, filter === "LIVE" && styles.filterTextActive]}>
                LIVE ({liveCount})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterChip, filter === "DRAFTS" && styles.filterChipActive]}
              onPress={() => setFilter("DRAFTS")}
              activeOpacity={0.8}
            >
              <Text style={[styles.filterText, filter === "DRAFTS" && styles.filterTextActive]}>
                DRAFTS ({draftCount})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quests List */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Nocturne.colors.primary} />
              <Text style={styles.loadingText}>Loading venue quests...</Text>
            </View>
          ) : filteredQuests.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyIcon}>📜</Text>
              <Text style={styles.emptyTitle}>
                {filter === "ALL"
                  ? "No Quests Created Yet"
                  : filter === "LIVE"
                  ? "No Live Quests"
                  : "No Draft Quests"}
              </Text>
              <Text style={styles.emptyText}>
                {filter === "ALL"
                  ? "Tap '+ CREATE QUEST' above to publish your first challenge for Explorers."
                  : filter === "LIVE"
                  ? "You have no quests currently live for Explorers."
                  : "No drafts found. All quests are published."}
              </Text>
              {filter === "ALL" && (
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={handleOpenCreateModal}
                  activeOpacity={0.85}
                >
                  <Text style={styles.emptyActionBtnText}>＋ CREATE FIRST QUEST</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredQuests.map((quest) => {
              const inProgressCount = quest.activeExplorers || 0;
              const isLive = quest.isActive;
              const isToggling = togglingId === quest._id;

              return (
                <View key={quest._id} style={styles.questCard}>
                  {/* Top Bar: Title & Reward */}
                  <View style={styles.questTop}>
                    <View style={styles.questHeaderLeft}>
                      <View style={styles.questTitleRow}>
                        <Text style={styles.questTitleText}>{quest.title}</Text>
                      </View>
                      <Text style={styles.questDescription} numberOfLines={3}>
                        {quest.description || "Complete the venue challenge to earn XP."}
                      </Text>
                    </View>

                    <View style={styles.rewardPill}>
                      <Text style={styles.rewardPillText}>+{quest.xpReward} XP</Text>
                    </View>
                  </View>

                  {/* Metadata Tags */}
                  <View style={styles.tagGroup}>
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>{quest.difficulty || "Easy"}</Text>
                    </View>
                    <View style={styles.tag}>
                      <Text style={styles.tagText}>{quest.questType || "Daily"}</Text>
                    </View>
                    {quest.badgeName ? (
                      <View style={[styles.tag, styles.badgeTag]}>
                        <Text style={styles.badgeTagText}>🏅 {quest.badgeName}</Text>
                      </View>
                    ) : null}
                    {quest.bookingActivity ? (
                      <View style={[styles.tag, styles.activityTag]}>
                        <Text style={styles.activityTagText}>
                          🎟️{" "}
                          {typeof quest.bookingActivity === "object"
                            ? quest.bookingActivity.title
                            : "Activity"}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.divider} />

                  {/* Footer & Actions */}
                  <View style={styles.questFooter}>
                    {/* Status Indicator */}
                    <View style={styles.statusIndicatorRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor: isLive
                              ? Nocturne.colors.success
                              : Nocturne.colors.pending,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: isLive
                              ? Nocturne.colors.success
                              : Nocturne.colors.pending,
                          },
                        ]}
                      >
                        {isLive ? "LIVE ON APP" : "DRAFT / PAUSED"}
                      </Text>
                      {inProgressCount > 0 && isLive ? (
                        <Text style={styles.activeExplorersHint}>
                          • {inProgressCount} Active
                        </Text>
                      ) : null}
                    </View>

                    {/* Action Buttons: Pause/Publish & Edit */}
                    <View style={styles.cardActionsRow}>
                      <TouchableOpacity
                        style={[
                          styles.cardActionBtn,
                          isLive ? styles.pauseBtn : styles.publishBtn,
                        ]}
                        onPress={() => handleToggleStatus(quest)}
                        disabled={isToggling}
                        activeOpacity={0.8}
                      >
                        {isToggling ? (
                          <ActivityIndicator size="small" color={Nocturne.colors.textPrimary} />
                        ) : (
                          <Text
                            style={[
                              styles.cardActionBtnText,
                              isLive ? styles.pauseBtnText : styles.publishBtnText,
                            ]}
                          >
                            {isLive ? "PAUSE" : "PUBLISH"}
                          </Text>
                        )}
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.cardActionBtn, styles.editBtn]}
                        onPress={() => handleOpenEditModal(quest)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.editBtnText}>EDIT</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* ==================================================== */}
      {/* QUEST CREATION & EDIT MODAL (NOCTURNE THEME) */}
      {/* ==================================================== */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <View style={styles.modalCard}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>
                    {editingQuestId ? "Edit Quest" : "Create New Quest"}
                  </Text>
                  <Text style={styles.modalSub}>
                    {editingQuestId
                      ? "Update quest challenge details and parameters"
                      : "Publish an exciting in-venue challenge for Explorers"}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.modalScroll}
                contentContainerStyle={styles.modalScrollContent}
                keyboardShouldPersistTaps="handled"
              >
                {/* Field: Quest Title */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>
                    QUEST TITLE <Text style={styles.reqStar}>*</Text>
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Signature Pour-Over Tasting"
                    placeholderTextColor={Nocturne.colors.textMuted}
                    value={title}
                    onChangeText={setTitle}
                    maxLength={80}
                  />
                  <Text style={styles.inputHint}>
                    Clear, exciting title for Explorers (3-80 chars)
                  </Text>
                </View>

                {/* Field: Description */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>
                    CHALLENGE DESCRIPTION <Text style={styles.reqStar}>*</Text>
                  </Text>
                  <TextInput
                    style={[styles.textInput, styles.textArea]}
                    placeholder="Explain what the explorer must do at your venue to complete this quest..."
                    placeholderTextColor={Nocturne.colors.textMuted}
                    value={description}
                    onChangeText={setDescription}
                    multiline={true}
                    numberOfLines={4}
                    maxLength={500}
                  />
                  <Text style={styles.inputHint}>
                    Instructions shown to Explorer (10-500 chars)
                  </Text>
                </View>

                {/* Field: Difficulty Selector with Automatic XP */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>
                    DIFFICULTY & DETERMINISTIC REWARD
                  </Text>
                  <View style={styles.segmentedRow}>
                    {(["Easy", "Medium", "Hard"] as DifficultyTier[]).map((d) => {
                      const isSelected = difficulty === d;
                      const xp = d === "Easy" ? 100 : d === "Medium" ? 150 : 200;

                      return (
                        <TouchableOpacity
                          key={d}
                          style={[
                            styles.segmentBtn,
                            isSelected && styles.segmentBtnActive,
                          ]}
                          onPress={() => setDifficulty(d)}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.segmentBtnText,
                              isSelected && styles.segmentBtnTextActive,
                            ]}
                          >
                            {d}
                          </Text>
                          <Text
                            style={[
                              styles.segmentXpText,
                              isSelected && styles.segmentXpTextActive,
                            ]}
                          >
                            +{xp} XP
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Field: Quest Type */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>QUEST TYPE</Text>
                  <View style={styles.segmentedRow}>
                    {(["Daily", "Weekend", "Special"] as QuestTypeOption[]).map(
                      (t) => {
                        const isSelected = questType === t;
                        return (
                          <TouchableOpacity
                            key={t}
                            style={[
                              styles.segmentBtn,
                              isSelected && styles.segmentBtnActive,
                            ]}
                            onPress={() => setQuestType(t)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.segmentBtnText,
                                isSelected && styles.segmentBtnTextActive,
                              ]}
                            >
                              {t}
                            </Text>
                          </TouchableOpacity>
                        );
                      }
                    )}
                  </View>
                </View>

                {/* Field: Badge Name (Optional) */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>CUSTOM BADGE NAME (OPTIONAL)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Master Barista, Turf Striker"
                    placeholderTextColor={Nocturne.colors.textMuted}
                    value={badgeName}
                    onChangeText={setBadgeName}
                    maxLength={40}
                  />
                  <Text style={styles.inputHint}>
                    Special commemorative badge name awarded upon completion
                  </Text>
                </View>

                {/* Field: Link to Bookable Activity (Optional) */}
                {activities.length > 0 ? (
                  <View style={styles.formGroup}>
                    <Text style={styles.inputLabel}>
                      LINK TO BOOKABLE ACTIVITY (OPTIONAL)
                    </Text>
                    <View style={styles.activitySelectionList}>
                      <TouchableOpacity
                        style={[
                          styles.activityPill,
                          selectedActivityId === null && styles.activityPillActive,
                        ]}
                        onPress={() => setSelectedActivityId(null)}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.activityPillText,
                            selectedActivityId === null && styles.activityPillTextActive,
                          ]}
                        >
                          None (Standard In-Venue Quest)
                        </Text>
                      </TouchableOpacity>

                      {activities.map((act) => {
                        const isSelected = selectedActivityId === act._id;
                        return (
                          <TouchableOpacity
                            key={act._id}
                            style={[
                              styles.activityPill,
                              isSelected && styles.activityPillActive,
                            ]}
                            onPress={() => setSelectedActivityId(act._id)}
                            activeOpacity={0.8}
                          >
                            <Text
                              style={[
                                styles.activityPillText,
                                isSelected && styles.activityPillTextActive,
                              ]}
                            >
                              🎟️ {act.title} (₹{act.price})
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {/* Field: Image URL (Optional) */}
                <View style={styles.formGroup}>
                  <Text style={styles.inputLabel}>COVER IMAGE URL (OPTIONAL)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="https://images.unsplash.com/..."
                    placeholderTextColor={Nocturne.colors.textMuted}
                    value={imageUrl}
                    onChangeText={setImageUrl}
                    autoCapitalize="none"
                  />
                </View>

                {/* Field: Publish Status Toggle */}
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1, marginRight: 16 }}>
                    <Text style={styles.toggleLabel}>
                      {isPublished ? "Publish Live Immediately" : "Save as Inactive Draft"}
                    </Text>
                    <Text style={styles.toggleSub}>
                      {isPublished
                        ? "Visible on Explorer Home & Discover feeds immediately"
                        : "Hidden from Explorers; editable anytime in your draft list"}
                    </Text>
                  </View>
                  <Switch
                    value={isPublished}
                    onValueChange={setIsPublished}
                    trackColor={{
                      false: Nocturne.colors.border,
                      true: Nocturne.colors.primary,
                    }}
                    thumbColor={
                      isPublished ? Nocturne.colors.textInverse : Nocturne.colors.textMuted
                    }
                  />
                </View>

                {/* Submit Action */}
                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    formSubmitting && styles.submitButtonDisabled,
                  ]}
                  onPress={handleSubmitForm}
                  disabled={formSubmitting}
                  activeOpacity={0.85}
                >
                  {formSubmitting ? (
                    <ActivityIndicator size="small" color={Nocturne.colors.textInverse} />
                  ) : (
                    <Text style={styles.submitButtonText}>
                      {editingQuestId
                        ? "UPDATE QUEST"
                        : isPublished
                        ? "PUBLISH QUEST NOW 🎯"
                        : "SAVE AS DRAFT 📝"}
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => setModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.cancelButtonText}>CANCEL</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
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
    color: Nocturne.colors.textPrimary,
  },
  subtitle: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    marginTop: 4,
  },
  venueCard: {
    backgroundColor: Nocturne.colors.surfaceCard,
    borderRadius: Nocturne.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 20,
  },
  venueHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  venueIconBox: {
    width: 44,
    height: 44,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.surfaceElevated,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  venueIcon: {
    fontSize: 22,
  },
  venueInfo: {
    flex: 1,
  },
  venueTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  venueMeta: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  addressRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
  },
  addressText: {
    fontSize: 12,
    color: Nocturne.colors.textSecondary,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Nocturne.colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: Nocturne.colors.border,
  },
  section: {
    marginTop: 4,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  sectionSub: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Nocturne.radii.full,
  },
  createButtonIcon: {
    fontSize: 14,
    fontWeight: "900",
    color: Nocturne.colors.textInverse,
    marginRight: 4,
  },
  createButtonText: {
    fontSize: 12,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.5,
  },
  filterBar: {
    flexDirection: "row",
    backgroundColor: Nocturne.colors.surface,
    padding: 3,
    borderRadius: Nocturne.radii.md,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 14,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 7,
    alignItems: "center",
    borderRadius: Nocturne.radii.sm,
  },
  filterChipActive: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
  },
  filterText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
  filterTextActive: {
    color: Nocturne.colors.primary,
    fontWeight: "800",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
  },
  emptyCard: {
    backgroundColor: Nocturne.colors.surfaceCard,
    borderRadius: Nocturne.radii.lg,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginTop: 8,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 16,
  },
  emptyActionBtn: {
    backgroundColor: Nocturne.colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Nocturne.radii.md,
  },
  emptyActionBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.5,
  },
  questCard: {
    backgroundColor: Nocturne.colors.surfaceCard,
    borderRadius: Nocturne.radii.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 12,
  },
  questTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  questHeaderLeft: {
    flex: 1,
    marginRight: 10,
  },
  questTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  questTitleText: {
    fontSize: 15,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  questDescription: {
    fontSize: 13,
    color: Nocturne.colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  rewardPill: {
    backgroundColor: "rgba(246, 185, 74, 0.15)",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Nocturne.radii.full,
    borderWidth: 1,
    borderColor: "rgba(246, 185, 74, 0.4)",
  },
  rewardPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: Nocturne.colors.primary,
  },
  tagGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
  tag: {
    backgroundColor: Nocturne.colors.surface,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  tagText: {
    fontSize: 11,
    fontWeight: "600",
    color: Nocturne.colors.textSecondary,
  },
  badgeTag: {
    borderColor: "rgba(246, 185, 74, 0.3)",
  },
  badgeTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.primary,
  },
  activityTag: {
    borderColor: "rgba(94, 230, 138, 0.3)",
  },
  activityTagText: {
    fontSize: 11,
    fontWeight: "700",
    color: Nocturne.colors.success,
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 12,
  },
  questFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statusIndicatorRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  activeExplorersHint: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginLeft: 4,
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardActionBtn: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    minWidth: 64,
    alignItems: "center",
  },
  cardActionBtnText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  pauseBtn: {
    backgroundColor: "rgba(255, 209, 102, 0.12)",
    borderColor: "rgba(255, 209, 102, 0.4)",
  },
  pauseBtnText: {
    color: Nocturne.colors.pending,
  },
  publishBtn: {
    backgroundColor: "rgba(94, 230, 138, 0.12)",
    borderColor: "rgba(94, 230, 138, 0.4)",
  },
  publishBtnText: {
    color: Nocturne.colors.success,
  },
  editBtn: {
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderColor: Nocturne.colors.border,
  },
  editBtnText: {
    color: Nocturne.colors.textPrimary,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: Nocturne.colors.overlay,
  },
  modalCard: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
    marginTop: 20,
    borderTopLeftRadius: Nocturne.radii.xl,
    borderTopRightRadius: Nocturne.radii.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Nocturne.colors.border,
    backgroundColor: Nocturne.colors.surfaceCard,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: Nocturne.colors.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Nocturne.colors.surfaceElevated,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: Nocturne.colors.textSecondary,
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  formGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    color: Nocturne.colors.textSecondary,
    marginBottom: 6,
  },
  reqStar: {
    color: Nocturne.colors.primary,
  },
  textInput: {
    backgroundColor: Nocturne.colors.surfaceCard,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    borderRadius: Nocturne.radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Nocturne.colors.textPrimary,
  },
  textArea: {
    height: 88,
    textAlignVertical: "top",
  },
  inputHint: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginTop: 4,
  },
  segmentedRow: {
    flexDirection: "row",
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: Nocturne.colors.surfaceCard,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    borderRadius: Nocturne.radii.md,
    paddingVertical: 10,
    alignItems: "center",
  },
  segmentBtnActive: {
    borderColor: Nocturne.colors.primary,
    backgroundColor: "rgba(246, 185, 74, 0.12)",
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: Nocturne.colors.textSecondary,
  },
  segmentBtnTextActive: {
    color: Nocturne.colors.primary,
    fontWeight: "800",
  },
  segmentXpText: {
    fontSize: 11,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
    fontWeight: "600",
  },
  segmentXpTextActive: {
    color: Nocturne.colors.primary,
    fontWeight: "700",
  },
  activitySelectionList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  activityPill: {
    backgroundColor: Nocturne.colors.surfaceCard,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    borderRadius: Nocturne.radii.sm,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  activityPillActive: {
    borderColor: Nocturne.colors.success,
    backgroundColor: "rgba(94, 230, 138, 0.12)",
  },
  activityPillText: {
    fontSize: 12,
    color: Nocturne.colors.textSecondary,
    fontWeight: "600",
  },
  activityPillTextActive: {
    color: Nocturne.colors.success,
    fontWeight: "800",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.surfaceCard,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    borderRadius: Nocturne.radii.md,
    padding: 14,
    marginVertical: 8,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: Nocturne.colors.textPrimary,
  },
  toggleSub: {
    fontSize: 12,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  submitButton: {
    backgroundColor: Nocturne.colors.primary,
    borderRadius: Nocturne.radii.md,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: Nocturne.colors.textInverse,
    letterSpacing: 0.5,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 6,
  },
  cancelButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: Nocturne.colors.textMuted,
  },
});
