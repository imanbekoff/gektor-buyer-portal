import { expect, test } from '@playwright/test';

test('dev and production preview render cleanly on desktop and mobile in both themes', async ({ page, request }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });

  for (const origin of ['http://127.0.0.1:5173', 'http://127.0.0.1:4173']) {
    errors.length = 0;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin);
    await expect(page.getByRole('heading', { name: /Заявка №853933/ })).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Демонстрационный сценарий' })).toBeVisible();
    expect(await page.locator('#root').evaluate(element => element.childElementCount)).toBeGreaterThan(0);

    const icon = await request.get(`${origin}/favicon.svg`);
    expect(icon.status()).toBe(200);
    expect(icon.headers()['content-type']).toContain('image/svg+xml');

    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      expect(await page.locator('body').evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(width);
      for (const theme of ['light', 'dark'] as const) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) {
          await page.getByRole('button', { name: 'Переключить тему' }).click();
        }
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      }
    }
    expect(errors).toEqual([]);
  }
});
