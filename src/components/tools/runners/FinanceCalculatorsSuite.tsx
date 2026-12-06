import React, { useState } from 'react';
import { Calculator, Percent, TrendingUp, Copy, Check, Table, Coins } from 'lucide-react';
import { clampNumber } from '../../../utils/numberInput';

interface FinanceCalculatorsSuiteProps {
  initialTool?: 'emi' | 'compound' | 'discount' | 'sip';
}

export const FinanceCalculatorsSuite: React.FC<FinanceCalculatorsSuiteProps> = ({ initialTool = 'emi' }) => {
  const [activeTab, setActiveTab] = useState<'emi' | 'compound' | 'discount' | 'sip'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);
  const [currencySymbol, setCurrencySymbol] = useState<string>('$');

  // 1. EMI Calculator State
  const [loanAmount, setLoanAmount] = useState<number>(250000);
  const [annualInterestRate, setAnnualInterestRate] = useState<number>(8.5);
  const [loanTenureYears, setLoanTenureYears] = useState<number>(15);

  const monthlyRate = annualInterestRate / 12 / 100;
  const totalMonths = loanTenureYears * 12;
  const emi =
    monthlyRate === 0
      ? loanAmount / totalMonths
      : (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, totalMonths)) /
        (Math.pow(1 + monthlyRate, totalMonths) - 1);
  const totalPayment = emi * totalMonths;
  const totalInterest = totalPayment - loanAmount;

  // 2. Compound Interest State
  const [initialPrincipal, setInitialPrincipal] = useState<number>(10000);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(500);
  const [compoundAnnualRate, setCompoundAnnualRate] = useState<number>(7);
  const [investmentYears, setInvestmentYears] = useState<number>(10);

  const calculateCompoundGrowth = () => {
    let balance = initialPrincipal;
    let totalInvested = initialPrincipal;
    const r = compoundAnnualRate / 100;
    const yearlyBreakdown: Array<{ year: number; balance: number; invested: number; interest: number }> = [];

    for (let year = 1; year <= investmentYears; year++) {
      for (let m = 1; m <= 12; m++) {
        balance += monthlyContribution;
        totalInvested += monthlyContribution;
        balance *= 1 + r / 12;
      }
      yearlyBreakdown.push({
        year,
        balance: Math.round(balance),
        invested: Math.round(totalInvested),
        interest: Math.round(balance - totalInvested)
      });
    }
    return {
      finalBalance: Math.round(balance),
      totalInvested: Math.round(totalInvested),
      totalInterest: Math.round(balance - totalInvested),
      breakdown: yearlyBreakdown
    };
  };

  const compoundResult = calculateCompoundGrowth();

  // 3. Discount Calculator State
  const [originalPrice, setOriginalPrice] = useState<number>(120);
  const [discountPercent, setDiscountPercent] = useState<number>(25);
  const [taxPercent, setTaxPercent] = useState<number>(8);

  const discountAmount = originalPrice * (discountPercent / 100);
  const discountedPrice = originalPrice - discountAmount;
  const taxAmount = discountedPrice * (taxPercent / 100);
  const finalPrice = discountedPrice + taxAmount;

  // 4. SIP Calculator State
  const [sipMonthly, setSipMonthly] = useState<number>(5000);
  const [sipReturnRate, setSipReturnRate] = useState<number>(12);
  const [sipYears, setSipYears] = useState<number>(10);
  const [sipStepUpPercent, setSipStepUpPercent] = useState<number>(0);

  const calculateSip = () => {
    const monthlyR = sipReturnRate / 12 / 100;
    let currentMonthly = sipMonthly;
    let balance = 0;
    let invested = 0;
    const breakdown: Array<{ year: number; monthlySip: number; invested: number; returns: number; value: number }> = [];

    for (let year = 1; year <= sipYears; year++) {
      for (let m = 1; m <= 12; m++) {
        balance = (balance + currentMonthly) * (1 + monthlyR);
        invested += currentMonthly;
      }
      breakdown.push({
        year,
        monthlySip: Math.round(currentMonthly),
        invested: Math.round(invested),
        returns: Math.round(balance - invested),
        value: Math.round(balance)
      });
      if (sipStepUpPercent > 0) {
        currentMonthly = currentMonthly * (1 + sipStepUpPercent / 100);
      }
    }

    const totalValue = Math.round(balance);
    const totalInvested = Math.round(invested);
    const estReturns = Math.max(0, totalValue - totalInvested);
    return {
      totalValue,
      totalInvested,
      estReturns,
      investedPct: totalValue > 0 ? Math.round((totalInvested / totalValue) * 100) : 50,
      breakdown
    };
  };

  const sipResult = calculateSip();

  const copyVal = (val: string, tag: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopied(tag);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div id="finance-calculator-runner" className="space-y-6">
      {/* Tab Navigation + Currency Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'sip', label: 'SIP & Step-Up SIP', icon: Coins },
            { id: 'emi', label: 'Loan & EMI', icon: Calculator },
            { id: 'compound', label: 'Compound Interest', icon: TrendingUp },
            { id: 'discount', label: 'Discount & Tax', icon: Percent }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 pr-1.5">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Currency:</span>
          {['$', '₹', '€', '£'].map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => setCurrencySymbol(sym)}
              className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                currencySymbol === sym
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* 0. SIP & Mutual Fund Calculator */}
      {activeTab === 'sip' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-5">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Monthly SIP Investment</label>
                  <input
                    type="number"
                    min="0"
                    max="10000000"
                    step="500"
                    value={sipMonthly}
                    onChange={(e) => setSipMonthly(clampNumber(Number(e.target.value) || 0, 0, 10_000_000))}
                    className="w-28 px-2.5 py-1 text-right text-xs font-bold rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 tabular-nums"
                  />
                </div>
                <input
                  type="range"
                  min="500"
                  max="100000"
                  step="500"
                  value={Math.min(100000, sipMonthly)}
                  onChange={(e) => setSipMonthly(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
                  <span>{currencySymbol}500</span>
                  <span>{currencySymbol}100,000/mo</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Expected Return Rate (p.a.)</label>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{sipReturnRate}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  value={sipReturnRate}
                  onChange={(e) => setSipReturnRate(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>1%</span>
                  <span>30%</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Time Period</label>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{sipYears} Years</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="40"
                    step="1"
                    value={sipYears}
                    onChange={(e) => setSipYears(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Annual Step-Up (%)</label>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{sipStepUpPercent}% / yr</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="25"
                    step="1"
                    value={sipStepUpPercent}
                    onChange={(e) => setSipStepUpPercent(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </div>
              </div>

              {/* Invested vs Return Ratio Bar */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between text-[11px] font-semibold">
                  <span className="text-indigo-600 dark:text-indigo-400">Invested ({sipResult.investedPct}%)</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Est. Wealth Gain ({100 - sipResult.investedPct}%)</span>
                </div>
                <div className="h-3 rounded-full overflow-hidden bg-emerald-500 flex">
                  <div className="bg-indigo-600 transition-all" style={{ width: `${sipResult.investedPct}%` }} />
                </div>
              </div>
            </div>

            {/* Results Sidebar */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Projected SIP Maturity
                </span>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums break-all">
                  {currencySymbol}{sipResult.totalValue.toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  After {sipYears} years at {sipReturnRate}% p.a.
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700 tabular-nums">
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Total Invested:</span>
                  <span className="font-bold text-slate-900 dark:text-white break-all text-right">
                    {currencySymbol}{sipResult.totalInvested.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Est. Returns:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 break-all text-right">
                    +{currencySymbol}{sipResult.estReturns.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Wealth Multiplier:</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {sipResult.totalInvested > 0 ? (sipResult.totalValue / sipResult.totalInvested).toFixed(2) : '0.00'}x
                  </span>
                </div>
              </div>

              <button
                onClick={() =>
                  copyVal(
                    `SIP Monthly: ${currencySymbol}${sipMonthly.toLocaleString()} | Tenure: ${sipYears} yrs @ ${sipReturnRate}% | Step-up: ${sipStepUpPercent}%\nInvested: ${currencySymbol}${sipResult.totalInvested.toLocaleString()}\nEst. Returns: ${currencySymbol}${sipResult.estReturns.toLocaleString()}\nTotal Value: ${currencySymbol}${sipResult.totalValue.toLocaleString()}`,
                    'sip'
                  )
                }
                className="w-full py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-1.5 shadow-xs"
              >
                {copied === 'sip' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'sip' ? 'Copied Summary' : 'Copy SIP Plan'}</span>
              </button>
            </div>
          </div>

          {/* Year-by-year SIP Table */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Table className="w-3.5 h-3.5 text-indigo-500" />
              Year-by-Year SIP Wealth Schedule
            </h4>
            <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 sticky top-0">
                  <tr>
                    <th className="p-2.5">Year</th>
                    <th className="p-2.5">Monthly SIP</th>
                    <th className="p-2.5">Total Invested</th>
                    <th className="p-2.5">Wealth Gain</th>
                    <th className="p-2.5">Portfolio Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {sipResult.breakdown.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-2.5 font-bold text-slate-700 dark:text-slate-300">Year {row.year}</td>
                      <td className="p-2.5 text-slate-600 dark:text-slate-400">{currencySymbol}{row.monthlySip.toLocaleString()}</td>
                      <td className="p-2.5 text-slate-600 dark:text-slate-400">{currencySymbol}{row.invested.toLocaleString()}</td>
                      <td className="p-2.5 text-emerald-600 dark:text-emerald-400">+{currencySymbol}{row.returns.toLocaleString()}</td>
                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">{currencySymbol}{row.value.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 1. EMI Calculator */}
      {activeTab === 'emi' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-5">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Loan Principal Amount</label>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {currencySymbol}{loanAmount.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="1000000"
                  step="5000"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>{currencySymbol}1,000</span>
                  <span>{currencySymbol}1,000,000</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Annual Interest Rate (%)</label>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{annualInterestRate}%</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="0.1"
                  value={annualInterestRate}
                  onChange={(e) => setAnnualInterestRate(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>1%</span>
                  <span>25%</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Loan Tenure (Years)</label>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {loanTenureYears} Years ({totalMonths} Months)
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="30"
                  step="1"
                  value={loanTenureYears}
                  onChange={(e) => setLoanTenureYears(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                  <span>1 Year</span>
                  <span>30 Years</span>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-4 min-w-0 overflow-hidden">
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Monthly EMI</span>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums break-all">
                  {currencySymbol}{Math.round(emi).toLocaleString()}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Payable per month</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-700 tabular-nums">
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Principal Loan:</span>
                  <span className="font-bold text-slate-900 dark:text-white break-all text-right">{currencySymbol}{loanAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Total Interest:</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 break-all text-right">
                    {currencySymbol}{Math.round(totalInterest).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 text-xs">
                  <span className="text-slate-500 shrink-0">Total Amount:</span>
                  <span className="font-bold text-slate-900 dark:text-white break-all text-right">
                    {currencySymbol}{Math.round(totalPayment).toLocaleString()}
                  </span>
                </div>
              </div>

              <button
                onClick={() => copyVal(`Monthly EMI: ${currencySymbol}${Math.round(emi)}\nTotal Interest: ${currencySymbol}${Math.round(totalInterest)}\nTotal Payable: ${currencySymbol}${Math.round(totalPayment)}`, 'emi')}
                className="w-full py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-1.5 shadow-xs"
              >
                {copied === 'emi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'emi' ? 'Copied Calculation' : 'Copy Loan Summary'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Compound Interest & Wealth */}
      {activeTab === 'compound' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Initial Investment ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                max="1000000000"
                step="500"
                value={initialPrincipal}
                onChange={(e) => setInitialPrincipal(clampNumber(Number(e.target.value) || 0, 0, 1_000_000_000))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Monthly Deposit ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                max="100000000"
                step="50"
                value={monthlyContribution}
                onChange={(e) => setMonthlyContribution(clampNumber(Number(e.target.value) || 0, 0, 100_000_000))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expected Annual Return (%)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={compoundAnnualRate}
                onChange={(e) => setCompoundAnnualRate(clampNumber(Number(e.target.value) || 0, 0, 50))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Horizon (Years)
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={investmentYears}
                onChange={(e) => setInvestmentYears(clampNumber(Number(e.target.value) || 1, 1, 50))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 min-w-0 overflow-hidden">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                Future Portfolio Value
              </span>
              <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 break-all">
                {currencySymbol}{compoundResult.finalBalance.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 min-w-0 overflow-hidden">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Principal Invested</span>
              <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 break-all">
                {currencySymbol}{compoundResult.totalInvested.toLocaleString()}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 min-w-0 overflow-hidden">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                Total Compound Growth
              </span>
              <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 break-all">
                +{currencySymbol}{compoundResult.totalInterest.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Table className="w-3.5 h-3.5 text-indigo-500" />
              Annual Growth Projection Table
            </h4>
            <div className="max-h-60 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 sticky top-0">
                  <tr>
                    <th className="p-2.5">Year</th>
                    <th className="p-2.5">Deposits Total</th>
                    <th className="p-2.5">Accrued Interest</th>
                    <th className="p-2.5">End-Year Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {compoundResult.breakdown.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-2.5 font-bold text-slate-700 dark:text-slate-300">Year {row.year}</td>
                      <td className="p-2.5 text-slate-600 dark:text-slate-400">{currencySymbol}{row.invested.toLocaleString()}</td>
                      <td className="p-2.5 text-emerald-600 dark:text-emerald-400">+{currencySymbol}{row.interest.toLocaleString()}</td>
                      <td className="p-2.5 font-bold text-slate-900 dark:text-white">{currencySymbol}{row.balance.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. Discount Calculator */}
      {activeTab === 'discount' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Original Tag Price ({currencySymbol})
              </label>
              <input
                type="number"
                min="0"
                max="1000000000"
                step="1"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(clampNumber(Number(e.target.value) || 0, 0, 1_000_000_000))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Discount Percentage (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(clampNumber(Number(e.target.value) || 0, 0, 100))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Sales Tax (%) (Optional)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={taxPercent}
                onChange={(e) => setTaxPercent(clampNumber(Number(e.target.value) || 0, 0, 100))}
                className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center tabular-nums overflow-hidden">
            <div className="min-w-0">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Final Price To Pay</span>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1 break-all">
                {currencySymbol}{finalPrice.toFixed(2)}
              </p>
              <p className="text-xs text-slate-400 mt-0.5 break-all">Includes {currencySymbol}{taxAmount.toFixed(2)} estimated tax</p>
            </div>

            <div className="min-w-0">
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
                Total You Save
              </span>
              <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 break-all">
                {currencySymbol}{discountAmount.toFixed(2)} ({discountPercent}% OFF)
              </p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => copyVal(`Original: ${currencySymbol}${originalPrice}\nDiscount (${discountPercent}%): -${currencySymbol}${discountAmount.toFixed(2)}\nFinal: ${currencySymbol}${finalPrice.toFixed(2)}`, 'discount')}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-xs"
              >
                {copied === 'discount' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === 'discount' ? 'Copied' : 'Copy Deal Summary'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
