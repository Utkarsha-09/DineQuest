
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
} from "react-native-maps";

import { Borders, Colors, Elevation, Radii, Typography } from "../../constants/tokens";
import { ExploreMapProps } from "./ExploreMap.types";

const DARK_MAP_STYLE = [
  {
    elementType: "geometry",
    stylers: [{ color: "#141412" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#8f8f85" }],
  },
  {
    elementType: "labels.text.stroke",
    stylers: [{ color: "#141412" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#292923" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#101b20" }],
  },
];

export default function ExploreMap({
  items,
  region,
  selectedItemId,
  onSelectItem,
  getIconForCategory,
}: ExploreMapProps) {
  return (
    <MapView
      provider={PROVIDER_GOOGLE}
      style={styles.map}
      customMapStyle={DARK_MAP_STYLE}
      initialRegion={region}
      zoomEnabled
      scrollEnabled
      loadingEnabled
      loadingIndicatorColor={Colors.accentPrimary}
      loadingBackgroundColor={Colors.surfaceCard}
    >
      {items
        .filter((item) => item.coordinates)
        .map((item) => {
          const isSelected = selectedItemId === item.id;

          return (
            <Marker
              key={item.id}
              coordinate={{
                latitude: item.coordinates!.latitude,
                longitude: item.coordinates!.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
              onPress={() => onSelectItem(item)}
            >
              <View
                style={[
                  styles.markerContainer,
                  isSelected && styles.markerContainerSelected,
                  item.isSponsored && styles.markerContainerSponsored,
                ]}
              >
                <Text style={styles.markerEmoji}>
                  {getIconForCategory(item.category)}
                </Text>

                {item.xpReward > 0 && (
                  <View
                    style={[
                      styles.markerXPTag,
                      isSelected && styles.markerXPTagSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.markerXPText,
                        isSelected && styles.markerXPTextSelected,
                      ]}
                    >
                      +{item.xpReward}
                    </Text>
                  </View>
                )}
              </View>
            </Marker>
          );
        })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: "100%",
    height: "100%",
  },
  markerContainer: {
    alignItems: "center",
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    padding: 5,
    ...Elevation.card,
  },
  markerContainerSelected: {
    borderColor: Colors.accentPrimary,
    backgroundColor: Colors.surfaceCard,
  },
  markerContainerSponsored: {
    borderColor: Colors.accentReward,
  },
  markerEmoji: {
    fontSize: 16,
  },
  markerXPTag: {
    position: "absolute",
    top: -8,
    right: -12,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radii.full,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: Borders.hairline,
    borderColor: "rgba(245, 185, 66, 0.4)",
  },
  markerXPTagSelected: {
    backgroundColor: Colors.accentPrimary,
    borderColor: Colors.accentPrimary,
  },
  markerXPText: {
    color: Colors.accentReward,
    fontSize: Typography.sizes.micro,
    fontWeight: Typography.weights.bold,
  },
  markerXPTextSelected: {
    color: Colors.textInverse,
  },
});
