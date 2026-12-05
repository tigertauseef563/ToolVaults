import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Clock,
  Heart,
  Zap,
  HardDrive,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Sparkles,
  Shield,
  Workflow as WorkflowIcon,
  Star
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { api } from '../../services/api';
import { HistoryItem, Tool } from '../../types';
import { INITIAL_TOOLS } from '../../data/toolsData';
import { ToolIcon } from '../common/ToolIcon';
import confetti from 'canvas-confetti';

interface UserDashboardProps {
  initialTab?: 'history' | 'favorites' | 'account';
  onOpenTool: (slug: string) => void;
  onNavigate: (view: string) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({ initialTab = 'history', onOpenTool, onNavigate }) => {
  const { user, loading } = useAuth();
  const { favorites, removeFavorite } = useFavorites();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [workflowCount, setWorkflowCount] = useState<number>(3);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [activeTab, setActiveTab] = useState<'history' | 'favorites' | 'account'>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const [histData, wfData] = await Promise.all([api.getHistory(), api.getWorkflows()]);
      setHistory(Array.isArray(histData) ? histData : []);
      setWorkflowCount(Array.isArray(wfData) ? wfData.length : 0);
    } catch {
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const favoriteTools = (INITIAL_TOOLS || []).filter((t) => (favorites || []).includes(t.id));

  const handleClearHistory = async () => {
    await api.clearHistory();
    setHistory([]);
  };

  if (loading) {
    return (
      <div id="user-dashboard-loading" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Loading your profile & workspace...</p>
      </div>
    );
  }

  const currentUser = user || {
    id: 'user-demo',
    name: 'Guest Explorer',
    email: 'guest@toolvault.io',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    role: 'user',
    plan: 'free' as const,
  };

  const userAvatar = currentUser.avatar || currentUser.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

  return (
    <div id="user-dashboard-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* User Header Profile Card */}
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 rounded-3xl border border-indigo-500/20 p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={userAvatar}
            alt={currentUser.name}
            className="w-16 h-16 rounded-2xl border-2 border-indigo-400/50 shadow-md object-cover"
          />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-extrabold tracking-tight">{currentUser.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-500/30 text-indigo-300 border border-indigo-500/40">
                {currentUser.plan} Plan
              </span>
              {user?.plan === 'pro' && user?.planSource === 'student_promo' && user?.planExpiresAt && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Student 1-Month Pass · Expires {new Date(user.planExpiresAt).toLocaleDateString()}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{currentUser.email}</p>
          </div>
        </div>

        {/* Account Action */}
        <div className="flex items-center gap-2">
          {!user ? (
            <button
              onClick={() => onNavigate('login')}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-colors"
            >
              Sign In / Create Account
            </button>
          ) : (
            <button
              onClick={() => onNavigate('pricing')}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-800/90 hover:bg-slate-700 text-white border border-slate-700 transition-colors"
            >
              Manage Plan
            </button>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Tools Executed</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 tabular-nums">
            <Zap className="w-5 h-5 text-amber-500" />
            <span>{history.length}</span>
          </div>
          <span className="text-[11px] text-emerald-500 font-medium">Saved locally in browser</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Active Plan</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 capitalize">
            <HardDrive className="w-5 h-5 text-indigo-500" />
            <span>{currentUser.plan}</span>
          </div>
          <span className="text-[11px] text-indigo-500 font-medium">
            {user?.plan === 'pro' && user?.planSource === 'student_promo' && user?.planExpiresAt
              ? `1-Month Student Pass · ends ${new Date(user.planExpiresAt).toLocaleDateString()}`
              : 'Zero cloud storage needed'}
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Workflows Saved</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 tabular-nums">
            <WorkflowIcon className="w-5 h-5 text-cyan-500" />
            <span>{workflowCount} Pipelines</span>
          </div>
          <span className="text-[11px] text-cyan-500 font-medium">Local automation ready</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Saved Favorites</span>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 tabular-nums">
            <Heart className="w-5 h-5 text-rose-500" />
            <span>{favorites.length} Tools</span>
          </div>
          <span className="text-[11px] text-rose-500 font-medium">Quick access pinned</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'history'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Execution History ({history.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('favorites')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'favorites'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>My Favorites ({favorites.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'account'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Account & Preferences</span>
        </button>
      </div>

      {/* 1. History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Utility Runs
            </h3>
            {history.length > 0 && (
              <button
                onClick={handleClearHistory}
                className="text-xs text-rose-500 hover:underline flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear History
              </button>
            )}
          </div>

          {history.length > 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 shrink-0">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{item.toolName}</p>
                      <p className="text-xs text-slate-400">{item.details}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <span className="text-xs text-slate-400">
                      {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <button
                      onClick={() => onOpenTool(item.toolSlug)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 flex items-center gap-1"
                    >
                      <span>Rerun</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <Clock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No History Logged Yet</p>
              <p className="text-xs text-slate-400">Run any tool from the catalog and your session outputs will appear here.</p>
            </div>
          )}
        </div>
      )}

      {/* 2. Favorites Tab */}
      {activeTab === 'favorites' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Pinned Favorite Tools</h3>
          </div>

          {favoriteTools.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteTools.map((t) => (
                <div
                  key={t.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600 mb-3">
                      <ToolIcon name={t.iconName} className="w-5 h-5" />
                    </div>
                    <button
                      onClick={() => removeFavorite(t.id)}
                      className="text-rose-500 hover:text-rose-600 p-1"
                      title="Remove from favorites"
                    >
                      <Heart className="w-4 h-4 fill-rose-500" />
                    </button>
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</h4>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">{t.description}</p>
                  </div>

                  <button
                    onClick={() => onOpenTool(t.slug)}
                    className="mt-4 w-full py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center justify-center gap-1.5"
                  >
                    <span>Open Tool</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <Heart className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No Favorite Tools Saved</p>
              <p className="text-xs text-slate-400">Click the heart icon on any tool card or detail page to bookmark it.</p>
            </div>
          )}
        </div>
      )}

      {/* 3. Account Tab */}
      {activeTab === 'account' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 max-w-2xl">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Account Preferences</h3>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Display Name</label>
              <input
                type="text"
                readOnly
                value={currentUser.name}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-slate-500 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                readOnly
                value={currentUser.email}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-900 dark:text-white">Active Subscription Plan</p>
                <p className="text-slate-400">Current tier: {currentUser.plan.toUpperCase()}</p>
              </div>
              <button
                onClick={() => onNavigate('pricing')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500"
              >
                Upgrade Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
