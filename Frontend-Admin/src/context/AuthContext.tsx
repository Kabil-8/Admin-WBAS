import React, { createContext, useState, useContext, useEffect } from "react";
import { apiRequest } from "../utils/api";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

// ✅ helper: read token from anywhere
const getAnyToken = () =>
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  localStorage.getItem("adminToken") ||
  sessionStorage.getItem("adminToken");

// ✅ helper: clear all auth keys (user + admin)
const clearAuthStorage = () => {
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");
  localStorage.removeItem("adminToken");
  sessionStorage.removeItem("adminToken");

  localStorage.removeItem("user");
  localStorage.removeItem("adminData");
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ On app load: restore session if token exists
  useEffect(() => {
    const token = getAnyToken();

    // Quick hydrate from storage to avoid "Loading..." forever
    const cachedUser =
      localStorage.getItem("user") || localStorage.getItem("adminData");

    if (cachedUser) {
      try {
        setUser(JSON.parse(cachedUser));
      } catch {
        // ignore bad JSON
      }
    }

    if (token) {
      fetchProfile(); // interceptor adds token
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const userData = await apiRequest<User>("/auth/me");
      setUser(userData);

      // store unified cache (and keep adminData if admin)
      localStorage.setItem("user", JSON.stringify(userData));
      if (userData.role === "ADMIN") {
        localStorage.setItem("adminData", JSON.stringify(userData));
      }
    } catch (error) {
      clearAuthStorage();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Normal login (student/teacher/admin if your backend allows)
  const login = async (email: string, password: string, rememberMe: boolean = true) => {
    setLoading(true);
    try {
      const response = await apiRequest<{ token: string; user?: User }>("/auth/login", {
        method: "POST",
        data: { email, password },
      });

      // store in local or session
      if (rememberMe) {
        localStorage.setItem("token", response.token);
        sessionStorage.removeItem("token");
      } else {
        sessionStorage.setItem("token", response.token);
        localStorage.removeItem("token");
      }

      // If backend returns user, use it immediately; else call /me
      if (response.user) {
        setUser(response.user);
        localStorage.setItem("user", JSON.stringify(response.user));
        if (response.user.role === "ADMIN") {
          localStorage.setItem("adminData", JSON.stringify(response.user));
        }
        setLoading(false);
      } else {
        await fetchProfile();
      }
    } catch (err) {
      setLoading(false);
      throw err;
    }
  };

  const register = async (name: string, email: string, password: string) => {
    await apiRequest("/auth/register", {
      method: "POST",
      data: { name, email, password },
    });
  };

  const logout = () => {
    clearAuthStorage();
    setUser(null);
    window.location.href = "/login";
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === "ADMIN",
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};