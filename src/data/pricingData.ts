import { PricingPlan } from '../types';

export const INITIAL_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free Forever',
    tagline: 'Every single one of our 83+ PDF, media, image, dev, student & finance tools—with 100 free passes every day.',
    priceMonthly: 0,
    priceYearly: 0,
    savingsNote: 'No card or sign-up required · All 83+ tools open',
    trialDays: 0,
    ctaLabel: 'Start Using Free',
    features: [
      'Full access to all 83+ PDF, media, dev, student & finance tools',
      '100 free tool passes every day (resets automatically at midnight)',
      'Process files up to 25 MB & 3 files per batch',
      '25 Smart Vault AI searches per day & up to 3 saved workflows',
      '100% browser-local execution — zero file uploads to servers',
      'Local favorites, custom flashcard decks & execution history'
    ],
    limits: {
      dailyExecutions: 100,
      maxFileSizeMb: 25,
      aiRequestsPerDay: 25,
      maxWorkflows: 3,
      batchProcessing: false,
      prioritySupport: false
    }
  },
  {
    id: 'pro',
    name: 'Pro Creator',
    tagline: 'Built for heavy daily creators, engineers, and freelancers needing unlimited passes, 500 MB files & 100-file batches.',
    priceMonthly: 499,
    priceYearly: 4188,
    featured: true,
    badge: 'Unlimited Scale · Save 30%',
    savingsNote: '₹349/mo billed annually · Instant UPI unlock',
    trialDays: 0,
    ctaLabel: 'Go Unlimited via UPI QR',
    features: [
      'Unlimited daily runs across all 83+ tools (removes 100/day cap)',
      '20x larger file cap: process PDFs, video & audio up to 500 MB',
      'High-speed batch engine: up to 100 files + 1-click ZIP export',
      'Unlimited saved workflows, JSON recipe exports & Vault AI (500/day)',
      'Custom brand presets for PDF Invoices, Watermarks, QR & Barcodes',
      'Clean ad-free workspace + 1-click workspace JSON backup & restore',
      '30-day unconditional money-back guarantee'
    ],
    limits: {
      dailyExecutions: 10000,
      maxFileSizeMb: 500,
      aiRequestsPerDay: 500,
      maxWorkflows: 200,
      batchProcessing: true,
      prioritySupport: true
    }
  },
  {
    id: 'team',
    name: 'Team & Studio',
    tagline: 'Shared team workflows, 5 seats included, 2 GB mega-files, white-label exports, and audit logs.',
    priceMonthly: 1499,
    priceYearly: 12540,
    badge: 'Includes 5 Seats',
    savingsNote: '₹1,045/mo billed annually (₹209/seat)',
    trialDays: 0,
    ctaLabel: 'Unlock Team via UPI QR',
    features: [
      'Everything in Pro Creator with zero daily caps across 5 seats',
      'Massive 2 GB local file support & unlimited multi-file batch queues',
      'Shared team workflow template library & reusable presets',
      'Role-based access controls (RBAC) & Admin Console',
      'Exportable CSV & JSON compliance audit logs',
      'White-label PDF & Invoice exports with zero ToolVault branding',
      'Priority onboarding & dedicated support SLA'
    ],
    limits: {
      dailyExecutions: 100000,
      maxFileSizeMb: 2000,
      aiRequestsPerDay: 5000,
      maxWorkflows: 500,
      batchProcessing: true,
      prioritySupport: true
    }
  }
];

export interface PricingComparisonRow {
  feature: string;
  category: string;
  free: string | boolean;
  pro: string | boolean;
  team: string | boolean;
}

export const PRICING_COMPARISON_ROWS: PricingComparisonRow[] = [
  { category: 'Tool Access', feature: 'Complete catalog of 83+ PDF, Media, Dev, Student & Finance tools', free: 'All 83+ tools', pro: 'All 83+ tools', team: 'All 83+ tools' },
  { category: 'Quota & Speed', feature: 'Daily tool execution passes', free: '100 / day (resets midnight)', pro: 'Unlimited (10,000+ / day)', team: 'Unlimited (No caps)' },
  { category: 'Quota & Speed', feature: 'Max single file size in browser memory', free: '25 MB', pro: '500 MB (20x bigger)', team: '2 GB' },
  { category: 'Quota & Speed', feature: 'Batch queue & 1-click ZIP export', free: 'Up to 3 files', pro: 'Up to 100 files + ZIP', team: 'Unlimited batch folders' },
  { category: 'Privacy', feature: '100% browser-local RAM execution (zero server uploads)', free: true, pro: true, team: true },
  { category: 'Experience', feature: 'Clean ad-free workspace', free: 'Ad-supported', pro: '100% Ad-free', team: '100% Ad-free' },
  { category: 'Automation', feature: 'Saved custom workflows', free: 'Up to 3', pro: 'Unlimited', team: 'Unlimited + Shared Library' },
  { category: 'Automation', feature: 'Vault AI smart discovery & workflow synthesis', free: '25 / day', pro: '500 / day', team: '5,000 / day' },
  { category: 'Automation', feature: 'Export & import workflow JSON recipes', free: false, pro: true, team: true },
  { category: 'Branding', feature: 'Custom brand presets (Invoices, Watermarks, QR colors)', free: false, pro: true, team: 'White-label + Presets' },
  { category: 'Workspace', feature: 'Full JSON workspace backup & restore', free: false, pro: true, team: true },
  { category: 'Workspace', feature: 'Included team seats & RBAC audit log exports', free: '1 seat', pro: '1 seat', team: '5 seats + CSV/JSON logs' },
  { category: 'Support', feature: 'Student trial & guarantee', free: '100/day free forever', pro: '1 mo STUDENT100 · 30-day refund', team: 'Priority SLA · UPI unlock' }
];
