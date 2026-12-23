const {test,expect}=require('@playwright/test');

test.beforeEach(async ({page})=>{
  await page.addInitScript(()=>{
    window.events=[];
    window.fbq=(...args)=>window.events.push(args);
  });
  await page.route('https://connect.facebook.net/**',r=>r.abort());
});

test('duo shows only adult variants and ignores links to other products',async({page,request})=>{
  const catalog=await (await request.get('/api/products?collection=2-coloris')).json();
  expect(catalog.variants.map(p=>p.id)).toEqual(['black_red','transparent']);
  expect(catalog.unitPrice).toBe(2900);
  for(const variantId of ['gray','black','kids_black','kids_transparent']){
    const res=await request.post('/api/orders/2-coloris',{data:{variantId}});
    expect(res.status()).toBe(422);
    expect((await res.json()).field).toBe('variantId');
  }
  await page.goto('/2-coloris?variant=gray');
  await expect(page.getByRole('radio')).toHaveCount(2);
  await expect(page.locator('[value="black_red"][type=radio]')).toBeChecked();
  await page.locator('#btnNextSlide').click();
  await expect(page.locator('#gallerySlideImg')).toHaveAttribute('src','/assets/images/black-red-2.jpg');
  await page.locator('.color-option').last().click();
  await expect(page.locator('#summaryPhoto')).toHaveAttribute('src','/assets/images/coloris/transparent-branches.png');
  await page.locator('#btnNextSlide').click();
  await expect(page.locator('#gallerySlideImg')).toHaveAttribute('src','/assets/images/coloris/transparent-sangle.png');
  for(const width of [320,375,414,768,1440]){
    await page.setViewportSize({width,height:850});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});

for(const [variant,sku,phone,delivery,amount] of [
  ['black_red','ar1x5xmsm1','0660000081','desk','6,250'],
  ['transparent','ffbmkg09sl','0660000082','home','6,500']
]){
  test('duo checkout '+variant+' '+delivery,async({page})=>{
    await page.goto('/2-coloris?utm_source=meta'+(variant==='transparent'?'&variant=transparent':''));
    await expect(page.locator('#orderSubmitBtn')).toBeEnabled();
    await expect(page.locator('input:checked')).toHaveValue(variant);
    await page.locator('#quantityPlus').click();
    await expect(page.locator('#recapProductPrice')).toHaveText('5,800 دج');
    await page.locator('#clientNameInput').fill('Test Duo');
    await page.locator('#clientPhoneInput').fill(phone);
    await page.locator('#wilayaSelect').selectOption('16');
    if(delivery==='home'){
      await page.locator('#deliveryHomeCard').click();
      await page.locator('#communeSelect').selectOption('16001');
      await page.locator('#clientAddressInput').fill('10 rue Test');
    }else{
      await page.locator('#deliveryDeskCard').click();
      await page.locator('#stationSelect').selectOption('16A');
    }
    await expect(page.locator('#recapTotalAmount')).toHaveText(amount+' دج');
    let accepted;
    await page.route('**/api/orders/2-coloris',async route=>{
      const response=await route.fetch();
      accepted=await response.json();
      await route.fulfill({response});
    });
    const pending=page.waitForResponse('**/api/orders/2-coloris');
    await page.locator('#orderSubmitBtn').click();
    const res=await pending;
    expect(res.status()).toBe(201);
    expect(res.request().postDataJSON()).toMatchObject({variantId:variant,quantity:2,deliveryType:delivery,attribution:{utm_source:'meta'}});

    await expect(page).toHaveURL(/\/merci\?order_id=/);
    await expect(page.locator('#summaryTotal')).toHaveText(amount+' دج');
    const purchases=()=>page.evaluate(()=>window.events.filter(e=>e[1]==='Purchase'));
    expect(await purchases()).toEqual([['track','Purchase',expect.objectContaining({currency:'DZD',value:5800,content_ids:[sku],num_items:2}),{eventID:accepted.eventId}]]);
    await page.reload();
    await expect(page.locator('#summaryTotal')).toHaveText(amount+' دج');
    expect(await purchases()).toHaveLength(0);
  });
}
