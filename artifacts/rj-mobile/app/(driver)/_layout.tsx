import { Stack, useRouter } from "expo-router";
import { TouchableOpacity, View, Image, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/contexts/auth";
import * as Haptics from "expo-haptics";

const C = {
  bg: "#F4F0E8",
  primary: "#1B5E20",
  card: "#FFFFFF",
  border: "#DDE8DD",
  muted: "#6B7B6E",
};

function LogoutButton() {
  const { logoutDriver } = useAuth();
  const router = useRouter();
  return (
    <TouchableOpacity
      style={{ marginRight: 16, padding: 4 }}
      onPress={async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await logoutDriver();
        router.replace("/");
      }}
    >
      <Feather name="log-out" size={18} color={C.muted} />
    </TouchableOpacity>
  );
}

function HeaderLogo() {
  return (
    <View style={styles.headerLogoWrap}>
      <Image source={require("../../assets/logo.png")} style={styles.headerLogo} resizeMode="contain" />
    </View>
  );
}

export default function DriverLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.card },
        headerTintColor: C.primary,
        headerTitleStyle: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#1A1A1A" },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: C.bg },
        headerTitleAlign: "center",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "طلباتي",
          headerLeft: () => <HeaderLogo />,
          headerRight: () => <LogoutButton />,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  headerLogoWrap: { marginLeft: 16 },
  headerLogo: { width: 32, height: 32 },
});
