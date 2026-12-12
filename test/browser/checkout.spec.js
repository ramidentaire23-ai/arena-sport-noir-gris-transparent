const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__events = [];
    window.fbq = (...args) => window.__events.push(args);
  });
  await page.route('https://connect.facebook.net/**', route => route.abort());
});

async function fillDeskOrder(page, name = 'Test Arena') {
  await page.locator('#clientNameInput').fill(name);
  await page.locator('#clientPhoneInput').fill('+213 660 000 001');
  await page.locator('#wilayaSelect').selectOption('16');
  await page.locator('#deliveryDeskCard').click();
  await page.locator('#stationSelect').selectOption('16A');
}

test('root landing page displays the 3 new models (Noir, Gris, Transparent) and creates a verified deduplicated Purchase', async ({ page }) => {
  await page.goto('/?fbclid=REAL_CLICK&ad_id=123456789&variant=transparent');
  await expect(page.locator('#orderSubmitBtn')).toBeEnabled();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await expect(page.getByRole('radio', { name: 'شفاف' })).toBeChecked();
  await expect(page.locator('#wilayaSelect')).toHaveValue('');
  await expect(page.locator('#gallerySlideImg')).toHaveAttribute('src', '/assets/images/coloris/transparent-branches.png');

  await fillDeskOrder(page);
  let api;
  await page.route('**/api/orders', async route => {
    const response = await route.fetch();
    api = await response.json();
    await route.fulfill({ response });
  });

  await page.locator('#orderSubmitBtn').click();
  await expect(page).toHaveURL(/\/merci\?order_id=/);
  await expect(page.locator('.thankyou-title')).toHaveText('تم تسجيل طلبك بنجاح');
  await expect(page.locator('#summaryVariant')).toHaveText('شفاف');

  const purchase = await page.evaluate(() => window.__events.filter(e => e[1] === 'Purchase'));
  expect(purchase).toHaveLength(1);
  expect(purchase[0][3].eventID).toBe(api.eventId);
  expect(purchase[0][2].value).toBe(2900);
  expect(purchase[0][2].content_ids).toEqual(['ffbmkg09sl']);

  // Reloading /merci never double-fires Purchase
  await page.reload();
  await expect(page.locator('.thankyou-title')).toHaveText('تم تسجيل طلبك بنجاح');
  expect(await page.evaluate(() => window.__events.filter(e => e[1] === 'Purchase'))).toHaveLength(0);
});

test('deep-links the gray frame, switches thumbnails & colors, updates quantity & totals, and submits exact coloris order', async ({ page }) => {
  await page.goto('/coloris?variant=gray&utm_source=meta');
  await expect(page.locator('#orderSubmitBtn')).toBeEnabled();
  await expect(page.getByRole('radio')).toHaveCount(3);
  await expect(page.getByRole('radio', { name: 'رمادي' })).toBeChecked();
  await expect(page.locator('#gallerySlideImg')).toHaveAttribute('src', '/assets/images/coloris/gris-branches.png');

  // Click second gallery thumbnail to view strap mode
  await page.locator('.gallery-thumb').nth(1).click();
  await expect(page.locator('#gallerySlideImg')).toHaveAttribute('src', '/assets/images/coloris/gris-sangle.png');

  // Switch to Transparent then Noir
  await page.locator('.color-option').filter({ hasText: 'شفاف' }).click();
  await expect(page.locator('#summaryPhoto')).toHaveAttribute('src', '/assets/images/coloris/transparent-branches.png');

  await page.locator('.color-option').filter({ hasText: 'أسود' }).click();
  await page.locator('#quantityPlus').click();
  await expect(page.locator('#recapProductPrice')).toHaveText('5,800 دج');
  await expect(page.locator('#recapThumbQty')).toHaveText('2');

  await fillDeskOrder(page);
  const shipping = Number((await page.locator('#deskPriceDisplay').textContent()).replace(/[^\d]/g, ''));
  await expect(page.locator('#recapTotalAmount')).toHaveText((5800 + shipping).toLocaleString('en-US') + ' دج');

  const orderPromise = page.waitForRequest(req => req.url().endsWith('/api/orders') && req.method() === 'POST');
  await page.locator('#orderSubmitBtn').click();
  const order = (await orderPromise).postDataJSON();
  expect(order).toMatchObject({
    variantId: 'black',
    quantity: 2,
    deliveryType: 'desk',
    stationCode: '16A',
    attribution: { utm_source: 'meta' }
  });

  await expect(page).toHaveURL(/\/merci\?order_id=/);
  await expect(page.locator('#summaryVariant')).toHaveText('أسود');
  await expect(page.locator('#summaryQuantity')).toHaveText('2');

  const purchase = await page.evaluate(() => window.__events.filter(ev => ev[1] === 'Purchase'));
  expect(purchase).toHaveLength(1);
  expect(purchase[0][2]).toMatchObject({ value: 5800, num_items: 2, content_name: 'Noir — modèle 2-en-1' });
});

test('carrier rejection preserves the Shopify checkout form and fires zero Purchase events', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#orderSubmitBtn')).toBeEnabled();
  await fillDeskOrder(page, 'Reject Test');
  await page.locator('#orderSubmitBtn').click();
  await expect(page.locator('#orderStatus')).toContainText('لم يتم تسجيل الطلب');
  expect(await page.evaluate(() => window.__events.filter(e => e[1] === 'Purchase'))).toHaveLength(0);
  await expect(page.locator('#clientNameInput')).toHaveValue('Reject Test');
  await expect(page).not.toHaveURL(/merci/);
});

test('uncertain carrier result stays on form and repeated click reuses idempotency key', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#orderSubmitBtn')).toBeEnabled();
  await fillDeskOrder(page, 'Pending Test');
  const keys = [];
  page.on('request', r => {
    if (r.url().endsWith('/api/orders') && r.method() === 'POST') keys.push(r.postDataJSON().idempotencyKey);
  });
  await page.locator('#orderSubmitBtn').click();
  await expect(page.locator('#orderStatus')).toContainText('قيد التحقق');
  await page.locator('#orderSubmitBtn').click();
  await expect(page.locator('#orderStatus')).toContainText('قيد التحقق');
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
  await expect(page).not.toHaveURL(/merci/);
});

test('direct thank-you visit never fabricates an order or fires Purchase', async ({ page }) => {
  await page.goto('/merci?order_id=ARENA-12345');
  await expect(page.locator('.thankyou-title')).toHaveText('لا يوجد طلب مؤكد للعرض');
  expect(await page.evaluate(() => window.__events.filter(e => e[1] === 'Purchase'))).toHaveLength(0);
  await expect(page.locator('.order-summary-box')).toBeHidden();
});

test('responsive layout renders cleanly without horizontal overflow at 320, 375, 414, 768 and 1440px', async ({ page }) => {
  for (const width of [320, 375, 414, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('#colorisPrice')).toHaveText('2,900 دج');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.buy-row .primary-action')).toBeVisible();
  }
});
