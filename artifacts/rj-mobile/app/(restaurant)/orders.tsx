import { useState, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, Alert, Platform, ActivityIndicator } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { api, Order, OrderStatus, Driver } from "@/lib/api";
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

const STATUS_TABS: { key: string; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "pending", label: "انتظار" },
  { key: "assigned", label: "مُعيَّن" },
  { key: "in_transit", label: "في الطريق" },
  { key: "delivered", label: "تم التسليم" },
  { key: "cancelled", label: "ملغى" },
];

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

function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "الآن";
  if (m < 60) return `${m}د`;
  return `${Math.floor(m / 60)}س`;
}

function OrderCard({ order, onAction }: { order: Order; onAction: (order: Order) => void }) {
  const color = STATUS_COLORS[order.status] ?? C.muted;
  const bg = STATUS_BG[order.status] ?? "#F5F5F5";
  return (
    <TouchableOpacity style={styles.card} onPress={() => onAction(order)} activeOpacity={0.78}>
      <View style={styles.cardTop}>
        <View style={[styles.badge, { backgroundColor: bg }]}>
          <Text style={[styles.badgeText, { color }]}>{STATUS_LABELS[order.status]}</Text>
        </View>
        <View style={{ flex: 1, alignItems: "flex-end" }}>
          <Text style={styles.orderId}>{order.orderId}</Text>
          <Text style={styles.customerName}>{order.customerName}</Text>
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.cardBottom}>
        <Text style={styles.timeAgo}>{timeAgo(order.createdAt)}</Text>
        <View style={styles.addressRow}>
          <Text style={styles.address} numberOfLines={1}>{order.deliveryAddress}</Text>
          <Feather name="map-pin" size={13} color={C.primary} />
        </View>
      </View>
      {order.driver && (
        <View style={styles.driverChip}>
          <Text style={styles.driverName}>{order.driver.name}</Text>
          <Feather name="user" size={12} color={C.primary} />
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function OrdersScreen() {
  const { restaurant } = useAuth();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: orders, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["orders", restaurant?.id, statusFilter],
    queryFn: () => api.listOrders({
      restaurantId: restaurant?.id,
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    }),
    enabled: !!restaurant,
    refetchInterval: 15000,
  });

  const { data: drivers } = useQuery({
    queryKey: ["drivers"],
    queryFn: () => api.listDrivers(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      api.updateOrderStatus(orderId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  const assignMutation = useMutation({
    mutationFn: ({ orderId, driverId }: { orderId: string; driverId: number }) =>
      api.assignDriver(orderId, driverId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["orders"] }),
  });

  const handleAction = useCallback((order: Order) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const statusOptions = [
      { label: "⏳ انتظار", value: "pending" as OrderStatus },
      { label: "📦 مُعيَّن", value: "assigned" as OrderStatus },
      { label: "🚗 في الطريق", value: "in_transit" as OrderStatus },
      { label: "✅ تم التسليم", value: "delivered" as OrderStatus },
      { label: "❌ إلغاء", value: "cancelled" as OrderStatus },
    ].filter((s) => s.value !== order.status);

    const driverOptions = (drivers ?? [])
      .filter((d) => d.isActive)
      .map((d) => ({ label: `${d.name}`, value: d.id }));

    Alert.alert(`طلب ${order.orderId}`, order.customerName, [
      {
        text: "تغيير الحالة",
        onPress: () => {
          Alert.alert("اختر الحالة", "", [
            ...statusOptions.map((s) => ({
              text: s.label,
              onPress: () => statusMutation.mutate({ orderId: order.orderId, status: s.value }),
            })),
            { text: "إلغاء", style: "cancel" as const },
          ]);
        },
      },
      ...(order.status !== "delivered" && order.status !== "cancelled" && driverOptions.length > 0 ? [{
        text: "تعيين سائق",
        onPress: () => {
          Alert.alert("اختر السائق", "", [
            ...driverOptions.map((d) => ({
              text: d.label,
              onPress: () => assignMutation.mutate({ orderId: order.orderId, driverId: d.value }),
            })),
            { text: "إلغاء", style: "cancel" as const },
          ]);
        },
      }] : []),
      { text: "إغلاق", style: "cancel" as const },
    ]);
  }, [drivers, statusMutation, assignMutation]);

  return (
    <View style={styles.container}>
      <FlatList
        horizontal
        data={STATUS_TABS}
        keyExtractor={(i) => i.key}
        showsHorizontalScrollIndicator={false}
        style={styles.tabs}
        contentContainerStyle={styles.tabsContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.tab, statusFilter === item.key && styles.tabActive]}
            onPress={() => setStatusFilter(item.key)}
          >
            <Text style={[styles.tabText, statusFilter === item.key && styles.tabTextActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={C.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={orders ?? []}
          keyExtractor={(o) => o.orderId}
          renderItem={({ item }) => <OrderCard order={item} onAction={handleAction} />}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={C.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Feather name="inbox" size={36} color={C.primary} />
              </View>
              <Text style={styles.emptyTitle}>لا توجد طلبات</Text>
              <Text style={styles.emptySubtitle}>ستظهر الطلبات الجديدة هنا تلقائياً</Text>
            </View>
          }
          scrollEnabled={!!(orders && orders.length > 0)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  tabs: { flexGrow: 0, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border },
  tabsContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tab: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: C.bg, borderWidth: 1.5, borderColor: C.border,
  },
  tabActive: { backgroundColor: C.primary, borderColor: C.primary },
  tabText: { color: C.muted, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  tabTextActive: { color: "#FFFFFF" },
  list: { padding: 16, gap: 12, ...(Platform.OS === "web" ? { paddingBottom: 34 } : {}) },
  card: {
    backgroundColor: C.card, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: C.border, gap: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  orderId: { fontSize: 12, color: C.primary, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  customerName: { fontSize: 17, color: C.text, fontFamily: "Inter_700Bold" },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  badgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  divider: { height: 1, backgroundColor: C.border },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  addressRow: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1, justifyContent: "flex-end" },
  address: { color: C.muted, fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, textAlign: "right" },
  timeAgo: { color: C.muted, fontSize: 12, fontFamily: "Inter_400Regular" },
  driverChip: {
    flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end",
    backgroundColor: C.lightGreen, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 20, borderWidth: 1, borderColor: C.border,
  },
  driverName: { color: C.primary, fontSize: 12, fontFamily: "Inter_600SemiBold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 12 },
  emptyIcon: {
    width: 72, height: 72, borderRadius: 20, backgroundColor: C.lightGreen,
    alignItems: "center", justifyContent: "center", marginBottom: 4,
  },
  emptyTitle: { color: C.text, fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySubtitle: { color: C.muted, fontSize: 14, fontFamily: "Inter_400Regular" },
});
