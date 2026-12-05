import React, { useState } from 'react';
import { Copy, Check, Download, Sparkles, AlertCircle, CheckCircle2, FileCode, ArrowLeftRight } from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

export const JsonFormatterTool: React.FC = () => {
  const [input, setInput] = useState<string>(`{
  "platform": "ToolVault",
  "version": "2.0.0",
  "features": ["smart-search", "ai-recommendations", "workflows", "batch-processing"],
  "security": {
    "zeroStoragePolicy": true,
    "hardwareAccelerated": true
  },
  "stats": {
    "totalTools": 54,
    "uptime": 99.98
  }
}`);
  const [indent, setIndent] = useState<number>(2);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const formatJson = (spacing: number) => {
    try {
      const parsed = JSON.parse(input);
      const formatted = JSON.stringify(parsed, null, spacing);
      setInput(formatted);
      setError(null);
      setStatusMessage(`Successfully formatted with ${spacing} space indent`);
      setTimeout(() => setStatusMessage(null), 3000);
      api.logHistory({
        toolId: 'tool-json-format',
        toolName: 'JSON Formatter & Validator',
        toolSlug: 'json-formatter',
        status: 'completed',
        details: `Formatted JSON payload (${(formatted.length / 1024).toFixed(1)} KB)`
      });
    } catch (err: any) {
      setError(err.message);
      setStatusMessage(null);
    }
  };

  const minifyJson = () => {
    try {
      const parsed = JSON.parse(input);
      const minified = JSON.stringify(parsed);
      setInput(minified);
      setError(null);
      setStatusMessage('JSON minified to single line');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const validateJson = () => {
    try {
      JSON.parse(input);
      setError(null);
      setStatusMessage('Valid JSON syntax confirmed!');
      confetti({ particleCount: 30, spread: 45 });
      setTimeout(() => setStatusMessage(null), 3500);
    } catch (err: any) {
      setError(err.message);
      setStatusMessage(null);
    }
  };

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(input).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([input], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `data-${Date.now()}.json`;
    a.click();
  };

  return (
    <div id="json-formatter-runner" className="space-y-4">
      {/* Control bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="json-format-2sp"
            onClick={() => formatJson(2)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs shadow-indigo-600/30"
          >
            Format (2 Spaces)
          </button>
          <button
            id="json-format-4sp"
            onClick={() => formatJson(4)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            Format (4 Spaces)
          </button>
          <button
            id="json-minify-btn"
            onClick={minifyJson}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            Minify (Compact)
          </button>
          <button
            id="json-validate-btn"
            onClick={validateJson}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100"
          >
            Validate Syntax
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="json-copy-btn"
            onClick={handleCopy}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            id="json-download-btn"
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Download className="w-3.5 h-3.5" />
            .json
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span className="font-mono">{error}</span>
        </div>
      )}
      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Editor Textarea */}
      <div className="relative rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950 shadow-xs">
        <textarea
          id="json-editor-textarea"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setError(null);
          }}
          rows={16}
          spellCheck={false}
          className="w-full p-4 font-mono text-xs sm:text-sm bg-transparent text-slate-900 dark:text-slate-100 focus:outline-none resize-y leading-relaxed"
          placeholder="Paste or type raw JSON here..."
        />
        <div className="absolute bottom-3 right-4 px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-mono text-slate-500 dark:text-slate-400">
          {(input.length / 1024).toFixed(2)} KB | {input.split('\n').length} lines
        </div>
      </div>
    </div>
  );
};
