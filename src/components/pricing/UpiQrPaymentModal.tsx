import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Smartphone,
  QrCode,
  ArrowRight,
  AlertCircle,
  Lock,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import QRCode from 'qrcode';
import confetti from 'canvas-confetti';
import { PricingPlan, UpiPaymentRecord } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

interface UpiQrPaymentModalProps {
  plan: PricingPlan;
  initialBillingCycle: 'monthly' | 'yearly';
  appliedPromo?: { code: string; discountPct: number; label: string } | null;
  onClose: () => void;
  onUnlocked: (planId: 'pro' | 'team', record: UpiPaymentRecord) => void;
}

const UPI_ID = '7310359369@ybl';
const PAYEE_NAME = 'Tauseef Ansari';

// Official PhonePe / UPI QR images provided by the owner
const OFFICIAL_QR_IMAGES: Record<'pro' | 'team', string> = {
  pro: '/assets/aistudio/tauseef-ansari-qr_5129697a.png',
  team: '/assets/aistudio/tauseef-ansari-qr__1__f083422c.png',
};

export const UpiQrPaymentModal: React.FC<UpiQrPaymentModalProps> = ({
  plan,
  initialBillingCycle,
  appliedPromo = null,
  onClose,
  onUnlocked,
}) => {
  const { user, updatePlan } = useAuth();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>(initialBillingCycle);
  const [qrMode, setQrMode] = useState<'auto' | 'official'>('auto');
  const [dynamicQrDataUrl, setDynamicQrDataUrl] = useState<string>('');

  // Payer confirmation fields
  const [utrNumber, setUtrNumber] = useState('');
  const [payerEmail, setPayerEmail] = useState(user?.email || '');
  const [confirmedPaid, setConfirmedPaid] = useState(false);

  // State
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<UpiPaymentRecord | null>(null);

  const planKey: 'pro' | 'team' = plan.id === 'team' ? 'team' : 'pro';
  const basePrice = billingCycle === 'yearly' ? plan.priceYearly : plan.priceMonthly;
  const finalAmount =
    appliedPromo &&
    !(appliedPromo.code === 'STUDENT100' && (planKey !== 'pro' || billingCycle !== 'monthly'))
      ? Math.round(basePrice * (1 - appliedPromo.discountPct / 100))
      : basePrice;

  // Matches the owner's uploaded fixed-amount QR cards exactly when annual & no discount
  const matchesOfficialCard =
    billingCycle === 'yearly' &&
    ((planKey === 'pro' && finalAmount === 4188) || (planKey === 'team' && finalAmount === 12540));

  const showOfficialImage = qrMode === 'official' || matchesOfficialCard;
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${finalAmount}&cu=INR&tn=${encodeURIComponent(`ToolVault ${plan.name} (${billingCycle})`)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiDeepLink, {
      width: 280,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDynamicQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [upiDeepLink]);

  const handleCopyUpi = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    }
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!confirmedPaid) {
      setErrorMsg('Please confirm that you have completed the UPI payment.');
      return;
    }

    setSubmitting(true);
    try {
      // Short verification delay for confirmation feedback
      await new Promise((r) => setTimeout(r, 650));

      const record = await api.recordUpiPayment({
        planId: planKey,
        planName: plan.name,
        billingCycle,
        amount: finalAmount,
        promoCode: appliedPromo?.code,
        utrNumber,
        payerName: user?.name || 'ToolVault Member',
        payerEmail: payerEmail || user?.email || 'member@toolvault.io',
        upiId: UPI_ID,
      });

      await updatePlan(planKey);
      setReceipt(record);
      confetti({ particleCount: 70, spread: 80 });
      onUnlocked(planKey, record);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not confirm payment. Check your UTR ID.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      id="upi-payment-modal-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        id="upi-payment-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
              <QrCode className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold leading-tight">
                {receipt ? 'Payment Confirmed & Unlocked' : `Unlock ${plan.name} via UPI QR`}
              </h3>
              <p className="text-[11px] text-slate-400">
                Payee: {PAYEE_NAME} &middot; {UPI_ID}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close payment modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Receipt / Unlocked View */}
        {receipt ? (
          <div className="p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                Paid Version Unlocked
              </span>
              <h4 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Welcome to {receipt.planName}!
              </h4>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                All 83+ client-side tools, batch queues, and Pro features are now unlocked on your workspace.
              </p>
            </div>

            <div className="max-w-sm mx-auto p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2.5 text-left tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt ID</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{receipt.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">UPI UTR Ref</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{receipt.utrNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  ₹{receipt.amount.toLocaleString('en-IN')} ({receipt.billingCycle})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Paid To</span>
                <span className="font-semibold text-slate-900 dark:text-white">{receipt.upiId}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 inline-flex items-center gap-2 transition-colors"
            >
              <span>Start Using All 83+ Tools</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          /* QR Payment + Confirmation Form */
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left Column: QR Card */}
            <div className="md:col-span-5 bg-slate-50 dark:bg-slate-950/70 p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 space-y-4">
              <div className="w-full space-y-3 text-center">
                {/* Billing Switcher */}
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setBillingCycle('yearly')}
                    className={`py-1.5 rounded-lg transition-colors ${
                      billingCycle === 'yearly'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Yearly (Save 30%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingCycle('monthly')}
                    className={`py-1.5 rounded-lg transition-colors ${
                      billingCycle === 'monthly'
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    Monthly
                  </button>
                </div>

                {/* QR Image Container */}
                <div className="bg-white rounded-2xl p-2.5 border border-slate-200 shadow-sm mx-auto max-w-[240px]">
                  {showOfficialImage ? (
                    <img
                      src={OFFICIAL_QR_IMAGES[planKey]}
                      alt={`${PAYEE_NAME} UPI QR Code for ${plan.name}`}
                      className="w-full h-auto rounded-xl object-contain"
                    />
                  ) : (
                    <div className="p-3 space-y-2 text-center">
                      <p className="text-xs font-extrabold text-slate-900">{PAYEE_NAME}</p>
                      {dynamicQrDataUrl ? (
                        <img
                          src={dynamicQrDataUrl}
                          alt={`Pay ₹${finalAmount} to ${UPI_ID}`}
                          className="w-44 h-44 mx-auto rounded-lg"
                        />
                      ) : (
                        <div className="w-44 h-44 mx-auto bg-slate-100 rounded-lg animate-pulse" />
                      )}
                      <p className="text-lg font-black text-orange-600 tabular-nums">
                        ₹{finalAmount.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] font-mono font-semibold text-slate-700">{UPI_ID}</p>
                    </div>
                  )}
                </div>

                {!matchesOfficialCard && (
                  <button
                    type="button"
                    onClick={() => setQrMode(qrMode === 'auto' ? 'official' : 'auto')}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {qrMode === 'auto' ? 'Show Official PhonePe QR Card' : `Show Exact ₹${finalAmount.toLocaleString('en-IN')} QR`}
                  </button>
                )}
              </div>

              {/* Copy UPI ID + Deep Link */}
              <div className="w-full space-y-2">
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200 truncate">
                    {UPI_ID}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-1 shrink-0 ml-2"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <a
                  href={upiDeepLink}
                  className="w-full py-2 px-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Open PhonePe / GPay / Paytm</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </a>
              </div>
            </div>

            {/* Right Column: Payment Confirmation Form */}
            <form onSubmit={handleConfirmPayment} className="md:col-span-7 p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Summary Box */}
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 space-y-1.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Selected Plan</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {plan.name} ({billingCycle === 'yearly' ? 'Annual' : 'Monthly'})
                    </span>
                  </div>
                  {appliedPromo && (
                    <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Promo ({appliedPromo.code})</span>
                      <span className="font-bold">-{appliedPromo.discountPct}%</span>
                    </div>
                  )}
                  <div className="pt-1.5 border-t border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-between text-sm font-black text-slate-900 dark:text-white">
                    <span>Amount to Pay</span>
                    <span className="text-indigo-600 dark:text-indigo-400">
                      ₹{finalAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Step 2: Confirm Payment to Unlock
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Scan the QR with PhonePe, Google Pay, Paytm, or BHIM. After paying <strong>₹{finalAmount.toLocaleString('en-IN')}</strong>, enter your 12-digit UPI UTR / Transaction ID below.
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="upi-utr-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    UPI Transaction / 12-Digit UTR Reference ID *
                  </label>
                  <input
                    id="upi-utr-input"
                    type="text"
                    required
                    minLength={10}
                    maxLength={24}
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. 431256789012"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label htmlFor="upi-payer-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Receipt &amp; Account Email *
                  </label>
                  <input
                    id="upi-payer-email"
                    type="email"
                    required
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={confirmedPaid}
                    onChange={(e) => setConfirmedPaid(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    I confirm I have paid <strong>₹{finalAmount.toLocaleString('en-IN')}</strong> via UPI to <strong>{PAYEE_NAME}</strong> ({UPI_ID}).
                  </span>
                </label>
              </div>

              <div className="pt-3 space-y-2.5">
                <button
                  id="confirm-upi-unlock-btn"
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{submitting ? 'Confirming Payment...' : `Confirm Payment & Unlock ${plan.name}`}</span>
                </button>
                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3 text-emerald-500" />
                  <span>Paid version unlocks immediately upon payment confirmation</span>
                </p>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
