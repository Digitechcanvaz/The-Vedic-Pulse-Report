// src/lib/pdf.ts — client-side PDF from the hidden A4 report container (#pdf-root). Works for English, Hindi and Bengali
// because the browser renders the text. Lazy-loads html2pdf.js (~265 KB gzip) only when the user taps Download.
export async function downloadReportPdf(el: HTMLElement, fileName: string): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const { default: html2pdf } = await import('html2pdf.js');
  const lowMemory = ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4) <= 2;
  const opt = {
    margin: [10, 10, 14, 10],
    filename: fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`,
    image: { type: 'jpeg', quality: 0.92 },
    html2canvas: { scale: lowMemory ? 1.5 : 2, useCORS: true, backgroundColor: '#ffffff', windowWidth: 794 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['css', 'legacy'], avoid: ['.avoid-break', 'tr', 'h2', 'h3'] },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const worker: any = (html2pdf as any)().set(opt).from(el).toPdf();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await worker.get('pdf').then((pdf: any) => {
    const n = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      pdf.setPage(i);
      pdf.setFontSize(8);
      pdf.setTextColor(120);
      pdf.text(`The Vedic Pulse  |  Page ${i} of ${n}`, pdf.internal.pageSize.getWidth() / 2, pdf.internal.pageSize.getHeight() - 6, { align: 'center' });
    }
  });
  await worker.save();
}
