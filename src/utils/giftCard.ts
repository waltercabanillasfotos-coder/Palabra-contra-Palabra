import { CHECKOUT_CONFIG } from '../config/checkout';
import {
  type CountryCode,
  getPaymentGatewayUrl,
  isConfiguredExternalUrl,
  validateCheckoutForm,
} from './checkout';

export type GiftCardTheme = 'hueso' | 'carbon';

export const GIFT_DEDICATION_MAX_LENGTH = 140;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GIFT_CODE_PATTERN = /^PCP-[A-Z0-9]{4,8}$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface GiftCardFormValues {
  nombre: string;
  telefono: string;
  email: string;
  destinatario: string;
  dedicatoria: string;
  tema: GiftCardTheme;
}

export interface GiftCardErrors {
  nombre?: string;
  telefono?: string;
  email?: string;
  destinatario?: string;
  dedicatoria?: string;
}

export interface GiftCardPayload {
  tipo: 'regalo';
  nombre: string;
  telefono: string;
  email: string;
  destinatario: string;
  dedicatoria: string;
  tema: GiftCardTheme;
  codigoRegalo: string;
  pais: CountryCode;
}

export interface GiftCardOrderResult {
  ok: true;
  payload: GiftCardPayload;
  paymentUrl: string;
  hasConfiguredPaymentUrl: boolean;
  dispatchedToAppsScript: boolean;
}

export interface GiftCardRedeemValues {
  codigoRegalo: string;
  emailDestinatario: string;
}

export interface GiftCardRedeemErrors {
  codigoRegalo?: string;
  emailDestinatario?: string;
}

export interface GiftCardRedeemResult {
  ok: boolean;
  status: 'redeemed' | 'submitted_unverified' | 'error';
  message: string;
  codigoRegalo: string;
  emailDestinatario: string;
  remitente?: string;
}

export function validateGiftCardForm(values: GiftCardFormValues): GiftCardErrors {
  const baseErrors = validateCheckoutForm({
    nombre: values.nombre,
    telefono: values.telefono,
    email: values.email,
  });

  const errors: GiftCardErrors = { ...baseErrors };
  const destinatario = values.destinatario.trim();
  const dedicatoria = values.dedicatoria.trim();

  if (!destinatario) {
    errors.destinatario = 'Ingresá el nombre de quien recibe el regalo.';
  } else if (destinatario.length < 2) {
    errors.destinatario = 'Ingresá un nombre válido para el agasajado.';
  }

  if (dedicatoria.length > GIFT_DEDICATION_MAX_LENGTH) {
    errors.dedicatoria = `La dedicatoria puede tener hasta ${GIFT_DEDICATION_MAX_LENGTH} caracteres.`;
  }

  return errors;
}

export function hasGiftCardErrors(errors: GiftCardErrors): boolean {
  return Boolean(
    errors.nombre ||
      errors.telefono ||
      errors.email ||
      errors.destinatario ||
      errors.dedicatoria
  );
}

export const GIFT_CARD_REDEEM_HASH = '#tengo-gift-card';

export function buildGiftCardRedeemUrl(origin?: string, pathname = '/'): string {
  const cleanOrigin = (origin || '').trim().replace(/\/+$/, '');
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  if (!cleanOrigin) return GIFT_CARD_REDEEM_HASH;
  return `${cleanOrigin}${cleanPath === '/' ? '/' : cleanPath}${GIFT_CARD_REDEEM_HASH}`;
}

export function normalizeGiftCardCode(rawCode: string): string {
  return rawCode.trim().toUpperCase().replace(/\s+/g, '');
}

export function validateGiftCardRedemption(
  values: GiftCardRedeemValues
): GiftCardRedeemErrors {
  const errors: GiftCardRedeemErrors = {};
  const code = normalizeGiftCardCode(values.codigoRegalo);
  const email = values.emailDestinatario.trim();

  if (!code) {
    errors.codigoRegalo = 'Ingresá el código que figura en tu Gift Card.';
  } else if (!GIFT_CODE_PATTERN.test(code)) {
    errors.codigoRegalo = 'El código debe tener el formato PCP-XXXX (ej. PCP-8472).';
  }

  if (!email) {
    errors.emailDestinatario = 'Ingresá el correo donde querés recibir el libro en PDF.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.emailDestinatario = 'Ingresá un correo electrónico válido.';
  }

  return errors;
}

export function hasGiftCardRedeemErrors(errors: GiftCardRedeemErrors): boolean {
  return Boolean(errors.codigoRegalo || errors.emailDestinatario);
}

export function generateGiftCardCode(randomSource: () => number = Math.random): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    const index = Math.floor(randomSource() * CODE_ALPHABET.length) % CODE_ALPHABET.length;
    suffix += CODE_ALPHABET[index];
  }
  return `PCP-${suffix}`;
}

export function buildGiftCardPayload(
  values: GiftCardFormValues,
  pais: CountryCode,
  codigoRegalo: string
): GiftCardPayload {
  return {
    tipo: 'regalo',
    nombre: values.nombre.trim(),
    telefono: values.telefono.trim(),
    email: values.email.trim().toLowerCase(),
    destinatario: values.destinatario.trim(),
    dedicatoria: values.dedicatoria.trim(),
    tema: values.tema,
    codigoRegalo: normalizeGiftCardCode(codigoRegalo),
    pais,
  };
}

export async function submitGiftCardOrder(
  values: GiftCardFormValues,
  pais: CountryCode,
  options?: {
    codigoRegalo?: string;
    pngBase64?: string;
    linkCanje?: string;
    appsScriptUrl?: string;
    mercadoPagoUrl?: string;
    paypalUrl?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<GiftCardOrderResult> {
  const codigoRegalo = options?.codigoRegalo ?? generateGiftCardCode();
  const payload = buildGiftCardPayload(values, pais, codigoRegalo);
  const appsScriptUrl = options?.appsScriptUrl ?? CHECKOUT_CONFIG.appsScriptUrl;
  const paymentUrl = getPaymentGatewayUrl(pais, {
    ar: options?.mercadoPagoUrl ?? CHECKOUT_CONFIG.mercadoPagoUrl,
    int: options?.paypalUrl ?? CHECKOUT_CONFIG.paypalUrl,
  });
  const fetchFn = options?.fetchImpl ?? fetch;

  let dispatchedToAppsScript = false;

  if (isConfiguredExternalUrl(appsScriptUrl)) {
    try {
      const wirePayload: Record<string, unknown> = { ...payload };
      if (options?.pngBase64) {
        wirePayload.pngBase64 = options.pngBase64;
      }
      if (options?.linkCanje) {
        wirePayload.linkCanje = options.linkCanje;
      }
      await fetchFn(appsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(wirePayload),
      });
      dispatchedToAppsScript = true;
    } catch {
      dispatchedToAppsScript = false;
    }
  }

  return {
    ok: true,
    payload,
    paymentUrl,
    hasConfiguredPaymentUrl: isConfiguredExternalUrl(paymentUrl),
    dispatchedToAppsScript,
  };
}

export async function redeemGiftCard(
  values: GiftCardRedeemValues,
  options?: {
    appsScriptUrl?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<GiftCardRedeemResult> {
  const codigoRegalo = normalizeGiftCardCode(values.codigoRegalo);
  const emailDestinatario = values.emailDestinatario.trim().toLowerCase();
  const appsScriptUrl = options?.appsScriptUrl ?? CHECKOUT_CONFIG.appsScriptUrl;
  const fetchFn = options?.fetchImpl ?? fetch;

  if (!isConfiguredExternalUrl(appsScriptUrl)) {
    return {
      ok: false,
      status: 'error',
      message: 'El sistema de canje automático todavía no está configurado.',
      codigoRegalo,
      emailDestinatario,
    };
  }

  const body = JSON.stringify({
    action: 'canjear_giftcard',
    codigoRegalo,
    emailDestinatario,
  });

  try {
    const response = await fetchFn(appsScriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });

    const text = await response.text();
    const parsed = JSON.parse(text) as {
      ok?: boolean;
      error?: string;
      message?: string;
      remitente?: string;
    };

    if (parsed.ok) {
      return {
        ok: true,
        status: 'redeemed',
        message:
          parsed.message ||
          `¡Listo! Ya enviamos tu copia de «Palabra contra Palabra» en PDF a ${emailDestinatario}.`,
        codigoRegalo,
        emailDestinatario,
        remitente: parsed.remitente,
      };
    }

    return {
      ok: false,
      status: 'error',
      message:
        parsed.error ||
        'No pudimos validar ese código. Verificá que esté bien escrito y no haya sido canjeado antes.',
      codigoRegalo,
      emailDestinatario,
    };
  } catch {
    // Fallback resiliente si el navegador bloquea la lectura CORS de la redirección de Apps Script
    try {
      await fetchFn(appsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body,
      });
      return {
        ok: true,
        status: 'submitted_unverified',
        message: `Recibimos tu solicitud de canje para el código ${codigoRegalo}. Si es válido y aún no fue utilizado, recibirás el libro en PDF en ${emailDestinatario} en unos instantes.`,
        codigoRegalo,
        emailDestinatario,
      };
    } catch {
      return {
        ok: false,
        status: 'error',
        message: 'No pudimos conectar con el servidor en este momento. Intentá nuevamente en unos segundos.',
        codigoRegalo,
        emailDestinatario,
      };
    }
  }
}
