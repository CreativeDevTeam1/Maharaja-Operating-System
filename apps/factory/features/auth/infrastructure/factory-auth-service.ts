import { AuthService, BrowserSessionStorage } from "@maharaja/auth";
import { ApiAuthRepository } from "./api-auth-repository";

const authRepository = new ApiAuthRepository();
const sessionStorage = new BrowserSessionStorage();

export const factoryAuthService = new AuthService(authRepository, sessionStorage);
