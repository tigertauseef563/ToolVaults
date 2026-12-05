import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, SlidersHorizontal, Grid, List, Sparkles, X, Heart, Gauge, Crown } from 'lucide-react';
import { INITIAL_TOOLS, FREE_TOOL_SLUGS, PRO_TOOL_SLUGS, isFreeTool } from '../../data/toolsData';
import { CATEGORIES } from '../../data/categoriesData';
import { ToolCard } from './ToolCard';
import { ToolCategory, Tool } from '../../types';
import { useFavorites } from '../../context/FavoritesContext';
import { useAuth } from '../../context/AuthContext';
import { api, DailyFreeUsage } from '../../services/api';

interface ToolsDirectoryPageProps {
  initialCategory?: string;
  onOpenTool: (slug: string) => void;
  onNavigate?: (view: string, param?: string) => void;
}

export const ToolsDirectoryPage: React.FC<ToolsDirectoryPageProps> = ({
  initialCategory = 'all',
  onOpenTool,
  onNavigate,
}) => {
  const [tools, setTools] = useState<Tool[]>(INITIAL_TOOLS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'name' | 'newest'>('popular');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [tierFilter, setTierFilter] = useState<'all' | 'free' | 'pro'>('all');
  const [processingFilter, setProcessingFilter] = useState<'all' | 'client' | 'server'>('all');

  const { favorites } = useFavorites();
  const { user } = useAuth();
  const isPaidMember = user?.plan === 'pro' || user?.plan === 'team';
  const [dailyUsage, setDailyUsage] = useState<DailyFreeUsage>(() => api.getDailyFreeUsage());

  useEffect(() => {
    const sync = () => setDailyUsage(api.getDailyFreeUsage());
    window.addEventListener('toolvault:usage-updated', sync);
    return () => window.removeEventListener('toolvault:usage-updated', sync);
  }, []);

  useEffect(() => {
    api.getTools().then((res) => {
      if (res.tools.length > 0) setTools(res.tools);
    });
  }, []);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      if (tool.status === 'disabled') return false;
      // Category filter
      if (selectedCategory !== 'all' && tool.category !== selectedCategory) {
        return false;
      }
      // Favorites filter
      if (favoritesOnly && !favorites.includes(tool.id)) {
        return false;
      }
      // Tier filter
      if (tierFilter === 'free' && !isFreeTool(tool.slug)) {
        return false;
      }
      if (tierFilter === 'pro' && isFreeTool(tool.slug)) {
        return false;
      }
      // Processing type
      if (processingFilter !== 'all' && tool.processingType !== processingFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = tool.name.toLowerCase().includes(q);
        const matchesDesc = tool.description.toLowerCase().includes(q);
        const matchesTags = tool.tags.some((t) => t.toLowerCase().includes(q));
        const matchesCategory = tool.category.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesTags && !matchesCategory) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      return (b.popularity || 0) - (a.popularity || 0); // default popular
    });
  }, [tools, selectedCategory, favoritesOnly, tierFilter, processingFilter, searchQuery, sortBy, favorites]);

  return (
    <div id="tools-directory-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Tools Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Discover and run over 75+ fast, client-side tools for all daily tasks.
          </p>
        </div>

        {/* View mode toggle & count */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          {!isPaidMember ? (
            <button
              type="button"
              onClick={() => onNavigate?.('pricing')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                dailyUsage.remaining === 0
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
              }`}
              title="Daily Free Tool Passes"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>
                {dailyUsage.remaining > 0
                  ? `${dailyUsage.remaining}/${dailyUsage.limit} Free Passes Left`
                  : 'Daily Tank Empty · Upgrade'}
              </span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-300">
              <Crown className="w-3.5 h-3.5 text-amber-500" />
              Unlimited Pro Pass
            </span>
          )}

          <span className="text-xs font-semibold text-slate-400">
            {filteredTools.length} tools
          </span>

          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="Grid view"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Layout: Desktop Sidebar + Tools Content */}
      <div className="flex gap-8 items-start">
        {/* Clean Minimalism Category Aside (Desktop) */}
        <aside className="w-60 shrink-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hidden lg:flex flex-col justify-between sticky top-24">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3.5">
              Categories
            </p>
            <nav className="flex flex-col gap-1">
              <button
                onClick={() => { setSelectedCategory('all'); setFavoritesOnly(false); setTierFilter('all'); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  selectedCategory === 'all' && !favoritesOnly && tierFilter === 'all'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${selectedCategory === 'all' && !favoritesOnly && tierFilter === 'all' ? 'bg-indigo-600' : 'border border-slate-300 dark:border-slate-600'}`}></span>
                All Tools ({INITIAL_TOOLS.length})
              </button>

              <button
                onClick={() => { setTierFilter(tierFilter === 'free' ? 'all' : 'free'); setFavoritesOnly(false); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  tierFilter === 'free'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${tierFilter === 'free' ? 'bg-emerald-600' : 'border border-slate-300 dark:border-slate-600'}`}></span>
                Free Forever ({FREE_TOOL_SLUGS.length})
              </button>

              <button
                onClick={() => { setTierFilter(tierFilter === 'pro' ? 'all' : 'pro'); setFavoritesOnly(false); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  tierFilter === 'pro'
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${tierFilter === 'pro' ? 'bg-amber-500' : 'border border-slate-300 dark:border-slate-600'}`}></span>
                Pro Specials ({PRO_TOOL_SLUGS.length})
              </button>

              <button
                onClick={() => { setFavoritesOnly(!favoritesOnly); setTierFilter('all'); }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  favoritesOnly
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${favoritesOnly ? 'bg-rose-600' : 'border border-slate-300 dark:border-slate-600'}`}></span>
                Saved Favorites ({favorites.length})
              </button>

              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.slug && !favoritesOnly;
                return (
                  <button
                    key={cat.id}
                    onClick={() => { setSelectedCategory(cat.slug); setFavoritesOnly(false); }}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                      isActive
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-indigo-600' : 'border border-slate-300 dark:border-slate-600'}`}></span>
                    {cat.name} ({cat.toolCount})
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Pro Plan Card */}
          <div className="mt-8 p-4 bg-slate-900 rounded-xl text-white space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>{isPaidMember ? 'Pro Unlimited Active' : `Drop the ${dailyUsage.limit}/Day Limit`}</span>
              </p>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isPaidMember
                ? 'All 75+ tools & 5,000+ daily runs unlocked on your workspace.'
                : dailyUsage.remaining === 0
                ? `Your ${dailyUsage.limit} free passes ran dry today! Refuel unlimited runs + 12 Pro weapons via UPI QR.`
                : `Free plan gives ${dailyUsage.limit} passes/day (${dailyUsage.remaining} left). Go Pro from ₹349/mo* for unlimited fuel.`}
            </p>
            {!isPaidMember && (
              <button
                type="button"
                onClick={() => onNavigate?.('pricing')}
                className="w-full py-2 bg-indigo-500 hover:bg-indigo-600 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors"
              >
                Unlock Unlimited via UPI
              </button>
            )}
          </div>
        </aside>

        {/* Right Section: Filter Bar & Tool Grid */}
        <div className="flex-1 min-w-0 space-y-5">
          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="tools-filter-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tools by name, tag, or function..."
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all shadow-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              id="tools-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3.5 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-indigo-500 shadow-xs cursor-pointer"
            >
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newly Added</option>
              <option value="name">Alphabetical (A-Z)</option>
            </select>
          </div>

          {/* Category Horizontal Pills for Mobile & Tablet (< lg) */}
          <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              onClick={() => { setSelectedCategory('all'); setFavoritesOnly(false); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === 'all' && !favoritesOnly
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              All Tools ({INITIAL_TOOLS.length})
            </button>

            <button
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                favoritesOnly
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-white' : 'text-rose-500'}`} />
              <span>Favorites ({favorites.length})</span>
            </button>

            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setSelectedCategory(cat.slug); setFavoritesOnly(false); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap capitalize transition-all ${
                  selectedCategory === cat.slug && !favoritesOnly
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                }`}
              >
                {cat.name} ({cat.toolCount})
              </button>
            ))}
          </div>

          {/* Tools Grid / List */}
          {filteredTools.length > 0 ? (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
                  : 'space-y-3'
              }
            >
              {filteredTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} onOpen={onOpenTool} />
              ))}
            </div>
          ) : (
            <div className="py-16 text-center space-y-3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 max-w-md mx-auto p-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">No Matching Tools</h3>
              <p className="text-xs text-slate-400">
                We couldn't find any tool matching your criteria. Try adjusting your search query or removing category filters.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setFavoritesOnly(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
