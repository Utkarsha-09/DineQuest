import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: attach token
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("dinequest_admin_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle unauthorized/forbidden
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && (error.response.status === 401 || error.response.status === 403)) {
      // If we get 401/403 on protected admin calls, clear session and dispatch auth-expired event
      if (!window.location.pathname.includes("/login")) {
        sessionStorage.removeItem("dinequest_admin_token");
        sessionStorage.removeItem("dinequest_admin_profile");
        window.location.href = "/login?expired=true";
      }
    }
    return Promise.reject(error);
  }
);
