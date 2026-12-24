import { CHECKOUT_CONFIG } from '../config/checkout';
import type { GiftCardTheme } from './giftCard';

export interface GiftCardPngOptions {
  destinatario: string;
  remitente: string;
  dedicatoria: string;
  codigoRegalo: string;
  tema: GiftCardTheme;
}

const TEMPLATE_WIDTH = 1350;
const TEMPLATE_HEIGHT = 1080;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (
      /^https?:\/\//i.test(src) &&
      typeof window !== 'undefined' &&
      !src.startsWith(window.location.origin)
    ) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) break;
    }
  }
  lines.push(current);

  if (lines.length > maxLines) {
    return lines.slice(0, maxLines);
  }
  return lines;
}

function fitSingleLineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = text.trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;

  let truncated = clean;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated.trimEnd()}…`;
}

export function extractBase64FromPngDataUrl(
  dataUrl: string | null | undefined
): string | undefined {
  if (!dataUrl || typeof dataUrl !== 'string') return undefined;
  const prefix = 'data:image/png;base64,';
  if (!dataUrl.startsWith(prefix)) return undefined;
  const base64 = dataUrl.slice(prefix.length).trim();
  return base64.length > 0 ? base64 : undefined;
}

async function waitForFontsReady(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts?.ready) {
    return;
  }
  await Promise.race([
    document.fonts.ready.then(() => undefined).catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 600)),
  ]);
}

export async function renderGiftCardPngDataUrl(
  options: GiftCardPngOptions,
  targetWidth = TEMPLATE_WIDTH
): Promise<string | null> {
  if (typeof document === 'undefined') return null;

  await waitForFontsReady();

  const scale = targetWidth / TEMPLATE_WIDTH;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(TEMPLATE_WIDTH * scale);
  canvas.height = Math.round(TEMPLATE_HEIGHT * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  // Fallback warm linen tone in case the template image fails to load
  ctx.fillStyle = '#C9BFB0';
  ctx.fillRect(0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);

  const templateImg = await loadImage(CHECKOUT_CONFIG.media.giftCardBg);
  if (templateImg) {
    ctx.drawImage(templateImg, 0, 0, TEMPLATE_WIDTH, TEMPLATE_HEIGHT);
  }

  const cleanSender = options.remitente.trim() || 'Con cariño';
  const cleanRecipient = options.destinatario.trim() || 'Alguien especial';
  const cleanDedication =
    options.dedicatoria.trim() ||
    'Un ejemplar para leer con calma, ordenar la mente y volver a lo esencial.';
  const cleanCode = (options.codigoRegalo || 'PCP-XXXX').trim().toUpperCase();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Deep espresso ink with subtle warm light halo stays crisp across both left (mug shadow) and right (white cover)
  ctx.fillStyle = '#1F1C18';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 1;

  // "De:" value — aligned right next to baked-in "De:" label
  ctx.font = '600 28px Montserrat, system-ui, sans-serif';
  ctx.fillText(fitSingleLineText(ctx, cleanSender, 550), 226, 399);

  // "Para:" value — aligned right next to baked-in "Para:" label
  ctx.font = '600 30px Montserrat, system-ui, sans-serif';
  ctx.fillText(fitSingleLineText(ctx, cleanRecipient, 528), 248, 471);

  // "Mensaje" value — starts cleanly below baked-in "Mensaje" label inside frosted card
  ctx.font = 'italic 500 27px Montserrat, system-ui, sans-serif';
  ctx.fillStyle = '#1B1815';
  const messageLines = wrapLines(ctx, `«${cleanDedication}»`, 590, 4);
  messageLines.forEach((line, idx) => {
    ctx.fillText(line, 174, 594 + idx * 41);
  });

  // Unique redemption code centered inside the lower frosted pill
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9E3B0E';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.78)';
  ctx.shadowBlur = 8;
  ctx.font = '700 45px Montserrat, system-ui, sans-serif';
  ctx.fillText(cleanCode, 472, 888);

  return canvas.toDataURL('image/png');
}

export async function generateGiftCardPngBase64(
  options: GiftCardPngOptions
): Promise<string | undefined> {
  try {
    const dataUrl = await renderGiftCardPngDataUrl(options, 560);
    return extractBase64FromPngDataUrl(dataUrl);
  } catch {
    return undefined;
  }
}

export async function downloadGiftCardPng(options: GiftCardPngOptions): Promise<boolean> {
  const dataUrl = await renderGiftCardPngDataUrl(options, TEMPLATE_WIDTH);
  if (!dataUrl || typeof document === 'undefined') return false;

  const link = document.createElement('a');
  const safeCode = (options.codigoRegalo || 'muestra').replace(/[^A-Za-z0-9-]/g, '');
  link.download = `Gift-Card-Palabra-contra-Palabra-${safeCode}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
