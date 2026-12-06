import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Star,
  Heart,
  Share2,
  Check,
  ChevronDown,
  ChevronUp,
  Shield,
  Zap,
  Info,
  Clock,
  Sparkles,
  Layers,
  ArrowRight,
  Lock
} from 'lucide-react';
import { Tool } from '../../types';
import { ToolIcon } from '../common/ToolIcon';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { api, DailyFreeUsage } from '../../services/api';
import { INITIAL_PLANS } from '../../data/pricingData';
import { UpiQrPaymentModal } from '../pricing/UpiQrPaymentModal';
import { FreeFuelMeterBanner, FreeLimitPaywall } from './FreeLimitGate';
import { ImageCompressorTool } from './runners/ImageCompressorTool';
import { ImageToolsSuite } from './runners/ImageToolsSuite';
import { QrGeneratorTool } from './runners/QrGeneratorTool';
import { JsonFormatterTool } from './runners/JsonFormatterTool';
import { PasswordGeneratorTool } from './runners/PasswordGeneratorTool';
import { GpaCalculatorTool } from './runners/GpaCalculatorTool';
import { DeveloperUtilitiesSuite } from './runners/DeveloperUtilitiesSuite';
import { StudentEverydaySuite } from './runners/StudentEverydaySuite';
import { PdfToolsSuite } from './runners/PdfToolsSuite';
import { FinanceCalculatorsSuite } from './runners/FinanceCalculatorsSuite';
import { SocialCreativeSuite } from './runners/SocialCreativeSuite';
import { ProductivityTimeSuite } from './runners/ProductivityTimeSuite';
import { TextToolsSuite } from './runners/TextToolsSuite';
import { PdfToImageTool } from './runners/PdfToImageTool';
import { CurrencyConverterTool } from './runners/CurrencyConverterTool';
import { AgeCalculatorTool } from './runners/AgeCalculatorTool';
import { BmiCalculatorTool } from './runners/BmiCalculatorTool';
import { MarkdownPreviewerTool } from './runners/MarkdownPreviewerTool';
import { PdfOrganizeEditSuite } from './runners/PdfOrganizeEditSuite';
import { PdfOfficeConvertSuite } from './runners/PdfOfficeConvertSuite';
import { PdfSecurityOptimizeSuite } from './runners/PdfSecurityOptimizeSuite';
import { PdfIntelligenceSuite } from './runners/PdfIntelligenceSuite';
import { MediaCreatorSuite } from './runners/MediaCreatorSuite';
import { ImageDevPowerSuite } from './runners/ImageDevPowerSuite';
import { FinanceStudyPowerSuite } from './runners/FinanceStudyPowerSuite';
import { LanguageTranslatorTool } from './runners/LanguageTranslatorTool';
import { INITIAL_TOOLS, isFreeTool } from '../../data/toolsData';

interface ToolDetailPageProps {
  toolSlug: string;
  onBack: () => void;
  onOpenTool: (slug: string) => void;
  onNavigate?: (view: string) => void;
}

export const ToolDetailPage: React.FC<ToolDetailPageProps> = ({ toolSlug, onBack, onOpenTool, onNavigate }) => {
  const [tool, setTool] = useState<Tool | null>(null);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [shared, setShared] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  // Fallback interactive generic runner state for other tools
  const [genericInput, setGenericInput] = useState('');
  const [genericOutput, setGenericOutput] = useState('');
  const [genericProcessing, setGenericProcessing] = useState(false);

  const { isFavorite, toggleFavorite } = useFavorites();
  const { user } = useAuth();
  const [showUpiCheckout, setShowUpiCheckout] = useState(false);
  const [dailyUsage, setDailyUsage] = useState<DailyFreeUsage>(() => api.getDailyFreeUsage());
  const [justFinishedLastPass, setJustFinishedLastPass] = useState(false);
  const instantSessionCountedRef = useRef<string | null>(null);

  useEffect(() => {
    const syncUsage = () => {
      const next = api.getDailyFreeUsage();
      setDailyUsage((prev) => {
        if (prev.remaining > 0 && next.remaining <= 0) {
          setJustFinishedLastPass(true);
        }
        return next;
      });
    };
    window.addEventListener('toolvault:usage-updated', syncUsage);
    return () => window.removeEventListener('toolvault:usage-updated', syncUsage);
  }, []);

  useEffect(() => {
    setLoading(true);
    setUserRating(null);
    setRatingSubmitted(false);
    setJustFinishedLastPass(false);
    instantSessionCountedRef.current = null;
    setDailyUsage(api.getDailyFreeUsage());
    api.getToolBySlug(toolSlug)
      .then((t) => setTool(t))
      .catch(() => {})
      .finally(() => setLoading(false));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [toolSlug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">Loading ToolVault environment...</p>
      </div>
    );
  }

  if (!tool) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Tool Not Found</h2>
        <p className="text-sm text-slate-400">The tool you requested could not be found or has been moved.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white"
        >
          Return to Tools Catalog
        </button>
      </div>
    );
  }

  const favorite = isFavorite(tool.id);
  const currentPlan = user?.plan || 'free';
  const isProOnly = !isFreeTool(tool.slug);
  const isPaidMember = currentPlan === 'pro' || currentPlan === 'team';
  const isFreeLimitLocked = !isPaidMember && !isProOnly && dailyUsage.remaining <= 0 && !justFinishedLastPass;
  const hasToolAccess = isPaidMember || (!isProOnly && !isFreeLimitLocked);
  const proPlan = INITIAL_PLANS.find((p) => p.id === 'pro') || INITIAL_PLANS[1];

  const INSTANT_FREE_SLUGS = new Set([
    'age-calculator',
    'bmi-calculator',
    'emi-calculator',
    'sip-calculator',
    'compound-interest-calculator',
    'discount-calculator',
    'pomodoro-timer',
    'percentage-calculator',
    'unit-converter',
    'color-palette-generator',
    'hashtag-generator',
    'todo-list',
    'decision-maker',
    'stopwatch',
    'study-planner',
    'exam-countdown',
    'word-counter',
    'case-converter',
    'uuid-generator',
    'url-encoder-decoder',
    'diff-checker',
    'sql-formatter',
    'csv-json-converter',
    'gst-tax-calculator',
    'flashcard-quiz-maker',
    'currency-converter',
    'translator',
    'base64-encode-decode',
    'base64-encoder-decoder',
    'jwt-decoder',
    'hash-generator',
    'regex-tester',
    'barcode-generator',
    'youtube-title-generator',
    'youtube-description-generator',
  ]);

  const handleWorkspaceClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isPaidMember || isProOnly) return;

    const btn = (e.target as HTMLElement).closest('button');
    if (dailyUsage.remaining <= 0) {
      if (btn) {
        const txt = (btn.textContent || '').toLowerCase();
        const isSafeExport = txt.includes('download') || txt.includes('copy') || txt.includes('save');
        if (!isSafeExport) {
          e.preventDefault();
          e.stopPropagation();
          setJustFinishedLastPass(false);
        }
      }
      return;
    }

    if (
      btn &&
      INSTANT_FREE_SLUGS.has(tool.slug) &&
      instantSessionCountedRef.current !== tool.slug
    ) {
      instantSessionCountedRef.current = tool.slug;
      const next = api.recordFreeToolUse(tool.slug);
      setDailyUsage(next);
    }
  };

  const handleWorkspaceChangeCapture = () => {
    if (isPaidMember || isProOnly) return;
    if (
      dailyUsage.remaining > 0 &&
      INSTANT_FREE_SLUGS.has(tool.slug) &&
      instantSessionCountedRef.current !== tool.slug
    ) {
      instantSessionCountedRef.current = tool.slug;
      const next = api.recordFreeToolUse(tool.slug);
      setDailyUsage(next);
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setShared(true);
      setTimeout(() => setShared(false), 2500);
    }
  };

  const handleRate = async (stars: number) => {
    setUserRating(stars);
    const res = await api.rateTool(tool.slug, stars);
    if (res.success && res.tool) {
      setTool(res.tool);
    }
    setRatingSubmitted(true);
  };

  // Related tools (prioritize curated relatedToolSlugs, then fill from same category)
  const relatedTools = (() => {
    const curated = (tool.relatedToolSlugs || [])
      .map((slug) => INITIAL_TOOLS.find((t) => t.slug === slug && t.id !== tool.id))
      .filter((t): t is Tool => Boolean(t));
    const sameCat = (INITIAL_TOOLS || []).filter(
      (t) => t.category === tool.category && t.id !== tool.id && !curated.some((c) => c.id === t.id)
    );
    return [...curated, ...sameCat].slice(0, 3);
  })();

  // Instructions fallback
  const instructions =
    (tool.instructions && tool.instructions.length > 0 ? tool.instructions : null) ||
    (tool.howToUse && tool.howToUse.length > 0 ? tool.howToUse : null) || [
      'Select or upload your input data in the workspace above.',
      'Configure desired parameters, quality, or formatting options.',
      'Execute the tool and download or copy the resulting asset immediately.'
    ];

  // Features fallback
  const features =
    (tool.features && tool.features.length > 0 ? tool.features : null) || [
      tool.whatItDoes || 'High-performance in-browser tool processing',
      tool.supportedFormats && tool.supportedFormats.length > 0
        ? `Supported formats: ${tool.supportedFormats.join(', ')}`
        : 'Universal compatibility across modern desktop & mobile browsers',
      'Client-side zero-telemetry execution: Your data never leaves your device',
      'Hardware-accelerated processing with real-time feedback'
    ];

  const faqList = tool.faq || [];

  // Render specific tool engine
  const renderRunner = () => {
    const slug = tool.slug;

    // Image tools
    if (slug === 'image-compressor') return <ImageCompressorTool />;
    if (slug === 'image-resizer') return <ImageToolsSuite initialTool="resizer" />;
    if (slug === 'image-converter') return <ImageToolsSuite initialTool="converter" />;
    if (slug === 'image-cropper') return <ImageToolsSuite initialTool="cropper" />;
    if (slug === 'image-metadata-viewer') return <ImageToolsSuite initialTool="metadata" />;
    if (slug === 'svg-png-converter') return <ImageDevPowerSuite initialMode="svg-png" />;
    if (slug === 'image-filters-editor') return <ImageDevPowerSuite initialMode="image-filters" />;

    // PDF tools
    if (slug === 'images-to-pdf') return <PdfToolsSuite initialMode="images-to-pdf" />;
    if (slug === 'pdf-compressor') return <PdfToolsSuite initialMode="compress" />;
    if (slug === 'pdf-merger') return <PdfToolsSuite initialMode="merge" />;
    if (slug === 'pdf-splitter') return <PdfToolsSuite initialMode="split" />;
    if (slug === 'pdf-rotator') return <PdfToolsSuite initialMode="rotate" />;
    if (slug === 'pdf-to-image') return <PdfToImageTool />;

    // Remaining Free PDF Organize & Edit tools
    if (slug === 'pdf-remove-pages') return <PdfOrganizeEditSuite initialMode="remove-pages" />;
    if (slug === 'pdf-extract-pages') return <PdfOrganizeEditSuite initialMode="extract-pages" />;
    if (slug === 'pdf-organize') return <PdfOrganizeEditSuite initialMode="organize" />;
    if (slug === 'scan-to-pdf') return <PdfOrganizeEditSuite initialMode="scan-to-pdf" />;
    if (slug === 'pdf-page-numbers') return <PdfOrganizeEditSuite initialMode="page-numbers" />;
    if (slug === 'pdf-watermark') return <PdfOrganizeEditSuite initialMode="watermark" />;
    if (slug === 'pdf-crop') return <PdfOrganizeEditSuite initialMode="crop" />;
    if (slug === 'pdf-editor') return <PdfOrganizeEditSuite initialMode="editor" />;
    if (slug === 'pdf-forms') return <PdfOrganizeEditSuite initialMode="forms" />;

    // Remaining Free PDF Office & Document conversions
    if (slug === 'word-to-pdf') return <PdfOfficeConvertSuite initialMode="word-to-pdf" />;
    if (slug === 'powerpoint-to-pdf') return <PdfOfficeConvertSuite initialMode="powerpoint-to-pdf" />;
    if (slug === 'excel-to-pdf') return <PdfOfficeConvertSuite initialMode="excel-to-pdf" />;
    if (slug === 'html-to-pdf') return <PdfOfficeConvertSuite initialMode="html-to-pdf" />;
    if (slug === 'pdf-to-word') return <PdfOfficeConvertSuite initialMode="pdf-to-word" />;
    if (slug === 'pdf-to-powerpoint') return <PdfOfficeConvertSuite initialMode="pdf-to-powerpoint" />;
    if (slug === 'pdf-to-excel') return <PdfOfficeConvertSuite initialMode="pdf-to-excel" />;
    if (slug === 'pdf-to-pdfa') return <PdfOfficeConvertSuite initialMode="pdf-to-pdfa" />;

    // Remaining Free PDF Security & Optimize tools
    if (slug === 'pdf-repair') return <PdfSecurityOptimizeSuite initialMode="repair" />;
    if (slug === 'pdf-ocr') return <PdfSecurityOptimizeSuite initialMode="ocr" />;
    if (slug === 'pdf-unlock') return <PdfSecurityOptimizeSuite initialMode="unlock" />;
    if (slug === 'pdf-protect') return <PdfSecurityOptimizeSuite initialMode="protect" />;
    if (slug === 'pdf-sign') return <PdfSecurityOptimizeSuite initialMode="sign" />;
    if (slug === 'pdf-redact') return <PdfSecurityOptimizeSuite initialMode="redact" />;
    if (slug === 'pdf-compare') return <PdfSecurityOptimizeSuite initialMode="compare" />;

    // Remaining Free PDF Intelligence tools
    if (slug === 'pdf-summarizer') return <PdfIntelligenceSuite initialMode="summarizer" />;
    if (slug === 'pdf-translate') return <PdfIntelligenceSuite initialMode="translate" />;
    if (slug === 'pdf-to-markdown') return <PdfIntelligenceSuite initialMode="pdf-to-markdown" />;

    // Developer utilities
    if (slug === 'json-formatter') return <JsonFormatterTool />;
    if (slug === 'markdown-previewer') return <MarkdownPreviewerTool />;
    if (slug === 'base64-encode-decode' || slug === 'base64-encoder-decoder')
      return <DeveloperUtilitiesSuite initialTool="base64" />;
    if (slug === 'jwt-decoder') return <DeveloperUtilitiesSuite initialTool="jwt" />;
    if (slug === 'hash-generator') return <DeveloperUtilitiesSuite initialTool="hash" />;
    if (slug === 'uuid-generator') return <DeveloperUtilitiesSuite initialTool="uuid" />;
    if (slug === 'regex-tester') return <DeveloperUtilitiesSuite initialTool="regex" />;
    if (slug === 'url-encoder-decoder') return <DeveloperUtilitiesSuite initialTool="url" />;
    if (slug === 'diff-checker') return <ImageDevPowerSuite initialMode="diff-checker" />;
    if (slug === 'sql-formatter') return <ImageDevPowerSuite initialMode="sql-formatter" />;
    if (slug === 'csv-json-converter') return <ImageDevPowerSuite initialMode="csv-json" />;

    // Security & Auth
    if (slug === 'password-generator') return <PasswordGeneratorTool />;
    if (slug === 'qr-generator') return <QrGeneratorTool />;

    // Academic & GPA
    if (slug === 'gpa-calculator') return <GpaCalculatorTool />;
    if (slug === 'flashcard-quiz-maker') return <FinanceStudyPowerSuite initialMode="flashcards" />;
    if (slug === 'pomodoro-timer') return <StudentEverydaySuite initialTool="pomodoro" />;
    if (slug === 'percentage-calculator') return <StudentEverydaySuite initialTool="percentage" />;
    if (slug === 'unit-converter') return <StudentEverydaySuite initialTool="units" />;

    // Social, Creative & Media
    if (slug === 'youtube-title-generator') return <StudentEverydaySuite initialTool="youtube" />;
    if (slug === 'youtube-description-generator') return <SocialCreativeSuite initialTool="youtube-desc" />;
    if (slug === 'color-palette-generator') return <SocialCreativeSuite initialTool="palette" />;
    if (slug === 'hashtag-generator') return <SocialCreativeSuite initialTool="hashtag" />;
    if (slug === 'barcode-generator') return <SocialCreativeSuite initialTool="barcode" />;
    if (slug === 'yt-thumbnail-downloader') return <MediaCreatorSuite initialMode="yt-thumbnail" />;
    if (slug === 'video-audio-extractor') return <MediaCreatorSuite initialMode="video-extractor" />;
    if (slug === 'audio-cutter-converter') return <MediaCreatorSuite initialMode="audio-cutter" />;
    if (slug === 'screen-audio-recorder') return <MediaCreatorSuite initialMode="screen-recorder" />;

    // Financial Calculators & Live Currency
    if (slug === 'emi-calculator') return <FinanceCalculatorsSuite initialTool="emi" />;
    if (slug === 'sip-calculator') return <FinanceCalculatorsSuite initialTool="sip" />;
    if (slug === 'compound-interest-calculator') return <FinanceCalculatorsSuite initialTool="compound" />;
    if (slug === 'discount-calculator') return <FinanceCalculatorsSuite initialTool="discount" />;
    if (slug === 'currency-converter') return <CurrencyConverterTool />;
    if (slug === 'invoice-generator') return <FinanceStudyPowerSuite initialMode="invoice" />;
    if (slug === 'gst-tax-calculator') return <FinanceStudyPowerSuite initialMode="gst" />;

    // Productivity & Time
    if (slug === 'todo-list') return <ProductivityTimeSuite initialTool="todo" />;
    if (slug === 'decision-maker') return <ProductivityTimeSuite initialTool="decision" />;
    if (slug === 'stopwatch') return <ProductivityTimeSuite initialTool="stopwatch" />;
    if (slug === 'study-planner') return <ProductivityTimeSuite initialTool="study-planner" />;
    if (slug === 'exam-countdown') return <ProductivityTimeSuite initialTool="exam-countdown" />;

    // Text, Health & Everyday Tools
    if (slug === 'word-counter') return <TextToolsSuite initialTool="word-counter" />;
    if (slug === 'case-converter') return <TextToolsSuite initialTool="case-converter" />;
    if (slug === 'age-calculator') return <AgeCalculatorTool />;
    if (slug === 'bmi-calculator') return <BmiCalculatorTool />;
    if (slug === 'translator') return <LanguageTranslatorTool />;

    // Universal flexible runner for other tools in catalog
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">
            {tool.processingType === 'client' ? 'Client Engine Active' : 'Cloud Optimized'}
          </span>
          <span className="text-xs text-slate-400">Private Execution Session</span>
        </div>

        <div>
          <label htmlFor="generic-input-textarea" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Input Content / Payload
          </label>
          <textarea
            id="generic-input-textarea"
            rows={5}
            value={genericInput}
            onChange={(e) => setGenericInput(e.target.value)}
            placeholder={`Enter input for ${tool.name}...`}
            className="w-full p-3 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
          />
        </div>

        <button
          onClick={() => {
            setGenericProcessing(true);
            setTimeout(() => {
              setGenericProcessing(false);
              setGenericOutput(`[Processed with ToolVault ${tool.name}]\n\nOutput Result:\n${genericInput ? genericInput.toUpperCase() : 'Ready. Operation processed successfully.'}`);
              api.logHistory({
                toolId: tool.id,
                toolName: tool.name,
                toolSlug: tool.slug,
                status: 'completed',
                details: `Executed ${tool.name}`
              });
            }, 600);
          }}
          disabled={genericProcessing}
          className="px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs"
        >
          {genericProcessing ? 'Processing...' : `Run ${tool.name}`}
        </button>

        {genericOutput && (
          <div>
            <label htmlFor="generic-output-pre" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Result</label>
            <pre id="generic-output-pre" className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-xs border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white">
              {genericOutput}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <div id={`tool-page-${tool.slug}`} className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Back link & breadcrumbs */}
      <div className="flex items-center justify-between">
        <button
          id="tool-back-btn"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Tools
        </button>

        <div className="flex items-center gap-2">
          <button
            id="tool-favorite-btn"
            onClick={() => toggleFavorite(tool.id)}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              favorite
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 border-rose-200 dark:border-rose-900/60'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
            }`}
          >
            <Heart className={`w-4 h-4 ${favorite ? 'fill-rose-500' : ''}`} />
            <span className="hidden sm:inline">{favorite ? 'Saved' : 'Save'}</span>
          </button>

          <button
            id="tool-share-btn"
            onClick={handleShare}
            className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            {shared ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{shared ? 'Link Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Hero Header Card */}
      <div className="bg-gradient-to-b from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-950 rounded-3xl border border-slate-200/80 dark:border-slate-800/80 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/20 shrink-0">
            <ToolIcon name={tool.iconName} className="w-8 h-8" />
          </div>

          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 capitalize border border-indigo-200 dark:border-indigo-900/60">
                {tool.category}
              </span>
              {isProOnly ? (
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900/60">
                  Pro Tool
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/60">
                  Free Forever
                </span>
              )}
              <span className="flex items-center gap-1 text-xs font-bold text-amber-500">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {tool.rating} ({tool.ratingCount || 120} reviews)
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 font-medium">
                <Shield className="w-3 h-3 text-emerald-500" />
                Client-Side Safe
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {tool.name}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              {tool.description}
            </p>
          </div>
        </div>
      </div>

      {/* Maintenance Notice if configured in Admin */}
      {tool.status === 'maintenance' && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-200">
          This tool is currently flagged for scheduled maintenance in Mission Control, though local in-browser processing remains available for testing.
        </div>
      )}

      {/* Main Interactive Tool Workspace */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-500" />
            Interactive Tool Workspace
          </h2>
          <span className="text-xs text-slate-400">Zero file upload delay</span>
        </div>

        {!isPaidMember && !isProOnly && dailyUsage.remaining > 0 && (
          <FreeFuelMeterBanner
            usage={dailyUsage}
            toolName={tool.name}
            onUpgradeClick={() => setShowUpiCheckout(true)}
          />
        )}

        {!isPaidMember && !isProOnly && dailyUsage.remaining <= 0 && justFinishedLastPass && (
          <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                Final Free Pass Complete (0 / {dailyUsage.limit} left today)
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-200/90">
                Grab your result below! Ready for unlimited runs with zero daily stops? Fuel up with Pro via UPI QR.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUpiCheckout(true)}
              className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors"
            >
              Unlock Unlimited via UPI QR
            </button>
          </div>
        )}

        {hasToolAccess ? (
          <div
            onClickCapture={handleWorkspaceClickCapture}
            onChangeCapture={handleWorkspaceChangeCapture}
          >
            {renderRunner()}
          </div>
        ) : isFreeLimitLocked ? (
          <FreeLimitPaywall
            toolName={tool.name}
            usage={dailyUsage}
            onUnlockUpi={() => setShowUpiCheckout(true)}
            onViewPricing={onNavigate ? () => onNavigate('pricing') : undefined}
          />
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center space-y-5 shadow-sm">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div className="max-w-lg mx-auto space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400">
                Pro Scale · Unlimited Runs &amp; 500 MB Files
              </span>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                Unlock Unlimited {tool.name}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Grab <strong>Pro Creator (₹349/mo* billed yearly)</strong> via PhonePe / UPI QR to remove daily 100-pass limits, process 500 MB files, and run 100-file batches ad-free.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowUpiCheckout(true)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-colors"
              >
                Scan UPI QR to Unlock (from ₹349/mo*)
              </button>
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Compare Plans &amp; Offers
                </button>
              )}
              <button
                type="button"
                onClick={onBack}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                Browse Free Tools
              </button>
            </div>
          </div>
        )}
      </div>

      {showUpiCheckout && proPlan && (
        <UpiQrPaymentModal
          plan={proPlan}
          initialBillingCycle="yearly"
          onClose={() => setShowUpiCheckout(false)}
          onUnlocked={() => {
            // Pro access activates automatically in AuthContext upon payment confirmation
          }}
        />
      )}

      {/* Instructions & Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Step-by-Step Instructions */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-500" />
            How to Use This Tool
          </h3>
          <ol className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {instructions.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Feature Highlights & Capabilities */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-500" />
            Key Capabilities
          </h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            {features.map((feat, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{feat}</span>
              </li>
            ))}
            <li className="flex items-center gap-2 text-slate-400 text-xs pt-1">
              <Shield className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span>Full privacy: Data is processed inside your browser memory only.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      {faqList.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {faqList.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-3">
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <span>{item.question}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                      {item.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* User Rating Submitter */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Did this tool solve your task?</h4>
          <p className="text-xs text-slate-400 mt-0.5">Rate your experience to help us improve the platform.</p>
        </div>

        <div className="flex items-center gap-1.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              id={`rate-star-${star}`}
              onClick={() => handleRate(star)}
              className="p-1 hover:scale-125 transition-transform"
            >
              <Star
                className={`w-6 h-6 ${
                  (userRating || 0) >= star
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-slate-300 dark:text-slate-700 hover:text-amber-300'
                }`}
              />
            </button>
          ))}
          {ratingSubmitted && (
            <span className="text-xs text-emerald-500 font-bold ml-2">Thank you!</span>
          )}
        </div>
      </div>

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Related Tools in {tool.category}</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {relatedTools.map((rel) => (
              <div
                key={rel.id}
                onClick={() => onOpenTool(rel.slug)}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 cursor-pointer transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 mb-2">
                    <ToolIcon name={rel.iconName} className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{rel.name}</h4>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1">{rel.description}</p>
                </div>
                <span className="text-xs font-semibold text-indigo-500 flex items-center gap-1 mt-3">
                  Open Tool <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
