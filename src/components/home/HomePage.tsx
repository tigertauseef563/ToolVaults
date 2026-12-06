import React, { useState, useEffect } from 'react';
import {
  Search,
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
  Lock,
  Workflow as WorkflowIcon,
  Check,
  Star,
  Users,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { INITIAL_TOOLS } from '../../data/toolsData';
import { CATEGORIES } from '../../data/categoriesData';
import { INITIAL_PLANS } from '../../data/pricingData';
import { ToolCard } from '../tools/ToolCard';
import { ToolIcon } from '../common/ToolIcon';
import { api } from '../../services/api';
import { AIRecommendation, Tool } from '../../types';

interface HomePageProps {
  onOpenTool: (slug: string) => void;
  onNavigate: (view: string, param?: string) => void;
  onOpenSearch: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onOpenTool, onNavigate, onOpenSearch }) => {
  const [heroQuery, setHeroQuery] = useState('');
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [searching, setSearching] = useState(false);
  const [tools, setTools] = useState<Tool[]>(INITIAL_TOOLS);

  useEffect(() => {
    api.getTools().then((res) => {
      if (res.tools.length > 0) setTools(res.tools);
    });
  }, []);

  const handleHeroSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!heroQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api.getAiRecommendations(heroQuery.trim());
      setRecommendations(res?.recommendations && Array.isArray(res.recommendations) ? res.recommendations : []);
    } catch {
      setRecommendations([]);
    } finally {
      setSearching(false);
    }
  };

  const activeTools = tools.filter((t) => t.status === 'active');
  const trendingTools = activeTools.filter((t) => t.trending || t.featured).slice(0, 6);

  return (
    <div id="home-page-view" className="space-y-16 pb-16">
      {/* 1. HERO SECTION */}
      <section id="hero-section" className="pt-8 sm:pt-14 pb-10">
        <header className="max-w-4xl mx-auto px-4 text-center">
          {/* Main Title */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-3 text-balance">
            Everything You Need.{' '}
            <span className="text-indigo-600 dark:text-indigo-400">One Powerful Vault.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-slate-500 dark:text-slate-400 text-base sm:text-lg mb-8 max-w-2xl mx-auto">
            Discover 83+ browser-local tools for creators, developers, and students—working 100% privately with zero uploads.
          </p>

          {/* Search Box */}
          <div className="max-w-2xl mx-auto relative">
            <form onSubmit={handleHeroSearchSubmit}>
              <div className="absolute inset-y-0 left-5 sm:left-6 flex items-center pointer-events-none text-indigo-500">
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <input
                id="hero-search-input"
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder="What do you want to do? (e.g. merge pdf, compress photo, gpa)"
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl py-4 sm:py-5 pl-14 sm:pl-16 pr-28 sm:pr-32 text-base sm:text-lg shadow-xl shadow-indigo-500/5 focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-950/60 transition-all outline-none text-slate-900 dark:text-white placeholder-slate-400"
              />
              <button
                id="hero-search-submit-btn"
                type="submit"
                disabled={searching}
                className="absolute right-2.5 sm:right-3 top-2.5 sm:top-3 bottom-2.5 sm:bottom-3 bg-indigo-600 text-white px-5 sm:px-6 rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200 dark:shadow-none flex items-center gap-1.5"
              >
                {searching ? 'Finding...' : 'Find Tool'}
              </button>
            </form>
          </div>

          {/* Trending intent tags */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] text-slate-400 font-medium">Popular intents:</span>
            {[
              { label: 'Compress PDF', query: 'compress pdf' },
              { label: 'YouTube Title', query: 'youtube title generator' },
              { label: 'JSON to CSV', query: 'json to csv' },
              { label: 'GPA Calculator', query: 'gpa calculator' },
              { label: 'QR Generator', query: 'qr code generator' }
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setHeroQuery(item.query);
                  api.getAiRecommendations(item.query).then((r) => setRecommendations(r.recommendations));
                }}
                className="text-[11px] bg-slate-200/80 dark:bg-slate-800 px-2.5 py-0.5 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 cursor-pointer transition-colors font-normal"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Recommendations Result Dropdown */}
          {recommendations && recommendations.length > 0 && (
            <div className="mt-6 max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-5 text-left animate-in fade-in zoom-in-95 duration-150 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  Tool Recommendations for "{heroQuery}"
                </span>
                <button
                  onClick={() => setRecommendations([])}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  Close
                </button>
              </div>

              <div className="space-y-2">
                {recommendations.map((rec, i) => (
                  <div
                    key={i}
                    onClick={() => onOpenTool(rec.tool.slug)}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 border border-slate-200/80 dark:border-slate-700/60 cursor-pointer flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center text-indigo-600 shadow-2xs">
                        <ToolIcon name={rec.tool.iconName} className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900 dark:text-white">{rec.tool.name}</p>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {rec.confidence}% Match
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{rec.reason}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1 shrink-0">
                      Launch <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </header>
      </section>

      {/* 2. TRENDING & FEATURED UTILITIES */}
      <section id="trending-tools-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Popular Utilities
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Hand-picked tools for student tasks, creator media, and developer workflows.
            </p>
          </div>

          <button
            id="view-all-tools-btn"
            onClick={() => onNavigate('tools')}
            className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            See All Tools <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {trendingTools.slice(0, 6).map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={onOpenTool} />
          ))}

          {/* "See All Tools" Card */}
          <div
            onClick={() => onNavigate('tools')}
            className="p-5 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 hover:border-indigo-300 dark:hover:border-indigo-600 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-all min-h-[160px] group"
          >
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold">See All {activeTools.length} Tools</span>
            <span className="text-[10px] text-slate-400 mt-0.5">Explore full directory</span>
          </div>

          {/* "Try Workflows" Card */}
          <div
            onClick={() => onNavigate('workflows')}
            className="p-5 bg-indigo-600 rounded-2xl flex flex-col items-center justify-center text-white cursor-pointer shadow-lg shadow-indigo-200 dark:shadow-none hover:bg-indigo-700 transition-all active:scale-95 min-h-[160px] group"
          >
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <WorkflowIcon className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-bold">Try Workflows</span>
            <span className="text-[10px] text-indigo-100 mt-0.5">Automate multi-step tasks</span>
          </div>
        </div>
      </section>

      {/* 3. BROWSE BY CATEGORY */}
      <section id="browse-categories-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              Explore by Category
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Find exactly what you need organized by discipline and purpose.
            </p>
          </div>
          <button
            onClick={() => onNavigate('categories')}
            className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1"
          >
            All categories <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const count = activeTools.filter((t) => t.category === cat.slug).length;
            return (
              <div
                key={cat.id}
                onClick={() => onNavigate('categories', cat.slug)}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:shadow-lg hover:shadow-indigo-500/5 cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                    <ToolIcon name={cat.iconName} className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {cat.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>{count} tools</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform text-indigo-500" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. WORKFLOWS SPOTLIGHT BANNER */}
      <section id="workflows-spotlight-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-cyan-950 rounded-3xl border border-indigo-500/20 p-8 sm:p-12 text-white relative overflow-hidden shadow-2xl">
          <div className="max-w-xl space-y-4 relative z-10">
            <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider inline-flex items-center gap-1.5">
              <WorkflowIcon className="w-3.5 h-3.5" />
              Tool Automation Pipelines
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-balance">
              Stop repeating manual tasks. Connect tools in workflows.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Chain actions together: resize photos to 1280x720, convert to WebP, and compress them cleanly in a single automated flow.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                id="cta-open-workflows"
                onClick={() => onNavigate('workflows')}
                className="px-6 py-3 rounded-xl text-xs font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-lg flex items-center gap-2"
              >
                <span>Launch Workflow Builder</span>
                <ArrowRight className="w-4 h-4 text-indigo-600" />
              </button>
              <button
                onClick={() => onNavigate('ai')}
                className="px-5 py-3 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-cyan-300" />
                <span>Open Vault Assistant</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PRICING & OFFERS SECTION */}
      <section id="home-pricing-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Pricing & Special Offers
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Free for everyday use. Built to scale for teams.
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Save 30% on annual plans · Instant UPI QR unlock · Students get Pro free for 1 month with code <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">STUDENT100</span>
            </p>
          </div>

          <button
            onClick={() => onNavigate('pricing')}
            className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0"
          >
            Compare all features & promo codes <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {INITIAL_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col justify-between ${
                plan.featured
                  ? 'bg-slate-900 text-white border-2 border-indigo-500 shadow-xl'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{plan.name}</h3>
                  {plan.badge && (
                    <span className={`text-[11px] font-semibold ${plan.featured ? 'text-indigo-300' : 'text-indigo-600 dark:text-indigo-400'}`}>
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="text-3xl font-extrabold">
                    ₹{plan.priceYearly > 0 ? Math.round(plan.priceYearly / 12).toLocaleString('en-IN') : 0}
                  </span>
                  <span className={`text-xs ${plan.featured ? 'text-slate-400' : 'text-slate-500'}`}>
                    {plan.priceYearly > 0 ? '/ mo billed yearly' : 'forever'}
                  </span>
                </div>

                <p className={`text-xs ${plan.featured ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                  {plan.tagline}
                </p>

                <ul className="space-y-2 pt-2 border-t border-slate-200/20 text-xs">
                  {plan.features.slice(0, 4).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className={plan.featured ? 'text-slate-200' : 'text-slate-600 dark:text-slate-300'}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('pricing')}
                className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  plan.featured
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white'
                }`}
              >
                {plan.ctaLabel || `View ${plan.name}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 6. PRIVACY & ARCHITECTURE */}
      <section id="security-architecture-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Engineered for Extreme Privacy & Speed
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Unlike other tool sites that upload your confidential PDFs and images to remote servers, ToolVault processes your files inside your browser memory.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Zero Server File Uploads</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Your sensitive documents, passwords, tax receipts, and personal images are never transmitted off your device.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Zero-API Instant Speed</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Every tool, PDF engine, QR encoder, and workflow runs locally with HTML5 Canvas and client-side Web APIs.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Host Anywhere</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Works identically on static hosts, CDNs, or Node servers with full browser persistence and offline resilience.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
