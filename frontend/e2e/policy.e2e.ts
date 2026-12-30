import { expect, test } from '@playwright/test';

for (const path of ['/', '/privacy.html', '/art.html'])
  test(`${path} only runs our own code`, async ({ page }) => {
    const blocked: string[] = [];
    await page.exposeFunction('noteBlocked', (what: string) => blocked.push(what));
    await page.addInitScript(() =>
      document.addEventListener('securitypolicyviolation', (event) =>
        (window as unknown as { noteBlocked(what: string): void }).noteBlocked(
          event.effectiveDirective,
        ),
      ),
    );
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(blocked).toEqual([]);

    // What an attack would try: turning text into code, and sending what it finds elsewhere.
    const inject = page.evaluate(() => {
      document.body.innerHTML = '<img src="x" onerror="document.title = 1">';
    });
    await expect(inject).rejects.toThrow(/Trusted/);
    await page.evaluate(() => fetch('https://example.com').catch(() => {}));
    await expect.poll(() => blocked).toContain('connect-src');
  });
