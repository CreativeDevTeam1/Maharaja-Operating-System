export class AuthError extends Error {
  readonly code: string;

  constructor(message: string, code = "AUTH_ERROR") {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

export class InvalidCredentialsError extends AuthError {
  constructor(message = "Invalid email or password.") {
    super(message, "INVALID_CREDENTIALS");
    this.name = "InvalidCredentialsError";
  }
}

export class SessionExpiredError extends AuthError {
  constructor(message = "Session expired.") {
    super(message, "SESSION_EXPIRED");
    this.name = "SessionExpiredError";
  }
}

export function isAuthError(value: unknown): value is AuthError {
  return value instanceof AuthError;
}
