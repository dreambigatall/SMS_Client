/** Match static or dynamic route patterns against the current pathname. */
export function isRouteMatch(routePattern: string, pathname: string): boolean {
  if (routePattern === pathname) return true;

  if (routePattern.includes("[id]")) {
    const regexPattern = routePattern.replace("[id]", "[0-9a-fA-F-]{36}");
    const regex = new RegExp(`^${regexPattern}(/.*)?$`);
    return regex.test(pathname);
  }

  if (routePattern.match(/\[.*?\]/g)) {
    const regexPattern = routePattern.replace(/\[.*?\]/g, "[^/]+");
    const regex = new RegExp(`^${regexPattern}(/.*)?$`);
    return regex.test(pathname);
  }

  return pathname === routePattern || pathname.startsWith(`${routePattern}/`);
}
