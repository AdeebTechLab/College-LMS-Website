import axios from "axios";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("erp_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((r) => r, async (err) => {
  const original = err.config;
  const refresh = localStorage.getItem("erp_refresh");
  if (err.response?.status === 401 && refresh && !original._retried && !original.url.includes("/auth/")) {
    original._retried = true;
    try {
      const { data } = await axios.post(`${baseURL}/auth/refresh`, { refreshToken: refresh });
      localStorage.setItem("erp_token", data.accessToken);
      localStorage.setItem("erp_refresh", data.refreshToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch { /* fall through to sign-out */ }
  }
  if (err.response?.status === 401 && !original.url.includes("/auth/login")) {
    ["erp_token", "erp_refresh", "erp_user"].forEach((k) => localStorage.removeItem(k));
    window.location.assign("/login");
  }
  return Promise.reject(err);
});
