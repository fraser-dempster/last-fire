import { expect, test, type Page } from '@playwright/test';
import { comeBackTo, start, WON } from './steps';

/** The scene can still shift a little while the font loads, in milliseconds. */
const SETTLE = 500;
const picture = (page: Page) =>
  page.locator('.scene > canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

test('with reduced motion, only the fire you play with moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.waitForTimeout(SETTLE);
  const home = await picture(page);
  await page.waitForTimeout(1000);
  expect((await picture(page)) === home).toBe(true);

  await start(page);
  const playing = await picture(page);
  await page.waitForTimeout(500);
  expect((await picture(page)) === playing).toBe(false);
});

test('with reduced motion, the last page is still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await comeBackTo(page, WON);
  await page.waitForTimeout(SETTLE);
  const over = await picture(page);
  await page.waitForTimeout(1000);
  expect((await picture(page)) === over).toBe(true);
});

test('zoomed in to 400%, everything can be scrolled to', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto('/');
  await page.getByRole('button', { name: 'How to play' }).click();
  for (const text of ['Name things', 'until sunrise']) {
    const rule = page.getByRole('listitem').getByText(text);
    await rule.scrollIntoViewIfNeeded();
    await expect(rule).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByLabel('Your answer')).toBeInViewport({ ratio: 1 });

  await comeBackTo(page, WON);
  const share = page.getByRole('button', { name: 'Share my fire' });
  await share.scrollIntoViewIfNeeded();
  await expect(share).toBeInViewport({ ratio: 1 });
});

test('high contrast mode keeps the night and the text box in sight', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Safari has no such mode.');
  await page.emulateMedia({ forcedColors: 'active' });
  await start(page);
  const style = (selector: string, name: string) =>
    page.locator(selector).evaluate((e, n) => getComputedStyle(e).getPropertyValue(n), name);
  expect(await style('.line i', 'background-color')).not.toBe(
    await style('.line', 'background-color'),
  );
  expect(await style('.panel.playing input', 'border-top-style')).toBe('solid');
});
