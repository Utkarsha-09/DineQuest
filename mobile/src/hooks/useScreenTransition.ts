/**
 * useScreenTransition
 * Night Luxe V2 — Branded screen-entry transition hook
 *
 * Returns `showLoader` (boolean) that is `true` for `duration` ms after
 * the screen is focused (via Expo Router's useFocusEffect).
 *
 * Usage:
 *   const showLoader = useScreenTransition(700);
 *
 * Then in JSX:
 *   {showLoader && (
 *     <DineQuestTransitionLoader
 *       visible
 *       icon="compass"
 *       title="Opening Home"
 *       duration={700}
 *     />
 *   )}
 *
 * Notes:
 * - Only fires on first focus or on re-focus after blur.
 * - Does NOT fire on every render.
 * - Does NOT add any delay to real API calls.
 * - Timer is cleared on blur to avoid stale state.
 */

import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

export function useScreenTransition(duration = 700): boolean {
  const [showLoader, setShowLoader] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Show loader when this screen gains focus
      setShowLoader(true);

      // Auto-hide after duration
      timerRef.current = setTimeout(() => {
        setShowLoader(false);
      }, duration);

      return () => {
        // Cleanup on blur
        if (timerRef.current) {
          clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        setShowLoader(false);
      };
    }, [duration])
  );

  return showLoader;
}

