import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors,
  Spacing,
  Typography,
} from '../constants/tokens';
import {
  AchievementBadge,
  DineQuestButton,
  DineQuestCard,
  FeaturedQuestCard,
  FilterChip,
  LeaderboardRow,
  LevelBadge,
  MissionProgress,
  PlayerCard,
  QuestCard,
  QuestMeta,
  RewardCard,
  SearchBar,
  SectionHeader,
  XPProgress,
} from '../components/dinequest';

export default function DesignSystemPreview() {
  const router = useRouter();

  // Search & filter demo state
  const [searchValue, setSearchValue] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [buttonLoading, setButtonLoading] = useState(false);

  const filterOptions = ['All', 'Cafe', 'Food', 'Outdoor', 'Sports', 'Events'];

  const sampleFeaturedQuest = {
    id: 'fq-1',
    title: 'Historic Fort Ramparts & Rooftop Espresso',
    category: 'Cafe',
    xp: 250,
    distance: '0.8 km',
    difficulty: 'Medium',
    description:
      'Scale the old quarter walls, discover hidden artisan roasters, and verify your coordinates.',
  };

  const sampleQuest = {
    id: 'q-1',
    title: 'Midnight Biryani Trail & Heritage Recon',
    category: 'Food',
    xp: 150,
    distance: '1.4 km',
    difficulty: 'Easy',
    isCompleted: false,
  };

  const sampleCompletedQuest = {
    id: 'q-2',
    title: 'Cricket Arena Sprint Challenge',
    category: 'Sports',
    xp: 200,
    distance: '2.1 km',
    difficulty: 'Hard',
    isCompleted: true,
  };

  const sampleMissionSteps = [
    { id: 's-1', label: 'Travel to Old Fort Heritage Gates', isCompleted: true },
    { id: 's-2', label: 'Order artisan filter roast at courtyard counter', isCompleted: true },
    { id: 's-3', label: 'Scan DineQuest partner QR code at pickup station', isCompleted: false, isActive: true },
  ];

  const sampleBadgeUnlocked = {
    id: 'b-1',
    name: 'First Blood: Urban Scout',
    description: 'Completed your first official expedition in sector.',
    icon: '🥇',
    unlocked: true,
    unlockedAt: new Date().toISOString(),
  };

  const sampleBadgeLocked = {
    id: 'b-2',
    name: 'Apex Midnight Legend',
    description: 'Complete 25 night missions past 22:00 hours.',
    icon: '👑',
    unlocked: false,
  };

  return (
    <SafeAreaView style={styles.safeContainer}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <DineQuestButton
            label="‹ EXIT"
            variant="ghost"
            size="sm"
            onPress={() => router.back()}
            style={styles.backBtn}
          />
          <Text style={styles.headerTitle}>DESIGN SYSTEM PREVIEW</Text>
          <Text style={styles.headerSubtitle}>Night Mode / Urban Premium Tokens & Components</Text>
        </View>

        {/* 1. BUTTON SYSTEM */}
        <SectionHeader title="1. Button System" subtitle="Primary, Secondary, Ghost, Danger states" />
        <View style={styles.buttonStack}>
          <DineQuestButton
            label="PRIMARY ELECTRIC LIME"
            variant="primary"
            icon="compass"
            onPress={() => {}}
          />
          <DineQuestButton
            label="SECONDARY GRAPHITE"
            variant="secondary"
            icon="map"
            onPress={() => {}}
          />
          <DineQuestButton
            label={buttonLoading ? 'PROCESSING' : 'SIMULATE LOADING'}
            variant="primary"
            loading={buttonLoading}
            onPress={() => {
              setButtonLoading(true);
              setTimeout(() => setButtonLoading(false), 2000);
            }}
          />
          <DineQuestButton
            label="DISABLED BUTTON"
            variant="primary"
            disabled
            onPress={() => {}}
          />
          <DineQuestButton
            label="DANGER ACTION"
            variant="danger"
            icon="trash-outline"
            onPress={() => {}}
          />
        </View>

        {/* 2. CARD SYSTEM */}
        <SectionHeader title="2. Structural Cards" subtitle="Obsidian & graphite card containers" />
        <DineQuestCard variant="default" style={styles.cardSpacing}>
          <Text style={styles.cardHeader}>DEFAULT GRAPHITE CARD</Text>
          <Text style={styles.cardBody}>
            1px subtle border, 12px engineered corner radius, no bubbly padding.
          </Text>
        </DineQuestCard>

        <DineQuestCard variant="accent" style={styles.cardSpacing}>
          <Text style={[styles.cardHeader, { color: Colors.accentPrimary }]}>ACCENT LIME CARD</Text>
          <Text style={styles.cardBody}>
            High-contrast lime boundary reserved for active telemetry & selections.
          </Text>
        </DineQuestCard>

        {/* 3. QUEST META & TAGS */}
        <SectionHeader title="3. Quest Meta" subtitle="Consistent category, distance, and XP tags" />
        <QuestMeta
          category="CAFE"
          distance="0.8 km"
          difficulty="Medium"
          xp={250}
          style={styles.cardSpacing}
        />
        <QuestMeta
          category="OUTDOOR"
          distance="3.2 km"
          difficulty="Hard"
          xp={400}
          isCompleted
          style={styles.cardSpacing}
        />

        {/* 4. SEARCH & FILTER CHIPS */}
        <SectionHeader title="4. Search & Filter Rail" subtitle="Dark inset search & 36px chips" />
        <SearchBar
          value={searchValue}
          onChangeText={setSearchValue}
          style={styles.cardSpacing}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRail}
        >
          {filterOptions.map((opt) => (
            <FilterChip
              key={opt}
              label={opt}
              selected={selectedFilter === opt}
              onPress={() => setSelectedFilter(opt)}
            />
          ))}
        </ScrollView>

        {/* 5. XP PROGRESS & LEVEL BADGE */}
        <SectionHeader title="5. Progression & Rank" subtitle="Presentation-only XP & badges" />
        <View style={styles.progressionStack}>
          <XPProgress currentXP={350} targetXP={500} level={2} color="lime" />
          <View style={styles.badgeRow}>
            <LevelBadge level={1} size="md" />
            <LevelBadge level={4} size="md" />
            <LevelBadge level={10} size="md" />
          </View>
        </View>

        {/* 6. FEATURED QUEST CARD */}
        <SectionHeader title="6. Cinematic Featured Quest" subtitle="16:9 hero plate with scrim" />
        <FeaturedQuestCard
          quest={sampleFeaturedQuest}
          onPress={() => {}}
          style={styles.cardSpacing}
        />

        {/* 7. STANDARD QUEST CARDS */}
        <SectionHeader title="7. Quest Cards" subtitle="Active and completed state cards" />
        <QuestCard quest={sampleQuest} onPress={() => {}} style={styles.cardSpacing} />
        <QuestCard quest={sampleCompletedQuest} onPress={() => {}} style={styles.cardSpacing} />

        {/* 8. MISSION PROGRESS */}
        <SectionHeader title="8. Mission HUD Progress" subtitle="Tactical step tracker during active quest" />
        <MissionProgress
          status="active"
          venueName="Old Fort Heritage Gates & Courtyard"
          distance="0.3 km"
          targetXP={250}
          steps={sampleMissionSteps}
          style={styles.cardSpacing}
        />

        {/* 9. REWARD CELEBRATION CARD */}
        <SectionHeader title="9. Reward Card" subtitle="Quest complete victory celebration" />
        <RewardCard
          xpEarned={250}
          totalXP={1850}
          level={3}
          badgeReward={{
            name: 'Old Quarter Pioneer',
            icon: '🗺️',
            description: 'Discovered all 3 cafes inside the historic citadel.',
          }}
          style={styles.cardSpacing}
        />

        {/* 10. LEADERBOARD PODIUM & ROWS */}
        <SectionHeader title="10. Community & Leaderboard" subtitle="Podium player card and rank row" />
        <View style={styles.podiumRow}>
          <PlayerCard rank={2} name="Vikram" xp={4200} avatarEmoji="⚡" />
          <PlayerCard rank={1} name="Aarav" xp={5850} avatarEmoji="👑" />
          <PlayerCard rank={3} name="Rohan" xp={3890} avatarEmoji="🎯" />
        </View>
        <LeaderboardRow
          rank={4}
          name="Explorer Prime (You)"
          xp={3450}
          city="DOWNTOWN SECTOR"
          avatarEmoji="👤"
          isCurrentUser
          style={styles.cardSpacing}
        />
        <LeaderboardRow
          rank={5}
          name="Priya Patel"
          xp={2950}
          city="DOWNTOWN SECTOR"
          avatarEmoji="🌟"
          style={styles.cardSpacing}
        />

        {/* 11. ACHIEVEMENT BADGES */}
        <SectionHeader title="11. Achievement Badges" subtitle="Unlocked gold trophy & locked milestone" />
        <AchievementBadge badge={sampleBadgeUnlocked} style={styles.cardSpacing} />
        <AchievementBadge badge={sampleBadgeLocked} style={styles.cardSpacing} />

        <View style={styles.footerSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.xl,
    paddingBottom: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: Spacing.xs,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h1,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.tight,
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    marginTop: Spacing.xxs,
  },
  buttonStack: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  cardSpacing: {
    marginBottom: Spacing.md,
  },
  cardHeader: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    fontWeight: Typography.weights.bold,
    marginBottom: Spacing.xs,
  },
  cardBody: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
  },
  chipRail: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  progressionStack: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    flexWrap: 'wrap',
  },
  podiumRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-end',
    marginBottom: Spacing.md,
  },
  footerSpacing: {
    height: 60,
  },
});

