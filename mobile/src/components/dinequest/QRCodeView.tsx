import React, { useMemo } from "react";
import { StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { toQR } from "toqr";

export interface QRCodeViewProps {
  value: string;
  size?: number;
  backgroundColor?: string;
  color?: string;
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

interface RectRun {
  x: number;
  y: number;
  width: number;
}

export function QRCodeView({
  value,
  size = 200,
  backgroundColor = "#FFFFFF",
  color = "#0B0B0A",
  padding = 16,
  style,
}: QRCodeViewProps) {
  const { runs, matrixSize } = useMemo(() => {
    if (!value) {
      return { runs: [], matrixSize: 0 };
    }

    try {
      const qrBits = toQR(value);
      const side = Math.round(Math.sqrt(qrBits.length));
      const extractedRuns: RectRun[] = [];

      for (let y = 0; y < side; y++) {
        let runStart = -1;
        for (let x = 0; x < side; x++) {
          const isDark = qrBits[y * side + x] === 1;
          if (isDark && runStart === -1) {
            runStart = x;
          } else if (!isDark && runStart !== -1) {
            extractedRuns.push({
              x: runStart,
              y,
              width: x - runStart,
            });
            runStart = -1;
          }
        }
        if (runStart !== -1) {
          extractedRuns.push({
            x: runStart,
            y,
            width: side - runStart,
          });
        }
      }

      return { runs: extractedRuns, matrixSize: side };
    } catch (err) {
      console.error("Failed to generate QR matrix:", err);
      return { runs: [], matrixSize: 0 };
    }
  }, [value]);

  const innerSize = Math.max(10, size - padding * 2);
  const cellSize = matrixSize > 0 ? innerSize / matrixSize : 0;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          backgroundColor,
          padding,
        },
        style,
      ]}
    >
      <View
        style={{
          width: innerSize,
          height: innerSize,
          position: "relative",
        }}
      >
        {runs.map((run, idx) => (
          <View
            key={`qr-rect-${idx}`}
            style={{
              position: "absolute",
              left: run.x * cellSize,
              top: run.y * cellSize,
              width: run.width * cellSize,
              height: cellSize + 0.3, // Slight overlap to prevent subpixel hairline gaps
              backgroundColor: color,
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
