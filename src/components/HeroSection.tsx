import { useState } from 'react';
import { ArrowDown, Gift } from 'lucide-react';
import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_METADATA } from '../data/bookData';

interface HeroSectionProps {
  onScrollToCheckout: () => void;
}

export function HeroSection({ onScrollToCheckout }: HeroSectionProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section
      id="inicio"
      aria-labelledby="hero-heading"
      className="relative scroll-mt-16 min-h-[calc(100svh-4rem)] w-full overflow-hidden bg-[#EAE6DD] flex flex-col justify-end"
    >
      {/* Fotografía del libro a pantalla completa (horizontal en landscape, vertical en portrait) */}
      <div className="absolute inset-0 z-0" aria-hidden="true">
        {!imageFailed && (
          <picture className="block h-full w-full">
            <source
              media="(orientation: landscape)"
              srcSet={CHECKOUT_CONFIG.media.heroDesktop}
            />
            <img
              src={CHECKOUT_CONFIG.media.heroMobile}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover object-[center_22%] landscape:object-[center_36%]"
            />
          </picture>
        )}

        {/* Degradé suave y bajo para dejar respirar la fotografía del libro sin perder legibilidad */}
        <div className="absolute inset-x-0 bottom-0 h-[44%] landscape:h-[34%] bg-gradient-to-t from-[#F7F6F3]/92 from-[18%] via-[#F7F6F3]/68 via-[54%] landscape:from-[#F7F6F3]/88 landscape:from-[15%] landscape:via-[#F7F6F3]/60 landscape:via-[52%] to-transparent" />
      </div>

      {/* Franja tipográfica limpia y de alto contraste apoyada en la parte inferior */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-10 pt-[54svh] pb-5 sm:pb-7 landscape:pt-[62svh] landscape:pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 lg:gap-10 text-left">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wide text-[#4A4845] mb-1.5">
              <span>{BOOK_METADATA.author}</span>
              <span aria-hidden="true" className="mx-2 text-[#C5521B]">
                ·
              </span>
              <span>{BOOK_METADATA.edition}</span>
            </p>

            <h1
              id="hero-heading"
              className="text-[clamp(1.95rem,4vw,3.35rem)] font-bold leading-[1.06] tracking-tight text-[#1C1B1A] text-balance"
            >
              {BOOK_METADATA.title}
            </h1>

            <p className="mt-2 text-sm sm:text-base leading-[1.55] text-[#2F2D2A] max-w-[52ch]">
              {BOOK_METADATA.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3.5 shrink-0 lg:pb-1">
            <button
              type="button"
              onClick={onScrollToCheckout}
              className="inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-1.5 sm:gap-2 rounded-md bg-[#C5521B] px-3.5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-base font-medium text-white whitespace-nowrap shadow-[0_6px_20px_rgba(197,82,27,0.22)] transition-colors duration-150 hover:bg-[#DE6429] active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
            >
              <span>Quiero mi copia</span>
              <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
            </button>

            <a
              href="#regalar"
              className="inline-flex min-h-[46px] sm:min-h-[48px] items-center justify-center gap-1.5 sm:gap-2 rounded-md border border-[#D4CEC2] bg-white px-3.5 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-base font-medium text-[#1C1B1A] whitespace-nowrap transition-colors duration-150 hover:border-[#C5521B] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
            >
              <Gift className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#C5521B] shrink-0" aria-hidden="true" />
              <span>Regalar Gift Card</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
