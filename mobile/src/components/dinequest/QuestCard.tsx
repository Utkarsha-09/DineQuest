import React from 'react';
import {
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
import { PhotoPlate } from './PhotoPlate';

export interface QuestCardData {
  id: string;
  title: string;
  category: string;
  xp: number;
  distance?: string;
  difficulty?: string;
  image?: ImageSourcePropType | string;
  isCompleted?: boolean;
  experienceId?: string;
  experienceName?: string;
}

export interface QuestCardProps {
  quest: QuestCardData;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const QuestCard: React.FC<QuestCardProps> = ({
  quest,
  onPress,
  style,
  testID,
}) => {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`Quest: ${quest.title}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        quest.isCompleted && styles.completedContainer,
        pressed && styles.pressed,
        style,
      ]}
    >
      {/* Thumbnail Left */}
      <View style={styles.thumbnailContainer}>
        <PhotoPlate
          source={quest.image}
          category={quest.category}
          radius="md"
          scrim="none"
          compact
          style={styles.thumbnail}
        />
        {quest.isCompleted && (
          <View style={styles.completedOverlay}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.accentSuccess} />
          </View>
        )}
      </View>

      {/* Info Column Right */}
      <View style={styles.infoCol}>
        <QuestMeta
          category={quest.category}
          distance={quest.distance}
          difficulty={quest.difficulty}
          size="sm"
        />

        <Text style={styles.title} numberOfLines={2}>
          {quest.title}
        </Text>

        <View style={styles.bottomRow}>
          <View style={styles.xpTag}>
            <Ionicons
              name="flash"
              size={12}
              color={quest.isCompleted ? Colors.textTertiary : Colors.accentReward}
            />
            <Text
              style={[
                styles.xpTagText,
                quest.isCompleted && styles.completedText,
              ]}
            >
              +{quest.xp} XP
            </Text>
          </View>

          <View style={styles.arrowChevron}>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={quest.isCompleted ? Colors.textTertiary : Colors.textSecondary}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.md,
    ...Elevation.card,
  },
  completedContainer: {
    opacity: 0.75,
    borderColor: Colors.borderSubtle,
  },
  pressed: {
    backgroundColor: Colors.surfaceInteractiveHover,
    borderColor: Colors.borderStrong,
    transform: [{ scale: 0.99 }],
  },
  thumbnailContainer: {
    width: 84,
    height: 84,
    borderRadius: Radii.md,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  completedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10, 11, 13, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    marginLeft: Spacing.md,
    justifyContent: 'space-between',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h4,
    lineHeight: Typography.lineHeights.h4,
    fontWeight: Typography.weights.bold,
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  xpTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
  },
  xpTagText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.extraBold,
  },
  completedText: {
    color: Colors.textTertiary,
  },
  arrowChevron: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
