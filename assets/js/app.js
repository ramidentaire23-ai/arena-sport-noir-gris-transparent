(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  let products = [];
  let wilayas = [];
  const duo = document.body.dataset.collection === '2-coloris';
  let variantId = duo ? 'black_red' : 'black';
  let slide = 0;
  let wilayaId = null;
  let deliveryType = null;
  let submitting = false;
  let ready = false;
  let checkoutStarted = false;
  let quantity = 1;
  let unitPrice = 2900;

  const status = document.createElement('p');
  status.id = 'orderStatus';
  status.setAttribute('role', 'alert');
  status.setAttribute('aria-live', 'polite');
  status.className = 'order-status';

  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'retry-btn';
  retry.textContent = 'إعادة تحميل التوصيل';
  retry.hidden = true;

  const variant = () => products.find(p => p.id === variantId);
  const wilaya = () => wilayas.find(w => w.id === wilayaId);

  function message(text, tone = 'error') {
    status.textContent = text;
    if (text) status.dataset.tone = tone;
    else delete status.dataset.tone;
  }

  function setFieldError(wrapperId, hasError) {
    const el = $(wrapperId);
    if (el) el.classList.toggle('has-error', Boolean(hasError));
  }

  function clearAllFieldErrors() {
    for (const id of ['fieldName', 'fieldPhone', 'fieldWilaya', 'fieldDelivery', 'communeContainer', 'addressContainer', 'stopdeskStationContainer']) {
      setFieldError(id, false);
    }
  }

  function storageRead(key) {
    try {
      return JSON.parse(sessionStorage.getItem(key) || 'null');
    } catch {
      return null;
    }
  }

  function storageWrite(key, value) {
    sessionStorage.setItem(key, JSON.stringify(value));
  }

  function options(select, placeholder, items) {
    select.replaceChildren(new Option(placeholder, ''));
    items.forEach(item => select.add(new Option(item.label, item.value)));
  }

  function formatDzd(value) {
    return value.toLocaleString('en-US') + ' دج';
  }

  function renderVariants() {
    const container = $('variantGroups');
    container.replaceChildren();
    for (const p of products) {
      const label = document.createElement('label');
      label.className = 'color-option';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'product-color';
      radio.value = p.id;

      const card = document.createElement('span');
      card.className = 'color-card';

      const frame = document.createElement('span');
      frame.className = 'color-thumb-frame';

      const thumb = document.createElement('img');
      thumb.src = '/' + p.photos[0];
      thumb.alt = '';
      thumb.width = 160;
      thumb.height = 130;
      thumb.loading = 'eager';

      const name = document.createElement('span');
      name.className = 'color-name';
      name.textContent = p.color_ar;

      frame.append(thumb);
      card.append(frame, name);
      label.append(radio, card);
      container.append(label);
      radio.addEventListener('change', () => selectVariant(p.id));
    }
  }

  function updateGallery() {
    const p = variant();
    if (!p) return;
    slide = (slide + p.photos.length) % p.photos.length;
    const photoSrc = '/' + p.photos[slide];
    const isCover = Array.isArray(p.photoFit) && p.photoFit[slide] === 'cover';

    const mainImg = $('gallerySlideImg');
    mainImg.src = photoSrc;
    mainImg.alt = 'نظارات Arena Sport — ' + p.color_ar;
    mainImg.classList.toggle('is-cover', isCover);
    $('slideCounter').textContent = (slide + 1) + ' / ' + p.photos.length;

    if ($('galleryThumbs')) {
      $('galleryThumbs').replaceChildren(
        ...p.photos.map((src, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'gallery-thumb' + (slide === i ? ' active' : '');
          btn.setAttribute('aria-label', p.color_ar + ' — ' + (i + 1));
          btn.setAttribute('aria-current', String(slide === i));

          const img = document.createElement('img');
          img.src = '/' + src;
          img.alt = '';
          img.loading = 'lazy';

          btn.append(img);
          btn.addEventListener('click', () => {
            slide = i;
            updateGallery();
          });
          return btn;
        })
      );
    }
  }

  function productEventData(p, count) {
    return {
      currency: 'DZD',
      value: unitPrice * count,
      num_items: count,
      ...(p.catalogId
        ? {
            content_type: 'product',
            content_ids: [p.catalogId],
            contents: [{ id: p.catalogId, quantity: count, item_price: unitPrice }]
          }
        : { content_name: p.name_fr })
    };
  }

  function viewProduct() {
    const p = variant();
    if (p) window.ArenaTracking?.event('ViewContent', productEventData(p, 1));
  }

  function selectVariant(id) {
    if (!products.some(p => p.id === id)) return;
    variantId = id;
    slide = 0;
    $('selectedVariantInput').value = id;
    const p = variant();
    $('recapVariantName').textContent = p.color_ar;
    $('selectedModelDetails').textContent = p.color_ar;
    document.querySelectorAll('input[name="product-color"]').forEach(radio => {
      radio.checked = radio.value === id;
    });
    $('summaryPhoto').src = '/' + p.photos[0];
    updateGallery();
    viewProduct();
  }

  function renderTotals() {
    const w = wilaya();
    const fee = deliveryType && w ? (deliveryType === 'desk' ? w.deskFee : w.homeFee) : null;
    const subtotal = unitPrice * quantity;

    $('recapProductPrice').textContent = formatDzd(subtotal);
    if ($('recapLinePrice')) $('recapLinePrice').textContent = formatDzd(subtotal);
    $('recapShippingFee').textContent = Number.isFinite(fee) ? formatDzd(fee) : 'حسب الولاية';

    const total = Number.isFinite(fee) ? formatDzd(subtotal + fee) : formatDzd(subtotal) + ' + التوصيل';
    $('recapTotalAmount').textContent = total;
    $('stickyTotalAmount').textContent = total;
    $('colorisPrice').textContent = formatDzd(unitPrice);
    $('recapQuantity').textContent = quantity;
    if ($('recapThumbQty')) $('recapThumbQty').textContent = quantity;
    $('quantityValue').textContent = quantity;
    $('quantityMinus').disabled = quantity === 1;
    $('quantityPlus').disabled = quantity === 10;

    $('deskPriceDisplay').textContent = Number.isFinite(w?.deskFee) ? formatDzd(w.deskFee) : '—';
    $('homePriceDisplay').textContent = Number.isFinite(w?.homeFee) ? formatDzd(w.homeFee) : '—';
  }

  function renderDelivery() {
    const w = wilaya();
    $('deliveryDeskCard').classList.toggle('active', deliveryType === 'desk');
    $('deliveryHomeCard').classList.toggle('active', deliveryType === 'home');

    const deskEnabled = Boolean(w?.desks.length && Number.isFinite(w?.deskFee));
    const homeEnabled = Boolean(w?.communes.length && Number.isFinite(w?.homeFee));

    for (const [id, enabled, pressed] of [
      ['deliveryDeskCard', deskEnabled, deliveryType === 'desk'],
      ['deliveryHomeCard', homeEnabled, deliveryType === 'home']
    ]) {
      $(id).setAttribute('aria-disabled', String(!enabled));
      $(id).setAttribute('aria-pressed', String(pressed));
      $(id).disabled = !enabled;
    }

    $('communeContainer').style.display = deliveryType === 'home' ? 'grid' : 'none';
    $('addressContainer').style.display = deliveryType === 'home' ? 'grid' : 'none';
    $('stopdeskStationContainer').style.display = deliveryType === 'desk' ? 'grid' : 'none';

    const desk = w?.desks.find(d => d.code === $('stationSelect').value);
    $('stopdeskNotice').classList.toggle('visible', deliveryType === 'desk' && Boolean(desk));
    $('stopdeskSelectedAddress').textContent = desk ? desk.address : '';

    $('communeSelect').required = deliveryType === 'home';
    $('clientAddressInput').required = deliveryType === 'home';
    $('stationSelect').required = deliveryType === 'desk';

    $('recapShippingLabel').textContent = deliveryType === 'desk' ? 'توصيل مكتب NOEST' : 'التوصيل';
    renderTotals();
  }

  function chooseDelivery(type) {
    const w = wilaya();
    if (!w) {
      setFieldError('fieldWilaya', true);
      message('اختار الولاية أولاً.');
      $('wilayaSelect').focus();
      return;
    }
    if (type === 'desk' && (!w.desks.length || !Number.isFinite(w.deskFee))) return;
    if (type === 'home' && (!w.communes.length || !Number.isFinite(w.homeFee))) return;
    deliveryType = type;
    setFieldError('fieldDelivery', false);
    message('');
    renderDelivery();
    startCheckout();
  }

  function startCheckout() {
    if (checkoutStarted || !variant()) return;
    checkoutStarted = true;
    window.ArenaTracking?.event('InitiateCheckout', productEventData(variant(), quantity));
  }

  async function load() {
    $('orderSubmitBtn').disabled = true;
    retry.hidden = true;
    try {
      const productResponse = await fetch(duo ? '/api/products?collection=2-coloris' : '/api/products?collection=coloris');
      if (!productResponse.ok) throw new Error();
      const catalog = await productResponse.json();
      products = catalog.variants;
      unitPrice = catalog.unitPrice;
      if (!products.length || !Number.isFinite(unitPrice)) throw new Error();

      renderVariants();
      const requested = new URLSearchParams(location.search).get('variant');
      selectVariant(products.some(p => p.id === requested) ? requested : variantId);
      renderTotals();

      if (catalog.orderingEnabled === false) {
        ready = false;
        message('نسخة معاينة — الطلبات متاحة على المتجر الرسمي فقط.', 'info');
        return;
      }

      const deliveryResponse = await fetch('/api/delivery');
      if (!deliveryResponse.ok) throw new Error();
      const delivery = await deliveryResponse.json();
      wilayas = delivery.wilayas;
      if (!wilayas.length) throw new Error();

      options(
        $('wilayaSelect'),
        'اختار الولاية',
        wilayas.map(w => ({
          value: w.id,
          label: String(w.id).padStart(2, '0') + ' — ' + (w.nameAr && w.nameAr !== w.name ? w.nameAr + ' (' + w.name + ')' : w.name)
        }))
      );

      ready = true;
      $('orderSubmitBtn').disabled = false;
      message('');
      renderDelivery();
    } catch {
      ready = false;
      message('تعذر تحميل خيارات التوصيل. حاول مرة أخرى.');
      retry.hidden = false;
    }
  }

  function normalizePhone(s) {
    s = s.replace(/[\s().-]/g, '');
    if (s.startsWith('00213')) s = '0' + s.slice(5);
    else if (s.startsWith('+213')) s = '0' + s.slice(4);
    else if (/^213[567]/.test(s)) s = '0' + s.slice(3);
    return /^0[567]\d{8}$/.test(s) ? s : null;
  }

  function hasLeadingZeroBits(bytes, bits) {
    if (bits <= 0) return true;
    const fullBytes = bits >> 3;
    for (let i = 0; i < fullBytes; i++) {
      if (bytes[i] !== 0) return false;
    }
    const rem = bits & 7;
    if (rem === 0) return true;
    return (bytes[fullBytes] >> (8 - rem)) === 0;
  }

  async function solveChallengePow(challengeToken, phone, difficulty) {
    const enc = new TextEncoder();
    const prefix = challengeToken + ':' + phone + ':';
    let nonce = 0;
    const batchSize = 64;
    while (true) {
      const batch = [];
      for (let i = 0; i < batchSize; i++) {
        batch.push(crypto.subtle.digest('SHA-256', enc.encode(prefix + (nonce + i))));
      }
      const digests = await Promise.all(batch);
      for (let i = 0; i < batchSize; i++) {
        if (hasLeadingZeroBits(new Uint8Array(digests[i]), difficulty)) {
          return String(nonce + i);
        }
      }
      nonce += batchSize;
    }
  }

  function showAccepted(result, draft) {
    storageWrite('arena_order_receipt', { orderId: result.orderId, receiptToken: draft.receiptToken });
    sessionStorage.removeItem('arena_order_attempt');
    location.assign('/merci?order_id=' + encodeURIComponent(result.orderId));
  }

  async function submit() {
    if (submitting || !ready) return;
    clearAllFieldErrors();

    const clientName = $('clientNameInput').value.trim();
    if (clientName.length < 3 || /[<>]/.test(clientName)) {
      setFieldError('fieldName', true);
      message('أدخل الاسم واللقب.');
      $('clientNameInput').focus();
      return;
    }

    const phone = normalizePhone($('clientPhoneInput').value);
    if (!phone) {
      setFieldError('fieldPhone', true);
      message('أدخل رقم هاتف صحيح يبدأ بـ 05 أو 06 أو 07.');
      $('clientPhoneInput').focus();
      return;
    }

    if (!wilayaId) {
      setFieldError('fieldWilaya', true);
      message('اختار الولاية.');
      $('wilayaSelect').focus();
      return;
    }

    if (!deliveryType) {
      setFieldError('fieldDelivery', true);
      message('اختار طريقة التوصيل.');
      return;
    }

    if (deliveryType === 'home') {
      if (!$('communeSelect').value) {
        setFieldError('communeContainer', true);
        message('اختار البلدية.');
        $('communeSelect').focus();
        return;
      }
      const addr = $('clientAddressInput').value.trim();
      if (addr.length < 5 || /[<>]/.test(addr)) {
        setFieldError('addressContainer', true);
        message('أدخل عنوان التوصيل.');
        $('clientAddressInput').focus();
        return;
      }
    } else if (deliveryType === 'desk' && !$('stationSelect').value) {
      setFieldError('stopdeskStationContainer', true);
      message('اختار مكتب الاستلام.');
      $('stationSelect').focus();
      return;
    }

    const input = {
      clientName,
      phone,
      variantId,
      quantity,
      wilayaId,
      deliveryType,
      stationCode: deliveryType === 'desk' ? $('stationSelect').value : '',
      communeZip: deliveryType === 'home' ? $('communeSelect').value : '',
      address: deliveryType === 'home' ? $('clientAddressInput').value.trim() : ''
    };

    submitting = true;
    $('orderSubmitBtn').disabled = true;
    const originalLabel = $('orderSubmitBtn').textContent;
    $('orderSubmitBtn').textContent = 'جارٍ التأكيد…';

    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(input)));
      const fingerprint = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
      let draft = storageRead('arena_order_attempt');

      const draftExpired =
        draft &&
        (!draft.challengeToken ||
          !draft.powNonce ||
          (draft.expiresAt && Date.now() >= Date.parse(draft.expiresAt) - 30000));

      if (draft && (draft.fingerprint !== fingerprint || draftExpired)) {
        const check = await fetch('/api/orders/receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId: draft.idempotencyKey, receiptToken: draft.receiptToken })
        });
        const old = await check.json();
        if (old.status === 'accepted') {
          showAccepted(old, draft);
          return;
        }
        if (check.status === 404 || old.status === 'rejected') {
          draft = null;
          sessionStorage.removeItem('arena_order_attempt');
        } else {
          message('طلبك السابق قيد التحقق. انتظر قبل إرسال طلب جديد.', 'info');
          return;
        }
      }

      if (!draft) {
        const challengeRes = await fetch('/api/orders/challenge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}'
        });
        if (challengeRes.status === 429) {
          message('طلبات كثيرة في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مجدداً.');
          return;
        }
        if (!challengeRes.ok) throw new Error('CHALLENGE_UNAVAILABLE');
        const challenge = await challengeRes.json();
        const powNonce = await solveChallengePow(challenge.challengeToken, phone, Number(challenge.difficulty || 0));
        const token = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');
        draft = {
          idempotencyKey: challenge.orderId,
          challengeToken: challenge.challengeToken,
          powNonce,
          expiresAt: challenge.expiresAt,
          receiptToken: token,
          fingerprint
        };
        storageWrite('arena_order_attempt', draft);
      }

      message('جارٍ تسجيل طلبك…', 'info');
      const res = await fetch(duo ? '/api/orders/2-coloris' : '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          idempotencyKey: draft.idempotencyKey,
          challengeToken: draft.challengeToken,
          powNonce: draft.powNonce,
          receiptToken: draft.receiptToken,
          eventSourceUrl: location.href,
          attribution: window.ArenaTracking?.get() || {}
        })
      });
      const result = await res.json();

      if (res.ok && result.status === 'accepted') {
        showAccepted(result, draft);
        return;
      }
      if (result.status === 'pending' || result.status === 'creating') {
        message('طلبك قيد التحقق. اضغط مجدداً للتحقق من حالته. المرجع: ' + result.reference, 'info');
        return;
      }
      if (res.status === 429) {
        message('طلبات كثيرة في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مجدداً.');
        return;
      }
      if (res.status === 409 && result.error === 'DUPLICATE_ORDER_RECENT') {
        sessionStorage.removeItem('arena_order_attempt');
        message('تم تسجيل طلب مطابق لهذا الرقم مؤخراً. سنتصل بك قريباً لتأكيده.', 'info');
        return;
      }
      if (res.status === 403) {
        sessionStorage.removeItem('arena_order_attempt');
        message('انتهت صلاحية الجلسة. اضغط مجدداً لتأكيد الطلب.');
        return;
      }
      if (res.status === 422) {
        sessionStorage.removeItem('arena_order_attempt');
        message('لم يتم تسجيل الطلب. راجع معلوماتك ثم حاول مجدداً.');
        return;
      }
      message('تعذر التحقق من الطلب. حاول مجدداً.');
    } catch {
      message('تعذر الاتصال. حاول مجدداً.');
    } finally {
      submitting = false;
      $('orderSubmitBtn').disabled = false;
      $('orderSubmitBtn').textContent = originalLabel;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('orderForm').append(status, retry);
    retry.addEventListener('click', load);

    $('clientNameInput').minLength = 3;
    $('clientPhoneInput').maxLength = 22;
    $('clientAddressInput').minLength = 5;

    $('clientNameInput').addEventListener('input', () => setFieldError('fieldName', false));
    $('clientPhoneInput').addEventListener('input', () => setFieldError('fieldPhone', false));
    $('communeSelect').addEventListener('change', () => setFieldError('communeContainer', false));
    $('clientAddressInput').addEventListener('input', () => setFieldError('addressContainer', false));
    $('stationSelect').addEventListener('change', () => {
      setFieldError('stopdeskStationContainer', false);
      renderDelivery();
    });

    $('orderForm').addEventListener('input', e => {
      if (e.isTrusted && e.target.value && e.target.value.trim()) startCheckout();
    });

    $('orderForm').addEventListener('submit', e => {
      e.preventDefault();
      submit();
    });

    for (const [id, delta] of [['quantityMinus', -1], ['quantityPlus', 1]]) {
      $(id).addEventListener('click', () => {
        quantity = Math.min(10, Math.max(1, quantity + delta));
        renderTotals();
      });
    }

    const sticky = $('stickyOrderBtn')?.closest('aside');
    if (sticky) {
      const visible = new Map();
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => visible.set(entry.target, entry.isIntersecting));
        sticky.hidden = visible.size < 2 || [...visible.values()].some(Boolean);
      });
      observer.observe(document.querySelector('.product'));
      observer.observe($('orderSection'));
    }

    $('btnPrevSlide').addEventListener('click', () => {
      slide--;
      updateGallery();
    });
    $('btnNextSlide').addEventListener('click', () => {
      slide++;
      updateGallery();
    });

    let touch;
    $('galleryStage').addEventListener('touchstart', e => (touch = e.changedTouches[0].screenX), { passive: true });
    $('galleryStage').addEventListener(
      'touchend',
      e => {
        const d = e.changedTouches[0].screenX - touch;
        if (Math.abs(d) > 40) {
          slide += d < 0 ? 1 : -1;
          updateGallery();
        }
      },
      { passive: true }
    );

    $('wilayaSelect').addEventListener('change', () => {
      setFieldError('fieldWilaya', false);
      wilayaId = Number($('wilayaSelect').value) || null;
      deliveryType = null;
      const w = wilaya();
      options($('communeSelect'), 'اختار البلدية', (w?.communes || []).map(c => ({ value: c.zip, label: c.name })));
      options($('stationSelect'), 'اختار مكتب الاستلام', (w?.desks || []).map(d => ({ value: d.code, label: d.name })));
      if (w?.desks?.length === 1) $('stationSelect').value = w.desks[0].code;
      renderDelivery();
      startCheckout();
    });

    for (const [id, type] of [['deliveryDeskCard', 'desk'], ['deliveryHomeCard', 'home']]) {
      $(id).addEventListener('click', () => chooseDelivery(type));
    }

    load();
  });
})();
