import { useState } from 'react';
import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_DIFFERENTIALS, BOOK_METADATA } from '../data/bookData';

export function AboutSection() {
  const [spreadFailed, setSpreadFailed] = useState(false);

  return (
    <section
      id="sobre"
      aria-labelledby="about-heading"
      className="scroll-mt-16 border-t border-[#E5E2DA] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="lg:col-span-5 text-left">
            <p className="text-xs font-medium tracking-wide text-[#C5521B] mb-3">
              Sobre el libro
            </p>
            <h2
              id="about-heading"
              className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B] text-balance"
            >
              Un libro pensado para leer con calma y escribir en los márgenes
            </h2>
            <p className="mt-5 text-base leading-[1.75] text-[#4A4845] max-w-[48ch]">
              Palabra contra Palabra reúne cien mensajes breves nacidos de la experiencia
              cotidiana. No busca fórmulas rápidas ni grandes discursos: propone pausas
              honestas para mirar con claridad lo que pasa adentro y volver a lo esencial.
            </p>
            <p className="mt-4 text-sm leading-[1.7] text-[#5C5A56] tabular-nums">
              Edición digital oficial · ISBN {BOOK_METADATA.isbn}
            </p>
          </div>

          <div className="lg:col-span-7">
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              {BOOK_DIFFERENTIALS.map((item) => (
                <li
                  key={item.number}
                  className="border-t border-[#E5E2DA] pt-6 text-left"
                >
                  <span className="block text-xs font-semibold text-[#C5521B] tabular-nums mb-2">
                    {item.number}
                  </span>
                  <h3 className="text-base font-semibold text-[#2B2B2B] leading-snug">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-[1.7] text-[#4A4845]">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {!spreadFailed && (
          <figure className="mt-16 sm:mt-20">
            <div className="overflow-hidden rounded-lg border border-[#E5E2DA] bg-[#EAEAE6]">
              <img
                src={CHECKOUT_CONFIG.media.interiorSpread}
                alt="Vista de la portada y páginas interiores de la 3.ª edición de Palabra contra Palabra con los Mensajes 001 y 002 y el espacio Mis notas"
                referrerPolicy="no-referrer"
                onError={() => setSpreadFailed(true)}
                className="w-full h-auto object-cover"
              />
            </div>
            <figcaption className="mt-3 text-xs text-[#5C5A56] text-left">
              Portada e interior editorial de la 3.ª edición — cada mensaje incluye su propio espacio «Mis notas».
            </figcaption>
          </figure>
        )}
      </div>
    </section>
  );
}
