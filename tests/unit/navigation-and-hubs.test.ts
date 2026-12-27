import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  HUB_CATALOG,
  normalizeVietnameseSearch,
} from '@/shared/constants/hub-catalog';
import {
  NAV_ROUTE_MAP,
  resolveActiveNavId,
} from '@/shared/constants/navigation-map';

const APP_DIR = path.resolve(__dirname, '../../src/app');

/**
 * Collects every real Next.js App Router route pathname backed by a `page.tsx` file,
 * stripping route groups like `(dashboard)` and `(auth)`.
 */
function collectRealAppRoutes(dir: string, segments: string[] = []): Set<string> {
  const routes = new Set<string>();
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name === 'page.tsx') {
      const publicSegments = segments.filter(
        (seg) => !(seg.startsWith('(') && seg.endsWith(')'))
      );
      const routePath =
        publicSegments.length === 0 ? '/' : `/${publicSegments.join('/')}`;
      routes.add(routePath);
    } else if (entry.isDirectory()) {
      const childRoutes = collectRealAppRoutes(
        path.join(dir, entry.name),
        [...segments, entry.name]
      );
      childRoutes.forEach((r) => routes.add(r));
    }
  }

  return routes;
}

describe('Navigation Map & Hub Catalog Zero-404 Integrity', () => {
  const realAppRoutes = collectRealAppRoutes(APP_DIR);

  it('verifies EVERY href in HUB_CATALOG points to a real page.tsx in src/app/ (Zero 404)', () => {
    expect(HUB_CATALOG.length).toBeGreaterThanOrEqual(30);

    const missingRoutes: string[] = [];
    for (const item of HUB_CATALOG) {
      const cleanPath = item.href.split('?')[0]!.replace(/\/+$/, '') || '/';
      if (!realAppRoutes.has(cleanPath)) {
        missingRoutes.push(`${item.id} -> ${item.href}`);
      }
    }

    expect(missingRoutes).toEqual([]);
  });

  it('has unique IDs across HUB_CATALOG and maps every Hub tool to its matching primary nav tab', () => {
    const seenIds = new Set<string>();

    for (const item of HUB_CATALOG) {
      expect(seenIds.has(item.id)).toBe(false);
      seenIds.add(item.id);

      const cleanPath = item.href.split('?')[0]!;
      const resolvedNav = resolveActiveNavId(cleanPath);
      if (cleanPath === '/profile') {
        // /profile has its own dedicated Profile nav button in AppShell rather than a Hub tab
        expect(resolvedNav).toBeNull();
      } else {
        expect(resolvedNav).toBe(item.hub);
      }
    }
  });

  it('defines all 5 primary navigation groups and resolves every route prefix accurately', () => {
    expect(NAV_ROUTE_MAP.map((item) => item.id)).toEqual([
      'today',
      'learn',
      'practice',
      'games',
      'explore',
    ]);

    for (const group of NAV_ROUTE_MAP) {
      for (const route of group.routes) {
        expect(resolveActiveNavId(route)).toBe(group.id);
        if (route !== '/') {
          expect(resolveActiveNavId(`${route}/nested-child`)).toBe(group.id);
        }
      }
    }

    expect(resolveActiveNavId('/profile')).toBeNull();
    expect(resolveActiveNavId(null)).toBeNull();
  });

  it('normalizes Vietnamese diacritics and đ cleanly for hub search', () => {
    expect(normalizeVietnameseSearch('Đọc Hiểu & Nối Âm Tiếng Anh')).toBe(
      'doc hieu & noi am tieng anh'
    );
  });
});
