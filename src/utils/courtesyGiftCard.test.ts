import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCourtesyWhatsAppMessage,
  createCourtesyGiftCard,
  hasCourtesyErrors,
  isCourtesyHash,
  validateCourtesyForm,
} from './courtesyGiftCard.ts';

test('isCourtesyHash matches only the private #cortesia route', () => {
  assert.equal(isCourtesyHash('#cortesia'), true);
  assert.equal(isCourtesyHash('#CORTESIA/'), true);
  assert.equal(isCourtesyHash('#tengo-gift-card'), false);
  assert.equal(isCourtesyHash(''), false);
});

test('validateCourtesyForm requires passcode, sender, and recipient while keeping email optional', () => {
  const emptyErrors = validateCourtesyForm({
    claveAutor: '',
    remitente: '',
    destinatario: '',
    dedicatoria: '',
    email: '',
  });
  assert.equal(hasCourtesyErrors(emptyErrors), true);
  assert.ok(emptyErrors.claveAutor);
  assert.ok(emptyErrors.remitente);
  assert.ok(emptyErrors.destinatario);
  assert.equal(emptyErrors.email, undefined);

  const badEmailErrors = validateCourtesyForm({
    claveAutor: 'mi-clave-secreta',
    remitente: 'Walter Cabanillas',
    destinatario: 'Martín',
    dedicatoria: 'Un abrazo',
    email: 'correo-invalido',
  });
  assert.equal(hasCourtesyErrors(badEmailErrors), true);
  assert.ok(badEmailErrors.email);

  const validWithoutEmail = validateCourtesyForm({
    claveAutor: 'mi-clave-secreta',
    remitente: 'Walter Cabanillas',
    destinatario: 'Martín',
    dedicatoria: 'Un abrazo enorme',
    email: '',
  });
  assert.equal(hasCourtesyErrors(validWithoutEmail), false);
});

test('buildCourtesyWhatsAppMessage includes recipient first name, code, and redeem link', () => {
  const text = buildCourtesyWhatsAppMessage({
    destinatario: 'Agustina Morales',
    codigoRegalo: 'pcp-ab12',
    linkCanje: 'https://palabra-contra-palabra.vercel.app/#tengo-gift-card',
  });
  assert.ok(text.includes('¡Hola Agustina!'));
  assert.ok(text.includes('PCP-AB12'));
  assert.ok(text.includes('https://palabra-contra-palabra.vercel.app/#tengo-gift-card'));
});

test('createCourtesyGiftCard verifies server response and fails closed on wrong passcode or network failure', async () => {
  let capturedBody = '';
  const okFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    capturedBody = String(init?.body ?? '');
    return new Response(
      JSON.stringify({
        ok: true,
        codigoRegalo: 'PCP-C9K2',
        emailEnviado: true,
        message: 'Cortesía creada y enviada.',
      }),
      { status: 200 }
    );
  }) as typeof fetch;

  const success = await createCourtesyGiftCard(
    {
      claveAutor: 'clave-valida',
      remitente: 'Walter Cabanillas',
      destinatario: 'Sofía',
      dedicatoria: 'Con mucho cariño',
      email: 'walter@example.com',
    },
    {
      codigoRegalo: 'PCP-C9K2',
      pngBase64: 'AAA',
      linkCanje: 'https://palabra-contra-palabra.vercel.app/#tengo-gift-card',
      appsScriptUrl: 'https://script.google.com/macros/s/test/exec',
      fetchImpl: okFetch,
    }
  );

  assert.equal(success.ok, true);
  assert.equal(success.codigoRegalo, 'PCP-C9K2');
  assert.equal(success.emailEnviado, true);
  const sent = JSON.parse(capturedBody);
  assert.equal(sent.action, 'crear_cortesia');
  assert.equal(sent.claveAutor, 'clave-valida');
  assert.equal(sent.destinatario, 'Sofía');
  assert.equal(sent.linkCanje, 'https://palabra-contra-palabra.vercel.app/#tengo-gift-card');

  const wrongKeyFetch = (async () =>
    new Response(
      JSON.stringify({ ok: false, error: 'Clave incorrecta.' }),
      { status: 200 }
    )) as typeof fetch;

  const rejected = await createCourtesyGiftCard(
    {
      claveAutor: 'incorrecta',
      remitente: 'Walter Cabanillas',
      destinatario: 'Sofía',
      dedicatoria: '',
      email: '',
    },
    {
      appsScriptUrl: 'https://script.google.com/macros/s/test/exec',
      fetchImpl: wrongKeyFetch,
    }
  );
  assert.equal(rejected.ok, false);
  assert.equal(rejected.message, 'Clave incorrecta.');

  const failingFetch = (async () => {
    throw new Error('offline');
  }) as typeof fetch;

  const failedClosed = await createCourtesyGiftCard(
    {
      claveAutor: 'clave-valida',
      remitente: 'Walter Cabanillas',
      destinatario: 'Sofía',
      dedicatoria: '',
      email: '',
    },
    {
      appsScriptUrl: 'https://script.google.com/macros/s/test/exec',
      fetchImpl: failingFetch,
    }
  );
  assert.equal(failedClosed.ok, false);
});
