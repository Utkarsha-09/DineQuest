import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fetchFriends, SocialUser } from "../services/social";
import { useUser } from "../context/UserContext";
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from "../constants/tokens";
import { DineQuestButton, DineQuestCard } from "../components/dinequest";

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useUser();
  const [friends, setFriends] = useState<SocialUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFriend, setSelectedFriend] = useState<SocialUser | null>(null);

  const loadFriends = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      const res = await fetchFriends(user?.publicId);
      if (res && Array.isArray(res.friends)) {
        setFriends(res.friends);
      } else {
        setFriends([]);
      }
    } catch (err) {
      console.error("Failed to load mutual friends:", err);
      setFriends([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.publicId]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  const filteredFriends = friends.filter((f) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim().replace(/^@/, "");
    return (
      f.name.toLowerCase().includes(q) ||
      (f.username && f.username.toLowerCase().includes(q)) ||
      (f.city && f.city.toLowerCase().includes(q))
    );
  });

  const handleOpenFriendProfile = (friend: SocialUser) => {
    const identifier = friend.publicId || friend.username;
    if (identifier) {
      router.push({
        pathname: "/public-profile" as any,
        params: { identifier },
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to profile"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={20} color={Colors.textPrimary} />
        </Pressable>

        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Direct Messages</Text>
          <Text style={styles.headerSubtitle}>
            Mutual friends & quest crew chats
          </Text>
        </View>

        <View style={styles.friendsPill}>
          <Ionicons name="people" size={11} color={Colors.accentPrimary} />
          <Text style={styles.friendsPillText}>FRIENDS</Text>
        </View>
      </View>

      {/* Search Box */}
      <View style={styles.searchSection}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={16} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search friends or chats..."
            placeholderTextColor={Colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Ionicons
                name="close-circle"
                size={16}
                color={Colors.textTertiary}
              />
            </Pressable>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.accentPrimary} />
          <Text style={styles.loadingText}>Loading conversations...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredFriends}
          keyExtractor={(item) => item.publicId || item.username}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadFriends(true)}
              tintColor={Colors.accentPrimary}
              colors={[Colors.accentPrimary]}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            friends.length > 0 ? (
              <View style={styles.activeFriendsSection}>
                <Text style={styles.sectionHeading}>MUTUAL FRIENDS</Text>
                <FlatList
                  horizontal
                  data={friends}
                  keyExtractor={(item) => `avatar-${item.publicId || item.username}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.avatarRail}
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.avatarRailItem}
                      onPress={() => setSelectedFriend(item)}
                    >
                      <View style={styles.avatarRailCircle}>
                        <Text style={styles.avatarRailInitials}>
                          {item.name
                            .split(" ")
                            .map((p: string) => p[0])
                            .filter(Boolean)
                            .slice(0, 2)
                            .join("")
                            .toUpperCase() || "DQ"}
                        </Text>
                        <View style={styles.onlineDot} />
                      </View>
                      <Text
                        style={styles.avatarRailName}
                        numberOfLines={1}
                        ellipsizeMode="tail"
                      >
                        {item.name.split(" ")[0]}
                      </Text>
                    </Pressable>
                  )}
                />
                <View style={styles.divider} />
                <Text style={styles.sectionHeading}>CONVERSATIONS</Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <DineQuestCard variant="default" padding="xl" style={styles.emptyCard}>
                <View style={styles.emptyIconBox}>
                  <Ionicons
                    name="chatbubbles-outline"
                    size={32}
                    color={Colors.textTertiary}
                  />
                </View>
                <Text style={styles.emptyTitle}>No conversations yet</Text>
                <Text style={styles.emptySubtitle}>
                  Follow other adventurers and have them follow you back to become
                  mutual friends. Mutual friends can chat and coordinate real-world quests.
                </Text>
                <DineQuestButton
                  label="DISCOVER EXPLORERS"
                  variant="primary"
                  size="md"
                  icon="people-outline"
                  onPress={() => router.push("/(tabs)/community" as any)}
                  style={styles.discoverBtn}
                />
              </DineQuestCard>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [
                styles.threadRow,
                pressed && styles.threadPressed,
              ]}
              onPress={() => setSelectedFriend(item)}
            >
              <View style={styles.threadAvatarBox}>
                <Text style={styles.threadAvatarText}>
                  {item.name
                    .split(" ")
                    .map((p: string) => p[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join("")
                    .toUpperCase() || "EX"}
                </Text>
                <View style={styles.threadDot} />
              </View>

              <View style={styles.threadContent}>
                <View style={styles.threadTopRow}>
                  <Text style={styles.threadName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.threadBadge}>FRIEND</Text>
                </View>

                {item.username && (
                  <Text style={styles.threadUsername}>@{item.username}</Text>
                )}

                <Text style={styles.threadSnippet} numberOfLines={1}>
                  Mutual friend · Tap to view friend details
                </Text>
              </View>

              <Pressable
                onPress={() => handleOpenFriendProfile(item)}
                hitSlop={8}
                style={styles.profileArrow}
              >
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={Colors.textTertiary}
                />
              </Pressable>
            </Pressable>
          )}
        />
      )}

      {/* Friend Detail / Message Channel Modal / Notice */}
      {selectedFriend && (
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.backdropDismiss}
            onPress={() => setSelectedFriend(null)}
          />
          <View style={styles.channelSheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetAvatarBox}>
                <Text style={styles.sheetAvatarText}>
                  {selectedFriend.name
                    .split(" ")
                    .map((p: string) => p[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </Text>
              </View>
              <View style={styles.sheetTitleCol}>
                <Text style={styles.sheetName}>{selectedFriend.name}</Text>
                {selectedFriend.username && (
                  <Text style={styles.sheetUsername}>
                    @{selectedFriend.username}
                  </Text>
                )}
                <Text style={styles.sheetStatus}>
                  Mutual Friend · Level {selectedFriend.level || 1}
                </Text>
              </View>
            </View>

            <View style={styles.previewMessageBox}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={24}
                color={Colors.accentPrimary}
              />
              <Text style={styles.previewMessageTitle}>
                Mutual Friends Channel
              </Text>
              <Text style={styles.previewMessageBody}>
                You and {selectedFriend.name} are mutual friends on DineQuest.
                Direct messaging and quest party coordination will activate in the
                upcoming chat release.
              </Text>
            </View>

            <View style={styles.sheetActions}>
              <DineQuestButton
                label="VIEW PUBLIC PROFILE"
                variant="primary"
                size="md"
                icon="person-outline"
                onPress={() => {
                  const friend = selectedFriend;
                  setSelectedFriend(null);
                  handleOpenFriendProfile(friend);
                }}
                style={styles.sheetBtn}
              />
              <DineQuestButton
                label="CLOSE"
                variant="ghost"
                size="md"
                onPress={() => setSelectedFriend(null)}
                style={styles.sheetBtn}
              />
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: Borders.hairline,
    borderBottomColor: Colors.borderSubtle,
    gap: Spacing.md,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.7,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.bold,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    marginTop: 1,
  },
  friendsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.accentPrimaryMuted,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 3,
    borderRadius: Radii.full,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderAccent,
  },
  friendsPillText: {
    color: Colors.accentPrimary,
    fontSize: 10,
    fontWeight: Typography.weights.black,
    letterSpacing: 0.5,
  },

  /* Search */
  searchSection: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    paddingVertical: 0,
  },

  /* Loading */
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
  },

  /* List */
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.huge,
  },
  sectionHeading: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.widest,
    marginBottom: Spacing.sm,
  },

  /* Active Friends Avatar Rail */
  activeFriendsSection: {
    marginBottom: Spacing.lg,
  },
  avatarRail: {
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  avatarRailItem: {
    alignItems: "center",
    width: 60,
  },
  avatarRailCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    position: "relative",
  },
  avatarRailInitials: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  onlineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#10B981",
    borderWidth: 2,
    borderColor: Colors.canvas,
    position: "absolute",
    bottom: 0,
    right: 0,
  },
  avatarRailName: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.medium,
    textAlign: "center",
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: Spacing.md,
  },

  /* Empty State */
  emptyContainer: {
    paddingTop: Spacing.xl,
  },
  emptyCard: {
    alignItems: "center",
    textAlign: "center",
  },
  emptyIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    marginBottom: Spacing.xs,
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    textAlign: "center",
    maxWidth: 290,
    marginBottom: Spacing.xl,
  },
  discoverBtn: {
    minWidth: 200,
  },

  /* Thread Row */
  threadRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    marginBottom: Spacing.xs,
    gap: Spacing.md,
    ...Elevation.card,
  },
  threadPressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
  },
  threadAvatarBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  threadAvatarText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
  },
  threadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#10B981",
    borderWidth: 1.5,
    borderColor: Colors.canvas,
    position: "absolute",
    bottom: 0,
    right: 0,
  },
  threadContent: {
    flex: 1,
  },
  threadTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  threadName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    flexShrink: 1,
  },
  threadBadge: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
    backgroundColor: Colors.accentRewardMuted,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radii.sm,
    overflow: "hidden",
  },
  threadUsername: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.semiBold,
    marginBottom: 2,
  },
  threadSnippet: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
  },
  profileArrow: {
    padding: Spacing.xs,
  },

  /* Modal Sheet */
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "flex-end",
    zIndex: 100,
  },
  backdropDismiss: {
    flex: 1,
  },
  channelSheet: {
    backgroundColor: Colors.surfaceCard,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderTopWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.xl,
    gap: Spacing.lg,
    ...Elevation.card,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderSubtle,
    alignSelf: "center",
    marginBottom: Spacing.xs,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  sheetAvatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.accentPrimaryMuted,
    borderWidth: 2,
    borderColor: Colors.accentPrimary,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetAvatarText: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
  },
  sheetTitleCol: {
    flex: 1,
  },
  sheetName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
  },
  sheetUsername: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.meta,
    fontWeight: Typography.weights.semiBold,
  },
  sheetStatus: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    marginTop: 2,
  },
  previewMessageBox: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    alignItems: "center",
    textAlign: "center",
    gap: Spacing.xs,
  },
  previewMessageTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.xs,
  },
  previewMessageBody: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    lineHeight: Typography.lineHeights.meta,
    textAlign: "center",
  },
  sheetActions: {
    gap: Spacing.xs,
  },
  sheetBtn: {
    width: "100%",
  },
});
