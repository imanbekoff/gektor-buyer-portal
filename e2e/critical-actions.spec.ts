import { test, expect } from '@playwright/test';

test('sticky navigation places the order and item controls below the header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.getByRole('link', { name: 'Заявка' }).click();
  await expect.poll(async () => {
    return page.locator('#main').evaluate(e => e.getBoundingClientRect().top - document.querySelector('.topbar')!.getBoundingClientRect().bottom);
  }).toBeGreaterThanOrEqual(-1);
  await page.getByRole('link', { name: 'Товары' }).click();
  await expect.poll(async () => {
    return page.locator('#items').evaluate(e => e.getBoundingClientRect().top - document.querySelector('.topbar')!.getBoundingClientRect().bottom);
  }).toBeGreaterThanOrEqual(-1);
  await expect(page.locator('#items .table-title')).toBeInViewport();
  await expect(page.locator('#items .table-tools')).toBeInViewport();
  await expect(page.locator('#items thead')).toBeInViewport();
});

test('buyer details open from both entry points, copy, and dismiss correctly', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  for (const open of [() => page.locator('.topnav button').filter({ hasText: 'Реквизиты' }).click(), () => page.locator('.page-heading .button').click()]) {
    await open();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(e => e.getBoundingClientRect().left)).toBeGreaterThan(0);
    await expect(dialog.getByText('ИНН')).toBeVisible();
    await dialog.getByRole('button', { name: 'Копировать реквизиты' }).click();
    await expect(page.getByRole('status')).toContainText('Реквизиты скопированы');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('ИНН');
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  }
});

test('documents and invoice actions open the demo PDF and download it', async ({ page }) => {
  await page.goto('/');
  const pdfResponse = page.waitForResponse(response => response.url().includes('invoice-demo.pdf') && response.status() === 200);
  await page.locator('.topnav button').filter({ hasText: 'Документы' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const frame = dialog.locator('iframe[title="Предпросмотр учебного счёта"]');
  await expect(frame).toBeVisible();
  await expect.poll(() => frame.getAttribute('src')).toContain('invoice-demo.pdf');
  expect((await pdfResponse).headers()['content-type']).toContain('pdf');
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('link', { name: 'Скачать PDF' }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('invoice-demo.pdf');
  await page.locator('.overlay').click({ position: { x: 4, y: 4 } });
  await expect(dialog).toHaveCount(0);
  await page.locator('.fin .iconbtn').click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('each table arrow opens details for its matching order position', async ({ page }) => {
  await page.goto('/');
  for (let index = 1; index <= 10; index++) {
    const row = page.locator(`#position-${index}`);
    await row.locator('.rowbtn').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('h2')).toHaveText((await row.locator('.item-name').innerText()).trim());
    await expect(dialog.locator('dl')).toContainText('Количество');
    await dialog.getByRole('button', { name: 'Закрыть' }).click();
    await expect(dialog).toHaveCount(0);
  }
});

test('all progress indicators reveal filtered-out positions and highlight their rows', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /В подборе 1/ }).click();
  for (let index = 1; index <= 10; index++) {
    await page.locator('.segment-grid .seg').nth(index - 1).click();
    await expect(page.locator('#items .filter.active')).toContainText('Все');
    const row = page.locator(`#position-${index}`);
    await expect(row).toBeVisible();
    await expect(row).toHaveClass(/row-highlight/);
    await expect(row).toBeInViewport();
  }
});

test('all five demo scenarios update the visible business state and themes toggle globally', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('combobox', { name: 'Демонстрационный сценарий' });
  const scenarios = [
    ['Демо: исходная заявка', 'Подбор почти завершён', '9 / 10'],
    ['Демо: заявка получена', 'Заявка получена', '0 / 10'],
    ['Демо: подбор', 'Подбираем товары', '5 / 10'],
    ['Демо: предложение готово', 'Предложение подготовлено частично', '9 / 10'],
    ['Демо: отгрузка', 'Отгружаем подобранные позиции', '9 / 10'],
  ];
  for (const [name, heading, count] of scenarios) {
    await trigger.click();
    await page.getByRole('option', { name }).click();
    await expect(page.locator('.status-card h2')).toHaveText(heading);
    await expect(page.locator('.progress-caption')).toContainText(count);
  }
  await page.getByRole('button', { name: 'Переключить тему' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Переключить тему' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('search and filter retain functional results', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox');
  await search.fill('DEMO-003');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('#position-3')).toBeVisible();
  await search.clear();
  await page.getByRole('button', { name: /Подобраны 9/ }).click();
  await expect(page.locator('tbody tr')).toHaveCount(9);
  await page.getByRole('button', { name: /В подборе 1/ }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('#position-10')).toBeVisible();
});

test('scenario dropdown chevron is centered, themed, and rotates on open and close', async ({ page }) => {
  await page.goto('/');
  const trigger = page.locator('.scenario-trigger');
  const icon = trigger.locator('svg.scenario-chevron');
  await expect(icon).toBeVisible();
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) {
      await page.getByRole('button', { name: /Переключить тему/ }).click();
    }
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    const before = await icon.evaluate(e => getComputedStyle(e).color);
    expect(before).not.toBe('rgba(0, 0, 0, 0)');
    const geometry = await trigger.evaluate(e => {
      const t = e.getBoundingClientRect();
      const i = e.querySelector('svg')!.getBoundingClientRect();
      return Math.abs((i.top + i.height / 2) - (t.top + t.height / 2));
    });
    expect(geometry).toBeLessThanOrEqual(1);
    await trigger.click();
    await expect(trigger).toHaveAttribute('data-state', 'open');
    await expect(page.locator('.select-content')).toBeVisible();
    await expect.poll(() => icon.evaluate(e => getComputedStyle(e).transform)).not.toBe('matrix(1, 0, 0, 1, 0, 0)');
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('data-state', 'closed');
    await expect(page.locator('.select-content')).toHaveCount(0);
  }
});

test('dev server supports real modal actions without browser errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('http://127.0.0.1:5173/');
  await page.locator('#position-1 .rowbtn').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Закрыть' }).click();
  await page.locator('.topnav button').filter({ hasText: 'Реквизиты' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});

