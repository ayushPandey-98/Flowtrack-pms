import { useEffect, useRef, useState, useCallback } from "react";
import { adminNotificationAPI } from "../services/adminNotificationApi";

export default function useAdminSidebarTabCounts({
  employeeId,
  performedById,
  projectId,
}) {
  const [tabCounts, setTabCounts] = useState({
    projects: 0,
    tasks: 0,
    sprints: 0,
    bugs: 0,
    notifications: 0,
  });

  const [loading, setLoading] = useState(false);

  const inFlightRef = useRef(false);

  const fetchTabCounts = useCallback(async () => {
    if (inFlightRef.current) return;

    inFlightRef.current = true;
    setLoading(true);

    try {
      const res = await adminNotificationAPI.getAdminSidebarTabsCounts({
        employeeId: employeeId || undefined,
        performedById: performedById || undefined,
        projectId: projectId || undefined,
        noCache: true,
      });

      setTabCounts(
        res?.data?.tabs || {
          projects: 0,
          tasks: 0,
          sprints: 0,
          bugs: 0,
          notifications: 0,
        },
      );
    } catch (error) {
      console.error("Failed to fetch admin sidebar tab counts", error);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [employeeId, performedById, projectId]);

  // Initial load
  useEffect(() => {
    fetchTabCounts();
  }, [fetchTabCounts]);

  // Reflect Socket.IO notifications immediately and keep the dot until its tab opens.
  useEffect(() => {
    const handleNotification = (event) => {
      const type = String(event.detail?.notification?.type || "").toLowerCase();
      const category = type.startsWith("project")
        ? "projects"
        : type.startsWith("task")
          ? "tasks"
          : type.startsWith("sprint") || type.startsWith("story")
            ? "sprints"
            : type.startsWith("bug")
              ? "bugs"
              : null;

      setTabCounts((current) => ({
        ...current,
        notifications: (current.notifications || 0) + 1,
        ...(category ? { [category]: (current[category] || 0) + 1 } : {}),
      }));
    };

    window.addEventListener(
      "flowtrack:notification-received",
      handleNotification,
    );
    return () =>
      window.removeEventListener(
        "flowtrack:notification-received",
        handleNotification,
      );
  }, []);

  return {
    tabCounts,
    loading,
    fetchTabCounts,
    setTabCounts,
  };
}
