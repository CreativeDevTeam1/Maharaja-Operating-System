import type { AuthRepository, SessionStoragePort } from "../domain/contracts";
import type { AuthSession, LoginCredentials } from "../domain/types";

export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly sessionStorage: SessionStoragePort,
  ) {}

  getSession(): AuthSession | null {
    return this.sessionStorage.read();
  }

  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const result = await this.repository.login(credentials);
    this.sessionStorage.write(result.session);
    return result.session;
  }

  async refresh(): Promise<AuthSession | null> {
    const current = this.sessionStorage.read();
    if (!current) return null;

    const result = await this.repository.refresh(current);
    this.sessionStorage.write(result.session);
    return result.session;
  }

  async logout(): Promise<void> {
    const current = this.sessionStorage.read();
    if (current) {
      await this.repository.revoke(current);
    }
    this.sessionStorage.clear();
  }
}
