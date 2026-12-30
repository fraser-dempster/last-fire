import { expect, type Page } from '@playwright/test';
import type { FinishResponse } from '../../shared/api';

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

export const WON: FinishResponse = {
  seconds: 90,
  outlasted: 42,
  basis: 'today',
  rarities: ['common', 'uncommon', 'rare', 'legendary'],
  score: { total: 850, survived: 300, early: 150 },
};

/** Opens the last page of a night that was played earlier today. */
export async function comeBackTo(page: Page, result: FinishResponse) {
  await page.route('**/api/runs', (route) => route.fulfill({ json: { runId: 'a', played: true } }));
  await page.route('**/finish', (route) => route.fulfill({ json: result }));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Share my fire' })).toBeVisible();
}
