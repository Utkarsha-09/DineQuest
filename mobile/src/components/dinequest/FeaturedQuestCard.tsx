import React from 'react';
import {
  Image,
  ImageSourcePropType,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  Borders,
  Colors,
  Elevation,
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';
import { QuestMeta } from './QuestMeta';

export interface FeaturedQuestData {
  id: string;
  title: string;
  category: string;
  xp: number;
  distance?: string;
  venueName?: string;
  description?: string;
  image?: ImageSourcePropType | string;
  difficulty?: string;
}

export interface FeaturedQuestCardProps {
  quest: FeaturedQuestData;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const FeaturedQuestCard: React.FC<FeaturedQuestCardProps> = ({
  quest,
  onPress,
  style,
  testID,
}) => {
  const imageSource: ImageSourcePropType =
    typeof quest.image === 'string'
      ? { uri: quest.image }
      : quest.image || require('../../../assets/images/icon.png');

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Featured Mission: ${quest.title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
        style,
      ]}
    >
      {/* Background Cinematic Plate */}
      <View style={styles.imageContainer}>
        <Image source={imageSource} style={styles.image} resizeMode="cover" />
        {/* Scrim Overlay */}
        <View style={styles.scrimTop} />
        <View style={styles.scrimBottom} />
      </View>

      {/* Card Content Overlay */}
      <View style={styles.content}>
        {/* Top Header Badge Row */}
        <View style={styles.topRow}>
          <View style={styles.badgeFeatured}>
            <Ionicons name="sparkles" size={11} color={Colors.textInverse} />
            <Text style={styles.badgeFeaturedText}>FEATURED EXPEDITION</Text>
          </View>

          <View style={styles.xpPill}>
            <Text style={styles.xpPillText}>+{quest.xp} XP</Text>
          </View>
        </View>

        {/* Bottom Details */}
        <View style={styles.bottomSection}>
          <QuestMeta
            category={quest.category}
            distance={quest.distance}
            difficulty={quest.difficulty}
            size="sm"
            style={styles.metaRow}
          />

          <Text style={styles.title} numberOfLines={2}>
            {quest.title}
          </Text>

          {quest.description && (
            <Text style={styles.description} numberOfLines={2}>
              {quest.description}
            </Text>
          )}

          {/* Action Row */}
          <View style={styles.actionRow}>
            <Text style={styles.actionLabel}>COMMENCE MISSION</Text>
            <View style={styles.arrowCircle}>
              <Ionicons name="arrow-forward" size={14} color={Colors.textInverse} />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 320,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    ...Elevation.card,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
    borderColor: Colors.borderAccent,
  },
  imageContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  scrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 70,
    backgroundColor: 'rgba(10, 11, 13, 0.45)',
  },
  scrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'rgba(10, 11, 13, 0.88)',
  },
  content: {
    flex: 1,
    padding: Spacing.lg,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeFeatured: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.accentPrimary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  badgeFeaturedText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  xpPill: {
    backgroundColor: 'rgba(255, 184, 0, 0.2)',
    borderWidth: Borders.hairline,
    borderColor: Colors.accentReward,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  xpPillText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.black,
  },
  bottomSection: {
    gap: Spacing.xs,
  },
  metaRow: {
    marginBottom: Spacing.xxs,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h2,
    lineHeight: Typography.lineHeights.h2,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: Typography.letterSpacing.snug,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    lineHeight: Typography.lineHeights.bodySm,
    marginTop: Spacing.xxs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: Borders.hairline,
    borderTopColor: 'rgba(54, 60, 74, 0.6)',
  },
  actionLabel: {
    color: Colors.accentPrimary,
    fontSize: Typography.sizes.buttonSm,
    fontWeight: Typography.weights.extraBold,
    letterSpacing: Typography.letterSpacing.wider,
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: Radii.full,
    backgroundColor: Colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
