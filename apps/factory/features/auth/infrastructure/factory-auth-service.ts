import { AuthService, BrowserSessionStorage, MockAuthRepository } from "@maharaja/auth";

const authRepository = new MockAuthRepository();
const sessionStorage = new BrowserSessionStorage();

export const factoryAuthService = new AuthService(authRepository, sessionStorage);
