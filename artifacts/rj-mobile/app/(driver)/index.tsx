import { useState, useEffect, useRef, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert, Platform, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { api, Order, OrderStatus } from "@/lib/api";
import { useAuth } from "@/contexts/auth";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "#F9A825",
  assigned: "#1565C0",
  in_transit: "#E65100",
  delivered: "#2E7D32",
  cancelled: "#C62828",
};

const STATUS_BG: Record<OrderStatus, string> = {
  pending: "#FFF8E1",
  assigned: "#E3F2FD",
  in_transit: "#FFF3E0",
  delivered: "#E8F5E9",
  cancelled: "#FFEBEE",
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "انتظار",
  assigned: "مُعيَّن",
  in_transit: "في الطريق",
  delivered: "تم التسليم",
  cancelled: "ملغى",
};

function useGPS(activeOrderId: string | null, driverId: number | null) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const sendLocation = useCallback(async () => {
    if (!activeOrderId || !driverId) return;
    try {
      if (Platform.OS !== "web") {
        const Location = await import("expo-location");
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") return;
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        await api.updateLocation(activeOrderId, driverId, loc.coords.latitude, loc.coords.longitude);
      } else if (typeof navigator !== "undefined" && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async (pos) => {
          await api.updateLocation(activeOrderId, driverId, pos.coords.latitude, pos.coords.longitude);
        });
      }
    } catch {}
  }, [activeOrderId, driverId]);

  useEffect(() => {
    if (!activeOrderId) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    sendLocation();
    intervalRef.current = setInterval(sendLocation, 3000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [activeOrderId, sendLocation]);
}

function OrderCard({ order, driverId, onAction }: { order: Order; driverId: number; onAction: (order: Order) => void }) {
  const color = STATUS_COLORS[order.status];
  const bg = STATUS_BG[order.status];
  const isActive = order.status === "assigned" || order.status === "in_transit";

  return (
    <View style={[styles.card, isActive && styles.cardActive]}>
      {isActive && (
        <View style={styles.gpsRow}>
          <View style={styles.gpsDot} />
          <Text style={styles.gpsText}>GPS مُرسَل كل 3 ثوان</Text>
        </View>
      )}
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: bg }]}>
          <Text style={[styles.badgeText, { color }]}>{STATUS_LABELS[order.status]}</Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={styles.orderId}>{order.orderId}</Text>
          <Text style={styles.customerName}>{order.customerName}</Text>
          {order.customerPhone && (
            <Text style={styles.phone}>{order.customerPhone}</Text>
          )}
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.addressRow}>
        <Text style={styles.address}>{order.deliveryAddress}</Text>
        <Feather name="map-pin" size={14} color={C.primary} />
      </View>

      {order.notes && (
        <View style={styles.notesRow}>
          <Text style={styles.notes}>{order.notes}</Text>
          <Feather name="file-text" size={13} color={C.muted} />
        </View>
      )}

      {isActive && (
        <View style={styles.actions}>
          {order.status === "assigned" && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: C.primary }]}
              onPress={() => onAction(order)}
              activeOpacity={0.85}
            >
              <Feather name="play" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>ابدأ التوصيل</Text>
            </TouchableOpacity>
          )}
          {order.status === "in_transit" && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: "#2E7D32" }]}
              onPress={() => onAction(order)}
              activeOpacity={0.85}
            >
              <Feather name="check-circle" size={16} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>تم التسليم ✓</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

export default function DriverHome() {
  const { driver } = useAuth();
  const qc = useQueryClient();
  const insets = useSafeAreaInsets();
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { data: allOrders, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["driver-orders", driver?.id],
    queryFn: () => api.listOrders(),
    enabled: !!driver,
    refetchInterval: 15000,
  });

  const myOrders = (allOrders ?? []).filter((o) => o.driverId === driver?.id);
  const activeOrder = myOrders.find((o) => o.status === "assigned" || o.status === "in_transit");

  useGPS(activeOrder?.orderId ?? null, driver?.id ?? null);

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      api.updateOrderStatus(orderId, status),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      qc.invalidateQueries({ queryKey: ["driver-orders"] });
    },
  });

  const handleAction = (order: Order) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (order.status === "assigned") {
      statusMutation.mutate({ orderId: order.orderId, status: "in_transit" });
    } else if (order.status === "in_transit") {
      Alert.alert("تأكيد التسليم", `هل أكملت توصيل طلب ${order.orderId}؟`, [
        {
          text: "نعم، تم التسليم",
          onPress: () => statusMutation.mutate({ orderId: order.orderId, status: "delivered" }),
        },
        { text: "إلغاء", style: "cancel" as const },
      ]);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={C.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {driver && (
        <View style={styles.greeting}>
          <View style={activeOrder ? styles.onlineBadge : styles.offlineBadge}>
            <View style={[styles.onlineDot, { backgroundColor: activeOrder ? C.primary : C.muted }]} />
            <Text style={[styles.onlineText, { color: activeOrder ? C.primary : C.muted }]}>
              {activeOrder ? "نشط" : "في الانتظار"}
            </Text>
          </View>
          <View style={styles.greetingRight}>
            <Text style={styles.greetingName}>{driver.name}</Text>
            <Text style={styles.greetingPhone}>{driver.phone}</Text>
          </View>
          <View style={styles.avatar}>
            <Feather name="user" size={22} color={C.primary} />
          </View>
        </View>
      )}

      <FlatList
        data={myOrders}
        keyExtractor={(o) => o.orderId}
        renderItem={({ item }) => (
          <OrderCard order={item} driverId={driver?.id ?? 0} onAction={handleAction} />
        )}
        contentContainerStyle={[styles.list, { paddingBottom: botPad + 16 }]}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Feather name="package" size={36} color={C.primary} />
            </View>
            <Text style={styles.emptyTitle}>لا توجد طلبات</Text>
            <Text style={styles.emptySubtitle}>ستظهر هنا عند تعيينك لطلب</Text>
          </View>
        }
        scrollEnabled={!!myOrders.length}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" },
  greeting: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 14,
    backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  greetingRight: { flex: 1, alignItems: "flex-end", gap: 2 },
  avatar: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: C.border,
  },
  greetingName: { fontSize: 16, color: C.text, fontFamily: "Inter_700Bold" },
  greetingPhone: { fontSize: 13, color: C.muted, fontFamily: "Inter_400Regular" },
  onlineBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: C.lightGreen, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: C.border,
  },
  offlineBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#F5F5F5", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
    borderWidth: 1, borderColor: "#E0E0E0",
  },
  onlineDot: { width: 8, height: 8, borderRadius: 4 },
  onlineText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  list: { padding: 16, gap: 16 },
  card: {
    backgroundColor: C.card, borderRadius: 20, padding: 18,
    borderWidth: 1.5, borderColor: C.border, gap: 12,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardActive: { borderColor: C.primary },
  gpsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  gpsDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  gpsText: { color: C.primary, fontSize: 12, fontFamily: "Inter_600SemiBold" },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  orderId: { fontSize: 12, color: C.primary, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  customerName: { fontSize: 18, color: C.text, fontFamily: "Inter_700Bold" },
  phone: { fontSize: 13, color: C.muted, fontFamily: "Inter_400Regular", marginTop: 3 },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  badgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  divider: { height: 1, backgroundColor: C.border },
  addressRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, justifyContent: "flex-end" },
  address: { color: C.text, fontSize: 14, fontFamily: "Inter_500Medium", flex: 1, lineHeight: 20, textAlign: "right" },
  notesRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, justifyContent: "flex-end" },
  notes: { color: C.muted, fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right" },
  actions: { marginTop: 4 },
  actionBtn: {
    borderRadius: 14, padding: 16, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 8,
  },
  actionBtnText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 100, gap: 12 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  emptyTitle: { color: C.text, fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySubtitle: { color: C.muted, fontSize: 14, fontFamily: "Inter_400Regular" },
});
