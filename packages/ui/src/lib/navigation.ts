export type NavigationItem = Readonly<{
  href: string;
  exact?: boolean;
}>;

/**
 * Normalizes an application pathname for route comparisons.
 *
 * Query strings and hashes are ignored because they represent state within a
 * page, while trailing slashes are treated as equivalent to the canonical
 * route.
 */
export function normalizeNavigationPath(path: string): string {
  const [pathWithoutQueryOrHash = ""] = path.trim().split(/[?#]/, 1);
  const withLeadingSlash = pathWithoutQueryOrHash.startsWith("/")
    ? pathWithoutQueryOrHash
    : `/${pathWithoutQueryOrHash}`;
  const withoutDuplicateSlashes = withLeadingSlash.replace(/\/{2,}/g, "/");

  if (withoutDuplicateSlashes.length <= 1) {
    return "/";
  }

  return withoutDuplicateSlashes.replace(/\/+$/, "");
}

/**
 * Matches a route on a complete path-segment boundary.
 *
 * A navigation destination remains the context for deeper detail routes, but
 * `/inventory` never matches an unrelated route such as `/inventory-audit`.
 */
export function isNavigationPathMatch(
  pathname: string,
  href: string,
  exact = false,
): boolean {
  const currentPath = normalizeNavigationPath(pathname);
  const destinationPath = normalizeNavigationPath(href);

  return (
    currentPath === destinationPath ||
    (!exact &&
      destinationPath !== "/" &&
      currentPath.startsWith(`${destinationPath}/`))
  );
}

/**
 * Resolves one canonical active item from a navigation collection.
 *
 * Several destinations can be prefix matches for a nested route. Choosing the
 * most specific match prevents both a section landing page and its child page
 * from being presented as current at the same time.
 */
export function findActiveNavigationItem<T extends NavigationItem>(
  pathname: string,
  items: readonly T[],
): T | undefined {
  let activeItem: T | undefined;
  let activePathLength = -1;

  for (const item of items) {
    if (!isNavigationPathMatch(pathname, item.href, item.exact)) {
      continue;
    }

    const pathLength = normalizeNavigationPath(item.href).length;
    if (pathLength > activePathLength) {
      activeItem = item;
      activePathLength = pathLength;
    }
  }

  return activeItem;
}
