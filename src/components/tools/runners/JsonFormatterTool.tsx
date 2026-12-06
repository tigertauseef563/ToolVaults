import React, { useState, useRef } from 'react';
import {
  Copy,
  Check,
  Download,
  AlertCircle,
  CheckCircle2,
  Upload,
  Trash2,
  ArrowDownAZ,
  FileCode,
  Wand2
} from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

type ViewMode = 'editor' | 'tree' | 'typescript' | 'csv';

function sortObjectKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectKeysDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    Object.keys(val as Record<string, unknown>)
      .sort((a, b) => a.localeCompare(b))
      .forEach((k) => {
        out[k] = sortObjectKeysDeep((val as Record<string, unknown>)[k]);
      });
    return out;
  }
  return val;
}

function jsonToTypeScript(obj: unknown, rootName = 'RootObject'): string {
  const interfaces: string[] = [];
  const seen = new Set<string>();

  const inferType = (val: unknown, name: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const inner = inferType(val[0], `${name}Item`);
      return `${inner}[]`;
    }
    if (typeof val === 'object') {
      const safeName = name.replace(/[^a-zA-Z0-9]/g, '') || 'Item';
      if (!seen.has(safeName)) {
        seen.add(safeName);
        const entries = Object.entries(val as Record<string, unknown>);
        const lines = entries.map(([k, v]) => {
          const propName = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`;
          const childName = k.charAt(0).toUpperCase() + k.slice(1);
          return `  ${propName}: ${inferType(v, childName)};`;
        });
        interfaces.push(`export interface ${safeName} {\n${lines.join('\n')}\n}`);
      }
      return safeName;
    }
    return typeof val;
  };

  inferType(obj, rootName);
  return interfaces.reverse().join('\n\n') || `export type ${rootName} = ${typeof obj};`;
}

function jsonToCsv(data: unknown): string {
  const rows = Array.isArray(data) ? data : [data];
  if (rows.length === 0 || typeof rows[0] !== 'object' || rows[0] === null) {
    throw new Error('JSON must be an object or array of objects to convert to CSV.');
  }
  const headers = Array.from(
    new Set(rows.flatMap((r) => (r && typeof r === 'object' ? Object.keys(r as Record<string, unknown>) : [])))
  );
  const escapeCell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    const rec = row as Record<string, unknown>;
    lines.push(headers.map((h) => escapeCell(rec[h])).join(','));
  }
  return lines.join('\n');
}

const JsonTreeNode: React.FC<{ label?: string; value: unknown; depth?: number }> = ({
  label,
  value,
  depth = 0,
}) => {
  const [open, setOpen] = useState(depth < 2);
  const isObj = value !== null && typeof value === 'object';
  const isArr = Array.isArray(value);

  if (!isObj) {
    const colorClass =
      typeof value === 'string'
        ? 'text-emerald-600 dark:text-emerald-400'
        : typeof value === 'number'
        ? 'text-indigo-600 dark:text-indigo-400'
        : typeof value === 'boolean'
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-400';

    return (
      <div className="font-mono text-xs py-0.5 pl-4 flex items-baseline gap-1.5">
        {label !== undefined && <span className="text-slate-500 dark:text-slate-400">{label}:</span>}
        <span className={colorClass}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = isArr
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="font-mono text-xs py-0.5 pl-3">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 text-left hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        <span className="text-slate-400 w-3">{open ? '▾' : '▸'}</span>
        {label !== undefined && <span className="font-semibold text-slate-800 dark:text-slate-200">{label}:</span>}
        <span className="text-slate-400">
          {isArr ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="border-l border-slate-200 dark:border-slate-800 ml-1.5 pl-2">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} label={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export const JsonFormatterTool: React.FC = () => {
  const [input, setInput] = useState<string>(`{
  "platform": "ToolVault",
  "version": "2.4.0",
  "features": ["smart-search", "workflows", "batch-processing", "client-privacy"],
  "security": {
    "zeroStoragePolicy": true,
    "clientSideOnly": true
  },
  "catalog": [
    { "suite": "PDF Tools", "count": 33, "free": true },
    { "suite": "Developer Tools", "count": 11, "free": true }
  ]
}`);
  const [viewMode, setViewMode] = useState<ViewMode>('editor');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatJson = (spacing: number) => {
    try {
      const parsed = JSON.parse(input);
      const formatted = JSON.stringify(parsed, null, spacing);
      setInput(formatted);
      setError(null);
      setStatusMessage(`Formatted cleanly with ${spacing}-space indentation`);
      setTimeout(() => setStatusMessage(null), 3000);
      api.logHistory({
        toolId: 'tool-json-format',
        toolName: 'JSON Formatter & Validator',
        toolSlug: 'json-formatter',
        status: 'completed',
        details: `Formatted JSON payload (${(formatted.length / 1024).toFixed(1)} KB)`,
      });
    } catch (err: any) {
      setError(err.message);
      setStatusMessage(null);
    }
  };

  const sortKeys = () => {
    try {
      const parsed = JSON.parse(input);
      const sorted = sortObjectKeysDeep(parsed);
      setInput(JSON.stringify(sorted, null, 2));
      setError(null);
      setStatusMessage('Sorted all object keys alphabetically (A–Z)');
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err: any) {
      setError(err.message);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result);
        setError(null);
        setStatusMessage(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
  };

  let parsedData: unknown = null;
  let parseErr: string | null = null;
  try {
    parsedData = JSON.parse(input);
  } catch (e: any) {
    parseErr = e.message;
  }

  let derivedOutput = input;
  if (viewMode === 'typescript') {
    derivedOutput = parsedData !== null ? jsonToTypeScript(parsedData) : `// Fix JSON syntax error:\n// ${parseErr}`;
  } else if (viewMode === 'csv') {
    try {
      derivedOutput = parsedData !== null ? jsonToCsv(parsedData) : `Fix JSON syntax error: ${parseErr}`;
    } catch (e: any) {
      derivedOutput = e.message;
    }
  }

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(derivedOutput).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext = viewMode === 'typescript' ? 'ts' : viewMode === 'csv' ? 'csv' : 'json';
    const mime = viewMode === 'csv' ? 'text/csv' : 'application/json';
    const blob = new Blob([derivedOutput], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `toolvault-export-${Date.now()}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div id="json-formatter-runner" className="space-y-4">
      <input ref={fileInputRef} type="file" accept=".json,.txt" className="hidden" onChange={handleFileUpload} />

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
            4 Spaces
          </button>
          <button
            id="json-sort-btn"
            onClick={sortKeys}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
          >
            <ArrowDownAZ className="w-3.5 h-3.5" />
            Sort Keys
          </button>
          <button
            id="json-minify-btn"
            onClick={minifyJson}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
          >
            Minify
          </button>
          <button
            id="json-validate-btn"
            onClick={validateJson}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100"
          >
            Validate
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload
          </button>
          <button
            type="button"
            onClick={() => setInput('')}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1 hover:text-rose-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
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
            Export
          </button>
        </div>
      </div>

      {/* View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          {[
            { id: 'editor', label: 'Code Editor' },
            { id: 'tree', label: 'Tree Explorer' },
            { id: 'typescript', label: 'To TypeScript' },
            { id: 'csv', label: 'To CSV' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id as ViewMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === m.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setInput(
              JSON.stringify(
                [
                  { id: 101, name: 'Aarav Patel', role: 'Creator', plan: 'pro', active: true },
                  { id: 102, name: 'Sara Khan', role: 'Student', plan: 'free', active: true },
                ],
                null,
                2
              )
            );
            setError(null);
          }}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
        >
          <Wand2 className="w-3.5 h-3.5" />
          Load Array Sample
        </button>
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

      {/* Main Workspace */}
      {viewMode === 'editor' && (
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
      )}

      {viewMode === 'tree' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 max-h-[460px] overflow-auto">
          {parsedData !== null ? (
            <JsonTreeNode value={parsedData} />
          ) : (
            <p className="text-xs font-mono text-rose-500">Cannot build tree: {parseErr}</p>
          )}
        </div>
      )}

      {(viewMode === 'typescript' || viewMode === 'csv') && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5 text-indigo-500" />
              {viewMode === 'typescript' ? 'Generated TypeScript Interfaces' : 'Converted CSV Output'}
            </span>
          </div>
          <pre className="font-mono text-xs text-slate-900 dark:text-slate-100 overflow-x-auto max-h-[400px] whitespace-pre-wrap">
            {derivedOutput}
          </pre>
        </div>
      )}
    </div>
  );
};
