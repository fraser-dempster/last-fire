import { expect, test } from '@playwright/test';
import { answer, start } from './steps';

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

test('the buttons leave room for the title on a small phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  const start = await page.getByRole('button', { name: 'Start' }).boundingBox();
  expect(start!.width).toBeLessThanOrEqual(568 * 0.44);
});

test('opening a keyboard on a tablet does not zoom the scene', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await start(page);
  const canvas = page.locator('.scene > canvas');
  const wide = await canvas.getAttribute('width');
  const tall = await canvas.getAttribute('height');
  await page.setViewportSize({ width: 820, height: 760 });
  await expect(canvas).not.toHaveAttribute('height', tall!);
  await expect(canvas).toHaveAttribute('width', wide!);
});

/** What's left of a small phone, upright and on its side, with its keyboard open. */
const WITH_KEYBOARD = [
  [320, 238],
  [667, 140],
];
/** As long as a prompt can be. */
const PROMPTS = [
  'Name things you might find in the drawer of a kitchen table!',
  'Name electroencephalographs and other machines in hospitals!',
];

for (const [width, height] of WITH_KEYBOARD)
  for (const prompt of PROMPTS)
    test(`the words keep apart at ${width}x${height}: ${prompt}`, async ({ page }) => {
      await page.route('**/api/today', async (route) => {
        const response = await route.fetch();
        await route.fulfill({ json: { ...(await response.json()), prompt } });
      });
      await start(page);
      await page.setViewportSize({ width, height });
      await answer(page, 'chocolate cake');
      const message = page.getByText('isn’t on today’s list.');
      await expect(message).toBeVisible();
      const words = [page.locator('.prompt'), message, page.getByLabel('Your answer')];
      for (const box of words) await expect(box).toBeInViewport({ ratio: 1 });
      const [top, middle, bottom] = await Promise.all(words.map((box) => box.boundingBox()));
      const beside = top!.x + top!.width <= middle!.x;
      expect(beside || top!.y + top!.height <= middle!.y).toBe(true);
      expect(middle!.y + middle!.height).toBeLessThanOrEqual(bottom!.y);
      const cutOff = await page
        .locator('.prompt')
        .evaluate((element) => element.scrollWidth > element.clientWidth);
      expect(cutOff).toBe(false);
    });
