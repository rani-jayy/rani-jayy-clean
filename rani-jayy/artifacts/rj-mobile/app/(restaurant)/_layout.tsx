import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { Platform, TouchableOpacity, StyleSheet, View, Image } from "react-native";
import { useRouter } from "expo-router";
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
  const { logoutRestaurant } = useAuth();
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.logout}
      onPress={async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        await logoutRestaurant();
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

export default function RestaurantLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: {
          backgroundColor: C.card,
          borderTopColor: C.border,
          borderTopWidth: 1,
          ...(Platform.OS === "web" ? { height: 84 } : {}),
        },
        tabBarLabelStyle: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
        headerStyle: { backgroundColor: C.card },
        headerTintColor: C.primary,
        headerTitleStyle: { fontFamily: "Inter_700Bold", fontSize: 18, color: "#1A1A1A" },
        headerShadowVisible: false,
        headerLeft: () => <HeaderLogo />,
        headerRight: () => <LogoutButton />,
        headerTitleAlign: "center",
      }}
    >
      <Tabs.Screen
        name="orders"
        options={{
          title: "الطلبات",
          tabBarIcon: ({ color, size }) => <Feather name="list" size={size} color={color} />,
          tabBarLabel: "الطلبات",
        }}
      />
      <Tabs.Screen
        name="drivers"
        options={{
          title: "السائقون",
          tabBarIcon: ({ color, size }) => <Feather name="users" size={size} color={color} />,
          tabBarLabel: "السائقون",
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  logout: { marginRight: 16, padding: 4 },
  headerLogoWrap: { marginLeft: 16 },
  headerLogo: { width: 32, height: 32 },
});
