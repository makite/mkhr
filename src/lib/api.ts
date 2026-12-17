import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { toast } from "sonner";

let navigateFunction: ((path: string) => void) | null = null;

export const setNavigate = (navigate: (path: string) => void) => {
  navigateFunction = navigate;
};

type ApiClient = Omit<
  AxiosInstance,
  "request" | "get" | "delete" | "head" | "options" | "post" | "put" | "patch"
> & {
  request<T = any>(config: AxiosRequestConfig): Promise<T>;
  get<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  delete<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  head<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  options<T = any>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T = any>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T>;
  put<T = any>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T>;
  patch<T = any>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<T>;
};

const api: ApiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
}) as unknown as ApiClient;

const raw = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

let refreshPromise: Promise<string | null> | null = null;
let sessionExpiredNotified = false;

const isOnLoginRoute = () => {
  if (typeof window === "undefined") return false;
  const p = window.location.pathname;
  return p === "/" || p === "/auth/login";
};

const handleSessionExpired = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("mkhr_nav_cache");

  if (sessionExpiredNotified || isOnLoginRoute()) {
    return;
  }

  sessionExpiredNotified = true;
  toast.error("Session expired. Please sign in again.", {
    id: "session-expired",
    duration: 4000,
  });

  if (navigateFunction) {
    navigateFunction("/");
  } else {
    window.location.href = "/";
  }

  // Allow future notifications after a fresh login session
  setTimeout(() => {
    sessionExpiredNotified = false;
  }, 5000);
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      sessionExpiredNotified = false;
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    if (!error.response) {
      return Promise.reject({ message: "Network error", status: 0 });
    }

    const { status } = error.response;
    const msg = error.response.data?.message || "Something went wrong";
    const details =
      error.response.data?.errors ||
      error.response.data?.error ||
      error.response.data?.data ||
      null;

    const originalRequest = error.config || {};
    const requestUrl = String(originalRequest.url || "");
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh-token");

    // Deduplicate concurrent 401 refresh attempts into a single in-flight request
    if (status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = raw
            .post("/auth/refresh-token", {})
            .then((refreshRes) => {
              const newToken =
                refreshRes?.data?.data?.accessToken ||
                refreshRes?.data?.data?.token ||
                refreshRes?.data?.accessToken ||
                null;
              if (newToken) {
                localStorage.setItem("token", String(newToken));
              }
              return newToken ? String(newToken) : null;
            })
            .catch(() => null)
            .finally(() => {
              refreshPromise = null;
            });
        }

        const newToken = await refreshPromise;
        if (newToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return (await (api as any).request(originalRequest)) as any;
        }
      } catch {
        // fall through to single session-expired handler
      }
    }

    if (status === 401 && !requestUrl.includes("/auth/login")) {
      handleSessionExpired();
    } else if (status === 403 && !isOnLoginRoute()) {
      toast.error(msg || "Insufficient permissions", {
        id: "permission-denied",
        duration: 3500,
      });
    }

    return Promise.reject({ message: msg, status, details });
  },
);

export default api;
