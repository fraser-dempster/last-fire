import { expect, test } from '@playwright/test';
import { answer, start } from './steps';

test('losing the reply to Start does not lose the night', async ({ page }) => {
  let lost = 0;
  await page.route('**/start', async (route) => {
    if (lost++) return route.continue();
    await route.fetch(); // It reaches the backend, and only the reply is lost.
    await route.abort();
  });
  await start(page);
  await answer(page, 'cactus');
  await expect(page.getByText('cactus +30')).toBeAttached();
  expect(lost).toBe(2);
});

test('an answer still lands when its reply is lost, and so do the ones behind it', async ({
  page,
}) => {
  let lost = false;
  await start(page);
  await page.route('**/answers', async (route) => {
    if (lost) return route.continue();
    lost = true;
    await route.fetch();
    await route.abort();
  });
  await answer(page, 'cactus');
  await answer(page, 'hedgehog');
  await expect(page.getByText('hedgehog +30')).toBeAttached();
  // Both were taken, each of them once.
  const result = page.waitForResponse('**/finish', { timeout: 40_000 });
  expect((await (await result).json()).rarities).toEqual(['common', 'common']);
  await expect(page.getByText('x2')).toBeVisible();
});

test('reloading goes back to the same fire', async ({ page }) => {
  await start(page);
  await answer(page, 'cactus');
  await expect(page.getByText('cactus +30')).toBeAttached();
  await page.reload();
  await answer(page, 'cactus');
  await expect(page.getByText('“cactus” is already on the fire.')).toBeVisible();
});

test('the backend being down gets plain words and a way back', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toHaveText(/can’t be reached/, { timeout: 10_000 });
  await page.unroute('**/api/**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
});
