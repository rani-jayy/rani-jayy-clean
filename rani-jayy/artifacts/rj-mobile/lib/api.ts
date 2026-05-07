const getBaseUrl = () => {
  return "https://rani-jayy--rouc513.replit.app/api";
};

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${getBaseUrl()}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers ?? {}),
    },
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error((data as { error?: string }).error ?? "Request failed");
  return data as T;
}

export type OrderStatus =
  | "pending"
  | "assigned"
  | "in_transit"
  | "delivered"
  | "cancelled";

export interface RestaurantSession {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  apiKey: string;
  createdAt: string;
}

export interface DriverSession {
  id: number;
  name: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Order {
  id: number;
  orderId: string;
  restaurantId: number | null;
  driverId: number | null;
  customerName: string;
  customerPhone: string | null;
  deliveryAddress: string;
  status: OrderStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  restaurant: RestaurantSession | null;
  driver: DriverSession | null;
}

export interface Driver {
  id: number;
  name: string;
  phone: string | null;
  isActive: boolean;
  currentLat: number | null;
  currentLng: number | null;
  lastSeenAt: string | null;
  createdAt: string;
}

export const api = {
  loginRestaurant: (apiKey: string) =>
    apiFetch<RestaurantSession>("/auth/restaurant", {
      method: "POST",
      body: JSON.stringify({ apiKey }),
    }),

  loginDriver: (phone: string, pin: string) =>
    apiFetch<DriverSession>("/auth/driver", {
      method: "POST",
      body: JSON.stringify({ phone, pin }),
    }),

  listOrders: (params?: { restaurantId?: number; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.restaurantId)
      q.set("restaurantId", String(params.restaurantId));
    if (params?.status) q.set("status", params.status);
    const qs = q.toString();
    return apiFetch<Order[]>(`/orders${qs ? `?${qs}` : ""}`);
  },

  listDrivers: () => apiFetch<Driver[]>("/drivers"),

  updateOrderStatus: (orderId: string, status: OrderStatus) =>
    apiFetch<Order>(`/orders/${orderId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  assignDriver: (orderId: string, driverId: number) =>
    apiFetch<Order>(`/orders/${orderId}/assign`, {
      method: "PATCH",
      body: JSON.stringify({ driverId }),
    }),

  updateLocation: (
    orderId: string,
    driverId: number | null,
    lat: number,
    lng: number,
  ) =>
    apiFetch("/driver/location", {
      method: "POST",
      body: JSON.stringify({ orderId, driverId, lat, lng }),
    }),
};
