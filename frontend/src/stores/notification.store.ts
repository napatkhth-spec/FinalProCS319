import { create } from 'zustand';

export type NotificationKind = 'success' | 'error' | 'warning';

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  title: string;
  message: string;
}

interface NotificationState {
  notifications: AppNotification[];
  notify: (kind: NotificationKind, title: string, message: string) => void;
  dismiss: (id: number) => void;
}

let nextNotificationId = 1;

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  notify: (kind, title, message) => {
    const notification = { id: nextNotificationId++, kind, title, message };
    set((state) => ({ notifications: [...state.notifications, notification].slice(-4) }));
  },
  dismiss: (id) => set((state) => ({ notifications: state.notifications.filter((item) => item.id !== id) })),
}));
