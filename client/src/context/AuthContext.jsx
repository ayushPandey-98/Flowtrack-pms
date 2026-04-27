import {
  createContext,
  useState,
  useEffect,
  useContext,
  useRef,
  useCallback,
  useMemo,
} from "react";
import io from "socket.io-client";

// ✅ Create Auth Context
const AuthContext = createContext();

// ✅ Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true); // Start true, set false after sync restore
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null);
  const socketRef = useRef(null);

  // 🔐 Parse MS login params + Sync init
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    console.log(
      "🔍 AuthContext mount - URL params:",
      Object.fromEntries(urlParams),
    );

    const token = urlParams.get("token");
    const userStr = urlParams.get("user");

    if (token && userStr) {
      try {
        console.log("🚀 AuthContext parsing MS params");
        const userData = JSON.parse(decodeURIComponent(userStr));
        console.log("✅ MS login data:", userData.name, userData.role);

        // Clear URL & login
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname,
        );
        login(userData, token, { autoRedirect: false });

        return; // Skip localStorage sync - MS login takes priority
      } catch (e) {
        console.error("❌ MS param parse error:", e);
      }
    }

    // Fallback localStorage sync
    const storedToken = localStorage.getItem("token");
    const storedUserStr = localStorage.getItem("user");
    if (storedToken && storedUserStr) {
      try {
        const userData = JSON.parse(storedUserStr);
        if (userData._id && userData.role) {
          setToken(storedToken);
          setUser({ ...userData, id: userData._id || userData.id });
        }
      } catch (e) {
        localStorage.clear();
      }
    }

    setLoading(false);
  }, []); // Single run on mount

  // Socket connection - only when token changes
  useEffect(() => {
    if (!token) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      return;
    }

    if (!socketRef.current?.connected) {
      socketRef.current = io(`${import.meta.env.VITE_API_URL}`, {
        auth: { token },
      });
      setSocket(socketRef.current);
      console.log("🔌 Socket: Connected once on valid token");
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
    };
  }, [token]);

  // ✅ Idempotent login function (skips if no change)
  const login = useCallback((userData, authToken, options = {}) => {
    // Skip if already authenticated with same data
    const currentUserStr = localStorage.getItem("user");
    const currentToken = localStorage.getItem("token");

    if (
      currentUserStr &&
      currentToken === authToken &&
      JSON.stringify(JSON.parse(currentUserStr)) === JSON.stringify(userData)
    ) {
      console.log("⏭️ Login: Already authenticated, skipping");
      return;
    }

    setUser(userData);
    setToken(authToken);
    localStorage.setItem("token", authToken);
    localStorage.setItem("user", JSON.stringify(userData));
    setError(null);

    // Track MS login completion if started
    const msStart = localStorage.getItem("ms_login_start");
    if (msStart) {
      localStorage.removeItem("ms_login_start");
      console.log("✅ MS Login flow completed:", msStart);
    }

    // Skip auto-redirect for /auth-success controlled redirect
    if (!options.autoRedirect) {
      console.log("⏳ AuthContext: Auto-redirect disabled for success page");
      return;
    }

    // Auto-navigate to role dashboard
    const roleRoutes = {
      ADMIN: "/admin",
      PM: "/Project-manager",
      DEVELOPER: "/developer",
      QA: "/qa",
      BUSINESS_USER: "/business",
    };
    const rolePath = roleRoutes[userData.role] || "/business";
    console.log("🚀 Auto-redirect to:", rolePath);
    window.location.href = window.location.origin + rolePath; // Force full page reload for clean state
  }, []);

  // ✅ Logout function
  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.clear();
    setError(null);
  };

  // ✅ Set error
  const setAuthError = (errorMsg) => {
    setError(errorMsg);
  };

  // ✅ Check if user is authenticated
  const isAuthenticated = !!token && !!user;

  // ✅ Check if user has specific role
  const hasRole = useCallback(
    (role) => {
      if (Array.isArray(role)) {
        return role.includes(user?.role);
      }
      return user?.role === role;
    },
    [user?.role],
  );

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authLoading: loading,
      error,
      login,
      logout,
      setAuthError,
      isAuthenticated,
      hasRole,
      socket,
    }),
    [user, token, loading, error, isAuthenticated, hasRole, socket],
  );

  // 🆕 Sync restore + set loading false (runs once)
  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const storedUserStr = localStorage.getItem("user");

    if (storedToken && storedUserStr) {
      try {
        const userData = JSON.parse(storedUserStr);
        if (userData._id && userData.role && storedToken.length > 10) {
          setToken(storedToken);
          setUser({ ...userData, id: userData._id || userData.id });
          console.log("⚡ Sync restore:", userData.role);
        }
      } catch (e) {
        localStorage.clear();
      }
    }
    // Always complete loading
    setLoading(false);
  }, []);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// ✅ Custom hook to use Auth Context
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
