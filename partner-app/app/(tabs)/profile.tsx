import React from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { usePartnerAuth } from "@/context/PartnerAuthContext";
import { BASE_URL } from "@/config/api";
import { Nocturne } from "@/constants/nocturne";

export default function PartnerProfileScreen() {
  const router = useRouter();
  const { partner, logout } = usePartnerAuth();

  const handleLogoutPress = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to sign out of the DineQuest Partner Portal?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/(auth)/login");
          },
        },
      ]
    );
  };

  const businessName = partner?.businessName || "DineQuest Partner";
  const ownerName = partner?.ownerName || "Venue Manager";
  const email = partner?.email || "—";
  const phone = partner?.phone || "—";
  const category = partner?.category || "Dining Partner";
  const city = partner?.city || "—";
  const partnerId = partner?.id || "—";

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTag}>ACCOUNT & SETTINGS</Text>
          <Text style={styles.title}>Partner Profile</Text>
          <Text style={styles.subtitle}>
            Registered establishment credentials & operational status.
          </Text>
        </View>

        {/* Business Identity Card */}
        <View style={styles.card}>
          <View style={styles.businessHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {businessName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.businessMeta}>
              <Text style={styles.businessName}>{businessName}</Text>
              <Text style={styles.ownerText}>Manager: {ownerName}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Details List */}
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>BUSINESS CATEGORY</Text>
            <Text style={styles.infoValue}>{category}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>CONTACT EMAIL</Text>
            <Text style={styles.infoValue}>{email}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>CONTACT PHONE</Text>
            <Text style={styles.infoValue}>{phone}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>OPERATING CITY</Text>
            <Text style={styles.infoValue}>{city}</Text>
          </View>

          <View style={styles.statusBox}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>AUTHENTICATED & ACTIVE</Text>
          </View>
        </View>

        {/* System / Operational Info Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Operational Information</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>PARTNER ID</Text>
            <Text style={styles.monoValue} numberOfLines={1}>
              {partnerId}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>API GATEWAY</Text>
            <Text style={styles.monoValue} numberOfLines={1}>
              {BASE_URL}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>VERIFICATION METHOD</Text>
            <Text style={styles.infoValue}>Dynamic QR & PIN</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>APP VERSION</Text>
            <Text style={styles.infoValue}>1.0.0 (V1 Production)</Text>
          </View>
        </View>

        {/* Log Out Button */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogoutPress}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutButtonText}>LOG OUT OF PORTAL</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Nocturne.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  headerTag: {
    ...Nocturne.typography.caption,
    color: Nocturne.colors.primary,
    marginBottom: 4,
  },
  title: {
    ...Nocturne.typography.title1,
    marginBottom: 4,
  },
  subtitle: {
    ...Nocturne.typography.body,
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    lineHeight: 18,
  },
  card: {
    backgroundColor: Nocturne.colors.surface,
    borderRadius: Nocturne.radii.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: Nocturne.colors.border,
    marginBottom: 16,
  },
  businessHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Nocturne.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Nocturne.colors.borderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Nocturne.colors.primary,
    fontSize: 20,
    fontWeight: "800",
  },
  businessMeta: {
    flex: 1,
    marginLeft: 14,
  },
  businessName: {
    ...Nocturne.typography.title2,
    fontSize: 19,
  },
  ownerText: {
    fontSize: 13,
    color: Nocturne.colors.textMuted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Nocturne.colors.border,
    marginVertical: 16,
  },
  cardTitle: {
    ...Nocturne.typography.title2,
    fontSize: 15,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  infoLabel: {
    ...Nocturne.typography.caption,
    fontSize: 10,
  },
  infoValue: {
    fontSize: 13,
    color: Nocturne.colors.textPrimary,
    fontWeight: "600",
  },
  monoValue: {
    fontSize: 11,
    color: Nocturne.colors.textSecondary,
    fontFamily: "monospace",
    maxWidth: "60%",
  },
  statusBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Nocturne.colors.successBg,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Nocturne.radii.sm,
    borderWidth: 1,
    borderColor: Nocturne.colors.successBorder,
    marginTop: 8,
    gap: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Nocturne.colors.success,
  },
  statusText: {
    color: Nocturne.colors.success,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  logoutButton: {
    height: 50,
    borderRadius: Nocturne.radii.md,
    backgroundColor: Nocturne.colors.errorBg,
    borderWidth: 1,
    borderColor: Nocturne.colors.errorBorder,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  logoutButtonText: {
    color: Nocturne.colors.error,
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
});
