import { CHECKOUT_CONFIG } from '../config/checkout';

export interface BookDifferential {
  number: string;
  title: string;
  description: string;
}

export interface ReadingSample {
  id: string;
  number: string;
  pageNumber: string;
  label: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  summary: string;
}

export const BOOK_METADATA = {
  title: 'Palabra contra Palabra',
  author: 'Walter Cabanillas',
  edition: '3.ª Edición Digital (2026)',
  subtitle:
    '100 mensajes para reflexionar, ordenar la mente y volver a lo esencial — 3.ª Edición Digital (2026)',
  isbn: '978-987-1591-25-1',
  location: 'Córdoba, Argentina',
} as const;

export const BOOK_PRICING = {
  ar: '$ AR 18.000',
  usd: 'USD 10',
  combined: '$ AR 18.000 · USD 10',
} as const;

export const BOOK_DIFFERENTIALS: BookDifferential[] = [
  {
    number: '01',
    title: '100 mensajes breves',
    description:
      'Textos pensados para leerse sin prisa, uno por día o cuando necesites detenerte a tomar perspectiva en medio del ruido cotidiano.',
  },
  {
    number: '02',
    title: 'Espacio «Mis notas» en cada lectura',
    description:
      'Cada mensaje cierra con un lugar propio para anotar ideas, preguntas o decisiones personales, transformando la lectura en diálogo.',
  },
  {
    number: '03',
    title: 'Edición digital A4 lista para pantalla o papel',
    description:
      'Maquetación editorial sobria en formato A4, diseñada tanto para leer cómodamente en cualquier dispositivo como para imprimir en blanco y negro.',
  },
  {
    number: '04',
    title: '3.ª edición revisada y registrada',
    description:
      'Obra editada en Córdoba, Argentina (2026), con registro oficial ISBN 978-987-1591-25-1 y entrega directa tras confirmar tu pago.',
  },
];

export const READING_SAMPLES: ReadingSample[] = [
  {
    id: 'mensaje-001',
    number: '001',
    pageNumber: '5',
    label: 'Mensaje 001 — Hay una vida mejor',
    title: 'Hay una vida mejor',
    subtitle: 'Mensaje 001',
    imageUrl: CHECKOUT_CONFIG.media.samplePage001,
    imageAlt:
      'Página 5 de la 3.ª edición digital de Palabra contra Palabra: Mensaje 001 — Hay una vida mejor, con cita de Viktor Frankl, Proverbios 4:23 y espacio Mis notas',
    summary:
      'Una invitación personal a elegir con libertad la actitud ante cada circunstancia y dar el primer paso hacia una vida mejor.',
  },
  {
    id: 'mensaje-002',
    number: '002',
    pageNumber: '6',
    label: 'Mensaje 002 — El mejor uso de la vida',
    title: 'El mejor uso de la vida',
    subtitle: 'Mensaje 002',
    imageUrl: CHECKOUT_CONFIG.media.samplePage002,
    imageAlt:
      'Página 6 de la 3.ª edición digital de Palabra contra Palabra: Mensaje 002 — El mejor uso de la vida, con cita de William James, Lucas 12:34 y espacio Mis notas',
    summary:
      'Una reflexión serena sobre el propósito, la identidad y los tesoros que trascienden lo efímero.',
  },
];
