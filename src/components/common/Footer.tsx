import React from 'react';
import { Sparkles, Shield, Lock, Zap, Download, Github, Heart } from 'lucide-react';
import { CATEGORIES } from '../../data/categoriesData';

interface FooterProps {
  onNavigate: (view: string, param?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer id="main-footer" className="w-full bg-white dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Col 1: Brand & Philosophy */}
          <div className="lg:col-span-2 space-y-3.5">
            <div
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 cursor-pointer inline-flex group"
            >
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">ToolVault</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
              "One place for everything you need to get done." Over 75 high-performance tools for creators, students, developers, and businesses with privacy-first client processing.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                All Systems Online
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <Lock className="w-3 h-3 text-slate-400" />
                Zero File Storage
              </span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Categories</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => onNavigate('categories', cat.slug)}
                    className="hover:text-slate-900 dark:hover:text-white transition-colors text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
              <li>
                <button
                  onClick={() => onNavigate('categories')}
                  className="text-indigo-600 dark:text-indigo-400 hover:underline transition-colors font-medium text-xs"
                >
                  View all categories →
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Platform */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Platform</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={() => onNavigate('tools')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Tools Directory
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('features')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Features
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('workflows')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Workflows
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('ai')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Vault AI Assistant
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('pricing')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Pricing Plans
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('dashboard')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Trust & Support */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-white mb-3">Company & Support</h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <button onClick={() => onNavigate('about')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  About Us
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('support')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Help Center
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('support', 'report')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Report Bug
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('support', 'feature')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Request Tool
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('privacy')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('terms')} className="hover:text-slate-900 dark:hover:text-white transition-colors">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('admin')} className="hover:text-slate-900 dark:hover:text-white transition-colors text-slate-400">
                  Admin Console
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Minimalist Status Bar from Clean Minimalism Design */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-4">
            <span>© 2026 ToolVault Inc.</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> All Systems Online
            </span>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <button onClick={() => onNavigate('privacy')} className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Privacy Policy
            </button>
            <button onClick={() => onNavigate('terms')} className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Terms of Service
            </button>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">Vault AI v2.4</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
