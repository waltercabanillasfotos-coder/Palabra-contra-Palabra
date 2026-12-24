import { useState } from 'react';
import { READING_SAMPLES } from '../data/bookData';

export function ReadingSampleSection() {
  const [selectedId, setSelectedId] = useState<string>(READING_SAMPLES[0].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activeSample =
    READING_SAMPLES.find((sample) => sample.id === selectedId) ?? READING_SAMPLES[0];

  const handleImageError = (id: string) => {
    setFailedImages((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <section
      id="muestra"
      aria-labelledby="sample-heading"
      className="scroll-mt-16 border-t border-[#E5E2DA] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Encabezado y selector de muestra */}
          <div className="lg:col-span-5 text-left">
            <p className="text-xs font-medium tracking-wide text-[#C5521B] mb-3">
              Muestra de lectura
            </p>
            <h2
              id="sample-heading"
              className="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight text-[#2B2B2B] text-balance"
            >
              Sentí el tono del libro antes de decidir
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-[1.7] text-[#4A4845]">
              Explorá las páginas reales de los dos primeros mensajes de la 3.ª edición
              digital A4, con su diagramación original y el espacio «Mis notas» al pie.
            </p>

            <div
              role="tablist"
              aria-label="Seleccionar mensaje de muestra"
              className="mt-8 flex flex-col gap-2.5"
            >
              {READING_SAMPLES.map((sample) => {
                const isSelected = sample.id === activeSample.id;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    role="tab"
                    id={`tab-${sample.id}`}
                    aria-selected={isSelected}
                    aria-controls={`panel-${sample.id}`}
                    onClick={() => setSelectedId(sample.id)}
                    className={`w-full min-h-[52px] rounded-md border px-4 py-3.5 text-left transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DE6429] ${
                      isSelected
                        ? 'border-[#DE6429] bg-white text-[#2B2B2B]'
                        : 'border-[#E5E2DA] bg-transparent text-[#5C5A56] hover:border-[#CFCBC2] hover:text-[#2B2B2B]'
                    }`}
                  >
                    <span className="block text-xs font-semibold tabular-nums text-[#C5521B]">
                      {sample.subtitle} · Página {sample.pageNumber}
                    </span>
                    <span className="mt-0.5 block text-sm font-medium text-[#2B2B2B]">
                      {sample.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="mt-6 text-xs sm:text-sm leading-relaxed text-[#5C5A56]">
              {activeSample.summary}
            </p>
          </div>

          {/* Página A4 real recortada directamente del libro */}
          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            <figure
              role="tabpanel"
              id={`panel-${activeSample.id}`}
              aria-labelledby={`tab-${activeSample.id}`}
              className="w-full max-w-[540px]"
            >
              <div className="overflow-hidden rounded-md border border-[#E5E2DA] bg-white shadow-[0_10px_32px_rgba(43,43,43,0.06)]">
                {!failedImages[activeSample.id] ? (
                  <img
                    src={activeSample.imageUrl}
                    alt={activeSample.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError(activeSample.id)}
                    className="block w-full h-auto"
                  />
                ) : (
                  <div className="p-10 text-left">
                    <p className="text-xs font-semibold text-[#C5521B]">
                      {activeSample.subtitle}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold text-[#2B2B2B]">
                      {activeSample.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#4A4845]">
                      {activeSample.summary}
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="mt-3 text-xs text-[#5C5A56] text-left tabular-nums">
                {activeSample.subtitle} — {activeSample.title} · Página {activeSample.pageNumber} (Edición digital A4)
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
