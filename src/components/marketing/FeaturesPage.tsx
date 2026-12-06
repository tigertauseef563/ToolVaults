import React, { useState } from 'react';
import {
  ArrowRight,
  Shield,
  Workflow,
  Check,
  HardDrive,
  Search,
  GraduationCap
} from 'lucide-react';
import privacyVaultImg from '../../assets/images/features_privacy_vault_1795544706826.jpg';

interface FeaturesPageProps {
  onNavigate: (view: string, param?: string) => void;
  onOpenTool: (slug: string) => void;
}

type EngineKey = 'pdf' | 'media' | 'developer' | 'automation';

interface EngineSpec {
  id: EngineKey;
  label: string;
  headline: string;
  summary: string;
  metricValue: string;
  metricUnit: string;
  runtimeTech: string;
  highlights: string[];
  featuredTools: { name: string; slug: string; note: string; tier: 'Free' | 'Pro' }[];
  categorySlug: string;
}

const ENGINE_SPECS: EngineSpec[] = [
  {
    id: 'pdf',
    label: 'PDF & Document Engine',
    headline: 'Complete document manipulation without uploading confidential files.',
    summary:
      'Merge, split, OCR, redact, sign, watermark, repair, and convert between PDF, Word, Excel, PowerPoint, and HTML directly inside browser memory.',
    metricValue: '33',
    metricUnit: 'Free PDF & Office Utilities',
    runtimeTech: 'pdf-lib · pdfjs-dist · Canvas 2D',
    categorySlug: 'pdf',
    highlights: [
      'True client-side redaction, digital signature placement, and password unlocking',
      'Scanned PDF optical character recognition and Markdown/Word extraction',
      'Zero server file retention across legal contracts, invoices, and academic papers',
    ],
    featuredTools: [
      { name: 'PDF Merger', slug: 'pdf-merger', note: 'Combine multi-file decks locally', tier: 'Free' },
      { name: 'PDF OCR Extractor', slug: 'pdf-ocr', note: 'Extract selectable text from scans', tier: 'Free' },
      { name: 'PDF Redact', slug: 'pdf-redact', note: 'Permanently black out sensitive lines', tier: 'Free' },
      { name: 'PDF to Word', slug: 'pdf-to-word', note: 'Convert layout into editable DOCX', tier: 'Free' },
    ],
  },
  {
    id: 'media',
    label: 'Creator & Media Lab',
    headline: 'High-bitrate audio extraction, thumbnail capture, and lossless image resizing.',
    summary:
      'Built for YouTube creators, podcasters, and editors who need instant browser-based frame grabs, WAV/WebM clipping, and batch compression.',
    metricValue: '17',
    metricUnit: 'Image & Creator Media Tools',
    runtimeTech: 'Web Audio API · MediaRecorder · Canvas',
    categorySlug: 'creator',
    highlights: [
      'Fetch HD/4K YouTube thumbnails and generate high-CTR video titles & descriptions',
      'Extract clean audio tracks from local MP4/WebM recordings without FFmpeg installs',
      'Trim, fade, and export audio clips alongside multi-image WebP/PNG conversion',
    ],
    featuredTools: [
      { name: 'YouTube Thumbnail Downloader', slug: 'yt-thumbnail-downloader', note: 'Grab max-res 1280x720 frames', tier: 'Free' },
      { name: 'Video to Audio Extractor', slug: 'video-audio-extractor', note: 'Strip WAV audio from local video', tier: 'Free' },
      { name: 'Audio Cutter & Converter', slug: 'audio-cutter-converter', note: 'Precise waveform clip trimming', tier: 'Free' },
      { name: 'YouTube Title Generator', slug: 'youtube-title-generator', note: 'Structured creator hook formulas', tier: 'Free' },
    ],
  },
  {
    id: 'developer',
    label: 'Dev & Security Sandbox',
    headline: 'Inspect JWT payloads, compute hashes, and validate payloads completely offline.',
    summary:
      'Never paste production bearer tokens, API secrets, or proprietary schemas into third-party ad-supported websites again.',
    metricValue: '11',
    metricUnit: 'Developer & Encoding Utilities',
    runtimeTech: 'Web Crypto API · Strict Local Sandbox',
    categorySlug: 'developer',
    highlights: [
      'Inspect JWT claims and expiration timestamps with zero network transmission',
      'Generate SHA-256/SHA-512 digests, UUID v4/v7 batches, and Regex test matrices',
      'Live Markdown-to-HTML export, Base64 binary encoding, and JSON schema formatting',
    ],
    featuredTools: [
      { name: 'JSON Formatter & Validator', slug: 'json-formatter', note: 'Pretty-print & catch syntax errors', tier: 'Free' },
      { name: 'JWT Decoder', slug: 'jwt-decoder', note: 'Local header & claims inspection', tier: 'Free' },
      { name: 'Hash Generator', slug: 'hash-generator', note: 'Web Crypto SHA digests', tier: 'Free' },
      { name: 'Markdown Live Editor', slug: 'markdown-previewer', note: 'Split preview + clean HTML export', tier: 'Free' },
    ],
  },
  {
    id: 'automation',
    label: 'Workflows & Vault AI',
    headline: 'Chain multiple tools into one-click pipelines and search by natural intent.',
    summary:
      'Discover any utility via Ctrl+K semantic lookup or stitch compress, watermark, and package steps into repeatable recipes.',
    metricValue: '0ms',
    metricUnit: 'External API Latency',
    runtimeTech: 'Intent Indexer · LocalStorage Pipeline',
    categorySlug: 'everyday',
    highlights: [
      'Ctrl+K command palette matches natural descriptions like "shrink invoice pdf"',
      'Save custom multi-step workflows and export/import JSON workspace backups',
      'All 83+ tools free with 100 daily passes; Pro removes limits & unlocks 500 MB batches',
    ],
    featuredTools: [
      { name: 'Image Compressor', slug: 'image-compressor', note: 'Target KB quality slider', tier: 'Free' },
      { name: 'QR Code Generator', slug: 'qr-generator', note: 'Wi-Fi, URL & vCard PNG/SVG', tier: 'Free' },
      { name: 'GPA & CGPA Calculator', slug: 'gpa-calculator', note: 'Weighted semester credit tracker', tier: 'Free' },
      { name: 'EMI Loan Calculator', slug: 'emi-calculator', note: 'Amortization & total interest split', tier: 'Free' },
    ],
  },
];

const ARCHITECTURE_CHAPTERS = [
  {
    number: '01.',
    title: 'Client-Side Execution Engine',
    metric: '0 KB Uploaded',
    body: 'Every compression pass, PDF redaction, JWT inspection, and audio trim runs in your browser tab using WebAssembly, Canvas 2D, and Web Audio. Files never leave your RAM or disk.',
  },
  {
    number: '02.',
    title: 'Instant Keyboard Discovery',
    metric: '< 10ms Lookup',
    body: 'Press Ctrl+K anywhere in the workspace to jump directly to any of 83+ tools, browse 8 categories, or trigger Vault AI intent recommendations without loading external scripts.',
  },
  {
    number: '03.',
    title: 'All 83+ Tools Free · 100 Daily Passes',
    metric: '100 Passes / Day',
    body: 'Every single PDF, media, image, developer, student, and finance tool is free to use with 100 passes per day resetting at midnight. Students can apply code STUDENT100 for 1 free month of Unlimited Pro.',
  },
  {
    number: '04.',
    title: 'Pro Scale & Workspace Portability',
    metric: '500 MB · 100 Batches',
    body: 'Pro Creator removes the 100/day pass cap, raises single-file caps to 500 MB, enables 100-file batch ZIP exports, and delivers an ad-free studio via instant PhonePe / UPI QR confirmation.',
  },
];

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ onNavigate, onOpenTool }) => {
  const [activeEngine, setActiveEngine] = useState<EngineKey>('pdf');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const selectedSpec = ENGINE_SPECS.find((e) => e.id === activeEngine) || ENGINE_SPECS[0];

  return (
    <div id="features-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 space-y-24">
      {/* 1. Asymmetric Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2 space-y-8">
          <div className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Platform Capabilities · 83+ Local Utilities
            </p>
            <h1
              className="font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
            >
              Built for speed, designed to keep every file on your device.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              ToolVault replaces dozens of fragmented, ad-heavy utility websites with one unified browser workbench for PDFs, creator media, developer inspection, and student workflows.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-4">
              <button
                id="features-hero-explore-btn"
                onClick={() => onNavigate('tools')}
                className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3.5 rounded-xl shadow-sm transition-colors"
              >
                <span>Explore All 83+ Tools</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                id="features-hero-pricing-btn"
                onClick={() => onNavigate('pricing')}
                className="inline-flex items-center gap-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold px-5 py-3.5 rounded-xl transition-colors"
              >
                <span>Compare Free & Pro</span>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-6">
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">83+</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">All Free to Use</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">0 KB</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Uploaded to Servers</p>
              </div>
              <div>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">8</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Unified Categories</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[300px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm relative">
            {!heroImgFailed ? (
              <img
                src={privacyVaultImg}
                alt="Dual-monitor private local workspace showing client-side file processing and developer tools"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center space-y-3 bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-slate-900 dark:to-indigo-950/40">
                <Shield className="w-12 h-12 text-indigo-600 dark:text-indigo-400" />
                <p className="font-semibold text-slate-900 dark:text-white">100% Browser-Local Architecture</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                  PDF rendering, Canvas compression, Web Audio clipping, and Web Crypto hashing happen locally in your browser.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Interactive Capability Engine Switcher + Bento Detail */}
      <section className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Interactive Capability Explorer
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Four specialized engines inside one workspace
            </h2>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Capability Engines">
            {ENGINE_SPECS.map((spec) => {
              const isSelected = spec.id === activeEngine;
              return (
                <button
                  key={spec.id}
                  id={`engine-tab-${spec.id}`}
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveEngine(spec.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {spec.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Primary Spotlight Panel (2 cols) */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-medium">{selectedSpec.runtimeTech}</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {selectedSpec.metricValue} {selectedSpec.metricUnit}
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white text-balance">
                {selectedSpec.headline}
              </h3>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedSpec.summary}
              </p>

              <ul className="space-y-2.5 pt-2">
                {selectedSpec.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <button
                onClick={() => onNavigate('categories', selectedSpec.categorySlug)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <span>Browse all tools in this suite</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('workflows')}
                className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Open Workflow Automations →
              </button>
            </div>
          </div>

          {/* Interactive Tool Launchpad (1 col) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">
                Try Directly From This Engine
              </p>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {selectedSpec.featuredTools.map((tool) => (
                  <button
                    key={tool.slug}
                    onClick={() => onOpenTool(tool.slug)}
                    className="w-full py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                        {tool.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{tool.note}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-mono font-semibold ${
                          tool.tier === 'Pro'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {tool.tier}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => onNavigate('tools')}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
            >
              Open Full 83+ Tool Directory
            </button>
          </div>
        </div>
      </section>

      {/* 3. Asymmetric Bento Highlights (Not 3 identical icon boxes!) */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            Core Platform Architecture
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Engineered for daily speed & zero-trust privacy
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Row 1 Left: Col Span 2 */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
                  <HardDrive className="w-4 h-4" />
                  <span>Browser Memory Sandboxing</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Sensitive tax PDFs, tokens, and photos stay strictly on your machine
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Conventional online converters upload files to remote cloud buckets before returning a link. ToolVault processes bytes in local browser buffers and immediately releases temporary object URLs when you finish.
                </p>
              </div>
              <span className="hidden sm:block text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                100%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">PDF & Office</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">33 local tools</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Image Studio</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">7 canvas tools</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Audio & Video</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">4 media labs</p>
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-white">Dev & Finance</p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">19 utilities & invoices</p>
              </div>
            </div>
          </div>

          {/* Row 1 Right: Col Span 1 */}
          <div className="bg-slate-900 dark:bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold uppercase tracking-wider">
                <GraduationCap className="w-4 h-4" />
                <span>Student Access Program</span>
              </div>
              <h3 className="text-xl font-bold">1 Month Pro Free with STUDENT100</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Students unlock unlimited daily runs, 500 MB large files, and 100-file batch queues free for 30 days—no credit card required.
              </p>
            </div>
            <button
              onClick={() => onNavigate('pricing')}
              className="inline-flex items-center justify-between w-full px-4 py-3 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-sm font-semibold transition-colors"
            >
              <span>Redeem STUDENT100</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Row 2 Left: Col Span 1 */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                <Search className="w-4 h-4" />
                <span>Offline Vault AI</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Natural-intent discovery without cloud telemetry
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Describe what you want to fix—such as extracting audio from a lecture recording or shrinking a 12 MB PDF—and launch the exact utility immediately.
              </p>
            </div>
            <button
              onClick={() => onNavigate('ai')}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline text-left inline-flex items-center gap-1.5"
            >
              <span>Open Vault AI</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Row 2 Right: Col Span 2 */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400 text-xs font-semibold uppercase tracking-wider">
                <Workflow className="w-4 h-4" />
                <span>Workflow Pipelines & Portability</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                Repeatable tool chains with JSON backup & PhonePe / UPI instant upgrade
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Bookmark your top daily tools, track local execution history, export workspace settings as JSON, or unlock Pro/Team plans directly with verified UTR confirmation.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 shrink-0">
              <button
                onClick={() => onNavigate('workflows')}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                Explore Workflows
              </button>
              <button
                onClick={() => onNavigate('dashboard')}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                View Dashboard
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Numbered Architecture Chapters */}
      <section className="space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            How ToolVault Works
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Predictable rules, clear daily quotas
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {ARCHITECTURE_CHAPTERS.map((chapter) => (
            <div
              key={chapter.number}
              className="py-6 sm:py-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 items-baseline"
            >
              <div className="md:col-span-4 flex items-baseline gap-3">
                <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {chapter.number}
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{chapter.title}</h3>
              </div>
              <p className="md:col-span-6 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {chapter.body}
              </p>
              <div className="md:col-span-2 md:text-right">
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                  {chapter.metric}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Closing Conversion Band */}
      <section className="bg-slate-900 dark:bg-slate-900 border border-slate-800 rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white">
        <div className="space-y-3 max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            Start with all 83+ browser tools free right now—no sign-up required.
          </h2>
          <p className="text-sm sm:text-base text-slate-300">
            Enjoy 100 free tool passes every day or upgrade via UPI QR for unlimited runs, 500 MB file support, 100-file batch exports, and an ad-free workspace.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate('tools')}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3.5 rounded-xl transition-colors"
          >
            <span>Launch Tools Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold px-5 py-3.5 rounded-xl transition-colors"
          >
            <span>Read Our Story</span>
          </button>
        </div>
      </section>
    </div>
  );
};
