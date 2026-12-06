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

interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechLang: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', speechLang: 'en-US' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechLang: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', speechLang: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', speechLang: 'de-DE' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', speechLang: 'ar-SA' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', speechLang: 'ja-JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', speechLang: 'ko-KR' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', speechLang: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', speechLang: 'zh-TW' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', speechLang: 'pt-BR' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', speechLang: 'ru-RU' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', speechLang: 'it-IT' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', speechLang: 'tr-TR' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechLang: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechLang: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechLang: 'pa-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechLang: 'ur-PK' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', speechLang: 'nl-NL' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', speechLang: 'pl-PL' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', speechLang: 'vi-VN' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', speechLang: 'th-TH' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', speechLang: 'id-ID' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', speechLang: 'ms-MY' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', speechLang: 'sv-SE' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', speechLang: 'el-GR' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', speechLang: 'uk-UA' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', speechLang: 'he-IL' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', speechLang: 'fa-IR' },
];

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

function detectScriptLanguage(text: string): string {
  const sample = text.trim();
  if (!sample) return 'en';

  if (/[\u0900-\u097F]/.test(sample)) return 'hi';
  if (/[\u0980-\u09FF]/.test(sample)) return 'bn';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te';
  if (/[\u0A80-\u0AFF]/.test(sample)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(sample)) return 'pa';
  if (/[\u0600-\u06FF]/.test(sample)) return 'ar';
  if (/[\u0590-\u05FF]/.test(sample)) return 'he';
  if (/[\u0E00-\u0E7F]/.test(sample)) return 'th';
  if (/[\u0370-\u03FF]/.test(sample)) return 'el';
  if (/[\u0400-\u04FF]/.test(sample)) return 'ru';
  if (/[\u3040-\u30FF]/.test(sample)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(sample)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(sample)) return 'zh-CN';

  const lower = ` ${sample.toLowerCase()} `;
  if (/\b(hola|gracias|buenos|cómo|estás|para|que|por favor)\b/.test(lower) || /[ñ¿¡]/.test(sample)) return 'es';
  if (/\b(bonjour|merci|comment|avec|pourquoi|être|très)\b/.test(lower)) return 'fr';
  if (/\b(hallo|danke|bitte|nicht|und|ich|wie geht)\b/.test(lower) || /ß/.test(sample)) return 'de';
  if (/\b(olá|obrigado|obrigada|você|bom dia|tudo bem)\b/.test(lower)) return 'pt';
  if (/\b(ciao|grazie|buongiorno|per favore|come stai)\b/.test(lower)) return 'it';
  if (/\b(merhaba|teşekkür|nasılsın|lütfen)\b/.test(lower)) return 'tr';

  return 'en';
}

function splitIntoChunks(text: string, maxChunkLen = 450): string[] {
  if (text.length <= maxChunkLen) return [text];
  const chunks: string[] = [];
  const paragraphs = text.split('\n');

  let current = '';
  for (const para of paragraphs) {
    if (para.length > maxChunkLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const sentences = para.match(/[^.!?]+[.!?]*\s*/g) || [para];
      for (const s of sentences) {
        if ((current + s).length > maxChunkLen) {
          if (current) chunks.push(current.trim());
          if (s.length > maxChunkLen) {
            for (let i = 0; i < s.length; i += maxChunkLen) {
              chunks.push(s.slice(i, i + maxChunkLen));
            }
            current = '';
          } else {
            current = s;
          }
        } else {
          current += s;
        }
      }
      if (current) {
        chunks.push(current);
        current = '';
      }
    } else {
      const next = current ? `${current}\n${para}` : para;
      if (next.length > maxChunkLen) {
        chunks.push(current);
        current = para;
      } else {
        current = next;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks.filter((c) => c.length > 0);
}

async function translateChunkMyMemory(text: string, src: string, tgt: string): Promise<string> {
  const pair = `${src}|${tgt}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Translation request failed (${res.status})`);
  const data = await res.json();
  if (data?.responseStatus && Number(data.responseStatus) >= 400 && !data?.responseData?.translatedText) {
    throw new Error(data.responseDetails || 'Translation limit reached');
  }
  const translated = data?.responseData?.translatedText;
  if (!translated || typeof translated !== 'string') {
    throw new Error('Invalid translation response');
  }
  if (translated.toUpperCase().includes('MYMEMORY WARNING')) {
    throw new Error('Daily public translation limit reached');
  }
  return translated;
}

async function translateChunkLingva(text: string, src: string, tgt: string): Promise<string> {
  const srcCode = src.split('-')[0];
  const tgtCode = tgt === 'zh-CN' ? 'zh' : tgt === 'zh-TW' ? 'zh_HANT' : tgt.split('-')[0];
  const url = `https://lingva.ml/api/v1/${encodeURIComponent(srcCode)}/${encodeURIComponent(tgtCode)}/${encodeURIComponent(text)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Backup translation service unavailable');
  const data = await res.json();
  if (!data?.translation) throw new Error('Empty translation response');
  return data.translation;
}

export const LanguageTranslatorTool: React.FC = () => {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('hi');
  const [sourceText, setSourceText] = useState<string>(
    'Hello! Welcome to ToolVault. Everything you need to work faster is right here in your browser.'
  );
  const [translatedText, setTranslatedText] = useState<string>('');
  const [detectedLang, setDetectedLang] = useState<string>('en');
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

  const effectiveSource = sourceLang === 'auto' ? detectScriptLanguage(sourceText) : sourceLang;

  useEffect(() => {
    setDetectedLang(detectScriptLanguage(sourceText));
  }, [sourceText]);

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
    tgtOverride?: string
  ) => {
    const raw = (textOverride ?? sourceText).trim();
    if (!raw) {
      setTranslatedText('');
      setErrorMsg(null);
      return;
    }

    const activeSrcSetting = srcOverride ?? sourceLang;
    const activeTgt = tgtOverride ?? targetLang;
    const resolvedSrc =
      activeSrcSetting === 'auto' ? detectScriptLanguage(raw) : activeSrcSetting;
    setDetectedLang(resolvedSrc);

    if (resolvedSrc === activeTgt) {
      setTranslatedText(raw);
      setErrorMsg(null);
      return;
    }

    setTranslating(true);
    setErrorMsg(null);

    try {
      const chunks = splitIntoChunks(raw, 450);
      const translatedChunks: string[] = [];

      for (const chunk of chunks) {
        try {
          const res = await translateChunkMyMemory(chunk, resolvedSrc, activeTgt);
          translatedChunks.push(res);
        } catch {
          const fallbackRes = await translateChunkLingva(chunk, resolvedSrc, activeTgt);
          translatedChunks.push(fallbackRes);
        }
      }

      const finalOutput = translatedChunks.join('\n').trim();
      setTranslatedText(finalOutput);
      saveToHistory(resolvedSrc, activeTgt, raw, finalOutput);

      const srcName = LANGUAGES.find((l) => l.code === resolvedSrc)?.name || resolvedSrc.toUpperCase();
      const tgtName = LANGUAGES.find((l) => l.code === activeTgt)?.name || activeTgt.toUpperCase();
      api.logHistory({
        toolId: 'tool-translator',
        toolName: 'Language Translator',
        toolSlug: 'translator',
        status: 'completed',
        details: `Translated ${raw.length} characters (${srcName} → ${tgtName})`,
      });
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          'Unable to reach the translation service right now. Please check your internet connection and try again.'
      );
    } finally {
      setTranslating(false);
    }
  };

  // Run initial translation once on mount for instant first impression
  useEffect(() => {
    runTranslation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      runTranslation(nextInput, nextSource, nextTarget);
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
    const langMeta = LANGUAGES.find((l) => l.code === langCode);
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
    runTranslation(text);
  };

  const sourceMeta = LANGUAGES.find((l) => l.code === effectiveSource);
  const targetMeta = LANGUAGES.find((l) => l.code === targetLang);
  const sourceWordCount = sourceText.trim() ? sourceText.trim().split(/\s+/).length : 0;
  const targetWordCount = translatedText.trim() ? translatedText.trim().split(/\s+/).length : 0;

  return (
    <div id="language-translator-runner" className="space-y-6 min-w-0">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5 overflow-hidden">
        {/* Top Bar: Quick Language Pairs + File Upload */}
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
                    if (sourceText.trim()) runTranslation(sourceText, pair.from, pair.to);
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

          <div className="flex items-center gap-2 shrink-0">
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
                if (sourceText.trim()) runTranslation(sourceText, next, targetLang);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              <option value="auto">Auto-Detect Language ({sourceMeta?.name || 'English'})</option>
              {LANGUAGES.map((l) => (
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
                if (sourceText.trim()) runTranslation(sourceText, sourceLang, next);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white"
            >
              {LANGUAGES.map((l) => (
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
                    setSourceText('');
                    setTranslatedText('');
                    setErrorMsg(null);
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
                  runTranslation();
                }
              }}
              placeholder="Type or paste text to translate... (Press Ctrl+Enter to translate)"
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
                onClick={() => runTranslation()}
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
              {translating ? (
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                  <span>Translating into {targetMeta?.name}...</span>
                </div>
              ) : translatedText ? (
                translatedText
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
                {LANGUAGES.length} Languages Ready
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
              onClick={() => runTranslation()}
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
                runTranslation(phrase.text);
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
