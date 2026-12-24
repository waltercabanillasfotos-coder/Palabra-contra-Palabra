import { CHECKOUT_CONFIG } from '../config/checkout';
import { BOOK_METADATA } from '../data/bookData';
import type { GiftCardTheme } from './giftCard';

export interface GiftCardPngOptions {
  destinatario: string;
  remitente: string;
  dedicatoria: string;
  codigoRegalo: string;
  tema: GiftCardTheme;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src) && typeof window !== 'undefined' && !src.startsWith(window.location.origin)) {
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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
  targetWidth = 1200
): Promise<string | null> {
  if (typeof document === 'undefined') return null;

  await waitForFontsReady();

  const width = 1200;
  const height = 675;
  const scale = targetWidth / width;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.scale(scale, scale);

  const isDark = options.tema === 'carbon';
  const bg = isDark ? '#22211F' : '#FAF8F4';
  const border = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(43, 43, 43, 0.14)';
  const primaryText = isDark ? '#F7F6F3' : '#2B2B2B';
  const mutedText = isDark ? '#D0CBC1' : '#4A4845';
  const accent = isDark ? '#F5A623' : '#B34714';
  const divider = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(43, 43, 43, 0.14)';

  // Base fallback fill
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Full-bleed photographic background (ribbon + bokeh + book on right)
  const bgImg = await loadImage(CHECKOUT_CONFIG.media.giftCardBg);
  if (bgImg) {
    const imgRatio = bgImg.width / bgImg.height;
    const canvasRatio = width / height;
    let drawW = width;
    let drawH = height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > canvasRatio) {
      drawH = height;
      drawW = height * imgRatio;
      offsetX = (width - drawW) * 0.72;
    } else {
      drawW = width;
      drawH = width / imgRatio;
      offsetY = (height - drawH) * 0.5;
    }
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
  }

  // Smooth left-to-right editorial veil so text pops cleanly while the gift bow & book shine on the right
  const scrim = ctx.createLinearGradient(0, 0, width, 0);
  if (isDark) {
    scrim.addColorStop(0, 'rgba(31, 30, 28, 0.95)');
    scrim.addColorStop(0.55, 'rgba(31, 30, 28, 0.86)');
    scrim.addColorStop(0.76, 'rgba(31, 30, 28, 0.48)');
    scrim.addColorStop(1, 'rgba(31, 30, 28, 0.28)');
  } else {
    scrim.addColorStop(0, 'rgba(250, 248, 244, 0.96)');
    scrim.addColorStop(0.54, 'rgba(250, 248, 244, 0.86)');
    scrim.addColorStop(0.76, 'rgba(250, 248, 244, 0.30)');
    scrim.addColorStop(1, 'rgba(250, 248, 244, 0.12)');
  }
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, height);

  // Subtle inner editorial frame
  ctx.strokeStyle = border;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 26, 26, width - 52, height - 52, 16);
  ctx.stroke();

  // Left editorial typography column (leaves right side clear for the ribboned book)
  const leftX = 68;
  const textMaxW = 600;

  ctx.textAlign = 'left';
  ctx.fillStyle = accent;
  ctx.font = '600 18px Montserrat, system-ui, sans-serif';
  ctx.fillText('Gift Card · Edición Digital A4', leftX, 108);

  ctx.fillStyle = primaryText;
  ctx.font = '600 44px Montserrat, system-ui, sans-serif';
  ctx.fillText(BOOK_METADATA.title, leftX, 166);

  ctx.fillStyle = mutedText;
  ctx.font = '400 19px Montserrat, system-ui, sans-serif';
  ctx.fillText(`${BOOK_METADATA.author} · ${BOOK_METADATA.edition}`, leftX, 202);

  // Hairline divider
  ctx.strokeStyle = divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX, 232);
  ctx.lineTo(leftX + textMaxW, 232);
  ctx.stroke();

  // Recipient & Sender
  const cleanRecipient = options.destinatario.trim() || 'Alguien especial';
  const cleanSender = options.remitente.trim() || 'Con cariño';
  const cleanDedication =
    options.dedicatoria.trim() ||
    'Un ejemplar para leer con calma, ordenar la mente y volver a lo esencial.';

  ctx.fillStyle = mutedText;
  ctx.font = '500 16px Montserrat, system-ui, sans-serif';
  ctx.fillText('Para', leftX, 276);

  ctx.fillStyle = primaryText;
  ctx.font = '600 28px Montserrat, system-ui, sans-serif';
  ctx.fillText(cleanRecipient.slice(0, 32), leftX, 312);

  ctx.fillStyle = mutedText;
  ctx.font = '500 16px Montserrat, system-ui, sans-serif';
  ctx.fillText('De', leftX + 320, 276);

  ctx.fillStyle = primaryText;
  ctx.font = '500 24px Montserrat, system-ui, sans-serif';
  ctx.fillText(cleanSender.slice(0, 24), leftX + 320, 312);

  // Dedication
  ctx.fillStyle = isDark ? '#ECE8DF' : '#2F2D2A';
  ctx.font = 'italic 400 21px Montserrat, system-ui, sans-serif';
  const dedicationLines = wrapLines(ctx, `«${cleanDedication}»`, textMaxW, 3);
  dedicationLines.forEach((line, idx) => {
    ctx.fillText(line, leftX, 376 + idx * 32);
  });

  // Bottom code & automatic redemption bar
  ctx.strokeStyle = divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftX, 504);
  ctx.lineTo(leftX + textMaxW, 504);
  ctx.stroke();

  ctx.fillStyle = mutedText;
  ctx.font = '500 15px Montserrat, system-ui, sans-serif';
  ctx.fillText('Código único de canje', leftX, 542);

  ctx.fillStyle = accent;
  ctx.font = '600 28px Montserrat, system-ui, sans-serif';
  ctx.fillText(options.codigoRegalo || 'PCP-XXXX', leftX, 582);

  ctx.fillStyle = mutedText;
  ctx.font = '400 15px Montserrat, system-ui, sans-serif';
  const redeemHintLines = wrapLines(
    ctx,
    'Canjealo en «Tengo una Gift Card» en la web y recibí tu PDF al instante.',
    370,
    3
  );
  redeemHintLines.forEach((line, idx) => {
    ctx.fillText(line, leftX + 235, 550 + idx * 22);
  });

  return canvas.toDataURL('image/png');
}

export async function generateGiftCardPngBase64(
  options: GiftCardPngOptions
): Promise<string | undefined> {
  try {
    const dataUrl = await renderGiftCardPngDataUrl(options, 680);
    return extractBase64FromPngDataUrl(dataUrl);
  } catch {
    return undefined;
  }
}

export async function downloadGiftCardPng(options: GiftCardPngOptions): Promise<boolean> {
  const dataUrl = await renderGiftCardPngDataUrl(options, 1200);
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
