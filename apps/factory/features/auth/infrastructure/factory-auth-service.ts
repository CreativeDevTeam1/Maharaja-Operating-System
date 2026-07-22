import { AuthService, BrowserSessionStorage } from "@maharaja/auth";
import { ApiAuthRepository } from "./api-auth-repository";

const authRepository = new ApiAuthRepository();
const sessionStorage = new BrowserSessionStorage();
if (sessionStorage.read()?.tokens.accessToken.startsWith("mock_")) sessionStorage.clear();

export const factoryAuthService = new AuthService(authRepository, sessionStorage);
