import React, { useState, useRef, useEffect } from 'react';
import {
  Languages,
  ArrowRightLeft,
  Copy,
  Check,
  Volume2,
  VolumeX,
  Download,
  Upload,
  Trash2,
  History,
  Sparkles,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { api } from '../../../services/api';
import {
  TRANSLATION_LANGUAGES,
  detectScriptLanguage,
  translateText
} from '../../../utils/translator';

const QUICK_PAIRS: Array<{ from: string; to: string; label: string }> = [
  { from: 'en', to: 'hi', label: 'English → Hindi' },
  { from: 'hi', to: 'en', label: 'Hindi → English' },
  { from: 'en', to: 'es', label: 'English → Spanish' },
  { from: 'en', to: 'fr', label: 'English → French' },
  { from: 'en', to: 'ar', label: 'English → Arabic' },
  { from: 'en', to: 'ja', label: 'English → Japanese' },
];

const SAMPLE_PHRASES: Array<{ label: string; text: string }> = [
  {
    label: 'Greeting',
    text: 'Hello! How are you doing today? Nice to meet you.',
  },
  {
    label: 'Business',
    text: 'Thank you for your email. Please find the updated project proposal attached for your review.',
  },
  {
    label: 'Travel',
    text: 'Excuse me, could you please tell me the way to the nearest train station?',
  },
  {
    label: 'Tech Support',
    text: 'Please clear your browser cache and refresh the page to apply the latest update.',
  },
];

interface TranslationHistoryItem {
  id: string;
  sourceLang: string;
  targetLang: string;
  sourceText: string;
  translatedText: string;
  timestamp: string;
}

const HISTORY_KEY = 'toolvault_translator_history_v1';
const MAX_CHARS = 3000;

export const LanguageTranslatorTool: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('hi');
  const [sourceText, setSourceText] = useState<string>(
    'Hello! Welcome to ToolVault. Everything you need to work faster is right here in your browser.'
  );
  const [translatedText, setTranslatedText] = useState<string>('');
  const [detectedLang, setDetectedLang] = useState<string>('en');
  const [autoTranslate, setAutoTranslate] = useState<boolean>(true);
  const [translating, setTranslating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedSource, setCopiedSource] = useState<boolean>(false);
  const [copiedTarget, setCopiedTarget] = useState<boolean>(false);
  const [speakingSide, setSpeakingSide] = useState<'source' | 'target' | null>(null);
  const [history, setHistory] = useState<TranslationHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef<number>(0);

  const effectiveSource = sourceLang === 'auto' ? detectedLang : sourceLang;

  useEffect(() => {
    if (sourceLang === 'auto') {
      setDetectedLang(detectScriptLanguage(sourceText));
    }
  }, [sourceText, sourceLang]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const saveToHistory = (srcCode: string, tgtCode: string, src: string, tgt: string) => {
    const item: TranslationHistoryItem = {
      id: `tr-${Date.now()}`,
      sourceLang: srcCode,
      targetLang: tgtCode,
      sourceText: src.slice(0, 220),
      translatedText: tgt.slice(0, 220),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setHistory((prev) => {
      const deduped = prev.filter(
        (h) => !(h.sourceText === item.sourceText && h.targetLang === item.targetLang)
      );
      const next = [item, ...deduped].slice(0, 8);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const runTranslation = async (
    textOverride?: string,
    srcOverride?: string,
    tgtOverride?: string,
    logUsage = true
  ) => {
    const raw = (textOverride ?? sourceText).trim();
    if (!raw) {
      requestIdRef.current += 1;
      setTranslatedText('');
      setErrorMsg(null);
      setTranslating(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    const activeSrcSetting = srcOverride ?? sourceLang;
    const activeTgt = tgtOverride ?? targetLang;

    setTranslating(true);
    setErrorMsg(null);

    try {
      const result = await translateText({
        text: raw,
        sourceLang: activeSrcSetting,
        targetLang: activeTgt,
      });

      if (reqId !== requestIdRef.current) return;

      setDetectedLang(result.detectedSourceLang);
      setTranslatedText(result.translatedText);

      if (logUsage && result.translatedText) {
        saveToHistory(result.detectedSourceLang, activeTgt, raw, result.translatedText);
        const srcName =
          TRANSLATION_LANGUAGES.find((l) => l.code === result.detectedSourceLang)?.name ||
          result.detectedSourceLang.toUpperCase();
        const tgtName =
          TRANSLATION_LANGUAGES.find((l) => l.code === activeTgt)?.name || activeTgt.toUpperCase();
        api.logHistory({
          toolId: 'tool-translator',
          toolName: 'Language Translator',
          toolSlug: 'translator',
          status: 'completed',
          details: `Translated ${raw.length} characters (${srcName} → ${tgtName})`,
        });
      }
    } catch (err: any) {
      if (reqId !== requestIdRef.current) return;
      setErrorMsg(
        err?.message ||
          'Unable to reach the translation service right now. Please check your internet connection and try again.'
      );
    } finally {
      if (reqId === requestIdRef.current) {
        setTranslating(false);
      }
    }
  };

  // Auto-translate live as user types (debounced 500ms) & on initial mount
  useEffect(() => {
    if (!autoTranslate) return;
    if (!sourceText.trim()) {
      setTranslatedText('');
      setErrorMsg(null);
      return;
    }
    const timer = setTimeout(() => {
      runTranslation(sourceText, sourceLang, targetLang, false);
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceText, sourceLang, targetLang, autoTranslate]);

  const handleSwap = () => {
    const prevSourceResolved = sourceLang === 'auto' ? detectedLang : sourceLang;
    const nextSource = targetLang;
    const nextTarget = prevSourceResolved;
    const nextInput = translatedText || sourceText;

    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
    if (nextInput.trim()) {
      runTranslation(nextInput, nextSource, nextTarget, true);
    }
  };

  const handleSpeak = (side: 'source' | 'target') => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingSide === side) {
      window.speechSynthesis.cancel();
      setSpeakingSide(null);
      return;
    }

    const textToSpeak = side === 'source' ? sourceText.trim() : translatedText.trim();
    if (!textToSpeak) return;

    window.speechSynthesis.cancel();
    const langCode = side === 'source' ? effectiveSource : targetLang;
    const langMeta = TRANSLATION_LANGUAGES.find((l) => l.code === langCode);
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = langMeta?.speechLang || 'en-US';
    utterance.onend = () => setSpeakingSide(null);
    utterance.onerror = () => setSpeakingSide(null);
    setSpeakingSide(side);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopy = (text: string, side: 'source' | 'target') => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    if (side === 'source') {
      setCopiedSource(true);
      setTimeout(() => setCopiedSource(false), 1800);
    } else {
      setCopiedTarget(true);
      setTimeout(() => setCopiedTarget(false), 1800);
    }
  };

  const handleDownloadTxt = () => {
    if (!translatedText) return;
    const blob = new Blob([translatedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation-${targetLang}-${Date.now()}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = (await file.text()).slice(0, MAX_CHARS);
    setSourceText(text);
    e.target.value = '';
    runTranslation(text, sourceLang, targetLang, true);
  };

  const sourceMeta = TRANSLATION_LANGUAGES.find((l) => l.code === effectiveSource);
  const targetMeta = TRANSLATION_LANGUAGES.find((l) => l.code === targetLang);
  const sourceWordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;
  const targetWordCount = translatedText.trim() ? translatedText.trim().split(/\s+/).length : 0;

  return (
    <div id="language-translator-runner" className="space-y-6 min-w-0">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 overflow-hidden">
        {/* Top Bar: Quick Language Pairs + Auto-Translate Toggle & File Upload */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-400">Popular Pairs:</span>
            {QUICK_PAIRS.map((pair) => {
              const active = sourceLang === pair.from && targetLang === pair.to;
              return (
                <button
                  key={pair.label}
                  type="button"
                  onClick={() => {
                    setSourceLang(pair.from);
                    setTargetLang(pair.to);
                    if (sourceText.trim()) runTranslation(sourceText, pair.from, pair.to, true);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  {pair.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <input
                type="checkbox"
                checked={autoTranslate}
                onChange={(e) => setAutoTranslate(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <span>Live Translate</span>
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.csv,.srt,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .TXT</span>
            </button>
          </div>
        </div>

        {/* Language Selector Row */}
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
          <div className="md:col-span-5 space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tr-source-select" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                From Language
              </label>
              {sourceLang === 'auto' && sourceText.trim() && (
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 truncate">
                  Detected: {sourceMeta?.name}
                </span>
              )}
            </div>
            <select
              id="tr-source-select"
              value={sourceLang}
              onChange={(e) => {
                const next = e.target.value;
                setSourceLang(next);
                if (sourceText.trim()) runTranslation(sourceText, next, targetLang, true);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              <option value="auto">Auto-Detect Language ({sourceMeta?.name || 'English'})</option>
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} — {l.nativeName}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap languages"
              title="Swap source and target languages"
              className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-5 space-y-1.5 min-w-0">
            <label htmlFor="tr-target-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Translate To
            </label>
            <select
              id="tr-target-select"
              value={targetLang}
              onChange={(e) => {
                const next = e.target.value;
                setTargetLang(next);
                if (sourceText.trim()) runTranslation(sourceText, sourceLang, next, true);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} — {l.nativeName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dual Text Areas */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Source Input Box */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col min-w-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                {sourceLang === 'auto' ? `Auto (${sourceMeta?.name})` : `${sourceMeta?.name} (${sourceMeta?.nativeName})`}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSpeak('source')}
                  disabled={!sourceText.trim()}
                  title="Listen to source text"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  {speakingSide === 'source' ? <VolumeX className="w-4 h-4 text-indigo-500" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(sourceText, 'source')}
                  disabled={!sourceText.trim()}
                  title="Copy source text"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  {copiedSource ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    requestIdRef.current += 1;
                    setSourceText('');
                    setTranslatedText('');
                    setErrorMsg(null);
                    setTranslating(false);
                  }}
                  disabled={!sourceText}
                  title="Clear text"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <textarea
              id="tr-source-textarea"
              rows={7}
              maxLength={MAX_CHARS}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value.slice(0, MAX_CHARS))}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  runTranslation(sourceText, sourceLang, targetLang, true);
                }
              }}
              placeholder="Type or paste words or sentences to translate..."
              className="w-full p-4 bg-transparent text-sm sm:text-base text-slate-900 dark:text-white leading-relaxed resize-y focus:outline-none min-h-[180px]"
            />

            <div className="px-4 py-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
              <span>
                {sourceWordCount} words · {sourceText.length} / {MAX_CHARS} chars
              </span>
              <button
                id="tr-translate-btn"
                type="button"
                disabled={translating || !sourceText.trim()}
                onClick={() => runTranslation(sourceText, sourceLang, targetLang, true)}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                {translating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Languages className="w-3.5 h-3.5" />}
                <span>{translating ? 'Translating...' : 'Translate'}</span>
              </button>
            </div>
          </div>

          {/* Target Output Box */}
          <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-indigo-50/30 dark:bg-slate-800/40 flex flex-col min-w-0 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-indigo-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 truncate">
                {targetMeta?.name} ({targetMeta?.nativeName})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSpeak('target')}
                  disabled={!translatedText.trim()}
                  title="Listen to translation"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  {speakingSide === 'target' ? <VolumeX className="w-4 h-4 text-indigo-500" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  disabled={!translatedText.trim()}
                  title="Download translation as .txt"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 disabled:opacity-30"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(translatedText, 'target')}
                  disabled={!translatedText.trim()}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400 disabled:opacity-40 inline-flex items-center gap-1"
                >
                  {copiedTarget ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedTarget ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 p-4 text-sm sm:text-base text-slate-900 dark:text-white leading-relaxed whitespace-pre-wrap break-words min-h-[180px]">
              {translating && !translatedText ? (
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                  <span>Translating into {targetMeta?.name}...</span>
                </div>
              ) : translatedText ? (
                <div className={translating ? 'opacity-60 transition-opacity' : ''}>{translatedText}</div>
              ) : (
                <span className="text-slate-400 text-sm">
                  Translation will appear here...
                </span>
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-indigo-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-400 tabular-nums">
              <span>
                {targetWordCount} words · {translatedText.length} chars
              </span>
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                {translating ? 'Updating...' : `${TRANSLATION_LANGUAGES.length} Languages Ready`}
              </span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="break-words">{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => runTranslation(sourceText, sourceLang, targetLang, true)}
              className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold shrink-0 hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        )}

        {/* Quick Sample Phrases */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <Sparkles className="w-3 h-3 text-indigo-500" /> Quick Phrases:
          </span>
          {SAMPLE_PHRASES.map((phrase) => (
            <button
              key={phrase.label}
              type="button"
              onClick={() => {
                setSourceText(phrase.text);
                runTranslation(phrase.text, sourceLang, targetLang, true);
              }}
              className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition-colors"
            >
              {phrase.label}
            </button>
          ))}
        </div>
      </div>

      {/* Recent Translations History */}
      {history.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-indigo-500" />
              Recent Translations
            </h3>
            <button
              type="button"
              onClick={() => {
                setHistory([]);
                try {
                  localStorage.removeItem(HISTORY_KEY);
                } catch {
                  // ignore
                }
              }}
              className="text-xs font-semibold text-slate-400 hover:text-rose-500"
            >
              Clear History
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSourceLang(item.sourceLang);
                  setTargetLang(item.targetLang);
                  setSourceText(item.sourceText);
                  setTranslatedText(item.translatedText);
                }}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 text-left space-y-1.5 transition-colors min-w-0 overflow-hidden"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                  <span>
                    {item.sourceLang.toUpperCase()} → {item.targetLang.toUpperCase()}
                  </span>
                  <span className="text-slate-400 font-normal">{item.timestamp}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.sourceText}</p>
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{item.translatedText}</p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
