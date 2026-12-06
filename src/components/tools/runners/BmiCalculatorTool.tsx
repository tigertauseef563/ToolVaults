import React, { useState } from 'react';
import { Activity, Flame, Scale } from 'lucide-react';
import { clampNumber } from '../../../utils/numberInput';

export const BmiCalculatorTool: React.FC = () => {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState<number>(70);
  const [heightCm, setHeightCm] = useState<number>(175);
  const [weightLbs, setWeightLbs] = useState<number>(154);
  const [heightFt, setHeightFt] = useState<number>(5);
  const [heightIn, setHeightIn] = useState<number>(9);
  const [age, setAge] = useState<number>(28);
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [activityFactor, setActivityFactor] = useState<number>(1.55);

  const meters =
    unit === 'metric'
      ? Math.max(0.5, heightCm / 100)
      : Math.max(0.5, (heightFt * 12 + heightIn) * 0.0254);

  const kg = unit === 'metric' ? Math.max(10, weightKg) : Math.max(10, weightLbs * 0.453592);
  const bmi = kg / (meters * meters);
  const minHealthyKg = 18.5 * meters * meters;
  const maxHealthyKg = 24.9 * meters * meters;

  const getCategory = (val: number) => {
    if (val < 18.5) return { label: 'Underweight', color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-500' };
    if (val < 25) return { label: 'Normal Weight', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500' };
    if (val < 30) return { label: 'Overweight', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-500' };
    return { label: 'Obesity Class', color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-500' };
  };

  const category = getCategory(bmi);
  const markerPct = Math.min(100, Math.max(0, ((bmi - 12) / (40 - 12)) * 100));

  // Mifflin-St Jeor BMR & TDEE
  const bmr = 10 * kg + 6.25 * (meters * 100) - 5 * age + (sex === 'male' ? 5 : -161);
  const tdee = Math.max(800, Math.round(bmr * activityFactor));

  return (
    <div id="bmi-calculator-runner" className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="w-4 h-4 text-indigo-500" />
            Body Measurements
          </h3>
          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setUnit('metric')}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                unit === 'metric' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'
              }`}
            >
              Metric (kg / cm)
            </button>
            <button
              onClick={() => setUnit('imperial')}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                unit === 'imperial' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'
              }`}
            >
              Imperial (lbs / ft)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            {unit === 'metric' ? (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700 dark:text-slate-300">Height (cm)</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{heightCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min="120"
                    max="225"
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700 dark:text-slate-300">Weight (kg)</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">{weightKg} kg</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="180"
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg accent-indigo-600"
                  />
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Feet</label>
                  <input
                    type="number"
                    min="2"
                    max="8"
                    value={heightFt}
                    onChange={(e) => setHeightFt(clampNumber(Number(e.target.value), 2, 8))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Inches</label>
                  <input
                    type="number"
                    min="0"
                    max="11"
                    value={heightIn}
                    onChange={(e) => setHeightIn(clampNumber(Number(e.target.value), 0, 11))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Weight (lbs)</label>
                  <input
                    type="number"
                    min="40"
                    max="800"
                    value={weightLbs}
                    onChange={(e) => setWeightLbs(clampNumber(Number(e.target.value), 40, 800))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Age</label>
                <input
                  type="number"
                  min="5"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(clampNumber(Number(e.target.value), 5, 120))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Sex</label>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as any)}
                  className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Activity</label>
                <select
                  value={activityFactor}
                  onChange={(e) => setActivityFactor(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  <option value={1.2}>Sedentary</option>
                  <option value={1.375}>Light</option>
                  <option value={1.55}>Moderate</option>
                  <option value={1.725}>Active</option>
                </select>
              </div>
            </div>
          </div>

          {/* Result card */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Your BMI Score</span>
                <p className="text-4xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                  {bmi.toFixed(1)}
                </p>
                <p className={`text-sm font-bold mt-0.5 ${category.color}`}>{category.label}</p>
              </div>
              <Activity className="w-6 h-6 text-indigo-500" />
            </div>

            {/* Visual Scale */}
            <div className="space-y-1.5">
              <div className="relative h-3 rounded-full overflow-hidden flex">
                <div className="w-[23%] bg-sky-400" title="Underweight <18.5" />
                <div className="w-[23%] bg-emerald-500" title="Normal 18.5–24.9" />
                <div className="w-[18%] bg-amber-400" title="Overweight 25–29.9" />
                <div className="w-[36%] bg-rose-500" title="Obese 30+" />
              </div>
              <div className="relative h-3">
                <div
                  className="absolute -top-1 w-3 h-3 rounded-full bg-slate-900 dark:bg-white border-2 border-white dark:border-slate-900 shadow -translate-x-1/2"
                  style={{ left: `${markerPct}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Healthy Weight Range:</span>
                <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                  {unit === 'metric'
                    ? `${minHealthyKg.toFixed(1)} – ${maxHealthyKg.toFixed(1)} kg`
                    : `${Math.round(minHealthyKg / 0.453592)} – ${Math.round(maxHealthyKg / 0.453592)} lbs`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500" /> Daily Maintenance Calories:
                </span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {tdee.toLocaleString()} kcal/day
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
