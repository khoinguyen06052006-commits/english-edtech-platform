import { expect, Page, test } from '@playwright/test';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/learn',
  '/practice',
  '/games',
  '/explore',
  '/flashcards',
  '/reading',
  '/grammar',
  '/profile',
] as const;

const AUTHENTICATED_SWEEP_ROUTES = [
  '/dashboard',
  '/learn',
  '/practice',
  '/games',
  '/explore',
  '/flashcards',
  '/reading',
  '/grammar',
  '/study-room',
  '/profile',
] as const;

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`
  ).toBeLessThanOrEqual(metrics.innerWidth + 2);
}

test.describe('1. Guest Security & Public Routes', () => {
  test('renders GuestLanding on / with 30s interactive preview, zero console errors, and hidden member shell', async ({
    page,
  }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    const response = await page.goto('/', { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(200);

    // GuestLanding hero + 30-second interactive preview should be visible
    await expect(
      page.getByRole('heading', { name: /LinguaCore/i }).first()
    ).toBeVisible();
    await expect(
      page.getByRole('tab', { name: /Lật 5 Flashcard/i })
    ).toBeVisible();
    await expect(
      page.getByRole('tab', { name: /3 câu Bẫy thực tế/i })
    ).toBeVisible();

    // Member Sidebar & Mobile Bottom Tab bar MUST be hidden for guests
    await expect(page.locator('aside')).toHaveCount(0);
    await expect(
      page.locator('nav[aria-label="Điều hướng di động"]')
    ).toHaveCount(0);

    // Verify no hydration errors or runtime console errors
    const hydrationErrors = consoleErrors.filter((e) =>
      /hydrat|did not match/i.test(e)
    );
    expect(hydrationErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  for (const authRoute of ['/login', '/register', '/forgot-password']) {
    test(`renders public auth route ${authRoute} cleanly (HTTP 200, 0 console errors)`, async ({
      page,
    }) => {
      const { consoleErrors, pageErrors } = attachErrorCollectors(page);
      const response = await page.goto(authRoute, { waitUntil: 'networkidle' });
      expect(response?.status()).toBe(200);
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
    });
  }

  for (const protectedRoute of PROTECTED_ROUTES) {
    test(`redirects unauthenticated visitor on ${protectedRoute} to /login?redirectTo=...`, async ({
      page,
    }) => {
      await page.goto(protectedRoute, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(/\/login\?redirectTo=/);
      const currentUrl = new URL(page.url());
      expect(currentUrl.pathname).toBe('/login');
      expect(currentUrl.searchParams.get('redirectTo')).toBe(protectedRoute);
    });
  }
});

test.describe('2. Branded 404 Page & SEO Assets', () => {
  test('renders custom not-found.tsx page with Home button on unknown path', async ({
    page,
  }) => {
    const response = await page.goto('/duong-dan-khong-ton-tai-xyz', {
      waitUntil: 'domcontentloaded',
    });
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/Lỗi 404/i)).toBeVisible();
    await expect(
      page.getByRole('link', { name: /Về trang chủ/i })
    ).toBeVisible();
  });

  test('serves /robots.txt and /sitemap.xml with HTTP 200', async ({
    request,
  }) => {
    const robotsRes = await request.get('/robots.txt');
    expect(robotsRes.status()).toBe(200);
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain('Sitemap:');
    expect(robotsText).toContain('Disallow: /dashboard');

    const sitemapRes = await request.get('/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('<urlset');
  });
});

test.describe('3. Responsive Overflow Guard (Mobile 360x800 & Desktop 1280x720)', () => {
  const publicPages = ['/', '/login', '/register'] as const;

  for (const viewport of [
    { name: 'Mobile 360x800', width: 360, height: 800 },
    { name: 'Desktop 1280x720', width: 1280, height: 720 },
  ]) {
    for (const route of publicPages) {
      test(`no horizontal overflow on ${route} at ${viewport.name}`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: viewport.width,
          height: viewport.height,
        });
        await page.goto(route, { waitUntil: 'networkidle' });
        await assertNoHorizontalOverflow(page);
      });
    }
  }
});

test.describe('4. Authenticated Full-App Smoke Sweep (Optional Env)', () => {
  const testEmail = process.env.TEST_USER_EMAIL;
  const testPassword = process.env.TEST_USER_PASSWORD;

  test('signs in and sweeps core member hubs & pages at Mobile 360px with zero errors', async ({
    page,
  }) => {
    test.skip(
      !testEmail || !testPassword,
      'Set TEST_USER_EMAIL and TEST_USER_PASSWORD to run authenticated smoke sweep.'
    );

    const { consoleErrors, pageErrors } = attachErrorCollectors(page);
    await page.setViewportSize({ width: 360, height: 800 });

    await page.goto('/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', testEmail!);
    await page.fill('input[type="password"]', testPassword!);
    await page.getByRole('button', { name: /Đăng nhập/i }).click();

    await page.waitForURL((url) => url.pathname !== '/login', {
      timeout: 20_000,
    });

    for (const route of AUTHENTICATED_SWEEP_ROUTES) {
      const res = await page.goto(route, { waitUntil: 'networkidle' });
      expect(
        res?.status() ?? 500,
        `Unexpected HTTP status on ${route}`
      ).toBeLessThan(400);

      // Dismiss Onboarding Wizard if it appears for a fresh test account
      const skipOnboardingBtn = page.getByRole('button', { name: /Bỏ qua/i });
      if (await skipOnboardingBtn.isVisible().catch(() => false)) {
        await skipOnboardingBtn.click();
      }

      await assertNoHorizontalOverflow(page);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
