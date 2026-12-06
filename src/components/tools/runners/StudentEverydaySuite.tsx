import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, Sparkles, Percent, ArrowRightLeft, FileText, Youtube, Copy, Check } from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';
import { clampNumber } from '../../../utils/numberInput';

interface StudentEverydaySuiteProps {
  initialTool?: 'pomodoro' | 'percentage' | 'units' | 'wordcounter' | 'youtube';
}

export const StudentEverydaySuite: React.FC<StudentEverydaySuiteProps> = ({ initialTool = 'pomodoro' }) => {
  const [activeTab, setActiveTab] = useState<'pomodoro' | 'percentage' | 'units' | 'wordcounter' | 'youtube'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);

  // 1. Pomodoro Timer State
  const [pomoMode, setPomoMode] = useState<'work' | 'shortBreak' | 'longBreak'>('work');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [sessionsCompleted, setSessionsCompleted] = useState(3);

  useEffect(() => {
    let interval: any = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    } else if (timeLeft === 0) {
      setIsRunning(false);
      confetti({ particleCount: 60, spread: 70 });
      if (pomoMode === 'work') {
        setSessionsCompleted((s) => s + 1);
        setPomoMode('shortBreak');
        setTimeLeft(5 * 60);
      } else {
        setPomoMode('work');
        setTimeLeft(25 * 60);
      }
    }
    return () => clearInterval(interval);
  }, [isRunning, timeLeft, pomoMode]);

  const switchPomoMode = (mode: 'work' | 'shortBreak' | 'longBreak') => {
    setPomoMode(mode);
    setIsRunning(false);
    if (mode === 'work') setTimeLeft(25 * 60);
    if (mode === 'shortBreak') setTimeLeft(5 * 60);
    if (mode === 'longBreak') setTimeLeft(15 * 60);
  };

  const formatPomoTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 2. Percentage Calculator State
  const [pctX, setPctX] = useState<number>(15);
  const [pctY, setPctY] = useState<number>(200);
  const [diffFrom, setDiffFrom] = useState<number>(80);
  const [diffTo, setDiffTo] = useState<number>(120);

  // 3. Unit Converter State
  const [unitCategory, setUnitCategory] = useState<'length' | 'weight' | 'storage'>('length');
  const [unitVal, setUnitVal] = useState<number>(100);
  const [fromUnit, setFromUnit] = useState('meters');
  const [toUnit, setToUnit] = useState('feet');

  const convertUnits = () => {
    if (unitCategory === 'length') {
      // Base: meters
      const toMeters: Record<string, number> = { meters: 1, feet: 0.3048, inches: 0.0254, kilometers: 1000, miles: 1609.34 };
      const m = unitVal * (toMeters[fromUnit] || 1);
      const res = m / (toMeters[toUnit] || 1);
      return res.toFixed(4);
    }
    if (unitCategory === 'weight') {
      // Base: kg
      const toKg: Record<string, number> = { kg: 1, lbs: 0.453592, grams: 0.001, ounces: 0.0283495 };
      const k = unitVal * (toKg[fromUnit] || 1);
      const res = k / (toKg[toUnit] || 1);
      return res.toFixed(4);
    }
    if (unitCategory === 'storage') {
      // Base: MB
      const toMb: Record<string, number> = { MB: 1, GB: 1024, TB: 1048576, KB: 0.0009765625 };
      const mb = unitVal * (toMb[fromUnit] || 1);
      const res = mb / (toMb[toUnit] || 1);
      return res.toFixed(4);
    }
    return '0';
  };

  // 4. Word Counter State
  const [wordText, setWordText] = useState(
    'ToolVault empowers professionals and students with instant client-side processing utilities. Every tool runs privately in your browser with zero file telemetry.'
  );

  const words = wordText.trim() ? wordText.trim().split(/\s+/).length : 0;
  const chars = wordText.length;
  const charsNoSpaces = wordText.replace(/\s/g, '').length;
  const sentences = wordText.split(/[.!?]+/).filter(Boolean).length;
  const paragraphs = wordText.split(/\n+/).filter(Boolean).length;
  const readingTime = Math.ceil(words / 200);

  // 5. YouTube Title Generator State
  const [ytTopic, setYtTopic] = useState('How to build a SaaS startup in 2026');
  const [generatedTitles, setGeneratedTitles] = useState<string[]>([]);
  const [generatedTags, setGeneratedTags] = useState<string[]>([]);

  const generateYtKit = () => {
    const topic = ytTopic.trim() || 'Software Development';
    const titles = [
      `I Built a ${topic} in 24 Hours (Here's What Happened)`,
      `The Ultimate 2026 Guide to ${topic}`,
      `Why 99% of People Fail at ${topic} (Avoid These Mistakes)`,
      `How to Master ${topic} from Scratch (Step-by-Step)`,
      `Stop Doing ${topic} the Old Way: Modern Blueprint`
    ];
    const tags = [
      topic.toLowerCase(),
      'tutorial',
      'guide 2026',
      'productivity',
      'coding',
      'saas startup',
      'tips and tricks',
      'beginner to pro',
      'automation',
      'workflow'
    ];
    setGeneratedTitles(titles);
    setGeneratedTags(tags);
    confetti({ particleCount: 30, spread: 50 });
  };

  useEffect(() => {
    if (activeTab === 'youtube' && generatedTitles.length === 0) {
      generateYtKit();
    }
  }, [activeTab]);

  const copyVal = (text: string, tag: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(tag);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div id="student-everyday-runner" className="space-y-6">
      {/* Sub tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'pomodoro', label: 'Pomodoro Timer', icon: Sparkles },
          { id: 'percentage', label: 'Percentage Calculator', icon: Percent },
          { id: 'units', label: 'Unit Converter', icon: ArrowRightLeft },
          { id: 'wordcounter', label: 'Word Counter', icon: FileText },
          { id: 'youtube', label: 'YouTube Title & SEO Kit', icon: Youtube },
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

      {/* 1. Pomodoro */}
      {activeTab === 'pomodoro' && (
        <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-6 shadow-md">
          <div className="flex justify-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => switchPomoMode('work')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                pomoMode === 'work' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-500'
              }`}
            >
              Focus (25m)
            </button>
            <button
              onClick={() => switchPomoMode('shortBreak')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                pomoMode === 'shortBreak' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-500'
              }`}
            >
              Short Break (5m)
            </button>
            <button
              onClick={() => switchPomoMode('longBreak')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                pomoMode === 'longBreak' ? 'bg-cyan-600 text-white shadow-xs' : 'text-slate-500'
              }`}
            >
              Long Break (15m)
            </button>
          </div>

          <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tighter text-slate-900 dark:text-white">
            {formatPomoTime(timeLeft)}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              id="pomo-play-pause-btn"
              onClick={() => setIsRunning(!isRunning)}
              className="px-8 py-3 rounded-2xl font-bold text-sm bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 flex items-center gap-2"
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white" />}
              {isRunning ? 'Pause' : 'Start Focus'}
            </button>
            <button
              id="pomo-reset-btn"
              onClick={() => switchPomoMode(pomoMode)}
              className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300"
              title="Reset Timer"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400 flex items-center justify-between">
            <span>Sessions Completed Today:</span>
            <span className="font-bold text-indigo-500">{sessionsCompleted} 🔥</span>
          </div>
        </div>
      )}

      {/* 2. Percentage Calculator */}
      {activeTab === 'percentage' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 min-w-0 overflow-hidden">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">What is X% of Y?</h3>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="pct-val-x"
                type="number"
                value={pctX}
                onChange={(e) => setPctX(clampNumber(Number(e.target.value) || 0, -100_000, 100_000))}
                className="w-24 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <span className="text-xs text-slate-400">% of</span>
              <input
                id="pct-val-y"
                type="number"
                value={pctY}
                onChange={(e) => setPctY(clampNumber(Number(e.target.value) || 0, -999_999_999_999, 999_999_999_999))}
                className="w-32 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-bold text-lg break-all tabular-nums">
              = {((pctX / 100) * pctY).toFixed(2)}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 min-w-0 overflow-hidden">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Percentage Increase / Decrease</h3>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-slate-400">From</span>
              <input
                id="diff-val-from"
                type="number"
                value={diffFrom}
                onChange={(e) => setDiffFrom(clampNumber(Number(e.target.value) || 0, -999_999_999_999, 999_999_999_999))}
                className="w-28 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <span className="text-xs text-slate-400">To</span>
              <input
                id="diff-val-to"
                type="number"
                value={diffTo}
                onChange={(e) => setDiffTo(clampNumber(Number(e.target.value) || 0, -999_999_999_999, 999_999_999_999))}
                className="w-28 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold text-lg break-all tabular-nums">
              {diffFrom !== 0 ? (
                <>
                  {(((diffTo - diffFrom) / diffFrom) * 100).toFixed(2)}%
                  <span className="text-xs ml-2 font-normal">
                    {diffTo >= diffFrom ? '(Increase)' : '(Decrease)'}
                  </span>
                </>
              ) : '0%'}
            </div>
          </div>
        </div>
      )}

      {/* 3. Unit Converter */}
      {activeTab === 'units' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-6 max-w-xl mx-auto">
          <div className="flex gap-2">
            {(['length', 'weight', 'storage'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setUnitCategory(cat);
                  if (cat === 'length') { setFromUnit('meters'); setToUnit('feet'); }
                  if (cat === 'weight') { setFromUnit('kg'); setToUnit('lbs'); }
                  if (cat === 'storage') { setFromUnit('GB'); setToUnit('MB'); }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                  unitCategory === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-2 min-w-0">
              <label htmlFor="unit-convert-input" className="text-xs font-semibold text-slate-500">Input Value</label>
              <input
                id="unit-convert-input"
                type="number"
                value={unitVal}
                onChange={(e) => setUnitVal(clampNumber(Number(e.target.value) || 0, -999_999_999_999, 999_999_999_999))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-base font-bold"
              />
              <select
                id="unit-from-select"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 capitalize"
              >
                {unitCategory === 'length' && ['meters', 'feet', 'inches', 'kilometers', 'miles'].map(u => <option key={u} value={u}>{u}</option>)}
                {unitCategory === 'weight' && ['kg', 'lbs', 'grams', 'ounces'].map(u => <option key={u} value={u}>{u}</option>)}
                {unitCategory === 'storage' && ['GB', 'MB', 'TB', 'KB'].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            <div className="space-y-2 min-w-0">
              <span className="text-xs font-semibold text-slate-500">Converted Result</span>
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/80 text-indigo-600 dark:text-indigo-400 text-base font-bold truncate tabular-nums">
                {convertUnits()}
              </div>
              <select
                id="unit-to-select"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 capitalize"
              >
                {unitCategory === 'length' && ['meters', 'feet', 'inches', 'kilometers', 'miles'].map(u => <option key={u} value={u}>{u}</option>)}
                {unitCategory === 'weight' && ['kg', 'lbs', 'grams', 'ounces'].map(u => <option key={u} value={u}>{u}</option>)}
                {unitCategory === 'storage' && ['GB', 'MB', 'TB', 'KB'].map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* 4. Word Counter */}
      {activeTab === 'wordcounter' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-2xl sm:text-3xl font-bold text-indigo-600 dark:text-indigo-400">{words}</span>
              <span className="block text-xs text-slate-400 mt-1">Words</span>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{chars}</span>
              <span className="block text-xs text-slate-400 mt-1">Characters</span>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{sentences}</span>
              <span className="block text-xs text-slate-400 mt-1">Sentences</span>
            </div>
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
              <span className="text-2xl sm:text-3xl font-bold text-emerald-500">~{readingTime} min</span>
              <span className="block text-xs text-slate-400 mt-1">Reading Time</span>
            </div>
          </div>

          <textarea
            id="word-counter-textarea"
            rows={10}
            value={wordText}
            onChange={(e) => setWordText(e.target.value)}
            placeholder="Type or paste your text here to analyze..."
            className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-indigo-500 leading-relaxed"
          />
        </div>
      )}

      {/* 5. YouTube Kit */}
      {activeTab === 'youtube' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3">
            <input
              id="yt-topic-input"
              type="text"
              value={ytTopic}
              onChange={(e) => setYtTopic(e.target.value)}
              placeholder="Enter your video topic (e.g. Next.js 15 Tutorial)..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            <button
              id="yt-generate-btn"
              onClick={generateYtKit}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center gap-2 shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Generate SEO Titles & Tags
            </button>
          </div>

          {generatedTitles.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">High CTR Video Titles</h3>
                <div className="space-y-2">
                  {generatedTitles.map((t, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs font-medium text-slate-900 dark:text-white flex items-center justify-between gap-3"
                    >
                      <span className="truncate">{t}</span>
                      <button
                        onClick={() => copyVal(t, `yt-title-${idx}`)}
                        className="text-xs text-indigo-500 hover:underline shrink-0"
                      >
                        {copied === `yt-title-${idx}` ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Optimized Video Tags</h3>
                  <button
                    onClick={() => copyVal(generatedTags.join(', '), 'all-tags')}
                    className="text-xs text-indigo-500 hover:underline"
                  >
                    {copied === 'all-tags' ? 'Copied all' : 'Copy comma-separated'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {generatedTags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
