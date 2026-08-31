import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";

const API_URL = "http://192.168.1.17:5000";

export default function LoginScreen() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (loading) {
      return;
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert(
        "Missing Information",
        "Please enter your email and password."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/users/login`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: cleanEmail,
            password,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Unable to log in."
        );
      }

      if (!result.token) {
        throw new Error(
          "Login succeeded, but no authentication token was returned."
        );
      }

      // Save the Explorer JWT
      await AsyncStorage.setItem(
        "explorerToken",
        result.token
      );

      // Save Explorer profile
      if (result.user) {
        await AsyncStorage.setItem(
          "explorerUser",
          JSON.stringify(result.user)
        );
      }

      console.log(
        "Explorer login successful"
      );

      router.replace("/(tabs)");
    } catch (error) {
      console.error(
        "Explorer login error:",
        error
      );

      Alert.alert(
        "Login Failed",
        error instanceof Error
          ? error.message
          : "Unable to log in."
      );
    } finally {
      setLoading(false);
    }
  };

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
        <View style={styles.content}>
          <Text style={styles.logo}>
            DINEQUEST
          </Text>

          <Text style={styles.tagline}>
            Explore. Collect. Reward.
          </Text>

          <View style={styles.header}>
            <Text style={styles.title}>
              Welcome Back
            </Text>

            <Text style={styles.subtitle}>
              Sign in to continue your adventure.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>
              EMAIL
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#75677F"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />

            <Text style={styles.label}>
              PASSWORD
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#75677F"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
            />

            <TouchableOpacity
              style={[
                styles.loginButton,
                loading &&
                  styles.loginButtonDisabled,
              ]}
              activeOpacity={0.85}
              disabled={loading}
              onPress={handleLogin}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <>
                  <Text style={styles.loginText}>
                    LOGIN
                  </Text>

                  <Text style={styles.arrow}>
                    →
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

         <View style={styles.accountRow}>
  <Text style={styles.accountHint}>
    New to DineQuest?
  </Text>

  <TouchableOpacity
    onPress={() => router.push("/register")}
    disabled={loading}
  >
    <Text style={styles.accountLink}>
      CREATE ACCOUNT
    </Text>
  </TouchableOpacity>
</View>

<Text style={styles.footer}>
  Your DineQuest account keeps your
  quests, XP and progress connected.
</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  
  container: {
    flex: 1,
    backgroundColor: "#08020F",
  },

  keyboard: {
    flex: 1,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },

  logo: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
  },

  tagline: {
    color: "#C179FF",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
    marginTop: 5,
  },

  header: {
    marginTop: 55,
    marginBottom: 28,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "900",
  },

  subtitle: {
    color: "#9787A5",
    fontSize: 13,
    marginTop: 7,
  },

  form: {
    width: "100%",
  },

  label: {
    color: "#C179FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 15,
  },

  input: {
    height: 54,
    borderRadius: 14,
    backgroundColor: "#160923",
    borderWidth: 1,
    borderColor: "#4A2565",
    color: "#FFFFFF",
    paddingHorizontal: 16,
    fontSize: 14,
  },

  loginButton: {
    height: 58,
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    marginTop: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#B96AFF",
  },

  loginButtonDisabled: {
    opacity: 0.6,
  },

  loginText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },

  arrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginLeft: 12,
  },

  footer: {
    color: "#665570",
    textAlign: "center",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 25,
  },
  accountRow: {
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
  marginTop: 22,
},

accountHint: {
  color: "#75677F",
  fontSize: 12,
},

accountLink: {
  color: "#C179FF",
  fontSize: 12,
  fontWeight: "900",
  marginLeft: 6,
},
});