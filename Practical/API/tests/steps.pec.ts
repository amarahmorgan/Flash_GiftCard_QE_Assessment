import { test, expect } from '@playwright/test';

test('User cannot purchase gift card with insufficient balance', async ({ page }) => {

  // 1. Navigate to payment page
  await page.goto('https://quality-engineering-labs.vercel.app/payment.html');

  // 2. Fill Customer ID
  await page.getByTestId('input-phone').fill('CUST987654');

  // 3. Select Amazon vendor
  await page.getByTestId('select-provider').selectOption('Amazon');

  // 4. Click Process Sale button (Role-based locator)
  await page.getByRole('button', { name: 'Process Sale' }).click();

  // 5. Assert insufficient balance message
  await expect(page.getByText('Insufficient balance')).toBeVisible();
});