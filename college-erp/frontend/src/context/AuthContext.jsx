import { createContext, useContext, useState } from "react";
import { api } from "../lib/api";
import { demoUsers } from "../data/mock";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const portalFor = (role) => (role === "super_admin" || role === "admin" ? "admin" : role);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("erp_user") || "null"));

  const save = (u, token) => {
    localStorage.setItem("erp_user", JSON.stringify(u));
    localStorage.setItem("erp_token", token);
    setUser(u);
  };

  const login = async ({ email, password }) => {
    if (USE_MOCK) {
      const found = demoUsers.find((u) => u.email === email && u.password === password);
      if (!found) throw new Error("Email or password is incorrect.");
      const { password: _p, ...safe } = found;
      save(safe, "mock-token");
      return safe;
    }
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("erp_refresh", data.refreshToken);
    save(data.user, data.accessToken);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem("erp_user");
    localStorage.removeItem("erp_token");
    localStorage.removeItem("erp_refresh");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
