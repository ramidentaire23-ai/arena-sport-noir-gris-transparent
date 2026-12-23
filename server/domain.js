'use strict';
const crypto = require('node:crypto');

const UNIT_PRICE = 2900;

const WILAYA_NAMES_AR = {
  1: 'أدرار', 2: 'الشلف', 3: 'الأغواط', 4: 'أم البواقي', 5: 'باتنة', 6: 'بجاية', 7: 'بسكرة', 8: 'بشار',
  9: 'البليدة', 10: 'البويرة', 11: 'تمنراست', 12: 'تبسة', 13: 'تلمسان', 14: 'تيارت', 15: 'تيزي وزو', 16: 'الجزائر',
  17: 'الجلفة', 18: 'جيجل', 19: 'سطيف', 20: 'سعيدة', 21: 'سكيكدة', 22: 'سيدي بلعباس', 23: 'عنابة', 24: 'قالمة',
  25: 'قسنطينة', 26: 'المدية', 27: 'مستغانم', 28: 'المسيلة', 29: 'معسكر', 30: 'ورقلة', 31: 'وهران', 32: 'البيض',
  33: 'إليزي', 34: 'برج بوعريريج', 35: 'بومرداس', 36: 'الطارف', 37: 'تندوف', 38: 'تيسمسيلت', 39: 'الوادي', 40: 'خنشلة',
  41: 'سوق أهراس', 42: 'تيبازة', 43: 'ميلة', 44: 'عين الدفلى', 45: 'النعامة', 46: 'عين تموشنت', 47: 'غرداية', 48: 'غليزان',
  49: 'تيميمون', 50: 'برج باجي مختار', 51: 'أولاد جلال', 52: 'بني عباس', 53: 'عين صالح', 54: 'عين قزام', 55: 'تقرت',
  56: 'جانت', 57: 'المغير', 58: 'المنيعة'
};

const COLORIS_VARIANTS = {
  black: {
    id: 'black',
    name_ar: 'أسود',
    name_fr: 'Noir — modèle 2-en-1',
    color_ar: 'أسود',
    color_fr: 'Noir',
    ageGroup: '12_plus',
    equipmentAr: 'أذرع + رباط مطاطي',
    photoFit: ['contain', 'contain'],
    photos: [
      'assets/images/coloris/noir-branches.png',
      'assets/images/coloris/noir-sangle.png'
    ]
  },
  gray: {
    id: 'gray',
    name_ar: 'رمادي',
    name_fr: 'Gris — modèle 2-en-1',
    color_ar: 'رمادي',
    color_fr: 'Gris',
    ageGroup: '12_plus',
    equipmentAr: 'أذرع + رباط مطاطي',
    photoFit: ['contain', 'contain'],
    photos: [
      'assets/images/coloris/gris-branches.png',
      'assets/images/coloris/gris-sangle.png'
    ]
  },
  transparent: {
    id: 'transparent',
    name_ar: 'شفاف',
    name_fr: 'Transparent — 12 ans et plus, branches et élastique',
    color_ar: 'شفاف',
    color_fr: 'Transparent',
    ageGroup: '12_plus',
    ageLabelAr: '12 سنة فما فوق',
    equipmentAr: 'أذرع + رباط مطاطي',
    catalogId: 'ffbmkg09sl',
    photoFit: ['contain', 'contain'],
    photos: [
      'assets/images/coloris/transparent-branches.png',
      'assets/images/coloris/transparent-sangle.png'
    ]
  }
};

const VARIANTS = {
  black_red: {
    id: 'black_red',
    name_ar: 'أسود / أحمر — 12 سنة فما فوق',
    name_fr: 'Noir/rouge — 12 ans et plus, branches et élastique',
    color_ar: 'أسود / أحمر',
    color_fr: 'Noir & rouge',
    ageGroup: '12_plus',
    ageLabelAr: '12 سنة فما فوق',
    equipmentAr: 'أذرع ورباط',
    catalogId: 'ar1x5xmsm1',
    photos: ['assets/images/black-red-1.jpg', 'assets/images/black-red-2.jpg']
  },
  transparent: COLORIS_VARIANTS.transparent,
  kids_black: {
    id: 'kids_black',
    name_ar: 'أسود للأطفال — من 5 إلى 11 سنة',
    name_fr: 'Noir enfant — 5 à 11 ans, élastique uniquement',
    color_ar: 'أسود',
    color_fr: 'Noir',
    ageGroup: 'kids_5_11',
    ageLabelAr: 'من 5 إلى 11 سنة',
    equipmentAr: 'رباط فقط، بدون أذرع',
    catalogId: 'y8eweapeo0',
    photos: ['assets/images/kids-black-1.jpg', 'assets/images/kids-black-2.jpg']
  },
  kids_transparent: {
    id: 'kids_transparent',
    name_ar: 'شفاف للأطفال — من 5 إلى 11 سنة',
    name_fr: 'Transparent enfant — 5 à 11 ans, élastique uniquement',
    color_ar: 'شفاف',
    color_fr: 'Transparent',
    ageGroup: 'kids_5_11',
    ageLabelAr: 'من 5 إلى 11 سنة',
    equipmentAr: 'رباط فقط، بدون أذرع',
    catalogId: 'cb1ztgr1vc',
    photos: ['assets/images/kids-transparent-1.jpg', 'assets/images/kids-transparent-2.jpg']
  }
};

const ORDER_VARIANTS = { ...VARIANTS, ...COLORIS_VARIANTS };

function productVariants(collection) {
  if (collection === '2-coloris') {
    return [
      { ...VARIANTS.black_red, color_ar: 'أسود وأحمر', photoFit: ['cover', 'cover'] },
      COLORIS_VARIANTS.transparent
    ];
  }
  if (collection === 'legacy') {
    return [VARIANTS.black_red, COLORIS_VARIANTS.transparent, VARIANTS.kids_black, VARIANTS.kids_transparent];
  }
  return [COLORIS_VARIANTS.black, COLORIS_VARIANTS.gray, COLORIS_VARIANTS.transparent];
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function hash(value) {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
    throw Object.assign(new Error('INVALID_INPUT_TYPE'), { status: 422 });
  }
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RECEIPT_TOKEN = /^[a-zA-Z0-9_-]{43,128}$/;
const UNSAFE_TEXT = /[\u0000-\u001F\u007F<>]/;
const isUuid = value => typeof value === 'string' && UUID.test(value);
const isReceiptToken = value => typeof value === 'string' && RECEIPT_TOKEN.test(value);

function normalizePhone(value) {
  if (typeof value !== 'string') return null;
  let s = value.replace(/[\s().-]/g, '');
  if (s.startsWith('00213')) s = '0' + s.slice(5);
  else if (s.startsWith('+213')) s = '0' + s.slice(4);
  else if (/^213[567]/.test(s)) s = '0' + s.slice(3);
  return /^0[567]\d{8}$/.test(s) ? s : null;
}

function fail(field) {
  throw Object.assign(new Error('INVALID_ORDER'), { status: 422, field });
}

function deskWilaya(code) {
  return Number(String(code).match(/^0?(\d{1,2})[A-Za-z]/)?.[1]);
}

function publicReferences(ref) {
  const fee = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  return {
    wilayas: ref.wilayas
      .filter(w => Number(w.is_active) === 1)
      .map(w => {
        const id = Number(w.code ?? w.id);
        const fees = ref.fees[id];
        return {
          id,
          name: w.nom,
          nameAr: WILAYA_NAMES_AR[id] || w.nom,
          homeFee: fees ? fee(fees.tarif) : null,
          deskFee: fees ? fee(fees.tarif_stopdesk) : null,
          communes: ref.communes
            .filter(c => Number(c.wilaya_id) === id && Number(c.is_active) === 1)
            .map(c => ({ name: c.nom, zip: c.code_postal })),
          desks: Object.values(ref.desks)
            .filter(d => deskWilaya(d.code) === id)
            .map(d => ({ code: d.code, name: d.name, address: d.address, commune: d.commune || '' }))
        };
      })
      .filter(w => Number.isFinite(w.homeFee) || Number.isFinite(w.deskFee))
  };
}

function priceOrder(input, refs) {
  if (!isPlainObject(input)) fail('body');
  const clientName = typeof input.clientName === 'string' ? input.clientName.trim() : '';
  if (clientName.length < 3 || clientName.length > 255 || UNSAFE_TEXT.test(clientName)) fail('clientName');
  const phone = normalizePhone(input.phone);
  if (!phone) fail('phone');
  if (typeof input.variantId !== 'string' || !Object.hasOwn(ORDER_VARIANTS, input.variantId)) fail('variantId');
  const variant = ORDER_VARIANTS[input.variantId];
  const quantity = input.quantity ?? 1;
  if (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) fail('quantity');
  const rawWilayaId =
    typeof input.wilayaId === 'number'
      ? input.wilayaId
      : typeof input.wilayaId === 'string' && /^\d{1,3}$/.test(input.wilayaId.trim())
        ? Number(input.wilayaId.trim())
        : NaN;
  const wilaya = Number.isSafeInteger(rawWilayaId) ? refs.wilayas.find(w => w.id === rawWilayaId) : null;
  if (!wilaya) fail('wilayaId');
  if (typeof input.deliveryType !== 'string' || !['home', 'desk'].includes(input.deliveryType)) fail('deliveryType');
  const shipping = input.deliveryType === 'desk' ? wilaya.deskFee : wilaya.homeFee;
  if (!Number.isFinite(shipping) || shipping < 0) fail('deliveryType');
  let address, commune, stationCode = '';
  if (input.deliveryType === 'desk') {
    if (typeof input.stationCode !== 'string') fail('stationCode');
    const desk = wilaya.desks.find(d => d.code === input.stationCode);
    if (!desk) fail('stationCode');
    stationCode = desk.code;
    address = desk.address || desk.name;
    commune = desk.commune || wilaya.name;
  } else {
    if (typeof input.communeZip !== 'string') fail('communeZip');
    const selected = wilaya.communes.find(c => c.zip === input.communeZip);
    if (!selected) fail('communeZip');
    commune = selected.name;
    address = typeof input.address === 'string' ? input.address.trim() : '';
    if (address.length < 5 || address.length > 255 || UNSAFE_TEXT.test(address)) fail('address');
  }
  return {
    clientName,
    phone,
    variant,
    quantity,
    wilayaId: wilaya.id,
    wilayaName: wilaya.name,
    wilayaNameAr: wilaya.nameAr || wilaya.name,
    deliveryType: input.deliveryType,
    commune,
    address,
    stationCode,
    unitPrice: UNIT_PRICE,
    subtotal: UNIT_PRICE * quantity,
    shipping,
    total: UNIT_PRICE * quantity + shipping
  };
}

function metaEvent(order, context, name, when) {
  const names = order.clientName.toLowerCase().trim().split(/\s+/);
  const user_data = {
    ph: [hash('213' + order.phone.slice(1))],
    fn: [hash(names[0])],
    country: [hash('dz')],
    ct: [hash(order.commune.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, ''))]
  };
  if (names.length > 1) user_data.ln = [hash(names.slice(1).join(' '))];
  for (const key of ['fbc', 'fbp', 'client_ip_address', 'client_user_agent']) {
    if (context[key]) user_data[key] = context[key];
  }
  return {
    event_name: name,
    event_time: Math.floor(new Date(when).getTime() / 1000),
    event_id: (name === 'Purchase' ? 'purchase:' : 'delivered:') + order.id,
    action_source: name === 'Purchase' ? 'website' : 'system_generated',
    event_source_url: context.event_source_url,
    user_data,
    custom_data: {
      currency: 'DZD',
      value: order.subtotal,
      ...(order.variant.catalogId
        ? {
            content_type: 'product',
            content_ids: [order.variant.catalogId],
            contents: [{ id: order.variant.catalogId, quantity: order.quantity, item_price: order.unitPrice }]
          }
        : { content_name: order.variant.name_fr }),
      num_items: order.quantity,
      order_id: order.id
    }
  };
}

function eventDate(value) {
  if (!value) return null;
  const s = String(value);
  const normalized = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s) ? s.replace(' ', 'T') + '+01:00' : s;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function historyKey(event) {
  return (
    event.event_key ||
    ({
      Delivered: 'livre',
      'Livré': 'livre',
      'Uploaded to system': 'upload',
      Validated: 'customer_validation',
      'Out for delivery': 'fdr_activated',
      'Return received by partner': 'livraison_echoue_recu',
      'Amount received by partner': 'validation_reception_cash_by_partener'
    }[event.event]) ||
    'unknown'
  );
}

module.exports = {
  VARIANTS,
  WILAYA_NAMES_AR,
  UNIT_PRICE,
  productVariants,
  isPlainObject,
  hash,
  UUID,
  isUuid,
  isReceiptToken,
  normalizePhone,
  deskWilaya,
  publicReferences,
  priceOrder,
  metaEvent,
  eventDate,
  historyKey
};
