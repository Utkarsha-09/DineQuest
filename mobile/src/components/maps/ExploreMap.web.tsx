
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  Pressable,
} from "react-native";

import { Borders, Colors, Radii, Spacing, Typography } from "../../constants/tokens";
import { ExploreMapProps } from "./ExploreMap.types";

export default function ExploreMap({
  items,
  selectedItemId,
  onSelectItem,
  getIconForCategory,
}: ExploreMapProps) {
  const locatedItems = items.filter((item) => item.coordinates);

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {locatedItems.map((item, index) => {
          const selected = selectedItemId === item.id;

          return (
            <Pressable
              key={item.id}
              onPress={() => onSelectItem(item)}
              style={[
                styles.destination,
                selected && styles.destinationSelected,
                item.isSponsored && styles.destinationSponsored,
              ]}
            >
              <Text style={styles.emoji}>
                {getIconForCategory(item.category)}
              </Text>

              <Text style={styles.title} numberOfLines={1}>
                {item.title}
              </Text>

              <Text style={styles.location} numberOfLines={1}>
                {item.venueName || item.city || "Nearby"}
              </Text>

              {item.xpReward > 0 && (
                <Text style={styles.xp}>+{item.xpReward} XP</Text>
              )}

              <Text style={styles.pinNumber}>{index + 1}</Text>
            </Pressable>
          );
        })}
      </View>

      {locatedItems.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            No destinations with map coordinates yet.
          </Text>
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {locatedItems.length} MAPPED DESTINATIONS
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#141412",
    padding: Spacing.sm,
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    justifyContent: "center",
  },
  destination: {
    width: "46%",
    minHeight: 75,
    padding: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: Borders.hairline,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
  },
  destinationSelected: {
    borderColor: Colors.accentPrimary,
    backgroundColor: Colors.surfaceCard,
  },
  destinationSponsored: {
    borderColor: Colors.accentReward,
  },
  emoji: {
    fontSize: 20,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: "bold",
    marginTop: 3,
  },
  location: {
    color: Colors.textSecondary,
    fontSize: 10,
    marginTop: 2,
  },
  xp: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: "bold",
    marginTop: 3,
  },
  pinNumber: {
    position: "absolute",
    top: 4,
    right: 7,
    color: Colors.textTertiary,
    fontSize: 9,
  },
  empty: {
    alignItems: "center",
    padding: Spacing.md,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
  },
  footer: {
    marginTop: Spacing.sm,
    alignItems: "center",
  },
  footerText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: "bold",
  },
});
