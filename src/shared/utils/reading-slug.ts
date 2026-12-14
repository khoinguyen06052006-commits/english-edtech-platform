/**
 * Creates a URL-safe reading passage slug without external dependencies.
 */
export function slugifyReadingTitle(text: string, suffix?: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (!suffix) return base || `reading-${Date.now()}`;
  return `${base || 'reading'}-${suffix}`.slice(0, 80);
}
