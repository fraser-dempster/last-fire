import { expect, test, type Page } from '@playwright/test';

const blockDrawing = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });

test('a crash shows a way back instead of an empty page', async ({ page }) => {
  // Not what the game expects at all.
  await page.route('**/api/today', (route) => route.fulfill({ json: { date: 5 } }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Something went wrong');
  await page.unroute('**/api/today');
  await page.getByRole('button', { name: 'Reload' }).click();
  await expect(page.getByText('Something went wrong')).toHaveCount(0);
});

test('a browser that cannot draw says so', async ({ page }) => {
  await blockDrawing(page);
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Something went wrong');
});

test('the privacy page shows the ID even when it cannot draw', async ({ page }) => {
  await blockDrawing(page);
  await page.addInitScript(() => localStorage.setItem('device', 'my-id'));
  await page.goto('/privacy.html');
  await expect(page.locator('#device')).toHaveText('my-id');
});

test('without JavaScript, the page says it needs it', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto('/');
  await expect(page.locator('noscript')).toBeVisible();
});
