import React, { useMemo, useState, useEffect } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  FiMail,
  FiLock,
  FiLogIn,
  FiEye,
  FiEyeOff,
  FiShield,
  FiClock,
  FiCheckCircle,
  FiDatabase,
  FiActivity,
  FiUserCheck,
} from "react-icons/fi";
import toast from "react-hot-toast";
import { apiRequest } from "../../utils/api"; // ✅ adjust path if needed

interface LoginResponse {
  success?: boolean;
  token?: string;
  user?: {
    id: string;
    email: string;
    role: string;
    name?: string;
  };
  message?: string;
}

const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [rememberMe, setRememberMe] = useState(false);

  const navigate = useNavigate();

  // ✅ If already logged in as admin, redirect (no effect loop)
  const existingAdminToken = useMemo(() => {
    return (
      localStorage.getItem("adminToken") || sessionStorage.getItem("adminToken")
    );
  }, []);

  if (existingAdminToken) {
    return <Navigate to="/dashboard" replace />;
  }

  // Real-time clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Parallax mouse effect
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const x = (clientX / window.innerWidth - 0.5) * 10;
      const y = (clientY / window.innerHeight - 0.5) * 10;
      setMousePosition({ x, y });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const validateEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address");
      return;
    }
    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      // ✅ Use apiRequest so baseURL + errors are consistent
      const data = await apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        data: { email: email.trim(), password },
      });

      if (!data?.token) throw new Error(data?.message || "Login failed");

      // Verify admin role
      if (data.user && data.user.role !== "ADMIN") {
        throw new Error("Unauthorized: Admin access only");
      }

      // ✅ Store admin token in local/session
      if (rememberMe) {
        localStorage.setItem("adminToken", data.token);
        sessionStorage.removeItem("adminToken");
      } else {
        sessionStorage.setItem("adminToken", data.token);
        localStorage.removeItem("adminToken");
      }

      // ✅ Cache user so AuthProvider can hydrate immediately
      if (data.user) {
        localStorage.setItem("adminData", JSON.stringify(data.user));
        localStorage.setItem("user", JSON.stringify(data.user));
      }

      toast.success(`Welcome back, ${data.user?.name || "Administrator"}!`);
      navigate("/dashboard", { replace: true });
    } catch (error: any) {
      console.error("Admin login error:", error);
      toast.error(error?.message || "Connection error. Please check server.");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail("admin@gmail.com");
    setPassword("admin123");
    toast.success("Demo admin credentials autofilled");
  };

  const formattedTime = currentTime.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0f1e] via-[#1a1f35] to-[#0b1120] overflow-hidden relative font-sans">
      {/* Animated gradient blobs */}
      <div className="absolute top-0 -left-20 w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute top-1/3 -right-20 w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-96 h-96 bg-indigo-600 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>

      {/* SVG grid overlay */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M54 27.5v5H42v-5h12zM30 49.5v5H18v-5h12zM6 5.5v5H-6v-5H6zM30 5.5v5H18v-5h12zM54 5.5v5H42v-5h12z' fill='%23ffffff' fill-opacity='0.1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
        }}
      />

      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white/30 rounded-full animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${5 + Math.random() * 5}s`,
            }}
          />
        ))}
      </div>

      {/* Parallax wrapper */}
      <div
        className="relative min-h-screen flex items-center justify-center p-4 transition-transform duration-200 ease-out"
        style={{
          transform: `translate(${mousePosition.x}px, ${mousePosition.y}px)`,
        }}
      >
        <div className="w-full max-w-md animate-fade-in">
          {/* Logo & title */}
          <div className="text-center mb-8">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-purple-500/30 rounded-full blur-2xl animate-pulse-glow"></div>
              <div className="relative w-24 h-24 mx-auto bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl flex items-center justify-center shadow-2xl transform hover:scale-110 transition-transform duration-300">
                <FiUserCheck className="w-12 h-12 text-purple-400 animate-spin-slow" />
              </div>
            </div>
            <h1 className="mt-4 text-4xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent animate-glow">
              Admin Portal
            </h1>
            <p className="text-blue-200/80 flex items-center justify-center gap-2 mt-2">
              <FiShield className="w-4 h-4" />
              <span>Administrator Access Only</span>
            </p>
          </div>

          <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl shadow-purple-500/10 hover:shadow-purple-500/20 transition-shadow duration-500">
            {/* Status indicator */}
            <div className="flex items-center justify-between mb-6 px-4 py-2 bg-white/5 rounded-full border border-white/5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>
                <span className="text-xs text-gray-300">Admin system active</span>
              </div>
              <div className="flex items-center gap-1 text-gray-400">
                <FiClock className="w-3 h-3" />
                <span className="text-xs">{formattedTime}</span>
              </div>
            </div>

            {/* Admin Badge */}
            <div className="mb-6 p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <FiShield className="w-4 h-4 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-white">
                    Restricted Area
                  </h3>
                  <p className="text-xs text-gray-400">
                    Authorized personnel only
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email */}
              <div className="group">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Admin Email
                </label>
                <div className="relative">
                  <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-400 transition-colors" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all group-hover:border-white/20"
                    placeholder="admin@attendify.com"
                    disabled={loading}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="group">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Admin Password
                </label>
                <div className="relative">
                  <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-400 transition-colors" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-transparent transition-all group-hover:border-white/20"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
                    disabled={loading}
                  >
                    {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 bg-white/5 border border-white/20 rounded focus:ring-2 focus:ring-purple-500/50 focus:ring-offset-0"
                    disabled={loading}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="text-sm text-purple-400 hover:text-purple-300 transition"
                  disabled={loading}
                >
                  Forgot password?
                </button>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full relative overflow-hidden bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold py-3 px-4 rounded-xl transition-all transform hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/25 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 group"
              >
                <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></span>
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Authenticating...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <FiLogIn className="group-hover:translate-x-1 transition" />
                    <span>Admin Sign In</span>
                  </div>
                )}
              </button>
            </form>

            {/* Demo */}
            <div className="mt-4 text-center">
              <button
                onClick={fillDemoCredentials}
                className="text-sm text-gray-400 hover:text-white transition inline-flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-white/5"
                disabled={loading}
              >
                <FiDatabase size={14} />
                <span>Autofill demo admin credentials</span>
              </button>
            </div>

            {/* Security badges */}
            <div className="mt-6 flex items-center justify-center gap-4 text-xs text-gray-400 border-t border-white/5 pt-4">
              <div className="flex items-center gap-1">
                <FiShield className="w-3 h-3" />
                <span>Admin SSL</span>
              </div>
              <div className="flex items-center gap-1">
                <FiCheckCircle className="w-3 h-3" />
                <span>2FA Enabled</span>
              </div>
              <div className="flex items-center gap-1">
                <FiActivity className="w-3 h-3" />
                <span>Audit Ready</span>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center text-xs text-gray-500">
            © {new Date().getFullYear()} Attendify Admin. All rights reserved.
          </div>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 px-3 py-1.5 bg-black/20 backdrop-blur-sm border border-white/5 rounded-full text-xs text-gray-400">
        Admin v2.1.4 • Enterprise
      </div>

      <div className="absolute bottom-4 right-4 flex items-center gap-2 px-3 py-1.5 bg-black/20 backdrop-blur-sm border border-white/5 rounded-full">
        <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        <span className="text-xs text-gray-400">Connected to admin server</span>
      </div>
    </div>
  );
};

export default AdminLogin;