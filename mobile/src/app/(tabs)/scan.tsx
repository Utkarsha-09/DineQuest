import React, { useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import { useLocalSearchParams, useRouter } from "expo-router";
import { apiRequest } from "../../services/api";

export default function ScanScreen() {
  const router = useRouter();

  const {
    id = "",
    sessionId = "",
    title = "Quest",
    category = "Adventure",
    xp = "100",
    distance = "0 km",
    icon = "⭐",
  } = useLocalSearchParams<{
    id?: string;
    sessionId?: string;
    title?: string;
    category?: string;
    xp?: string;
    distance?: string;
    icon?: string;
  }>();

  const [permission, requestPermission] =
    useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const handleBarcodeScanned = async ({
    data,
    type,
  }: BarcodeScanningResult) => {
    if (scanned || verifying) {
      return;
    }

    if (type !== "qr") {
      return;
    }

    if (!id || !sessionId) {
      setScanned(true);

      Alert.alert(
        "Quest Session Error",
        "This quest session is missing. Please start the quest again.",
        [
          {
            text: "Go Back",
            onPress: () => {
              router.back();
            },
          },
        ]
      );

      return;
    }

    try {
      setScanned(true);
      setVerifying(true);

      console.log("QR scanned:", data);
      console.log("Quest ID:", id);
      console.log("Session ID:", sessionId);

      const result = await apiRequest(
        `/api/quest-completions/${String(id)}/complete`,
        {
          method: "POST",
          body: JSON.stringify({
            qrCode: data,
          }),
        }
      );

      console.log(
        "Quest completion response:",
        result
      );

      if (!result) {
        throw new Error(
          "No response received from server."
        );
      }

      router.replace({
        pathname: "/quest-complete",
        params: {
          title: String(title),
          category: String(category),
          xp: String(xp),
          distance: String(distance),
          icon: String(icon),
          sessionId: String(sessionId),
          questId: String(id),
          totalXP: String(
            result.reward?.totalXP ?? ""
          ),
          level: String(
            result.reward?.level ?? ""
          ),
          adventureScore: String(
            result.reward?.adventureScore ?? ""
          ),
          totalXPEarned: String(
            result.reward?.totalXPEarned ?? ""
          ),
        },
      });
    } catch (error) {
      console.error(
        "Quest completion error:",
        error
      );

      let message =
        "Unable to verify the quest. Please try again.";

      if (error instanceof Error) {
        message = error.message;
      }

      setVerifying(false);

      Alert.alert(
        "Quest Verification Failed",
        message,
        [
          {
            text: "Try Again",
            onPress: () => {
              setScanned(false);
            },
          },
          {
            text: "Go Back",
            style: "cancel",
            onPress: () => {
              router.back();
            },
          },
        ]
      );
    }
  };

  /* =========================
     CAMERA PERMISSION LOADING
  ========================= */

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerMessage}>
          <Text style={styles.loadingText}>
            Loading camera...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  /* =========================
     CAMERA PERMISSION
  ========================= */

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionIcon}>
            📷
          </Text>

          <Text style={styles.permissionTitle}>
            Camera Access Required
          </Text>

          <Text style={styles.permissionText}>
            DineQuest needs access to your camera
            to scan the quest QR code.
          </Text>

          <TouchableOpacity
            style={styles.permissionButton}
            activeOpacity={0.85}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>
              ALLOW CAMERA
            </Text>

            <Text style={styles.arrow}>
              →
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backPermissionButton}
            activeOpacity={0.8}
            onPress={() => router.back()}
          >
            <Text style={styles.backPermissionText}>
              GO BACK
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  /* =========================
     SCANNER
  ========================= */

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>

        {/* HEADER */}

        <TouchableOpacity
          style={styles.backButton}
          activeOpacity={0.8}
          onPress={() => router.back()}
        >
          <Text style={styles.backArrow}>
            ‹
          </Text>

          <Text style={styles.backText}>
            BACK
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>
          QUEST VERIFICATION
        </Text>

        <Text style={styles.title}>
          {verifying
            ? "Verifying quest..."
            : "Scan to complete"}
        </Text>

        <Text style={styles.subtitle}>
          {verifying
            ? "Checking your QR code with DineQuest."
            : "Scan the QR code at the quest location to verify your visit."}
        </Text>

        {/* QUEST INFO */}

        <View style={styles.questInfo}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>
              {icon}
            </Text>
          </View>

          <View style={styles.questText}>
            <Text style={styles.category}>
              {String(category).toUpperCase()}
            </Text>

            <Text
              style={styles.questTitle}
              numberOfLines={2}
            >
              {title}
            </Text>

            <Text style={styles.reward}>
              +{xp} XP
            </Text>
          </View>
        </View>

        {/* CAMERA */}

        <View style={styles.scannerContainer}>
          <View style={styles.scannerFrame}>

            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{
                barcodeTypes: ["qr"],
              }}
              onBarcodeScanned={
                scanned || verifying
                  ? undefined
                  : handleBarcodeScanned
              }
              onCameraReady={() =>
                setCameraReady(true)
              }
            />

            {/* SCANNER CORNERS */}

            <View
              style={[
                styles.corner,
                styles.topLeft,
              ]}
            />

            <View
              style={[
                styles.corner,
                styles.topRight,
              ]}
            />

            <View
              style={[
                styles.corner,
                styles.bottomLeft,
              ]}
            />

            <View
              style={[
                styles.corner,
                styles.bottomRight,
              ]}
            />

            {/* STATUS */}

            <View style={styles.scannerLabel}>
              <Text style={styles.scanHint}>
                {verifying
                  ? "VERIFYING..."
                  : cameraReady
                    ? scanned
                      ? "SCAN PAUSED"
                      : "SCANNING QR CODE..."
                    : "STARTING CAMERA..."}
              </Text>
            </View>

          </View>
        </View>

        <Text style={styles.scanInstruction}>
          Point your camera at the DineQuest
          QR code.
        </Text>

        <View style={styles.secureBadge}>
          <Text style={styles.secureIcon}>
            ✓
          </Text>

          <Text style={styles.secureText}>
            Server QR verification enabled
          </Text>
        </View>

        <Text style={styles.bottomText}>
          Your QR code is verified securely by
          the DineQuest server.
        </Text>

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
    paddingHorizontal: 18,
    paddingTop: 15,
  },

  /* HEADER */

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 18,
  },

  backArrow: {
    color: "#C179FF",
    fontSize: 34,
    lineHeight: 30,
  },

  backText: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
    marginLeft: 5,
  },

  label: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.2,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
    marginTop: 7,
  },

  subtitle: {
    color: "#9787A5",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },

  /* QUEST */

  questInfo: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    marginTop: 18,
    borderRadius: 18,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#5C2A7E",
  },

  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#29103D",
    alignItems: "center",
    justifyContent: "center",
  },

  icon: {
    fontSize: 27,
  },

  questText: {
    flex: 1,
    marginLeft: 12,
  },

  category: {
    color: "#C179FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  questTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "900",
    marginTop: 3,
  },

  reward: {
    color: "#FFB52B",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 4,
  },

  /* CAMERA */

  scannerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  scannerFrame: {
    width: 260,
    height: 260,
    borderRadius: 22,
    backgroundColor: "#12071E",
    borderWidth: 1,
    borderColor: "#6F2B9C",
    overflow: "hidden",
    position: "relative",
  },

  camera: {
    width: "100%",
    height: "100%",
  },

  corner: {
    position: "absolute",
    width: 38,
    height: 38,
    borderColor: "#B96AFF",
    zIndex: 10,
  },

  topLeft: {
    top: 15,
    left: 15,
    borderTopWidth: 3,
    borderLeftWidth: 3,
  },

  topRight: {
    top: 15,
    right: 15,
    borderTopWidth: 3,
    borderRightWidth: 3,
  },

  bottomLeft: {
    bottom: 15,
    left: 15,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
  },

  bottomRight: {
    bottom: 15,
    right: 15,
    borderBottomWidth: 3,
    borderRightWidth: 3,
  },

  scannerLabel: {
    position: "absolute",
    bottom: 25,
    left: 0,
    right: 0,
    alignItems: "center",
  },

  scanHint: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    backgroundColor:
      "rgba(8,2,15,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },

  /* INSTRUCTION */

  scanInstruction: {
    color: "#A899B4",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 17,
    marginBottom: 10,
  },

  /* SECURE BADGE */

  secureBadge: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#4F286C",
  },

  secureIcon: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: "#63328A",
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    textAlign: "center",
    lineHeight: 17,
    marginRight: 6,
  },

  secureText: {
    color: "#A899B4",
    fontSize: 9,
    fontWeight: "800",
  },

  bottomText: {
    color: "#665570",
    textAlign: "center",
    fontSize: 10,
    marginTop: 9,
    marginBottom: 12,
  },

  /* PERMISSION */

  permissionContainer: {
    flex: 1,
    paddingHorizontal: 30,
    alignItems: "center",
    justifyContent: "center",
  },

  permissionIcon: {
    fontSize: 55,
    marginBottom: 20,
  },

  permissionTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },

  permissionText: {
    color: "#9787A5",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 10,
    maxWidth: 300,
  },

  permissionButton: {
    height: 56,
    width: "100%",
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 25,
  },

  permissionButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  arrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginLeft: 10,
  },

  backPermissionButton: {
    marginTop: 18,
    padding: 15,
  },

  backPermissionText: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  /* LOADING */

  centerMessage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingText: {
    color: "#C179FF",
    fontSize: 14,
    fontWeight: "800",
  },
});