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
import { toast } from "sonner";
import {
  getActivityLabel,
  getActorName,
  getNotificationMessage,
  getNotificationSummary,
} from "../utils/notificationDisplay.js";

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

    socket.on("newNotification", (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);

      const title = notification?.title || notification?.type || "Notification";
      const summary = notification ? getNotificationSummary(notification) : "";
      const message = notification ? getNotificationMessage(notification) : "";
      const actor = notification ? getActorName(notification) : "";
      const action = notification
        ? getActivityLabel(notification?.activityType)
        : "";

      toast.custom(
        (t) => (
          <div
            className="group relative w-[340px] max-w-[calc(100vw-20px)] cursor-pointer pointer-events-auto"
            onClick={() => toast.dismiss(t)}
          >
            <div className="relative rounded-2xl border border-slate-200 bg-white p-3 shadow-xl transition-all duration-200 hover:shadow-2xl">
              {/* Hover Close Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toast.dismiss(t);
                }}
                className="
        absolute
        left-1/2
        top-1/2
        z-20
        flex
        h-8
        w-8
        -translate-x-1/2
        -translate-y-1/2
        items-center
        justify-center
        rounded-full
        bg-slate-900/90
        text-white
        backdrop-blur-sm
        shadow-xl
        opacity-0
        scale-50
        transition-all
        duration-200
        group-hover:opacity-100
        group-hover:scale-100
        hover:bg-red-600
      "
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 6L18 18M18 6L6 18"
                  />
                </svg>
              </button>

              {/* Dark overlay on hover */}
              <div className="absolute inset-0 rounded-2xl bg-black/5 opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

              <div className="relative flex gap-3">
                {/* Icon */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="truncate text-[13px] font-semibold text-slate-900">
                      {title}
                    </h4>

                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-blue-700">
                      {action || "Update"}
                    </span>
                  </div>

                  {(message || summary) && (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500">
                      {message || summary}
                    </p>
                  )}

                  <div className="mt-2 flex items-center justify-between">
                    {actor ? (
                      <div className="flex items-center gap-1.5">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-700">
                          {actor.charAt(0).toUpperCase()}
                        </div>

                        <span className="truncate text-[10px] font-medium text-slate-600">
                          {actor}
                        </span>
                      </div>
                    ) : (
                      <div />
                    )}

                    <span className="text-[10px] text-slate-400">Just now</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ),
        {
          duration: 2500,
        },
      );
    });

    return () => {
      socket.off("newNotification");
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
