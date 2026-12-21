import { expect, test } from '@playwright/test';

test('responsive portal geometry and sticky header across required widths', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

  for (const width of [360, 390, 768, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Заявка №853933/ })).toBeVisible();
    expect(await page.locator('body').evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await page.locator('.topbar').evaluate(element => getComputedStyle(element).position)).toBe('sticky');

    if (width === 390 || width === 1440) {
      const suffix = width === 390 ? 'mobile' : 'desktop';
      await page.screenshot({ path: testInfo.outputPath(`${suffix}-light.png`), fullPage: true });
      await page.getByRole('button', { name: 'Переключить тему' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      await page.screenshot({ path: testInfo.outputPath(`${suffix}-dark.png`), fullPage: true });
    }
  }
  expect(errors).toEqual([]);
});
