import { expect, test, type Page } from '@playwright/test';
import { answer } from './steps';

/** Notes everything a screen reader would be told: any new words in a live region. */
const listen = (page: Page) =>
  page.addInitScript(() => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    const before = new Map<Element, string>();
    new MutationObserver(() => {
      for (const region of document.querySelectorAll('[role=status]')) {
        const text = region.textContent!.trim();
        if (text && text !== before.get(region)) heard.push(text);
        before.set(region, text);
      }
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

test('a night can be followed without seeing it', async ({ page }) => {
  await listen(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  await answer(page, 'cactus');
  await expect(page.getByRole('heading', { name: 'The fire went out' })).toBeAttached({
    timeout: 40_000,
  });
  const all = await heard(page);
  expect(all[0]).toContain('Rarer answers burn longer.');
  expect(all.slice(1, 5)).toEqual([
    'Name things with spikes',
    'cactus +30',
    'The fire is low.',
    'The fire is out',
  ]);
  expect(all[5]).toContain('30 points');
  expect(all).toHaveLength(6);
});

test.describe('on a laptop with a touch screen', () => {
  test.use({ hasTouch: true });
  test('starting with the keyboard lands in the text box', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Phones have no keyboard to start with.');
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('Your answer')).toBeFocused();
  });
  test('starting with a finger leaves the keyboard closed', async ({ page, isMobile }) => {
    test.skip(isMobile, 'One device is enough.');
    await page.goto('/');
    const started = page.waitForResponse('**/start');
    await page.getByRole('button', { name: 'Start' }).tap();
    await started;
    await expect(page.getByRole('heading', { name: 'Name things' })).toBeVisible();
    await expect(page.getByLabel('Your answer')).not.toBeFocused();
  });
});
