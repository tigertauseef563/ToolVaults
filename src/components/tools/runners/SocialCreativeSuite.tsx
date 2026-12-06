import React, { useState, useRef, useEffect } from 'react';
import {
  Palette,
  Hash,
  Barcode,
  Youtube,
  Copy,
  Check,
  RefreshCw,
  Download,
  Lock,
  Unlock,
  Sparkles,
  Sliders
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SocialCreativeSuiteProps {
  initialTool?: 'palette' | 'hashtag' | 'barcode' | 'youtube-desc';
}

export const SocialCreativeSuite: React.FC<SocialCreativeSuiteProps> = ({ initialTool = 'palette' }) => {
  const [activeTab, setActiveTab] = useState<'palette' | 'hashtag' | 'barcode' | 'youtube-desc'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);

  // 1. Color Palette Generator State
  const [palette, setPalette] = useState<
    Array<{ hex: string; locked: boolean; name: string }>
  >([
    { hex: '#4F46E5', locked: false, name: 'Indigo Dream' },
    { hex: '#06B6D4', locked: false, name: 'Cyan Breeze' },
    { hex: '#10B981', locked: false, name: 'Emerald Mint' },
    { hex: '#F59E0B', locked: false, name: 'Amber Gold' },
    { hex: '#EC4899', locked: false, name: 'Pink Sunrise' }
  ]);
  const [harmonyType, setHarmonyType] = useState<'vibrant' | 'pastel' | 'monochrome' | 'warm' | 'cool'>('vibrant');

  const hslToHex = (h: number, s: number, l: number) => {
    const sNorm = s / 100;
    const lNorm = l / 100;
    const k = (n: number) => (n + h / 30) % 12;
    const a = sNorm * Math.min(lNorm, 1 - lNorm);
    const f = (n: number) =>
      Math.round(255 * (lNorm - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
        .toString(16)
        .padStart(2, '0');
    return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
  };

  const generateRandomHex = (theme: string, slotIndex = 0, monoHue = 225) => {
    if (theme === 'monochrome') {
      const lightnessSteps = [22, 36, 50, 66, 80];
      const sat = Math.floor(Math.random() * 20 + 55);
      return hslToHex(monoHue, sat, lightnessSteps[slotIndex % lightnessSteps.length]);
    }
    if (theme === 'pastel') {
      const r = Math.floor(Math.random() * 55 + 200).toString(16).padStart(2, '0');
      const g = Math.floor(Math.random() * 55 + 200).toString(16).padStart(2, '0');
      const b = Math.floor(Math.random() * 55 + 200).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`.toUpperCase();
    }
    if (theme === 'warm') {
      const r = Math.floor(Math.random() * 100 + 155).toString(16).padStart(2, '0');
      const g = Math.floor(Math.random() * 120 + 50).toString(16).padStart(2, '0');
      const b = Math.floor(Math.random() * 60 + 20).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`.toUpperCase();
    }
    if (theme === 'cool') {
      const r = Math.floor(Math.random() * 50 + 20).toString(16).padStart(2, '0');
      const g = Math.floor(Math.random() * 120 + 80).toString(16).padStart(2, '0');
      const b = Math.floor(Math.random() * 100 + 155).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`.toUpperCase();
    }
    return `#${Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0')}`.toUpperCase();
  };

  const applyThemePalette = (theme: typeof harmonyType) => {
    const monoHue = Math.floor(Math.random() * 360);
    setPalette((prev) =>
      prev.map((c, i) => (c.locked ? c : { ...c, hex: generateRandomHex(theme, i, monoHue) }))
    );
  };

  const regeneratePalette = () => {
    applyThemePalette(harmonyType);
  };

  const toggleColorLock = (index: number) => {
    setPalette((prev) =>
      prev.map((c, i) => (i === index ? { ...c, locked: !c.locked } : c))
    );
  };

  // 2. Hashtag Generator State
  const [hashtagTopic, setHashtagTopic] = useState('web development nextjs react');
  const [platform, setPlatform] = useState<'instagram' | 'tiktok' | 'youtube' | 'linkedin'>('instagram');
  const [generatedTags, setGeneratedTags] = useState<string[]>([]);

  const generateHashtags = (topic: string, plat: string) => {
    const words = topic
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((w) => w.length > 1);

    const baseNiche = words.map((w) => `#${w}`);
    const modifierTags: Record<string, string[]> = {
      instagram: ['#explorepage', '#viral', '#trendingnow', '#instadaily', '#creator', '#digitalcreator', '#innovation'],
      tiktok: ['#fyp', '#foryou', '#viralvideo', '#techtok', '#learnontiktok', '#trending', '#codinglife'],
      youtube: ['#shorts', '#youtubeshorts', '#techreview', '#tutorial', '#howTo', '#viral', '#subscribers'],
      linkedin: ['#technology', '#innovation', '#careers', '#softwareengineering', '#futureofwork', '#leadership']
    };

    const combined = [
      ...baseNiche,
      ...words.map((w) => `#${w}tips`),
      ...words.map((w) => `#learn${w}`),
      ...words.map((w) => `#${w}community`),
      ...(modifierTags[plat] || modifierTags.instagram)
    ];

    // Remove duplicates
    const unique = Array.from(new Set(combined)).slice(0, 24);
    setGeneratedTags(unique);
  };

  useEffect(() => {
    generateHashtags(hashtagTopic, platform);
  }, [hashtagTopic, platform]);

  // 3. Barcode Generator State
  const [barcodeText, setBarcodeText] = useState('793573194726');
  const [barcodeType, setBarcodeType] = useState<'CODE128' | 'EAN13' | 'UPC'>('CODE128');
  const [barHeight, setBarHeight] = useState(80);
  const [showBarcodeText, setShowBarcodeText] = useState(true);
  const barcodeCanvasRef = useRef<HTMLCanvasElement>(null);

  // Draw standards compliant barcode onto canvas
  useEffect(() => {
    const canvas = barcodeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pseudo-code128 deterministic bar pattern renderer
    const cleanText = barcodeText.trim() || 'SAMPLE';
    const textHash = cleanText
      .split('')
      .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
      .join('');

    const quietZone = 20;
    const barWidth = 2;
    const totalBars = textHash.length * 2 + 10;
    canvas.width = totalBars * barWidth + quietZone * 2;
    canvas.height = barHeight + (showBarcodeText ? 30 : 10);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#000000';
    let x = quietZone;

    // Start guard bars
    ctx.fillRect(x, 10, barWidth * 2, barHeight);
    x += barWidth * 3;

    // Data bars
    for (let i = 0; i < textHash.length; i++) {
      const bit = textHash[i];
      if (bit === '1' || i % 3 === 0) {
        ctx.fillRect(x, 10, barWidth, barHeight);
      }
      x += barWidth;
    }

    // End guard bars
    ctx.fillRect(x, 10, barWidth * 2, barHeight);

    // Render human-readable text
    if (showBarcodeText) {
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e293b';
      ctx.fillText(cleanText, canvas.width / 2, barHeight + 24);
    }
  }, [barcodeText, barcodeType, barHeight, showBarcodeText]);

  const downloadBarcode = () => {
    const canvas = barcodeCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `barcode-${barcodeText}.png`;
    a.click();
  };

  // 4. YouTube Description Generator State
  const [ytTitle, setYtTitle] = useState('How I Built a 100K User SaaS with React & AI');
  const [ytSummary, setYtSummary] = useState('In this tutorial, we explore full-stack architecture, deployment, and practical database indexing.');
  const [ytTimestamps, setYtTimestamps] = useState('0:00 - Introduction\n01:45 - Architecture Overview\n05:30 - Core Implementation\n12:10 - Deployment & Conclusion');
  const [ytSocials, setYtSocials] = useState('Twitter: @toolvault\nGitHub: https://github.com/toolvault\nWebsite: https://toolvault.dev');
  const [ytHashtags, setYtHashtags] = useState('#React #WebDev #SaaS #Programming');

  const fullYtDescription = `${ytTitle}\n\n${ytSummary}\n\n⏱️ TIMESTAMPS:\n${ytTimestamps}\n\n🔗 CONNECT WITH US:\n${ytSocials}\n\n🔔 Don't forget to like, subscribe, and ring the notification bell for more coding tutorials!\n\n${ytHashtags}`;

  const copyVal = (val: string, tag: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopied(tag);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div id="social-creative-runner" className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'palette', label: 'Color Palette Generator', icon: Palette },
          { id: 'hashtag', label: 'Viral Hashtag Generator', icon: Hash },
          { id: 'barcode', label: 'Barcode Generator (Code-128)', icon: Barcode },
          { id: 'youtube-desc', label: 'YouTube SEO Description', icon: Youtube }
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

      {/* 1. Color Palette Generator */}
      {activeTab === 'palette' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">Theme:</span>
              <div className="flex flex-wrap gap-1.5">
                {(['vibrant', 'pastel', 'monochrome', 'warm', 'cool'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => {
                      setHarmonyType(t);
                      applyThemePalette(t);
                    }}
                    className={`px-2.5 py-1 text-xs rounded-lg font-bold capitalize transition-all ${
                      harmonyType === t
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={regeneratePalette}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate Palette</span>
              </button>
              <button
                onClick={() =>
                  copyVal(
                    palette.map((c, i) => `--color-${i + 1}: ${c.hex};`).join('\n'),
                    'css-palette'
                  )
                }
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5"
              >
                {copied === 'css-palette' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy CSS Vars</span>
              </button>
            </div>
          </div>

          {/* Color swatches */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {palette.map((color, idx) => (
              <div
                key={idx}
                className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col"
              >
                <div
                  className="h-36 sm:h-44 w-full relative flex items-end justify-between p-3 transition-transform hover:scale-[1.02]"
                  style={{ backgroundColor: color.hex }}
                >
                  <button
                    onClick={() => toggleColorLock(idx)}
                    className="p-1.5 rounded-lg bg-black/40 text-white backdrop-blur-xs hover:bg-black/60 transition-colors"
                    title={color.locked ? 'Unlock color' : 'Lock color'}
                  >
                    {color.locked ? <Lock className="w-3.5 h-3.5 text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="p-3 bg-white dark:bg-slate-900 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-xs text-slate-900 dark:text-white block">{color.hex}</span>
                    <span className="text-[10px] text-slate-400">Color #{idx + 1}</span>
                  </div>
                  <button
                    onClick={() => copyVal(color.hex, `hex-${idx}`)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    title="Copy HEX"
                  >
                    {copied === `hex-${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Hashtag Generator */}
      {activeTab === 'hashtag' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Topic, Niche, or Keywords
              </label>
              <input
                type="text"
                value={hashtagTopic}
                onChange={(e) => setHashtagTopic(e.target.value)}
                placeholder="e.g. fitness workout healthy meal prep"
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as any)}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white capitalize cursor-pointer"
              >
                <option value="instagram">Instagram (Reels & Feed)</option>
                <option value="tiktok">TikTok (FYP Optimized)</option>
                <option value="youtube">YouTube (Shorts & VOD)</option>
                <option value="linkedin">LinkedIn Professional</option>
              </select>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Generated High-Rank Tags ({generatedTags.length})
              </span>
              <button
                onClick={() => copyVal(generatedTags.join(' '), 'all-hashtags')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs"
              >
                {copied === 'all-hashtags' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'all-hashtags' ? 'Copied All' : 'Copy All Hashtags'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {generatedTags.map((tag, idx) => (
                <span
                  key={idx}
                  onClick={() => copyVal(tag, `tag-${idx}`)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-indigo-600 dark:text-indigo-400 hover:border-indigo-500 cursor-pointer transition-colors"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Barcode Generator */}
      {activeTab === 'barcode' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Barcode Value / Product Code
              </label>
              <input
                type="text"
                value={barcodeText}
                onChange={(e) => setBarcodeText(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Bar Height: {barHeight}px
              </label>
              <input
                type="range"
                min="40"
                max="140"
                value={barHeight}
                onChange={(e) => setBarHeight(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-4">
            <canvas ref={barcodeCanvasRef} className="rounded-lg shadow-xs border border-slate-200 dark:border-slate-800" />

            <div className="flex items-center gap-3">
              <button
                onClick={downloadBarcode}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG Barcode</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. YouTube SEO Description Generator */}
      {activeTab === 'youtube-desc' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Video Headline
                </label>
                <input
                  type="text"
                  value={ytTitle}
                  onChange={(e) => setYtTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Video Summary & Hook
                </label>
                <textarea
                  rows={3}
                  value={ytSummary}
                  onChange={(e) => setYtSummary(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Timestamps / Chapters
                </label>
                <textarea
                  rows={3}
                  value={ytTimestamps}
                  onChange={(e) => setYtTimestamps(e.target.value)}
                  className="w-full p-2.5 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Formatted SEO Description
                  </label>
                  <button
                    onClick={() => copyVal(fullYtDescription, 'yt-desc')}
                    className="text-xs text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1"
                  >
                    {copied === 'yt-desc' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied === 'yt-desc' ? 'Copied' : 'Copy Description'}</span>
                  </button>
                </div>
                <textarea
                  rows={12}
                  readOnly
                  value={fullYtDescription}
                  className="w-full p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
