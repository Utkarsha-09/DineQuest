/**
 * DineQuestTransitionLoader
 * Night Luxe V2 — Branded screen entry transition
 *
 * A lightweight, fully self-contained loading overlay that:
 * - Fades + scales in immediately
 * - Rotates the icon continuously while visible
 * - Fades out after `duration` ms
 * - Requires NO third-party animation libraries
 *
 * Usage:
 *   <DineQuestTransitionLoader
 *     visible={loading}
 *     icon="compass"
 *     title="Opening Home"
 *   />
 */

import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  Colors,
  Spacing,
  Typography,
} from "../../constants/tokens";

// Allowed Ionicons names subset — keeps TypeScript happy
type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

export type TransitionLoaderVariant = "default" | "reward";

export interface DineQuestTransitionLoaderProps {
  /** Whether the loader is currently visible */
  visible: boolean;
  /** Ionicons icon name to rotate */
  icon: IoniconsName;
  /** Primary label — e.g. "Opening Home" */
  title: string;
  /** Optional secondary hint */
  subtitle?: string;
  /**
   * Total duration in ms before the loader auto-hides.
   * Set to 0 to manage visibility externally via `visible` prop.
   * @default 700
   */
  duration?: number;
  /**
   * "default" uses Lime accent.
   * "reward" uses Gold accent (Quest Complete etc.)
   */
  variant?: TransitionLoaderVariant;
  /** Called when the exit fade-out completes */
  onDone?: () => void;
}

export function DineQuestTransitionLoader({
  visible,
  icon,
  title,
  subtitle,
  duration = 700,
  variant = "default",
  onDone,
}: DineQuestTransitionLoaderProps) {
  const [isExiting, setIsExiting] = useState(false);
  const [exited, setExited] = useState(false);
  const isMountedRef = useRef(true);

  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  const rotation = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef<Animated.CompositeAnimation | null>(null);

  const accentColor =
    variant === "reward" ? Colors.accentReward : Colors.accentPrimary;

  const isBlocking = (visible && !exited) || isExiting;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Announce to screen readers
  useEffect(() => {
    if (visible) {
      AccessibilityInfo.announceForAccessibility(title);
    }
  }, [visible, title]);

  useEffect(() => {
    if (visible) {
      setExited(false);
      setIsExiting(false);

      // Reset before animating in
      opacity.setValue(0);
      scale.setValue(0.92);
      rotation.setValue(0);

      // Start continuous spin
      spinAnim.current = Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 1200,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spinAnim.current.start();

      // Fade + scale in
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      // If duration > 0, auto-trigger exit after that time
      if (duration > 0) {
        const exitDelay = Math.max(duration - 220, 100);
        const timer = setTimeout(() => {
          triggerExit();
        }, exitDelay);
        return () => clearTimeout(timer);
      }
    } else {
      // `visible` flipped to false externally — trigger exit
      if (!exited) {
        triggerExit();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, duration]);

  function triggerExit() {
    spinAnim.current?.stop();
    setIsExiting(true);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.96,
        duration: 200,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished && isMountedRef.current) {
        setIsExiting(false);
        setExited(true);
        if (onDone) {
          onDone();
        }
      }
    });
  }

  if (!isBlocking) {
    return null;
  }

  const spinDeg = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity,
          transform: [{ scale }],
        },
      ]}
      pointerEvents="auto"
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      accessibilityLabel={title}
      accessibilityLiveRegion="polite"
      importantForAccessibility="yes"
    >
      <View style={styles.loaderContent}>
        {/* Rotating icon */}
        <Animated.View
          style={[
            styles.iconRing,
            {
              borderColor: accentColor,
              transform: [{ rotate: spinDeg }],
            },
          ]}
        >
          <Ionicons name={icon} size={28} color={accentColor} />
        </Animated.View>

        {/* Labels */}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? (
          <Text style={styles.subtitle}>{subtitle}</Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: Colors.canvas,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 99,
    elevation: 99,
  },

  loaderContent: {
    alignItems: "center",
    gap: Spacing.md,
  },
  iconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceCard,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: Colors.textPrimary,
    fontSize: Typography.sizes.bodySm,
    fontWeight: Typography.weights.semiBold,
    letterSpacing: Typography.letterSpacing.wide,
    textAlign: "center",
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.sizes.meta,
    textAlign: "center",
    marginTop: -Spacing.xs,
  },
});
