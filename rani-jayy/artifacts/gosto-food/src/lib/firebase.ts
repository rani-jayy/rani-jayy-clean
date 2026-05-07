import { initializeApp, getApps, getApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";
import { getStorage, ref, getDownloadURL, type FirebaseStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const RESTAURANT_ID = "gosto_food";

const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const db: Firestore = getFirestore(app);
export const storage: FirebaseStorage = getStorage(app);

export async function getMenuImageUrl(path: string): Promise<string | null> {
  try {
    const imageRef = ref(storage, path);
    const url = await getDownloadURL(imageRef);
    return url;
  } catch {
    return null;
  }
}

export interface OrderItemPayload {
  group: string;
  name: string;
  size: string | null;
  price: number;
  qty: number;
}

export interface SubmitOrderInput {
  clientName: string;
  clientPhone: string;
  clientAddress: string;
  details?: string;
  items: OrderItemPayload[];
  total: number;
}

export async function submitOrder(input: SubmitOrderInput): Promise<string> {
  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, "") ?? "";
  const apiBase = BASE
    ? `${window.location.origin}${BASE.replace(/\/[^/]+$/, "")}/api`
    : `${window.location.origin}/api`;

  const res = await fetch(`${apiBase}/gosto/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: input.clientName,
      customerPhone: input.clientPhone,
      deliveryAddress: input.clientAddress,
      notes: input.details ?? null,
      items: input.items,
      totalAmount: input.total,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Failed to submit order");
  }

  const data = await res.json();
  return (data as { orderId: string }).orderId;
}
