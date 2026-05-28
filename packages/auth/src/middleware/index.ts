export function isProtectedFactoryPath(pathname: string) {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

export function isAuthPath(pathname: string) {
  return pathname === "/login";
}
