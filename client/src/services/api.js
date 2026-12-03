import axios from "axios";

const api = axios.create({
  // Online, VITE_API_URL is the Render address (set on Vercel). On your laptop it's localhost.
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// The login token: in localStorage with Remember me (kept after the browser closes),
// otherwise in sessionStorage (gone when the browser closes)
export function getToken() {
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

// Before every request, attach the login token (if there is one).
api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Turns an Axios error into a message we can show on screen
export function errorMessage(err, fallback) {
  return err.response?.data?.message || fallback;
}

export default api;
