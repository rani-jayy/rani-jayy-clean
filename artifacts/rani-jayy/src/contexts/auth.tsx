import { createContext, useContext, useState, useEffect, ReactNode } from "react";

interface RestaurantSession {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  apiKey: string;
  createdAt: string;
}

interface DriverSession {
  id: number;
  name: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AuthContextValue {
  restaurant: RestaurantSession | null;
  driver: DriverSession | null;
  loginRestaurant: (apiKey: string) => Promise<void>;
  loginDriver: (phone: string, pin: string) => Promise<void>;
  logoutRestaurant: () => void;
  logoutDriver: () => void;
  isLoadingAuth: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [restaurant, setRestaurant] = useState<RestaurantSession | null>(null);
  const [driver, setDriver] = useState<DriverSession | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    try {
      const storedRestaurant = localStorage.getItem("rj_restaurant");
      const storedDriver = localStorage.getItem("rj_driver");
      if (storedRestaurant) setRestaurant(JSON.parse(storedRestaurant));
      if (storedDriver) setDriver(JSON.parse(storedDriver));
    } catch {
    }
    setIsLoadingAuth(false);
  }, []);

  const loginRestaurant = async (apiKey: string) => {
    const res = await fetch("/api/auth/restaurant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey }),
    });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try { parsed = JSON.parse(text); } catch {}
    if (!res.ok) {
      throw new Error((parsed as { error?: string }).error || "فشل تسجيل الدخول. تحقق من مفتاح API.");
    }
    const data = parsed as unknown as RestaurantSession;
    setRestaurant(data);
    localStorage.setItem("rj_restaurant", JSON.stringify(data));
  };

  const loginDriver = async (phone: string, pin: string) => {
    const res = await fetch("/api/auth/driver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, pin }),
    });
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try { parsed = JSON.parse(text); } catch {}
    if (!res.ok) {
      throw new Error((parsed as { error?: string }).error || "فشل تسجيل الدخول. تحقق من رقم الهاتف والرمز السري.");
    }
    const data = parsed as unknown as DriverSession;
    setDriver(data);
    localStorage.setItem("rj_driver", JSON.stringify(data));
  };

  const logoutRestaurant = () => {
    setRestaurant(null);
    localStorage.removeItem("rj_restaurant");
  };

  const logoutDriver = () => {
    setDriver(null);
    localStorage.removeItem("rj_driver");
  };

  return (
    <AuthContext.Provider value={{ restaurant, driver, loginRestaurant, loginDriver, logoutRestaurant, logoutDriver, isLoadingAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
