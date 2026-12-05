import React, { useState, useMemo } from 'react';
import { Copy, Check, Download, FileCode } from 'lucide-react';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMarkdownSafe(md: string): string {
  const escaped = escapeHtml(md);
  const lines = escaped.split('\n');
  const html: string[] = [];
  let inCode = false;
  let inList = false;

  const formatInline = (text: string) =>
    text
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 font-mono text-[12px]">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-indigo-600 dark:text-indigo-400 underline">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      if (!inCode) {
        inCode = true;
        html.push('<pre class="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto my-3"><code>');
      } else {
        inCode = false;
        html.push('</code></pre>');
      }
      continue;
    }

    if (inCode) {
      html.push(line + '\n');
      continue;
    }

    if (/^[-*]\s+/.test(line.trim())) {
      if (!inList) {
        html.push('<ul class="list-disc pl-5 space-y-1 my-2">');
        inList = true;
      }
      html.push(`<li>${formatInline(line.trim().replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    } else if (inList) {
      html.push('</ul>');
      inList = false;
    }

    if (/^###\s+/.test(line)) {
      html.push(`<h3 class="text-base font-bold text-slate-900 dark:text-white mt-4 mb-1">${formatInline(line.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      html.push(`<h2 class="text-lg font-extrabold text-slate-900 dark:text-white mt-5 mb-2">${formatInline(line.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      html.push(`<h1 class="text-2xl font-black text-slate-900 dark:text-white mt-2 mb-3">${formatInline(line.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^>\s+/.test(line)) {
      html.push(`<blockquote class="border-l-4 border-indigo-500 pl-3 italic text-slate-600 dark:text-slate-300 my-2">${formatInline(line.replace(/^>\s+/, ''))}</blockquote>`);
    } else if (line.trim() === '---') {
      html.push('<hr class="my-4 border-slate-200 dark:border-slate-800" />');
    } else if (line.trim() === '') {
      html.push('<div class="h-2"></div>');
    } else {
      html.push(`<p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed my-1">${formatInline(line)}</p>`);
    }
  }

  if (inList) html.push('</ul>');
  if (inCode) html.push('</code></pre>');
  return html.join('\n');
}

const SAMPLE_MD = `# ToolVault Release Notes

Write clean **Markdown** on the left and preview formatted **HTML** live on the right.

## Highlights
- 100% browser-local rendering with zero server round-trips
- Instant \`HTML\` and \`.md\` file downloads
- Safe inline code, headings, links, and blockquotes

> Simplicity is prerequisite to reliability. — Edsger W. Dijkstra

\`\`\`ts
const status = 'Ready for offline use';
console.log(status);
\`\`\`
`;

export const MarkdownPreviewerTool: React.FC = () => {
  const [markdown, setMarkdown] = useState<string>(SAMPLE_MD);
  const [copiedHtml, setCopiedHtml] = useState<boolean>(false);

  const renderedHtml = useMemo(() => renderMarkdownSafe(markdown), [markdown]);
  const wordCount = markdown.trim() ? markdown.trim().split(/\s+/).length : 0;

  const copyHtml = () => {
    navigator.clipboard?.writeText(renderedHtml).catch(() => {});
    setCopiedHtml(true);
    setTimeout(() => setCopiedHtml(false), 2000);
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return (
    <div id="markdown-previewer-runner" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 tabular-nums">
          <FileCode className="w-4 h-4 text-indigo-500" />
          <span>{wordCount} words &middot; {markdown.length} characters</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={copyHtml}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5"
          >
            {copiedHtml ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedHtml ? 'Copied HTML' : 'Copy HTML'}</span>
          </button>
          <button
            onClick={() => downloadFile(markdown, 'document.md', 'text/markdown')}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.MD</span>
          </button>
          <button
            onClick={() =>
              downloadFile(
                `<!DOCTYPE html><html><body style="font-family:system-ui;max-width:760px;margin:40px auto;padding:0 16px;">${renderedHtml}</body></html>`,
                'document.html',
                'text/html'
              )
            }
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>.HTML</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Markdown Source
          </span>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            rows={16}
            className="w-full flex-1 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-indigo-500 resize-y"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            Live Rendered Preview
          </span>
          <div
            className="flex-1 p-3 rounded-xl bg-slate-50/50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800 overflow-y-auto max-h-[420px]"
            dangerouslySetInnerHTML={{ __html: renderedHtml }}
          />
        </div>
      </div>
    </div>
  );
};
