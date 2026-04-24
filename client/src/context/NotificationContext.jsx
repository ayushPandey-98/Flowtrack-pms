import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useAuth } from "./AuthContext.jsx";
import { notificationAPI } from "../services/notificationApi.js";
import { io } from "socket.io-client";


const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  // 🔥 FIXED: authLoading added
  const { isAuthenticated, authLoading, socket } = useAuth();


  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState(null);

  /* ---------------------------------- */
  /* Fetch unread badge count           */
  /* ---------------------------------- */
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated || authLoading) return;

    try {
      const response = await notificationAPI.getUnreadCount();

      setUnreadCount(response?.data?.unreadCount || 0);
    } catch (error) {
      console.debug("Badge fetch failed:", error.message);
      setUnreadCount(0);
    }
  }, [isAuthenticated, authLoading]);

  /* ---------------------------------- */
  /* Fetch full notifications           */
  /* ---------------------------------- */
  const fetchNotifications = useCallback(
    async ({ unreadOnly = false } = {}) => {
      if (!isAuthenticated || authLoading) return;

      try {
        setLoading(true);
        setError(null);

        const response = await notificationAPI.getNotifications({
          page: 1,
          limit: 20,
          unreadOnly,
        });

        setNotifications(response?.data?.data || []);
      } catch (error) {
        console.error(
          "Failed to fetch notifications:",
          error?.response?.data || error.message,
        );

        setError(
          error?.response?.data?.error || "Failed to load notifications.",
        );

        setNotifications([]);
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, authLoading],
  );

  /* ---------------------------------- */
  /* Refresh list if unread exists      */
  /* ---------------------------------- */
  const refreshNotifications = useCallback(() => {
    if (unreadCount > 0 && notifications.length === 0) {
      fetchNotifications();
    }
  }, [unreadCount, notifications.length, fetchNotifications]);

  /* ---------------------------------- */
  /* Mark as read                       */
  /* ---------------------------------- */
  const markAsRead = async ({ notificationId, all = false }) => {
    try {
      await notificationAPI.markAsRead({
        notificationId,
        all,
      });

      if (all) {
        setNotifications([]);
        setUnreadCount(0);
      } else if (notificationId) {
        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notificationId ? { ...item, isRead: true } : item,
          ),
        );

        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      return { success: true };
    } catch (error) {
      console.error("Mark read failed:", error);

      return {
        success: false,
        error: error.message,
      };
    }
  };

  /* ---------------------------------- */
  /* Clear all                          */
  /* ---------------------------------- */
  const clearAll = async () => {
    try {
      await notificationAPI.clearNotifications();

      setNotifications([]);
      setUnreadCount(0);

      return { success: true };
    } catch (error) {
      console.error("Clear failed:", error);

      return {
        success: false,
        error: error.message,
      };
    }
  };

  /* ---------------------------------- */
  /* Initialize after login             */
  /* ---------------------------------- */
  useEffect(() => {
    if (isAuthenticated && !authLoading && !initialized) {
      const init = async () => {
        await Promise.all([fetchUnreadCount(), fetchNotifications()]);

        setInitialized(true);
      };

      init();
    }

    if (!isAuthenticated && initialized) {
      // logout reset
      setNotifications([]);
      setUnreadCount(0);
      setInitialized(false);
      setError(null);
    }
  }, [
    isAuthenticated,
    authLoading,
    initialized,
    fetchUnreadCount,
    fetchNotifications,
  ]);

  /* ---------------------------------- */
  /* Polling for new notifications (30s) */
  /* ---------------------------------- */
  useEffect(() => {
    if (!isAuthenticated || authLoading || !initialized) return;

    const interval = setInterval(async () => {
      await fetchUnreadCount();
      if (unreadCount > 0) {
        await fetchNotifications({ unreadOnly: true });
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated, authLoading, initialized, fetchUnreadCount, fetchNotifications, unreadCount]);

  /* ---------------------------------- */
  /* WebSocket real-time notifications  */
  /* ---------------------------------- */
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    socket.on('newNotification', (notification) => {
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      console.log('🔔 New real-time notification:', notification.title);
    });

    return () => {
      socket.off('newNotification');
    };
  }, [socket, isAuthenticated]);


  const value = {
    notifications,
    unreadCount,
    loading,
    initialized,
    error,
    fetchUnreadCount,
    fetchNotifications,
    markAsRead,
    clearAll,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationProvider",
    );
  }

  return context;
};
