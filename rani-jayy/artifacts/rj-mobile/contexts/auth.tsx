import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api, RestaurantSession, DriverSession } from "@/lib/api";

interface AuthContextValue {
  restaurant: RestaurantSession | null;
  driver: DriverSession | null;
  isLoading: boolean;
  loginRestaurant: (apiKey: string) => Promise<void>;
  loginDriver: (phone: string, pin: string) => Promise<void>;
  logoutRestaurant: () => Promise<void>;
  logoutDriver: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [restaurant, setRestaurant] = useState<RestaurantSession | null>(null);
  const [driver, setDriver] = useState<DriverSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [r, d] = await Promise.all([
          AsyncStorage.getItem("rj_restaurant"),
          AsyncStorage.getItem("rj_driver"),
        ]);
        if (r) setRestaurant(JSON.parse(r));
        if (d) setDriver(JSON.parse(d));
      } catch {}
      setIsLoading(false);
    })();
  }, []);

  const loginRestaurant = async (apiKey: string) => {
    const data = await api.loginRestaurant(apiKey);
    setRestaurant(data);
    await AsyncStorage.setItem("rj_restaurant", JSON.stringify(data));
  };

  const loginDriver = async (phone: string, pin: string) => {
    const data = await api.loginDriver(phone, pin);
    setDriver(data);
    await AsyncStorage.setItem("rj_driver", JSON.stringify(data));
  };

  const logoutRestaurant = async () => {
    setRestaurant(null);
    await AsyncStorage.removeItem("rj_restaurant");
  };

  const logoutDriver = async () => {
    setDriver(null);
    await AsyncStorage.removeItem("rj_driver");
  };

  return (
    <AuthContext.Provider value={{ restaurant, driver, isLoading, loginRestaurant, loginDriver, logoutRestaurant, logoutDriver }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
