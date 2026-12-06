import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Camera,
  Hash,
  Droplet,
  Crop,
  Type,
  FileCheck2
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import {
  downloadBytes,
  createDemoPdf,
  createDemoFormPdf,
  renderPdfPagePreview,
  sanitizePdfWinAnsiText
} from '../../../utils/pdfRunnerHelpers';
import { clampNumber } from '../../../utils/numberInput';

export type OrganizeEditMode =
  | 'remove-pages'
  | 'extract-pages'
  | 'organize'
  | 'scan-to-pdf'
  | 'page-numbers'
  | 'watermark'
  | 'crop'
  | 'editor'
  | 'forms';

interface PdfOrganizeEditSuiteProps {
  initialMode?: OrganizeEditMode;
}

interface OrgPageItem {
  id: string;
  originalIndex: number; // 0-based
  rotation: number;
  selected: boolean;
}

interface ScanImageItem {
  id: string;
  name: string;
  dataUrl: string;
  bwFilter: boolean;
  contrast: number;
}

interface FormFieldItem {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown';
  value: string | boolean;
  options?: string[];
}

export const PdfOrganizeEditSuite: React.FC<PdfOrganizeEditSuiteProps> = ({
  initialMode = 'remove-pages',
}) => {
  const [mode, setMode] = useState<OrganizeEditMode>(initialMode);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [totalPages, setTotalPages] = useState<number>(0);
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  // Organize / Remove / Extract state
  const [pages, setPages] = useState<OrgPageItem[]>([]);

  // Scan to PDF state
  const [scanItems, setScanItems] = useState<ScanImageItem[]>([]);

  // Page Numbers state
  const [numPosition, setNumPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-right'>('bottom-center');
  const [numFormat, setNumFormat] = useState<'number' | 'of' | 'page'>('of');
  const [startNum, setStartNum] = useState<number>(1);
  const [numFontSize, setNumFontSize] = useState<number>(11);

  // Watermark state
  const [wmText, setWmText] = useState('CONFIDENTIAL · TOOLVAULT');
  const [wmOpacity, setWmOpacity] = useState(0.25);
  const [wmFontSize, setWmFontSize] = useState(42);
  const [wmAngle, setWmAngle] = useState(-35);
  const [wmColor, setWmColor] = useState<'slate' | 'red' | 'indigo'>('indigo');

  // Crop state (margins in points)
  const [cropTop, setCropTop] = useState(36);
  const [cropBottom, setCropBottom] = useState(36);
  const [cropLeft, setCropLeft] = useState(36);
  const [cropRight, setCropRight] = useState(36);

  // Edit PDF state
  const [editPageNum, setEditPageNum] = useState(1);
  const [editText, setEditText] = useState('Approved & Verified');
  const [editX, setEditX] = useState(72);
  const [editY, setEditY] = useState(700);
  const [editSize, setEditSize] = useState(16);
  const [editColor, setEditColor] = useState<'indigo' | 'emerald' | 'rose' | 'slate'>('indigo');
  const [addHighlightBox, setAddHighlightBox] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // PDF Forms state
  const [formFields, setFormFields] = useState<FormFieldItem[]>([]);
  const [flattenForm, setFlattenForm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPdfFromBytes = async (bytes: Uint8Array, name: string) => {
    setErrorMsg(null);
    setResultMsg(null);
    try {
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setPdfBytes(bytes);
      setFileName(name);
      setTotalPages(count);
      setEditPageNum(1);

      setPages(
        Array.from({ length: count }, (_, idx) => ({
          id: `pg-${idx}-${Date.now()}`,
          originalIndex: idx,
          rotation: 0,
          selected: mode === 'extract-pages' ? idx === 0 : false,
        }))
      );

      // Load form fields if in forms mode
      const form = doc.getForm();
      const rawFields = form.getFields();
      const parsed: FormFieldItem[] = rawFields.map((f) => {
        const fName = f.getName();
        const ctor = f.constructor.name;
        if (ctor.includes('CheckBox')) {
          let checked = false;
          try {
            checked = form.getCheckBox(fName).isChecked();
          } catch {}
          return { name: fName, type: 'checkbox', value: checked };
        }
        if (ctor.includes('Dropdown')) {
          let val = '';
          let opts: string[] = [];
          try {
            const dd = form.getDropdown(fName);
            opts = dd.getOptions();
            val = dd.getSelected()[0] || '';
          } catch {}
          return { name: fName, type: 'dropdown', value: val, options: opts };
        }
        let textVal = '';
        try {
          textVal = form.getTextField(fName).getText() || '';
        } catch {}
        return { name: fName, type: 'text', value: textVal };
      });
      setFormFields(parsed);

      // Render page 1 preview for editor / crop
      renderPdfPagePreview(bytes, 1, 0.9)
        .then((res) => setPreviewUrl(res.dataUrl))
        .catch(() => setPreviewUrl(null));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to parse PDF file.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (!files.length) return;
    setErrorMsg(null);
    setResultMsg(null);

    if (mode === 'scan-to-pdf') {
      const items: ScanImageItem[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.readAsDataURL(file);
        });
        items.push({
          id: `scan-${Date.now()}-${Math.random()}`,
          name: file.name,
          dataUrl,
          bwFilter: true,
          contrast: 1.35,
        });
      }
      setScanItems((prev) => [...prev, ...items]);
      e.target.value = '';
      return;
    }

    const bytes = new Uint8Array(await files[0].arrayBuffer());
    await loadPdfFromBytes(bytes, files[0].name);
    e.target.value = '';
  };

  const handleLoadSample = async () => {
    setErrorMsg(null);
    setResultMsg(null);
    if (mode === 'scan-to-pdf') {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 960;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 720, 960);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('SCANNED RECEIPT / DOCUMENT', 60, 100);
      ctx.font = '18px monospace';
      ctx.fillText('Invoice #: TV-2026-0891', 60, 160);
      ctx.fillText('Date: 2026-11-21', 60, 195);
      ctx.fillText('Amount: INR 4,188.00', 60, 230);
      ctx.strokeStyle = '#64748b';
      ctx.strokeRect(55, 270, 610, 220);
      ctx.fillText('Client-side Scan-to-PDF enhancement demo', 80, 330);
      setScanItems((prev) => [
        ...prev,
        {
          id: `scan-demo-${Date.now()}`,
          name: `scanned-page-${prev.length + 1}.png`,
          dataUrl: canvas.toDataURL('image/png'),
          bwFilter: true,
          contrast: 1.35,
        },
      ]);
      return;
    }

    if (mode === 'forms') {
      const sample = await createDemoFormPdf();
      await loadPdfFromBytes(sample.bytes, sample.name);
      return;
    }

    const sample = await createDemoPdf('ToolVault PDF Suite', 4);
    await loadPdfFromBytes(sample.bytes, sample.name);
  };

  const togglePageSelection = (id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)));
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= pages.length) return;
    const copy = [...pages];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    setPages(copy);
  };

  const duplicatePage = (idx: number) => {
    const target = pages[idx];
    const copy = [...pages];
    copy.splice(idx + 1, 0, { ...target, id: `pg-dup-${Date.now()}-${Math.random()}` });
    setPages(copy);
  };

  const rotateOrgPage = (idx: number) => {
    setPages((prev) => prev.map((p, i) => (i === idx ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
  };

  const deleteOrgPage = (idx: number) => {
    if (pages.length <= 1) {
      setErrorMsg('Cannot remove the last remaining page.');
      return;
    }
    setPages((prev) => prev.filter((_, i) => i !== idx));
  };

  // Process Scan to PDF
  const runScanToPdf = async () => {
    if (scanItems.length === 0) return;
    setProcessing(true);
    setErrorMsg(null);
    try {
      const doc = await PDFDocument.create();
      for (const item of scanItems) {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Image decode failed'));
          img.src = item.dataUrl;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d')!;
        if (item.bwFilter) {
          ctx.filter = `grayscale(100%) contrast(${Math.round(item.contrast * 100)}%) brightness(108%)`;
        }
        ctx.drawImage(img, 0, 0);
        const pngDataUrl = canvas.toDataURL('image/jpeg', 0.9);
        const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
        const embedded = await doc.embedJpg(pngBytes);
        const page = doc.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
      }
      const out = await doc.save();
      downloadBytes(out, `scanned-document-${Date.now()}.pdf`);
      setResultMsg(`Created ${scanItems.length}-page scanned PDF (${(out.length / 1024).toFixed(1)} KB).`);
      api.logHistory({ toolId: 'tool-scan-to-pdf', toolName: 'Scan to PDF', toolSlug: 'scan-to-pdf', status: 'completed', details: `Scanned ${scanItems.length} pages to PDF` });
      confetti({ particleCount: 45, spread: 60 });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Scan to PDF failed.');
    } finally {
      setProcessing(false);
    }
  };

  // Main PDF execution handler
  const runPdfOperation = async () => {
    if (mode === 'scan-to-pdf') {
      await runScanToPdf();
      return;
    }
    if (!pdfBytes) {
      setErrorMsg('Please upload a PDF or click "Load Sample PDF" first.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      const srcDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });

      if (mode === 'remove-pages') {
        const keepIndices = pages.filter((p) => !p.selected).map((p) => p.originalIndex);
        if (keepIndices.length === 0) {
          throw new Error('You cannot remove all pages. Leave at least 1 page unselected.');
        }
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, keepIndices);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBytes(out, `removed-pages-${fileName || 'document.pdf'}`);
        const removedCount = pages.length - keepIndices.length;
        setResultMsg(`Removed ${removedCount} page(s). Exported ${keepIndices.length}-page PDF.`);
        api.logHistory({ toolId: 'tool-pdf-remove-pages', toolName: 'Remove PDF Pages', toolSlug: 'pdf-remove-pages', status: 'completed', details: `Removed ${removedCount} pages` });
      } else if (mode === 'extract-pages') {
        const extractIndices = pages.filter((p) => p.selected).map((p) => p.originalIndex);
        if (extractIndices.length === 0) {
          throw new Error('Select at least 1 page to extract.');
        }
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, extractIndices);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBytes(out, `extracted-${extractIndices.length}pages-${fileName || 'document.pdf'}`);
        setResultMsg(`Extracted ${extractIndices.length} selected page(s) into a new PDF.`);
        api.logHistory({ toolId: 'tool-pdf-extract-pages', toolName: 'Extract PDF Pages', toolSlug: 'pdf-extract-pages', status: 'completed', details: `Extracted ${extractIndices.length} pages` });
      } else if (mode === 'organize') {
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, pages.map((p) => p.originalIndex));
        copied.forEach((page, i) => {
          const extraRot = pages[i].rotation;
          if (extraRot !== 0) {
            const cur = page.getRotation().angle;
            page.setRotation(degrees((cur + extraRot) % 360));
          }
          outDoc.addPage(page);
        });
        const out = await outDoc.save();
        downloadBytes(out, `organized-${fileName || 'document.pdf'}`);
        setResultMsg(`Saved reorganized ${pages.length}-page PDF.`);
        api.logHistory({ toolId: 'tool-pdf-organize', toolName: 'Organize PDF', toolSlug: 'pdf-organize', status: 'completed', details: `Reorganized ${pages.length} pages` });
      } else if (mode === 'page-numbers') {
        const font = await srcDoc.embedFont(StandardFonts.HelveticaBold);
        const docPages = srcDoc.getPages();
        const safeStart = clampNumber(startNum, 1, 9999);
        const safeFontSize = clampNumber(numFontSize, 6, 36);
        docPages.forEach((page, idx) => {
          const { width, height } = page.getSize();
          const num = safeStart + idx;
          const label =
            numFormat === 'of'
              ? `${num} / ${docPages.length}`
              : numFormat === 'page'
              ? `Page ${num}`
              : `${num}`;
          const textWidth = font.widthOfTextAtSize(label, safeFontSize);
          let x = width / 2 - textWidth / 2;
          let y = 24;
          if (numPosition === 'bottom-right') x = width - textWidth - 32;
          if (numPosition === 'bottom-left') x = 32;
          if (numPosition === 'top-right') {
            x = width - textWidth - 32;
            y = height - 32;
          }
          page.drawText(label, { x, y, size: safeFontSize, font, color: rgb(0.25, 0.3, 0.4) });
        });
        const out = await srcDoc.save();
        downloadBytes(out, `numbered-${fileName || 'document.pdf'}`);
        setResultMsg(`Added page numbers to ${docPages.length} pages.`);
        api.logHistory({ toolId: 'tool-pdf-page-numbers', toolName: 'Add Page Numbers', toolSlug: 'pdf-page-numbers', status: 'completed', details: `Numbered ${docPages.length} pages` });
      } else if (mode === 'watermark') {
        const font = await srcDoc.embedFont(StandardFonts.HelveticaBold);
        const color =
          wmColor === 'red'
            ? rgb(0.85, 0.15, 0.2)
            : wmColor === 'indigo'
            ? rgb(0.3, 0.27, 0.88)
            : rgb(0.35, 0.4, 0.48);
        const docPages = srcDoc.getPages();
        const safeWmText = sanitizePdfWinAnsiText(wmText) || 'CONFIDENTIAL';
        const safeWmFontSize = clampNumber(wmFontSize, 10, 120);
        const safeWmAngle = clampNumber(wmAngle, -180, 180);
        docPages.forEach((page) => {
          const { width, height } = page.getSize();
          const textW = font.widthOfTextAtSize(safeWmText, safeWmFontSize);
          page.drawText(safeWmText, {
            x: Math.max(40, width / 2 - textW / 2.4),
            y: height / 2,
            size: safeWmFontSize,
            font,
            color,
            opacity: wmOpacity,
            rotate: degrees(safeWmAngle),
          });
        });
        const out = await srcDoc.save();
        downloadBytes(out, `watermarked-${fileName || 'document.pdf'}`);
        setResultMsg(`Stamped watermark across ${docPages.length} pages.`);
        api.logHistory({ toolId: 'tool-pdf-watermark', toolName: 'Add Watermark', toolSlug: 'pdf-watermark', status: 'completed', details: `Watermarked ${docPages.length} pages` });
      } else if (mode === 'crop') {
        const docPages = srcDoc.getPages();
        const sTop = clampNumber(cropTop, 0, 300);
        const sBottom = clampNumber(cropBottom, 0, 300);
        const sLeft = clampNumber(cropLeft, 0, 300);
        const sRight = clampNumber(cropRight, 0, 300);
        docPages.forEach((page) => {
          const { width, height } = page.getSize();
          const newWidth = Math.max(72, width - sLeft - sRight);
          const newHeight = Math.max(72, height - sTop - sBottom);
          page.setCropBox(sLeft, sBottom, newWidth, newHeight);
        });
        const out = await srcDoc.save();
        downloadBytes(out, `cropped-${fileName || 'document.pdf'}`);
        setResultMsg(`Applied crop margins (${sTop}/${sBottom}/${sLeft}/${sRight} pt) to ${docPages.length} pages.`);
        api.logHistory({ toolId: 'tool-pdf-crop', toolName: 'Crop PDF', toolSlug: 'pdf-crop', status: 'completed', details: `Cropped ${docPages.length} pages` });
      } else if (mode === 'editor') {
        const font = await srcDoc.embedFont(StandardFonts.HelveticaBold);
        const targetIdx = clampNumber(Math.round(editPageNum) - 1, 0, Math.max(0, srcDoc.getPageCount() - 1));
        const page = srcDoc.getPage(targetIdx);
        const colorMap = {
          indigo: rgb(0.28, 0.25, 0.88),
          emerald: rgb(0.05, 0.58, 0.4),
          rose: rgb(0.85, 0.18, 0.28),
          slate: rgb(0.1, 0.15, 0.22),
        };
        const safeEditText = sanitizePdfWinAnsiText(editText) || 'Note';
        const safeEditSize = clampNumber(editSize, 6, 72);
        const safeEditX = clampNumber(editX, 0, 595);
        const safeEditY = clampNumber(editY, 0, 842);
        const textWidth = font.widthOfTextAtSize(safeEditText, safeEditSize);
        if (addHighlightBox) {
          page.drawRectangle({
            x: Math.max(0, safeEditX - 8),
            y: Math.max(0, safeEditY - 6),
            width: textWidth + 16,
            height: safeEditSize + 14,
            color: rgb(0.98, 0.95, 0.65),
            opacity: 0.75,
            borderColor: colorMap[editColor],
            borderWidth: 1,
          });
        }
        page.drawText(safeEditText, {
          x: safeEditX,
          y: safeEditY,
          size: safeEditSize,
          font,
          color: colorMap[editColor],
        });
        const out = await srcDoc.save();
        downloadBytes(out, `edited-${fileName || 'document.pdf'}`);
        setResultMsg(`Added annotation on Page ${targetIdx + 1} and exported edited PDF.`);
        api.logHistory({ toolId: 'tool-pdf-editor', toolName: 'Edit PDF', toolSlug: 'pdf-editor', status: 'completed', details: `Annotated page ${targetIdx + 1}` });
      } else if (mode === 'forms') {
        const form = srcDoc.getForm();
        for (const field of formFields) {
          try {
            if (field.type === 'checkbox') {
              const cb = form.getCheckBox(field.name);
              if (field.value) cb.check();
              else cb.uncheck();
            } else if (field.type === 'dropdown') {
              form.getDropdown(field.name).select(String(field.value));
            } else {
              form.getTextField(field.name).setText(sanitizePdfWinAnsiText(String(field.value)));
            }
          } catch {}
        }
        if (flattenForm) {
          form.flatten();
        }
        const out = await srcDoc.save();
        downloadBytes(out, `filled-${fileName || 'form.pdf'}`);
        setResultMsg(`Updated ${formFields.length} form field(s)${flattenForm ? ' and flattened form' : ''}.`);
        api.logHistory({ toolId: 'tool-pdf-forms', toolName: 'PDF Forms Filler', toolSlug: 'pdf-forms', status: 'completed', details: `Filled ${formFields.length} form fields` });
      }

      confetti({ particleCount: 45, spread: 60 });
    } catch (err: any) {
      setErrorMsg(err?.message || 'PDF operation failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
        {[
          { id: 'remove-pages', label: 'Remove Pages' },
          { id: 'extract-pages', label: 'Extract Pages' },
          { id: 'organize', label: 'Organize PDF' },
          { id: 'scan-to-pdf', label: 'Scan to PDF' },
          { id: 'page-numbers', label: 'Page Numbers' },
          { id: 'watermark', label: 'Watermark' },
          { id: 'crop', label: 'Crop PDF' },
          { id: 'editor', label: 'Edit PDF' },
          { id: 'forms', label: 'PDF Forms' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMode(tab.id as OrganizeEditMode);
              setErrorMsg(null);
              setResultMsg(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              mode === tab.id
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Upload + Sample Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            {mode === 'scan-to-pdf'
              ? scanItems.length > 0
                ? `${scanItems.length} scanned page(s) queued`
                : 'Upload document photos or camera captures'
              : pdfBytes
              ? `Loaded: ${fileName} (${totalPages} pages)`
              : 'Upload a PDF document to process locally'}
          </p>
          <p className="text-[11px] text-slate-500">
            100% browser-side processing — zero uploads to external servers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={mode === 'scan-to-pdf' ? 'image/*' : 'application/pdf'}
            multiple={mode === 'scan-to-pdf'}
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            {mode === 'scan-to-pdf' ? <Camera className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
            <span>{mode === 'scan-to-pdf' ? 'Add Scan Photos' : 'Choose PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleLoadSample}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Load Sample</span>
          </button>
        </div>
      </div>

      {/* Mode-Specific Interactive Panels */}
      {(mode === 'remove-pages' || mode === 'extract-pages') && pages.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {mode === 'remove-pages'
              ? 'Click pages to mark them for REMOVAL (red):'
              : 'Click pages to mark them for EXTRACTION (green):'}
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {pages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => togglePageSelection(p.id)}
                className={`p-3 rounded-xl border text-center transition-all ${
                  p.selected
                    ? mode === 'remove-pages'
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-500 text-rose-700 dark:text-rose-300'
                      : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <p className="text-sm font-extrabold">Page {idx + 1}</p>
                <p className="text-[10px] mt-0.5">
                  {p.selected ? (mode === 'remove-pages' ? 'Will Remove' : 'Will Extract') : 'Keep'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'organize' && pages.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Reorder, rotate, duplicate, or delete pages:
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
            {pages.map((p, idx) => (
              <div key={p.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800 dark:text-white">
                  Position #{idx + 1} <span className="text-slate-400 font-normal">(Original Page {p.originalIndex + 1} · {p.rotation}°)</span>
                </span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => movePage(idx, -1)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200" title="Move up"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => movePage(idx, 1)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200" title="Move down"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => rotateOrgPage(idx)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200" title="Rotate 90°"><RotateCw className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => duplicatePage(idx)} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200" title="Duplicate"><Copy className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => deleteOrgPage(idx)} className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-500" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'scan-to-pdf' && scanItems.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scanItems.map((item, idx) => (
            <div key={item.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <img
                src={item.dataUrl}
                alt={item.name}
                style={{ filter: item.bwFilter ? `grayscale(100%) contrast(${Math.round(item.contrast * 100)}%)` : 'none' }}
                className="w-16 h-20 object-cover rounded-lg border border-slate-200"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{idx + 1}. {item.name}</p>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={item.bwFilter}
                    onChange={(e) =>
                      setScanItems((prev) => prev.map((s) => (s.id === item.id ? { ...s, bwFilter: e.target.checked } : s)))
                    }
                  />
                  <span>High-Contrast Document Scan Filter</span>
                </label>
              </div>
              <button
                type="button"
                onClick={() => setScanItems((prev) => prev.filter((s) => s.id !== item.id))}
                className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {mode === 'page-numbers' && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Position</label>
            <select
              value={numPosition}
              onChange={(e) => setNumPosition(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Format</label>
            <select
              value={numFormat}
              onChange={(e) => setNumFormat(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="of">1 / N</option>
              <option value="page">Page 1</option>
              <option value="number">1, 2, 3</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Start At</label>
            <input
              type="number"
              min={1}
              max={9999}
              value={startNum}
              onChange={(e) => setStartNum(clampNumber(Number(e.target.value), 1, 9999))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Font Size (pt)</label>
            <input
              type="number"
              min={6}
              max={36}
              value={numFontSize}
              onChange={(e) => setNumFontSize(clampNumber(Number(e.target.value), 6, 36))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      )}

      {mode === 'watermark' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Watermark Text</label>
            <input
              type="text"
              value={wmText}
              onChange={(e) => setWmText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Color</label>
            <select
              value={wmColor}
              onChange={(e) => setWmColor(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="indigo">Indigo</option>
              <option value="red">Red</option>
              <option value="slate">Gray / Slate</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Opacity ({Math.round(wmOpacity * 100)}%)</label>
            <input
              type="range"
              min={0.1}
              max={0.8}
              step={0.05}
              value={wmOpacity}
              onChange={(e) => setWmOpacity(Number(e.target.value))}
              className="w-full mt-2"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Font Size ({wmFontSize} pt)</label>
            <input
              type="number"
              min={10}
              max={120}
              value={wmFontSize}
              onChange={(e) => setWmFontSize(clampNumber(Number(e.target.value), 10, 120))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Angle ({wmAngle}°)</label>
            <input
              type="number"
              min={-180}
              max={180}
              value={wmAngle}
              onChange={(e) => setWmAngle(clampNumber(Number(e.target.value), -180, 180))}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      )}

      {mode === 'crop' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Top Margin (pt)</label>
            <input type="number" min={0} max={300} value={cropTop} onChange={(e) => setCropTop(clampNumber(Number(e.target.value), 0, 300))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Bottom Margin (pt)</label>
            <input type="number" min={0} max={300} value={cropBottom} onChange={(e) => setCropBottom(clampNumber(Number(e.target.value), 0, 300))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Left Margin (pt)</label>
            <input type="number" min={0} max={300} value={cropLeft} onChange={(e) => setCropLeft(clampNumber(Number(e.target.value), 0, 300))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Right Margin (pt)</label>
            <input type="number" min={0} max={300} value={cropRight} onChange={(e) => setCropRight(clampNumber(Number(e.target.value), 0, 300))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
        </div>
      )}

      {mode === 'editor' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-7 grid grid-cols-2 gap-3 text-xs">
            <div className="col-span-2">
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Annotation Text</label>
              <input type="text" value={editText} onChange={(e) => setEditText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Target Page (1–{Math.max(1, totalPages)})</label>
              <input type="number" min={1} max={Math.max(1, totalPages)} value={editPageNum} onChange={(e) => setEditPageNum(clampNumber(Number(e.target.value), 1, Math.max(1, totalPages)))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Text Color</label>
              <select value={editColor} onChange={(e) => setEditColor(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <option value="indigo">Indigo</option>
                <option value="emerald">Emerald</option>
                <option value="rose">Rose</option>
                <option value="slate">Dark Slate</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">X Position (pt)</label>
              <input type="number" min={0} max={595} value={editX} onChange={(e) => setEditX(clampNumber(Number(e.target.value), 0, 595))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Y Position (pt)</label>
              <input type="number" min={0} max={842} value={editY} onChange={(e) => setEditY(clampNumber(Number(e.target.value), 0, 842))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Font Size</label>
              <input type="number" min={6} max={72} value={editSize} onChange={(e) => setEditSize(clampNumber(Number(e.target.value), 6, 72))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <label className="flex items-center gap-2 pt-5 font-semibold text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={addHighlightBox} onChange={(e) => setAddHighlightBox(e.target.checked)} />
              <span>Highlight Banner</span>
            </label>
          </div>
          {previewUrl && (
            <div className="md:col-span-5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center">
              <p className="text-[10px] font-bold text-slate-400 mb-1.5">Page 1 Preview</p>
              <img src={previewUrl} alt="PDF Page 1 preview" className="max-h-52 mx-auto rounded-lg border border-slate-200" />
            </div>
          )}
        </div>
      )}

      {mode === 'forms' && (
        <div className="space-y-3">
          {formFields.length > 0 ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {formFields.map((f) => (
                  <div key={f.name} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">{f.name}</label>
                    {f.type === 'checkbox' ? (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(f.value)}
                          onChange={(e) =>
                            setFormFields((prev) => prev.map((x) => (x.name === f.name ? { ...x, value: e.target.checked } : x)))
                          }
                        />
                        <span>Checked</span>
                      </label>
                    ) : f.type === 'dropdown' ? (
                      <select
                        value={String(f.value)}
                        onChange={(e) =>
                          setFormFields((prev) => prev.map((x) => (x.name === f.name ? { ...x, value: e.target.value } : x)))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        {(f.options || []).map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={String(f.value)}
                        onChange={(e) =>
                          setFormFields((prev) => prev.map((x) => (x.name === f.name ? { ...x, value: e.target.value } : x)))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                    )}
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input type="checkbox" checked={flattenForm} onChange={(e) => setFlattenForm(e.target.checked)} />
                <span>Flatten form fields on export (make non-editable)</span>
              </label>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Upload a fillable PDF or click <strong>Load Sample</strong> to test live AcroForm field editing &amp; flattening.
            </p>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {resultMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{resultMsg}</span>
        </div>
      )}

      <button
        type="button"
        onClick={runPdfOperation}
        disabled={processing || (mode === 'scan-to-pdf' ? scanItems.length === 0 : !pdfBytes)}
        className="w-full sm:w-auto px-6 py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        <span>
          {processing
            ? 'Processing PDF...'
            : mode === 'remove-pages'
            ? 'Remove Selected & Download PDF'
            : mode === 'extract-pages'
            ? 'Extract Selected & Download PDF'
            : mode === 'organize'
            ? 'Save Reorganized PDF'
            : mode === 'scan-to-pdf'
            ? 'Build Scanned PDF'
            : mode === 'page-numbers'
            ? 'Apply Page Numbers & Download'
            : mode === 'watermark'
            ? 'Stamp Watermark & Download'
            : mode === 'crop'
            ? 'Crop Pages & Download'
            : mode === 'editor'
            ? 'Apply Annotation & Download'
            : 'Save Filled Form PDF'}
        </span>
      </button>
    </div>
  );
};
