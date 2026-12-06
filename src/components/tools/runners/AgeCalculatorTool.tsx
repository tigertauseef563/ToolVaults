import React, { useState } from 'react';
import { Calendar, Cake, Clock, Copy, Check, Sparkles } from 'lucide-react';

function getZodiacSign(month: number, day: number): string {
  const signs = [
    { name: 'Capricorn', start: [1, 1], end: [1, 19] },
    { name: 'Aquarius', start: [1, 20], end: [2, 18] },
    { name: 'Pisces', start: [2, 19], end: [3, 20] },
    { name: 'Aries', start: [3, 21], end: [4, 19] },
    { name: 'Taurus', start: [4, 20], end: [5, 20] },
    { name: 'Gemini', start: [5, 21], end: [6, 20] },
    { name: 'Cancer', start: [6, 21], end: [7, 22] },
    { name: 'Leo', start: [7, 23], end: [8, 22] },
    { name: 'Virgo', start: [8, 23], end: [9, 22] },
    { name: 'Libra', start: [9, 23], end: [10, 22] },
    { name: 'Scorpio', start: [10, 23], end: [11, 21] },
    { name: 'Sagittarius', start: [11, 22], end: [12, 21] },
    { name: 'Capricorn', start: [12, 22], end: [12, 31] },
  ];
  const found = signs.find(
    (s) =>
      (month === s.start[0] && day >= s.start[1]) ||
      (month === s.end[0] && day <= s.end[1])
  );
  return found?.name || 'Capricorn';
}

export const AgeCalculatorTool: React.FC = () => {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [birthDate, setBirthDate] = useState<string>('2000-05-15');
  const [targetDate, setTargetDate] = useState<string>(todayStr);
  const [copied, setCopied] = useState<boolean>(false);

  const dob = new Date(`${birthDate}T00:00:00`);
  const target = new Date(`${targetDate}T00:00:00`);
  const isValid = !isNaN(dob.getTime()) && !isNaN(target.getTime()) && target >= dob;

  let years = 0;
  let months = 0;
  let days = 0;
  let totalDays = 0;
  let totalWeeks = 0;
  let totalMonths = 0;
  let totalHours = 0;
  let nextBirthdayDays = 0;
  let nextBirthdayWeekday = '';

  if (isValid) {
    years = target.getFullYear() - dob.getFullYear();
    months = target.getMonth() - dob.getMonth();
    days = target.getDate() - dob.getDate();

    if (days < 0) {
      const prevMonthLastDay = new Date(target.getFullYear(), target.getMonth(), 0).getDate();
      days += prevMonthLastDay;
      months -= 1;
    }
    if (months < 0) {
      months += 12;
      years -= 1;
    }

    const diffMs = target.getTime() - dob.getTime();
    totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    totalWeeks = Math.floor(totalDays / 7);
    totalMonths = years * 12 + months;
    totalHours = totalDays * 24;

    const isFeb29 = dob.getMonth() === 1 && dob.getDate() === 29;
    let bdayYear = target.getFullYear();
    const buildBday = (y: number) => {
      if (isFeb29) {
        const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
        return isLeap ? new Date(y, 1, 29) : new Date(y, 2, 1);
      }
      return new Date(y, dob.getMonth(), dob.getDate());
    };
    let nextBday = buildBday(bdayYear);
    if (nextBday < target) {
      bdayYear += 1;
      nextBday = buildBday(bdayYear);
    }
    nextBirthdayDays = Math.ceil((nextBday.getTime() - target.getTime()) / (1000 * 60 * 60 * 24));
    nextBirthdayWeekday = nextBday.toLocaleDateString(undefined, { weekday: 'long' });
  }

  const birthWeekday = isValid ? dob.toLocaleDateString(undefined, { weekday: 'long' }) : '';
  const zodiac = isValid ? getZodiacSign(dob.getMonth() + 1, dob.getDate()) : '';

  const milestoneDays = [5000, 10000, 15000, 20000, 25000, 30000];
  const nextMilestone = milestoneDays.find((m) => m > totalDays);
  const nextMilestoneDate =
    isValid && nextMilestone
      ? new Date(dob.getTime() + nextMilestone * 86400000).toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        })
      : null;

  const copySummary = () => {
    if (!isValid) return;
    const text = `Age: ${years} years, ${months} months, ${days} days (${totalDays.toLocaleString()} total days). Next birthday in ${nextBirthdayDays} days (${nextBirthdayWeekday}).`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div id="age-calculator-runner" className="space-y-6">
      {/* Input Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="dob-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Date of Birth
            </label>
            <input
              id="dob-input"
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="target-date-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Calculate Age As Of
              </label>
              <button
                type="button"
                onClick={() => setTargetDate(todayStr)}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Reset to Today
              </button>
            </div>
            <input
              id="target-date-input"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>
        </div>

        {!isValid && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            Target date must be on or after the date of birth.
          </div>
        )}

        {isValid && (
          <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Exact Chronological Age
              </span>
              <div className="flex flex-wrap items-baseline gap-4 mt-2 tabular-nums">
                <div>
                  <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white">{years}</span>
                  <span className="text-xs font-bold text-slate-500 ml-1.5">Years</span>
                </div>
                <div>
                  <span className="text-3xl sm:text-4xl font-extrabold text-slate-800 dark:text-slate-200">{months}</span>
                  <span className="text-xs font-bold text-slate-500 ml-1.5">Months</span>
                </div>
                <div>
                  <span className="text-3xl sm:text-4xl font-extrabold text-slate-800 dark:text-slate-200">{days}</span>
                  <span className="text-xs font-bold text-slate-500 ml-1.5">Days</span>
                </div>
              </div>
            </div>

            <button
              onClick={copySummary}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center justify-center gap-1.5 self-start sm:self-center"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Summary' : 'Copy Age Summary'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Metrics & Birthday */}
      {isValid && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              Time Lived Breakdown
            </h3>
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-500 block">Total Months</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">{totalMonths.toLocaleString()}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-500 block">Total Weeks</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">{totalWeeks.toLocaleString()}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-500 block">Total Days</span>
                <span className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">{totalDays.toLocaleString()}</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] text-slate-500 block">Total Hours</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">{totalHours.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cake className="w-4 h-4 text-rose-500" />
              Birthday & Life Milestones
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500">Next Birthday Countdown</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {nextBirthdayDays === 0 ? 'Happy Birthday Today!' : `${nextBirthdayDays} days (${nextBirthdayWeekday})`}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" /> Day You Were Born
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{birthWeekday}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Zodiac Sign
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{zodiac}</span>
              </div>
              {nextMilestone && nextMilestoneDate && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60">
                  <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                    {nextMilestone.toLocaleString()}-Day Milestone
                  </span>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">{nextMilestoneDate}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
