import React, { useState, useRef } from 'react';
import { Type, FileText, Copy, Check, Trash2, Upload, Download } from 'lucide-react';

interface TextToolsSuiteProps {
  initialTool?: 'case-converter' | 'word-counter';
}

export const TextToolsSuite: React.FC<TextToolsSuiteProps> = ({ initialTool = 'case-converter' }) => {
  const [activeTab, setActiveTab] = useState<'case-converter' | 'word-counter'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);
  const [wordGoal, setWordGoal] = useState<number>(300);
  const fileRef = useRef<HTMLInputElement>(null);

  // 1. Case Converter State
  const [inputText, setInputText] = useState(
    'The quick brown fox jumps over the lazy dog. Modern developer tools improve engineering velocity.'
  );

  const toTitleCase = (str: string) =>
    str.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase());

  const splitWords = (str: string) =>
    str
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .split(/[^a-zA-Z0-9]+/)
      .filter(Boolean);

  const toCamelCase = (str: string) =>
    splitWords(str)
      .map((w, idx) =>
        idx === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
      )
      .join('');

  const toPascalCase = (str: string) =>
    splitWords(str)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join('');

  const toSnakeCase = (str: string) =>
    str
      .trim()
      .toLowerCase()
      .replace(/[\s\W-]+/g, '_');

  const toKebabCase = (str: string) =>
    str
      .trim()
      .toLowerCase()
      .replace(/[\s\W_]+/g, '-');

  const toConstantCase = (str: string) =>
    str
      .trim()
      .toUpperCase()
      .replace(/[\s\W-]+/g, '_');

  const toSentenceCase = (str: string) =>
    str
      .toLowerCase()
      .replace(/(^\s*\w|[\.\!\?]\s*\w)/g, (c) => c.toUpperCase());

  const caseTransformations = [
    { label: 'UPPERCASE', val: inputText.toUpperCase() },
    { label: 'lowercase', val: inputText.toLowerCase() },
    { label: 'Title Case', val: toTitleCase(inputText) },
    { label: 'Sentence case', val: toSentenceCase(inputText) },
    { label: 'camelCase', val: toCamelCase(inputText) },
    { label: 'PascalCase', val: toPascalCase(inputText) },
    { label: 'snake_case', val: toSnakeCase(inputText) },
    { label: 'kebab-case', val: toKebabCase(inputText) },
    { label: 'CONSTANT_CASE', val: toConstantCase(inputText) }
  ];

  // 2. Word Counter State
  const [wordCountText, setWordCountText] = useState(
    'Engineering high-scale cloud software requires a relentless commitment to clarity, modularity, and client-side performance. When building developer workflows, zero-latency feedback loops keep developers in flow state.'
  );

  const getWordStats = (text: string) => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const characters = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter(Boolean).length : 0;
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter(Boolean).length : 0;
    const readingTimeMinutes = (words / 200).toFixed(1);
    const speakingTimeMinutes = (words / 130).toFixed(1);

    // Keyword density
    const frequencyMap: Record<string, number> = {};
    if (trimmed) {
      trimmed
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .forEach((w) => {
          if (w.length > 3) {
            frequencyMap[w] = (frequencyMap[w] || 0) + 1;
          }
        });
    }

    const topKeywords = Object.entries(frequencyMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      words,
      characters,
      charsNoSpaces,
      sentences,
      paragraphs,
      readingTimeMinutes,
      speakingTimeMinutes,
      topKeywords
    };
  };

  const wordStats = getWordStats(wordCountText);

  const copyVal = (val: string, tag: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopied(tag);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div id="text-tools-runner" className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'case-converter', label: 'Case Converter & Transformer', icon: Type },
          { id: 'word-counter', label: 'Word Counter & Readability', icon: FileText }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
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

      {/* 1. Case Converter */}
      {activeTab === 'case-converter' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Input Text to Transform
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputText((t) => t.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim())}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  Trim Spaces
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInputText((t) => Array.from(new Set(t.split('\n'))).join('\n'))
                  }
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  Deduplicate Lines
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInputText((t) => t.split('\n').sort((a, b) => a.localeCompare(b)).join('\n'))
                  }
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                >
                  Sort Lines A–Z
                </button>
                <button
                  onClick={() => setInputText('')}
                  className="text-xs text-slate-400 hover:text-rose-500 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              </div>
            </div>
            <textarea
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste or type text here..."
              className="w-full p-3 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {caseTransformations.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-2 hover:border-indigo-400 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{item.label}</span>
                  <button
                    onClick={() => copyVal(item.val, `case-${idx}`)}
                    className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-700 transition-colors"
                    title="Copy output"
                  >
                    {copied === `case-${idx}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <p className="text-xs font-mono text-slate-800 dark:text-slate-200 line-clamp-3 select-all">
                  {item.val || '(empty)'}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Word Counter */}
      {activeTab === 'word-counter' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-center">
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase">Words</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{wordStats.words}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Characters</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{wordStats.characters}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Sentences</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{wordStats.sentences}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center">
              <span className="text-[11px] font-bold text-slate-400 uppercase">Paragraphs</span>
              <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{wordStats.paragraphs}</p>
            </div>
          </div>

          {/* Goal & File Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex-1 min-w-[200px] space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Word Goal Progress ({wordStats.words} / {wordGoal})
                </span>
                <input
                  type="number"
                  min={10}
                  max={50000}
                  value={wordGoal}
                  onChange={(e) => setWordGoal(Math.max(10, Number(e.target.value) || 100))}
                  className="w-20 px-2 py-0.5 text-xs font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  title="Target word count"
                />
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((wordStats.words / wordGoal) * 100))}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".txt,.md"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') setWordCountText(reader.result);
                  };
                  reader.readAsText(f);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" />
                Load .txt
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([wordCountText], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `text-export-${Date.now()}.txt`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 4000);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Save .txt
              </button>
            </div>
          </div>

          <div>
            <textarea
              rows={6}
              value={wordCountText}
              onChange={(e) => setWordCountText(e.target.value)}
              placeholder="Paste or write text to analyze in real-time..."
              className="w-full p-4 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Reading & Speaking Estimates</span>
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-500">Silent Reading Time:</span>
                <span className="font-bold text-slate-900 dark:text-white">{wordStats.readingTimeMinutes} min</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-500">Speaking / Presentation Time:</span>
                <span className="font-bold text-slate-900 dark:text-white">{wordStats.speakingTimeMinutes} min</span>
              </div>
              <div className="flex items-center justify-between text-xs py-1">
                <span className="text-slate-500">Characters (No Spaces):</span>
                <span className="font-bold text-slate-900 dark:text-white">{wordStats.charsNoSpaces}</span>
              </div>
            </div>

            {wordStats.topKeywords.length > 0 && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Top Keyword Frequencies</span>
                <div className="flex flex-wrap gap-2 pt-1">
                  {wordStats.topKeywords.map(([kw, count], idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-indigo-600 dark:text-indigo-400 font-bold"
                    >
                      {kw} ({count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
