import { createContext, useContext, useEffect, useState } from "react";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../services/notificationService";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext();

export function NotificationProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  var userId = user ? user.id : null;

  function reload() {
    setLoading(true);
    setLoadError(false);
    return getNotifications()
      .then(function (data) {
        setNotifications(data);
        setLoading(false);
      })
      .catch(function () {
        setLoadError(true);
        setLoading(false);
      });
  }

  // Load when a user is logged in, and clear the list when they log out.
  useEffect(function () {
    if (authLoading) {
      return;
    }
    if (userId === null) {
      setNotifications([]);
      setLoadError(false);
      setLoading(false);
      return;
    }
    reload();
  }, [userId, authLoading]);

  function setReadFlag(ids, value) {
    setNotifications(function (prev) {
      return prev.map(function (n) {
        if (ids.indexOf(n.id) !== -1) {
          return Object.assign({}, n, { read: value });
        }
        return n;
      });
    });
  }

  function markAsRead(id) {
    var existing = notifications.find(function (n) { return n.id === id; });
    if (!existing || existing.read) {
      return;
    }
    setReadFlag([id], true);
    markNotificationRead(id).catch(function () {
      setReadFlag([id], false);
    });
  }

  function markAllAsRead() {
    var unreadIds = notifications
      .filter(function (n) { return !n.read; })
      .map(function (n) { return n.id; });
    if (unreadIds.length === 0) {
      return;
    }
    setReadFlag(unreadIds, true);
    markAllNotificationsRead().catch(function () {
      setReadFlag(unreadIds, false);
    });
  }

  var unreadCount = notifications.filter(function (n) { return !n.read; }).length;

  var value = {
    notifications: notifications,
    unreadCount: unreadCount,
    loading: loading,
    loadError: loadError,
    reload: reload,
    markAsRead: markAsRead,
    markAllAsRead: markAllAsRead,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  return useContext(NotificationContext);
}