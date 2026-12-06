import React from 'react';
import {
  Flame,
  Gauge,
  Sparkles,
  QrCode,
  Zap,
  ShieldCheck,
  Infinity as InfinityIcon,
  Clock,
  Crown,
  ArrowRight,
} from 'lucide-react';
import { DailyFreeUsage } from '../../services/api';

interface FreeFuelMeterBannerProps {
  usage: DailyFreeUsage;
  toolName: string;
  onUpgradeClick: () => void;
}

export const FreeFuelMeterBanner: React.FC<FreeFuelMeterBannerProps> = ({
  usage,
  toolName,
  onUpgradeClick,
}) => {
  const { used, limit, remaining } = usage;
  const pct = limit > 0 ? Math.max(0, Math.min(100, Math.round((remaining / limit) * 100))) : 0;

  let statusTitle = `Full Tank · ${remaining} of ${limit} Free Passes Left Today`;
  let statusCopy = `All 83+ tools are free to use in your browser. Zero uploads, zero servers.`;
  let accentClass =
    'border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20';
  let barFilledClass = 'bg-emerald-500';
  let badgeClass = 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';

  if (remaining <= 5) {
    statusTitle = `Running Low · Last ${remaining} Free Pass${remaining === 1 ? '' : 'es'} Left Today`;
    statusCopy = `Almost at today’s 100-pass mark for ${toolName}. Upgrade to Pro for unlimited daily runs & 500 MB files.`;
    accentClass =
      'border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25';
    barFilledClass = 'bg-rose-500';
    badgeClass = 'bg-rose-500/15 text-rose-700 dark:text-rose-300';
  } else if (remaining <= 25) {
    statusTitle = `Cruising Mode · ${remaining} of ${limit} Free Passes Left`;
    statusCopy = `You’ve used ${used} pass${used === 1 ? '' : 'es'} today. Go Pro anytime for unlimited runs & 100-file batches.`;
    accentClass =
      'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20';
    barFilledClass = 'bg-amber-500';
    badgeClass = 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
  }

  return (
    <div
      id="free-fuel-meter-banner"
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${accentClass}`}
    >
      <div className="space-y-2 flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${badgeClass}`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>{statusTitle}</span>
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Resets daily at midnight
          </span>
        </div>

        {/* Smooth 100-Pass Progress Bar */}
        <div
          className="h-2 w-full max-w-md rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={remaining}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-label={`${remaining} of ${limit} free passes remaining`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${barFilledClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {statusCopy}
        </p>
      </div>

      <button
        type="button"
        onClick={onUpgradeClick}
        className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 transition-all shadow-sm"
      >
        <Crown className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
        <span>Go Unlimited · ₹349/mo*</span>
      </button>
    </div>
  );
};

interface FreeLimitPaywallProps {
  toolName: string;
  usage: DailyFreeUsage;
  onUnlockUpi: () => void;
  onViewPricing?: () => void;
}

export const FreeLimitPaywall: React.FC<FreeLimitPaywallProps> = ({
  toolName,
  usage,
  onUnlockUpi,
  onViewPricing,
}) => {
  return (
    <div
      id="free-limit-paywall"
      className="relative overflow-hidden rounded-3xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-7 sm:p-10 shadow-2xl"
    >
      {/* Subtle Decorative Glow */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative z-10 max-w-3xl mx-auto space-y-7">
        {/* Eyebrow */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 tabular-nums">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span>Daily Free Tank Empty · {usage.used} / {usage.limit} Passes Used</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-slate-200">
            <Clock className="w-3 h-3 text-indigo-300" />
            <span>Next 100 free passes tomorrow at 12:00 AM</span>
          </span>
        </div>

        {/* Story-Driven Copy */}
        <div className="text-center space-y-3">
          <h3 className="text-2xl sm:text-4xl font-black tracking-tight text-balance leading-tight">
            Power User Detected! You Burned Through All {usage.limit} Daily Passes.
          </h3>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
            You ran <strong className="text-white">{toolName}</strong> and the rest of our 83+ free tools hard today. Unlock <strong className="text-white">Pro Creator</strong> for unlimited daily runs, 500 MB file support, 100-file batch queues, and an ad-free studio.
          </p>
        </div>

        {/* 3 Distinct Perk Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 flex items-center justify-center">
              <InfinityIcon className="w-4 h-4" />
            </div>
            <p className="text-xs font-bold text-white">Unlimited Daily Runs</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Remove the 100/day pass meter completely—run every PDF, media, dev & finance tool up to 10,000+ times daily.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <p className="text-xs font-bold text-white">Ad-Free + Custom Branding</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Clean zero-ad workspace with custom QR colors, brand watermark presets, and 1-click JSON backups.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <p className="text-xs font-bold text-white">500 MB & 100-File Batches</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Upgrade from 25 MB / 3-file queues to massive 500 MB files and 100-file ZIP batch exports.
            </p>
          </div>
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onUnlockUpi}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 text-white shadow-lg shadow-indigo-500/30 inline-flex items-center justify-center gap-2 transition-all"
          >
            <QrCode className="w-4 h-4" />
            <span>Pay via PhonePe / UPI QR &amp; Go Unlimited (₹349/mo*)</span>
          </button>

          {onViewPricing && (
            <button
              type="button"
              onClick={onViewPricing}
              className="w-full sm:w-auto px-5 py-3.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-slate-100 border border-white/15 inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <span>Compare Plans &amp; Student Grants</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <p className="text-center text-[11px] text-slate-400 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" />
            Unlocks in 10 seconds with UPI UTR verification
          </span>
          <span>·</span>
          <span>*₹4,188 billed yearly (Save 30%) or ₹499/month · Code <strong className="font-mono text-indigo-300">VAULT30</strong> for extra 30% off</span>
        </p>
      </div>
    </div>
  );
};
