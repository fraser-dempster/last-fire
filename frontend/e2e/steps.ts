import type { Page } from '@playwright/test';

/** From the home page to the text box, with the clock running. */
export async function start(page: Page) {
  await page.goto('/');
  const started = page.waitForResponse('**/start');
  await page.getByRole('button', { name: 'Start' }).click();
  await started;
}

export async function answer(page: Page, text: string) {
  const box = page.getByLabel('Your answer');
  await box.fill(text);
  await box.press('Enter');
}
