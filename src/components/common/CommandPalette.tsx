import React, { useState, useEffect, useRef } from 'react';
import { Search, Wrench, Layers, Workflow as WorkflowIcon, ArrowRight, X, Sparkles, Star } from 'lucide-react';
import { INITIAL_TOOLS } from '../../data/toolsData';
import { CATEGORIES } from '../../data/categoriesData';
import { INITIAL_WORKFLOWS } from '../../data/initialWorkflows';
import { ToolIcon } from './ToolIcon';
import { useFavorites } from '../../context/FavoritesContext';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTool: (slug: string) => void;
  onSelectCategory?: (slug: string) => void;
  onSelectWorkflow?: (id: string) => void;
  onNavigate?: (view: string, param?: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectTool,
  onSelectCategory,
  onSelectWorkflow,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { isFavorite } = useFavorites();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  // Filter items
  const matchedTools = INITIAL_TOOLS.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.slug.includes(q) ||
      t.tags.some((tag) => tag.toLowerCase().includes(q)) ||
      t.category.toLowerCase().includes(q)
  ).slice(0, 7);

  const matchedCategories = CATEGORIES.filter(
    (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
  ).slice(0, 3);

  const matchedWorkflows = INITIAL_WORKFLOWS.filter(
    (w) => w.title.toLowerCase().includes(q) || w.description.toLowerCase().includes(q)
  ).slice(0, 3);

  const allItems = [
    ...matchedTools.map((t) => ({ type: 'tool', data: t })),
    ...matchedCategories.map((c) => ({ type: 'category', data: c })),
    ...matchedWorkflows.map((w) => ({ type: 'workflow', data: w })),
  ];

  const handleSelect = (item: any) => {
    if (item.type === 'tool') {
      onSelectTool(item.data.slug);
    } else if (item.type === 'category') {
      if (onSelectCategory) {
        onSelectCategory(item.data.slug);
      } else if (onNavigate) {
        onNavigate('categories', item.data.slug);
      }
    } else if (item.type === 'workflow') {
      if (onSelectWorkflow) {
        onSelectWorkflow(item.data.id);
      } else if (onNavigate) {
        onNavigate('workflows');
      }
    }
    onClose();
  };

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, allItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + allItems.length) % Math.max(1, allItems.length));
    } else if (e.key === 'Enter' && allItems[selectedIndex]) {
      e.preventDefault();
      handleSelect(allItems[selectedIndex]);
    }
  };

  return (
    <div
      id="command-palette-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4 animate-in fade-in duration-150"
    >
      <div
        id="command-palette-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 gap-3">
          <Search className="w-5 h-5 text-indigo-500" />
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            placeholder="Search tools, categories, or workflows... (e.g. PDF, image compress, gpa)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={onInputKeyDown}
            className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 text-base focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-[11px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 rounded border border-slate-300 dark:border-slate-700">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60">
          {allItems.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              <p>No tools or workflows matching "{query}"</p>
              <p className="text-xs text-slate-400 mt-1">Try keywords like "compress", "qr", "format", or "calc"</p>
            </div>
          ) : (
            <div className="space-y-1">
              {matchedTools.length > 0 && (
                <div className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Tools ({matchedTools.length})
                </div>
              )}
              {matchedTools.map((tool, idx) => {
                const isSelected = selectedIndex === idx;
                return (
                  <div
                    key={tool.id}
                    onClick={() => handleSelect({ type: 'tool', data: tool })}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                        <ToolIcon name={tool.iconName} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold truncate">{tool.name}</p>
                          {isFavorite(tool.id) && (
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          )}
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-slate-500 capitalize">
                            {tool.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 truncate">{tool.description}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 opacity-40 shrink-0" />
                  </div>
                );
              })}

              {matchedCategories.length > 0 && (
                <div className="px-3 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Categories
                </div>
              )}
              {matchedCategories.map((cat, idx) => {
                const globalIdx = matchedTools.length + idx;
                const isSelected = selectedIndex === globalIdx;
                return (
                  <div
                    key={cat.id}
                    onClick={() => handleSelect({ type: 'category', data: cat })}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      <span className="text-sm font-medium">{cat.name}</span>
                      <span className="text-xs text-slate-400">({cat.toolCount} tools)</span>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                  </div>
                );
              })}

              {matchedWorkflows.length > 0 && (
                <div className="px-3 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Workflows
                </div>
              )}
              {matchedWorkflows.map((wf, idx) => {
                const globalIdx = matchedTools.length + matchedCategories.length + idx;
                const isSelected = selectedIndex === globalIdx;
                return (
                  <div
                    key={wf.id}
                    onClick={() => handleSelect({ type: 'workflow', data: wf })}
                    onMouseEnter={() => setSelectedIndex(globalIdx)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <WorkflowIcon className="w-4 h-4 text-cyan-400" />
                      <div>
                        <p className="text-sm font-medium">{wf.title}</p>
                        <p className="text-xs text-slate-400">{wf.nodes.length} connected tools</p>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 opacity-40" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-mono">↑</kbd>
              <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-mono ml-0.5">↓</kbd> navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-mono">↵</kbd> select
            </span>
          </div>
          <span className="text-[11px]">ToolVault Discovery Engine</span>
        </div>
      </div>
    </div>
  );
};
