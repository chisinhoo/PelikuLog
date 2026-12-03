import { createContext, useContext, useEffect, useState } from "react";
import api, { getToken } from "../services/api";

const AuthContext = createContext(null);

// Keeps the logged-in user available to every page
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the site opens, use the saved token to load the user
  useEffect(() => {
    const token = getToken();

    if (!token) {
      setLoading(false);
      return;
    }

    api.get("/auth/me")
      .then((response) => setUser(response.data))
      .catch(() => {
        localStorage.removeItem("token");
        sessionStorage.removeItem("token");
      })
      .finally(() => setLoading(false));
  }, []);

  // remember: keep the token after the browser closes (localStorage) or not (sessionStorage)
  function saveSession(data, remember = true) {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    (remember ? localStorage : sessionStorage).setItem("token", data.token);
    setUser(data.user);
  }

  async function login(email, password, remember = false) {
    const response = await api.post("/auth/login", { email, password, remember });
    saveSession(response.data, remember);
    return response.data.user;
  }

  // Sends Google's credential to our server, which logs in (or creates) the account
  async function loginWithGoogle(credential, remember = false, mode = "signup") {
    const response = await api.post("/auth/google", { credential, remember, mode });
    saveSession(response.data, remember);
    return response.data.user;
  }

  async function register(form) {
    const response = await api.post("/auth/register", form);
    saveSession(response.data);
  }

  function logout() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, loginWithGoogle, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
