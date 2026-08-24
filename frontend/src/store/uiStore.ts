import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Notification } from '../types';

interface UIState {
  sidebarOpen: boolean;
  chatPanelOpen: boolean;
  participantsPanelOpen: boolean;
  darkMode: boolean;
  notifications: Notification[];
}

interface UIActions {
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleChatPanel: () => void;
  toggleParticipantsPanel: () => void;
  toggleDarkMode: () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const useUIStore = create<UIState & UIActions>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      chatPanelOpen: false,
      participantsPanelOpen: false,
      darkMode: true,
      notifications: [],

      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
      toggleChatPanel: () =>
        set((state) => ({
          chatPanelOpen: !state.chatPanelOpen,
          participantsPanelOpen: false,
        })),
      toggleParticipantsPanel: () =>
        set((state) => ({
          participantsPanelOpen: !state.participantsPanelOpen,
          chatPanelOpen: false,
        })),
      toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),

      addNotification: (notification) =>
        set((state) => ({
          notifications: [
            ...state.notifications,
            {
              ...notification,
              id: Date.now().toString(),
              timestamp: new Date().toISOString(),
            },
          ],
        })),

      removeNotification: (id: string) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        })),

      clearNotifications: () => set({ notifications: [] }),
    }),
    {
      name: 'meetwise-ui',
      // Persist dark mode and sidebar state
      partialize: (state) => ({
        darkMode: state.darkMode,
        sidebarOpen: state.sidebarOpen,
      }),
    }
  )
);
