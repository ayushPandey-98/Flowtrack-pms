import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { useAuth } from "./AuthContext.jsx";
import { notificationAPI } from "../services/notificationApi.js";
const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading, socket } = useAuth();


  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState(null);
  const notificationsRef = useRef([]);
  const markingReadIdsRef = useRef(new Set());

  useEffect(() => {
    notificationsRef.current = notifications;
  }, [notifications]);

  /* ---------------------------------- */
  /* Badge / icon update helpers      */
  /* ---------------------------------- */
  const trySetAppBadge = useCallback(async (count) => {
    try {
      if (!("setAppBadge" in navigator)) return;
      // Some browsers require integer>=0
      await navigator.setAppBadge(Math.max(0, count));
    } catch {
      // Badge API is not supported everywhere; fail silently.
    }
  }, []);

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
    async ({ unreadOnly = false, readOnly = false } = {}) => {
      if (!isAuthenticated || authLoading) return;

      try {
        setLoading(true);
        setError(null);

        const response = await notificationAPI.getNotifications({
          page: 1,
          limit: 20,
          unreadOnly,
          readOnly,
        });

        setNotifications(response?.data?.data || []);
        setUnreadCount(response?.data?.unreadCount || 0);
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
  /* Mark as read                       */
  /* ---------------------------------- */
  const markAsRead = useCallback(async ({ notificationId, all = false }) => {
    if (notificationId && markingReadIdsRef.current.has(notificationId)) {
      return { success: true };
    }

    if (notificationId) {
      markingReadIdsRef.current.add(notificationId);
    }

    try {
      await notificationAPI.markAsRead({
        notificationId,
        all,
      });

      if (all) {
        setNotifications((prev) =>
          prev.map((item) => ({ ...item, isRead: true })),
        );
        setUnreadCount(0);
      } else if (notificationId) {
        const wasUnread = notificationsRef.current.some(
          (item) => item._id === notificationId && !item.isRead,
        );

        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notificationId ? { ...item, isRead: true } : item,
          ),
        );

        if (wasUnread) {
          setUnreadCount((prev) => Math.max(0, prev - 1));
        }
      }

      return { success: true };
    } catch (error) {
      console.error("Mark read failed:", error);

      return {
        success: false,
        error: error.message,
      };
    } finally {
      if (notificationId) {
        markingReadIdsRef.current.delete(notificationId);
      }
    }
  }, []);

  /* ---------------------------------- */
  /* Clear all                          */
  /* ---------------------------------- */
  const clearAll = useCallback(async () => {
    try {
      await notificationAPI.clearNotifications();

      setNotifications((prev) => prev.filter((item) => item.isRead));
      setUnreadCount(0);

      return { success: true };
    } catch (error) {
      console.error("Clear failed:", error);

      return {
        success: false,
        error: error.message,
      };
    }
  }, []);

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
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isAuthenticated, authLoading, initialized, fetchUnreadCount]);

  /* ---------------------------------- */
  /* Update PWA app badge             */
  /* ---------------------------------- */
  useEffect(() => {
    if (!isAuthenticated || authLoading || !initialized) return;
    trySetAppBadge(unreadCount);
  }, [isAuthenticated, authLoading, initialized, unreadCount, trySetAppBadge]);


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
