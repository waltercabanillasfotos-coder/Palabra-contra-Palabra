interface HeaderProps {
  onScrollToCheckout: () => void;
}

export function Header({ onScrollToCheckout }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F7F6F3]/95 backdrop-blur-sm border-b border-[#E5E2DA]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-6 lg:px-10">
        <a
          href="#inicio"
          className="text-sm sm:text-base font-semibold tracking-tight text-[#2B2B2B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
        >
          Palabra contra Palabra
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[#5C5A56]"
        >
          <a
            href="#sobre"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#2B2B2B] hover:underline underline-offset-4 decoration-[#DE6429]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
          >
            Sobre el libro
          </a>
          <a
            href="#muestra"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#2B2B2B] hover:underline underline-offset-4 decoration-[#DE6429]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
          >
            Muestra
          </a>
          <a
            href="#regalar"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#2B2B2B] hover:underline underline-offset-4 decoration-[#DE6429]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
          >
            Regalar
          </a>
          <a
            href="#tengo-gift-card"
            className="py-1 whitespace-nowrap shrink-0 font-medium text-[#B34714] transition-colors duration-150 hover:text-[#DE6429] hover:underline underline-offset-4 decoration-[#DE6429]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
          >
            Tengo una Gift Card
          </a>
          <a
            href="#comprar"
            className="py-1 whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-[#2B2B2B] hover:underline underline-offset-4 decoration-[#DE6429]/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#DE6429]"
          >
            Adquirir
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onScrollToCheckout}
            className="inline-flex min-h-[40px] items-center justify-center rounded-md bg-[#C5521B] px-4 py-2 text-xs sm:text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#DE6429] active:translate-y-px cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429]"
          >
            Quiero mi copia
          </button>
        </div>
      </div>
    </header>
  );
}
