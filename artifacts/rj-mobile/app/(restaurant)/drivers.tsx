import { View, Text, FlatList, StyleSheet, RefreshControl, Platform, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { api, Driver } from "@/lib/api";

const C = {
  bg: "#F4F0E8",
  primary: "#1B5E20",
  card: "#FFFFFF",
  border: "#DDE8DD",
  text: "#1A1A1A",
  muted: "#6B7B6E",
  lightGreen: "#E8F5E9",
  online: "#2E7D32",
};

function DriverCard({ driver }: { driver: Driver }) {
  const lastSeenMs = driver.lastSeenAt ? Date.now() - new Date(driver.lastSeenAt).getTime() : null;
  const isOnline = lastSeenMs !== null && lastSeenMs < 3 * 60 * 1000;

  let lastSeenLabel = "غير متصل";
  if (driver.lastSeenAt) {
    const mins = Math.floor((Date.now() - new Date(driver.lastSeenAt).getTime()) / 60000);
    if (mins < 1) lastSeenLabel = "الآن";
    else if (mins < 60) lastSeenLabel = `منذ ${mins}د`;
    else lastSeenLabel = `منذ ${Math.floor(mins / 60)}س`;
  }

  return (
    <View style={styles.card}>
      <View style={styles.avatarWrap}>
        <View style={styles.avatar}>
          <Feather name="user" size={22} color={C.primary} />
        </View>
        {isOnline && <View style={styles.onlineDot} />}
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{driver.name}</Text>
        <Text style={styles.phone}>{driver.phone ?? "بدون رقم"}</Text>
        {driver.currentLat && driver.currentLng && isOnline && (
          <Text style={styles.coords}>
            📍 {driver.currentLat.toFixed(4)}, {driver.currentLng.toFixed(4)}
          </Text>
        )}
      </View>
      <View style={[styles.statusBadge, { backgroundColor: isOnline ? C.lightGreen : "#F5F5F5" }]}>
        <View style={[styles.dot, { backgroundColor: isOnline ? C.online : "#BDBDBD" }]} />
        <Text style={[styles.statusText, { color: isOnline ? C.online : C.muted }]}>
          {isOnline ? "متصل" : lastSeenLabel}
        </Text>
      </View>
    </View>
  );
}

export default function DriversScreen() {
  const { data: drivers, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["drivers"],
    queryFn: () => api.listDrivers(),
    refetchInterval: 10000,
  });

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  return (
    <FlatList
      data={drivers ?? []}
      keyExtractor={(d) => String(d.id)}
      renderItem={({ item }) => <DriverCard driver={item} />}
      style={styles.container}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.primary} />}
      ListEmptyComponent={
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Feather name="users" size={36} color={C.primary} />
          </View>
          <Text style={styles.emptyTitle}>لا يوجد سائقون</Text>
          <Text style={styles.emptySubtitle}>أضف سائقين من لوحة تحكم RANI JAYY!</Text>
        </View>
      }
      scrollEnabled={!!(drivers && drivers.length > 0)}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  list: { padding: 16, gap: 12, ...(Platform.OS === "web" ? { paddingBottom: 34 } : {}) },
  center: { flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: C.card, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: C.border, flexDirection: "row", alignItems: "center", gap: 14,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  avatarWrap: { position: "relative" },
  avatar: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: C.border,
  },
  onlineDot: {
    width: 13, height: 13, borderRadius: 7, backgroundColor: C.online,
    position: "absolute", bottom: 0, right: 0, borderWidth: 2, borderColor: C.card,
  },
  info: { flex: 1, alignItems: "flex-end", gap: 3 },
  name: { fontSize: 16, color: C.text, fontFamily: "Inter_700Bold" },
  phone: { fontSize: 13, color: C.muted, fontFamily: "Inter_400Regular" },
  coords: { fontSize: 11, color: C.muted, fontFamily: "Inter_400Regular" },
  statusBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  emptyTitle: { color: C.text, fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySubtitle: { color: C.muted, fontSize: 14, fontFamily: "Inter_400Regular" },
});
