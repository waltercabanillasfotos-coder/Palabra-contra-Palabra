import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Plus,
} from 'lucide-react';
import { BOOK_METADATA } from '../data/bookData';
import {
  type CourtesyGiftCardErrors,
  type CourtesyGiftCardFormValues,
  type CourtesyGiftCardResult,
  buildCourtesyWhatsAppMessage,
  createCourtesyGiftCard,
  hasCourtesyErrors,
  validateCourtesyForm,
} from '../utils/courtesyGiftCard';
import {
  GIFT_DEDICATION_MAX_LENGTH,
  buildGiftCardRedeemUrl,
  generateGiftCardCode,
} from '../utils/giftCard';
import {
  downloadGiftCardPng,
  generateGiftCardPngBase64,
  renderGiftCardPngDataUrl,
} from '../utils/giftCardPng';

interface CourtesyGiftCardPageProps {
  onExit: () => void;
}

export function CourtesyGiftCardPage({ onExit }: CourtesyGiftCardPageProps) {
  const [values, setValues] = useState<CourtesyGiftCardFormValues>({
    claveAutor: '',
    remitente: BOOK_METADATA.author,
    destinatario: '',
    dedicatoria: '',
    email: '',
  });
  const [showPasscode, setShowPasscode] = useState(false);
  const [errors, setErrors] = useState<CourtesyGiftCardErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<CourtesyGiftCardResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const claveRef = useRef<HTMLInputElement>(null);
  const remitenteRef = useRef<HTMLInputElement>(null);
  const destinatarioRef = useRef<HTMLInputElement>(null);
  const dedicatoriaRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const redeemUrl =
    typeof window !== 'undefined'
      ? buildGiftCardRedeemUrl(window.location.origin, window.location.pathname)
      : '#tengo-gift-card';

  const handleFieldChange = <K extends keyof CourtesyGiftCardFormValues>(
    field: K,
    nextValue: CourtesyGiftCardFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleExit = () => {
    setValues({
      claveAutor: '',
      remitente: BOOK_METADATA.author,
      destinatario: '',
      dedicatoria: '',
      email: '',
    });
    setCreated(null);
    setPreviewUrl(null);
    onExit();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateCourtesyForm(values);
    if (hasCourtesyErrors(validationErrors)) {
      setErrors(validationErrors);
      if (validationErrors.claveAutor) {
        claveRef.current?.focus();
      } else if (validationErrors.remitente) {
        remitenteRef.current?.focus();
      } else if (validationErrors.destinatario) {
        destinatarioRef.current?.focus();
      } else if (validationErrors.dedicatoria) {
        dedicatoriaRef.current?.focus();
      } else if (validationErrors.email) {
        emailRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);

    try {
      const codigoRegalo = generateGiftCardCode();
      const wantsEmail = values.email.trim().length > 0;
      const pngBase64 = wantsEmail
        ? await generateGiftCardPngBase64({
            destinatario: values.destinatario,
            remitente: values.remitente,
            dedicatoria: values.dedicatoria,
            codigoRegalo,
            tema: 'hueso',
          })
        : undefined;

      const result = await createCourtesyGiftCard(values, {
        codigoRegalo,
        pngBase64,
        linkCanje: redeemUrl,
      });

      if (!result.ok) {
        setServerError(result.message);
        return;
      }

      let renderedPreview: string | null = null;
      try {
        renderedPreview = await renderGiftCardPngDataUrl(
          {
            destinatario: result.destinatario,
            remitente: result.remitente,
            dedicatoria: result.dedicatoria,
            codigoRegalo: result.codigoRegalo,
            tema: 'hueso',
          },
          900
        );
      } catch {
        renderedPreview = null;
      }

      setPreviewUrl(renderedPreview);
      setCreated(result);
      setCopiedWhatsApp(false);
      setCopiedCode(false);

      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch {
      setServerError(
        'Ocurrió un inconveniente inesperado al crear la cortesía. Volvé a intentar en unos segundos.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAnother = () => {
    setCreated(null);
    setPreviewUrl(null);
    setServerError(null);
    setCopiedWhatsApp(false);
    setCopiedCode(false);
    setValues((prev) => ({
      ...prev,
      destinatario: '',
      dedicatoria: '',
    }));
    window.setTimeout(() => {
      destinatarioRef.current?.focus();
    }, 50);
  };

  const handleDownloadPng = async () => {
    if (!created) return;
    setDownloadingPng(true);
    try {
      await downloadGiftCardPng({
        destinatario: created.destinatario,
        remitente: created.remitente,
        dedicatoria: created.dedicatoria,
        codigoRegalo: created.codigoRegalo,
        tema: 'hueso',
      });
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    if (!created) return;
    const message = buildCourtesyWhatsAppMessage({
      destinatario: created.destinatario,
      codigoRegalo: created.codigoRegalo,
      linkCanje: redeemUrl,
    });
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
      }
      setCopiedWhatsApp(true);
      window.setTimeout(() => setCopiedWhatsApp(false), 2600);
    } catch {
      setCopiedWhatsApp(false);
    }
  };

  const handleCopyCode = async () => {
    if (!created) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(created.codigoRegalo);
      }
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#2B2B2B] selection:bg-[#DE6429]/20">
      <header className="sticky top-0 z-30 border-b border-[#E5E2DA] bg-[#F7F6F3]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Lock className="h-4 w-4 shrink-0 text-[#B34714]" aria-hidden="true" />
            <span className="truncate text-sm sm:text-base font-semibold tracking-tight text-[#2B2B2B]">
              {BOOK_METADATA.title} · Cortesías del autor
            </span>
          </div>

          <button
            type="button"
            onClick={handleExit}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#DCD6C8] bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#C5521B] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
          >
            <ArrowLeft className="h-4 w-4 text-[#C5521B]" aria-hidden="true" />
            <span>Volver a la web</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-10 py-10 sm:py-16">
        <div className="max-w-2xl text-left">
          <p className="text-xs font-semibold tracking-wide text-[#B34714] mb-2">
            Panel privado · Sin pasarela de pago
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B]">
            Emitir Gift Card de cortesía
          </h1>
          <p className="mt-3 text-sm sm:text-base leading-[1.7] text-[#4A4845]">
            Creá regalos con código único de un solo uso para amigos, familia o prensa sin pasar
            por Mercado Pago. Cada cortesía se activa automáticamente en tu planilla y queda lista
            para canjear al instante.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Columna izquierda: Formulario privado */}
          <div className="lg:col-span-6">
            <form
              noValidate
              onSubmit={handleSubmit}
              className="rounded-lg border border-[#DCD6C8] bg-white p-6 sm:p-9 space-y-5 shadow-[0_8px_30px_rgba(43,43,43,0.04)]"
            >
              <div>
                <label
                  htmlFor="cortesia-clave"
                  className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                >
                  Tu clave personal de autor
                </label>
                <div className="relative">
                  <input
                    ref={claveRef}
                    id="cortesia-clave"
                    name="claveAutor"
                    type={showPasscode ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={values.claveAutor}
                    onChange={(e) => handleFieldChange('claveAutor', e.target.value)}
                    aria-invalid={Boolean(errors.claveAutor)}
                    aria-describedby={errors.claveAutor ? 'error-cortesia-clave' : undefined}
                    placeholder="Ingresá tu clave configurada en Apps Script"
                    className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] pl-4 pr-11 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                      errors.claveAutor
                        ? 'border-[#B93815] focus:border-[#B93815]'
                        : 'border-[#DDD9D0] focus:border-[#DE6429]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Ocultar clave' : 'Mostrar clave'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-9 w-9 items-center justify-center rounded text-[#5C5A56] hover:text-[#2B2B2B] cursor-pointer"
                  >
                    {showPasscode ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[#5C5A56]">
                  Se verifica directamente en tu Google Apps Script y no se guarda en el navegador.
                </p>
                {errors.claveAutor && (
                  <p
                    id="error-cortesia-clave"
                    role="alert"
                    className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{errors.claveAutor}</span>
                  </p>
                )}
              </div>

              <div className="border-t border-[#E5E2DA] pt-5 space-y-4">
                <div>
                  <label
                    htmlFor="cortesia-remitente"
                    className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                  >
                    De (tu nombre en la tarjeta)
                  </label>
                  <input
                    ref={remitenteRef}
                    id="cortesia-remitente"
                    name="remitente"
                    type="text"
                    required
                    value={values.remitente}
                    onChange={(e) => handleFieldChange('remitente', e.target.value)}
                    aria-invalid={Boolean(errors.remitente)}
                    aria-describedby={
                      errors.remitente ? 'error-cortesia-remitente' : undefined
                    }
                    className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                      errors.remitente
                        ? 'border-[#B93815] focus:border-[#B93815]'
                        : 'border-[#DDD9D0] focus:border-[#DE6429]'
                    }`}
                  />
                  {errors.remitente && (
                    <p
                      id="error-cortesia-remitente"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.remitente}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cortesia-destinatario"
                    className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                  >
                    Para (nombre de tu amigo/a)
                  </label>
                  <input
                    ref={destinatarioRef}
                    id="cortesia-destinatario"
                    name="destinatario"
                    type="text"
                    required
                    value={values.destinatario}
                    onChange={(e) => handleFieldChange('destinatario', e.target.value)}
                    aria-invalid={Boolean(errors.destinatario)}
                    aria-describedby={
                      errors.destinatario ? 'error-cortesia-destinatario' : undefined
                    }
                    placeholder="Ej. Martín Gómez"
                    className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                      errors.destinatario
                        ? 'border-[#B93815] focus:border-[#B93815]'
                        : 'border-[#DDD9D0] focus:border-[#DE6429]'
                    }`}
                  />
                  {errors.destinatario && (
                    <p
                      id="error-cortesia-destinatario"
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
                      htmlFor="cortesia-dedicatoria"
                      className="block text-sm font-medium text-[#2B2B2B]"
                    >
                      Mensaje / dedicatoria (opcional)
                    </label>
                    <span className="text-xs text-[#5C5A56] tabular-nums">
                      {values.dedicatoria.length}/{GIFT_DEDICATION_MAX_LENGTH}
                    </span>
                  </div>
                  <textarea
                    ref={dedicatoriaRef}
                    id="cortesia-dedicatoria"
                    name="dedicatoria"
                    rows={3}
                    maxLength={GIFT_DEDICATION_MAX_LENGTH}
                    value={values.dedicatoria}
                    onChange={(e) => handleFieldChange('dedicatoria', e.target.value)}
                    aria-invalid={Boolean(errors.dedicatoria)}
                    aria-describedby={
                      errors.dedicatoria ? 'error-cortesia-dedicatoria' : undefined
                    }
                    placeholder="Ej. Un abrazo enorme, deseo que estas páginas te acompañen."
                    className={`block w-full rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 resize-none ${
                      errors.dedicatoria
                        ? 'border-[#B93815] focus:border-[#B93815]'
                        : 'border-[#DDD9D0] focus:border-[#DE6429]'
                    }`}
                  />
                  {errors.dedicatoria && (
                    <p
                      id="error-cortesia-dedicatoria"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.dedicatoria}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cortesia-email"
                    className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                  >
                    Enviar también una copia por mail (opcional)
                  </label>
                  <input
                    ref={emailRef}
                    id="cortesia-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    onChange={(e) => handleFieldChange('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'error-cortesia-email' : undefined}
                    placeholder="Dejalo vacío si solo querés descargar el PNG acá"
                    className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                      errors.email
                        ? 'border-[#B93815] focus:border-[#B93815]'
                        : 'border-[#DDD9D0] focus:border-[#DE6429]'
                    }`}
                  />
                  <p className="mt-1.5 text-xs text-[#5C5A56]">
                    Si ponés tu correo (o el de tu amigo), también se envía el mail con la Gift
                    Card adjunta y el link directo.
                  </p>
                  {errors.email && (
                    <p
                      id="error-cortesia-email"
                      role="alert"
                      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              {serverError && (
                <div
                  role="alert"
                  data-testid="courtesy-error"
                  className="flex items-start gap-2.5 rounded-md border border-[#EBC6BA] bg-[#FDF4F1] p-3.5 text-sm text-[#8F2B11]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-md bg-[#C5521B] px-5 py-3.5 text-sm sm:text-base font-medium text-white transition-colors duration-150 hover:bg-[#DE6429] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
              >
                <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Activando Gift Card de cortesía...'
                    : 'Crear Gift Card de cortesía'}
                </span>
              </button>

              {created && (
                <p className="text-xs font-medium text-[#B34714]">
                  ¡Listo! Gift Card {created.codigoRegalo} generada — podés verla y descargarla en
                  la tarjeta de resultado.
                </p>
              )}
            </form>
          </div>

          {/* Columna derecha: Resultado listo para entregar o guía breve */}
          <div ref={resultRef} className="lg:col-span-6 scroll-mt-20">
            {created ? (
              <div
                role="status"
                aria-live="polite"
                data-testid="courtesy-success"
                className="rounded-lg border border-[#DCD6C8] bg-white p-6 sm:p-8 space-y-6 shadow-[0_8px_30px_rgba(43,43,43,0.05)]"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-6 w-6 shrink-0 text-[#C5521B]"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold text-[#2B2B2B]">
                      ¡Gift Card de cortesía lista para {created.destinatario}!
                    </h2>
                    <p className="text-sm leading-relaxed text-[#4A4845]">
                      {created.message}
                      {created.emailEnviado && created.email
                        ? ` También la enviamos a ${created.email}.`
                        : ''}
                    </p>
                  </div>
                </div>

                {previewUrl && (
                  <figure className="overflow-hidden rounded-lg border border-[#DCD6C8] bg-[#EAE6DD]">
                    <img
                      src={previewUrl}
                      alt={`Gift Card de cortesía para ${created.destinatario} con código ${created.codigoRegalo}`}
                      className="block h-auto w-full"
                    />
                  </figure>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E2DA] bg-[#FAF8F4] px-4 py-3">
                  <div>
                    <p className="text-xs text-[#5C5A56]">Código único activo (1 solo uso)</p>
                    <p className="text-lg font-bold tracking-wide text-[#B34714] tabular-nums">
                      {created.codigoRegalo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCD6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2B2B] hover:border-[#C5521B] cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#C5521B]" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#C5521B]" aria-hidden="true" />
                        <span>Copiar código</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPng}
                    disabled={downloadingPng}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md bg-[#C5521B] px-4 py-2.5 text-sm font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#DE6429] disabled:opacity-60 cursor-pointer"
                  >
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Descargar PNG</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyWhatsApp}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-md border border-[#D4CEC2] bg-[#FAF9F7] px-4 py-2.5 text-sm font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#C5521B] cursor-pointer"
                  >
                    {copiedWhatsApp ? (
                      <>
                        <Check className="h-4 w-4 text-[#C5521B] shrink-0" aria-hidden="true" />
                        <span>Mensaje copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 text-[#C5521B] shrink-0" aria-hidden="true" />
                        <span>Copiar texto para WhatsApp</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCreateAnother}
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#E5E2DA] bg-[#F7F6F3] px-4 py-2 text-sm font-medium text-[#2B2B2B] transition-colors duration-150 hover:border-[#CFCBC2] cursor-pointer"
                >
                  <Plus className="h-4 w-4 text-[#C5521B]" aria-hidden="true" />
                  <span>Crear otra Gift Card de cortesía</span>
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-[#DCD6C8] bg-[#EDE9DF] p-6 sm:p-8 space-y-5">
                <h2 className="text-base font-semibold text-[#2B2B2B]">
                  Cómo funciona tu panel de cortesías
                </h2>
                <ol className="space-y-4 text-sm leading-relaxed text-[#3F3D3A]">
                  <li className="flex items-start gap-3">
                    <span className="text-xs font-semibold text-[#B34714] tabular-nums pt-0.5">
                      01
                    </span>
                    <span>
                      Escribís tu clave de autor, el nombre de tu amigo y una dedicatoria opcional.
                      No abre Mercado Pago ni PayPal.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-xs font-semibold text-[#B34714] tabular-nums pt-0.5">
                      02
                    </span>
                    <span>
                      Tu planilla registra automáticamente un código único ya activado y marcado
                      como <strong>Cortesía autor</strong> (válido para un solo canje).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="text-xs font-semibold text-[#B34714] tabular-nums pt-0.5">
                      03
                    </span>
                    <span>
                      Acá mismo descargás la Gift Card PNG personalizada y copiás el mensaje con el
                      link listo para pegar en WhatsApp.
                    </span>
                  </li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
