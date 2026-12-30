import { expect, test, type Page } from '@playwright/test';

/** From the home page to the text box, with the clock running. */
async function start(page: Page) {
  await page.goto('/');
  const started = page.waitForResponse('**/start');
  await page.getByRole('button', { name: 'Start' }).click();
  await started;
}

async function answer(page: Page, text: string) {
  const box = page.getByLabel('Your answer');
  await box.fill(text);
  await box.press('Enter');
}

test('a whole night, until the fire goes out', async ({ page, context, isMobile }) => {
  if (!isMobile) await context.grantPermissions(['clipboard-write']);
  // There's no real share sheet here, so keep what the game would have handed to it.
  await page.addInitScript(() => {
    navigator.share = async ({ text } = {}) => void (document.body.dataset.shared = text);
  });
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (line) => {
    // Safari doesn't know this setting, and says so on Linux. It's there for Chrome.
    if (line.type() === 'error' && !line.text().includes('interactive-widget'))
      problems.push(line.text());
  });

  await start(page);
  await expect(page.getByRole('heading', { name: 'Name things with spikes' })).toBeVisible();
  await answer(page, 'cactus');
  await expect(page.getByText('cactus +30')).toBeAttached();
  await answer(page, 'cactus');
  await expect(page.getByText('“cactus” is already on the fire.')).toBeVisible();
  await answer(page, 'banana');
  await expect(page.getByText('“banana” isn’t on today’s list.')).toBeVisible();

  const over = page.getByRole('heading', { name: 'The fire went out' });
  await expect(over).toBeAttached({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Share my fire' }).click();
  if (isMobile) await expect(page.locator('body')).toHaveAttribute('data-shared', /http/);
  else await expect(page.getByRole('status').getByText('Copied, with a link.')).toBeAttached();

  // One try a night: coming back shows the result, not the home page.
  await page.reload();
  await expect(over).toBeAttached();
  await expect(page.getByRole('button', { name: 'Start' })).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('How to play opens and closes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { name: 'How to play' })).toHaveCount(0);
});

test('it can be played with the keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones have no Tab key.');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Start' });
  await expect(button).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(button).toBeFocused();
  const started = page.waitForResponse('**/start');
  await page.keyboard.press('Enter');
  await started;
  await expect(page.getByLabel('Your answer')).toBeFocused();
  await page.keyboard.type('cactus');
  await page.keyboard.press('Enter');
  await expect(page.getByText('cactus +30')).toBeAttached();
});

test('it can be played with storage blocked', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError');
      },
    }),
  );
  await start(page);
  await answer(page, 'cactus');
  await expect(page.getByText('cactus +30')).toBeAttached();
});
