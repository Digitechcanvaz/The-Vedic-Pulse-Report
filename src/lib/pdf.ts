// src/lib/pdf.ts — client-side A4 PDF from the hidden report container (#pdf-root). Works for English, Hindi and Bengali
// because the browser renders the text. html2canvas-pro + jsPDF are lazy-loaded only when the user taps Download.
//
// Why not html2pdf.js: it draws the whole report as ONE canvas (fails past ~32,000px, and far sooner on phones) and its
// bundled html2canvas cannot read Tailwind v4's oklab()/color-mix() colours. Here every block is captured on its own and
// packed onto pages, so length is not a limit and blocks are not cut in half.

const PAGE_W = 210;
const PAGE_H = 297;
const M_L = 10;
const M_T = 10;
const M_B = 14;
const CONTENT_W = PAGE_W - 20;
const CONTENT_H = PAGE_H - M_T - M_B;
const SHEET_PX = 794; // layout width of the report sheet (A4 at 96dpi)
const MM_PER_PX = CONTENT_W / SHEET_PX;
const OVERLAY_ID = 'vp-pdf-overlay';

/** Remove anything a failed/aborted render could leave on top of the page (it would block taps on the buttons). */
export function removePdfOverlays(): void {
  document.querySelectorAll(`#${OVERLAY_ID}, .html2pdf__overlay, .html2pdf__container`).forEach((n) => n.remove());
}

export async function downloadReportPdf(source: HTMLElement, fileName: string): Promise<void> {
  try {
    await renderPdf(source, fileName);
  } catch (e) {
    console.error('[pdf] generation failed', e);
    throw e;
  } finally {
    removePdfOverlays();
  }
}

type Html2Canvas = typeof import('html2canvas-pro').default;
type JsPdfDoc = InstanceType<typeof import('jspdf').jsPDF>;

interface Ctx {
  pdf: JsPdfDoc;
  html2canvas: Html2Canvas;
  scale: number;
  sheetLeft: number;
  y: number; // mm, current write position on the current page
  prevBottom: number | null; // px (viewport), bottom of the previously placed block
  breakNext: boolean;
}

async function renderPdf(source: HTMLElement, fileName: string): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')]);
  const lowMemory = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2;

  // The live node is parked off-screen. Render from a clone on an invisible full-screen layer instead:
  // html2canvas needs real layout, and an ancestor with opacity:0 hides it from the person without hiding it from the capture.
  removePdfOverlays();
  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none;overflow:hidden;z-index:2147483000;';
  const host = source.cloneNode(true) as HTMLElement;
  host.removeAttribute('id');
  host.removeAttribute('aria-hidden');
  host.style.cssText = `position:absolute;left:0;top:0;width:${SHEET_PX}px;background:#ffffff;color:#1B1930;`;
  overlay.appendChild(host);
  document.body.appendChild(overlay);
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

  const sheet = (host.firstElementChild as HTMLElement | null) ?? host;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  const ctx: Ctx = {
    pdf,
    html2canvas,
    scale: lowMemory ? 1.25 : 1.6,
    sheetLeft: sheet.getBoundingClientRect().left,
    y: M_T,
    prevBottom: null,
    breakNext: false,
  };

  for (const block of visibleChildren(sheet)) await place(block, ctx);

  const n = pdf.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i);
    pdf.setFontSize(8);
    pdf.setTextColor(120);
    pdf.text(`The Vedic Pulse  |  Page ${i} of ${n}`, PAGE_W / 2, PAGE_H - 6, { align: 'center' });
  }
  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}

function visibleChildren(el: HTMLElement): HTMLElement[] {
  return Array.from(el.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement && c.getBoundingClientRect().height >= 1,
  );
}

function newPage(ctx: Ctx, hasContent: boolean): void {
  if (hasContent) ctx.pdf.addPage();
  ctx.y = M_T;
  ctx.prevBottom = null;
  ctx.breakNext = false;
}

/** Put one block on the page: fits → draw; fits a fresh page → break first; taller than a page → place its children, else slice. */
async function place(node: HTMLElement, ctx: Ctx): Promise<void> {
  const rect = node.getBoundingClientRect();
  const hMm = rect.height * MM_PER_PX;
  const hasContent = ctx.y > M_T;
  if (ctx.breakNext) newPage(ctx, hasContent);
  const gap = ctx.prevBottom == null ? 0 : Math.min(Math.max(rect.top - ctx.prevBottom, 0), 48) * MM_PER_PX;

  if (ctx.y > M_T && ctx.y + gap + hMm <= M_T + CONTENT_H + 0.5) {
    ctx.y += gap;
    await drawBlock(node, rect, ctx);
  } else if (hMm <= CONTENT_H + 0.5) {
    newPage(ctx, ctx.y > M_T);
    await drawBlock(node, rect, ctx);
  } else {
    const kids = visibleChildren(node);
    if (kids.length > 1) {
      for (const k of kids) await place(k, ctx);
    } else {
      newPage(ctx, ctx.y > M_T);
      await drawSliced(node, rect, ctx);
    }
  }
  ctx.prevBottom = rect.bottom;
  if (node.classList.contains('page-break-after')) ctx.breakNext = true;
}

async function capture(node: HTMLElement, ctx: Ctx): Promise<HTMLCanvasElement> {
  return ctx.html2canvas(node, { scale: ctx.scale, useCORS: true, backgroundColor: '#ffffff', windowWidth: SHEET_PX, scrollX: 0, scrollY: 0, logging: false });
}

async function drawBlock(node: HTMLElement, rect: DOMRect, ctx: Ctx): Promise<void> {
  const canvas = await capture(node, ctx);
  const x = M_L + (rect.left - ctx.sheetLeft) * MM_PER_PX;
  const h = rect.height * MM_PER_PX;
  ctx.pdf.addImage(canvas.toDataURL('image/jpeg', 0.8), 'JPEG', x, ctx.y, rect.width * MM_PER_PX, h);
  ctx.y += h;
  canvas.width = canvas.height = 0;
}

/** A single element taller than one page (e.g. one very long paragraph): cut it into page-high strips. */
async function drawSliced(node: HTMLElement, rect: DOMRect, ctx: Ctx): Promise<void> {
  const canvas = await capture(node, ctx);
  const x = M_L + (rect.left - ctx.sheetLeft) * MM_PER_PX;
  const wMm = rect.width * MM_PER_PX;
  const pxPerMm = canvas.width / wMm;
  const stripPx = Math.floor(CONTENT_H * pxPerMm);
  for (let off = 0; off < canvas.height; off += stripPx) {
    const hPx = Math.min(stripPx, canvas.height - off);
    const strip = document.createElement('canvas');
    strip.width = canvas.width;
    strip.height = hPx;
    const c2d = strip.getContext('2d');
    if (!c2d) throw new Error('Canvas 2D context unavailable');
    c2d.fillStyle = '#ffffff';
    c2d.fillRect(0, 0, strip.width, strip.height);
    c2d.drawImage(canvas, 0, off, canvas.width, hPx, 0, 0, canvas.width, hPx);
    if (off > 0) newPage(ctx, true);
    ctx.pdf.addImage(strip.toDataURL('image/jpeg', 0.8), 'JPEG', x, ctx.y, wMm, hPx / pxPerMm);
    ctx.y += hPx / pxPerMm;
    strip.width = strip.height = 0;
  }
  canvas.width = canvas.height = 0;
}
