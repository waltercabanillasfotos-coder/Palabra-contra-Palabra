import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GIFT_DEDICATION_MAX_LENGTH,
  buildGiftCardPayload,
  buildGiftCardRedeemUrl,
  generateGiftCardCode,
  hasGiftCardErrors,
  hasGiftCardRedeemErrors,
  normalizeGiftCardCode,
  redeemGiftCard,
  submitGiftCardOrder,
  validateGiftCardForm,
  validateGiftCardRedemption,
} from './giftCard';
import { extractBase64FromPngDataUrl } from './giftCardPng';

test('validateGiftCardForm rejects missing buyer and recipient fields', () => {
  const errors = validateGiftCardForm({
    nombre: '',
    telefono: '',
    email: '',
    destinatario: ' ',
    dedicatoria: '',
    tema: 'hueso',
  });
  assert.equal(hasGiftCardErrors(errors), true);
  assert.ok(errors.nombre);
  assert.ok(errors.telefono);
  assert.ok(errors.email);
  assert.ok(errors.destinatario);
  assert.equal(errors.dedicatoria, undefined);
});

test('validateGiftCardForm enforces dedication maximum length', () => {
  const longText = 'a'.repeat(GIFT_DEDICATION_MAX_LENGTH + 1);
  const errors = validateGiftCardForm({
    nombre: 'Martín Ríos',
    telefono: '+54 9 351 444 9876',
    email: 'martin@ejemplo.com',
    destinatario: 'Sofía Morales',
    dedicatoria: longText,
    tema: 'carbon',
  });
  assert.equal(hasGiftCardErrors(errors), true);
  assert.ok(errors.dedicatoria);
  assert.equal(errors.destinatario, undefined);
});

test('validateGiftCardForm accepts valid gift order with optional dedication', () => {
  const errors = validateGiftCardForm({
    nombre: 'Martín Ríos',
    telefono: '+54 9 351 444 9876',
    email: 'martin@ejemplo.com',
    destinatario: 'Sofía Morales',
    dedicatoria: 'Que estas páginas te acompañen siempre.',
    tema: 'hueso',
  });
  assert.equal(hasGiftCardErrors(errors), false);
});

test('generateGiftCardCode creates clean unambiguous PCP-XXXX codes', () => {
  const code = generateGiftCardCode(() => 0);
  assert.match(code, /^PCP-[A-Z2-9]{4}$/);
  assert.equal(code, 'PCP-AAAA');
});

test('buildGiftCardPayload trims values, lowercases email, and uppercases code', () => {
  const payload = buildGiftCardPayload(
    {
      nombre: '  Laura Vega ',
      telefono: ' 351 555 2233 ',
      email: ' LAURA@Ejemplo.com ',
      destinatario: '  Diego Paz ',
      dedicatoria: '  Feliz cumpleaños  ',
      tema: 'carbon',
    },
    'AR',
    'pcp-7k9m'
  );
  assert.deepEqual(payload, {
    tipo: 'regalo',
    nombre: 'Laura Vega',
    telefono: '351 555 2233',
    email: 'laura@ejemplo.com',
    destinatario: 'Diego Paz',
    dedicatoria: 'Feliz cumpleaños',
    tema: 'carbon',
    codigoRegalo: 'PCP-7K9M',
    pais: 'AR',
  });
});

test('validateGiftCardRedemption validates code format and recipient email', () => {
  assert.equal(normalizeGiftCardCode(' pcp-8472 '), 'PCP-8472');

  const emptyErrors = validateGiftCardRedemption({
    codigoRegalo: '',
    emailDestinatario: '',
  });
  assert.equal(hasGiftCardRedeemErrors(emptyErrors), true);
  assert.ok(emptyErrors.codigoRegalo);
  assert.ok(emptyErrors.emailDestinatario);

  const badCodeErrors = validateGiftCardRedemption({
    codigoRegalo: '1234',
    emailDestinatario: 'sofia@ejemplo.com',
  });
  assert.ok(badCodeErrors.codigoRegalo);
  assert.equal(badCodeErrors.emailDestinatario, undefined);

  const validErrors = validateGiftCardRedemption({
    codigoRegalo: 'pcp-8472',
    emailDestinatario: 'sofia@ejemplo.com',
  });
  assert.equal(hasGiftCardRedeemErrors(validErrors), false);
});

test('submitGiftCardOrder dispatches gift JSON payload via POST mode no-cors', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  const result = await submitGiftCardOrder(
    {
      nombre: 'Ana Gómez',
      telefono: '+54 9 351 500 1234',
      email: 'ana@ejemplo.com',
      destinatario: 'Lucas Pérez',
      dedicatoria: 'Un abrazo grande.',
      tema: 'hueso',
    },
    'INT',
    {
      codigoRegalo: 'PCP-4X7N',
      appsScriptUrl: 'https://script.google.com/macros/s/demo/exec',
      mercadoPagoUrl: 'https://mpago.la/demo',
      paypalUrl: 'https://paypal.me/demo',
      fetchImpl: fakeFetch,
    }
  );

  assert.equal(result.ok, true);
  assert.equal(result.dispatchedToAppsScript, true);
  assert.equal(result.hasConfiguredPaymentUrl, true);
  assert.equal(result.paymentUrl, 'https://paypal.me/demo');
  assert.equal(calls.length, 1);

  const parsed = JSON.parse(String(calls[0].init?.body));
  assert.equal(parsed.tipo, 'regalo');
  assert.equal(parsed.destinatario, 'Lucas Pérez');
  assert.equal(parsed.codigoRegalo, 'PCP-4X7N');
  assert.equal(parsed.pais, 'INT');
  assert.equal(parsed.pngBase64, undefined);

  const resultWithPng = await submitGiftCardOrder(
    {
      nombre: 'Ana Gómez',
      telefono: '+54 9 351 500 1234',
      email: 'ana@ejemplo.com',
      destinatario: 'Lucas Pérez',
      dedicatoria: 'Un abrazo grande.',
      tema: 'carbon',
    },
    'AR',
    {
      codigoRegalo: 'PCP-8Z2Q',
      pngBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      linkCanje: 'https://palabracontrapalabra.com/#tengo-gift-card',
      appsScriptUrl: 'https://script.google.com/macros/s/demo/exec',
      mercadoPagoUrl: 'https://mpago.la/demo',
      paypalUrl: 'https://paypal.me/demo',
      fetchImpl: fakeFetch,
    }
  );
  assert.equal(resultWithPng.ok, true);
  const parsedWithPng = JSON.parse(String(calls[1].init?.body));
  assert.equal(parsedWithPng.codigoRegalo, 'PCP-8Z2Q');
  assert.ok(parsedWithPng.pngBase64.startsWith('iVBORw0KGgo'));
  assert.equal(parsedWithPng.linkCanje, 'https://palabracontrapalabra.com/#tengo-gift-card');
});

test('redeemGiftCard handles verified success, already-used rejection, and CORS fallback', async () => {
  const successFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    assert.equal(sent.action, 'canjear_giftcard');
    assert.equal(sent.codigoRegalo, 'PCP-8472');
    assert.equal(sent.emailDestinatario, 'sofia@ejemplo.com');
    return new Response(
      JSON.stringify({
        ok: true,
        remitente: 'Martín Ríos',
        message: 'PDF enviado con éxito.',
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  const successResult = await redeemGiftCard(
    { codigoRegalo: ' pcp-8472 ', emailDestinatario: 'SOFIA@ejemplo.com' },
    {
      appsScriptUrl: 'https://script.google.com/macros/s/demo/exec',
      fetchImpl: successFetch,
    }
  );
  assert.equal(successResult.ok, true);
  assert.equal(successResult.status, 'redeemed');
  assert.equal(successResult.remitente, 'Martín Ríos');

  const alreadyUsedFetch = (async () => {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Este código ya fue canjeado anteriormente.',
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  const rejectedResult = await redeemGiftCard(
    { codigoRegalo: 'PCP-8472', emailDestinatario: 'otro@ejemplo.com' },
    {
      appsScriptUrl: 'https://script.google.com/macros/s/demo/exec',
      fetchImpl: alreadyUsedFetch,
    }
  );
  assert.equal(rejectedResult.ok, false);
  assert.equal(rejectedResult.status, 'error');
  assert.match(rejectedResult.message, /ya fue canjeado/i);

  let attemptCount = 0;
  const corsFallbackFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    attemptCount++;
    if (init?.mode !== 'no-cors') {
      throw new TypeError('Failed to fetch (CORS)');
    }
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  const fallbackResult = await redeemGiftCard(
    { codigoRegalo: 'PCP-9921', emailDestinatario: 'sofia@ejemplo.com' },
    {
      appsScriptUrl: 'https://script.google.com/macros/s/demo/exec',
      fetchImpl: corsFallbackFetch,
    }
  );
  assert.equal(attemptCount, 2);
  assert.equal(fallbackResult.ok, true);
  assert.equal(fallbackResult.status, 'submitted_unverified');
});

test('extractBase64FromPngDataUrl parses valid PNG data URLs and rejects invalid values', () => {
  assert.equal(extractBase64FromPngDataUrl(null), undefined);
  assert.equal(extractBase64FromPngDataUrl(''), undefined);
  assert.equal(extractBase64FromPngDataUrl('data:image/jpeg;base64,abc123'), undefined);
  assert.equal(extractBase64FromPngDataUrl('data:image/png;base64,'), undefined);
  assert.equal(extractBase64FromPngDataUrl('data:image/png;base64,iVBORw0KGgo='), 'iVBORw0KGgo=');
});

test('buildGiftCardRedeemUrl creates clean direct shareable links to #tengo-gift-card', () => {
  assert.equal(buildGiftCardRedeemUrl(), '#tengo-gift-card');
  assert.equal(
    buildGiftCardRedeemUrl('https://palabracontrapalabra.com/'),
    'https://palabracontrapalabra.com/#tengo-gift-card'
  );
  assert.equal(
    buildGiftCardRedeemUrl('https://palabracontrapalabra.com', '/libro'),
    'https://palabracontrapalabra.com/libro#tengo-gift-card'
  );
});
