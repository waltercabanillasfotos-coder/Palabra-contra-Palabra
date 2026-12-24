import { useRef, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, Copy, Gift, Link2 } from 'lucide-react';
import {
  type GiftCardRedeemErrors,
  type GiftCardRedeemResult,
  type GiftCardRedeemValues,
  buildGiftCardRedeemUrl,
  hasGiftCardRedeemErrors,
  redeemGiftCard,
  validateGiftCardRedemption,
} from '../utils/giftCard';

export function RedeemGiftCardSection() {
  const [redeemValues, setRedeemValues] = useState<GiftCardRedeemValues>({
    codigoRegalo: '',
    emailDestinatario: '',
  });
  const [redeemErrors, setRedeemErrors] = useState<GiftCardRedeemErrors>({});
  const [redeeming, setRedeeming] = useState(false);
  const [redeemResult, setRedeemResult] = useState<GiftCardRedeemResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const redeemCodeRef = useRef<HTMLInputElement>(null);
  const redeemEmailRef = useRef<HTMLInputElement>(null);

  const shareableUrl =
    typeof window !== 'undefined'
      ? buildGiftCardRedeemUrl(window.location.origin, window.location.pathname)
      : '#tengo-gift-card';

  const handleRedeemFieldChange = <K extends keyof GiftCardRedeemValues>(
    field: K,
    nextValue: GiftCardRedeemValues[K]
  ) => {
    setRedeemValues((prev) => ({ ...prev, [field]: nextValue }));
    if (redeemErrors[field]) {
      setRedeemErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (redeemResult) {
      setRedeemResult(null);
    }
  };

  const handleCopyLink = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareableUrl);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleRedeemSubmit = async () => {
    const validationErrors = validateGiftCardRedemption(redeemValues);
    if (hasGiftCardRedeemErrors(validationErrors)) {
      setRedeemErrors(validationErrors);
      if (validationErrors.codigoRegalo) {
        redeemCodeRef.current?.focus();
      } else if (validationErrors.emailDestinatario) {
        redeemEmailRef.current?.focus();
      }
      return;
    }

    setRedeemErrors({});
    setRedeeming(true);
    const result = await redeemGiftCard(redeemValues);
    setRedeeming(false);
    setRedeemResult(result);
  };

  return (
    <section
      id="tengo-gift-card"
      aria-labelledby="redeem-giftcard-heading"
      className="scroll-mt-16 border-t border-[#DFD9CC] bg-[#FAF9F6] py-20 sm:py-24"
    >
      <span id="canjear" className="scroll-mt-20" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start text-left">
          {/* Columna izquierda: título claro + enlace directo para compartir */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-wide text-[#B34714]">
                Canje automático · 24 hs
              </p>
              <h2
                id="redeem-giftcard-heading"
                className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B] text-balance"
              >
                Tengo una Gift Card
              </h2>
              <p className="text-base leading-[1.75] text-[#4A4845]">
                Si recibiste una Gift Card de <em>Palabra contra Palabra</em>, ingresá el
                código único que figura en tu tarjeta y tu correo electrónico. El libro
                completo en PDF te llega al instante.
              </p>
            </div>

            <div className="rounded-lg border border-[#E5E2DA] bg-white p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#2B2B2B]">
                <Link2 className="h-3.5 w-3.5 text-[#C5521B] shrink-0" aria-hidden="true" />
                <span>Link directo para pedir el PDF</span>
              </div>
              <p className="text-xs leading-relaxed text-[#5C5A56]">
                Si regalaste el libro, podés compartir este enlace junto con la tarjeta PNG
                para que el agasajado entre directo acá a descargar su copia:
              </p>
              <div className="flex items-center gap-2">
                <a
                  href="#tengo-gift-card"
                  className="min-w-0 flex-1 truncate rounded border border-[#E5E2DA] bg-[#FAF9F7] px-3 py-2 text-xs font-medium text-[#2B2B2B] hover:border-[#CFCBC2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                >
                  {shareableUrl}
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-md border border-[#DCD6C8] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#BEB7A8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#C5521B]" aria-hidden="true" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#C5521B]" aria-hidden="true" />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Columna derecha: formulario de canje automático */}
          <div className="lg:col-span-7">
            <div className="rounded-lg border border-[#E5E2DA] bg-white p-7 sm:p-10 shadow-[0_8px_30px_rgba(43,43,43,0.03)]">
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleRedeemSubmit();
                }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-lg font-semibold text-[#2B2B2B]">
                    Pedí tu libro en PDF con tu código
                  </h3>
                  <p className="mt-1 text-sm text-[#5C5A56]">
                    Cada código es personal y válido para un solo canje automático.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="redeem-code-input"
                      className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                    >
                      Código de Gift Card
                    </label>
                    <input
                      ref={redeemCodeRef}
                      id="redeem-code-input"
                      name="codigoRegalo"
                      type="text"
                      required
                      value={redeemValues.codigoRegalo}
                      onChange={(e) =>
                        handleRedeemFieldChange('codigoRegalo', e.target.value.toUpperCase())
                      }
                      aria-invalid={Boolean(redeemErrors.codigoRegalo)}
                      aria-describedby={
                        redeemErrors.codigoRegalo ? 'error-redeem-code' : undefined
                      }
                      placeholder="Ej. PCP-8472"
                      className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] uppercase tracking-wider tabular-nums placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8E8A84] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                        redeemErrors.codigoRegalo
                          ? 'border-[#B93815] focus:border-[#B93815]'
                          : 'border-[#DDD9D0] focus:border-[#DE6429]'
                      }`}
                    />
                    {redeemErrors.codigoRegalo && (
                      <p
                        id="error-redeem-code"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{redeemErrors.codigoRegalo}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="redeem-email-input"
                      className="block text-sm font-medium text-[#2B2B2B] mb-1.5"
                    >
                      Tu correo para recibir el PDF
                    </label>
                    <input
                      ref={redeemEmailRef}
                      id="redeem-email-input"
                      name="emailDestinatario"
                      type="email"
                      autoComplete="email"
                      required
                      value={redeemValues.emailDestinatario}
                      onChange={(e) =>
                        handleRedeemFieldChange('emailDestinatario', e.target.value)
                      }
                      aria-invalid={Boolean(redeemErrors.emailDestinatario)}
                      aria-describedby={
                        redeemErrors.emailDestinatario ? 'error-redeem-email' : undefined
                      }
                      placeholder="Ej. sofia@correo.com"
                      className={`block w-full min-h-[46px] rounded-md border bg-[#FAF9F7] px-4 py-2.5 text-sm sm:text-base text-[#2B2B2B] placeholder:text-[#8E8A84] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#DE6429]/30 ${
                        redeemErrors.emailDestinatario
                          ? 'border-[#B93815] focus:border-[#B93815]'
                          : 'border-[#DDD9D0] focus:border-[#DE6429]'
                      }`}
                    />
                    {redeemErrors.emailDestinatario && (
                      <p
                        id="error-redeem-email"
                        role="alert"
                        className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#B93815]"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{redeemErrors.emailDestinatario}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={redeeming}
                    className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-md bg-[#2B2B2B] px-6 py-3 text-sm sm:text-base font-medium text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#3F3E3B] active:translate-y-px disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
                  >
                    <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {redeeming
                        ? 'Validando código y enviando PDF...'
                        : 'Canjear y recibir mi libro en PDF'}
                    </span>
                  </button>
                </div>

                {redeemResult && (
                  <div
                    role={redeemResult.ok ? 'status' : 'alert'}
                    aria-live="polite"
                    data-testid="gift-redeem-feedback"
                    className={`flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm leading-relaxed ${
                      redeemResult.ok
                        ? 'border-[#DFDBD1] bg-[#FAF9F7] text-[#2B2B2B]'
                        : 'border-[#E6C5BC] bg-[#FDF6F4] text-[#9A2D11]'
                    }`}
                  >
                    {redeemResult.ok ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#C5521B]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#B93815]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{redeemResult.message}</span>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
