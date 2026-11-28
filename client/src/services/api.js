import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// Before every request, attach the login token (if there is one).
// This is used from Part 4 onwards.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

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
