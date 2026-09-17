import React, { useState } from 'react';
import {
  Image,
  ImageSourcePropType,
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
  Radii,
  Spacing,
  Typography,
} from '../../constants/tokens';

export type PhotoCategory =
  | 'cafe'
  | 'food'
  | 'dining'
  | 'restaurant'
  | 'heritage'
  | 'architecture'
  | 'nightlife'
  | 'culture'
  | 'adventure'
  | 'outdoors'
  | string;

export interface PhotoPlateProps {
  source?: ImageSourcePropType | string | null;
  category?: PhotoCategory;
  height?: number;
  aspectRatio?: number;
  radius?: keyof typeof Radii;
  scrim?: 'none' | 'bottom' | 'dual' | 'ambient';
  compact?: boolean;
  showPlaceholderText?: boolean;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const getCategoryPlaceholder = (
  category?: string
): { icon: keyof typeof Ionicons.glyphMap; label: string } => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('cafe') || cat.includes('coffee')) {
    return { icon: 'cafe-outline', label: 'ARTISANAL CAFÉ' };
  }
  if (cat.includes('food') || cat.includes('dining') || cat.includes('restaurant')) {
    return { icon: 'restaurant-outline', label: 'CULINARY DISCOVERY' };
  }
  if (cat.includes('heritage') || cat.includes('monument') || cat.includes('history')) {
    return { icon: 'business-outline', label: 'HISTORIC HERITAGE' };
  }
  if (cat.includes('architecture') || cat.includes('landmark')) {
    return { icon: 'cube-outline', label: 'URBAN ARCHITECTURE' };
  }
  if (cat.includes('nightlife') || cat.includes('bar') || cat.includes('club')) {
    return { icon: 'moon-outline', label: 'NIGHTLIFE & SOCIAL' };
  }
  if (cat.includes('outdoor') || cat.includes('nature') || cat.includes('park')) {
    return { icon: 'leaf-outline', label: 'OUTDOOR EXPEDITION' };
  }
  return { icon: 'compass-outline', label: 'CITY DISCOVERY' };
};

/**
 * PhotoPlate — Cinematic Image Container for DineQuest Night Luxe
 *
 * Provides:
 * - Clean aspect ratio / fixed height framing
 * - Multi-stop dark gradient overlays for typography legibility
 * - Graceful warm charcoal placeholder with category insignia when no photo is loaded
 * - Strict adherence to Night Luxe visual tokens
 */
export const PhotoPlate: React.FC<PhotoPlateProps> = ({
  source,
  category,
  height,
  aspectRatio,
  radius = 'lg',
  scrim = 'bottom',
  compact = false,
  showPlaceholderText = false,
  children,
  style,
  testID,
}) => {
  const [loadFailed, setLoadFailed] = useState(false);

  const hasValidSource =
    !loadFailed &&
    source !== undefined &&
    source !== null &&
    (typeof source === 'number' || (typeof source === 'string' && source.trim().length > 0));

  const imageSource: ImageSourcePropType | undefined =
    typeof source === 'string' ? { uri: source } : source || undefined;

  const placeholderInfo = getCategoryPlaceholder(category);

  const containerStyle: ViewStyle = {
    borderRadius: Radii[radius],
    ...(height ? { height } : {}),
    ...(aspectRatio ? { aspectRatio } : {}),
  };

  return (
    <View
      testID={testID}
      style={[styles.container, containerStyle, style]}
    >
      {hasValidSource && imageSource ? (
        <>
          <Image
            source={imageSource}
            style={styles.image}
            resizeMode="cover"
            onError={() => setLoadFailed(true)}
          />

          {/* Multi-stop Scrim Overlays for Readability */}
          {scrim === 'dual' && <View style={styles.scrimTop} />}
          {(scrim === 'bottom' || scrim === 'dual') && <View style={styles.scrimBottom} />}
          {scrim === 'ambient' && <View style={styles.scrimAmbient} />}
        </>
      ) : (
        /* Graceful Warm Charcoal Placeholder — Non-competing category insignia */
        <View style={[styles.placeholderContainer, compact && styles.placeholderCompact]}>
          <View style={[styles.placeholderIconPill, compact && styles.placeholderIconPillCompact]}>
            <Ionicons
              name={placeholderInfo.icon}
              size={compact ? 20 : 34}
              color={Colors.accentReward}
            />
          </View>
          {showPlaceholderText && !compact && (
            <>
              <Text style={styles.placeholderLabel}>{placeholderInfo.label}</Text>
              <Text style={styles.placeholderSub}>Curated Destination</Text>
            </>
          )}
          {!compact && (scrim === 'bottom' || scrim === 'dual') && (
            <View style={styles.scrimBottom} pointerEvents="none" />
          )}
        </View>
      )}

      {/* Foreground Content */}
      {children && <View style={styles.contentOverlay}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceCard,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  scrimTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: 'rgba(11, 11, 10, 0.40)',
  },
  scrimBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 180,
    backgroundColor: 'rgba(11, 11, 10, 0.90)',
  },
  scrimAmbient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11, 11, 10, 0.55)',
  },
  placeholderContainer: {
    flex: 1,
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl * 1.5,
    gap: Spacing.xs,
  },
  placeholderCompact: {
    minHeight: undefined,
    height: '100%',
    width: '100%',
    padding: Spacing.xs,
    paddingBottom: Spacing.xs,
    gap: 0,
  },
  placeholderIconPill: {
    width: 64,
    height: 64,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(245, 185, 66, 0.10)',
    borderWidth: Borders.hairline,
    borderColor: 'rgba(245, 185, 66, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  placeholderIconPillCompact: {
    width: 36,
    height: 36,
    marginBottom: 0,
  },
  placeholderLabel: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.bold,
    letterSpacing: Typography.letterSpacing.wider,
    textAlign: 'center',
  },
  placeholderSub: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.meta,
    letterSpacing: Typography.letterSpacing.wide,
  },
  contentOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
