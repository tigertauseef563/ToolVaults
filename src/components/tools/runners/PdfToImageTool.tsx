import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  FileImage,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Sparkles
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

async function createSampleMultiPagePdf(): Promise<{ bytes: Uint8Array; name: string }> {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);

  const accents = [
    rgb(0.31, 0.27, 0.9),
    rgb(0.06, 0.52, 0.45),
    rgb(0.85, 0.32, 0.22)
  ];

  for (let i = 1; i <= 3; i++) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({
      x: 40,
      y: 740,
      width: 515,
      height: 60,
      color: accents[i - 1],
    });
    page.drawText(`ToolVault Sample PDF — Page ${i}`, {
      x: 60,
      y: 763,
      size: 18,
      font: bold,
      color: rgb(1, 1, 1),
    });
    page.drawText('Client-Side PDF-to-Image Rendering Test Sheet', {
      x: 44,
      y: 700,
      size: 13,
      font: bold,
      color: rgb(0.12, 0.16, 0.24),
    });
    page.drawText(
      `This page (${i} of 3) was generated directly in your browser and can be exported to PNG, JPEG, or WebP.`,
      {
        x: 44,
        y: 675,
        size: 10.5,
        font: regular,
        color: rgb(0.35, 0.4, 0.5),
      }
    );
    page.drawRectangle({
      x: 44,
      y: 440,
      width: 507,
      height: 190,
      borderColor: accents[i - 1],
      borderWidth: 2,
      color: rgb(0.97, 0.98, 1),
    });
    page.drawText(`Diagram / Preview Area #${i}`, {
      x: 205,
      y: 530,
      size: 15,
      font: bold,
      color: accents[i - 1],
    });
  }

  return { bytes: await doc.save(), name: 'Sample-Document-3Pages.pdf' };
}

export const PdfToImageTool: React.FC = () => {
  const [fileName, setFileName] = useState<string>('');
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [format, setFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [scale, setScale] = useState<number>(2);
  const [converting, setConverting] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [renderedPages, setRenderedPages] = useState<RenderedPage[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const loadPdfBytes = async (bytes: Uint8Array, name: string) => {
    setErrorMsg(null);
    setRenderedPages([]);
    try {
      const loadingTask = pdfjsLib.getDocument({ data: bytes.slice() });
      const pdfDoc = await loadingTask.promise;
      setPdfBytes(bytes);
      setFileName(name);
      setPageCount(pdfDoc.numPages);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not open this PDF file. Please ensure it is valid and unencrypted.');
    }
  };

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    await loadPdfBytes(new Uint8Array(buffer), file.name);
  };

  const handleLoadSample = async () => {
    const sample = await createSampleMultiPagePdf();
    await loadPdfBytes(sample.bytes, sample.name);
  };

  const handleConvert = async () => {
    if (!pdfBytes) return;
    setConverting(true);
    setErrorMsg(null);
    setRenderedPages([]);

    try {
      const loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice() });
      const pdfDoc = await loadingTask.promise;
      const total = pdfDoc.numPages;
      const mimeType = `image/${format}`;
      const results: RenderedPage[] = [];

      for (let pageNum = 1; pageNum <= total; pageNum++) {
        setProgress({ current: pageNum, total });
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('2D canvas context unavailable');

        if (format === 'jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;

        const dataUrl = canvas.toDataURL(mimeType, 0.92);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        results.push({
          pageNumber: pageNum,
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          sizeKb: Math.max(1, Math.round(approxBytes / 1024)),
        });
      }

      setRenderedPages(results);
      confetti({ particleCount: 45, spread: 60 });

      await api.logHistory({
        toolId: 'tool-pdf-to-image',
        toolName: 'PDF to Image Converter',
        toolSlug: 'pdf-to-image',
        status: 'completed',
        details: `Converted ${total} PDF page(s) to ${format.toUpperCase()} at ${scale}x resolution`,
        fileName,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to render PDF pages into images.');
    } finally {
      setConverting(false);
      setProgress(null);
    }
  };

  const downloadPage = (page: RenderedPage) => {
    const base = fileName.replace(/\.pdf$/i, '') || 'document';
    const a = document.createElement('a');
    a.href = page.dataUrl;
    a.download = `${base}-page-${page.pageNumber}.${format}`;
    a.click();
  };

  const downloadAll = () => {
    renderedPages.forEach((p, idx) => {
      setTimeout(() => downloadPage(p), idx * 150);
    });
  };

  return (
    <div id="pdf-to-image-runner" className="space-y-6">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => handleFileChange(e.target.files?.[0])}
      />

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Upload or Settings */}
      {!pdfBytes ? (
        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-10 text-center space-y-4 bg-white dark:bg-slate-900">
          <div onClick={() => inputRef.current?.click()} className="cursor-pointer space-y-2.5">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
              <FileImage className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Click or upload a PDF document to convert pages to images
            </p>
            <p className="text-xs text-slate-400">
              Renders every page in browser memory to PNG, JPEG, or WebP with zero server uploads
            </p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Choose PDF File
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Load 3-Page Sample PDF
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <FileImage className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{fileName}</p>
                <p className="text-xs text-slate-400 tabular-nums">
                  {pageCount} page{pageCount === 1 ? '' : 's'} &middot; {(pdfBytes.byteLength / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => inputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Change PDF
              </button>
              <button
                onClick={() => {
                  setPdfBytes(null);
                  setRenderedPages([]);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                title="Clear file"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Output Image Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`py-2 rounded-xl text-xs font-bold uppercase border transition-all ${
                      format === fmt
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Render Resolution Scale
              </label>
              <select
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-semibold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value={1}>1x — Standard (72 DPI)</option>
                <option value={1.5}>1.5x — Crisp Web (108 DPI)</option>
                <option value={2}>2x — High Definition (144 DPI)</option>
                <option value={3}>3x — Print Quality (216 DPI)</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleConvert}
            disabled={converting}
            className="w-full py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
          >
            {converting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>
                  Rendering Page {progress?.current || 1} of {progress?.total || pageCount}...
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Convert All {pageCount} Page{pageCount === 1 ? '' : 's'} to {format.toUpperCase()}</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Rendered Output Grid */}
      {renderedPages.length > 0 && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs font-bold">
                  Converted {renderedPages.length} page{renderedPages.length === 1 ? '' : 's'} to {format.toUpperCase()}
                </p>
                <p className="text-[11px] opacity-80">Ready for individual or batch download</p>
              </div>
            </div>
            <button
              onClick={downloadAll}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Download All Images ({renderedPages.length})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {renderedPages.map((page) => (
              <div
                key={page.pageNumber}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-3 shadow-xs"
              >
                <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-800 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                  <img
                    src={page.dataUrl}
                    alt={`Page ${page.pageNumber}`}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">Page {page.pageNumber}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {page.width} &times; {page.height}px &middot; ~{page.sizeKb} KB
                    </p>
                  </div>
                  <button
                    onClick={() => downloadPage(page)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
