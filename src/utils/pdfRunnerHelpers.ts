import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export { pdfjsLib };

/**
 * Normalizes and filters any string so pdf-lib StandardFonts (WinAnsi / Windows-1252)
 * never throw "WinAnsi cannot encode ..." on symbols like ₹, →, emojis, or CJK/Indic scripts.
 */
export function sanitizePdfWinAnsiText(input: string): string {
  if (!input) return '';
  const replaced = String(input)
    .replace(/\u20B9/g, 'Rs.')
    .replace(/\u20AC/g, 'EUR ')
    .replace(/\u00A3/g, 'GBP ')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ');

  // Keep printable ASCII (0x20-0x7E), newline/tab, and supported Latin-1 supplement + WinAnsi punctuation
  let out = '';
  for (const ch of replaced) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      ch === '\n' ||
      ch === '\r' ||
      ch === '\t' ||
      (code >= 0x20 && code <= 0x7e) ||
      (code >= 0xa0 && code <= 0xff) ||
      code === 0x2022 /* bullet */ ||
      code === 0x2122 /* trademark */
    ) {
      out += ch;
    } else {
      out += '?';
    }
  }
  return out;
}

export function downloadBytes(data: Uint8Array | Blob | string, filename: string, mimeType = 'application/pdf') {
  const blob =
    data instanceof Blob
      ? data
      : typeof data === 'string'
      ? new Blob([data], { type: mimeType })
      : new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export interface ExtractedTextLine {
  text: string;
  fontSize: number;
  x: number;
  y: number;
}

export interface ExtractedPageContent {
  pageNumber: number;
  text: string;
  lines: ExtractedTextLine[];
  width: number;
  height: number;
}

export async function extractPdfPagesContent(bytes: Uint8Array): Promise<ExtractedPageContent[]> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const pages: ExtractedPageContent[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();

    const rawItems = (textContent.items as any[]).filter((item) => typeof item.str === 'string' && item.str.trim().length > 0);

    // Group items roughly by Y coordinate into lines
    const lineMap = new Map<number, { str: string; x: number; fontSize: number }[]>();
    for (const item of rawItems) {
      const y = Math.round((item.transform?.[5] ?? 0) / 4) * 4;
      const x = item.transform?.[4] ?? 0;
      const fontSize = Math.abs(item.transform?.[0] ?? item.height ?? 11) || 11;
      if (!lineMap.has(y)) lineMap.set(y, []);
      lineMap.get(y)!.push({ str: item.str, x, fontSize });
    }

    const sortedYs = Array.from(lineMap.keys()).sort((a, b) => b - a);
    const lines: ExtractedTextLine[] = sortedYs.map((y) => {
      const parts = lineMap.get(y)!.sort((a, b) => a.x - b.x);
      const text = parts.map((p) => p.str).join(' ').replace(/\s+/g, ' ').trim();
      const avgFont = parts.reduce((acc, p) => acc + p.fontSize, 0) / parts.length;
      return { text, fontSize: avgFont, x: parts[0]?.x ?? 0, y };
    });

    pages.push({
      pageNumber: i,
      text: lines.map((l) => l.text).join('\n'),
      lines,
      width: viewport.width,
      height: viewport.height,
    });
  }

  return pages;
}

export async function renderPdfPagePreview(
  bytes: Uint8Array,
  pageNumber = 1,
  scale = 1.2
): Promise<{ dataUrl: string; width: number; height: number; totalPages: number }> {
  const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const safePage = Math.max(1, Math.min(pageNumber, pdf.numPages));
  const page = await pdf.getPage(safePage);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
    totalPages: pdf.numPages,
  };
}

export async function createDemoPdf(title = 'ToolVault Document', pageCount = 3): Promise<{ bytes: Uint8Array; name: string }> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const sampleParagraphs = [
    'Quarterly Digital Product Summary & Architecture Review. All processing executes locally inside the browser without external API dependencies.',
    'Key Highlights: Faster client-side rendering, 100% file privacy, offline capability, and instant PDF transformation workflows.',
    'Action Items: Review page layouts, verify cryptographic signatures, archive as PDF/A, and export clean team reports.'
  ];

  for (let i = 1; i <= pageCount; i++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 40, y: 745, width: 515, height: 55, color: rgb(0.24, 0.28, 0.78) });
    page.drawText(`${title} — Page ${i}`, { x: 56, y: 766, size: 18, font: bold, color: rgb(1, 1, 1) });
    page.drawText(`Section ${i}: Local Workspace Report`, { x: 48, y: 705, size: 14, font: bold, color: rgb(0.1, 0.14, 0.24) });
    page.drawText(sampleParagraphs[(i - 1) % sampleParagraphs.length], {
      x: 48,
      y: 675,
      size: 11,
      font: regular,
      color: rgb(0.25, 0.3, 0.4),
      maxWidth: 495,
      lineHeight: 16,
    });
    page.drawText(`Confidential Ref: TV-${1000 + i} · Contact: team@toolvault.io · Budget: INR 45,000`, {
      x: 48,
      y: 610,
      size: 10.5,
      font: regular,
      color: rgb(0.35, 0.4, 0.5),
    });
  }

  const bytes = await doc.save();
  return { bytes, name: 'sample-document.pdf' };
}

export async function createDemoFormPdf(): Promise<{ bytes: Uint8Array; name: string }> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  page.drawText('ToolVault Fillable Registration Form', { x: 50, y: 780, size: 20, font: bold, color: rgb(0.15, 0.2, 0.35) });
  page.drawText('Fill the interactive form fields directly inside your browser.', { x: 50, y: 755, size: 11, font: regular, color: rgb(0.4, 0.45, 0.55) });

  const form = doc.getForm();

  page.drawText('Full Name:', { x: 50, y: 705, size: 11, font: bold });
  const nameField = form.createTextField('full_name');
  nameField.setText('Alex Rivera');
  nameField.addToPage(page, { x: 160, y: 695, width: 320, height: 24 });

  page.drawText('Email Address:', { x: 50, y: 655, size: 11, font: bold });
  const emailField = form.createTextField('email_address');
  emailField.setText('alex@example.com');
  emailField.addToPage(page, { x: 160, y: 645, width: 320, height: 24 });

  page.drawText('Organization:', { x: 50, y: 605, size: 11, font: bold });
  const orgField = form.createTextField('organization');
  orgField.setText('ToolVault Studio');
  orgField.addToPage(page, { x: 160, y: 595, width: 320, height: 24 });

  page.drawText('Approve Terms:', { x: 50, y: 555, size: 11, font: bold });
  const agreeBox = form.createCheckBox('agree_terms');
  agreeBox.check();
  agreeBox.addToPage(page, { x: 160, y: 550, width: 18, height: 18 });

  const bytes = await doc.save();
  return { bytes, name: 'sample-fillable-form.pdf' };
}
