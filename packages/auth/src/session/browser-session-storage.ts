import type { SessionStoragePort } from "../domain/contracts";
import type { AuthSession } from "../domain/types";
import {
  AUTH_ACCESS_TOKEN_STORAGE_KEY,
  AUTH_REFRESH_TOKEN_STORAGE_KEY,
  clearSessionCookie,
  writeSessionCookie,
} from "./cookies";

const SESSION_STORAGE_KEY = "maharaja_auth_session_payload";

function isBrowser() {
  return typeof window !== "undefined";
}

function isExpired(session: AuthSession) {
  return new Date(session.expiresAt).getTime() <= Date.now();
}

export class BrowserSessionStorage implements SessionStoragePort {
  read(): AuthSession | null {
    if (!isBrowser()) return null;

    try {
      const raw =
        window.sessionStorage.getItem(SESSION_STORAGE_KEY) ??
        window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.localStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
        window.localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
        return null;
      }

      const session = JSON.parse(raw) as AuthSession;
      if (isExpired(session)) {
        this.clear();
        return null;
      }

      window.sessionStorage.setItem(SESSION_STORAGE_KEY, raw);
      window.sessionStorage.setItem(AUTH_ACCESS_TOKEN_STORAGE_KEY, session.tokens.accessToken);

      if (session.tokens.refreshToken) {
        window.sessionStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, session.tokens.refreshToken);
      }

      return session;
    } catch {
      this.clear();
      return null;
    }
  }

  write(session: AuthSession) {
    if (!isBrowser()) return;

    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    window.sessionStorage.setItem(AUTH_ACCESS_TOKEN_STORAGE_KEY, session.tokens.accessToken);
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    window.localStorage.setItem(AUTH_ACCESS_TOKEN_STORAGE_KEY, session.tokens.accessToken);

    if (session.tokens.refreshToken) {
      window.sessionStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, session.tokens.refreshToken);
      window.localStorage.setItem(AUTH_REFRESH_TOKEN_STORAGE_KEY, session.tokens.refreshToken);
    }

    writeSessionCookie(session.tokens.accessToken);
  }

  clear() {
    if (!isBrowser()) return;

    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
    window.sessionStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_ACCESS_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(AUTH_REFRESH_TOKEN_STORAGE_KEY);
    clearSessionCookie();
  }
}
