import React, { useState } from 'react';
import {
  Check,
  Minus,
  ShieldCheck,
  GraduationCap,
  Tag,
  ArrowRight,
  X,
  CheckCircle2,
  Clock,
  Lock
} from 'lucide-react';
import { INITIAL_PLANS, PRICING_COMPARISON_ROWS } from '../../data/pricingData';
import { useAuth } from '../../context/AuthContext';
import { PricingPlan } from '../../types';
import { UpiQrPaymentModal } from './UpiQrPaymentModal';
import confetti from 'canvas-confetti';

interface PricingPageProps {
  onPlanSelected?: (planId: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ onPlanSelected }) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const { user, updatePlan, activateStudentProMonth } = useAuth();
  const currentPlanId = user?.plan || 'free';

  // Promo code support
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountPct: number; label: string } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Plan activation modal
  const [checkoutPlan, setCheckoutPlan] = useState<PricingPlan | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [activatedMessage, setActivatedMessage] = useState<string | null>(null);

  // Student / Enterprise grant modal
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantType, setGrantType] = useState<'student' | 'enterprise'>('student');
  const [grantSubmitted, setGrantSubmitted] = useState(false);
  const [grantExpiresText, setGrantExpiresText] = useState('');
  const [grantError, setGrantError] = useState<string | null>(null);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    setPromoError(null);
    if (!code) return;

    if (code === 'VAULT30' || code === 'LAUNCH30') {
      setAppliedPromo({ code, discountPct: 30, label: '30% extra off your first billing cycle' });
    } else if (code === 'CREATOR20') {
      setAppliedPromo({ code, discountPct: 20, label: '20% Creator discount applied' });
    } else if (code === 'STUDENT100') {
      setBillingCycle('monthly');
      setAppliedPromo({ code, discountPct: 100, label: '100% off Pro Creator for 1 month only (Student Pass)' });
    } else {
      setPromoError('Invalid code. Try VAULT30, CREATOR20, or STUDENT100.');
    }
  };

  const getDiscountedPrice = (basePrice: number, planId: string) => {
    if (basePrice === 0) return 0;
    if (!appliedPromo) return basePrice;
    if (appliedPromo.code === 'STUDENT100' && (planId !== 'pro' || billingCycle !== 'monthly')) {
      return basePrice;
    }
    return Math.round(basePrice * (1 - appliedPromo.discountPct / 100));
  };

  const handleConfirmFreeOrZeroPlan = async (plan: PricingPlan) => {
    setCheckoutError(null);
    const planKey = (plan.id === 'pro' || plan.id === 'team' ? plan.id : 'free') as 'free' | 'pro' | 'team';
    try {
      if (planKey === 'pro' && appliedPromo?.code === 'STUDENT100') {
        const updated = await activateStudentProMonth(user?.email);
        const expiryStr = updated.planExpiresAt
          ? new Date(updated.planExpiresAt).toLocaleDateString()
          : '30 days';
        setCheckoutPlan(null);
        setActivatedMessage(`Student Pro activated free for 1 month (valid until ${expiryStr}).`);
      } else {
        await updatePlan(planKey);
        setCheckoutPlan(null);
        setActivatedMessage(
          planKey === 'free'
            ? 'Switched to Free Forever plan.'
            : `${plan.name} activated on your workspace.`
        );
      }
      confetti({ particleCount: 55, spread: 70 });
      onPlanSelected?.(planKey);
      setTimeout(() => setActivatedMessage(null), 6000);
    } catch (err: any) {
      setCheckoutError(err?.message || 'Unable to activate Student Pro pass.');
    }
  };

  const handleGrantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGrantError(null);
    if (!grantEmail.trim()) return;
    try {
      if (grantType === 'student') {
        const updated = await activateStudentProMonth(grantEmail);
        setGrantExpiresText(
          updated.planExpiresAt
            ? new Date(updated.planExpiresAt).toLocaleDateString()
            : '30 days from today'
        );
      }
      setGrantSubmitted(true);
      confetti({ particleCount: 45, spread: 60 });
    } catch (err: any) {
      setGrantError(err?.message || 'Unable to activate 1-month Student Pro grant.');
    }
  };

  return (
    <div id="pricing-page-view" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Simple, Transparent Pricing
        </p>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight text-balance">
          All 83+ tools free. Upgrade only when you need unlimited scale.
        </h1>

        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
          Use every single PDF, media, image, dev, student &amp; finance tool free with <strong>100 passes every day</strong>. Need unlimited daily runs, 500 MB large files, 100-file batch ZIP exports, and an ad-free studio? Unlock Pro via PhonePe / UPI QR in 10 seconds.
        </p>

        {/* Billing Toggle + Promo Input */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-5">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 ${
                billingCycle === 'yearly'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Annual Billing</span>
              <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                Save 30%
              </span>
            </button>
          </div>

          <form onSubmit={handleApplyPromo} className="flex items-center gap-2">
            <div className="relative">
              <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="Promo code (e.g. VAULT30)"
                className="pl-8 pr-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 w-48"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
            >
              Apply
            </button>
          </form>
        </div>

        {promoError && (
          <p className="text-xs text-rose-500 font-medium">{promoError}</p>
        )}

        {appliedPromo && (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Code <strong>{appliedPromo.code}</strong> active: {appliedPromo.label}
            </span>
            <button
              type="button"
              onClick={() => {
                setAppliedPromo(null);
                setPromoInput('');
              }}
              className="ml-1 text-emerald-600 hover:text-emerald-800 dark:hover:text-white"
              aria-label="Remove promo code"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Confirmation Toast Banner */}
      {activatedMessage && (
        <div className="max-w-2xl mx-auto p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <div className="flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>{activatedMessage}</span>
          </div>
          <button onClick={() => setActivatedMessage(null)} className="text-emerald-600 hover:text-emerald-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Offer Highlights Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-slate-200 dark:border-slate-800 py-5 text-xs">
        <div className="flex items-center gap-3">
          <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Instant UPI QR Unlock</p>
            <p className="text-slate-500 dark:text-slate-400">Scan via PhonePe, GPay, or Paytm &amp; confirm UTR to unlock.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">30-Day Money-Back Guarantee</p>
            <p className="text-slate-500 dark:text-slate-400">Full refund anytime within 30 days, no questions asked.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <GraduationCap className="w-4 h-4 text-amber-500 shrink-0" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Students Get Pro Free for 1 Month</p>
            <p className="text-slate-500 dark:text-slate-400">Apply code <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">STUDENT100</span> for 1 free month of Pro Creator.</p>
          </div>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {INITIAL_PLANS.map((plan) => {
          const isCurrent = currentPlanId === plan.id;
          const rawPrice = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
          const finalPrice = getDiscountedPrice(rawPrice, plan.id);
          const perMonthEquivalent = billingCycle === 'yearly' && finalPrice > 0
            ? Math.round(finalPrice / 12).toLocaleString('en-IN')
            : null;
          const hasDiscount = finalPrice < rawPrice;

          return (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-7 flex flex-col justify-between transition-all ${
                plan.featured
                  ? 'bg-slate-900 dark:bg-slate-900 text-white border-2 border-indigo-500 shadow-xl'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
              }`}
            >
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold">{plan.name}</h3>
                    {plan.badge && (
                      <span className={`text-[11px] font-semibold ${
                        plan.featured ? 'text-indigo-300' : 'text-indigo-600 dark:text-indigo-400'
                      }`}>
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className={`text-xs leading-relaxed ${plan.featured ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {plan.tagline}
                  </p>
                </div>

                {/* Price Block */}
                <div className="pt-1 space-y-1">
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-4xl font-extrabold tracking-tight">
                      ₹{finalPrice.toLocaleString('en-IN')}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm line-through text-slate-400">₹{rawPrice.toLocaleString('en-IN')}</span>
                    )}
                    <span className={`text-xs ${plan.featured ? 'text-slate-400' : 'text-slate-500'}`}>
                      {rawPrice === 0
                        ? 'forever'
                        : appliedPromo?.code === 'STUDENT100' && plan.id === 'pro' && billingCycle === 'monthly'
                        ? '/ 1st month only'
                        : billingCycle === 'yearly'
                        ? '/ year'
                        : '/ month'}
                    </span>
                  </div>

                  <p className={`text-xs tabular-nums ${plan.featured ? 'text-emerald-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {appliedPromo?.code === 'STUDENT100' && plan.id === 'pro'
                      ? billingCycle === 'monthly'
                        ? 'Free for 1 month (30 days) · ₹499/mo or UPI QR after'
                        : 'Switch to Monthly billing to apply 1-month STUDENT100 pass'
                      : perMonthEquivalent
                      ? `₹${perMonthEquivalent}/mo billed annually · Instant UPI unlock`
                      : plan.savingsNote}
                  </p>
                </div>

                <div className={`pt-5 border-t space-y-3 ${plan.featured ? 'border-slate-800' : 'border-slate-100 dark:border-slate-800'}`}>
                  <p className={`text-xs font-semibold ${plan.featured ? 'text-slate-400' : 'text-slate-500'}`}>
                    Included in {plan.name}
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span className={plan.featured ? 'text-slate-200' : 'text-slate-700 dark:text-slate-300'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutError(null);
                    setCheckoutPlan(plan);
                  }}
                  disabled={isCurrent}
                  className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                    isCurrent
                      ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 cursor-default'
                      : plan.featured
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
                      : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90'
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Active Plan</span>
                    </>
                  ) : (
                    <>
                      <span>{plan.ctaLabel || `Choose ${plan.name}`}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full Feature Comparison Table */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Compare Plans Side by Side
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Every plan runs tools directly in your browser with zero file retention.
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Promo code <strong className="font-mono text-indigo-500">VAULT30</strong> saves an extra 30%
          </span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <th className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-300">Feature</th>
                <th className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-300 text-center">Free</th>
                <th className="py-3.5 px-5 font-bold text-indigo-600 dark:text-indigo-400 text-center">Pro Creator</th>
                <th className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-300 text-center">Team & Studio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
              {PRICING_COMPARISON_ROWS.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-3 px-5 text-slate-700 dark:text-slate-200 font-medium">
                    <span className="text-[11px] text-slate-400 mr-2">{row.category} ·</span>
                    {row.feature}
                  </td>
                  {(['free', 'pro', 'team'] as const).map((col) => {
                    const val = row[col];
                    return (
                      <td key={col} className="py-3 px-5 text-center">
                        {typeof val === 'boolean' ? (
                          val ? (
                            <Check className="w-4 h-4 text-emerald-500 mx-auto" />
                          ) : (
                            <Minus className="w-4 h-4 text-slate-300 dark:text-slate-700 mx-auto" />
                          )
                        ) : (
                          <span className={`text-xs font-semibold ${col === 'pro' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-300'}`}>
                            {val}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Education & Enterprise Grant Banner */}
      <div className="p-7 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center sm:text-left">
          <h4 className="text-base font-bold text-slate-900 dark:text-white">
            Student, Educator, or Enterprise Team?
          </h4>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Verified students and teachers receive <strong>Pro Creator free for 1 month</strong> with code <span className="font-mono font-semibold">STUDENT100</span>. Organizations can also request self-hosted deployment packages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setGrantSubmitted(false);
            setGrantError(null);
            setGrantModalOpen(true);
          }}
          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0 transition-colors"
        >
          Claim 1-Month Student / Team Offer
        </button>
      </div>

      {/* Plan Activation / UPI QR Payment Modal */}
      {checkoutPlan && (() => {
        const rawCheckoutAmount = billingCycle === 'yearly' ? checkoutPlan.priceYearly : checkoutPlan.priceMonthly;
        const payableAmount = getDiscountedPrice(rawCheckoutAmount, checkoutPlan.id);

        if (checkoutPlan.id !== 'free' && payableAmount > 0) {
          return (
            <UpiQrPaymentModal
              plan={checkoutPlan}
              initialBillingCycle={billingCycle}
              appliedPromo={appliedPromo}
              onClose={() => setCheckoutPlan(null)}
              onUnlocked={(planId, record) => {
                setActivatedMessage(
                  `Payment confirmed (UTR: ${record.utrNumber}). ${checkoutPlan.name} is now unlocked!`
                );
                onPlanSelected?.(planId);
                setTimeout(() => setActivatedMessage(null), 6000);
              }}
            />
          );
        }

        return (
          <div
            onClick={() => setCheckoutPlan(null)}
            className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Activate {checkoutPlan.name}
                </h3>
                <button
                  onClick={() => setCheckoutPlan(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Selected Plan</span>
                  <span className="font-bold text-slate-900 dark:text-white">{checkoutPlan.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Billing Cycle</span>
                  <span className="font-semibold text-slate-900 dark:text-white capitalize">{billingCycle}</span>
                </div>
                {appliedPromo && (
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Promo ({appliedPromo.code})</span>
                    <span className="font-semibold">-{appliedPromo.discountPct}%</span>
                  </div>
                )}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-sm font-bold text-slate-900 dark:text-white">
                  <span>Total Due Today</span>
                  <span>₹{payableAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  {appliedPromo?.code === 'STUDENT100' && checkoutPlan.id === 'pro'
                    ? 'Valid for 1 month (30 days) only — automatically reverts to Free afterwards unless upgraded.'
                    : 'Applies immediately to your local workspace.'}
                </span>
              </p>

              {checkoutError && (
                <p className="text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                  {checkoutError}
                </p>
              )}

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCheckoutPlan(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmFreeOrZeroPlan(checkoutPlan)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  Confirm & Activate
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Student & Enterprise Grant Modal */}
      {grantModalOpen && (
        <div
          onClick={() => setGrantModalOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Student & Enterprise Offer Desk
              </h3>
              <button
                onClick={() => setGrantModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {grantSubmitted ? (
              <div className="py-4 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  {grantType === 'student' ? '1-Month Student Pro Activated!' : 'Enterprise Request Logged'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {grantType === 'student'
                    ? `Your workspace for ${grantEmail} has full Pro Creator access free for 1 month (until ${grantExpiresText}).`
                    : `We saved your inquiry for ${grantEmail} locally. Use Team & Studio anytime with instant UPI activation.`}
                </p>
                <button
                  type="button"
                  onClick={() => setGrantModalOpen(false)}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleGrantSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setGrantType('student')}
                    className={`py-2 rounded-lg text-xs font-semibold ${
                      grantType === 'student'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Student (1 Month Free)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantType('enterprise')}
                    className={`py-2 rounded-lg text-xs font-semibold ${
                      grantType === 'enterprise'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Enterprise Inquiry
                  </button>
                </div>

                <div>
                  <label htmlFor="grant-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {grantType === 'student' ? 'University / School Email' : 'Work Email'}
                  </label>
                  <input
                    id="grant-email"
                    type="email"
                    required
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    placeholder={grantType === 'student' ? 'alex@university.edu' : 'ops@company.com'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                  />
                </div>

                {grantType === 'student' && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Code <strong>STUDENT100</strong> unlocks Pro Creator free for <strong>1 month (30 days) only</strong> per workspace.
                  </p>
                )}

                {grantError && (
                  <p className="text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
                    {grantError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  {grantType === 'student' ? 'Activate 1-Month Free Student Pro' : 'Submit Enterprise Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
