import { CHECKOUT_CONFIG } from '../config/checkout';

export type CountryCode = 'AR' | 'INT';

export interface CheckoutFormValues {
  nombre: string;
  telefono: string;
  email: string;
}

export interface CheckoutErrors {
  nombre?: string;
  telefono?: string;
  email?: string;
}

export interface CheckoutPayload {
  nombre: string;
  telefono: string;
  email: string;
  pais: CountryCode;
}

export interface CheckoutResult {
  ok: true;
  payload: CheckoutPayload;
  paymentUrl: string;
  hasConfiguredPaymentUrl: boolean;
  dispatchedToAppsScript: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^[+\d\s().-]+$/;

export function validateCheckoutForm(values: CheckoutFormValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const nombre = values.nombre.trim();
  const telefono = values.telefono.trim();
  const email = values.email.trim();

  if (!nombre) {
    errors.nombre = 'Ingresá tu nombre y apellido.';
  } else if (nombre.length < 2) {
    errors.nombre = 'Ingresá un nombre válido.';
  }

  if (!telefono) {
    errors.telefono = 'Ingresá tu teléfono o WhatsApp.';
  } else {
    const digitsOnly = telefono.replace(/\D/g, '');
    if (!PHONE_ALLOWED_PATTERN.test(telefono) || digitsOnly.length < 6) {
      errors.telefono = 'Ingresá un número de teléfono o WhatsApp válido.';
    }
  }

  if (!email) {
    errors.email = 'Ingresá tu correo electrónico.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Ingresá un correo electrónico válido.';
  }

  return errors;
}

export function hasValidationErrors(errors: CheckoutErrors): boolean {
  return Boolean(errors.nombre || errors.telefono || errors.email);
}

export function buildCheckoutPayload(
  values: CheckoutFormValues,
  pais: CountryCode
): CheckoutPayload {
  return {
    nombre: values.nombre.trim(),
    telefono: values.telefono.trim(),
    email: values.email.trim().toLowerCase(),
    pais,
  };
}

export function isConfiguredExternalUrl(url: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(url.trim());
}

export function getPaymentGatewayUrl(
  pais: CountryCode,
  urls: { ar: string; int: string } = {
    ar: CHECKOUT_CONFIG.mercadoPagoUrl,
    int: CHECKOUT_CONFIG.paypalUrl,
  }
): string {
  return pais === 'AR' ? urls.ar : urls.int;
}

export async function submitCheckoutOrder(
  values: CheckoutFormValues,
  pais: CountryCode,
  options?: {
    appsScriptUrl?: string;
    mercadoPagoUrl?: string;
    paypalUrl?: string;
    fetchImpl?: typeof fetch;
  }
): Promise<CheckoutResult> {
  const payload = buildCheckoutPayload(values, pais);
  const appsScriptUrl = options?.appsScriptUrl ?? CHECKOUT_CONFIG.appsScriptUrl;
  const paymentUrl = getPaymentGatewayUrl(pais, {
    ar: options?.mercadoPagoUrl ?? CHECKOUT_CONFIG.mercadoPagoUrl,
    int: options?.paypalUrl ?? CHECKOUT_CONFIG.paypalUrl,
  });
  const fetchFn = options?.fetchImpl ?? fetch;

  let dispatchedToAppsScript = false;

  if (isConfiguredExternalUrl(appsScriptUrl)) {
    try {
      await fetchFn(appsScriptUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });
      dispatchedToAppsScript = true;
    } catch {
      // Con mode: 'no-cors' o fallos transitorios de red, priorizamos no bloquear el acceso al pago.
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
