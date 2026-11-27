import { create } from "zustand";
import type { Customer, StaffUser } from "../types";
import { logoutCustomer, logoutStaff } from "../services/authService";

interface AuthState {
  customer?: Customer;
  staff?: StaffUser;
  setCustomer: (c?: Customer) => void;
  setStaff: (s?: StaffUser) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  customer: undefined,
  staff: undefined,
  setCustomer: (c) => set({ customer: c }),
  setStaff: (s) => set({ staff: s }),
  logout: () => {
    logoutCustomer();
    logoutStaff();
    set({ customer: undefined, staff: undefined });
  },
}));
