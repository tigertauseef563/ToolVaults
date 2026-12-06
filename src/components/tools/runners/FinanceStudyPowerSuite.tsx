import React, { useState, useEffect } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  Receipt,
  Percent,
  Layers,
  Plus,
  Trash2,
  Download,
  Copy,
  Check,
  RotateCcw,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { api } from '../../../services/api';
import { sanitizeDecimalInput, clampNumber } from '../../../utils/numberInput';

interface FinanceStudyPowerSuiteProps {
  initialMode?: 'invoice' | 'gst' | 'flashcards';
}

interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  rate: number;
}

interface Flashcard {
  id: string;
  front: string;
  back: string;
  mastered: boolean;
}

const SAMPLE_DECKS: Record<string, string> = {
  'JavaScript Essentials': `What does Array.prototype.map() return? :: A new array populated with the results of calling a function on every element.\nWhat is a closure in JS? :: A function bundled together with references to its lexical surrounding scope.\nDifference between == and ===? :: === checks strict value and type equality without coercion.\nWhat does async/await do? :: Syntactic sugar over Promises allowing asynchronous code to read like synchronous flow.`,
  'Human Biology': `Powerhouse of the cell? :: Mitochondria (generates ATP via cellular respiration).\nNormal human resting heart rate? :: 60 to 100 beats per minute (bpm).\nLargest internal organ in humans? :: The Liver (skin is the largest overall organ).\nFunction of hemoglobin? :: Binds and transports oxygen in red blood cells from lungs to tissues.`,
  'Finance & Accounting': `What is Compound Interest (CAGR)? :: Interest earned on both initial principal and accumulated prior interest.\nWhat does ROI stand for? :: Return on Investment = (Net Profit / Cost of Investment) × 100.\nGross Margin formula? :: (Revenue - Cost of Goods Sold) / Revenue.\nWhat is GST Input Tax Credit? :: Tax paid on business purchases that can offset GST collected on sales.`
};

const CUSTOM_DECK_STORAGE_KEY = 'toolvault_custom_flashcards_v1';

function parseFlashcardLines(raw: string): Flashcard[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.includes('::'))
    .map((line, idx) => {
      const [front, ...rest] = line.split('::');
      return {
        id: `fc-${idx}-${front.slice(0, 8)}`,
        front: front.trim(),
        back: rest.join('::').trim(),
        mastered: false
      };
    });
}

export const FinanceStudyPowerSuite: React.FC<FinanceStudyPowerSuiteProps> = ({ initialMode = 'invoice' }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // ---------------- 1. PDF INVOICE GENERATOR ----------------
  const todayIso = new Date().toISOString().slice(0, 10);
  const nextWeekIso = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

  const [invoiceNumber, setInvoiceNumber] = useState('INV-2026-042');
  const [issueDate, setIssueDate] = useState(todayIso);
  const [dueDate, setDueDate] = useState(nextWeekIso);
  const [currency, setCurrency] = useState<'INR' | 'USD' | 'EUR'>('INR');
  const [fromName, setFromName] = useState('Apex Digital Studio');
  const [fromTaxId, setFromTaxId] = useState('GSTIN: 27ABCDE1234F1Z5');
  const [fromAddress, setFromAddress] = useState('402 Tech Park, Bengaluru, India');
  const [clientName, setClientName] = useState('BrightWave Labs Pvt. Ltd.');
  const [clientAddress, setClientAddress] = useState('88 MG Road, Mumbai, India');
  const [taxRate, setTaxRate] = useState<number>(18);
  const [discountRate, setDiscountRate] = useState<number>(0);
  const [notes, setNotes] = useState('Thank you for your business. Please remit payment via bank transfer or UPI within 7 days.');
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: '1', description: 'UI/UX Landing Page Design & Prototype', qty: 1, rate: 18500 },
    { id: '2', description: 'Frontend React Performance Audit', qty: 2, rate: 4500 }
  ]);
  const [pdfGenerating, setPdfGenerating] = useState(false);

  const sym = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : '€';
  const pdfSym = currency === 'INR' ? 'Rs. ' : currency === 'USD' ? '$' : 'EUR ';

  const subtotal = items.reduce((sum, it) => sum + Math.max(0, it.qty) * Math.max(0, it.rate), 0);
  const discountAmt = (subtotal * Math.max(0, discountRate)) / 100;
  const taxableAmt = Math.max(0, subtotal - discountAmt);
  const taxAmt = (taxableAmt * Math.max(0, taxRate)) / 100;
  const grandTotal = taxableAmt + taxAmt;

  const formatAmt = (n: number, forPdf = false) =>
    `${forPdf ? pdfSym : sym}${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const downloadInvoicePdf = async () => {
    setPdfGenerating(true);
    try {
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([595.28, 841.89]); // A4
      const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

      const safeWinAnsi = (str: string) => str.replace(/[^\x20-\x7E]/g, ' ');
      let y = 785;

      // Accent top bar
      page.drawRectangle({ x: 0, y: 828, width: 595.28, height: 14, color: rgb(0.31, 0.27, 0.9) });

      page.drawText('INVOICE', { x: 48, y, size: 24, font: fontBold, color: rgb(0.08, 0.1, 0.16) });
      page.drawText(safeWinAnsi(invoiceNumber), { x: 400, y: y + 4, size: 12, font: fontBold, color: rgb(0.31, 0.27, 0.9) });
      y -= 18;
      page.drawText(safeWinAnsi(`Issue Date: ${issueDate}   |   Due Date: ${dueDate}`), {
        x: 48,
        y,
        size: 9.5,
        font: fontRegular,
        color: rgb(0.38, 0.42, 0.49)
      });

      y -= 36;
      page.drawText('FROM', { x: 48, y, size: 8.5, font: fontBold, color: rgb(0.42, 0.45, 0.52) });
      page.drawText('BILL TO', { x: 320, y, size: 8.5, font: fontBold, color: rgb(0.42, 0.45, 0.52) });
      y -= 14;
      page.drawText(safeWinAnsi(fromName), { x: 48, y, size: 11, font: fontBold, color: rgb(0.08, 0.1, 0.16) });
      page.drawText(safeWinAnsi(clientName), { x: 320, y, size: 11, font: fontBold, color: rgb(0.08, 0.1, 0.16) });
      y -= 14;
      page.drawText(safeWinAnsi(fromAddress), { x: 48, y, size: 9.5, font: fontRegular, color: rgb(0.3, 0.34, 0.42) });
      page.drawText(safeWinAnsi(clientAddress), { x: 320, y, size: 9.5, font: fontRegular, color: rgb(0.3, 0.34, 0.42) });
      y -= 14;
      if (fromTaxId.trim()) {
        page.drawText(safeWinAnsi(fromTaxId), { x: 48, y, size: 9, font: fontRegular, color: rgb(0.3, 0.34, 0.42) });
      }

      y -= 30;
      // Table header
      page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 22, color: rgb(0.95, 0.96, 0.98) });
      page.drawText('DESCRIPTION', { x: 56, y, size: 8.5, font: fontBold, color: rgb(0.25, 0.29, 0.36) });
      page.drawText('QTY', { x: 335, y, size: 8.5, font: fontBold, color: rgb(0.25, 0.29, 0.36) });
      page.drawText('RATE', { x: 390, y, size: 8.5, font: fontBold, color: rgb(0.25, 0.29, 0.36) });
      page.drawText('AMOUNT', { x: 472, y, size: 8.5, font: fontBold, color: rgb(0.25, 0.29, 0.36) });

      y -= 24;
      items.forEach((it) => {
        if (y < 140) return;
        const lineTotal = Math.max(0, it.qty) * Math.max(0, it.rate);
        page.drawText(safeWinAnsi(it.description.slice(0, 48)), {
          x: 56,
          y,
          size: 9.5,
          font: fontRegular,
          color: rgb(0.1, 0.12, 0.18)
        });
        page.drawText(String(it.qty), { x: 335, y, size: 9.5, font: fontRegular, color: rgb(0.2, 0.24, 0.3) });
        page.drawText(safeWinAnsi(formatAmt(it.rate, true)), { x: 390, y, size: 9.5, font: fontRegular, color: rgb(0.2, 0.24, 0.3) });
        page.drawText(safeWinAnsi(formatAmt(lineTotal, true)), { x: 472, y, size: 9.5, font: fontBold, color: rgb(0.08, 0.1, 0.16) });
        y -= 20;
      });

      y -= 16;
      page.drawLine({ start: { x: 320, y: y + 10 }, end: { x: 547, y: y + 10 }, thickness: 0.75, color: rgb(0.85, 0.87, 0.9) });
      page.drawText('Subtotal:', { x: 340, y, size: 9.5, font: fontRegular, color: rgb(0.35, 0.38, 0.45) });
      page.drawText(safeWinAnsi(formatAmt(subtotal, true)), { x: 465, y, size: 9.5, font: fontBold, color: rgb(0.1, 0.12, 0.18) });

      if (discountRate > 0) {
        y -= 16;
        page.drawText(`Discount (${discountRate}%):`, { x: 340, y, size: 9.5, font: fontRegular, color: rgb(0.35, 0.38, 0.45) });
        page.drawText(safeWinAnsi(`-${formatAmt(discountAmt, true)}`), { x: 465, y, size: 9.5, font: fontRegular, color: rgb(0.75, 0.2, 0.2) });
      }

      y -= 16;
      page.drawText(`Tax / GST (${taxRate}%):`, { x: 340, y, size: 9.5, font: fontRegular, color: rgb(0.35, 0.38, 0.45) });
      page.drawText(safeWinAnsi(formatAmt(taxAmt, true)), { x: 465, y, size: 9.5, font: fontRegular, color: rgb(0.1, 0.12, 0.18) });

      y -= 24;
      page.drawRectangle({ x: 332, y: y - 7, width: 215, height: 24, color: rgb(0.31, 0.27, 0.9) });
      page.drawText('GRAND TOTAL', { x: 342, y, size: 10, font: fontBold, color: rgb(1, 1, 1) });
      page.drawText(safeWinAnsi(formatAmt(grandTotal, true)), { x: 452, y, size: 10.5, font: fontBold, color: rgb(1, 1, 1) });

      if (notes.trim()) {
        page.drawText('Notes:', { x: 48, y: 110, size: 9, font: fontBold, color: rgb(0.25, 0.29, 0.36) });
        page.drawText(safeWinAnsi(notes.slice(0, 105)), { x: 48, y: 95, size: 8.5, font: fontRegular, color: rgb(0.4, 0.44, 0.5) });
      }

      const bytes = await pdfDoc.save();
      const blob = new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${invoiceNumber || 'invoice'}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      api.logHistory({
        toolId: 'tool-invoice-generator',
        toolName: 'PDF Invoice Generator',
        toolSlug: 'invoice-generator',
        status: 'completed',
        details: `Generated ${invoiceNumber} (${formatAmt(grandTotal, false)})`
      });
    } finally {
      setPdfGenerating(false);
    }
  };

  // ---------------- 2. GST / SALES TAX CALCULATOR ----------------
  const [gstMode, setGstMode] = useState<'exclusive' | 'inclusive'>('exclusive');
  const [gstAmount, setGstAmount] = useState<string>('10000');
  const [gstSlab, setGstSlab] = useState<number>(18);
  const [gstSupplyType, setGstSupplyType] = useState<'intra' | 'inter'>('intra');
  const [gstCurrency, setGstCurrency] = useState<'₹' | '$'>('₹');

  const rawGstAmt = Math.max(0, parseFloat(gstAmount) || 0);
  const netPrice = gstMode === 'exclusive' ? rawGstAmt : rawGstAmt / (1 + gstSlab / 100);
  const totalGst = gstMode === 'exclusive' ? (rawGstAmt * gstSlab) / 100 : rawGstAmt - netPrice;
  const grossPrice = netPrice + totalGst;
  const halfGst = totalGst / 2;

  // ---------------- 3. FLASHCARD & QUIZ MAKER ----------------
  const [deckInput, setDeckInput] = useState<string>(() => {
    try {
      return localStorage.getItem(CUSTOM_DECK_STORAGE_KEY) || SAMPLE_DECKS['JavaScript Essentials'];
    } catch {
      return SAMPLE_DECKS['JavaScript Essentials'];
    }
  });
  const [cards, setCards] = useState<Flashcard[]>(() => parseFlashcardLines(deckInput));
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [studyTab, setStudyTab] = useState<'study' | 'edit'>('study');

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_DECK_STORAGE_KEY, deckInput);
    } catch {
      // ignore storage quota errors
    }
    const parsed = parseFlashcardLines(deckInput);
    setCards(parsed);
    setCardIndex(0);
    setIsFlipped(false);
  }, [deckInput]);

  useEffect(() => {
    if (initialMode !== 'flashcards' || studyTab !== 'study') return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.code === 'ArrowRight') {
        setIsFlipped(false);
        setCardIndex((idx) => (cards.length ? (idx + 1) % cards.length : 0));
      } else if (e.code === 'ArrowLeft') {
        setIsFlipped(false);
        setCardIndex((idx) => (cards.length ? (idx - 1 + cards.length) % cards.length : 0));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [initialMode, studyTab, cards.length]);

  if (initialMode === 'invoice') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">PDF Invoice Builder</h3>
            </div>
            <select
              aria-label="Invoice Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as 'INR' | 'USD' | 'EUR')}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Invoice #</label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">From (Your Business)</span>
              <input
                type="text"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                placeholder="Business Name"
                className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={fromTaxId}
                onChange={(e) => setFromTaxId(e.target.value)}
                placeholder="GSTIN / Tax ID"
                className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={fromAddress}
                onChange={(e) => setFromAddress(e.target.value)}
                placeholder="Address"
                className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Bill To (Client)</span>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Client Name"
                className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
              <input
                type="text"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                placeholder="Client Address / Email"
                className="w-full px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [...prev, { id: String(Date.now()), description: 'Consulting Service', qty: 1, rate: 2500 }])
                }
                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, description: e.target.value } : it)))
                    }
                    placeholder="Service or item description"
                    className="col-span-6 px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    max={999999}
                    value={item.qty}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it) =>
                          it.id === item.id ? { ...it, qty: clampNumber(Number(e.target.value) || 0, 0, 999999) } : it
                        )
                      )
                    }
                    className="col-span-2 px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                  <input
                    type="number"
                    min={0}
                    max={999999999}
                    value={item.rate}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it) =>
                          it.id === item.id ? { ...it, rate: clampNumber(Number(e.target.value) || 0, 0, 999999999) } : it
                        )
                      )
                    }
                    className="col-span-3 px-2 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white font-mono"
                  />
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() => setItems((prev) => prev.filter((it) => it.id !== item.id))}
                    className="col-span-1 p-1.5 text-rose-500 disabled:opacity-30 flex justify-center"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tax / GST (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={taxRate}
                onChange={(e) => setTaxRate(clampNumber(Number(e.target.value) || 0, 0, 100))}
                className="w-full px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Discount (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={discountRate}
                onChange={(e) => setDiscountRate(clampNumber(Number(e.target.value) || 0, 0, 100))}
                className="w-full px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Payment Notes / UPI Details</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Live Invoice Document Preview */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5 overflow-hidden">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <h4 className="text-xl font-extrabold tracking-tight text-slate-900">INVOICE</h4>
                <p className="text-xs text-slate-500 mt-0.5">Issued {issueDate} · Due {dueDate}</p>
              </div>
              <span className="text-xs font-mono font-bold text-indigo-600">{invoiceNumber}</span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">From</p>
                <p className="font-bold text-slate-900 mt-0.5">{fromName}</p>
                <p className="text-slate-600">{fromAddress}</p>
                {fromTaxId && <p className="text-slate-500 font-mono text-[11px] mt-0.5">{fromTaxId}</p>}
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-slate-400">Bill To</p>
                <p className="font-bold text-slate-900 mt-0.5">{clientName}</p>
                <p className="text-slate-600">{clientAddress}</p>
              </div>
            </div>

            <div className="border-t border-b border-slate-200 py-2 space-y-1.5 text-xs">
              {items.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-slate-700 truncate flex-1">
                    {it.description} <span className="text-slate-400">×{it.qty}</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums break-all text-right">
                    {formatAmt(it.qty * it.rate)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 text-xs">
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums break-all text-right">{formatAmt(subtotal)}</span>
              </div>
              {discountRate > 0 && (
                <div className="flex justify-between gap-2 text-rose-600">
                  <span>Discount ({discountRate}%)</span>
                  <span className="font-mono tabular-nums break-all text-right">-{formatAmt(discountAmt)}</span>
                </div>
              )}
              <div className="flex justify-between gap-2 text-slate-600">
                <span>Tax / GST ({taxRate}%)</span>
                <span className="font-mono tabular-nums break-all text-right">{formatAmt(taxAmt)}</span>
              </div>
              <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-200 text-sm font-extrabold text-indigo-600">
                <span className="shrink-0">Grand Total</span>
                <span className="font-mono tabular-nums break-all text-right">{formatAmt(grandTotal)}</span>
              </div>
            </div>

            {notes && <p className="text-[11px] text-slate-500 leading-relaxed pt-1">{notes}</p>}
          </div>

          <button
            type="button"
            disabled={pdfGenerating}
            onClick={downloadInvoicePdf}
            className="w-full py-3 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            {pdfGenerating ? 'Generating PDF Invoice...' : 'Download Print-Ready PDF Invoice'}
          </button>
        </div>
      </div>
    );
  }

  if (initialMode === 'gst') {
    const summaryText = `GST Summary (${gstMode === 'exclusive' ? 'Add GST' : 'GST Inclusive'})\nNet Base Amount: ${gstCurrency}${netPrice.toFixed(2)}\nTotal GST (${gstSlab}%): ${gstCurrency}${totalGst.toFixed(2)}${gstSupplyType === 'intra' ? ` (CGST ${gstSlab / 2}%: ${gstCurrency}${halfGst.toFixed(2)} + SGST ${gstSlab / 2}%: ${gstCurrency}${halfGst.toFixed(2)})` : ` (IGST ${gstSlab}%: ${gstCurrency}${totalGst.toFixed(2)})`}\nGross Total: ${gstCurrency}${grossPrice.toFixed(2)}`;
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Percent className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">GST &amp; Sales Tax Calculator</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGstCurrency((c) => (c === '₹' ? '$' : '₹'))}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              Currency: {gstCurrency}
            </button>
            <button
              type="button"
              onClick={() => copyText(summaryText, 'gst')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
            >
              {copiedId === 'gst' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              Copy Breakdown
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGstMode('exclusive')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  gstMode === 'exclusive'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Add GST (Exclusive)
              </button>
              <button
                type="button"
                onClick={() => setGstMode('inclusive')}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors ${
                  gstMode === 'inclusive'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Remove GST (Inclusive)
              </button>
            </div>

            <div>
              <label htmlFor="gst-amount-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                {gstMode === 'exclusive' ? `Base Amount (${gstCurrency})` : `GST-Inclusive Total (${gstCurrency})`}
              </label>
              <input
                id="gst-amount-input"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0"
                value={gstAmount}
                onChange={(e) => {
                  const { value } = sanitizeDecimalInput(e.target.value, {
                    maxIntDigits: 12,
                    maxDecimals: 2,
                    allowNegative: false,
                  });
                  setGstAmount(value);
                }}
                onBlur={() => {
                  if (gstAmount === '' || gstAmount === '.') setGstAmount('0');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-base font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">GST / Tax Rate (%)</span>
              <div className="flex flex-wrap items-center gap-2">
                {[3, 5, 12, 18, 28].map((slab) => (
                  <button
                    key={slab}
                    type="button"
                    onClick={() => setGstSlab(slab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                      gstSlab === slab
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {slab}%
                  </button>
                ))}
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  value={gstSlab}
                  onChange={(e) => setGstSlab(clampNumber(Number(e.target.value) || 0, 0, 100))}
                  aria-label="Custom GST rate"
                  className="w-20 px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGstSupplyType('intra')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                  gstSupplyType === 'intra'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Intra-State (CGST + SGST)
              </button>
              <button
                type="button"
                onClick={() => setGstSupplyType('inter')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border ${
                  gstSupplyType === 'inter'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                Inter-State (IGST)
              </button>
            </div>
          </div>

          <div className="space-y-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 min-w-0 overflow-hidden">
            <div className="flex justify-between items-center gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-500 shrink-0">Net Pre-Tax Amount</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white break-all text-right">
                {gstCurrency}
                {netPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div className="flex justify-between items-center gap-3">
              <span className="text-xs text-slate-500 shrink-0">Total GST ({gstSlab}%)</span>
              <span className="text-base font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 break-all text-right">
                {gstCurrency}
                {totalGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            {gstSupplyType === 'intra' ? (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 min-w-0 overflow-hidden">
                  <p className="text-[11px] text-slate-400">CGST ({gstSlab / 2}%)</p>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 break-all">
                    {gstCurrency}
                    {halfGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 min-w-0 overflow-hidden">
                  <p className="text-[11px] text-slate-400">SGST ({gstSlab / 2}%)</p>
                  <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 break-all">
                    {gstCurrency}
                    {halfGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex justify-between items-center gap-3 min-w-0">
                <span className="text-xs text-slate-500 shrink-0">IGST ({gstSlab}%)</span>
                <span className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white break-all text-right">
                  {gstCurrency}
                  {totalGst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 shrink-0">
                Gross Total Payable
              </span>
              <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-indigo-600 dark:text-indigo-400 break-all text-right">
                {gstCurrency}
                {grossPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- 3. FLASHCARD & QUIZ MAKER ----------------
  const currentCard = cards[cardIndex];
  const masteredCount = cards.filter((c) => c.mastered).length;
  const masteryPct = cards.length ? Math.round((masteredCount / cards.length) * 100) : 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Flashcard &amp; Active Recall Quiz Maker</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Object.entries(SAMPLE_DECKS).map(([title, content]) => (
            <button
              key={title}
              type="button"
              onClick={() => {
                setDeckInput(content);
                setStudyTab('study');
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200"
            >
              {title}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStudyTab('study')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              studyTab === 'study'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Study Mode ({cards.length} cards)
          </button>
          <button
            type="button"
            onClick={() => setStudyTab('edit')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${
              studyTab === 'edit'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Edit Deck
          </button>
        </div>
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 tabular-nums">
          <span>Mastered: {masteredCount}/{cards.length} ({masteryPct}%)</span>
        </div>
      </div>

      {studyTab === 'study' ? (
        cards.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No valid flashcards found. Switch to &ldquo;Edit Deck&rdquo; and use <code>Question :: Answer</code> per line.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${masteryPct}%` }} />
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setIsFlipped((f) => !f);
              }}
              className={`min-h-[220px] rounded-2xl border-2 p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all select-none ${
                isFlipped
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-700'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-500 mb-3 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                {isFlipped ? 'Answer (Click or Space to flip back)' : `Question ${cardIndex + 1} of ${cards.length} (Click or Space to reveal)`}
              </span>
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white max-w-2xl leading-relaxed">
                {isFlipped ? currentCard.back : currentCard.front}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((i) => (i - 1 + cards.length) % cards.length);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex((i) => (i + 1) % cards.length);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
                    setCardIndex(0);
                    setIsFlipped(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" /> Shuffle
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCards((prev) => prev.map((c, idx) => (idx === cardIndex ? { ...c, mastered: false } : c)));
                    setIsFlipped(false);
                    setCardIndex((i) => (i + 1) % cards.length);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900 flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Review Again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCards((prev) => prev.map((c, idx) => (idx === cardIndex ? { ...c, mastered: true } : c)));
                    setIsFlipped(false);
                    setCardIndex((i) => (i + 1) % cards.length);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" /> Got It
                </button>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Front (Question / Term)"
              className="sm:col-span-5 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Back (Answer / Definition)"
              className="sm:col-span-5 px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newFront.trim() || !newBack.trim()) return;
                setDeckInput((prev) => `${prev.trim()}\n${newFront.trim()} :: ${newBack.trim()}`);
                setNewFront('');
                setNewBack('');
              }}
              className="sm:col-span-2 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>

          <div>
            <label htmlFor="deck-bulk-textarea" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Bulk Deck Editor (one card per line formatted as <code>Question :: Answer</code>)
            </label>
            <textarea
              id="deck-bulk-textarea"
              rows={8}
              value={deckInput}
              onChange={(e) => setDeckInput(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
};
