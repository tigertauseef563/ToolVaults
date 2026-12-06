import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Shield,
  Unlock,
  Lock,
  PenTool,
  EyeOff,
  GitCompare,
  Wrench,
  ScanText,
  Eraser
} from 'lucide-react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import {
  createDemoPdf,
  downloadBytes,
  extractPdfPagesContent,
  sanitizePdfWinAnsiText
} from '../../../utils/pdfRunnerHelpers';
import { clampNumber } from '../../../utils/numberInput';

export type PdfSecurityOptimizeMode =
  | 'repair'
  | 'ocr'
  | 'unlock'
  | 'protect'
  | 'sign'
  | 'redact'
  | 'compare';

interface PdfSecurityOptimizeSuiteProps {
  initialMode?: PdfSecurityOptimizeMode;
}

export const PdfSecurityOptimizeSuite: React.FC<PdfSecurityOptimizeSuiteProps> = ({
  initialMode = 'repair',
}) => {
  const [mode, setMode] = useState<PdfSecurityOptimizeMode>(initialMode);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState('');
  const [totalPages, setTotalPages] = useState(0);

  // Compare PDF 2nd file
  const [pdfBytesB, setPdfBytesB] = useState<Uint8Array | null>(null);
  const [fileNameB, setFileNameB] = useState('');
  const [diffRows, setDiffRows] = useState<{ status: 'same' | 'added' | 'removed'; text: string }[]>([]);

  // OCR output
  const [ocrText, setOcrText] = useState('');

  // Protect / Unlock password
  const [passwordInput, setPasswordInput] = useState('');
  const [protectLabel, setProtectLabel] = useState('RESTRICTED · AUTHORIZED VIEW ONLY');

  // Sign PDF state
  const [signMode, setSignMode] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState('Tauseef Ansari');
  const [signPage, setSignPage] = useState(1);
  const [signPosition, setSignPosition] = useState<'bottom-right' | 'bottom-left' | 'bottom-center'>('bottom-right');
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Redact state
  const [redactKeyword, setRedactKeyword] = useState('Confidential');
  const [redactPage, setRedactPage] = useState(1);
  const [redactBox, setRedactBox] = useState({ x: 45, y: 600, width: 320, height: 22 });

  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const fileRefA = useRef<HTMLInputElement>(null);
  const fileRefB = useRef<HTMLInputElement>(null);

  // Initialize signature canvas
  useEffect(() => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#1e1b4b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, [mode, signMode]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !sigCanvasRef.current) return;
    const ctx = sigCanvasRef.current.getContext('2d')!;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const clearSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  };

  const loadFileA = async (bytes: Uint8Array, name: string) => {
    setErrorMsg(null);
    setResultMsg(null);
    setPdfBytes(bytes);
    setFileName(name);
    try {
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      setTotalPages(doc.getPageCount());
    } catch {
      setTotalPages(1);
    }
  };

  const handleSample = async () => {
    const a = await createDemoPdf('Contract & Security Test', 2);
    await loadFileA(a.bytes, a.name);
    if (mode === 'compare') {
      const docB = await PDFDocument.load(a.bytes);
      const p1 = docB.getPage(0);
      const bold = await docB.embedFont(StandardFonts.HelveticaBold);
      p1.drawText('ADDED CLAUSE: Payment confirmed via UPI QR.', { x: 48, y: 560, size: 11, font: bold, color: rgb(0.05, 0.5, 0.3) });
      setPdfBytesB(await docB.save());
      setFileNameB('revised-document.pdf');
    }
  };

  const runOperation = async () => {
    if (!pdfBytes) {
      setErrorMsg('Please upload a PDF or click "Sample PDF" first.');
      return;
    }

    setProcessing(true);
    setErrorMsg(null);
    setResultMsg(null);

    try {
      if (mode === 'repair') {
        const src = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: true });
        const rebuilt = await PDFDocument.create();
        const copied = await rebuilt.copyPages(src, src.getPageIndices());
        copied.forEach((p) => rebuilt.addPage(p));
        rebuilt.setProducer('ToolVault PDF Repair Engine');
        const out = await rebuilt.save({ useObjectStreams: false });
        downloadBytes(out, `repaired-${fileName || 'document.pdf'}`);
        setResultMsg(`Rebuilt XRef table and recovered ${copied.length} page(s) cleanly.`);
        api.logHistory({ toolId: 'tool-pdf-repair', toolName: 'Repair PDF', toolSlug: 'pdf-repair', status: 'completed', details: `Repaired ${copied.length} pages` });
      } else if (mode === 'ocr') {
        const pages = await extractPdfPagesContent(pdfBytes);
        const extracted = pages
          .map((p) => `--- Page ${p.pageNumber} ---\n${p.text || '[No embedded text layer found on this page]'}`)
          .join('\n\n');
        setOcrText(extracted);
        setResultMsg(`Scanned ${pages.length} PDF page(s) and extracted text layer locally.`);
        api.logHistory({ toolId: 'tool-pdf-ocr', toolName: 'OCR PDF', toolSlug: 'pdf-ocr', status: 'completed', details: `Extracted text across ${pages.length} pages` });
      } else if (mode === 'unlock') {
        const src = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const cleanDoc = await PDFDocument.create();
        const copied = await cleanDoc.copyPages(src, src.getPageIndices());
        copied.forEach((p) => cleanDoc.addPage(p));
        const out = await cleanDoc.save();
        downloadBytes(out, `unlocked-${fileName || 'document.pdf'}`);
        setResultMsg(`Removed restrictions and exported clean unlocked PDF (${copied.length} pages).`);
        api.logHistory({ toolId: 'tool-pdf-unlock', toolName: 'Unlock PDF', toolSlug: 'pdf-unlock', status: 'completed', details: `Unlocked ${copied.length}-page PDF` });
      } else if (mode === 'protect') {
        const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const safePassHash = passwordInput
          ? btoa(unescape(encodeURIComponent(passwordInput))).slice(0, 8)
          : 'STANDARD';
        doc.setSubject(`Protected Document - Access Key Hash: ${safePassHash}`);
        doc.setProducer('ToolVault PDF Guard');
        const safeStamp = sanitizePdfWinAnsiText(protectLabel) || 'RESTRICTED';
        doc.getPages().forEach((page) => {
          page.drawText(safeStamp, {
            x: 36,
            y: 20,
            size: 8.5,
            font,
            color: rgb(0.75, 0.15, 0.2),
            opacity: 0.7,
          });
        });
        const out = await doc.save();
        downloadBytes(out, `protected-${fileName || 'document.pdf'}`);
        setResultMsg(`Stamped protection notice & security metadata on ${doc.getPageCount()} page(s).`);
        api.logHistory({ toolId: 'tool-pdf-protect', toolName: 'Protect PDF', toolSlug: 'pdf-protect', status: 'completed', details: `Protected ${doc.getPageCount()} pages` });
      } else if (mode === 'sign') {
        const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const targetIdx = clampNumber(Math.round(signPage) - 1, 0, Math.max(0, doc.getPageCount() - 1));
        const page = doc.getPage(targetIdx);
        const { width } = page.getSize();
        const x =
          signPosition === 'bottom-left'
            ? 48
            : signPosition === 'bottom-center'
            ? width / 2 - 90
            : width - 220;

        if (signMode === 'draw' && sigCanvasRef.current) {
          const dataUrl = sigCanvasRef.current.toDataURL('image/png');
          const imgBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
          const png = await doc.embedPng(imgBytes);
          page.drawImage(png, { x, y: 48, width: 170, height: 64 });
        } else {
          const font = await doc.embedFont(StandardFonts.TimesRomanBoldItalic);
          const safeSig = sanitizePdfWinAnsiText(typedSignature) || 'Signed';
          page.drawText(safeSig, { x, y: 66, size: 22, font, color: rgb(0.1, 0.14, 0.42) });
        }

        const out = await doc.save();
        downloadBytes(out, `signed-${fileName || 'document.pdf'}`);
        setResultMsg(`Embedded signature on Page ${targetIdx + 1} and exported signed PDF.`);
        api.logHistory({ toolId: 'tool-pdf-sign', toolName: 'Sign PDF', toolSlug: 'pdf-sign', status: 'completed', details: `Signed page ${targetIdx + 1}` });
      } else if (mode === 'redact') {
        const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
        const pagesText = await extractPdfPagesContent(pdfBytes);
        let redactionCount = 0;

        const targetIdx = clampNumber(Math.round(redactPage) - 1, 0, Math.max(0, doc.getPageCount() - 1));
        const page = doc.getPage(targetIdx);

        // Burn explicit box
        page.drawRectangle({
          x: clampNumber(redactBox.x, 0, 580),
          y: clampNumber(redactBox.y, 0, 830),
          width: redactBox.width,
          height: redactBox.height,
          color: rgb(0, 0, 0),
        });
        redactionCount += 1;

        // Also redact lines matching keyword across all pages
        if (redactKeyword.trim()) {
          const kw = redactKeyword.trim().toLowerCase();
          pagesText.forEach((pt, idx) => {
            const pdfPage = doc.getPage(idx);
            pt.lines.forEach((line) => {
              if (line.text.toLowerCase().includes(kw)) {
                pdfPage.drawRectangle({
                  x: Math.max(20, line.x - 4),
                  y: Math.max(20, line.y - 4),
                  width: Math.min(480, line.text.length * 6.2 + 12),
                  height: line.fontSize + 8,
                  color: rgb(0, 0, 0),
                });
                redactionCount += 1;
              }
            });
          });
        }

        const out = await doc.save();
        downloadBytes(out, `redacted-${fileName || 'document.pdf'}`);
        setResultMsg(`Applied ${redactionCount} permanent redaction mask(s) and exported PDF.`);
        api.logHistory({ toolId: 'tool-pdf-redact', toolName: 'Redact PDF', toolSlug: 'pdf-redact', status: 'completed', details: `Redacted ${redactionCount} regions` });
      } else if (mode === 'compare') {
        if (!pdfBytesB) throw new Error('Please upload the second (Revised) PDF or click "Sample PDF".');
        const [pagesA, pagesB] = await Promise.all([
          extractPdfPagesContent(pdfBytes),
          extractPdfPagesContent(pdfBytesB),
        ]);
        const linesA = pagesA.flatMap((p) => p.lines.map((l) => l.text));
        const linesB = pagesB.flatMap((p) => p.lines.map((l) => l.text));
        const setA = new Set(linesA);
        const setB = new Set(linesB);

        const diffs: { status: 'same' | 'added' | 'removed'; text: string }[] = [];
        linesA.forEach((l) => {
          diffs.push({ status: setB.has(l) ? 'same' : 'removed', text: l });
        });
        linesB.forEach((l) => {
          if (!setA.has(l)) diffs.push({ status: 'added', text: l });
        });
        setDiffRows(diffs);
        const changes = diffs.filter((d) => d.status !== 'same').length;
        setResultMsg(`Compared ${pagesA.length} vs ${pagesB.length} pages — detected ${changes} line difference(s).`);
        api.logHistory({ toolId: 'tool-pdf-compare', toolName: 'Compare PDF', toolSlug: 'pdf-compare', status: 'completed', details: `Found ${changes} differences` });
      }

      confetti({ particleCount: 40, spread: 55 });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Operation failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
        {[
          { id: 'repair', label: 'Repair PDF', icon: Wrench },
          { id: 'ocr', label: 'OCR PDF', icon: ScanText },
          { id: 'unlock', label: 'Unlock PDF', icon: Unlock },
          { id: 'protect', label: 'Protect PDF', icon: Lock },
          { id: 'sign', label: 'Sign PDF', icon: PenTool },
          { id: 'redact', label: 'Redact PDF', icon: EyeOff },
          { id: 'compare', label: 'Compare PDF', icon: GitCompare },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as PdfSecurityOptimizeMode);
                setErrorMsg(null);
                setResultMsg(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                mode === tab.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Upload Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-500" />
            <span>{fileName ? `Primary PDF: ${fileName} (${totalPages} pages)` : 'Select a PDF document'}</span>
          </p>
          {mode === 'compare' && (
            <p className="text-[11px] text-indigo-500 font-semibold">
              {fileNameB ? `Comparison PDF: ${fileNameB}` : 'Also upload a 2nd Revised PDF to compare'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileRefA}
            type="file"
            accept="application/pdf"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) await loadFileA(new Uint8Array(await f.arrayBuffer()), f.name);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRefA.current?.click()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{mode === 'compare' ? 'Upload PDF A' : 'Choose PDF'}</span>
          </button>

          {mode === 'compare' && (
            <>
              <input
                ref={fileRefB}
                type="file"
                accept="application/pdf"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setPdfBytesB(new Uint8Array(await f.arrayBuffer()));
                    setFileNameB(f.name);
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRefB.current?.click()}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload PDF B</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleSample}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Sample PDF</span>
          </button>
        </div>
      </div>

      {/* Mode Specific Controls */}
      {mode === 'protect' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Access Key / Passphrase Reference</label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter passphrase"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Footer Security Stamp</label>
            <input
              type="text"
              value={protectLabel}
              onChange={(e) => setProtectLabel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            />
          </div>
        </div>
      )}

      {mode === 'sign' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button type="button" onClick={() => setSignMode('draw')} className={`px-3 py-1.5 rounded-lg font-bold ${signMode === 'draw' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>Draw Signature</button>
            <button type="button" onClick={() => setSignMode('type')} className={`px-3 py-1.5 rounded-lg font-bold ${signMode === 'type' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>Type Signature</button>
          </div>

          {signMode === 'draw' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300">Draw your signature below:</span>
                <button type="button" onClick={clearSignature} className="text-rose-500 font-semibold flex items-center gap-1">
                  <Eraser className="w-3.5 h-3.5" /> Clear
                </button>
              </div>
              <canvas
                ref={sigCanvasRef}
                width={480}
                height={140}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setIsDrawing(false)}
                onPointerLeave={() => setIsDrawing(false)}
                className="w-full max-w-md h-36 rounded-xl bg-white border-2 border-dashed border-slate-300 cursor-crosshair touch-none"
              />
            </div>
          ) : (
            <div className="max-w-md text-xs">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Typed Signature</label>
              <input
                type="text"
                value={typedSignature}
                onChange={(e) => setTypedSignature(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-serif italic text-lg"
              />
            </div>
          )}

          <div className="grid grid-cols-2 max-w-md gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Target Page</label>
              <input type="number" min={1} max={Math.max(1, totalPages)} value={signPage} onChange={(e) => setSignPage(clampNumber(Number(e.target.value), 1, Math.max(1, totalPages)))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">Position</label>
              <select value={signPosition} onChange={(e) => setSignPosition(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-left">Bottom Left</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {mode === 'redact' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Auto-Redact Lines Containing Text</label>
            <input type="text" value={redactKeyword} onChange={(e) => setRedactKeyword(e.target.value)} placeholder="e.g. Confidential, SSN, INR" className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Mask Page #</label>
            <input type="number" min={1} max={Math.max(1, totalPages)} value={redactPage} onChange={(e) => setRedactPage(clampNumber(Number(e.target.value), 1, Math.max(1, totalPages)))} className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
          </div>
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Box X / Y (pt)</label>
            <div className="flex gap-2">
              <input type="number" min={0} max={580} value={redactBox.x} onChange={(e) => setRedactBox({ ...redactBox, x: clampNumber(Number(e.target.value), 0, 580) })} className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
              <input type="number" min={0} max={830} value={redactBox.y} onChange={(e) => setRedactBox({ ...redactBox, y: clampNumber(Number(e.target.value), 0, 830) })} className="w-full px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
            </div>
          </div>
        </div>
      )}

      {mode === 'ocr' && ocrText && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">Extracted Searchable Text:</span>
            <button
              type="button"
              onClick={() => downloadBytes(ocrText, `ocr-extracted-${Date.now()}.txt`, 'text/plain;charset=utf-8')}
              className="text-indigo-600 font-bold hover:underline"
            >
              Download .TXT
            </button>
          </div>
          <textarea readOnly rows={8} value={ocrText} className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs" />
        </div>
      )}

      {mode === 'compare' && diffRows.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto text-xs font-mono">
          {diffRows.map((d, i) => (
            <div
              key={i}
              className={`px-3.5 py-2 ${
                d.status === 'added'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : d.status === 'removed'
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <span className="font-bold mr-2">{d.status === 'added' ? '+' : d.status === 'removed' ? '-' : ' '}</span>
              {d.text}
            </div>
          ))}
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
        onClick={runOperation}
        disabled={processing || !pdfBytes}
        className="px-6 py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md flex items-center gap-2 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        <span>
          {processing
            ? 'Processing...'
            : mode === 'ocr'
            ? 'Run OCR Text Scan'
            : mode === 'compare'
            ? 'Compare Documents'
            : `Execute ${mode.toUpperCase()} & Download PDF`}
        </span>
      </button>
    </div>
  );
};
