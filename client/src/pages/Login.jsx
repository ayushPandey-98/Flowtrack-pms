import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { API } from "../services/api";
import { useAuth } from "../context/AuthContext";

// ── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Mail: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Lock: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  User: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Eye: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  EyeOff: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ),
  Shield: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  ChevronDown: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  AlertCircle: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  ),
  Check: () => (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  LogIn: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" y1="12" x2="3" y2="12" />
    </svg>
  ),
  UserPlus: () => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <line x1="20" y1="8" x2="20" y2="14" />
      <line x1="23" y1="11" x2="17" y2="11" />
    </svg>
  ),
  ArrowRight: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Zap: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  BarChart: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  ),
  Users: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Layers: () => (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="12 2 2 7 12 12 22 7 12 2" />
      <polyline points="2 17 12 22 22 17" />
      <polyline points="2 12 12 17 22 12" />
    </svg>
  ),
};

// ── FlowTrack Logo ────────────────────────────────────────────────────────────
function FlowTrackLogo({ size = "md", onDark = false }) {
  const textSize = {
    sm: "text-xl",
    md: "text-2xl",
    lg: "text-3xl",
    xl: "text-4xl",
  }[size];
  const iconSize = { sm: 28, md: 34, lg: 40, xl: 48 }[size];
  return (
    <div className="flex items-center gap-2.5">
      <svg width={iconSize} height={iconSize} viewBox="0 0 40 40" fill="none">
        <rect
          width="40"
          height="40"
          rx="10"
          fill={onDark ? "white" : "#1d4ed8"}
        />
        <path
          d="M8 28 L14 16 L20 22 L25 17 L32 28"
          stroke={onDark ? "#1d4ed8" : "white"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="14" cy="16" r="2" fill={onDark ? "#1d4ed8" : "white"} />
        <circle cx="25" cy="17" r="2" fill={onDark ? "#1d4ed8" : "white"} />
      </svg>
      <span
        className={`${textSize} font-extrabold tracking-tight`}
        style={{
          color: onDark ? "white" : "#1d4ed8",
          fontFamily: "'DM Sans', sans-serif",
          letterSpacing: "-0.03em",
        }}
      >
        FlowTrack
      </span>
    </div>
  );
}

// ── Input ─────────────────────────────────────────────────────────────────────
function InputField({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  disabled,
  IconComp,
  rightEl,
}) {
  return (
    <div>
      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <div className="relative group">
        {IconComp && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-600 transition-colors">
            <IconComp />
          </div>
        )}
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`w-full border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-800
            focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 focus:bg-white
            placeholder-slate-300 transition-all duration-200 disabled:opacity-60 py-2.5
            hover:border-slate-300 hover:bg-white
            ${IconComp ? "pl-9 pr-3" : "px-3.5"} ${rightEl ? "pr-10" : ""}`}
        />
        {rightEl && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {rightEl}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Select ────────────────────────────────────────────────────────────────────
function SelectField({ label, value, onChange, disabled, IconComp, children }) {
  return (
    <div>
      <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
        {label}
      </label>
      <div className="relative group">
        {IconComp && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:text-blue-600 transition-colors">
            <IconComp />
          </div>
        )}
        <select
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`w-full border border-slate-200 bg-slate-50 rounded-xl text-sm text-slate-800
            focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400 focus:bg-white
            appearance-none transition-all duration-200 disabled:opacity-60 py-2.5 pr-9
            hover:border-slate-300 hover:bg-white
            ${IconComp ? "pl-9" : "px-3.5"}`}
        >
          {children}
        </select>
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
          <Icon.ChevronDown />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [msLoading, setMsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("DEVELOPER");

  const navigate = useNavigate();
  const { login, token, user } = useAuth();

  useEffect(() => {
    if (token && user) navigateByRole(user.role);
  }, [token, user]);

  const navigateByRole = (r) => {
    const routes = {
      ADMIN: "/admin",
      PM: "/Project-manager",
      DEVELOPER: "/developer",
      QA: "/qa",
      BUSINESS_USER: "/business",
    };
    navigate(routes[r] || "/business", { replace: true });
  };

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!name || !password) return setError("Please enter name and password");
    if (name.length < 2) return setError("Name must be at least 2 characters");
    setLoading(true);
    try {
      const res = await API.post("/auth/login", { name, password });
      const { token, user } = res.data;

      // Track MS login completion if started
      const msStart = localStorage.getItem("ms_login_start");
      if (msStart) {
        localStorage.removeItem("ms_login_start");
        // Frontend tracking complete - backend already logged
        console.log("✅ MS Login flow completed:", msStart);
      }

      login(user, token);
      window.history.replaceState(null, "", window.location.href);
      navigateByRole(user.role);
    } catch (err) {
      const errorData = err.response?.data || {};
      if (errorData.status === "Pending") {
        toast.info("Your account is pending admin approval.", {
          duration: 4000,
        });
        navigate("/waiting");
      } else if (errorData.status === "Rejected") {
        toast.error("Account rejected. Contact administrator.", {
          duration: 5000,
        });
        navigate("/rejected");
      } else {
        setError(errorData.message || "Invalid name or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    if (!name || !email || !password)
      return setError("Please fill in all fields");
    if (name.length < 2) return setError("Name must be at least 2 characters");
    if (!isValidEmail(email))
      return setError("Please enter a valid email address");
    if (password.length < 6)
      return setError("Password must be at least 6 characters");
    setLoading(true);
    try {
      const res = await API.post("/auth/register", {
        name,
        email,
        password,
        role,
      });
      if (res.data.autoApproved) {
        toast.success(
          "✅ Trusted company email detected. Account auto-approved!",
        );
        navigateByRole(role);
      } else {
        toast.info("Account created. Waiting for admin approval.");
        navigate("/waiting-approval");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin((v) => !v);
    setError("");
    setSuccess("");
    setName("");
    setEmail("");
    setPassword("");
  };

  const demos = [
    { role: "Admin", pill: "bg-violet-100 text-violet-700" },
    { role: "PM", pill: "bg-violet-100 text-violet-700" },
    { role: "Developer", pill: "bg-blue-100 text-blue-700" },
    { role: "QA", pill: "bg-emerald-100 text-emerald-700" },
    { role: "Clien", pill: "bg-emerald-100 text-emerald-700" },
  ];

  const features = [
    { Ic: Icon.Zap, label: "Real-time task tracking" },
    { Ic: Icon.BarChart, label: "Project health analytics" },
    { Ic: Icon.Users, label: "Team collaboration tools" },
    { Ic: Icon.Layers, label: "Sprint management" },
  ];

  return (
    <div
      style={{ fontFamily: "'DM Sans','Helvetica Neue',sans-serif" }}
      className="h-screen w-screen overflow-hidden flex"
    >
      {/* ── Left panel — blue brand side ─────────────────────────────── */}
      <div
        className="hidden lg:flex lg:w-[46%] flex-col justify-between p-12 relative overflow-hidden"
        style={{
          background:
            "linear-gradient(150deg, #111827 0%, #374151 40%, #6b7280 100%)",
        }}
      >
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
          {/* Dot grid */}
          <svg
            className="absolute inset-0 w-full h-full opacity-[0.07]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="dotgrid"
                x="0"
                y="0"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.5" fill="white" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dotgrid)" />
          </svg>
          {/* Glow orbs */}
          <div
            className="absolute -top-32 -right-32 w-96 h-96 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(96,165,250,0.25) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute bottom-0 -left-20 w-80 h-80 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(37,99,235,0.3) 0%, transparent 70%)",
            }}
          />
          {/* Rings */}
          <div className="absolute -bottom-16 -right-16 w-72 h-72 rounded-full border border-white/10" />
          <div className="absolute -bottom-8 -right-8 w-52 h-52 rounded-full border border-white/10" />
        </div>

        {/* Logo */}
        <div className="relative z-10">
          <FlowTrackLogo size="lg" onDark />
          <p className="text-blue-200/80 text-xs mt-2.5 font-medium">
            Project Management Platform
          </p>
        </div>

        {/* Main copy */}
        <div className="relative z-10">
          <h1
            className="font-extrabold text-white leading-[1.15] tracking-tight mb-4"
            style={{ fontSize: "2.8rem" }}
          >
            Ship projects
            <br />
            <span style={{ color: "#93c5fd" }}>faster.</span>
            <br />
            Every sprint.
          </h1>
          <p className="text-blue-100/80 text-sm leading-relaxed max-w-[280px] mb-8">
            One platform for tasks, milestones, bugs, and team collaboration —
            built for modern dev teams.
          </p>

          {/* Feature grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {features.map(({ Ic, label }, i) => (
              <div
                key={i}
                className="flex items-center gap-2.5 rounded-xl px-3.5 py-3"
                style={{
                  background: "rgba(255,255,255,0.1)",
                  backdropFilter: "blur(8px)",
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ background: "rgba(255,255,255,0.15)" }}
                >
                  <Ic />
                </div>
                <span className="text-white/90 text-[11px] font-medium leading-snug">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right panel — clean white form ───────────────────────────── */}
      <div className="flex-1 min-h-screen bg-white relative overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 flex items-center justify-center">
        {/* Soft Background */}
        <div
          className="absolute top-0 right-0 w-72 h-72 rounded-full blur-3xl opacity-50 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(148,163,184,0.16) 0%, transparent 72%)",
          }}
        />
        <div
          className="absolute bottom-0 left-0 w-64 h-64 rounded-full blur-3xl opacity-50 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(71,85,105,0.10) 0%, transparent 72%)",
          }}
        />

        {/* Main Card */}
        <div className="relative z-10 w-full max-w-[430px]">
          <div className="bg-white border border-slate-200 rounded-3xl shadow-xl px-5 sm:px-7 py-6 sm:py-7">
            {/* Mobile Logo */}
            <div className="flex justify-center mb-5 lg:hidden">
              <FlowTrackLogo size="lg" />
            </div>

            {/* Heading */}
            <div className="mb-5">
              <h2 className="text-[24px] sm:text-[28px] font-extrabold text-slate-900 leading-tight">
                {isLogin ? "Welcome back" : "Create account"}
              </h2>

              <p className="text-slate-500 text-sm mt-1">
                {isLogin
                  ? "Sign in to continue to FlowTrack."
                  : "Create your account in seconds."}
              </p>
            </div>

            {/* Switch Tabs */}
            <div className="flex rounded-2xl bg-slate-100 p-1 mb-5">
              {[
                { mode: true, label: "Sign In", Ic: Icon.LogIn },
                { mode: false, label: "Create", Ic: Icon.UserPlus },
              ].map(({ mode, label, Ic }) => (
                <button
                  key={String(mode)}
                  onClick={() => isLogin !== mode && switchMode()}
                  className={`flex-1 h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                    isLogin === mode
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Ic />
                  {label}
                </button>
              ))}
            </div>

            {/* Alerts */}
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 flex gap-2">
                <Icon.AlertCircle />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-700 flex gap-2">
                <Icon.Check />
                <span>{success}</span>
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={isLogin ? handleLogin : handleRegister}
              className="space-y-3.5"
            >
              <InputField
                label="Name"
                placeholder="Ayush Pandey"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                IconComp={Icon.User}
              />

              {!isLogin && (
                <InputField
                  label="Email Address"
                  type="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  IconComp={Icon.Mail}
                />
              )}

              <InputField
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                IconComp={Icon.Lock}
                rightEl={
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <Icon.EyeOff /> : <Icon.Eye />}
                  </button>
                }
              />

              {!isLogin && (
                <SelectField
                  label="Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={loading}
                  IconComp={Icon.Shield}
                >
                  <option value="PM">Project Manager</option>
                  <option value="DEVELOPER">Developer</option>
                  <option value="QA">QA Tester</option>
                </SelectField>
              )}

              {/* Main Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-2xl bg-slate-900 hover:bg-black text-white text-sm font-bold flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {isLogin ? "Signing in..." : "Creating..."}
                  </>
                ) : (
                  <>
                    {isLogin ? "Sign In to FlowTrack" : "Create Account"}
                    <Icon.ArrowRight />
                  </>
                )}
              </button>

              {/* Microsoft Login */}
              {isLogin && (
                <button
                  type="button"
                  disabled={loading || msLoading}
                  onClick={() => {
                    setMsLoading(true);
                    localStorage.setItem(
                      "ms_login_start",
                      Date.now().toString(),
                    );

                    window.location.href =
                      `${import.meta.env.VITE_API_URL}/api/auth/azure`;
                  }}
                  className="w-full h-11 rounded-2xl border border-slate-300 bg-white text-slate-700 font-bold text-sm flex items-center justify-center gap-3 hover:bg-slate-50 transition"
                >
                  <div
                    className="w-5 h-5 bg-cover bg-center bg-no-repeat"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24'%3E%3Cpath fill='%23F25022' d='M1 1h10v10H1z'/%3E%3Cpath fill='%237FBA00' d='M13 1h10v10H13z'/%3E%3Cpath fill='%2300A4EF' d='M1 13h10v10H1z'/%3E%3Cpath fill='%23FFB900' d='M13 13h10v10H13z'/%3E%3C/svg%3E")`,
                    }}
                  />

                  {msLoading ? "Redirecting..." : "Continue with Microsoft"}
                </button>
              )}
            </form>

            {/* Footer Links */}
            <p className="text-center text-xs text-slate-500 mt-4">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={switchMode}
                className="font-bold text-slate-800 hover:text-black"
              >
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </p>

            {/* Demo */}
            <div className="mt-5 pt-4 border-t border-slate-100 lg:hidden">
              <p className="text-center text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                Demo · password: password123
              </p>

              <div className="flex flex-wrap justify-center gap-2">
                {demos.map((d, i) => (
                  <span
                    key={i}
                    className={`text-[10px] font-semibold px-2.5 py-1 rounded-xl ${d.pill}`}
                  >
                    {d.role}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom */}
            <p className="text-center text-[10px] text-slate-400 mt-5">
              Protected by FlowTrack • Secure Login
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
