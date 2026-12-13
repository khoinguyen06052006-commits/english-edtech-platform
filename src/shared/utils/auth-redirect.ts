/**
 * Validates and sanitizes an internal redirect target to protect against Open Redirect attacks.
 * Accepts only relative paths starting with `/` and NOT starting with `//` or `/\`.
 */
export function sanitizeInternalRedirectPath(
  rawPath: string | null | undefined,
  fallback = '/'
): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/')) return fallback;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback;
  // Disallow control characters or protocol injection tricks
  if (/[\x00-\x1f]/.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Builds `/login` or `/register` URL preserving a validated `redirectTo` query param.
 */
export function buildAuthHref(
  authRoute: '/login' | '/register',
  redirectTo?: string | null
): string {
  const safe = sanitizeInternalRedirectPath(redirectTo, '');
  if (!safe || safe === '/' || safe === '/login' || safe === '/register') {
    return authRoute;
  }
  return `${authRoute}?redirectTo=${encodeURIComponent(safe)}`;
}
