import axios from "axios";
export { projectAPI } from "./projectApi.js";

// ✅ Create axios instance
export const API = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`, // Backend server port
});

// ✅ Request Interceptor - Add token to all requests
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// ✅ Response Interceptor - Handle auth errors (logout only on specific routes)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    // 🆕 Only logout for LOGIN/REGISTER endpoints, not data fetches
    const unauthorizedPaths = ['/auth/login', '/auth/register', '/auth/azure'];
    const isAuthRoute = unauthorizedPaths.some(path => 
      error.config?.url?.includes(path)
    );
    
    if (error.response?.status === 401 && isAuthRoute) {
      console.log('🔐 Auth route 401 - clearing storage');
      localStorage.clear();
      window.location.href = "/";
    } else if (error.response?.status === 401) {
      console.warn('⚠️ 401 on data route - token stale, refreshing auth context');
      // Let AuthContext handle gracefully (no auto-logout)
    }

    return Promise.reject(error);
  },
);

// Task API functions
export const getTask = (id) => API.get(`/tasks/${id}`);
export const addTaskComment = (id, text) =>
  API.post(`/tasks/${id}/comments`, { text });
export const importTasks = (data) => API.post("/tasks/import", data);

// Bug API functions
export const getBugs = () => API.get("/bugs");
export const deleteBug = (id) => API.delete(`/bugs/${id}`);

// Sprint API functions
export const getSprintComments = (id) => API.get(`/sprints/${id}/comments`);
export const addSprintComment = (id, text) =>
  API.post(`/sprints/${id}/comments`, { text });

// User Management API functions
export const getRejectedUsers = () => API.get("/auth/rejected-users");
export const getEditedUsers = () => API.get("/auth/edited-users");
export const reApproveUser = (id) => API.put(`/auth/${id}/re-approve`);
export const updateUser = (id, data) => API.put(`/users/${id}`, data);
export const deleteUser = (id) => API.delete(`/users/${id}`);

// Microsoft Login Tracking APIs
export const getMicrosoftLoginLogs = () => API.get("/auth/microsoft-login-logs");
export const getMicrosoftLoginErrors = () => API.get("/auth/microsoft-login-errors");

// Notification API
export { notificationAPI } from './notificationApi.js';

