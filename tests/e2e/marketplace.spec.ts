import { expect, test } from '@playwright/test';

test('marketplace lists at least one active product', async ({ page }) => {
  await page.goto('/market');
  await expect(page.getByRole('heading', { name: /Sàn dược liệu/i })).toBeVisible();
  await expect(page.locator('article').first()).toBeVisible();
});
