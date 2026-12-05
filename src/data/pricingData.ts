import { PricingPlan } from '../types';

export const INITIAL_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free Forever',
    tagline: '63 everyday, creator media & complete PDF browser utilities for students, creators, and daily work.',
    priceMonthly: 0,
    priceYearly: 0,
    savingsNote: 'No credit card required · 63 tools included',
    trialDays: 0,
    ctaLabel: 'Start Free',
    features: [
      'Access to 63 free client-side, media & full PDF suite tools',
      '15 free tool passes per day (resets every midnight)',
      'Image compress/resize & PDF merge included',
      'Smart offline search & Vault Assistant (10/day)',
      'Up to 2 saved custom workflows',
      'Local favorites & execution history',
      'Zero ads, zero watermarks, zero uploads'
    ],
    limits: {
      dailyExecutions: 15,
      maxFileSizeMb: 25,
      aiRequestsPerDay: 10,
      maxWorkflows: 2,
      batchProcessing: false,
      prioritySupport: false
    }
  },
  {
    id: 'pro',
    name: 'Pro Creator',
    tagline: 'Built for power users, freelancers, and creators handling large batches daily.',
    priceMonthly: 499,
    priceYearly: 4188,
    featured: true,
    badge: 'Best Value · Save 30%',
    savingsNote: '₹349/mo billed annually · Instant UPI unlock',
    trialDays: 0,
    ctaLabel: 'Unlock Pro via UPI QR',
    features: [
      'Full access to all 75+ tools (unlocks 12 special Pro tools)',
      '5,000 daily tool runs & batch queues up to 100 files',
      'Large PDF & media processing up to 500 MB',
      'Unlimited custom workflows & JSON recipe export',
      'Custom QR & barcode brand color presets',
      'One-click workspace backup & restore (JSON)',
      '30-day unconditional money-back guarantee'
    ],
    limits: {
      dailyExecutions: 5000,
      maxFileSizeMb: 500,
      aiRequestsPerDay: 500,
      maxWorkflows: 100,
      batchProcessing: true,
      prioritySupport: true
    }
  },
  {
    id: 'team',
    name: 'Team & Studio',
    tagline: 'Shared workspaces, 5 seats included, and compliance-ready audit exports.',
    priceMonthly: 1499,
    priceYearly: 12540,
    badge: 'Includes 5 Seats',
    savingsNote: '₹1,045/mo billed annually (₹209/seat)',
    trialDays: 0,
    ctaLabel: 'Unlock Team via UPI QR',
    features: [
      'Everything in Pro Creator',
      '5 team member seats included',
      'Shared team workflow template library',
      'Role-based access controls & Admin Console',
      'Exportable CSV & JSON audit logs',
      'White-label exports with zero ToolVault branding',
      'Priority onboarding & dedicated support SLA'
    ],
    limits: {
      dailyExecutions: 50000,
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
  { category: 'Core Utilities', feature: 'Included image, PDF, dev, student & finance tools', free: '63 free tools', pro: 'All 75+ (incl. 12 Pro tools)', team: 'All 75+ tools' },
  { category: 'Core Utilities', feature: 'Daily tool executions', free: '15 / day (resets midnight)', pro: '5,000+ / day (No fuel meter)', team: 'Unlimited' },
  { category: 'Core Utilities', feature: '100% browser-local privacy (zero server uploads)', free: true, pro: true, team: true },
  { category: 'Core Utilities', feature: 'Max file size per operation', free: '25 MB', pro: '500 MB', team: '2 GB' },
  { category: 'Core Utilities', feature: 'Batch file queue limit', free: '3 files', pro: '100 files', team: 'Unlimited' },
  { category: 'Automation', feature: 'Saved custom workflows', free: 'Up to 2', pro: 'Unlimited', team: 'Unlimited + Shared' },
  { category: 'Automation', feature: 'Smart Assistant & workflow synthesis', free: '10 / day', pro: 'Unlimited', team: 'Unlimited' },
  { category: 'Automation', feature: 'Export & import workflow JSON recipes', free: false, pro: true, team: true },
  { category: 'Workspace', feature: 'Full workspace backup & restore', free: false, pro: true, team: true },
  { category: 'Workspace', feature: 'Included team seats', free: '1 seat', pro: '1 seat', team: '5 seats included' },
  { category: 'Workspace', feature: 'Role-based permissions & audit log exports', free: false, pro: false, team: true },
  { category: 'Support', feature: 'Student Pro trial pass', free: 'Eligible (.edu / STUDENT100)', pro: '1 month free (STUDENT100)', team: '50% Off' },
  { category: 'Support', feature: 'Activation & guarantee', free: 'Free forever (63 tools)', pro: 'Instant UPI unlock · 30-day refund', team: 'Instant UPI unlock · SLA' }
];
