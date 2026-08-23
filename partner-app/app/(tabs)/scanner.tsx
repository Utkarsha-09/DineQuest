import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import {
  Stack,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import * as SecureStore from "expo-secure-store";

const API_URL = "http://192.168.1.17:5000";

export default function ScannerScreen() {
  // Get the session ID passed from the Home screen
  const { sessionId: routeSessionId } =
    useLocalSearchParams<{
      sessionId?: string;
    }>();

  const router = useRouter();

  const [permission, requestPermission] =
    useCameraPermissions();

  const [scanned, setScanned] = useState(false);

  // Automatically fill the session ID received from Home
  const [sessionId, setSessionId] =
    useState(routeSessionId || "");

  const [loading, setLoading] = useState(false);

  // ======================================================
  // HANDLE QR SCAN
  // ======================================================

  const handleBarcodeScanned = async ({
    data,
  }: {
    data: string;
  }) => {
    if (scanned || loading) {
      return;
    }

    setScanned(true);

    if (!sessionId.trim()) {
      Alert.alert(
        "Session ID required",
        "No active Quest Session ID was provided."
      );

      setScanned(false);
      return;
    }

    try {
      setLoading(true);

      // Get securely stored Partner JWT
      const partnerToken =
        await SecureStore.getItemAsync(
          "partnerToken"
        );

      if (!partnerToken) {
        throw new Error(
          "Partner login session not found. Please log in again."
        );
      }

      // Send QR verification request
      const response = await fetch(
        `${API_URL}/api/quest-completions/partner/verify`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${partnerToken}`,
          },

          body: JSON.stringify({
            sessionId: sessionId.trim(),
            qrCode: data,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Quest verification failed"
        );
      }

      // ==================================================
      // SUCCESS
      // ==================================================

      Alert.alert(
        "Quest Completed 🎉",
        `${result.participant?.name || "Participant"} completed ${
          result.quest?.title || "the quest"
        }.\n\nXP earned: ${
          result.reward?.totalXPEarned || 0
        }`,
        [
          {
          text: "Back to Explorers",
onPress: () => {
  router.replace("/(tabs)");
},
          },
        ]
      );
    } catch (error) {
      console.error(
        "QR verification error:",
        error
      );

      Alert.alert(
        "Verification Failed",
        error instanceof Error
          ? error.message
          : "Unable to verify the quest."
      );

      setScanned(false);
    } finally {
      setLoading(false);
    }
  };

  // ======================================================
  // CAMERA PERMISSION CHECK
  // ======================================================

  if (!permission) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.text}>
          Checking camera permission...
        </Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.title}>
          Camera Permission Required
        </Text>

        <Text style={styles.description}>
          DineQuest Partner needs camera access
          to scan participant QR codes.
        </Text>

        <TouchableOpacity
          style={styles.button}
          onPress={requestPermission}
        >
          <Text style={styles.buttonText}>
            Allow Camera
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // ======================================================
  // SCANNER SCREEN
  // ======================================================

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: "Scan Quest QR",
          headerShown: true,
        }}
      />

      <View style={styles.header}>
        <Text style={styles.title}>
          Verify Quest
        </Text>

        <Text style={styles.description}>
          Scan the participant's QR code to
          verify this quest.
        </Text>
      </View>

      {/* Session ID is automatically provided */}
      <TextInput
        style={styles.input}
        placeholder="Quest Session ID"
        placeholderTextColor="#888"
        value={sessionId}
        onChangeText={setSessionId}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!routeSessionId}
      />

      {/* CAMERA */}
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
          onBarcodeScanned={
            scanned
              ? undefined
              : handleBarcodeScanned
          }
        />

        {/* Scan box */}
        <View style={styles.scanBox}>
          <View style={styles.cornerTopLeft} />
          <View style={styles.cornerTopRight} />
          <View style={styles.cornerBottomLeft} />
          <View style={styles.cornerBottomRight} />
        </View>
      </View>

      {/* FOOTER */}
      <View style={styles.footer}>
        {loading ? (
          <Text style={styles.status}>
            Verifying quest...
          </Text>
        ) : scanned ? (
          <Text style={styles.status}>
            Processing QR code...
          </Text>
        ) : (
          <Text style={styles.status}>
            Point the camera at the participant's
            QR code
          </Text>
        )}

        {scanned && !loading && (
          <TouchableOpacity
            style={styles.button}
            onPress={() =>
              setScanned(false)
            }
          >
            <Text style={styles.buttonText}>
              Scan Again
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "#000",
  },

  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },

  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 8,
  },

  description: {
    fontSize: 15,
    lineHeight: 22,
    color: "#bbb",
  },

  text: {
    color: "#fff",
    fontSize: 16,
  },

  input: {
    marginHorizontal: 20,
    marginBottom: 16,
    paddingHorizontal: 16,
    height: 50,
    borderRadius: 10,
    backgroundColor: "#fff",
    color: "#111",
    fontSize: 14,
  },

  cameraContainer: {
    flex: 1,
    marginHorizontal: 20,
    overflow: "hidden",
    borderRadius: 20,
    position: "relative",
  },

  camera: {
    flex: 1,
  },

  scanBox: {
    position: "absolute",
    width: 240,
    height: 240,
    top: "50%",
    left: "50%",
    marginLeft: -120,
    marginTop: -120,
  },

  cornerTopLeft: {
    position: "absolute",
    width: 40,
    height: 40,
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderColor: "#fff",
  },

  cornerTopRight: {
    position: "absolute",
    width: 40,
    height: 40,
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderColor: "#fff",
  },

  cornerBottomLeft: {
    position: "absolute",
    width: 40,
    height: 40,
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderColor: "#fff",
  },

  cornerBottomRight: {
    position: "absolute",
    width: 40,
    height: 40,
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderColor: "#fff",
  },

  footer: {
    padding: 20,
    alignItems: "center",
  },

  status: {
    color: "#fff",
    textAlign: "center",
    fontSize: 15,
    marginBottom: 12,
  },

  button: {
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 10,
    backgroundColor: "#fff",
  },

  buttonText: {
    color: "#111",
    fontSize: 16,
    fontWeight: "700",
  },
});