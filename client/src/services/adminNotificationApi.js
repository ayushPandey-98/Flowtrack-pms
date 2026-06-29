import { API } from "./api.js";

export const adminNotificationAPI = {
  // GET /api/notifications/admin
  getAdminNotifications: ({
    page = 1,
    limit = 20,
    employeeId,
    performedById,
    projectId,
    unreadOnly = false,
    readOnly = false,
    q,
  } = {}) =>
    API.get("/notifications/admin", {
      params: {
        page,
        limit,
        employeeId,
        performedById,
        projectId,
        unreadOnly: unreadOnly ? "true" : "false",
        readOnly: readOnly ? "true" : "false",
        q,
      },
    }),

  // GET /api/notifications/admin/unread-count
  getAdminUnreadCount: ({
    employeeId,
    performedById,
    projectId,
  } = {}) =>
    API.get("/notifications/admin/unread-count", {
      params: {
        employeeId,
        performedById,
        projectId,
      },
    }),
};

