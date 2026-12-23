const test=require('node:test');
const assert=require('node:assert/strict');
const {fixture,input,context}=require('./helpers');
const {createCarrier}=require('../server/carrier');

test('duo NOEST payload and Meta CAPI match the verified receipt',async t=>{
  const f=await fixture();
  t.after(f.close);
  const source={...context,event_source_url:'https://arena.example/2-coloris'};
  for (const [variantId,label,sku] of [['black_red','Noir/rouge','ar1x5xmsm1'],['transparent','Transparent','ffbmkg09sl']]){
    const body=input({variantId,quantity:2});
    const accepted=await f.service.create(body,source);
    const receipt=await f.service.receipt(accepted.orderId,body.receiptToken);
    const carrier=createCarrier({NOEST_USER_GUID:'fixture',NOEST_API_TOKEN:'fixture'},async(url,opts)=>{
      const data=JSON.parse(opts.body);
      assert.equal(data.produit,label+' — 12 ans et plus, branches et élastique x2');
      assert.equal(data.montant,6250);
      return Response.json({success:true,tracking:'fixture'});
    });
    await carrier.create(f.calls.at(-1));
    const events=await f.db.query('SELECT payload FROM meta_event_outbox WHERE order_id=$1',[accepted.orderId]);
    assert.equal(events.length,1);
    const {payload}=events[0];
    assert.equal(payload.event_name,'Purchase');
    assert.equal(payload.event_source_url,source.event_source_url);
    assert.equal(payload.event_id,receipt.eventId);
    assert.deepEqual(payload.custom_data,receipt.purchase);
    assert.deepEqual(payload.custom_data.content_ids,[sku]);
    assert.equal(payload.custom_data.value,5800);
  }
});
