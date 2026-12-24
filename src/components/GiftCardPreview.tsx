import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_METADATA } from '../data/bookData';
import type { GiftCardTheme } from '../utils/giftCard';

interface GiftCardPreviewProps {
  destinatario: string;
  remitente: string;
  dedicatoria: string;
  codigoRegalo: string;
  isFinalCode: boolean;
  tema: GiftCardTheme;
  onTemaChange: (nextTheme: GiftCardTheme) => void;
}

export function GiftCardPreview({
  destinatario,
  remitente,
  dedicatoria,
  codigoRegalo,
  isFinalCode,
  tema,
  onTemaChange,
}: GiftCardPreviewProps) {
  const [face, setFace] = useState<'front' | 'back'>('front');
  const [coverFailed, setCoverFailed] = useState(false);

  const isDark = tema === 'carbon';
  const cleanRecipient = destinatario.trim() || 'Nombre de quien recibe';
  const cleanSender = remitente.trim() || 'Tu nombre';
  const cleanDedication =
    dedicatoria.trim() ||
    'Un libro para leer con calma, ordenar la mente y volver a lo esencial.';

  return (
    <div className="space-y-4">
      {/* Controles interactivos de estilo y frente/dorso */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Estilo visual de la Gift Card"
          className="inline-flex items-center gap-1 rounded-md border border-[#D7D1C3] bg-[#E3DED2] p-1"
        >
          <button
            type="button"
            onClick={() => onTemaChange('hueso')}
            aria-pressed={tema === 'hueso'}
            className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429] ${
              tema === 'hueso'
                ? 'bg-white text-[#2B2B2B] shadow-xs'
                : 'text-[#4A4845] hover:text-[#2B2B2B]'
            }`}
          >
            Papel hueso
          </button>
          <button
            type="button"
            onClick={() => onTemaChange('carbon')}
            aria-pressed={tema === 'carbon'}
            className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429] ${
              tema === 'carbon'
                ? 'bg-[#2B2B2B] text-white shadow-xs'
                : 'text-[#4A4845] hover:text-[#2B2B2B]'
            }`}
          >
            Carbón sereno
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFace((prev) => (prev === 'front' ? 'back' : 'front'))}
          aria-pressed={face === 'back'}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-[#D8D2C5] bg-white px-3.5 py-2 text-xs font-medium text-[#2B2B2B] whitespace-nowrap transition-colors duration-150 hover:border-[#BEB7A8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
        >
          <RotateCw className="h-3.5 w-3.5 text-[#C5521B]" aria-hidden="true" />
          <span>{face === 'front' ? 'Ver dorso (canje)' : 'Ver frente'}</span>
        </button>
      </div>

      {/* Tarjeta editorial interactiva con fondo fotográfico */}
      <article
        aria-label="Vista previa interactiva de la Gift Card"
        data-testid="gift-card-preview"
        data-theme={tema}
        data-face={face}
        className={`relative overflow-hidden rounded-lg border transition-colors duration-200 p-6 sm:p-7 text-left shadow-[0_14px_36px_rgba(43,43,43,0.10)] ${
          isDark
            ? 'border-[#3D3B37] bg-[#22211F] text-[#F7F6F3]'
            : 'border-[#DCD6C8] bg-[#FAF8F4] text-[#2B2B2B]'
        }`}
      >
        {/* Fondo fotográfico del libro con moño y luces bokeh */}
        {!coverFailed && (
          <img
            src={CHECKOUT_CONFIG.media.giftCardBg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setCoverFailed(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[74%_center]"
          />
        )}

        {/* Velo editorial de izquierda a derecha: lectura impecable a la izquierda, libro con moño visible a la derecha */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-colors duration-200 ${
            face === 'back'
              ? isDark
                ? 'bg-[#1F1E1C]/90'
                : 'bg-[#FAF8F4]/92'
              : isDark
                ? 'bg-[#1F1E1C]/84 sm:bg-transparent sm:bg-gradient-to-r sm:from-[#1F1E1C]/95 sm:via-[#1F1E1C]/86 sm:via-[58%] sm:to-[#1F1E1C]/32'
                : 'bg-[#FAF8F4]/86 sm:bg-transparent sm:bg-gradient-to-r sm:from-[#FAF8F4]/96 sm:via-[#FAF8F4]/88 sm:via-[58%] sm:to-[#FAF8F4]/18'
          }`}
        />

        {face === 'front' ? (
          <div className="relative z-10 flex flex-col gap-5 sm:max-w-[66%]">
            <div className="space-y-1">
              <p
                className={`text-xs font-semibold tracking-wide ${
                  isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                }`}
              >
                Gift Card · Edición Digital A4
              </p>
              <h3 className="text-xl sm:text-2xl font-semibold tracking-tight leading-snug">
                {BOOK_METADATA.title}
              </h3>
              <p className={`text-xs ${isDark ? 'text-[#D0CBC1]' : 'text-[#4A4845]'}`}>
                {BOOK_METADATA.author} · {BOOK_METADATA.edition}
              </p>
            </div>

            <div
              className={`grid grid-cols-2 gap-4 border-t pt-4 ${
                isDark ? 'border-white/15' : 'border-[#2B2B2B]/15'
              }`}
            >
              <div className="min-w-0">
                <p className={`text-xs ${isDark ? 'text-[#C2BDB3]' : 'text-[#5C5A56]'}`}>
                  Para
                </p>
                <p
                  className={`mt-0.5 text-sm sm:text-base font-semibold truncate ${
                    destinatario.trim()
                      ? isDark
                        ? 'text-[#F7F6F3]'
                        : 'text-[#2B2B2B]'
                      : isDark
                        ? 'text-[#A29D93]'
                        : 'text-[#6E6B65]'
                  }`}
                >
                  {cleanRecipient}
                </p>
              </div>

              <div className="min-w-0">
                <p className={`text-xs ${isDark ? 'text-[#C2BDB3]' : 'text-[#5C5A56]'}`}>
                  De
                </p>
                <p
                  className={`mt-0.5 text-sm sm:text-base font-medium truncate ${
                    remitente.trim()
                      ? isDark
                        ? 'text-[#F7F6F3]'
                        : 'text-[#2B2B2B]'
                      : isDark
                        ? 'text-[#A29D93]'
                        : 'text-[#6E6B65]'
                  }`}
                >
                  {cleanSender}
                </p>
              </div>
            </div>

            <p
              className={`text-sm italic leading-relaxed break-words ${
                isDark ? 'text-[#ECE8DF]' : 'text-[#2F2D2A]'
              }`}
            >
              «{cleanDedication}»
            </p>

            <div
              className={`flex flex-wrap items-end justify-between gap-3 border-t pt-4 ${
                isDark ? 'border-white/15' : 'border-[#2B2B2B]/15'
              }`}
            >
              <div>
                <p className={`text-xs ${isDark ? 'text-[#C2BDB3]' : 'text-[#5C5A56]'}`}>
                  {isFinalCode ? 'Código único asignado' : 'Código de canje (ejemplo)'}
                </p>
                <p
                  className={`mt-0.5 text-base font-semibold tracking-wider tabular-nums ${
                    isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                  }`}
                >
                  {codigoRegalo}
                </p>
              </div>

              <p
                className={`text-xs leading-relaxed max-w-[26ch] ${
                  isDark ? 'text-[#D0CBC1]' : 'text-[#4A4845]'
                }`}
              >
                Canjeá este código en «Tengo una Gift Card» y recibí tu PDF al instante.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative z-10 flex flex-col gap-5">
            <div className="space-y-1">
              <p
                className={`text-xs font-semibold tracking-wide ${
                  isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                }`}
              >
                Dorso de la tarjeta · Canje 100 % automático
              </p>
              <h3 className="text-lg sm:text-xl font-semibold leading-snug">
                Cómo recibir tu ejemplar en PDF al instante
              </h3>
            </div>

            <ol
              className={`space-y-3.5 border-t pt-4 text-sm ${
                isDark ? 'border-white/15 text-[#ECE8DF]' : 'border-[#2B2B2B]/15 text-[#2F2D2A]'
              }`}
            >
              <li className="flex items-start gap-3">
                <span
                  className={`text-xs font-semibold tabular-nums mt-0.5 ${
                    isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                  }`}
                >
                  01
                </span>
                <span>
                  Ingresá a la página oficial del libro y buscá el bloque{' '}
                  <strong className="font-semibold">«Tengo una Gift Card»</strong>.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className={`text-xs font-semibold tabular-nums mt-0.5 ${
                    isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                  }`}
                >
                  02
                </span>
                <span>
                  Escribí tu código único{' '}
                  <strong className="font-semibold tabular-nums">{codigoRegalo}</strong> y tu
                  correo electrónico.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className={`text-xs font-semibold tabular-nums mt-0.5 ${
                    isDark ? 'text-[#F5A623]' : 'text-[#B34714]'
                  }`}
                >
                  03
                </span>
                <span>
                  El sistema te envía automáticamente <em>{BOOK_METADATA.title}</em> en PDF A4
                  (100 mensajes + espacio Mis notas) y bloquea el código tras su uso.
                </span>
              </li>
            </ol>

            <p
              className={`border-t pt-3.5 text-xs ${
                isDark ? 'border-white/15 text-[#C2BDB3]' : 'border-[#2B2B2B]/15 text-[#4A4845]'
              }`}
            >
              Código único válido para un solo canje automático · ISBN {BOOK_METADATA.isbn}
            </p>
          </div>
        )}
      </article>
    </div>
  );
}
