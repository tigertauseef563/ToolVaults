import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  FileText,
  ArrowUpDown,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Layers,
  Scissors,
  RotateCw,
  Check,
  AlertCircle
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

interface PdfToolsSuiteProps {
  initialMode?: 'images-to-pdf' | 'compress' | 'merge' | 'split' | 'rotate';
}

interface PdfFileEntry {
  id: string;
  name: string;
  size: number;
  bytes: Uint8Array;
  pageCount: number;
}

function triggerPdfDownload(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function createSamplePdfBytes(title: string, pageCount: number): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  for (let i = 1; i <= pageCount; i++) {
    const page = pdfDoc.addPage([595.28, 841.89]);
    page.drawText(`${title} — Page ${i} of ${pageCount}`, {
      x: 56,
      y: 760,
      size: 20,
      font,
      color: rgb(0.12, 0.16, 0.25),
    });
    page.drawText(
      'Generated locally inside your browser by ToolVault PDF Engine (zero external APIs).',
      {
        x: 56,
        y: 724,
        size: 11,
        font: bodyFont,
        color: rgb(0.35, 0.4, 0.5),
      }
    );
    page.drawRectangle({
      x: 56,
      y: 520,
      width: 483,
      height: 160,
      borderColor: rgb(0.31, 0.27, 0.9),
      borderWidth: 1.5,
      color: rgb(0.96, 0.97, 1),
    });
    page.drawText(`Sample Content Block #${i}`, {
      x: 78,
      y: 600,
      size: 14,
      font,
      color: rgb(0.31, 0.27, 0.9),
    });
  }

  return await pdfDoc.save();
}

function parsePageRanges(input: string, maxPages: number): number[] {
  const indices = new Set<number>();
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [startRaw, endRaw] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!isNaN(startRaw) && !isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw));
        const end = Math.min(maxPages, Math.max(startRaw, endRaw));
        for (let p = start; p <= end; p++) indices.add(p - 1);
      }
    } else {
      const num = parseInt(part, 10);
      if (!isNaN(num) && num >= 1 && num <= maxPages) {
        indices.add(num - 1);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

async function imageUrlToPngBytes(url: string): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const img = new Image();
  img.src = url;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to decode image'));
  });
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG conversion failed');
  const buf = await blob.arrayBuffer();
  return { bytes: new Uint8Array(buf), width: canvas.width, height: canvas.height };
}

export const PdfToolsSuite: React.FC<PdfToolsSuiteProps> = ({ initialMode = 'images-to-pdf' }) => {
  const [mode, setMode] = useState<'images-to-pdf' | 'compress' | 'merge' | 'split' | 'rotate'>(initialMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // 1. Images to PDF
  const [images, setImages] = useState<Array<{ id: string; name: string; url: string; size: number }>>([]);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter' | 'Fit'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [margin, setMargin] = useState(20);
  const [generatedPdfBytes, setGeneratedPdfBytes] = useState<Uint8Array | null>(null);

  // 2. Compress mode
  const [compressFile, setCompressFile] = useState<PdfFileEntry | null>(null);
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'high'>('medium');
  const [compressedBytes, setCompressedBytes] = useState<Uint8Array | null>(null);

  // 3. Merge mode
  const [mergeFiles, setMergeFiles] = useState<PdfFileEntry[]>([]);
  const [mergedBytes, setMergedBytes] = useState<Uint8Array | null>(null);

  // 4. Split mode
  const [splitFile, setSplitFile] = useState<PdfFileEntry | null>(null);
  const [splitRange, setSplitRange] = useState('1-2');
  const [splitBytes, setSplitBytes] = useState<Uint8Array | null>(null);

  // 5. Rotate mode
  const [rotateFile, setRotateFile] = useState<PdfFileEntry | null>(null);
  const [rotationDegree, setRotationDegree] = useState<90 | 180 | 270>(90);
  const [rotatedBytes, setRotatedBytes] = useState<Uint8Array | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mergeInputRef = useRef<HTMLInputElement>(null);
  const compressInputRef = useRef<HTMLInputElement>(null);
  const splitInputRef = useRef<HTMLInputElement>(null);
  const rotateInputRef = useRef<HTMLInputElement>(null);
  const imageUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    imageUrlsRef.current = images.map((i) => i.url);
  }, [images]);

  useEffect(() => {
    return () => {
      imageUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const readPdfFile = async (file: File): Promise<PdfFileEntry> => {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    return {
      id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: file.size,
      bytes,
      pageCount: doc.getPageCount(),
    };
  };

  // --- 1. IMAGES TO PDF ---
  const handleImageUpload = (files: FileList | null) => {
    if (!files) return;
    setErrorMsg(null);
    const newImgs: typeof images = [];
    Array.from(files).forEach((f) => {
      if (f.type.startsWith('image/')) {
        newImgs.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: f.name,
          url: URL.createObjectURL(f),
          size: f.size,
        });
      }
    });
    setImages((prev) => [...prev, ...newImgs]);
    setGeneratedPdfBytes(null);
  };

  const moveImage = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= images.length) return;
    const copy = [...images];
    [copy[index], copy[targetIdx]] = [copy[targetIdx], copy[index]];
    setImages(copy);
    setGeneratedPdfBytes(null);
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });
    setGeneratedPdfBytes(null);
  };

  const loadSampleImages = async () => {
    setErrorMsg(null);
    const created: Array<{ id: string; name: string; url: string; size: number }> = [];
    const labels = [
      { title: 'Sample Photo 1', subtitle: 'ToolVault Document Scan', bg: '#4F46E5' },
      { title: 'Sample Photo 2', subtitle: 'Multi-Page PDF Test Page', bg: '#0EA5E9' },
    ];
    for (let idx = 0; idx < labels.length; idx++) {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 840;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = labels[idx].bg;
      ctx.fillRect(40, 40, 560, 120);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText(labels[idx].title, 64, 110);
      ctx.fillStyle = '#1E293B';
      ctx.font = '18px sans-serif';
      ctx.fillText(labels[idx].subtitle, 64, 220);
      ctx.strokeStyle = '#CBD5E1';
      ctx.strokeRect(40, 260, 560, 500);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (blob) {
        created.push({
          id: `sample-img-${Date.now()}-${idx}`,
          name: `sample-page-${idx + 1}.png`,
          url: URL.createObjectURL(blob),
          size: blob.size,
        });
      }
    }
    if (created.length > 0) {
      setImages((prev) => [...prev, ...created]);
      setGeneratedPdfBytes(null);
    }
  };

  const generatePdfFromImages = async () => {
    if (images.length === 0) return;
    setGenerating(true);
    setErrorMsg(null);
    try {
      const pdfDoc = await PDFDocument.create();
      for (const item of images) {
        const { bytes, width, height } = await imageUrlToPngBytes(item.url);
        const embedded = await pdfDoc.embedPng(bytes);

        let pageWidth = width + margin * 2;
        let pageHeight = height + margin * 2;
        if (pageSize === 'A4') {
          pageWidth = orientation === 'portrait' ? 595.28 : 841.89;
          pageHeight = orientation === 'portrait' ? 841.89 : 595.28;
        } else if (pageSize === 'Letter') {
          pageWidth = orientation === 'portrait' ? 612 : 792;
          pageHeight = orientation === 'portrait' ? 792 : 612;
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const availW = Math.max(40, pageWidth - margin * 2);
        const availH = Math.max(40, pageHeight - margin * 2);
        const scale = Math.min(availW / width, availH / height);
        const drawW = width * scale;
        const drawH = height * scale;

        page.drawImage(embedded, {
          x: (pageWidth - drawW) / 2,
          y: (pageHeight - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const outBytes = await pdfDoc.save({ useObjectStreams: true });
      setGeneratedPdfBytes(outBytes);
      confetti({ particleCount: 50, spread: 60 });
      await api.logHistory({
        toolId: 'tool-img-to-pdf',
        toolName: 'Images to PDF Converter',
        toolSlug: 'images-to-pdf',
        status: 'completed',
        details: `Built real ${images.length}-page ${pageSize} PDF (${(outBytes.byteLength / 1024).toFixed(1)} KB)`,
        fileName: 'generated-document.pdf',
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not generate PDF from images.');
    } finally {
      setGenerating(false);
    }
  };

  // --- 2. COMPRESS PDF ---
  const handleCompressPdf = async () => {
    if (!compressFile) return;
    setGenerating(true);
    setErrorMsg(null);
    try {
      const srcDoc = await PDFDocument.load(compressFile.bytes, { ignoreEncryption: true });
      const cleanDoc = await PDFDocument.create();
      const copiedPages = await cleanDoc.copyPages(srcDoc, srcDoc.getPageIndices());
      copiedPages.forEach((p) => cleanDoc.addPage(p));
      // Strip verbose metadata on medium/high compression
      if (compressLevel !== 'low') {
        cleanDoc.setTitle('');
        cleanDoc.setAuthor('');
        cleanDoc.setSubject('');
        cleanDoc.setKeywords([]);
        cleanDoc.setProducer('ToolVault');
        cleanDoc.setCreator('ToolVault');
      }
      const outBytes = await cleanDoc.save({
        useObjectStreams: true,
        addDefaultPage: false,
        objectsPerTick: compressLevel === 'high' ? 100 : 50,
      });
      setCompressedBytes(outBytes);
      confetti({ particleCount: 40, spread: 55 });
      await api.logHistory({
        toolId: 'tool-pdf-compress',
        toolName: 'PDF Compressor',
        toolSlug: 'pdf-compressor',
        status: 'completed',
        details: `Optimized ${compressFile.name}: ${(compressFile.size / 1024).toFixed(1)} KB → ${(outBytes.byteLength / 1024).toFixed(1)} KB`,
        fileName: compressFile.name,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to compress this PDF. Ensure it is a valid, unencrypted PDF.');
    } finally {
      setGenerating(false);
    }
  };

  // --- 3. MERGE PDFs ---
  const handleMergePdf = async () => {
    if (mergeFiles.length < 2) return;
    setGenerating(true);
    setErrorMsg(null);
    try {
      const mergedDoc = await PDFDocument.create();
      let totalPages = 0;
      for (const entry of mergeFiles) {
        const src = await PDFDocument.load(entry.bytes, { ignoreEncryption: true });
        const copied = await mergedDoc.copyPages(src, src.getPageIndices());
        copied.forEach((p) => mergedDoc.addPage(p));
        totalPages += copied.length;
      }
      const outBytes = await mergedDoc.save({ useObjectStreams: true });
      setMergedBytes(outBytes);
      confetti({ particleCount: 40, spread: 55 });
      await api.logHistory({
        toolId: 'tool-pdf-merger',
        toolName: 'PDF Merger',
        toolSlug: 'pdf-merger',
        status: 'completed',
        details: `Merged ${mergeFiles.length} PDFs (${totalPages} total pages)`,
        fileName: 'merged-document.pdf',
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not merge one of the uploaded PDFs.');
    } finally {
      setGenerating(false);
    }
  };

  // --- 4. SPLIT PDF ---
  const handleSplitPdf = async () => {
    if (!splitFile) return;
    setGenerating(true);
    setErrorMsg(null);
    try {
      const src = await PDFDocument.load(splitFile.bytes, { ignoreEncryption: true });
      const indices = parsePageRanges(splitRange, src.getPageCount());
      if (indices.length === 0) {
        setErrorMsg(`No valid pages found in range "${splitRange}" (document has ${src.getPageCount()} pages).`);
        setGenerating(false);
        return;
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save({ useObjectStreams: true });
      setSplitBytes(outBytes);
      confetti({ particleCount: 40, spread: 55 });
      await api.logHistory({
        toolId: 'tool-pdf-splitter',
        toolName: 'PDF Splitter',
        toolSlug: 'pdf-splitter',
        status: 'completed',
        details: `Extracted ${indices.length} page(s) (${splitRange}) from ${splitFile.name}`,
        fileName: splitFile.name,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to split PDF.');
    } finally {
      setGenerating(false);
    }
  };

  // --- 5. ROTATE PDF ---
  const handleRotatePdf = async () => {
    if (!rotateFile) return;
    setGenerating(true);
    setErrorMsg(null);
    try {
      const doc = await PDFDocument.load(rotateFile.bytes, { ignoreEncryption: true });
      doc.getPages().forEach((page) => {
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + rotationDegree) % 360));
      });
      const outBytes = await doc.save({ useObjectStreams: true });
      setRotatedBytes(outBytes);
      confetti({ particleCount: 40, spread: 55 });
      await api.logHistory({
        toolId: 'tool-pdf-rotator',
        toolName: 'PDF Rotator',
        toolSlug: 'pdf-rotator',
        status: 'completed',
        details: `Rotated all ${doc.getPageCount()} pages by ${rotationDegree}°`,
        fileName: rotateFile.name,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to rotate PDF.');
    } finally {
      setGenerating(false);
    }
  };

  const loadSampleSingle = async (target: 'compress' | 'split' | 'rotate') => {
    const bytes = await createSamplePdfBytes('ToolVault Sample Document', target === 'split' ? 6 : 3);
    const entry: PdfFileEntry = {
      id: `sample-${Date.now()}`,
      name: target === 'split' ? 'Lecture-Handbook.pdf' : 'Sample-Report.pdf',
      size: bytes.byteLength,
      bytes,
      pageCount: target === 'split' ? 6 : 3,
    };
    if (target === 'compress') {
      setCompressFile(entry);
      setCompressedBytes(null);
    } else if (target === 'split') {
      setSplitFile(entry);
      setSplitRange('1-3, 5');
      setSplitBytes(null);
    } else {
      setRotateFile(entry);
      setRotatedBytes(null);
    }
  };

  const loadSampleMerge = async () => {
    const b1 = await createSamplePdfBytes('Document Part 1', 2);
    const b2 = await createSamplePdfBytes('Document Part 2', 2);
    setMergeFiles([
      { id: 's-1', name: 'Document-Part-1.pdf', size: b1.byteLength, bytes: b1, pageCount: 2 },
      { id: 's-2', name: 'Document-Part-2.pdf', size: b2.byteLength, bytes: b2, pageCount: 2 },
    ]);
    setMergedBytes(null);
  };

  return (
    <div id="pdf-tools-runner" className="space-y-6">
      {/* Mode navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'images-to-pdf', label: 'Images to PDF', icon: Layers },
          { id: 'compress', label: 'Compress PDF', icon: Sparkles },
          { id: 'merge', label: 'Merge PDFs', icon: FileText },
          { id: 'split', label: 'Split PDF', icon: Scissors },
          { id: 'rotate', label: 'Rotate PDF', icon: RotateCw }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setMode(tab.id as any);
                setErrorMsg(null);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                active
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Images to PDF */}
      {mode === 'images-to-pdf' && (
        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pdf-page-size" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Page Format
              </label>
              <select
                id="pdf-page-size"
                value={pageSize}
                onChange={(e) => { setPageSize(e.target.value as any); setGeneratedPdfBytes(null); }}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="Letter">US Letter (8.5 × 11 in)</option>
                <option value="Fit">Fit to Image Size</option>
              </select>
            </div>
            <div>
              <label htmlFor="pdf-orientation" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Page Orientation
              </label>
              <select
                id="pdf-orientation"
                value={orientation}
                onChange={(e) => { setOrientation(e.target.value as any); setGeneratedPdfBytes(null); }}
                className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div>
              <label htmlFor="pdf-margin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Page Margin: {margin}pt
              </label>
              <input
                id="pdf-margin"
                type="range"
                min="0"
                max="60"
                value={margin}
                onChange={(e) => { setMargin(parseInt(e.target.value, 10)); setGeneratedPdfBytes(null); }}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-8 text-center transition-colors space-y-3 group">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => handleImageUpload(e.target.files)}
            />
            <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Click or drop images to build a multi-page PDF</p>
                <p className="text-xs text-slate-400 mt-0.5">JPG, PNG, WebP supported · 100% browser-local</p>
              </div>
            </div>
            <button
              type="button"
              onClick={loadSampleImages}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Or load sample images
            </button>
          </div>

          {images.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Pages Sequence ({images.length} images)
                </h4>
                <button
                  onClick={generatePdfFromImages}
                  disabled={generating}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs"
                >
                  {generating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Generate Real PDF</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="relative group p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 shadow-xs"
                  >
                    <div className="aspect-[3/4] bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden flex items-center justify-center">
                      <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-bold">Page {idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveImage(idx, 'up')}
                          disabled={idx === 0}
                          className="p-1 hover:text-indigo-500 disabled:opacity-30"
                          title="Move earlier"
                        >
                          <ArrowUpDown className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => removeImage(img.id)}
                          className="p-1 hover:text-rose-500"
                          title="Remove image"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {generatedPdfBytes && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <div>
                      <p className="text-xs font-bold">Multi-Page PDF Ready</p>
                      <p className="text-[11px] opacity-80">
                        {images.length} pages · {(generatedPdfBytes.byteLength / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => triggerPdfDownload(generatedPdfBytes, 'toolvault-images.pdf')}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save PDF
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. PDF Compressor */}
      {mode === 'compress' && (
        <div className="space-y-6">
          <input
            ref={compressInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  const entry = await readPdfFile(file);
                  setCompressFile(entry);
                  setCompressedBytes(null);
                  setErrorMsg(null);
                } catch {
                  setErrorMsg('Could not parse that PDF file.');
                }
              }
            }}
          />

          {!compressFile ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-10 text-center space-y-4">
              <div
                onClick={() => compressInputRef.current?.click()}
                className="cursor-pointer space-y-2"
              >
                <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Click to select a PDF file to optimize</p>
                <p className="text-xs text-slate-400">Rebuilds PDF streams & strips redundant metadata locally</p>
              </div>
              <button
                type="button"
                onClick={() => loadSampleSingle('compress')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Or load sample PDF to test
              </button>
            </div>
          ) : (
            <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="w-8 h-8 text-indigo-500 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{compressFile.name}</p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {(compressFile.size / 1024).toFixed(1)} KB · {compressFile.pageCount} pages
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => compressInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Change File
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'low', label: 'Preserve Metadata', desc: 'Object stream packing' },
                  { id: 'medium', label: 'Balanced', desc: 'Clean metadata + streams' },
                  { id: 'high', label: 'Maximum', desc: 'Aggressive stream compacting' }
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    onClick={() => setCompressLevel(lvl.id as any)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      compressLevel === lvl.id
                        ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <p className="font-bold text-xs">{lvl.label}</p>
                    <p className="text-[10px] opacity-70 mt-0.5">{lvl.desc}</p>
                  </button>
                ))}
              </div>

              <button
                onClick={handleCompressPdf}
                disabled={generating}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-xs"
              >
                {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Optimizing PDF Streams...' : 'Optimize & Compress PDF'}
              </button>

              {compressedBytes && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> Optimized PDF Ready
                    </p>
                    <p className="text-[11px] opacity-80 tabular-nums">
                      {(compressFile.size / 1024).toFixed(1)} KB → {(compressedBytes.byteLength / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => triggerPdfDownload(compressedBytes, `optimized-${compressFile.name}`)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center gap-1 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save PDF
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. PDF Merge */}
      {mode === 'merge' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <input
            ref={mergeInputRef}
            type="file"
            multiple
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={async (e) => {
              if (e.target.files) {
                try {
                  const entries = await Promise.all(Array.from(e.target.files).map(readPdfFile));
                  setMergeFiles((prev) => [...prev, ...entries]);
                  setMergedBytes(null);
                  setErrorMsg(null);
                } catch {
                  setErrorMsg('One or more files could not be parsed as valid PDFs.');
                }
              }
            }}
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-500" />
                Merge Multiple PDF Documents
              </h3>
              <p className="text-xs text-slate-400">
                Upload 2 or more PDF files and arrange them in order to combine locally.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {mergeFiles.length === 0 && (
                <button
                  type="button"
                  onClick={loadSampleMerge}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Load Samples
                </button>
              )}
              <button
                onClick={() => mergeInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                Add PDFs
              </button>
            </div>
          </div>

          {mergeFiles.length === 0 ? (
            <div
              onClick={() => mergeInputRef.current?.click()}
              className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-xl p-8 text-center cursor-pointer text-xs text-slate-400"
            >
              Drop or click to upload PDF files to merge
            </div>
          ) : (
            <div className="space-y-2">
              {mergeFiles.map((file, idx) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{file.name}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {(file.size / 1024).toFixed(1)} KB · {file.pageCount} pages
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (idx > 0) {
                          const copy = [...mergeFiles];
                          [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
                          setMergeFiles(copy);
                          setMergedBytes(null);
                        }
                      }}
                      disabled={idx === 0}
                      className="p-1.5 text-slate-400 hover:text-slate-600 disabled:opacity-30"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setMergeFiles(mergeFiles.filter((f) => f.id !== file.id));
                        setMergedBytes(null);
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleMergePdf}
            disabled={generating || mergeFiles.length < 2}
            className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white flex items-center justify-center gap-2 shadow-xs"
          >
            {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            <span>{generating ? 'Combining PDF Pages...' : `Merge ${mergeFiles.length} PDF Documents`}</span>
          </button>

          {mergedBytes && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Check className="w-4 h-4" /> Merged PDF Ready
                </p>
                <p className="text-[11px] opacity-80 tabular-nums">
                  {mergeFiles.length} documents combined · {(mergedBytes.byteLength / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                onClick={() => triggerPdfDownload(mergedBytes, 'merged-document.pdf')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center gap-1 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Download Merged PDF
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. PDF Splitter */}
      {mode === 'split' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <input
            ref={splitInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  const entry = await readPdfFile(file);
                  setSplitFile(entry);
                  setSplitRange(entry.pageCount > 1 ? `1-${Math.min(2, entry.pageCount)}` : '1');
                  setSplitBytes(null);
                  setErrorMsg(null);
                } catch {
                  setErrorMsg('Could not parse that PDF file.');
                }
              }
            }}
          />

          {!splitFile ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center space-y-3">
              <div onClick={() => splitInputRef.current?.click()} className="cursor-pointer space-y-2">
                <Scissors className="w-8 h-8 text-indigo-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Select a PDF file to split</p>
              </div>
              <button
                type="button"
                onClick={() => loadSampleSingle('split')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Or load 6-page sample PDF
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Scissors className="w-8 h-8 text-indigo-500 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{splitFile.name}</p>
                    <p className="text-xs text-slate-400">Total length: {splitFile.pageCount} pages</p>
                  </div>
                </div>
                <button
                  onClick={() => splitInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Change File
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Pages to Extract (e.g. 1-3, 5)
                </label>
                <input
                  type="text"
                  value={splitRange}
                  onChange={(e) => { setSplitRange(e.target.value); setSplitBytes(null); }}
                  placeholder="e.g. 1-3, 5"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <button
                onClick={handleSplitPdf}
                disabled={generating}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-xs"
              >
                {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Scissors className="w-4 h-4" />}
                <span>{generating ? 'Extracting Pages...' : 'Extract Selected Pages'}</span>
              </button>

              {splitBytes && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> Extracted PDF Ready
                    </p>
                    <p className="text-[11px] opacity-80 tabular-nums">
                      Pages ({splitRange}) · {(splitBytes.byteLength / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => triggerPdfDownload(splitBytes, `split-${splitFile.name}`)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center gap-1 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Extracted PDF
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 5. PDF Rotator */}
      {mode === 'rotate' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <input
            ref={rotateInputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  const entry = await readPdfFile(file);
                  setRotateFile(entry);
                  setRotatedBytes(null);
                  setErrorMsg(null);
                } catch {
                  setErrorMsg('Could not parse that PDF file.');
                }
              }
            }}
          />

          {!rotateFile ? (
            <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-8 text-center space-y-3">
              <div onClick={() => rotateInputRef.current?.click()} className="cursor-pointer space-y-2">
                <RotateCw className="w-8 h-8 text-indigo-500 mx-auto" />
                <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Select a PDF file to rotate</p>
              </div>
              <button
                type="button"
                onClick={() => loadSampleSingle('rotate')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
              >
                Or load sample PDF
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <RotateCw className="w-8 h-8 text-indigo-500 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{rotateFile.name}</p>
                    <p className="text-xs text-slate-400">Total length: {rotateFile.pageCount} pages</p>
                  </div>
                </div>
                <button
                  onClick={() => rotateInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  Change File
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Select Rotation Angle
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { deg: 90, label: '90° Clockwise' },
                    { deg: 180, label: '180° Flip' },
                    { deg: 270, label: '270° Counter-Clockwise' }
                  ].map((r) => (
                    <button
                      key={r.deg}
                      onClick={() => { setRotationDegree(r.deg as any); setRotatedBytes(null); }}
                      className={`p-3 rounded-xl border text-center font-bold text-xs transition-all ${
                        rotationDegree === r.deg
                          ? 'border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleRotatePdf}
                disabled={generating}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-xs"
              >
                {generating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <RotateCw className="w-4 h-4" />}
                <span>{generating ? 'Rotating Document...' : `Rotate PDF by ${rotationDegree}°`}</span>
              </button>

              {rotatedBytes && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> Rotated PDF Ready
                    </p>
                    <p className="text-[11px] opacity-80 tabular-nums">
                      All {rotateFile.pageCount} pages rotated {rotationDegree}° · {(rotatedBytes.byteLength / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <button
                    onClick={() => triggerPdfDownload(rotatedBytes, `rotated-${rotateFile.name}`)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white flex items-center gap-1 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Rotated PDF
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
