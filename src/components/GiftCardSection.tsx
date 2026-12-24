import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Globe,
  MapPin,
} from 'lucide-react';
import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_PRICING } from '../data/bookData';
import type { CountryCode } from '../utils/checkout';
import {
  GIFT_DEDICATION_MAX_LENGTH,
  type GiftCardErrors,
  type GiftCardFormValues,
  type GiftCardOrderResult,
  buildGiftCardRedeemUrl,
  generateGiftCardCode,
  hasGiftCardErrors,
  submitGiftCardOrder,
  validateGiftCardForm,
} from '../utils/giftCard';
import { downloadGiftCardPng, generateGiftCardPngBase64 } from '../utils/giftCardPng';

const REDEEM_STEPS = [
  {
    number: '01',
    title: 'Personalizás y abonás tu regalo',
    description:
      'Completás tus datos, el nombre de quien recibe la tarjeta y una dedicatoria opcional, y elegís Mercado Pago o PayPal.',
  },
  {
    number: '02',
    title: 'Recibís la Gift Card en PNG con código único',
    description:
      'Al confirmarse el pago, te llega la tarjeta en imagen PNG a tu correo junto con el código único para que la reenvíes por WhatsApp justo el día que quieras.',
  },
  {
    number: '03',
    title: 'Canje automático las 24 horas en «Tengo una Gift Card»',
    description:
      'Quien recibe el regalo entra al enlace «Tengo una Gift Card», ingresa su código y su correo, y recibe el libro en PDF al instante (válido para un solo uso).',
  },
] as const;

export function GiftCardSection() {
  const [values, setValues] = useState<GiftCardFormValues>({
    nombre: '',
    telefono: '',
    email: '',
    destinatario: '',
    dedicatoria: '',
    tema: 'hueso',
  });
  const [errors, setErrors] = useState<GiftCardErrors>({});
  const [submittingCountry, setSubmittingCountry] = useState<CountryCode | null>(null);
  const [confirmation, setConfirmation] = useState<GiftCardOrderResult | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copiedRedeemLink, setCopiedRedeemLink] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const destinatarioRef = useRef<HTMLInputElement>(null);
  const dedicatoriaRef = useRef<HTMLTextAreaElement>(null);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const handleFieldChange = <K extends keyof GiftCardFormValues>(
    field: K,
    nextValue: GiftCardFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (field in errors && errors[field as keyof GiftCardErrors]) {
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

  const handleGiftPurchase = async (pais: CountryCode) => {
    const validationErrors = validateGiftCardForm(values);
    if (hasGiftCardErrors(validationErrors)) {
      setErrors(validationErrors);
      if (validationErrors.destinatario) {
        destinatarioRef.current?.focus();
      } else if (validationErrors.dedicatoria) {
        dedicatoriaRef.current?.focus();
      } else if (validationErrors.nombre) {
        nombreRef.current?.focus();
      } else if (validationErrors.telefono) {
        telefonoRef.current?.focus();
      } else if (validationErrors.email) {
        emailRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setSubmittingCountry(pais);

    const codigoRegalo = generateGiftCardCode();
    const linkCanje =
      typeof window !== 'undefined'
        ? buildGiftCardRedeemUrl(window.location.origin, window.location.pathname)
        : undefined;
    const pngBase64 = await generateGiftCardPngBase64({
      destinatario: values.destinatario,
      remitente: values.nombre,
      dedicatoria: values.dedicatoria,
      codigoRegalo,
      tema: values.tema,
    });

    const result = await submitGiftCardOrder(values, pais, {
      codigoRegalo,
      pngBase64,
      linkCanje,
    });
    setSubmittingCountry(null);
    setConfirmation(result);

    if (result.hasConfiguredPaymentUrl) {
      redirectTimerRef.current = window.setTimeout(() => {
        triggerSafeExternalNavigation(result.paymentUrl);
      }, 900);
    }
  };

  const handleEditGiftAgain = () => {
    if (redirectTimerRef.current !== null) {
      window.clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
    setConfirmation(null);
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      const payload = confirmation?.payload;
      await downloadGiftCardPng({
        destinatario: payload ? payload.destinatario : values.destinatario,
        remitente: payload ? payload.nombre : values.nombre,
        dedicatoria: payload ? payload.dedicatoria : values.dedicatoria,
        codigoRegalo: payload ? payload.codigoRegalo : 'PCP-MUESTRA',
        tema: payload ? payload.tema : values.tema,
      });
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleCopyRedeemLink = async () => {
    const url =
      typeof window !== 'undefined'
        ? buildGiftCardRedeemUrl(window.location.origin, window.location.pathname)
        : '#tengo-gift-card';
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedRedeemLink(true);
      window.setTimeout(() => setCopiedRedeemLink(false), 2500);
    } catch {
      setCopiedRedeemLink(false);
    }
  };

  return (
    <section
      id="regalar"
      aria-labelledby="giftcard-heading"
      className="scroll-mt-16 border-t border-[#DFD9CC] bg-[#EDE9DF] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        {/* Encabezado sereno de la sección */}
        <div className="max-w-2xl text-left">
          <p className="text-xs font-semibold tracking-wide text-[#B34714] mb-3">
            Gift Card digital · Canje automático
          </p>
          <h2
            id="giftcard-heading"
            className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B] text-balance"
          >
            Regalá una pausa de lectura, regalá un libro
          </h2>
          <p className="mt-4 text-base leading-[1.75] text-[#3F3D3A]">
            Comprá una Gift Card personalizada en imagen PNG para enviar por WhatsApp en el
            momento justo. Quien la recibe entra a «Tengo una Gift Card», ingresa su código
            único y recibe el libro en PDF automáticamente en su correo.
          </p>
          <p className="mt-3 text-sm font-semibold text-[#2B2B2B] tabular-nums">
            <span>Valor de la Gift Card: {BOOK_PRICING.ar}</span>
            <span aria-hidden="true" className="mx-2 font-normal text-[#8E8A84]">
              ·
            </span>
            <span>{BOOK_PRICING.usd}</span>
          </p>
          <p className="mt-2 text-sm text-[#4A4845]">
            ¿Ya recibiste un código de regalo?{' '}
            <a
              href="#tengo-gift-card"
              className="font-medium text-[#B34714] underline underline-offset-4 transition-colors duration-150 hover:text-[#DE6429] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429] rounded"
            >
              Ir a Tengo una Gift Card
            </a>
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
          {/* Columna izquierda: Pieza editorial de campaña + pasos */}
          <div className="lg:col-span-6 space-y-10 text-left">
            <figure className="overflow-hidden rounded-lg border border-[#DCD6C8] bg-[#3B1906] shadow-[0_14px_40px_rgba(43,43,43,0.1)]">
              <picture className="block w-full">
                <source
                  media="(min-width: 640px)"
                  srcSet={CHECKOUT_CONFIG.media.giftPromoDesktop}
                />
                <img
                  src={CHECKOUT_CONFIG.media.giftPromoMobile}
                  alt="Gift Card digital de Palabra contra Palabra: Regalá una pausa de lectura, regalá un libro. Edición digital A4 lista para pantalla o imprimir — AR $18.000"
                  loading="lazy"
                  className="block h-auto w-full"
                />
              </picture>
            </figure>

            {/* Cómo funciona el regalo y canje automático */}
            <div className="border-t border-[#D9D3C5] pt-8">
              <h3 className="text-base font-semibold text-[#2B2B2B]">
                Cómo funciona la Gift Card automática
              </h3>
              <ol className="mt-5 space-y-5">
                {REDEEM_STEPS.map((step) => (
                  <li key={step.number} className="flex items-start gap-4">
                    <span className="text-xs font-semibold text-[#B34714] tabular-nums pt-1 shrink-0">
                      {step.number}
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-sm font-semibold text-[#2B2B2B]">
                        {step.title}
                      </h4>
                      <p className="text-sm leading-relaxed text-[#3F3D3A]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Columna derecha: Formulario dedicado a comprar una Gift Card */}
          <div className="lg:col-span-6">
            <div className="rounded-lg border border-[#DCD6C8] bg-white p-7 sm:p-10 text-left shadow-[0_8px_30px_rgba(43,43,43,0.04)]">
              {confirmation ? (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="gift-order-confirmation"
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
                        Registramos tu Gift Card para{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.destinatario}
                        </span>{' '}
                        con el código único{' '}
                        <span className="font-semibold text-[#C5521B] tabular-nums">
                          {confirmation.payload.codigoRegalo}
                        </span>
                        . Una vez acreditado el pago por{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.pais === 'AR'
                            ? 'Mercado Pago (Pesos argentinos)'
                            : 'PayPal (Dólares)'}
                        </span>
                        , te enviaremos tu tarjeta PNG a{' '}
                        <span className="font-medium text-[#2B2B2B]">
                          {confirmation.payload.email}
                        </span>{' '}
                        para que la entregues por WhatsApp junto con el enlace de canje.
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-[#E5E2DA] pt-6 flex flex-wrap items-center gap-3">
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
                      onClick={handleDownloadPng}
                      disabled={downloadingPng}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E5E2DA] bg-[#FAF9F7] px-4 py-2.5 text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#CFCBC2] disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                    >
                      <Download className="h-4 w-4 text-[#C5521B]" aria-hidden="true" />
                      <span>Descargar tarjeta PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyRedeemLink}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#E5E2DA] bg-[#FAF9F7] px-4 py-2.5 text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#CFCBC2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                    >
                      {copiedRedeemLink ? (
                        <>
                          <Check className="h-4 w-4 text-[#C5521B]" aria-hidden="true" />
                          <span>Link de canje copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 text-[#C5521B]" aria-hidden="true" />
                          <span>Copiar link de canje</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleEditGiftAgain}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-[#E5E2DA] bg-[#F7F6F3] px-4 py-2.5 text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#CFCBC2] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                    >
                      Editar o crear otro regalo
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
                      Armá tu Gift Card para regalar
                    </h3>
                    <p className="mt-1 text-sm text-[#5C5A56]">
                      Personalizá la tarjeta y elegí el medio de pago. Al acreditarse, recibís
                      la Gift Card PNG y el código único en tu correo.
                    </p>
                  </div>

                  {/* Personalización de la tarjeta */}
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="gift-destinatario"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Nombre de quien recibe el regalo
                      </label>
                      <input
                        ref={destinatarioRef}
                        id="gift-destinatario"
                        name="destinatario"
                        type="text"
                        required
                        value={values.destinatario}
                        onChange={(e) => handleFieldChange('destinatario', e.target.value)}
                        aria-invalid={Boolean(errors.destinatario)}
                        aria-describedby={
                          errors.destinatario ? 'error-gift-destinatario' : undefined
                        }
                        placeholder="Ej. Sofía Morales"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.destinatario
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.destinatario && (
                        <p
                          id="error-gift-destinatario"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.destinatario}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="gift-dedicatoria"
                          className="block text-sm font-medium text-[#2B2B2B]"
                        >
                          Dedicatoria breve (opcional)
                        </label>
                        <span className="text-xs text-[#5C5A56] tabular-nums">
                          {values.dedicatoria.length}/{GIFT_DEDICATION_MAX_LENGTH}
                        </span>
                      </div>
                      <textarea
                        ref={dedicatoriaRef}
                        id="gift-dedicatoria"
                        name="dedicatoria"
                        rows={2}
                        maxLength={GIFT_DEDICATION_MAX_LENGTH}
                        value={values.dedicatoria}
                        onChange={(e) => handleFieldChange('dedicatoria', e.target.value)}
                        aria-invalid={Boolean(errors.dedicatoria)}
                        aria-describedby={
                          errors.dedicatoria ? 'error-gift-dedicatoria' : undefined
                        }
                        placeholder="Ej. Que estas páginas te acompañen con paz y claridad."
                        className={`block w-full rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 resize-none ${
                          errors.dedicatoria
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.dedicatoria && (
                        <p
                          id="error-gift-dedicatoria"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.dedicatoria}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Datos de quien compra el regalo */}
                  <div className="space-y-4 border-t border-[#E5E2DA] pt-5">
                    <p className="text-xs font-semibold tracking-wide text-[#5C5A56]">
                      Tus datos (para enviarte la Gift Card PNG y el código único)
                    </p>

                    <div>
                      <label
                        htmlFor="gift-nombre"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Tu nombre y apellido
                      </label>
                      <input
                        ref={nombreRef}
                        id="gift-nombre"
                        name="giftNombre"
                        type="text"
                        autoComplete="name"
                        required
                        value={values.nombre}
                        onChange={(e) => handleFieldChange('nombre', e.target.value)}
                        aria-invalid={Boolean(errors.nombre)}
                        aria-describedby={errors.nombre ? 'error-gift-nombre' : undefined}
                        placeholder="Ej. Martín Ríos"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.nombre
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.nombre && (
                        <p
                          id="error-gift-nombre"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.nombre}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="gift-telefono"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Tu teléfono / WhatsApp
                      </label>
                      <input
                        ref={telefonoRef}
                        id="gift-telefono"
                        name="giftTelefono"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={values.telefono}
                        onChange={(e) => handleFieldChange('telefono', e.target.value)}
                        aria-invalid={Boolean(errors.telefono)}
                        aria-describedby={
                          errors.telefono ? 'error-gift-telefono' : undefined
                        }
                        placeholder="Ej. +54 9 351 555 1234"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.telefono
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      {errors.telefono && (
                        <p
                          id="error-gift-telefono"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.telefono}</span>
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="gift-email"
                        className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                      >
                        Tu correo electrónico
                      </label>
                      <input
                        ref={emailRef}
                        id="gift-email"
                        name="giftEmail"
                        type="email"
                        autoComplete="email"
                        required
                        value={values.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? 'error-gift-email' : undefined}
                        placeholder="Ej. nombre@correo.com"
                        className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                          errors.email
                            ? 'border-[#B93815] focus:border-[#B93815]'
                            : 'border-[#DDD9D0] focus:border-[#DE6429]'
                        }`}
                      />
                      <p className="mt-1.5 text-xs text-[#5C5A56]">
                        Ahí recibirás el mail con la Gift Card PNG y el código único cuando se
                        confirme el pago.
                      </p>
                      {errors.email && (
                        <p
                          id="error-gift-email"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Botones de pago para Gift Card */}
                  <div className="pt-4 border-t border-[#E5E2DA]">
                    <p className="text-sm font-medium text-[#2B2B2B] mb-3.5">
                      Elegí tu ubicación y moneda para pagar la Gift Card
                    </p>
                    <div className="flex flex-col gap-3">
                      <button
                        type="button"
                        disabled={submittingCountry !== null}
                        onClick={() => handleGiftPurchase('AR')}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md bg-[#C5521B] px-5 py-3.5 text-left text-sm sm:text-base font-medium text-white transition-colors duration-150 hover:bg-[#DE6429] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                      >
                        <span className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="tabular-nums">
                            {submittingCountry === 'AR'
                              ? 'Preparando Gift Card...'
                              : `Argentina — ${BOOK_PRICING.ar} (Mercado Pago)`}
                          </span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        disabled={submittingCountry !== null}
                        onClick={() => handleGiftPurchase('INT')}
                        className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md bg-[#2B2B2B] px-5 py-3.5 text-left text-sm sm:text-base font-medium text-white transition-colors duration-150 hover:bg-[#3F3E3B] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                      >
                        <span className="flex items-center gap-2.5">
                          <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="tabular-nums">
                            {submittingCountry === 'INT'
                              ? 'Preparando Gift Card...'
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
