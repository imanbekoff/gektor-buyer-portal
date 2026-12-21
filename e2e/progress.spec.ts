import { expect, test } from '@playwright/test';

test('all ten V3 progress indicators expose status and navigate to their table row', async ({ page }) => {
  await page.goto('/');
  const indicators = page.locator('.segment-grid .seg');
  await expect(indicators).toHaveCount(10);
  for (let index = 0; index < 9; index++) {
    await expect(indicators.nth(index)).toHaveAttribute('aria-label', new RegExp(`Позиция ${index + 1}: подобрана`));
    await expect(indicators.nth(index)).toHaveClass(/matched/);
  }
  await expect(indicators.nth(9)).toHaveAttribute('aria-label', /Позиция 10: ожидает подбора/);
  await expect(indicators.nth(9)).not.toHaveClass(/matched/);
  await indicators.nth(9).focus();
  await page.keyboard.press('Enter');
  const row = page.locator('#position-10');
  await expect(row).toHaveClass(/row-highlight/);
  await expect(row).toBeInViewport();
  const details = row.getByRole('button', { name: /Подробнее:/ });
  await expect(details).toBeVisible();
  await details.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText(/Ожидает подбора/)).toBeVisible();
});

test('reduced motion disables decorative and row transition animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('.segment-grid .seg').nth(9).click();
  const values = await page.evaluate(() => ({
    hero: getComputedStyle(document.querySelector('.status-card')!).animationDuration,
    row: getComputedStyle(document.querySelector('#position-10')!).animationDuration,
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
  }));
  expect(parseFloat(values.hero)).toBeLessThanOrEqual(0.001);
  expect(parseFloat(values.row)).toBeLessThanOrEqual(0.001);
  expect(values.scroll).toBe('auto');
});
