import { CHECKOUT_CONFIG } from '../config/checkout';
import { isConfiguredExternalUrl } from './checkout';
import {
  GIFT_DEDICATION_MAX_LENGTH,
  generateGiftCardCode,
  normalizeGiftCardCode,
} from './giftCard';

export const COURTESY_HASH = '#cortesia';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface CourtesyGiftCardFormValues {
  claveAutor: string;
  remitente: string;
  destinatario: string;
  dedicatoria: string;
  email: string;
}

export interface CourtesyGiftCardErrors {
  claveAutor?: string;
  remitente?: string;
  destinatario?: string;
  dedicatoria?: string;
  email?: string;
}

export interface CourtesyGiftCardResult {
  ok: boolean;
  codigoRegalo: string;
  remitente: string;
  destinatario: string;
  dedicatoria: string;
  email: string;
  emailEnviado: boolean;
  message: string;
}

export function isCourtesyHash(rawHash: string): boolean {
  const normalized = (rawHash || '').trim().toLowerCase().replace(/\/+$/, '');
  return normalized === COURTESY_HASH;
}

export function validateCourtesyForm(
  values: CourtesyGiftCardFormValues
): CourtesyGiftCardErrors {
  const errors: CourtesyGiftCardErrors = {};
  const clave = values.claveAutor.trim();
  const remitente = values.remitente.trim();
  const destinatario = values.destinatario.trim();
  const dedicatoria = values.dedicatoria.trim();
  const email = values.email.trim();

  if (!clave) {
    errors.claveAutor = 'Ingresá tu clave personal de autor para habilitar cortesías.';
  }

  if (!remitente || remitente.length < 2) {
    errors.remitente = 'Ingresá el nombre que figurará en «De:».';
  }

  if (!destinatario || destinatario.length < 2) {
    errors.destinatario = 'Ingresá el nombre de tu amigo o agasajado.';
  }

  if (dedicatoria.length > GIFT_DEDICATION_MAX_LENGTH) {
    errors.dedicatoria = `La dedicatoria puede tener hasta ${GIFT_DEDICATION_MAX_LENGTH} caracteres.`;
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = 'Ingresá un correo válido o dejá este campo vacío.';
  }

  return errors;
}

export function hasCourtesyErrors(errors: CourtesyGiftCardErrors): boolean {
  return Boolean(
    errors.claveAutor ||
      errors.remitente ||
      errors.destinatario ||
      errors.dedicatoria ||
      errors.email
  );
}

export function buildCourtesyWhatsAppMessage(params: {
  destinatario: string;
  codigoRegalo: string;
  linkCanje: string;
}): string {
  const primerNombre = params.destinatario.trim().split(/\s+/)[0] || 'amigo';
  const code = normalizeGiftCardCode(params.codigoRegalo);
  const link = params.linkCanje.trim();

  return [
    `¡Hola ${primerNombre}! Te regalo una copia digital de mi libro «Palabra contra Palabra».`,
    '',
    `Tu código único de Gift Card es: ${code}`,
    link ? `Entrá acá, poné ese código y tu correo para recibir el PDF al instante: ${link}` : '',
    '',
    '¡Un abrazo!',
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n')
    .trim();
}

export async function createCourtesyGiftCard(
  values: CourtesyGiftCardFormValues,
  options?: {
    codigoRegalo?: string;
    pngBase64?: string;
    linkCanje?: string;
    appsScriptUrl?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<CourtesyGiftCardResult> {
  const codigoRegalo = normalizeGiftCardCode(options?.codigoRegalo ?? generateGiftCardCode());
  const remitente = values.remitente.trim();
  const destinatario = values.destinatario.trim();
  const dedicatoria = values.dedicatoria.trim();
  const email = values.email.trim().toLowerCase();
  const appsScriptUrl = options?.appsScriptUrl ?? CHECKOUT_CONFIG.appsScriptUrl;
  const fetchFn = options?.fetchImpl ?? fetch;

  if (!isConfiguredExternalUrl(appsScriptUrl)) {
    return {
      ok: false,
      codigoRegalo,
      remitente,
      destinatario,
      dedicatoria,
      email,
      emailEnviado: false,
      message: 'El sistema todavía no está conectado con tu Google Apps Script.',
    };
  }

  const wirePayload: Record<string, unknown> = {
    action: 'crear_cortesia',
    claveAutor: values.claveAutor.trim(),
    nombre: remitente,
    destinatario,
    dedicatoria,
    email,
    codigoRegalo,
  };

  if (options?.pngBase64) {
    wirePayload.pngBase64 = options.pngBase64;
  }
  if (options?.linkCanje) {
    wirePayload.linkCanje = options.linkCanje;
  }

  try {
    const response = await fetchFn(appsScriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(wirePayload),
    });

    const text = await response.text();
    const parsed = JSON.parse(text) as {
      ok?: boolean;
      codigoRegalo?: string;
      emailEnviado?: boolean;
      message?: string;
      error?: string;
    };

    if (parsed.ok) {
      const confirmedCode = parsed.codigoRegalo
        ? normalizeGiftCardCode(parsed.codigoRegalo)
        : codigoRegalo;
      return {
        ok: true,
        codigoRegalo: confirmedCode,
        remitente,
        destinatario,
        dedicatoria,
        email,
        emailEnviado: Boolean(parsed.emailEnviado),
        message:
          parsed.message ||
          `¡Listo! La Gift Card de cortesía ${confirmedCode} ya quedó activa y lista para canjear.`,
      };
    }

    return {
      ok: false,
      codigoRegalo,
      remitente,
      destinatario,
      dedicatoria,
      email,
      emailEnviado: false,
      message:
        parsed.error || 'No pudimos validar tu clave de autor. Revisala e intentá nuevamente.',
    };
  } catch {
    return {
      ok: false,
      codigoRegalo,
      remitente,
      destinatario,
      dedicatoria,
      email,
      emailEnviado: false,
      message:
        'No pudimos confirmar la creación con tu planilla de Google. Revisá tu conexión y volvé a intentar.',
    };
  }
}
