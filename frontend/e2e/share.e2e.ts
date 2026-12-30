import { expect, test } from '@playwright/test';
import { comeBackTo, WON } from './steps';

// Only phones have the menu.
test.skip(({ isMobile }) => !isMobile);

for (const [name, says] of [
  ['NotAllowedError', 'Copied, with a link. Paste it to a friend.'],
  ['AbortError', ''],
])
  test(`when the share menu gives ${name}, it says "${says}"`, async ({ page }) => {
    await page.addInitScript((name) => {
      navigator.share = async () => {
        document.body.dataset.asked = 'yes';
        throw new DOMException('', name);
      };
      // Safari's engine only lets a real tap copy.
      navigator.clipboard.writeText = async () => {};
    }, name);
    await comeBackTo(page, WON);
    await page.getByRole('button', { name: 'Share my fire' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-asked', 'yes');
    await expect(page.locator('.result [role=status]')).toHaveText(says);
  });
