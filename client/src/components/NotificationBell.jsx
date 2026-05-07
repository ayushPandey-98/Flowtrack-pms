import { useState, useRef, useEffect } from "react";
import { useNotifications } from "../context/NotificationContext.jsx";
import { toast } from "sonner";

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    clearAll,
    fetchUnreadCount,
    fetchNotifications,
  } = useNotifications();

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    const result = await markAsRead({ all: true });
    if (result.success) {
      toast.success("All notifications marked as read");
    }
  };

  const handleClearAll = async () => {
    if (confirm("Clear all unread notifications? This cannot be undone.")) {
      const result = await clearAll();
      if (result.success) {
        toast.success("Unread notifications cleared");
      }
    }
  };

  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins === 1) return "1 min ago";
    if (diffMins < 60) return `${diffMins} mins ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return `${Math.floor(diffMins / 1440)}d ago`;
  };

  return (
    <div className="relative z-[9999]" ref={dropdownRef} >
      {/* Bell Button */}
      <button
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className="relative p-1.5 rounded-lg hover:bg-slate-100 transition-colors group"
        title={`${unreadCount} unread notifications`}
      >
        {/* Bell Icon */}
        <svg
          className="w-6 h-6 text-slate-600 group-hover:text-slate-900 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Unread Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-2 -right-2 flex items-center justify-center w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full shadow-lg">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {dropdownOpen && (
        <div className="absolute top-full right-0 mt-2 w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 ring-1 ring-black/5 z-50 animate-in slide-in-from-top-2 duration-200">
          {/* Header */}
          <div className="p-5 border-b border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-lg">
                Notifications 
              </h3>
              {unreadCount > 0 ? (
                <button
                  onClick={handleMarkAllRead}
                  className="px-3 py-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors"
                  disabled={loading}
                >
                  Mark all read
                </button>
              ) : (
                <span className="text-xs text-slate-500 font-medium">
                  No new
                </span>
              )}
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="p-4 text-center">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-900 rounded-full animate-spin mx-auto" />
            </div>
          )}

          {/* Empty State */}
          {!loading && notifications.length === 0 && (
            <div className="p-8 text-center py-12">
              <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <svg
                  className="w-6 h-6 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-slate-900 mb-1">
                No notifications
              </p>
              <p className="text-xs text-slate-500">You're all caught up!</p>
            </div>
          )}

          {/* Notifications List */}
          {!loading && notifications.length > 0 && (
            <div className="max-h-96 overflow-y-auto">
              {notifications.slice(0, 10).map((notification) => (
                <div
                  key={notification._id}
                  className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors ${!notification.isRead ? "bg-blue-50 border-blue-100" : ""}`}
                >
                  <div className="flex items-start gap-3">
                    {/* Icon */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${!notification.isRead ? "bg-blue-500 text-white shadow-lg" : "bg-slate-100 text-slate-500"}`}
                    >
                      {notification.type === "task" && (
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                      )}
                      {notification.type === "project" && (
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                          />
                        </svg>
                      )}
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      {/* Activity Badge */}
                      {notification.activityType && (
                        <span
                          className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full mb-1 ${
                            notification.activityType === "create"
                              ? "bg-green-100 text-green-700"
                              : notification.activityType === "update"
                                ? "bg-blue-100 text-blue-700"
                                : notification.activityType === "delete"
                                  ? "bg-red-100 text-red-700"
                                  : notification.activityType ===
                                      "status_change"
                                    ? "bg-purple-100 text-purple-700"
                                    : notification.activityType === "assign"
                                      ? "bg-indigo-100 text-indigo-700"
                                      : notification.activityType === "remove"
                                        ? "bg-orange-100 text-orange-700"
                                        : notification.activityType ===
                                            "comment"
                                          ? "bg-teal-100 text-teal-700"
                                          : notification.activityType ===
                                              "deadline"
                                            ? "bg-yellow-100 text-yellow-700"
                                            : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {notification.activityType === "create"
                            ? "Created"
                            : notification.activityType === "update"
                              ? "Updated"
                              : notification.activityType === "delete"
                                ? "Deleted"
                                : notification.activityType === "status_change"
                                  ? "Status"
                                  : notification.activityType === "assign"
                                    ? "Assigned"
                                    : notification.activityType === "remove"
                                      ? "Removed"
                                      : notification.activityType === "comment"
                                        ? "Comment"
                                        : notification.activityType ===
                                            "deadline"
                                          ? "Deadline"
                                          : notification.activityType}
                        </span>
                      )}
                      <p
                        className={`text-sm font-medium mb-1 ${!notification.isRead ? "text-slate-900" : "text-slate-700"}`}
                      >
                        {notification.title}
                      </p>
                      {notification.message && (
                        <p className="text-xs text-slate-500 mb-2 line-clamp-2">
                          {notification.message}
                        </p>
                      )}
                      <p className="text-xs text-slate-400">
                        {formatTimeAgo(notification.createdAt)}
                      </p>
                    </div>

                    {/* Mark Read Button (only for unread) */}
                    {!notification.isRead && (
                      <button
                        onClick={async () => {
                          await markAsRead({
                            notificationId: notification._id,
                          });
                          setDropdownOpen(false);
                        }}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-200 transition-colors ml-2 -mr-2"
                        title="Mark as read"
                      >
                        <svg
                          className="w-4 h-4 text-slate-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          {!loading && notifications.length > 0 && (
            <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={handleClearAll}
                  className="px-3 py-1.5 flex-1 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-xl transition-colors"
                  disabled={unreadCount === 0 || loading}
                >
                  Clear unread ({unreadCount})
                </button>
                <button
                  onClick={() => {
                    fetchUnreadCount();
                    fetchNotifications();
                    toast.info("Notifications refreshed");
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  disabled={loading}
                >
                  Refresh
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Backdrop */}
      {dropdownOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setDropdownOpen(false)}
        />
      )}
    </div>
  );
};

export default NotificationBell;
