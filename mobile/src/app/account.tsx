import React, { useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";

export default function AccountScreen() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = () => {
    Alert.alert(
      "Log out?",
      "You will need to log in again to access your Explorer account.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log out",
          style: "destructive",
          onPress: logout,
        },
      ]
    );
  };

  const logout = async () => {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await AsyncStorage.multiRemove([
        "explorerToken",
        "explorerUser",
      ]);
      router.replace("/login");
    } catch (error) {
      console.error("Explorer logout error:", error);
      setLoggingOut(false);
      Alert.alert(
        "Logout failed",
        "Unable to log out right now. Please try again."
      );
    }
  };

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
            <Text style={styles.title}>ACCOUNT</Text>
            <Text style={styles.subtitle}>
              Manage your Explorer access
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionLabel}>ACCOUNT ACCESS</Text>
          <Text style={styles.description}>
            Sign out of this Explorer account on this device.
          </Text>

          <TouchableOpacity
            style={[
              styles.logoutButton,
              loggingOut && styles.logoutButtonDisabled,
            ]}
            onPress={confirmLogout}
            disabled={loggingOut}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Log out"
          >
            <Text style={styles.logoutText}>
              {loggingOut ? "LOGGING OUT..." : "LOG OUT"}
            </Text>
          </TouchableOpacity>
        </View>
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
  card: {
    padding: 20,
    borderRadius: 20,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#3D2453",
  },
  sectionLabel: {
    color: "#A58CB8",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  description: {
    color: "#9787A5",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
  logoutButton: {
    marginTop: 22,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: "#5A1832",
    borderWidth: 1,
    borderColor: "#B63D68",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButtonDisabled: {
    opacity: 0.6,
  },
  logoutText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },
});
