import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  Copy,
  Check,
  Sparkles,
  FileCode2,
  SlidersHorizontal,
  GitCompare,
  Database,
  FileSpreadsheet,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  ArrowLeftRight,
  Trash2,
  Wand2
} from 'lucide-react';
import { api } from '../../../services/api';

interface ImageDevPowerSuiteProps {
  initialMode?: 'svg-png' | 'image-filters' | 'diff-checker' | 'sql-formatter' | 'csv-json';
}

const SVG_PRESETS: Array<{ label: string; svg: string }> = [
  {
    label: 'Brand Mark',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="tvGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5"/>
      <stop offset="100%" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>
  <rect width="256" height="256" rx="56" fill="url(#tvGrad)"/>
  <path d="M72 84h112v24h-44v68h-24v-68H72V84z" fill="#ffffff"/>
  <circle cx="192" cy="188" r="14" fill="#a5f3fc"/>
</svg>`
  },
  {
    label: 'Launch Badge',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" width="320" height="120">
  <rect x="4" y="4" width="312" height="112" rx="24" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/>
  <circle cx="56" cy="60" r="24" fill="#10b981"/>
  <path d="M46 60l7 7 14-15" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <text x="98" y="54" font-family="system-ui,sans-serif" font-size="22" font-weight="700" fill="#f8fafc">VERIFIED ASSET</text>
  <text x="98" y="80" font-family="system-ui,sans-serif" font-size="14" fill="#94a3b8">100% Vector Ready</text>
</svg>`
  },
  {
    label: 'Spark Icon',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <circle cx="64" cy="64" r="56" fill="#fef3c7"/>
  <path d="M64 16l10 34 34 10-34 10-10 34-10-34-34-10 34-10z" fill="#f59e0b"/>
</svg>`
  }
];

interface FilterSettings {
  brightness: number;
  contrast: number;
  saturation: number;
  sepia: number;
  blur: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
  watermark: string;
}

const DEFAULT_FILTERS: FilterSettings = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  sepia: 0,
  blur: 0,
  rotation: 0,
  flipH: false,
  flipV: false,
  watermark: ''
};

const FILTER_PRESETS: Array<{ name: string; values: Partial<FilterSettings> }> = [
  { name: 'Original', values: { brightness: 100, contrast: 100, saturation: 100, sepia: 0, blur: 0 } },
  { name: 'Warm Film', values: { brightness: 105, contrast: 112, saturation: 118, sepia: 25, blur: 0 } },
  { name: 'B&W Noir', values: { brightness: 102, contrast: 135, saturation: 0, sepia: 0, blur: 0 } },
  { name: 'Vibrant Pop', values: { brightness: 104, contrast: 115, saturation: 145, sepia: 0, blur: 0 } },
  { name: 'Soft Matte', values: { brightness: 108, contrast: 88, saturation: 92, sepia: 12, blur: 0 } }
];

type DiffLine = { type: 'same' | 'add' | 'del'; text: string; leftNum?: number; rightNum?: number };

function computeLineDiff(leftLines: string[], rightLines: string[], ignoreCase: boolean, trimWs: boolean): DiffLine[] {
  const norm = (s: string) => {
    let out = trimWs ? s.trim() : s;
    if (ignoreCase) out = out.toLowerCase();
    return out;
  };
  const n = leftLines.length;
  const m = rightLines.length;
  // DP LCS matrix (capped cleanly for browser responsiveness)
  if (n * m > 250000) {
    const out: DiffLine[] = [];
    const maxLen = Math.max(n, m);
    for (let i = 0; i < maxLen; i++) {
      const a = leftLines[i];
      const b = rightLines[i];
      if (a !== undefined && b !== undefined && norm(a) === norm(b)) {
        out.push({ type: 'same', text: b, leftNum: i + 1, rightNum: i + 1 });
      } else {
        if (a !== undefined) out.push({ type: 'del', text: a, leftNum: i + 1 });
        if (b !== undefined) out.push({ type: 'add', text: b, rightNum: i + 1 });
      }
    }
    return out;
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (norm(leftLines[i]) === norm(rightLines[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const res: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (norm(leftLines[i]) === norm(rightLines[j])) {
      res.push({ type: 'same', text: rightLines[j], leftNum: i + 1, rightNum: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ type: 'del', text: leftLines[i], leftNum: i + 1 });
      i++;
    } else {
      res.push({ type: 'add', text: rightLines[j], rightNum: j + 1 });
      j++;
    }
  }
  while (i < n) {
    res.push({ type: 'del', text: leftLines[i], leftNum: i + 1 });
    i++;
  }
  while (j < m) {
    res.push({ type: 'add', text: rightLines[j], rightNum: j + 1 });
    j++;
  }
  return res;
}

const SQL_CLAUSE_KEYWORDS = [
  'SELECT',
  'DISTINCT',
  'FROM',
  'INNER JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'FULL OUTER JOIN',
  'CROSS JOIN',
  'JOIN',
  'ON',
  'WHERE',
  'AND',
  'OR',
  'GROUP BY',
  'HAVING',
  'ORDER BY',
  'LIMIT',
  'OFFSET',
  'UNION ALL',
  'UNION',
  'INSERT INTO',
  'VALUES',
  'UPDATE',
  'SET',
  'DELETE FROM',
  'CREATE TABLE',
  'ALTER TABLE',
  'DROP TABLE'
];

function formatSqlQuery(raw: string, indentSize: number, uppercaseKeywords: boolean): string {
  // Collapse whitespace outside string literals
  const tokens: string[] = [];
  let buf = '';
  let inQuote: string | null = null;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inQuote) {
      buf += ch;
      if (ch === inQuote && raw[i - 1] !== '\\') {
        tokens.push(buf);
        buf = '';
        inQuote = null;
      }
    } else if (ch === "'" || ch === '"') {
      if (buf.trim()) tokens.push(buf.trim());
      buf = ch;
      inQuote = ch;
    } else if (/\s/.test(ch)) {
      if (buf.trim()) {
        tokens.push(buf.trim());
        buf = '';
      }
    } else if (ch === ',' || ch === ';' || ch === '(' || ch === ')') {
      if (buf.trim()) {
        tokens.push(buf.trim());
        buf = '';
      }
      tokens.push(ch);
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) tokens.push(buf.trim());

  const indent = ' '.repeat(indentSize);
  let out = '';
  let depth = 0;
  let i = 0;

  while (i < tokens.length) {
    const t = tokens[i];
    const twoWords = i + 1 < tokens.length ? `${t} ${tokens[i + 1]}`.toUpperCase() : '';
    const threeWords = i + 2 < tokens.length ? `${t} ${tokens[i + 1]} ${tokens[i + 2]}`.toUpperCase() : '';

    let matchedClause = '';
    let advance = 1;
    if (SQL_CLAUSE_KEYWORDS.includes(threeWords)) {
      matchedClause = threeWords;
      advance = 3;
    } else if (SQL_CLAUSE_KEYWORDS.includes(twoWords)) {
      matchedClause = twoWords;
      advance = 2;
    } else if (SQL_CLAUSE_KEYWORDS.includes(t.toUpperCase())) {
      matchedClause = t.toUpperCase();
      advance = 1;
    }

    if (matchedClause) {
      const label = uppercaseKeywords
        ? matchedClause
        : tokens.slice(i, i + advance).join(' ');
      if (matchedClause === 'AND' || matchedClause === 'OR') {
        out += `\n${indent.repeat(depth + 1)}${label} `;
      } else {
        const prefix = out.length > 0 ? `\n${indent.repeat(depth)}` : '';
        out += `${prefix}${label} `;
      }
      i += advance;
      continue;
    }

    if (t === ',') {
      out = out.trimEnd() + `,\n${indent.repeat(depth + 1)}`;
    } else if (t === ';') {
      out = out.trimEnd() + ';\n\n';
      depth = 0;
    } else if (t === '(') {
      out = out.trimEnd() + ' (';
      depth++;
    } else if (t === ')') {
      depth = Math.max(0, depth - 1);
      out = out.trimEnd() + ') ';
    } else {
      const upper = t.toUpperCase();
      const extraKeywords = ['AS', 'IN', 'IS', 'NOT', 'NULL', 'DESC', 'ASC', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'BETWEEN', 'LIKE'];
      const word = uppercaseKeywords && extraKeywords.includes(upper) ? upper : t;
      out += `${word} `;
    }
    i++;
  }

  return out.trim();
}

function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function sanitizeSvgForPreview(raw: string): string {
  if (!raw || !raw.includes('<svg')) return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, 'image/svg+xml');
    if (doc.querySelector('parsererror')) return '';
    const svg = doc.querySelector('svg');
    if (!svg) return '';

    const blockedTags = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta', 'base']);
    const walk = (el: Element) => {
      const children = Array.from(el.children);
      for (const child of children) {
        if (blockedTags.has(child.tagName.toLowerCase())) {
          child.remove();
        } else {
          walk(child);
        }
      }
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'xlink:href' || name === 'src') &&
          !val.startsWith('#') &&
          !val.startsWith('data:image/')
        ) {
          el.removeAttribute(attr.name);
        }
      }
    };
    walk(svg);
    return new XMLSerializer().serializeToString(svg);
  } catch {
    return '';
  }
}

export const ImageDevPowerSuite: React.FC<ImageDevPowerSuiteProps> = ({ initialMode = 'svg-png' }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyText = (text: string, id: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // ---------------- 1. SVG TO PNG CONVERTER ----------------
  const [svgMarkup, setSvgMarkup] = useState<string>(SVG_PRESETS[0].svg);
  const [svgScale, setSvgScale] = useState<1 | 2 | 4>(2);
  const [svgBg, setSvgBg] = useState<'transparent' | '#ffffff' | '#0f172a' | 'custom'>('transparent');
  const [svgCustomBg, setSvgCustomBg] = useState<string>('#eef2ff');
  const [svgFormat, setSvgFormat] = useState<'image/png' | 'image/webp'>('image/png');
  const [svgRenderInfo, setSvgRenderInfo] = useState<{ w: number; h: number } | null>(null);
  const [svgError, setSvgError] = useState<string>('');
  const svgFileRef = useRef<HTMLInputElement>(null);

  const handleSvgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSvgMarkup(String(reader.result || ''));
      setSvgError('');
    };
    reader.readAsText(file);
  };

  const exportSvgRaster = () => {
    setSvgError('');
    if (!svgMarkup.trim().includes('<svg')) {
      setSvgError('Please paste valid <svg> markup or upload an .svg file.');
      return;
    }
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    const parseErr = doc.querySelector('parsererror');
    const svgEl = doc.querySelector('svg');
    if (parseErr || !svgEl) {
      setSvgError('Invalid SVG XML syntax. Please verify closing tags.');
      return;
    }

    let baseW = parseFloat(svgEl.getAttribute('width') || '0');
    let baseH = parseFloat(svgEl.getAttribute('height') || '0');
    if (!baseW || !baseH) {
      const vb = (svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
        baseW = vb[2];
        baseH = vb[3];
      } else {
        baseW = 512;
        baseH = 512;
      }
    }

    const outW = Math.round(baseW * svgScale);
    const outH = Math.round(baseH * svgScale);
    setSvgRenderInfo({ w: outW, h: outH });

    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        return;
      }
      if (svgBg !== 'transparent') {
        ctx.fillStyle = svgBg === 'custom' ? svgCustomBg : svgBg;
        ctx.fillRect(0, 0, outW, outH);
      }
      ctx.drawImage(img, 0, 0, outW, outH);
      URL.revokeObjectURL(url);

      canvas.toBlob((outBlob) => {
        if (!outBlob) return;
        const dlUrl = URL.createObjectURL(outBlob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = `vector-export-${outW}x${outH}.${svgFormat === 'image/png' ? 'png' : 'webp'}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
        api.logHistory({
          toolId: 'tool-svg-png',
          toolName: 'SVG to PNG & WebP Converter',
          toolSlug: 'svg-png-converter',
          status: 'completed',
          details: `Exported ${outW}x${outH} ${svgFormat === 'image/png' ? 'PNG' : 'WebP'} from SVG`
        });
      }, svgFormat, 0.96);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setSvgError('Could not rasterize SVG. Check external font/image references.');
    };
    img.src = url;
  };

  // ---------------- 2. IMAGE FILTERS & WATERMARK EDITOR ----------------
  const [filterSrcUrl, setFilterSrcUrl] = useState<string | null>(null);
  const [filterFileName, setFilterFileName] = useState<string>('edited-image');
  const [filters, setFilters] = useState<FilterSettings>(DEFAULT_FILTERS);
  const [filterExportFormat, setFilterExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const filterCanvasRef = useRef<HTMLCanvasElement>(null);
  const filterFileRef = useRef<HTMLInputElement>(null);
  const loadedFilterImgRef = useRef<HTMLImageElement | null>(null);

  const drawFilteredPreview = useCallback((img: HTMLImageElement, cfg: FilterSettings) => {
    const canvas = filterCanvasRef.current;
    if (!canvas) return;
    const isQuarterTurn = cfg.rotation % 180 !== 0;
    const targetW = isQuarterTurn ? img.naturalHeight : img.naturalWidth;
    const targetH = isQuarterTurn ? img.naturalWidth : img.naturalHeight;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.save();
    ctx.filter = `brightness(${cfg.brightness}%) contrast(${cfg.contrast}%) saturate(${cfg.saturation}%) sepia(${cfg.sepia}%) blur(${cfg.blur}px)`;
    ctx.translate(targetW / 2, targetH / 2);
    ctx.rotate((cfg.rotation * Math.PI) / 180);
    ctx.scale(cfg.flipH ? -1 : 1, cfg.flipV ? -1 : 1);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    if (cfg.watermark.trim()) {
      ctx.save();
      const fontSize = Math.max(18, Math.round(targetW * 0.036));
      ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = Math.max(2, Math.round(fontSize * 0.1));
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const pad = Math.round(targetW * 0.03);
      ctx.strokeText(cfg.watermark.trim(), targetW - pad, targetH - pad);
      ctx.fillText(cfg.watermark.trim(), targetW - pad, targetH - pad);
      ctx.restore();
    }
  }, []);

  useEffect(() => {
    if (!filterSrcUrl) return;
    const img = new Image();
    img.onload = () => {
      loadedFilterImgRef.current = img;
      drawFilteredPreview(img, filters);
    };
    img.src = filterSrcUrl;
  }, [filterSrcUrl]);

  useEffect(() => {
    if (loadedFilterImgRef.current) {
      drawFilteredPreview(loadedFilterImgRef.current, filters);
    }
  }, [filters, drawFilteredPreview]);

  const loadSamplePhotoForFilters = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 600;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, 960, 600);
    g.addColorStop(0, '#0ea5e9');
    g.addColorStop(0.55, '#6366f1');
    g.addColorStop(1, '#f43f5e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 600);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(240, 210, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.lineTo(310, 310);
    ctx.lineTo(540, 460);
    ctx.lineTo(790, 250);
    ctx.lineTo(960, 420);
    ctx.lineTo(960, 600);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px system-ui, sans-serif';
    ctx.fillText('ToolVault Sample Scenic', 48, 92);
    setFilterFileName('sample-scenic');
    setFilterSrcUrl(c.toDataURL('image/png'));
    setFilters(DEFAULT_FILTERS);
  };

  const handleFilterUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilterFileName(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      setFilterSrcUrl(String(reader.result || ''));
      setFilters(DEFAULT_FILTERS);
    };
    reader.readAsDataURL(file);
  };

  const downloadFilteredImage = () => {
    const canvas = filterCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const ext = filterExportFormat === 'image/jpeg' ? 'jpg' : filterExportFormat === 'image/webp' ? 'webp' : 'png';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${filterFileName}-edited.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      api.logHistory({
        toolId: 'tool-image-filters',
        toolName: 'Photo Filters & Watermark Studio',
        toolSlug: 'image-filters-editor',
        status: 'completed',
        details: `Exported ${filterFileName}-edited.${ext}`
      });
    }, filterExportFormat, 0.94);
  };

  // ---------------- 3. TEXT & CODE DIFF CHECKER ----------------
  const [diffLeft, setDiffLeft] = useState<string>(
    `{\n  "name": "toolvault-app",\n  "version": "1.0.0",\n  "analytics": false,\n  "cacheTtl": 300\n}`
  );
  const [diffRight, setDiffRight] = useState<string>(
    `{\n  "name": "toolvault-app",\n  "version": "1.2.0",\n  "privacy": "client-side",\n  "cacheTtl": 600\n}`
  );
  const [diffIgnoreCase, setDiffIgnoreCase] = useState(false);
  const [diffTrimWs, setDiffTrimWs] = useState(false);

  const diffRows = computeLineDiff(diffLeft.split('\n'), diffRight.split('\n'), diffIgnoreCase, diffTrimWs);
  const addedCount = diffRows.filter((r) => r.type === 'add').length;
  const removedCount = diffRows.filter((r) => r.type === 'del').length;
  const sameCount = diffRows.filter((r) => r.type === 'same').length;

  // ---------------- 4. SQL FORMATTER & BEAUTIFIER ----------------
  const [sqlInput, setSqlInput] = useState<string>(
    `select u.id, u.full_name, count(o.id) as total_orders, sum(o.amount) as revenue from users u inner join orders o on o.user_id = u.id where u.status = 'active' and o.created_at >= '2026-01-01' group by u.id, u.full_name having sum(o.amount) > 500 order by revenue desc limit 25;`
  );
  const [sqlIndent, setSqlIndent] = useState<2 | 4>(2);
  const [sqlUppercase, setSqlUppercase] = useState<boolean>(true);
  const [sqlMinified, setSqlMinified] = useState<boolean>(false);
  const [sqlOutput, setSqlOutput] = useState<string>('');

  useEffect(() => {
    if (initialMode === 'sql-formatter') {
      if (!sqlInput.trim()) {
        setSqlOutput('');
      } else if (sqlMinified) {
        setSqlOutput(sqlInput.replace(/\s+/g, ' ').trim());
      } else {
        setSqlOutput(formatSqlQuery(sqlInput, sqlIndent, sqlUppercase));
      }
    }
  }, [initialMode, sqlIndent, sqlUppercase, sqlMinified]);

  const handleFormatSql = () => {
    setSqlMinified(false);
    setSqlOutput(formatSqlQuery(sqlInput, sqlIndent, sqlUppercase));
  };

  const handleMinifySql = () => {
    setSqlMinified(true);
    setSqlOutput(sqlInput.replace(/\s+/g, ' ').trim());
  };

  // ---------------- 5. CSV <-> JSON CONVERTER ----------------
  const [csvJsonMode, setCsvJsonMode] = useState<'csv-to-json' | 'json-to-csv'>('csv-to-json');
  const [csvDelimiter, setCsvDelimiter] = useState<',' | ';' | '\t'>(',');
  const [csvJsonInput, setCsvJsonInput] = useState<string>(
    `id,name,role,city,score\n101,Aarav Sharma,Engineer,Bengaluru,94\n102,Priya Nair,Designer,Kochi,97\n103,Sam Carter,Student,Pune,89`
  );
  const [csvJsonError, setCsvJsonError] = useState<string>('');

  const csvJsonConverted = (() => {
    if (!csvJsonInput.trim()) return { text: '', tableRows: [] as string[][] };
    try {
      if (csvJsonMode === 'csv-to-json') {
        const rows = parseCsvRows(csvJsonInput, csvDelimiter);
        if (rows.length < 2) {
          return { text: JSON.stringify(rows, null, 2), tableRows: rows };
        }
        const headers = rows[0].map((h, idx) => h.trim() || `column_${idx + 1}`);
        const objs = rows.slice(1).map((r) => {
          const obj: Record<string, string | number> = {};
          headers.forEach((h, i) => {
            const val = (r[i] ?? '').trim();
            obj[h] = val !== '' && !Number.isNaN(Number(val)) ? Number(val) : val;
          });
          return obj;
        });
        return { text: JSON.stringify(objs, null, 2), tableRows: rows.slice(0, 26) };
      } else {
        const parsed = JSON.parse(csvJsonInput);
        if (!Array.isArray(parsed) || parsed.length === 0) {
          return { text: '', tableRows: [] as string[][] };
        }
        const keys = Array.from(
          new Set(parsed.flatMap((row) => (row && typeof row === 'object' ? Object.keys(row) : [])))
        );
        const esc = (v: unknown) => {
          const s = v === null || v === undefined ? '' : String(v);
          return s.includes(csvDelimiter) || s.includes('"') || s.includes('\n')
            ? `"${s.replace(/"/g, '""')}"`
            : s;
        };
        const tableRows: string[][] = [keys];
        const lines = [keys.map(esc).join(csvDelimiter)];
        parsed.forEach((item) => {
          const rowVals = keys.map((k) => (item?.[k] === undefined ? '' : String(item[k])));
          tableRows.push(rowVals);
          lines.push(keys.map((k) => esc(item?.[k])).join(csvDelimiter));
        });
        return { text: lines.join('\n'), tableRows: tableRows.slice(0, 26) };
      }
    } catch (err) {
      return { text: `ERROR: ${(err as Error).message}`, tableRows: [] as string[][] };
    }
  })();

  useEffect(() => {
    if (csvJsonConverted.text.startsWith('ERROR:')) {
      setCsvJsonError(csvJsonConverted.text.replace('ERROR: ', ''));
    } else {
      setCsvJsonError('');
    }
  }, [csvJsonConverted.text]);

  const handleCsvJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      if (file.name.toLowerCase().endsWith('.json')) {
        setCsvJsonMode('json-to-csv');
      } else {
        setCsvJsonMode('csv-to-json');
      }
      setCsvJsonInput(text);
    };
    reader.readAsText(file);
  };

  // ---------------- RENDER ACTIVE MODE ----------------
  if (initialMode === 'svg-png') {
    const previewBgClass =
      svgBg === 'transparent'
        ? 'bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:14px_14px] bg-white dark:bg-slate-950'
        : '';
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCode2 className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">SVG to PNG &amp; WebP Converter</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SVG_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setSvgMarkup(preset.svg);
                  setSvgError('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
              >
                {preset.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => svgFileRef.current?.click()}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/60 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload .SVG
            </button>
            <input ref={svgFileRef} type="file" accept=".svg,image/svg+xml" onChange={handleSvgUpload} className="hidden" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label htmlFor="svg-code-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              SVG Source Markup
            </label>
            <textarea
              id="svg-code-input"
              rows={11}
              value={svgMarkup}
              onChange={(e) => setSvgMarkup(e.target.value)}
              spellCheck={false}
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-indigo-500"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Live Raster Preview</span>
              {svgRenderInfo && (
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Last export: {svgRenderInfo.w}×{svgRenderInfo.h}px
                </span>
              )}
            </div>
            <div
              className={`h-60 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-center p-4 overflow-hidden ${previewBgClass}`}
              style={
                svgBg === 'transparent'
                  ? undefined
                  : { backgroundColor: svgBg === 'custom' ? svgCustomBg : svgBg }
              }
            >
              <div
                className="max-w-full max-h-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:max-h-52 [&>svg]:w-auto [&>svg]:h-auto"
                dangerouslySetInnerHTML={{
                  __html: sanitizeSvgForPreview(svgMarkup)
                }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="block text-[11px] font-semibold text-slate-500 mb-1">Resolution Scale</span>
                <div className="grid grid-cols-3 gap-1">
                  {([1, 2, 4] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setSvgScale(sc)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        svgScale === sc
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {sc}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-slate-500 mb-1">Background</span>
                <select
                  aria-label="SVG Background"
                  value={svgBg}
                  onChange={(e) => setSvgBg(e.target.value as typeof svgBg)}
                  className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                >
                  <option value="transparent">Transparent</option>
                  <option value="#ffffff">Solid White</option>
                  <option value="#0f172a">Solid Dark Slate</option>
                  <option value="custom">Custom Color</option>
                </select>
              </div>

              <div>
                <span className="block text-[11px] font-semibold text-slate-500 mb-1">Output Format</span>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setSvgFormat('image/png')}
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      svgFormat === 'image/png'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => setSvgFormat('image/webp')}
                    className={`py-1.5 rounded-lg text-xs font-bold border ${
                      svgFormat === 'image/webp'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    WebP
                  </button>
                </div>
              </div>
            </div>

            {svgBg === 'custom' && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Pick custom background:</span>
                <input
                  type="color"
                  value={svgCustomBg}
                  onChange={(e) => setSvgCustomBg(e.target.value)}
                  className="w-8 h-6 rounded cursor-pointer border-0"
                />
                <span className="font-mono">{svgCustomBg}</span>
              </div>
            )}
          </div>
        </div>

        {svgError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
            {svgError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => copyText(svgMarkup, 'svg')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-1.5"
          >
            {copiedId === 'svg' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy SVG Markup
          </button>
          <button
            type="button"
            onClick={exportSvgRaster}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export {svgScale}x {svgFormat === 'image/png' ? 'PNG' : 'WebP'}
          </button>
        </div>
      </div>
    );
  }

  if (initialMode === 'image-filters') {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Photo Filters &amp; Watermark Studio</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadSamplePhotoForFilters}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5 text-indigo-500" />
              Load Sample Photo
            </button>
            <button
              type="button"
              onClick={() => filterFileRef.current?.click()}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Photo
            </button>
            <input ref={filterFileRef} type="file" accept="image/*" onChange={handleFilterUpload} className="hidden" />
          </div>
        </div>

        {!filterSrcUrl ? (
          <div
            onClick={() => filterFileRef.current?.click()}
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 text-center cursor-pointer hover:border-indigo-500 transition-colors space-y-3"
          >
            <SlidersHorizontal className="w-10 h-10 text-indigo-500 mx-auto" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Drop or upload any photo to apply filters, rotate, flip, and add a watermark
            </p>
            <p className="text-xs text-slate-400">Or click &ldquo;Load Sample Photo&rdquo; above to test presets right away.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center min-h-[280px] max-h-[420px] overflow-hidden">
                <canvas ref={filterCanvasRef} className="max-w-full max-h-[380px] object-contain rounded-lg shadow-sm" />
              </div>

              <div className="flex flex-wrap gap-2">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, ...preset.values }))}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              {(
                [
                  { key: 'brightness', label: 'Brightness', min: 40, max: 180, unit: '%' },
                  { key: 'contrast', label: 'Contrast', min: 40, max: 180, unit: '%' },
                  { key: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
                  { key: 'sepia', label: 'Warm Sepia', min: 0, max: 100, unit: '%' },
                  { key: 'blur', label: 'Soft Blur', min: 0, max: 10, unit: 'px' }
                ] as const
              ).map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{item.label}</span>
                    <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
                      {filters[item.key]}
                      {item.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={item.min}
                    max={item.max}
                    value={filters[item.key]}
                    onChange={(e) => setFilters((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              ))}

              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
                  className="py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1"
                >
                  <RotateCw className="w-3.5 h-3.5" /> Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, flipH: !prev.flipH }))}
                  className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 ${
                    filters.flipH
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" /> Flip H
                </button>
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, flipV: !prev.flipV }))}
                  className={`py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 ${
                    filters.flipV
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <FlipVertical className="w-3.5 h-3.5" /> Flip V
                </button>
              </div>

              <div>
                <label htmlFor="watermark-text" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Corner Text Watermark (Optional)
                </label>
                <input
                  id="watermark-text"
                  type="text"
                  value={filters.watermark}
                  onChange={(e) => setFilters((prev) => ({ ...prev, watermark: e.target.value }))}
                  placeholder="e.g. © ToolVault Studio"
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <select
                  aria-label="Export image format"
                  value={filterExportFormat}
                  onChange={(e) => setFilterExportFormat(e.target.value as typeof filterExportFormat)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                >
                  <option value="image/png">Export PNG</option>
                  <option value="image/jpeg">Export JPG</option>
                  <option value="image/webp">Export WebP</option>
                </select>
                <button
                  type="button"
                  onClick={downloadFilteredImage}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Download Edited Image
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (initialMode === 'diff-checker') {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Text &amp; Code Diff Checker</h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={diffIgnoreCase} onChange={(e) => setDiffIgnoreCase(e.target.checked)} className="accent-indigo-600" />
              Ignore Case
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={diffTrimWs} onChange={(e) => setDiffTrimWs(e.target.checked)} className="accent-indigo-600" />
              Trim Whitespace
            </label>
            <button
              type="button"
              onClick={() => {
                setDiffLeft(diffRight);
                setDiffRight(diffLeft);
              }}
              className="px-3 py-1.5 rounded-lg font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" /> Swap
            </button>
            <button
              type="button"
              onClick={() => {
                setDiffLeft('');
                setDiffRight('');
              }}
              className="px-2.5 py-1.5 rounded-lg font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="diff-original" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Original Version
            </label>
            <textarea
              id="diff-original"
              rows={8}
              value={diffLeft}
              onChange={(e) => setDiffLeft(e.target.value)}
              spellCheck={false}
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="diff-modified" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Modified Version
            </label>
            <textarea
              id="diff-modified"
              rows={8}
              value={diffRight}
              onChange={(e) => setDiffRight(e.target.value)}
              spellCheck={false}
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-bold tabular-nums px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <span className="text-emerald-600 dark:text-emerald-400">+{addedCount} Added</span>
          <span className="text-rose-600 dark:text-rose-400">-{removedCount} Removed</span>
          <span className="text-slate-500">{sameCount} Unchanged</span>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden font-mono text-xs max-h-80 overflow-y-auto bg-slate-50 dark:bg-slate-950">
          {diffRows.map((row, idx) => (
            <div
              key={idx}
              className={`px-3 py-1 flex items-start gap-3 border-b border-slate-100 dark:border-slate-900/70 ${
                row.type === 'add'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                  : row.type === 'del'
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                  : 'text-slate-700 dark:text-slate-300'
              }`}
            >
              <span className="w-10 shrink-0 text-slate-400 select-none tabular-nums text-right">
                {row.leftNum ?? ''}
              </span>
              <span className="w-10 shrink-0 text-slate-400 select-none tabular-nums text-right">
                {row.rightNum ?? ''}
              </span>
              <span className="w-4 shrink-0 font-bold select-none">
                {row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '}
              </span>
              <span className="whitespace-pre-wrap break-all">{row.text || ' '}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (initialMode === 'sql-formatter') {
    const displayedSql = sqlOutput || formatSqlQuery(sqlInput, sqlIndent, sqlUppercase);
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-500" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">SQL Formatter &amp; Beautifier</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSqlIndent(sqlIndent === 2 ? 4 : 2)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              Indent: {sqlIndent} spaces
            </button>
            <button
              type="button"
              onClick={() => setSqlUppercase((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                sqlUppercase
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              UPPERCASE Keywords
            </button>
            <button
              type="button"
              onClick={handleFormatSql}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              Format SQL
            </button>
            <button
              type="button"
              onClick={handleMinifySql}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              Minify
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sql-raw-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Raw SQL Query
            </label>
            <textarea
              id="sql-raw-input"
              rows={11}
              value={sqlInput}
              onChange={(e) => setSqlInput(e.target.value)}
              spellCheck={false}
              className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Formatted SQL Output</span>
              <button
                type="button"
                onClick={() => copyText(displayedSql, 'sql')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
              >
                {copiedId === 'sql' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedId === 'sql' ? 'Copied' : 'Copy SQL'}
              </button>
            </div>
            <pre className="w-full h-[242px] overflow-auto p-3.5 rounded-xl bg-slate-900 text-emerald-300 font-mono text-xs border border-slate-800 whitespace-pre-wrap">
              {displayedSql}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  // 5. CSV <-> JSON CONVERTER
  const csvFileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-500" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">CSV &harr; JSON Converter</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const nextMode = csvJsonMode === 'csv-to-json' ? 'json-to-csv' : 'csv-to-json';
              setCsvJsonMode(nextMode);
              if (nextMode === 'json-to-csv' && !csvJsonInput.trim().startsWith('[')) {
                setCsvJsonInput(
                  JSON.stringify(
                    [
                      { id: 1, product: 'Notebook', price: 249, stock: 42 },
                      { id: 2, product: 'Desk Lamp', price: 1299, stock: 15 }
                    ],
                    null,
                    2
                  )
                );
              }
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white flex items-center gap-1.5"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            {csvJsonMode === 'csv-to-json' ? 'Mode: CSV → JSON' : 'Mode: JSON → CSV'}
          </button>

          <select
            aria-label="CSV Delimiter"
            value={csvDelimiter}
            onChange={(e) => setCsvDelimiter(e.target.value as ',' | ';' | '\t')}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
          >
            <option value=",">Comma (,)</option>
            <option value=";">Semicolon (;)</option>
            <option value={'\t'}>Tab (TSV)</option>
          </select>

          <button
            type="button"
            onClick={() => csvFileRef.current?.click()}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
          >
            <Upload className="w-3.5 h-3.5" /> Upload File
          </button>
          <input ref={csvFileRef} type="file" accept=".csv,.tsv,.json,.txt" onChange={handleCsvJsonFileUpload} className="hidden" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <label htmlFor="csv-json-src" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            {csvJsonMode === 'csv-to-json' ? 'Input CSV Data' : 'Input JSON Array'}
          </label>
          <textarea
            id="csv-json-src"
            rows={10}
            value={csvJsonInput}
            onChange={(e) => setCsvJsonInput(e.target.value)}
            spellCheck={false}
            className="w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {csvJsonMode === 'csv-to-json' ? 'Output JSON' : 'Output CSV'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(csvJsonConverted.text, 'csvjson')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
              >
                {copiedId === 'csvjson' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                Copy
              </button>
              <button
                type="button"
                disabled={Boolean(csvJsonError) || !csvJsonConverted.text}
                onClick={() => {
                  const ext = csvJsonMode === 'csv-to-json' ? 'json' : 'csv';
                  const blob = new Blob([csvJsonConverted.text], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `converted-data.${ext}`;
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                }}
                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> Save .{csvJsonMode === 'csv-to-json' ? 'json' : 'csv'}
              </button>
            </div>
          </div>
          <pre className="w-full h-[222px] overflow-auto p-3.5 rounded-xl bg-slate-900 text-cyan-300 font-mono text-xs border border-slate-800 whitespace-pre-wrap">
            {csvJsonError ? `Parse Error: ${csvJsonError}` : csvJsonConverted.text}
          </pre>
        </div>
      </div>

      {csvJsonConverted.tableRows.length > 0 && !csvJsonError && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            Table Preview ({csvJsonConverted.tableRows.length - 1} rows shown)
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 max-h-56">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                <tr>
                  {csvJsonConverted.tableRows[0].map((col, ci) => (
                    <th key={ci} className="px-3 py-2 font-bold border-b border-slate-200 dark:border-slate-700">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {csvJsonConverted.tableRows.slice(1).map((r, ri) => (
                  <tr key={ri} className="bg-white dark:bg-slate-900">
                    {csvJsonConverted.tableRows[0].map((_, ci) => (
                      <td key={ci} className="px-3 py-1.5 text-slate-600 dark:text-slate-300 font-mono">
                        {r[ci] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
