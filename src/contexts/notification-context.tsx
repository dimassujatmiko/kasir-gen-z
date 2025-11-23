
"use client";

import * as React from "react";

export interface Notification {
    id: string;
    customerName: string;
    tableName: string;
    read: boolean;
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'read'>) => void;
  markAsRead: () => void;
}

const NotificationContext = React.createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);

  const addNotification = (notification: Omit<Notification, 'read'>) => {
    setNotifications(prev => [{...notification, read: false}, ...prev].slice(0, 10)); // Simpan 10 notifikasi terakhir
  };

  const markAsRead = () => {
    setNotifications(prev => prev.map(n => ({...n, read: true})));
  };


  const value = { notifications, addNotification, markAsRead };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export const useNotification = () => {
  const context = React.useContext(NotificationContext);
  if (context === null) {
    throw new Error("useNotification harus digunakan di dalam NotificationProvider");
  }
  return context;
};

    