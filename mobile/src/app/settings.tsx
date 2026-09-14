import React from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";

export default function SettingsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View>
            <Text style={styles.title}>SETTINGS</Text>
            <Text style={styles.subtitle}>
              Manage your Explorer account
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.row}
          onPress={() => router.push("/account")}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Open account settings"
        >
          <View style={styles.icon}>
            <Text style={styles.iconText}>●</Text>
          </View>
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>ACCOUNT</Text>
            <Text style={styles.rowSubtitle}>
              Manage your account and access
            </Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },
  content: {
    flex: 1,
    padding: 18,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#3D2453",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 32,
    lineHeight: 34,
    marginTop: -4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  subtitle: {
    color: "#9787A5",
    fontSize: 13,
    marginTop: 5,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 18,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    color: "#B96AFF",
    fontSize: 22,
  },
  rowText: {
    flex: 1,
    marginLeft: 13,
  },
  rowTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  rowSubtitle: {
    color: "#8F7DA0",
    fontSize: 11,
    marginTop: 4,
  },
  chevron: {
    color: "#B96AFF",
    fontSize: 28,
    marginLeft: 10,
  },
});
