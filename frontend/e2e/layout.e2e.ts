import { expect, test } from '@playwright/test';

const SIZES = [
  [320, 568],
  [393, 659],
  [820, 1180],
  [1280, 800],
];

for (const [width, height] of SIZES)
  test(`the home page fits ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const name of ['Start', 'How to play'])
      await expect(page.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    const scrolls = await page.evaluate(() => {
      const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
      return scrollWidth > clientWidth || scrollHeight > clientHeight;
    });
    expect(scrolls).toBe(false);
  });
