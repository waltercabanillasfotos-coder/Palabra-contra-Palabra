import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUpRight, CheckCircle2, Globe, MapPin } from 'lucide-react';
import {
  type CheckoutErrors,
  type CheckoutFormValues,
  type CheckoutResult,
  type CountryCode,
  hasValidationErrors,
  submitCheckoutOrder,
  validateCheckoutForm,
} from '../utils/checkout';
import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_METADATA, BOOK_PRICING } from '../data/bookData';

export function CheckoutSection() {
  const [coverFailed, setCoverFailed] = useState(false);
  const [values, setValues] = useState<CheckoutFormValues>({
    nombre: '',
    telefono: '',
    email: '',
  });
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submittingCountry, setSubmittingCountry] = useState<CountryCode | null>(null);
  const [confirmation, setConfirmation] = useState<CheckoutResult | null>(null);

  const nombreInputRef = useRef<HTMLInputElement>(null);
  const telefonoInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleFieldChange = (field: keyof CheckoutFormValues, nextValue: string) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const triggerSafeExternalNavigation = (url: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePurchase = async (pais: CountryCode) => {
    const validationErrors = validateCheckoutForm(values);
    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      if (validationErrors.nombre) {
        nombreInputRef.current?.focus();
      } else if (validationErrors.telefono) {
        telefonoInputRef.current?.focus();
      } else if (validationErrors.email) {
        emailInputRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setSubmittingCountry(pais);

    const result = await submitCheckoutOrder(values, pais);
    setSubmittingCountry(null);
    setConfirmation(result);

    if (result.hasConfiguredPaymentUrl) {
      redirectTimerRef.current = window.setTimeout(() => {
        triggerSafeExternalNavigation(result.paymentUrl);
      }, 900);
    }
  };

  const handleEditAgain = () => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setConfirmation(null);
  };

  return (
    <section
      id="comprar"
      aria-labelledby="checkout-heading"
      className="scroll-mt-16 border-t border-[#E5E2DA] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Información clara y serena de la compra */}
          <div className="lg:col-span-5 text-left">
            <p className="text-xs font-medium tracking-wide text-[#C5521B] mb-3">
              Compra directa
            </p>
            <h2
              id="checkout-heading"
              className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B] text-balance"
            >
              Adquirí tu ejemplar digital
            </h2>
            <p className="mt-4 text-base leading-[1.75] text-[#4A4845] max-w-[46ch]">
              Dejanos tus datos para enviarte tu copia de{' '}
              <span className="font-medium text-[#2B2B2B]">{BOOK_METADATA.title}</span> y
              elegí el medio de pago según tu ubicación.
            </p>

            <dl className="mt-8 space-y-4 border-t border-[#E5E2DA] pt-6 text-sm">
              <div className="flex flex-col gap-1">
                <dt className="font-semibold text-[#2B2B2B]">Qué recibís</dt>
                <dd className="text-[#4A4845] leading-relaxed">
                  Edición digital completa en PDF formato A4 (100 mensajes, espacio Mis
                  notas e índices de citas), lista para leer en pantalla o imprimir en
                  blanco y negro.
                </dd>
              </div>
              <div className="flex flex-col gap-1 pt-2">
                <dt className="font-semibold text-[#2B2B2B]">Entrega por correo electrónico</dt>
                <dd className="text-[#4A4845] leading-relaxed">
                  Una vez confirmado tu pago, te enviamos tu copia del libro en PDF
                  directamente a la casilla de correo electrónico que ingreses en el
                  formulario.
                </dd>
              </div>
              <div className="flex flex-col gap-1 pt-2">
                <dt className="font-semibold text-[#2B2B2B]">Valor y medios de pago</dt>
                <dd className="text-[#4A4845] leading-relaxed tabular-nums">
                  <span className="font-semibold text-[#2B2B2B]">{BOOK_PRICING.ar}</span> desde
                  Argentina (Mercado Pago) ·{' '}
                  <span className="font-semibold text-[#2B2B2B]">{BOOK_PRICING.usd}</span> desde
                  el exterior (PayPal).
                </dd>
              </div>
            </dl>

            {!coverFailed && (
              <figure className="mt-8 flex items-center gap-5 border-t border-[#E5E2DA] pt-7">
                <img
                  src={CHECKOUT_CONFIG.media.standingBook}
                  alt="Maqueta del libro Palabra contra Palabra de Walter Cabanillas"
                  referrerPolicy="no-referrer"
                  onError={() => setCoverFailed(true)}
                  className="w-28 sm:w-32 shrink-0 aspect-[4/5] rounded-md border border-[#E5E2DA] object-cover object-center bg-[#E8E6E1]"
                />
                <figcaption className="text-xs leading-relaxed text-[#5C5A56] text-left">
                  <span className="block text-sm font-semibold text-[#2B2B2B]">
                    {BOOK_METADATA.title}
                  </span>
                  <span className="mt-1 block">
                    {BOOK_METADATA.author} · {BOOK_METADATA.edition}
                  </span>
                  <span className="mt-0.5 block tabular-nums">
                    ISBN {BOOK_METADATA.isbn}
                  </span>
                </figcaption>
              </figure>
            )}
          </div>

          {/* Formulario y selector de pasarela */}
          <div className="lg:col-span-7">
            <div className="rounded-lg border border-[#E5E2DA] bg-white p-7 sm:p-10 text-left">
              {confirmation ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="space-y-6"
                >
                  <div className="flex items-start gap-3.5">
                    <CheckCircle2
                      className="mt-0.5 h-6 w-6 shrink-0 text-[#C5521B]"
                      aria-hidden="true"
                    />
                    <div className="space-y-2">
                      <h3 className="text-lg sm:text-xl font-semibold text-[#2B2B2B] leading-snug">
                        ¡Gracias! Te estamos redirigiendo a la pasarela segura de pago...
                      </h3>
                      <p className="text-sm leading-relaxed text-[#4A4845]">
                        Registramos tus datos a nombre de{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.nombre}
                        </span>{' '}
                        para el pago por{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.pais === 'AR'
                            ? 'Mercado Pago (Pesos argentinos)'
                            : 'PayPal (Dólares)'}
                        </span>
                        . Una vez acreditado el pago, te enviaremos tu copia del libro en PDF a{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.email}
                        </span>
                        .
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#E5E2DA] pt-6 flex flex-wrap items-center gap-4">
                    {confirmation.hasConfiguredPaymentUrl && (
                      <a
                        href={confirmation.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#C5521B] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#DE6429] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                      >
                        <span>
                          {confirmation.payload.pais === 'AR'
                            ? 'Abrir Mercado Pago'
                            : 'Abrir PayPal'}
                        </span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleEditAgain}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#E5E2DA] bg-[#F7F6F3] px-5 py-2.5 text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#CFCBC2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                    >
                      Editar datos o cambiar medio de pago
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                  }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-semibold text-[#2B2B2B]">
                      Tus datos de entrega
                    </h3>
                    <p className="mt-1 text-sm text-[#5C5A56]">
                      Todos los campos son obligatorios para enviarte tu copia digital.
                    </p>
                  </div>

                  <div className="space-y-5">
                    {/* Nombre y apellido */}
                    <div>
                      <label
                        htmlFor="checkout-nombre"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Nombre y apellido
                      </label>
                      <input
                        ref={nombreInputRef}
                        id="checkout-nombre"
                        name="nombre"
                        type="text"
                        autoComplete="name"
                        required
                        value={values.nombre}
                        onChange={(e) => handleFieldChange('nombre', e.target.value)}
                        aria-invalid={Boolean(errors.nombre)}
                        aria-describedby={errors.nombre ? 'error-nombre' : undefined}
                        placeholder="Ej. María Laura González"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.nombre
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.nombre && (
                        <p
                          id="error-nombre"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.nombre}</span>
                        </p>
                      )}
                    </div>

                    {/* Teléfono / WhatsApp */}
                    <div>
                      <label
                        htmlFor="checkout-telefono"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Teléfono / WhatsApp
                      </label>
                      <input
                        ref={telefonoInputRef}
                        id="checkout-telefono"
                        name="telefono"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={values.telefono}
                        onChange={(e) => handleFieldChange('telefono', e.target.value)}
                        aria-invalid={Boolean(errors.telefono)}
                        aria-describedby={errors.telefono ? 'error-telefono' : undefined}
                        placeholder="Ej. +54 9 351 555 1234"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.telefono
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.telefono && (
                        <p
                          id="error-telefono"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.telefono}</span>
                        </p>
                      )}
                    </div>

                    {/* Correo electrónico */}
                    <div>
                      <label
                        htmlFor="checkout-email"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Correo electrónico
                      </label>
                      <input
                        ref={emailInputRef}
                        id="checkout-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={values.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'error-email' : undefined}
                        placeholder="Ej. nombre@correo.com"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.email
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      <p className="mt-1.5 text-xs text-[#5C5A56]">
                        Verificá que esté bien escrito: ahí recibirás el libro en PDF cuando se confirme el pago.
                      </p>
                      {errors.email && (
                        <p
                          id="error-email"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Selector de ubicación y moneda */}
                  <div className="pt-4 border-t border-[#E5E2DA]">
                    <p className="text-sm font-medium text-[#2B2B2B] mb-3.5">
                      Elegí tu ubicación y moneda para ir al pago
                    </p>
                    <div className="flex flex-col gap-3">
                      <button
                        type="button"
                        disabled={submittingCountry !== null}
                        onClick={() => handlePurchase('AR')}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md bg-[#C5521B] px-5 py-3.5 text-left text-sm sm:text-base font-medium text-white transition-colors duration-150 hover:bg-[#DE6429] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                      >
                        <span className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="tabular-nums">
                            {submittingCountry === 'AR'
                              ? 'Preparando enlace de pago...'
                              : `Argentina — ${BOOK_PRICING.ar} (Mercado Pago)`}
                          </span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={submittingCountry !== null}
                        onClick={() => handlePurchase('INT')}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md bg-[#2B2B2B] px-5 py-3.5 text-left text-sm sm:text-base font-medium text-white transition-colors duration-150 hover:bg-[#3F3E3B] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="tabular-nums">
                            {submittingCountry === 'INT'
                              ? 'Preparando enlace de pago...'
                              : `Exterior — ${BOOK_PRICING.usd} (PayPal)`}
                          </span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
