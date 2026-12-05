import React from 'react';
import { Star, ArrowRight, Heart, Sparkles } from 'lucide-react';
import { Tool } from '../../types';
import { ToolIcon } from '../common/ToolIcon';
import { useFavorites } from '../../context/FavoritesContext';
import { isFreeTool } from '../../data/toolsData';

interface ToolCardProps {
  tool: Tool;
  onOpen: (slug: string) => void;
  compact?: boolean;
}

const getCategoryColor = (category: string) => {
  switch (category) {
    case 'pdf':
      return 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400';
    case 'developer':
      return 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400';
    case 'student':
      return 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400';
    case 'creator':
      return 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400';
    case 'image':
      return 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400';
    case 'finance':
      return 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400';
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  }
};

export const ToolCard: React.FC<ToolCardProps> = ({ tool, onOpen, compact = false }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(tool.id);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(tool.id);
  };

  const badgeColorClass = getCategoryColor(tool.category);

  return (
    <div
      id={`tool-card-${tool.slug}`}
      onClick={() => onOpen(tool.slug)}
      className="group relative p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-indigo-400 dark:hover:border-indigo-500/60 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Header row: Icon badge & Favorite button */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${badgeColorClass}`}>
            <ToolIcon name={tool.iconName} className="w-5 h-5" />
          </div>

          <div className="flex items-center gap-1.5">
            {!isFreeTool(tool.slug) && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                Pro
              </span>
            )}
            {tool.trending && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Trending
              </span>
            )}
            <button
              id={`fav-btn-${tool.slug}`}
              onClick={handleFavoriteClick}
              className={`p-1.5 rounded-lg transition-colors ${
                favorite
                  ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/40'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={favorite ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Heart className={`w-4 h-4 ${favorite ? 'fill-rose-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Title & Description */}
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white mb-1 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center gap-1.5">
            {tool.name}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
            {tool.description}
          </p>
        </div>
      </div>

      {/* Footer row: Category tag & Action */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize">
            {tool.category}
          </span>
          <span className="flex items-center gap-1 text-slate-400 font-medium text-[11px]">
            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
            {tool.rating}
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
          Open <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
};
