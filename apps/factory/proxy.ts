import { NextResponse, type NextRequest } from "next/server";
import { AUTH_SESSION_COOKIE, isAuthPath, isProtectedFactoryPath } from "@maharaja/auth/server";

/**
 * Routes that were retired in favour of a dialog on an existing screen.
 *
 * The page is gone for good — creation lives in a shared dialog now — but old
 * bookmarks and links in printed docs still point here, and a 404 is a dead end
 * rather than an answer. Sending them to the host screen with the dialog open
 * lands the visitor exactly where the old page would have.
 */
const RETIRED_ROUTES: Record<string, { pathname: string; search: [string, string] }> = {
  "/dashboard/kitchen/new-request": {
    pathname: "/dashboard/kitchen/requests",
    search: ["new", "1"],
  },
};

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(AUTH_SESSION_COOKIE)?.value);

  const retired = RETIRED_ROUTES[pathname];
  if (retired) {
    const url = request.nextUrl.clone();
    url.pathname = retired.pathname;
    url.searchParams.set(...retired.search);
    return NextResponse.redirect(url);
  }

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
