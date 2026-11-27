import { create } from "zustand";
import type { CartItem } from "../types";

interface CartState {
  items: CartItem[];
  tableId?: string;
  tableLabel?: string;
  guestName?: string;
  appliedOffer?: { code: string; label: string; amount: number };
  addItem: (item: CartItem) => void;
  setGuestName: (name: string) => void;
  setAppliedOffer: (offer?: { code: string; label: string; amount: number }) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  setItems: (items: CartItem[]) => void;
  setTable: (tableId?: string, tableLabel?: string) => void;
  clear: () => void;
  subtotal: () => number;
  count: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  tableId: undefined,
  tableLabel: undefined,
  guestName: undefined,
  appliedOffer: undefined,
  addItem: (item) => set((s) => ({ items: [...s.items, item] })),
  setGuestName: (name) => set({ guestName: name }),
  setAppliedOffer: (offer) => set({ appliedOffer: offer }),
  updateQuantity: (lineId, quantity) =>
    set((s) => ({
      items: quantity <= 0
        ? s.items.filter((i) => i.lineId !== lineId)
        : s.items.map((i) => (i.lineId === lineId ? { ...i, quantity } : i)),
    })),
  removeItem: (lineId) => set((s) => ({ items: s.items.filter((i) => i.lineId !== lineId) })),
  setItems: (items) => set({ items }),
  setTable: (tableId, tableLabel) => set({ tableId, tableLabel }),
  clear: () => set({ items: [], appliedOffer: undefined }),
  subtotal: () => get().items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
  count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));
