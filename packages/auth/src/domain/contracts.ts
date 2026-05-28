import type { AuthSession, LoginCredentials } from "./types";

export type LoginResult = {
  session: AuthSession;
};

export interface AuthRepository {
  login(credentials: LoginCredentials): Promise<LoginResult>;
  refresh(session: AuthSession): Promise<LoginResult>;
  revoke(session: AuthSession): Promise<void>;
}

export interface SessionStoragePort {
  read(): AuthSession | null;
  write(session: AuthSession): void;
  clear(): void;
}
