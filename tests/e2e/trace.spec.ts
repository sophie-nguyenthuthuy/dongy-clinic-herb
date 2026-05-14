import { expect, test } from '@playwright/test';

test.describe('public trace page', () => {
  test('shows the seeded batch with species and supplier', async ({ page }) => {
    await page.goto('/trace/qr_vn_hg_25_0001');
    await expect(page.getByRole('heading', { name: /Cam thảo/i })).toBeVisible();
    await expect(page.getByText(/HTX Dược Liệu Hà Giang/i)).toBeVisible();
    await expect(page.getByText(/Mã lô/)).toBeVisible();
  });

  test('warns when no signature is supplied', async ({ page }) => {
    await page.goto('/trace/qr_vn_hg_25_0001');
    await expect(page.getByText(/Không xác minh được chữ ký/i)).toBeVisible();
  });

  test('returns 404 for an unknown qrId', async ({ page }) => {
    const res = await page.goto('/trace/qr_does_not_exist');
    expect(res?.status()).toBe(404);
  });
});
