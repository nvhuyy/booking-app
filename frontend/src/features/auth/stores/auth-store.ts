import { create } from 'zustand';

interface AuthState {
  accessToken: string | null;
  isInitializing: boolean;

  setAccessToken: (token: string | null) => void;
  setInitializing: (value: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  isInitializing: true,

  setAccessToken: (token) =>
    set({ accessToken: token }),

  setInitializing: (value) =>
    set({ isInitializing: value }),

  clearAuth: () =>
    set({ accessToken: null }),
}));
