import React from 'react';
import {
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

export type MissionStatus = 'active' | 'verifying' | 'completed' | 'abandoned';

export interface MissionStep {
  id: string;
  label: string;
  isCompleted: boolean;
  isActive?: boolean;
}

export interface MissionProgressProps {
  status: MissionStatus;
  venueName: string;
  steps: MissionStep[];
  distance?: string;
  targetXP?: number;
  style?: StyleProp<ViewStyle>;
}

export const MissionProgress: React.FC<MissionProgressProps> = ({
  status,
  venueName,
  steps,
  distance,
  targetXP,
  style,
}) => {
  const statusLabels: Record<MissionStatus, { label: string; color: string }> = {
    active: { label: 'MISSION IN PROGRESS', color: Colors.accentPrimary },
    verifying: { label: 'VERIFYING TELEMETRY', color: Colors.accentInfo },
    completed: { label: 'MISSION ACCOMPLISHED', color: Colors.accentSuccess },
    abandoned: { label: 'MISSION ABORTED', color: Colors.accentDanger },
  };

  const currentStatus = statusLabels[status];

  return (
    <View style={[styles.container, style]}>
      {/* Top Status Banner */}
      <View style={styles.headerRow}>
        <View style={[styles.statusBadge, { borderColor: currentStatus.color }]}>
          <View style={[styles.pulseDot, { backgroundColor: currentStatus.color }]} />
          <Text style={[styles.statusText, { color: currentStatus.color }]}>
            {currentStatus.label}
          </Text>
        </View>

        {targetXP !== undefined && (
          <View style={styles.xpPill}>
            <Ionicons name="flash" size={11} color={Colors.accentReward} />
            <Text style={styles.xpText}>+{targetXP} XP</Text>
          </View>
        )}
      </View>

      {/* Venue Header */}
      <View style={styles.venueSection}>
        <Text style={styles.venueName} numberOfLines={1}>
          {venueName}
        </Text>
        {distance && (
          <View style={styles.distanceRow}>
            <Ionicons name="location" size={12} color={Colors.accentPrimary} />
            <Text style={styles.distanceText}>{distance} away</Text>
          </View>
        )}
      </View>

      {/* Step Tracker */}
      <View style={styles.stepsContainer}>
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;

          return (
            <View key={step.id} style={styles.stepRow}>
              {/* Step indicator circle and vertical connector line */}
              <View style={styles.stepTrackCol}>
                <View
                  style={[
                    styles.stepCircle,
                    step.isCompleted && styles.stepCompletedCircle,
                    step.isActive && styles.stepActiveCircle,
                  ]}
                >
                  {step.isCompleted ? (
                    <Ionicons name="checkmark" size={12} color={Colors.textInverse} />
                  ) : step.isActive ? (
                    <View style={styles.innerActiveDot} />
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

              {/* Step Label */}
              <View style={styles.stepContentCol}>
                <Text
                  style={[
                    styles.stepLabel,
                    step.isCompleted && styles.stepCompletedLabel,
                    step.isActive && styles.stepActiveLabel,
                  ]}
                >
                  {step.label}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: Radii.lg,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderSubtle,
    padding: Spacing.lg,
    ...Elevation.card,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
    borderWidth: Borders.hairline,
    backgroundColor: Colors.surfaceElevated,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: Radii.full,
  },
  statusText: {
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.black,
    letterSpacing: Typography.letterSpacing.wider,
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
    backgroundColor: 'rgba(255, 184, 0, 0.15)',
    borderWidth: Borders.hairline,
    borderColor: 'rgba(255, 184, 0, 0.3)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radii.sm,
  },
  xpText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.extraBold,
  },
  venueSection: {
    marginBottom: Spacing.lg,
  },
  venueName: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.h3,
    fontWeight: Typography.weights.extraBold,
    marginBottom: Spacing.xxs,
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xxs,
  },
  distanceText: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  stepsContainer: {
    paddingLeft: Spacing.xs,
  },
  stepRow: {
    flexDirection: 'row',
    minHeight: 38,
  },
  stepTrackCol: {
    alignItems: 'center',
    width: 24,
    marginRight: Spacing.sm,
  },
  stepCircle: {
    width: 20,
    height: 20,
    borderRadius: Radii.full,
    backgroundColor: Colors.surfaceInteractive,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCompletedCircle: {
    backgroundColor: Colors.accentSuccess,
    borderColor: Colors.accentSuccess,
  },
  stepActiveCircle: {
    borderColor: Colors.accentPrimary,
    backgroundColor: 'rgba(212, 255, 0, 0.15)',
  },
  innerActiveDot: {
    width: 6,
    height: 6,
    borderRadius: Radii.full,
    backgroundColor: Colors.accentPrimary,
  },
  stepNumber: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.borderSubtle,
    marginVertical: 2,
  },
  connectorCompleted: {
    backgroundColor: Colors.accentSuccess,
  },
  stepContentCol: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingTop: 1,
    paddingBottom: Spacing.md,
  },
  stepLabel: {
    color: Colors.textTertiary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.medium,
  },
  stepCompletedLabel: {
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  stepActiveLabel: {
    color: Colors.textPrimary,
    fontWeight: Typography.weights.bold,
  },
});

