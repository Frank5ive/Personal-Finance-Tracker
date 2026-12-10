import axios from "axios";

const TOKEN_KEY = "authToken";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const client = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

client.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

// Unwrap the payload and turn failures into Errors with a human message.
client.interceptors.response.use(
  (res) => res.data,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = error.config?.url?.startsWith("/auth/login") || error.config?.url?.startsWith("/auth/register");
    if (status === 401 && !isAuthCall) onUnauthorized();
    const message = error.response?.data?.message || (error.request ? "Cannot reach the server. Check your connection." : error.message);
    return Promise.reject(Object.assign(new Error(message), { status }));
  }
);

export default client;
