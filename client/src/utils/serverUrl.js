const PROD_BACKEND_URL = "https://prepnexa-ai-p8tx.onrender.com";
const LOCAL_BACKEND_URL = "http://localhost:5000";
const AUTH_TOKEN_KEY = "prepnexa_auth_token";

export function resolveServerUrl() {
  const envUrl = import.meta.env.VITE_SERVER_URL?.trim().replace(/\/+$/, "");
  if (envUrl) {
    return envUrl;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host !== "localhost" && host !== "127.0.0.1") {
      return PROD_BACKEND_URL;
    }
  }
  return LOCAL_BACKEND_URL;
}

export const ServerUrl = resolveServerUrl();

export function getAuthToken() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setAuthToken(token) {
  if (typeof window === "undefined" || !token) return;
  try {
    sessionStorage.setItem(AUTH_TOKEN_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
}
