import React, { useState } from "react";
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
import { useRouter } from "expo-router";

const API_URL = "http://192.168.1.17:5000";

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (loading) {
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCity = city.trim();

    if (!cleanName || !cleanEmail || !password) {
      Alert.alert(
        "Missing Information",
        "Please enter your name, email and password."
      );
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        "Password Too Short",
        "Password must be at least 6 characters."
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        "Passwords Don't Match",
        "Please make sure both passwords are the same."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/api/users`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
            city: cleanCity,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Unable to create your account."
        );
      }

      Alert.alert(
        "Account Created 🎉",
        "Your DineQuest Explorer account has been created. Please log in.",
        [
          {
            text: "LOGIN",
            onPress: () => {
              router.replace("/login");
            },
          },
        ]
      );
    } catch (error) {
      console.error(
        "Explorer registration error:",
        error
      );

      Alert.alert(
        "Registration Failed",
        error instanceof Error
          ? error.message
          : "Unable to create your account."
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
            : "height"
        }
        keyboardVerticalOffset={
          Platform.OS === "ios" ? 0 : 20
        }
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios"
              ? "interactive"
              : "on-drag"
          }
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            activeOpacity={0.8}
            disabled={loading}
          >
            <Text style={styles.backArrow}>‹</Text>

            <Text style={styles.backText}>
              BACK
            </Text>
          </TouchableOpacity>

          <Text style={styles.logo}>
            DINEQUEST
          </Text>

          <Text style={styles.tagline}>
            Explore. Collect. Reward.
          </Text>

          <View style={styles.header}>
            <Text style={styles.title}>
              Create Account
            </Text>

            <Text style={styles.subtitle}>
              Start your real-world adventure.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>
              NAME
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Your name"
              placeholderTextColor="#75677F"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
            />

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
              returnKeyType="next"
            />

            <Text style={styles.label}>
              CITY
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Your city"
              placeholderTextColor="#75677F"
              value={city}
              onChangeText={setCity}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
            />

            <Text style={styles.label}>
              PASSWORD
            </Text>

            <TextInput
              style={styles.input}
              placeholder="At least 6 characters"
              placeholderTextColor="#75677F"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
            />

            <Text style={styles.label}>
              CONFIRM PASSWORD
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter password again"
              placeholderTextColor="#75677F"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleRegister}
            />

            <TouchableOpacity
              style={[
                styles.registerButton,
                loading &&
                  styles.registerButtonDisabled,
              ]}
              activeOpacity={0.85}
              disabled={loading}
              onPress={handleRegister}
            >
              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <>
                  <Text style={styles.registerText}>
                    CREATE ACCOUNT
                  </Text>

                  <Text style={styles.arrow}>
                    →
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginHint}>
              Already have an account?
            </Text>

            <TouchableOpacity
              onPress={() =>
                router.replace("/login")
              }
              disabled={loading}
            >
              <Text style={styles.loginLink}>
                LOGIN
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomSpace} />
        </ScrollView>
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

  scroll: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 24,
    paddingTop: 15,
    paddingBottom: 30,
  },

  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 22,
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
    marginTop: 42,
    marginBottom: 20,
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
    marginTop: 14,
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

  registerButton: {
    height: 58,
    borderRadius: 17,
    backgroundColor: "#8B2CFF",
    marginTop: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#B96AFF",
  },

  registerButtonDisabled: {
    opacity: 0.6,
  },

  registerText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },

  arrow: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "900",
    marginLeft: 12,
  },

  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 24,
  },

  loginHint: {
    color: "#75677F",
    fontSize: 12,
  },

  loginLink: {
    color: "#C179FF",
    fontSize: 12,
    fontWeight: "900",
    marginLeft: 6,
  },

  bottomSpace: {
    height: 100,
  },
});