import { NextResponse, type NextRequest } from "next/server";
import { AUTH_SESSION_COOKIE, isAuthPath, isProtectedFactoryPath } from "@maharaja/auth/server";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(AUTH_SESSION_COOKIE)?.value);

  if (isProtectedFactoryPath(pathname) && !hasSession) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPath(pathname)) {
    const response = NextResponse.next();
    response.cookies.delete(AUTH_SESSION_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
