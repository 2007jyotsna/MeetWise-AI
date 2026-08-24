import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';
import api from '../utils/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
}

function buildUser(email: string, id: string, name: string = ""): User {
  return {
    id: id,
    name: name || email.split('@')[0],
    email: email,
    role: 'host',
    preferredLanguage: 'English',
    createdAt: new Date().toISOString(),
    notificationSettings: {
      emailNotifications: true,
      meetingReminders: true,
      summaryReady: true,
      weeklyDigest: false,
    },
  };
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          if (!email) throw new Error('Email is required');
          const response = await api.post('/auth/login', { email, password });
          const token = response.data.access_token;
          
          set({
            user: buildUser(email, 'user-id-placeholder'),
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: any) {
          set({
            isLoading: false,
            error: error.response?.data?.detail || error.message || 'Login failed',
          });
          throw error;
        }
      },

      register: async (name: string, email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          if (!name.trim()) throw new Error('Name is required');
          if (!email.trim()) throw new Error('Email is required');
          if (!password) throw new Error('Password is required');

          const response = await api.post('/auth/signup', { email, password });
          const token = response.data.access_token;

          set({
            user: buildUser(email, 'user-id-placeholder', name),
            token,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error: any) {
          set({
            isLoading: false,
            error: error.response?.data?.detail || error.message || 'Registration failed',
          });
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      updateUser: (updates: Partial<User>) => {
        set((state) => {
          if (!state.user) return {};
          const updated = { ...state.user, ...updates };
          return { user: updated };
        });
      },

      clearError: () => set({ error: null }),
      setLoading: (loading: boolean) => set({ isLoading: loading }),
    }),
    {
      name: 'meetwise-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
