import { useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, Image, ScrollView } from "react-native";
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
};

export default function RoleSelector() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { restaurant, driver, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (restaurant) router.replace("/(restaurant)/orders");
      else if (driver) router.replace("/(driver)");
    }
  }, [isLoading, restaurant, driver]);

  const topPad = Platform.OS === "web" ? 60 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: topPad }]}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.container, { paddingTop: topPad + 16, paddingBottom: botPad + 24 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Logo & Header */}
      <View style={styles.header}>
        <View style={styles.logoWrap}>
          <Image
            source={require("../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.brand}>RANI JAYY!</Text>
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.tagline}>منصة توصيل الطلبات</Text>
          <View style={styles.dividerLine} />
        </View>
      </View>

      {/* Role Cards */}
      <View style={styles.cards}>
        <TouchableOpacity
          style={styles.card}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/login-restaurant");
          }}
          activeOpacity={0.82}
        >
          <View style={[styles.cardIconBg, { backgroundColor: C.lightGreen }]}>
            <Feather name="home" size={28} color={C.primary} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>مدير المتجر</Text>
            <Text style={styles.cardDesc}>إدارة الطلبات وتعيين السائقين</Text>
          </View>
          <View style={styles.cardArrow}>
            <Feather name="chevron-left" size={20} color={C.primary} />
            <Text style={styles.cardCta}>دخول</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/login-driver");
          }}
          activeOpacity={0.82}
        >
          <View style={[styles.cardIconBg, { backgroundColor: C.lightGreen }]}>
            <Feather name="truck" size={28} color={C.primary} />
          </View>
          <View style={styles.cardText}>
            <Text style={styles.cardTitle}>السائق</Text>
            <Text style={styles.cardDesc}>استلام الطلبات وتحديد الموقع</Text>
          </View>
          <View style={styles.cardArrow}>
            <Feather name="chevron-left" size={20} color={C.primary} />
            <Text style={styles.cardCta}>دخول</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Why Us */}
      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.dot} />
          <Text style={styles.sectionTitle}>لماذا نحن؟</Text>
          <View style={styles.dot} />
        </View>
        <View style={styles.features}>
          {[
            { icon: "shield", label: "آمن وموثوق", desc: "حماية بياناتك وخصوصيتك" },
            { icon: "zap", label: "توصيل سريع", desc: "نضمن توصيل طلباتك بأسرع وقت" },
            { icon: "map-pin", label: "تتبع مباشر", desc: "تابع طلبك لحظة بلحظة حتى باب منزلك" },
            { icon: "headphones", label: "دعم 24/7", desc: "فريق الدعم متاح على مدار الساعة" },
          ].map((f) => (
            <View key={f.icon} style={styles.featureItem}>
              <View style={styles.featureIcon}>
                <Feather name={f.icon as any} size={20} color={C.primary} />
              </View>
              <Text style={styles.featureLabel}>{f.label}</Text>
              <Text style={styles.featureDesc}>{f.desc}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* CTA Banner */}
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>توصيل أسهل.. حياة أسهل!</Text>
        <Text style={styles.bannerSub}>مع راني جاي!</Text>
        <TouchableOpacity
          style={styles.bannerBtn}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/login-restaurant");
          }}
          activeOpacity={0.85}
        >
          <Text style={styles.bannerBtnText}>ابدأ الآن</Text>
          <Feather name="chevron-left" size={16} color={C.primary} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: C.bg },
  loadingContainer: { flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  container: { paddingHorizontal: 20 },

  header: { alignItems: "center", marginBottom: 32 },
  logoWrap: { marginBottom: 12 },
  logo: { width: 110, height: 110 },
  brand: {
    fontSize: 34, fontFamily: "Inter_700Bold",
    color: C.primary, letterSpacing: 1, marginBottom: 10,
  },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine: { height: 1, width: 40, backgroundColor: C.accent },
  tagline: { fontSize: 14, color: C.muted, fontFamily: "Inter_400Regular" },

  cards: { gap: 14, marginBottom: 32 },
  card: {
    backgroundColor: C.card,
    borderRadius: 18,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: C.border,
  },
  cardIconBg: {
    width: 58, height: 58, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  cardText: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: C.text, writingDirection: "rtl" },
  cardDesc: { fontSize: 13, color: C.muted, fontFamily: "Inter_400Regular", writingDirection: "rtl" },
  cardArrow: { alignItems: "center", gap: 2 },
  cardCta: { fontSize: 13, color: C.primary, fontFamily: "Inter_700Bold" },

  section: { marginBottom: 24 },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 20 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.primary },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: C.text },
  features: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  featureItem: {
    backgroundColor: C.card, borderRadius: 16, padding: 16,
    width: "47%", gap: 8, alignItems: "flex-end",
    shadowColor: "#000", shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 4, elevation: 2,
    borderWidth: 1, borderColor: C.border,
  },
  featureIcon: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: C.lightGreen, alignItems: "center", justifyContent: "center",
  },
  featureLabel: { fontSize: 14, fontFamily: "Inter_700Bold", color: C.text, writingDirection: "rtl" },
  featureDesc: { fontSize: 11, color: C.muted, fontFamily: "Inter_400Regular", textAlign: "right", lineHeight: 16 },

  banner: {
    backgroundColor: C.primary, borderRadius: 20,
    padding: 24, alignItems: "flex-end", gap: 6,
  },
  bannerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#FFFFFF", writingDirection: "rtl" },
  bannerSub: { fontSize: 13, color: "rgba(255,255,255,0.75)", fontFamily: "Inter_400Regular" },
  bannerBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#FFFFFF", borderRadius: 12,
    paddingHorizontal: 20, paddingVertical: 10, marginTop: 8,
  },
  bannerBtnText: { fontSize: 15, fontFamily: "Inter_700Bold", color: C.primary },
});
