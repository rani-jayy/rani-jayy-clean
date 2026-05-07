import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { MenuItem } from "./menu";

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (item: MenuItem) => void;
  remove: (id: string) => void;
  update: (id: string, qty: number) => void;
  clear: () => void;
  total: number;
  count: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const add = useCallback((item: MenuItem) => {
    setItems((prev) => {
      const existing = prev.find((ci) => ci.item.id === item.id);
      if (existing) {
        return prev.map((ci) =>
          ci.item.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setItems((prev) => prev.filter((ci) => ci.item.id !== id));
  }, []);

  const update = useCallback((id: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((ci) => ci.item.id !== id));
    } else {
      setItems((prev) =>
        prev.map((ci) => (ci.item.id === id ? { ...ci, quantity: qty } : ci))
      );
    }
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const total = items.reduce((sum, ci) => sum + ci.item.price * ci.quantity, 0);
  const count = items.reduce((sum, ci) => sum + ci.quantity, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, update, clear, total, count }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
