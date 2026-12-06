import React, { useState, useRef } from 'react';
import {
  Upload,
  Download,
  Copy,
  Check,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  FileText,
  Languages
} from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import {
  createDemoPdf,
  downloadBytes,
  extractPdfPagesContent
} from '../../../utils/pdfRunnerHelpers';
import { translateText, TRANSLATION_LANGUAGES } from '../../../utils/translator';

export type PdfIntelligenceMode = 'summarizer' | 'translate' | 'pdf-to-markdown';

interface PdfIntelligenceSuiteProps {
  initialMode?: PdfIntelligenceMode;
}

const OFFLINE_GLOSSARIES: Record<string, Record<string, string>> = {
  es: {
    summary: 'resumen',
    document: 'documento',
    report: 'informe',
    quarterly: 'trimestral',
    product: 'producto',
    review: 'revisión',
    key: 'clave',
    highlights: 'aspectos destacados',
    privacy: 'privacidad',
    action: 'acción',
    items: 'elementos',
    confidential: 'confidencial',
    budget: 'presupuesto',
    browser: 'navegador',
    local: 'local',
    fast: 'rápido',
    security: 'seguridad',
    data: 'datos',
  },
  fr: {
    summary: 'résumé',
    document: 'document',
    report: 'rapport',
    quarterly: 'trimestriel',
    product: 'produit',
    review: 'revue',
    key: 'clé',
    highlights: 'points forts',
    privacy: 'confidentialité',
    action: 'action',
    items: 'éléments',
    confidential: 'confidentiel',
    budget: 'budget',
    browser: 'navigateur',
    local: 'local',
    fast: 'rapide',
    security: 'sécurité',
    data: 'données',
  },
  de: {
    summary: 'Zusammenfassung',
    document: 'Dokument',
    report: 'Bericht',
    quarterly: 'vierteljährlich',
    product: 'Produkt',
    review: 'Überprüfung',
    key: 'Schlüssel',
    highlights: 'Höhepunkte',
    privacy: 'Datenschutz',
    action: 'Aktion',
    items: 'Punkte',
    confidential: 'vertraulich',
    budget: 'Budget',
    browser: 'Browser',
    local: 'lokal',
    fast: 'schnell',
    security: 'Sicherheit',
    data: 'Daten',
  },
  hi: {
    summary: 'सारांश',
    document: 'दस्तावेज़',
    report: 'रिपोर्ट',
    quarterly: 'त्रैमासिक',
    product: 'उत्पाद',
    review: 'समीक्षा',
    key: 'मुख्य',
    highlights: 'मुख्य बिंदु',
    privacy: 'गोपनीयता',
    action: 'कार्रवाई',
    items: 'कार्य',
    confidential: 'गोपनीय',
    budget: 'बजट',
    browser: 'ब्राउज़र',
    local: 'स्थानीय',
    fast: 'तेज़',
    security: 'सुरक्षा',
    data: 'डेटा',
  },
};

function summarizeTextLocally(fullText: string, maxSentences = 4) {
  const clean = fullText.replace(/\s+/g, ' ').trim();
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  const words: string[] = clean.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const stop = new Set(['this', 'that', 'with', 'from', 'have', 'were', 'been', 'will', 'your', 'into', 'they', 'their', 'about', 'which']);
  const freq = new Map<string, number>();
  words.forEach((w) => {
    if (!stop.has(w)) freq.set(w, (freq.get(w) || 0) + 1);
  });
  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([w]) => w);

  const scored = sentences.map((s, idx) => {
    const tokens: string[] = s.toLowerCase().match(/[a-z]{4,}/g) ?? [];
    const total = tokens.reduce<number>((acc, t) => acc + (freq.get(t) || 0), 0);
    const score = total / Math.max(1, tokens.length) + (idx === 0 ? 1.5 : 0);
    return { s, idx, score };
  });

  const selected = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.s);

  return {
    summary: selected.join(' '),
    bullets: selected,
    keywords: topKeywords,
    wordCount: clean.split(/\s+/).filter(Boolean).length,
    readingMinutes: Math.max(1, Math.ceil(clean.split(/\s+/).filter(Boolean).length / 200)),
  };
}

export const PdfIntelligenceSuite: React.FC<PdfIntelligenceSuiteProps> = ({
  initialMode = 'summarizer',
}) => {
  const [mode, setMode] = useState<PdfIntelligenceMode>(initialMode);
  const [fileName, setFileName] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [outputText, setOutputText] = useState('');
  const [keywords, setKeywords] = useState<string[]>([]);
  const [stats, setStats] = useState<{ words: number; minutes: number } | null>(null);
  const [targetLang, setTargetLang] = useState<string>('es');
  const [processing, setProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastPdfRef = useRef<{ bytes: Uint8Array; name: string } | null>(null);

  const processPdfBytes = async (bytes: Uint8Array, name: string, activeMode = mode, lang = targetLang) => {
    lastPdfRef.current = { bytes, name };
    setProcessing(true);
    setErrorMsg(null);
    try {
      const pages = await extractPdfPagesContent(bytes);
      setFileName(name);
      setPageCount(pages.length);
      const combined = pages.map((p) => p.text).join('\n\n');

      if (activeMode === 'summarizer') {
        const res = summarizeTextLocally(combined, 5);
        setKeywords(res.keywords);
        setStats({ words: res.wordCount, minutes: res.readingMinutes });
        const formatted = [
          `EXECUTIVE SUMMARY (${name} · ${pages.length} pages)`,
          '='.repeat(50),
          res.summary || 'No extractable text layer found in this PDF.',
          '',
          'KEY TAKEAWAYS:',
          ...res.bullets.map((b, i) => `${i + 1}. ${b}`),
        ].join('\n');
        setOutputText(formatted);
        api.logHistory({ toolId: 'tool-pdf-summarizer', toolName: 'PDF AI Summarizer', toolSlug: 'pdf-summarizer', status: 'completed', details: `Summarized ${pages.length} pages locally` });
      } else if (activeMode === 'pdf-to-markdown') {
        const mdSections = pages.map((p) => {
          const avgFont = p.lines.reduce((a, l) => a + l.fontSize, 0) / Math.max(1, p.lines.length);
          const mdLines = p.lines.map((l) => {
            if (l.fontSize >= avgFont * 1.45) return `# ${l.text}`;
            if (l.fontSize >= avgFont * 1.18) return `## ${l.text}`;
            if (/^[-•*]\s+/.test(l.text)) return `- ${l.text.replace(/^[-•*]\s+/, '')}`;
            return l.text;
          });
          return `<!-- Page ${p.pageNumber} -->\n${mdLines.join('\n\n')}`;
        });
        setOutputText(mdSections.join('\n\n---\n\n'));
        setKeywords([]);
        setStats({ words: combined.split(/\s+/).filter(Boolean).length, minutes: pages.length });
        api.logHistory({ toolId: 'tool-pdf-to-markdown', toolName: 'PDF to Markdown', toolSlug: 'pdf-to-markdown', status: 'completed', details: `Converted ${pages.length} PDF pages to Markdown` });
      } else {
        const langName = TRANSLATION_LANGUAGES.find((l) => l.code === lang)?.name || lang.toUpperCase();
        const translatedPages: string[] = [];
        let usedOfflineFallback = false;

        for (const p of pages) {
          const pageText = p.text.trim();
          if (!pageText) {
            translatedPages.push(`[Page ${p.pageNumber} · ${langName}]\n(No text extracted on this page)`);
            continue;
          }
          try {
            const res = await translateText({
              text: pageText,
              sourceLang: 'auto',
              targetLang: lang,
            });
            translatedPages.push(`[Page ${p.pageNumber} · Translated to ${langName}]\n${res.translatedText}`);
          } catch {
            usedOfflineFallback = true;
            const dict = OFFLINE_GLOSSARIES[lang] || OFFLINE_GLOSSARIES.es;
            const fallbackTranslated = pageText.replace(/\b([a-zA-Z]+)\b/g, (match) => {
              const lower = match.toLowerCase();
              return dict[lower] ? `${dict[lower]}` : match;
            });
            translatedPages.push(`[Page ${p.pageNumber} · Offline Glossary (${lang.toUpperCase()})]\n${fallbackTranslated}`);
          }
        }

        if (usedOfflineFallback) {
          setErrorMsg('Translation service unavailable offline; showing limited local glossary matches.');
        }
        setOutputText(translatedPages.join('\n\n'));
        setKeywords([]);
        setStats({ words: combined.split(/\s+/).filter(Boolean).length, minutes: pages.length });
        api.logHistory({ toolId: 'tool-pdf-translate', toolName: 'Translate PDF', toolSlug: 'pdf-translate', status: 'completed', details: `Translated ${pages.length} pages to ${langName}` });
      }
      confetti({ particleCount: 35, spread: 50 });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to analyze PDF text.');
    } finally {
      setProcessing(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await processPdfBytes(bytes, file.name);
    e.target.value = '';
  };

  const handleSample = async () => {
    const sample = await createDemoPdf('Annual Product & Security Report', 3);
    await processPdfBytes(sample.bytes, sample.name);
  };

  const handleCopy = () => {
    if (!outputText) return;
    navigator.clipboard?.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!outputText) return;
    const ext = mode === 'pdf-to-markdown' ? 'md' : 'txt';
    downloadBytes(outputText, `${mode}-${Date.now()}.${ext}`, 'text/plain;charset=utf-8');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'summarizer', label: 'AI Summarizer' },
            { id: 'translate', label: 'Translate PDF' },
            { id: 'pdf-to-markdown', label: 'PDF to Markdown' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id as PdfIntelligenceMode);
                setOutputText('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                mode === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {mode === 'translate' && (
          <div className="flex items-center gap-2 text-xs">
            <Languages className="w-4 h-4 text-indigo-500" />
            <select
              value={targetLang}
              onChange={(e) => {
                const next = e.target.value;
                setTargetLang(next);
                if (lastPdfRef.current) {
                  processPdfBytes(lastPdfRef.current.bytes, lastPdfRef.current.name, 'translate', next);
                }
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Upload Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-300 dark:border-slate-700">
        <div>
          <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-500" />
            <span>{fileName ? `${fileName} (${pageCount} pages)` : 'Select a PDF to process locally'}</span>
          </p>
          <p className="text-[11px] text-slate-500">
            100% browser-native intelligence — zero external AI API calls or uploads.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept="application/pdf" onChange={handleFile} className="hidden" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={processing}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{processing ? 'Analyzing...' : 'Upload PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleSample}
            disabled={processing}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Sample PDF</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {outputText && (
        <div className="space-y-4">
          {stats && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {stats.words} words extracted
                </span>
                {keywords.map((kw) => (
                  <span key={kw} className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold">
                    #{kw}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={handleCopy} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 flex items-center gap-1">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button type="button" onClick={handleDownload} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white flex items-center gap-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .{mode === 'pdf-to-markdown' ? 'md' : 'txt'}</span>
                </button>
              </div>
            </div>
          )}

          <textarea
            readOnly
            rows={12}
            value={outputText}
            className="w-full p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed"
          />
        </div>
      )}
    </div>
  );
};
