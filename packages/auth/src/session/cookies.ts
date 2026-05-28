export const AUTH_SESSION_COOKIE = "maharaja_auth_session";
export const AUTH_ACCESS_TOKEN_STORAGE_KEY = "maharaja_access_token";
export const AUTH_REFRESH_TOKEN_STORAGE_KEY = "maharaja_refresh_token";

export function writeSessionCookie(value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_SESSION_COOKIE}=${encodeURIComponent(value)}; path=/; samesite=lax`;
}

export function clearSessionCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${AUTH_SESSION_COOKIE}=; path=/; max-age=0; samesite=lax`;
}
