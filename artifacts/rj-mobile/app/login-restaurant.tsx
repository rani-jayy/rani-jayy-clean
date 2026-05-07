import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, KeyboardAvoidingView, ScrollView, Image } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/contexts/auth";

const C = {
  bg: "#F4F0E8",
  primary: "#1B5E20",
  accent: "#2E7D32",
  card: "#FFFFFF",
  border: "#DDE8DD",
  text: "#1A1A1A",
  muted: "#6B7B6E",
  lightGreen: "#E8F5E9",
  error: "#C62828",
};

export default function LoginRestaurant() {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { loginRestaurant } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleLogin = async () => {
    if (!apiKey.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await loginRestaurant(apiKey.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(restaurant)/orders");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "فشل تسجيل الدخول");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: botPad + 40 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <View style={styles.backBtn}>
            <Feather name="arrow-right" size={20} color={C.primary} />
          </View>
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.iconWrap}>
            <Feather name="home" size={30} color={C.primary} />
          </View>
          <Text style={styles.title}>تسجيل دخول المتجر</Text>
          <Text style={styles.subtitle}>أدخل مفتاح API الخاص بمتجرك للمتابعة</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>مفتاح API</Text>
            <TextInput
              style={styles.input}
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="rj_xxxxxxxxxxxxxxxx"
              placeholderTextColor="#AABBAA"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="off"
              textAlign="left"
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color={C.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.btn, (!apiKey.trim() || loading) && styles.btnDisabled]}
            onPress={handleLogin}
            disabled={!apiKey.trim() || loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.btnText}>دخول</Text>
                <Feather name="chevron-left" size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.hint}>
          <Feather name="info" size={14} color={C.muted} />
          <Text style={styles.hintText}>يمكنك الحصول على مفتاح API من لوحة تحكم RANI JAYY!</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 24 },
  back: { marginBottom: 28, alignSelf: "flex-start" },
  backBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: C.card, alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: C.border,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  header: { alignItems: "flex-end", marginBottom: 36 },
  iconWrap: {
    width: 72, height: 72, borderRadius: 20,
    backgroundColor: C.lightGreen, alignItems: "center", justifyContent: "center",
    marginBottom: 18, borderWidth: 1, borderColor: C.border,
  },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: C.text, marginBottom: 8, writingDirection: "rtl" },
  subtitle: { fontSize: 14, color: C.muted, fontFamily: "Inter_400Regular", writingDirection: "rtl", textAlign: "right" },
  form: { gap: 18 },
  field: { gap: 8 },
  label: { fontSize: 13, color: C.primary, fontFamily: "Inter_600SemiBold", textAlign: "right" },
  input: {
    backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 16,
    fontSize: 15, color: C.text, fontFamily: "Inter_400Regular",
    borderWidth: 1.5, borderColor: C.border,
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1,
  },
  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(198,40,40,0.08)", borderRadius: 12,
    padding: 14, borderWidth: 1, borderColor: "rgba(198,40,40,0.2)",
  },
  errorText: { color: C.error, fontSize: 14, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right" },
  btn: {
    backgroundColor: C.primary, borderRadius: 16, padding: 18,
    alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 4,
  },
  btnDisabled: { opacity: 0.45 },
  btnText: { color: "#FFFFFF", fontSize: 17, fontFamily: "Inter_700Bold" },
  hint: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    marginTop: 28, paddingHorizontal: 4,
  },
  hintText: { color: C.muted, fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right", lineHeight: 18 },
});
