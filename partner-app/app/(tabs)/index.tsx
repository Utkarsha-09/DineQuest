import {
  useRouter,
  useFocusEffect,
} from 'expo-router';
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import axios from "axios";
import { io, Socket } from "socket.io-client";
import * as SecureStore from "expo-secure-store";

// ======================================================
// NETWORK CONFIGURATION
// ======================================================

// IMPORTANT:
// Use the SAME computer IP that already worked for login.
//
// Example:
// const SERVER_URL = "http://192.168.1.105:5000";
//
// Do NOT use localhost on the phone.

const SERVER_URL = "http://192.168.1.17:5000";

const API_URL = `${SERVER_URL}/api`;

// ======================================================
// TYPES
// ======================================================

type Partner = {
  _id?: string;
  businessName?: string;
  ownerName?: string;
  email?: string;
  category?: string;
  city?: string;
};

type Participant = {
  sessionId: string;

  participant: {
    id: string;
    name: string;
    email?: string;
    city?: string;
    xp?: number;
    level?: number;
    adventureScore?: number;
  } | null;

  quest: {
    id: string;
    title: string;
    description?: string;
    xpReward?: number;
    badgeName?: string;
    difficulty?: string;
    questType?: string;
  } | null;

  experience: {
    id: string;
    name: string;
    category?: string;
    description?: string;
    address?: string;
    city?: string;
  } | null;

  status: string;
  verificationMethod?: string;
  startedAt?: string;
};

// ======================================================
// APP
// ======================================================

export default function HomeScreen() {
  const router = useRouter();
  // ====================================================
  // LOGIN STATE
  // ====================================================

  const [email, setEmail] = useState(
    "partner@dinequest.com"
  );

  const [password, setPassword] = useState(
    "Partner@12345"
  );

  const [loading, setLoading] = useState(false);

  const [partner, setPartner] =
    useState<Partner | null>(null);

  const [token, setToken] = useState("");

  // ====================================================
  // PARTICIPANT STATE
  // ====================================================

  const [participants, setParticipants] =
    useState<Participant[]>([]);

  const [participantsLoading, setParticipantsLoading] =
    useState(false);

  const [socketConnected, setSocketConnected] =
    useState(false);

  // ====================================================
  // LOGIN
  // ====================================================

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(
        "Missing Information",
        "Please enter your email and password."
      );

      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/partners/login`,
        {
          email: email.trim(),
          password,
        }
      );

      console.log(
        "Partner login response:",
        response.data
      );

      const receivedToken = response.data.token;
      const receivedPartner =
        response.data.partner;

      if (!receivedToken || !receivedPartner) {
        Alert.alert(
          "Login Error",
          "Login succeeded but partner information was not returned."
        );

        return;
      }

await SecureStore.setItemAsync(
  "partnerToken",
  receivedToken
);

setToken(receivedToken);
setPartner(receivedPartner);

      Alert.alert(
        "Login Successful 🎉",
        `Welcome, ${
          receivedPartner.businessName ||
          "Partner"
        }`
      );
    } catch (error: any) {
      console.error(
        "Partner login error:",
        error
      );

      const message =
        error?.response?.data?.message ||
        "Unable to connect to DineQuest.";

      Alert.alert(
        "Login Failed",
        message
      );
    } finally {
      setLoading(false);
    }
  };

  // ====================================================
  // GET ACTIVE PARTICIPANTS
  // ====================================================

  const loadActiveParticipants = async (
    partnerToken: string
  ) => {
    try {
      setParticipantsLoading(true);

      const response = await axios.get(
        `${API_URL}/partners/active-participants`,
        {
          headers: {
            Authorization: `Bearer ${partnerToken}`,
          },
        }
      );

      console.log(
        "Active participants:",
        response.data
      );

      setParticipants(
        response.data.participants || []
      );
    } catch (error: any) {
      console.error(
        "Active participants error:",
        error
      );

      const message =
        error?.response?.data?.message ||
        "Unable to load active participants.";

      Alert.alert(
        "Participants Error",
        message
      );
    } finally {
      setParticipantsLoading(false);
    }
  };

  // ====================================================
  // SOCKET.IO
  // ====================================================

  useEffect(() => {
    if (!token || !partner) {
      return;
    }

    let socket: Socket | null = null;

    try {
      socket = io(SERVER_URL, {
        transports: ["websocket"],
      });

      socket.on("connect", () => {
        console.log(
          "Partner Socket connected:",
          socket?.id
        );

        setSocketConnected(true);

        // Join private partner room
        socket?.emit(
          "partner:join",
          token
        );
      });

      socket.on(
        "partner:joined",
        (data) => {
          console.log(
            "Partner socket room joined:",
            data
          );
        }
      );

      socket.on(
        "partner:error",
        (data) => {
          console.error(
            "Partner socket error:",
            data
          );

          Alert.alert(
            "Live Connection Error",
            data?.message ||
              "Unable to connect to live updates."
          );
        }
      );

      // =================================================
      // NEW QUEST STARTED
      // =================================================

      socket.on(
        "quest:started",
        (data) => {
          console.log(
            "NEW QUEST STARTED:",
            data
          );

          const newParticipant =
            data?.session;

          if (!newParticipant) {
            return;
          }

          setParticipants(
            (currentParticipants) => {
              // Prevent duplicate sessions
              const alreadyExists =
                currentParticipants.some(
                  (item) =>
                    item.sessionId ===
                    newParticipant.sessionId
                );

              if (alreadyExists) {
                return currentParticipants;
              }

              return [
                newParticipant,
                ...currentParticipants,
              ];
            }
          );
        }
      );

      socket.on("disconnect", () => {
        console.log(
          "Partner Socket disconnected"
        );

        setSocketConnected(false);
      });

      socket.on(
        "connect_error",
        (error) => {
          console.error(
            "Socket connection error:",
            error.message
          );

          setSocketConnected(false);
        }
      );
    } catch (error) {
      console.error(
        "Socket setup error:",
        error
      );
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }

      setSocketConnected(false);
    };
  }, [token, partner]);

  // ====================================================
  // LOAD PARTICIPANTS AFTER LOGIN
  // ====================================================

  useFocusEffect(
  React.useCallback(() => {
    if (!token || !partner) {
      return;
    }

    loadActiveParticipants(token);
  }, [token, partner])
);

  // ====================================================
  // LOGGED-IN PARTNER DASHBOARD
  // ====================================================

  if (partner) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={
            styles.dashboard
          }
        >
          <Text style={styles.logo}>
            DINEQUEST
          </Text>

          <Text style={styles.subtitle}>
            PARTNER PORTAL
          </Text>

          {/* PARTNER INFO */}

          <View style={styles.card}>
            <Text style={styles.welcome}>
              Welcome 👋
            </Text>

            <Text style={styles.businessName}>
              {partner.businessName ||
                "DineQuest Partner"}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.info}>
              Owner:{" "}
              {partner.ownerName || "—"}
            </Text>

            <Text style={styles.info}>
              Email:{" "}
              {partner.email || "—"}
            </Text>

            <Text style={styles.info}>
              Category:{" "}
              {partner.category || "—"}
            </Text>

            <Text style={styles.info}>
              City:{" "}
              {partner.city || "—"}
            </Text>

            <View
              style={
                styles.statusContainer
              }
            >
              <Text style={styles.status}>
                ● PARTNER AUTHENTICATED
              </Text>
            </View>
          </View>

          {/* LIVE STATUS */}

          <View style={styles.liveCard}>
            <View
              style={
                styles.liveHeader
              }
            >
              <Text style={styles.liveTitle}>
                LIVE PARTICIPANTS
              </Text>

              <View
                style={[
                  styles.connectionBadge,
                  socketConnected
                    ? styles.connected
                    : styles.disconnected,
                ]}
              >
                <Text
                  style={
                    styles.connectionText
                  }
                >
                  {socketConnected
                    ? "LIVE"
                    : "OFFLINE"}
                </Text>
              </View>
            </View>

            <Text style={styles.liveNumber}>
              {participants.length}
            </Text>

            <Text
              style={styles.liveSubtitle}
            >
              {socketConnected
                ? "Real-time updates enabled ⚡"
                : "Connecting to live updates..."}
            </Text>
          </View>

          {/* PARTICIPANTS */}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Active Explorers
            </Text>

            {participantsLoading ? (
              <View
                style={
                  styles.loadingContainer
                }
              >
                <ActivityIndicator
                  size="large"
                  color="#7C3AED"
                />

                <Text
                  style={
                    styles.loadingText
                  }
                >
                  Loading participants...
                </Text>
              </View>
            ) : participants.length ===
              0 ? (
              <View
                style={styles.emptyCard}
              >
                <Text
                  style={styles.emptyIcon}
                >
                  👥
                </Text>

                <Text
                  style={styles.emptyTitle}
                >
                  No Active Explorers
                </Text>

                <Text
                  style={styles.emptyText}
                >
                  When someone starts one of
                  your quests, they will appear
                  here automatically.
                </Text>
              </View>
            ) : (
              participants.map(
                (item) => (
                  <View
                    key={item.sessionId}
                    style={
                      styles.participantCard
                    }
                  >
                    <View
                      style={
                        styles.participantTop
                      }
                    >
                      <View
                        style={
                          styles.avatar
                        }
                      >
                        <Text
                          style={
                            styles.avatarText
                          }
                        >
                          {item.participant?.name
                            ?.charAt(0)
                            .toUpperCase() ||
                            "?"}
                        </Text>
                      </View>

                      <View
                        style={
                          styles.participantInfo
                        }
                      >
                        <Text
                          style={
                            styles.participantName
                          }
                        >
                          {item.participant
                            ?.name ||
                            "Explorer"}
                        </Text>

                        <Text
                          style={
                            styles.participantCity
                          }
                        >
                          {item.participant
                            ?.city ||
                            "Unknown city"}
                        </Text>
                      </View>

                      <View
                        style={
                          styles.activeBadge
                        }
                      >
                        <Text
                          style={
                            styles.activeBadgeText
                          }
                        >
                          ACTIVE
                        </Text>
                      </View>
                    </View>

                    <View
                      style={styles.divider}
                    />

                    <Text
                      style={
                        styles.questLabel
                      }
                    >
                      CURRENT QUEST
                    </Text>

                    <Text
                      style={
                        styles.questTitle
                      }
                    >
                      {item.quest?.title ||
                        "Quest"}
                    </Text>

                    <Text
                      style={
                        styles.experienceText
                      }
                    >
                      📍{" "}
                      {item.experience
                        ?.name ||
                        "Experience"}
                    </Text>

                    <View
                      style={
                        styles.questMeta
                      }
                    >
                      <Text
                        style={
                          styles.metaText
                        }
                      >
                        XP:{" "}
                        {item.quest
                          ?.xpReward ||
                          0}
                      </Text>

                      <Text
                        style={
                          styles.metaText
                        }
                      >
                        Method:{" "}
                        {item.verificationMethod ||
                          "QR"}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={
                        styles.verifyButton
                      }
                      activeOpacity={0.8}
onPress={() => {
  router.push({
    pathname: "/(tabs)/scanner",
    params: {
      sessionId: item.sessionId,
    },
  });
}}
                    >
                      <Text
                        style={
                          styles.verifyButtonText
                        }
                      >
                        VERIFY PARTICIPANT
                      </Text>
                    </TouchableOpacity>
                  </View>
                )
              )
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ====================================================
  // LOGIN SCREEN
  // ====================================================

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <View
          style={styles.loginContainer}
        >
          <Text style={styles.logo}>
            DINEQUEST
          </Text>

          <Text style={styles.subtitle}>
            PARTNER PORTAL
          </Text>

          <View style={styles.card}>
            <Text style={styles.title}>
              Partner Login
            </Text>

            <Text style={styles.label}>
              EMAIL
            </Text>

            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
              placeholderTextColor="#777"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!loading}
            />

            <Text style={styles.label}>
              PASSWORD
            </Text>

            <TextInput
              style={styles.input}
              value={password}
              onChangeText={
                setPassword
              }
              placeholder="Enter your password"
              placeholderTextColor="#777"
              secureTextEntry
              editable={!loading}
            />

            <TouchableOpacity
              style={[
                styles.button,
                loading &&
                  styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <Text
                  style={
                    styles.buttonText
                  }
                >
                  LOGIN
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>
            DineQuest Partner
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ======================================================
// STYLES
// ======================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B0F",
  },

  keyboard: {
    flex: 1,
  },

  loginContainer: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  dashboard: {
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 50,
  },

  logo: {
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: 4,
    color: "#FFFFFF",
    textAlign: "center",
  },

  subtitle: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 3,
    color: "#A0A0AA",
    textAlign: "center",
  },

  card: {
    marginTop: 35,
    backgroundColor: "#17171D",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#2A2A33",
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
    marginBottom: 28,
  },

  welcome: {
    color: "#A0A0AA",
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },

  businessName: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "900",
  },

  divider: {
    height: 1,
    backgroundColor: "#2A2A33",
    marginVertical: 18,
  },

  info: {
    color: "#C5C5CE",
    fontSize: 15,
    marginBottom: 10,
  },

  label: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#A0A0AA",
    marginBottom: 8,
    marginTop: 14,
  },

  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#33333D",
    backgroundColor: "#101015",
    paddingHorizontal: 16,
    color: "#FFFFFF",
    fontSize: 15,
  },

  button: {
    height: 54,
    borderRadius: 12,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 28,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 1,
  },

  statusContainer: {
    marginTop: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "#102417",
  },

  status: {
    color: "#5EE68A",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1,
  },

  liveCard: {
    marginTop: 18,
    backgroundColor: "#17171D",
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: "#2A2A33",
  },

  liveHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  liveTitle: {
    color: "#A0A0AA",
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 2,
  },

  liveNumber: {
    color: "#FFFFFF",
    fontSize: 52,
    fontWeight: "900",
    marginTop: 8,
    textAlign: "center",
  },

  liveSubtitle: {
    color: "#777783",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },

  connectionBadge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },

  connected: {
    backgroundColor: "#102417",
  },

  disconnected: {
    backgroundColor: "#2A1717",
  },

  connectionText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  section: {
    marginTop: 28,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginBottom: 14,
  },

  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },

  loadingText: {
    color: "#888894",
    marginTop: 12,
    fontSize: 14,
  },

  emptyCard: {
    backgroundColor: "#17171D",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2A2A33",
  },

  emptyIcon: {
    fontSize: 40,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    marginTop: 14,
  },

  emptyText: {
    color: "#777783",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
  },

  participantCard: {
    backgroundColor: "#17171D",
    borderRadius: 18,
    padding: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#2A2A33",
  },

  participantTop: {
    flexDirection: "row",
    alignItems: "center",
  },

  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },

  avatarText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
  },

  participantInfo: {
    flex: 1,
    marginLeft: 14,
  },

  participantName: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  participantCity: {
    color: "#888894",
    fontSize: 12,
    marginTop: 4,
  },

  activeBadge: {
    backgroundColor: "#102417",
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 7,
  },

  activeBadgeText: {
    color: "#5EE68A",
    fontSize: 9,
    fontWeight: "900",
  },

  questLabel: {
    color: "#777783",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
  },

  questTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "800",
    marginTop: 6,
  },

  experienceText: {
    color: "#A0A0AA",
    fontSize: 13,
    marginTop: 8,
  },

  questMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },

  metaText: {
    color: "#A0A0AA",
    fontSize: 12,
  },

  verifyButton: {
    height: 48,
    borderRadius: 11,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },

  verifyButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  nextText: {
    marginTop: 24,
    textAlign: "center",
    color: "#888894",
    fontSize: 14,
    lineHeight: 22,
  },

  footer: {
    marginTop: 28,
    color: "#666672",
    textAlign: "center",
    fontSize: 12,
  },
});