import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCheckoutPayload,
  getPaymentGatewayUrl,
  hasValidationErrors,
  isConfiguredExternalUrl,
  submitCheckoutOrder,
  validateCheckoutForm,
} from './checkout';

test('validateCheckoutForm rejects empty required fields', () => {
  const errors = validateCheckoutForm({ nombre: '', telefono: '   ', email: '' });
  assert.equal(hasValidationErrors(errors), true);
  assert.ok(errors.nombre);
  assert.ok(errors.telefono);
  assert.ok(errors.email);
});

test('validateCheckoutForm rejects invalid phone and email formats', () => {
  const errors = validateCheckoutForm({
    nombre: 'María López',
    telefono: 'abc12',
    email: 'correo-sin-dominio',
  });
  assert.equal(errors.nombre, undefined);
  assert.ok(errors.telefono);
  assert.ok(errors.email);
});

test('validateCheckoutForm accepts clean valid Argentine and international inputs', () => {
  const errors = validateCheckoutForm({
    nombre: 'Lucía Fernández',
    telefono: '+54 9 351 555-1234',
    email: 'Lucia.Fernandez@ejemplo.com',
  });
  assert.equal(hasValidationErrors(errors), false);
});

test('buildCheckoutPayload trims fields, normalizes email, and sets country code', () => {
  const payload = buildCheckoutPayload(
    {
      nombre: '  Martín Gómez  ',
      telefono: ' +54 9 351 444 9876 ',
      email: '  MARTIN@Ejemplo.COM ',
    },
    'AR'
  );
  assert.deepEqual(payload, {
    nombre: 'Martín Gómez',
    telefono: '+54 9 351 444 9876',
    email: 'martin@ejemplo.com',
    pais: 'AR',
  });
});

test('getPaymentGatewayUrl selects AR or INT gateway accurately', () => {
  const urls = {
    ar: 'https://mpago.la/test-ar',
    int: 'https://paypal.me/test-int',
  };
  assert.equal(getPaymentGatewayUrl('AR', urls), 'https://mpago.la/test-ar');
  assert.equal(getPaymentGatewayUrl('INT', urls), 'https://paypal.me/test-int');
});

test('isConfiguredExternalUrl distinguishes placeholders from live URLs', () => {
  assert.equal(isConfiguredExternalUrl('[PEGAR_URL_DE_APPS_SCRIPT]'), false);
  assert.equal(isConfiguredExternalUrl('[PEGAR_LINK_DE_MERCADO_PAGO]'), false);
  assert.equal(
    isConfiguredExternalUrl('https://script.google.com/macros/s/abc/exec'),
    true
  );
});

test('submitCheckoutOrder sends JSON via POST with mode no-cors when configured', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  const result = await submitCheckoutOrder(
    {
      nombre: 'Sofía Ruiz',
      telefono: '+34 600 123 456',
      email: 'sofia@ejemplo.es',
    },
    'INT',
    {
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
  assert.equal(calls[0].url, 'https://script.google.com/macros/s/demo/exec');
  assert.equal(calls[0].init?.method, 'POST');
  assert.equal(calls[0].init?.mode, 'no-cors');
  assert.deepEqual(JSON.parse(String(calls[0].init?.body)), {
    nombre: 'Sofía Ruiz',
    telefono: '+34 600 123 456',
    email: 'sofia@ejemplo.es',
    pais: 'INT',
  });
});

test('submitCheckoutOrder skips fetch cleanly when Apps Script URL is still a placeholder', async () => {
  let called = false;
  const fakeFetch = (async () => {
    called = true;
    return new Response(null, { status: 200 });
  }) as typeof fetch;

  const result = await submitCheckoutOrder(
    {
      nombre: 'Carlos Pérez',
      telefono: '351 600 1122',
      email: 'carlos@ejemplo.com',
    },
    'AR',
    {
      appsScriptUrl: '[PEGAR_URL_DE_APPS_SCRIPT]',
      mercadoPagoUrl: '[PEGAR_LINK_DE_MERCADO_PAGO]',
      paypalUrl: '[PEGAR_LINK_DE_PAYPAL]',
      fetchImpl: fakeFetch,
    }
  );

  assert.equal(called, false);
  assert.equal(result.ok, true);
  assert.equal(result.dispatchedToAppsScript, false);
  assert.equal(result.hasConfiguredPaymentUrl, false);
  assert.equal(result.paymentUrl, '[PEGAR_LINK_DE_MERCADO_PAGO]');
});
