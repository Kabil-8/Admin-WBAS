import axios, {
  AxiosInstance,
  AxiosError,
  InternalAxiosRequestConfig,
  AxiosResponse,
} from "axios";

export interface ApiResponse<T = any> {
  message?: string;
  token?: string;
  data?: T;
  user?: any;
  users?: T[];
  attendance?: T[];
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// ✅ token from user/admin, local/session
const getAuthToken = (): string | null =>
  localStorage.getItem("token") ||
  sessionStorage.getItem("token") ||
  localStorage.getItem("adminToken") ||
  sessionStorage.getItem("adminToken");

// ✅ clear all auth keys
const clearAuthStorage = () => {
  localStorage.removeItem("token");
  sessionStorage.removeItem("token");
  localStorage.removeItem("adminToken");
  sessionStorage.removeItem("adminToken");
  localStorage.removeItem("user");
  localStorage.removeItem("adminData");
};

// Request interceptor
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();

    // ensure headers exists
    config.headers = config.headers ?? ({} as any);

    // If caller already provided Authorization, don't override it.
    const hasAuthHeader =
      typeof (config.headers as any).get === "function"
        ? !!(config.headers as any).get("Authorization")
        : !!(config.headers as any)["Authorization"];

    if (!hasAuthHeader && token) {
      if (typeof (config.headers as any).set === "function") {
        (config.headers as any).set("Authorization", `Bearer ${token}`);
      } else {
        (config.headers as any)["Authorization"] = `Bearer ${token}`;
      }
    }

    // prevent caching for GET
    if ((config.method || "").toLowerCase() === "get") {
      config.params = { ...(config.params || {}), _t: Date.now() };
    }

    return config;
  },
  (error: AxiosError) => {
    console.error("Request error:", error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => response.data,
  async (error: AxiosError<ApiResponse>) => {
    if (error.response) {
      const { status, data } = error.response;

      switch (status) {
        case 400:
          console.error("Bad Request:", data?.message || "Invalid request");
          break;

        case 401:
          console.error("Unauthorized:", data?.message || "Session expired");
          clearAuthStorage();
          if (!window.location.pathname.includes("/login")) {
            window.location.href = "/login";
          }
          break;

        case 403:
          console.error("Forbidden:", data?.message || "Access denied");
          break;

        case 404:
          console.error("Not Found:", data?.message || "Resource not found");
          break;

        case 500:
          console.error(
            "Server Error:",
            data?.message || "Internal server error"
          );
          break;

        default:
          console.error("API Error:", data?.message || "An error occurred");
      }

      const customError = new Error(data?.message || "Request failed") as any;
      customError.status = status;
      customError.data = data;
      return Promise.reject(customError);
    }

    if (error.request) {
      console.error("No response received:", error.request);
      return Promise.reject(new Error("Network error - no response received"));
    }

    console.error("Request setup error:", error.message);
    return Promise.reject(new Error(`Request failed: ${error.message}`));
  }
);

// Types
export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH";

export interface RequestOptions {
  method?: HttpMethod;
  data?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
  timeout?: number;
  withCredentials?: boolean;
}

/**
 * Generic API request
 */
export const apiRequest = async <T = any>(
  url: string,
  options?: RequestOptions
): Promise<T> => {
  const { method = "GET", data, params, headers, timeout, withCredentials } =
    options || {};

  const config: any = {
    url,
    method,
    params,
    headers,
    timeout,
    withCredentials,
  };

  if (data !== undefined) config.data = data;

  try {
    const response = await api(config);
    return response as T;
  } catch (err) {
    console.error(`API Request Failed (${method} ${url}):`, err);
    throw err;
  }
};

// Convenience methods
export const apiGet = <T = any>(
  url: string,
  params?: Record<string, any>,
  headers?: Record<string, string>
) => apiRequest<T>(url, { method: "GET", params, headers });

export const apiPost = <T = any>(
  url: string,
  data?: any,
  headers?: Record<string, string>
) => apiRequest<T>(url, { method: "POST", data, headers });

export const apiPut = <T = any>(
  url: string,
  data?: any,
  headers?: Record<string, string>
) => apiRequest<T>(url, { method: "PUT", data, headers });

export const apiPatch = <T = any>(
  url: string,
  data?: any,
  headers?: Record<string, string>
) => apiRequest<T>(url, { method: "PATCH", data, headers });

export const apiDelete = <T = any>(
  url: string,
  params?: Record<string, any>,
  headers?: Record<string, string>
) => apiRequest<T>(url, { method: "DELETE", params, headers });

// ✅ helper for UI error message
export const handleApiError = (error: any): string => {
  if (error?.message) return error.message;
  if (error?.response?.data?.message) return error.response.data.message;
  return "An unexpected error occurred";
};

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    apiPost<{ token: string; user: any }>("/auth/login", { email, password }),
  register: (userData: any) =>
    apiPost<{ token: string; user: any }>("/auth/register", userData),
  getProfile: () => apiGet<any>("/auth/me"),
  logout: () => apiPost("/auth/logout"),
};

// ✅ Admin API
export const adminAPI = {
  getUsers: () => apiGet<any[]>("/admin/users"),
  getUser: (id: string) => apiGet<any>(`/admin/users/${id}`),
  updateUserRole: (userId: string, role: string) =>
    apiPatch(`/admin/users/${userId}/role`, { role }),
  deleteUser: (userId: string) => apiDelete(`/admin/users/${userId}`),
  getDashboardStats: () => apiGet<any>("/admin/dashboard/stats"),
  getRecentActivity: () => apiGet<any[]>("/admin/dashboard/recent-activity"),
};

// ✅ Attendance API
export const attendanceAPI = {
  markAttendance: (data: any) => apiPost("/attendance/mark", data),

  getMyAttendance: (params?: { startDate?: string; endDate?: string }) =>
    apiGet<any[]>("/attendance/my", params),

  getAllAttendance: (params?: {
    startDate?: string;
    endDate?: string;
    userId?: string;
    status?: string;
  }) => apiGet<any[]>("/attendance/all", params),

  // ✅ REQUIRED for ReportsPage
  getAttendanceByDateRange: (startDate: string, endDate: string) =>
    apiGet<any[]>("/attendance/range", { startDate, endDate }),

  // (optional extras if you use later)
  getAttendanceByDate: (date: string) =>
    apiGet<any[]>(`/attendance/date/${date}`),

  getUserAttendance: (
    userId: string,
    params?: { startDate?: string; endDate?: string }
  ) => apiGet<any[]>(`/attendance/user/${userId}`, params),
};

// ✅ User API (REQUIRED for ReportsPage)
export const userAPI = {
  getUsers: () => apiGet<any[]>("/users"),
  getUserById: (id: string) => apiGet<any>(`/users/${id}`),
  getUsersByRole: (role: string) => apiGet<any[]>(`/users/role/${role}`),
  updateUser: (id: string, data: any) => apiPut(`/users/${id}`, data),
  deleteUser: (id: string) => apiDelete(`/users/${id}`),
};

export default api;