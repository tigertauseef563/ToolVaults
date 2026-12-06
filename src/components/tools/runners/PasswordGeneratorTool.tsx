import React, { useState, useEffect } from 'react';
import { Copy, Check, RefreshCw, ShieldCheck, Key, Sliders, CheckCircle2 } from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

export const PasswordGeneratorTool: React.FC = () => {
  const [length, setLength] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [password, setPassword] = useState('');
  const [batchPasswords, setBatchPasswords] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<'random' | 'passphrase'>('random');

  const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const LOWER = 'abcdefghijklmnopqrstuvwxyz';
  const NUMBERS = '0123456789';
  const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const AMBIGUOUS = /[ilLI|`1oO0]/g;

  const WORDS = [
    'aurora', 'beacon', 'cascade', 'delta', 'echo', 'falcon', 'galaxy', 'horizon',
    'infinite', 'jupiter', 'kinetic', 'lunar', 'matrix', 'nebula', 'orbit', 'pulsar',
    'quantum', 'radar', 'stellar', 'titan', 'umbra', 'vortex', 'warp', 'zenith'
  ];

  const generate = () => {
    if (mode === 'passphrase') {
      const randNums = new Uint32Array(5);
      window.crypto.getRandomValues(randNums);
      const selectedWords: string[] = [];
      for (let i = 0; i < 4; i++) {
        const word = WORDS[randNums[i] % WORDS.length];
        selectedWords.push(word.charAt(0).toUpperCase() + word.slice(1));
      }
      const suffix = (randNums[4] % 90) + 10;
      setPassword(`${selectedWords.join('-')}-${suffix}`);
      return;
    }

    let chars = '';
    if (useUpper) chars += UPPER;
    if (useLower) chars += LOWER;
    if (useNumbers) chars += NUMBERS;
    if (useSymbols) chars += SYMBOLS;

    if (!chars) chars = LOWER;

    if (excludeAmbiguous) {
      chars = chars.replace(AMBIGUOUS, '');
    }

    let res = '';
    const array = new Uint32Array(length);
    window.crypto.getRandomValues(array);
    for (let i = 0; i < length; i++) {
      res += chars[array[i] % chars.length];
    }
    setPassword(res);

    // Generate batch
    const batch: string[] = [];
    for (let b = 0; b < 4; b++) {
      let bRes = '';
      const bArray = new Uint32Array(length);
      window.crypto.getRandomValues(bArray);
      for (let i = 0; i < length; i++) {
        bRes += chars[bArray[i] % chars.length];
      }
      batch.push(bRes);
    }
    setBatchPasswords(batch);
  };

  useEffect(() => {
    generate();
  }, [length, useUpper, useLower, useNumbers, useSymbols, excludeAmbiguous, mode]);

  const copyToClipboard = (text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    api.logHistory({
      toolId: 'tool-pass-gen',
      toolName: 'Password Generator',
      toolSlug: 'password-generator',
      status: 'completed',
      details: 'Generated cryptographically secure random password'
    });
  };

  // Strength score derived from actual generated password
  const getStrength = () => {
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSymbol = /[^A-Za-z0-9]/.test(password);
    const classes = [hasUpper, hasLower, hasDigit, hasSymbol].filter(Boolean).length;

    if (password.length >= 20 && classes >= 4) return { label: 'Military-Grade', color: 'bg-emerald-500', width: '100%' };
    if (password.length >= 14 && classes >= 3) return { label: 'Very Strong', color: 'bg-emerald-500', width: '85%' };
    if (password.length >= 10 && classes >= 2) return { label: 'Strong', color: 'bg-indigo-500', width: '65%' };
    if (password.length >= 7) return { label: 'Moderate', color: 'bg-amber-500', width: '45%' };
    return { label: 'Weak', color: 'bg-rose-500', width: '20%' };
  };

  const strength = getStrength();

  return (
    <div id="password-generator-runner" className="space-y-6 max-w-2xl mx-auto">
      {/* Primary Password Display Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5 text-indigo-400" />
            Generated Secure Token
          </span>
          <span className="text-xs font-bold text-emerald-400 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            {strength.label}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
          <div className="font-mono text-base sm:text-xl font-bold tracking-wider break-all text-indigo-300">
            {password}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              id="pass-refresh-btn"
              onClick={generate}
              className="p-2.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Regenerate password"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              id="pass-copy-btn"
              onClick={() => copyToClipboard(password)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-md shadow-indigo-600/30"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Strength Progress Bar */}
        <div className="space-y-1">
          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div className={`h-full transition-all duration-300 ${strength.color}`} style={{ width: strength.width }} />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-xs">
        {/* Mode Toggle */}
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            onClick={() => setMode('random')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mode === 'random' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'
            }`}
          >
            Random Cryptographic
          </button>
          <button
            onClick={() => setMode('passphrase')}
            className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              mode === 'passphrase' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs' : 'text-slate-500'
            }`}
          >
            Memorable Passphrase
          </button>
        </div>

        {mode === 'random' && (
          <>
            {/* Length slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-2">
                <label htmlFor="pass-length-slider" className="text-slate-700 dark:text-slate-300">Password Length</label>
                <span className="text-indigo-600 dark:text-indigo-400 font-mono text-sm">{length} characters</span>
              </div>
              <input
                id="pass-length-slider"
                type="range"
                min="6"
                max="48"
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                <span>6 min</span>
                <span>16 standard</span>
                <span>32 high-security</span>
                <span>48 max</span>
              </div>
            </div>

            {/* Character Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={useUpper}
                  onChange={(e) => setUseUpper(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Uppercase Letters (A-Z)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={useLower}
                  onChange={(e) => setUseLower(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Lowercase Letters (a-z)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={useNumbers}
                  onChange={(e) => setUseNumbers(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Numbers (0-9)</span>
              </label>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={useSymbols}
                  onChange={(e) => setUseSymbols(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Special Symbols (!@#$)</span>
              </label>

              <label className="sm:col-span-2 flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer text-xs font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={excludeAmbiguous}
                  onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span>Exclude ambiguous characters (like 0, O, l, 1, I)</span>
              </label>
            </div>
          </>
        )}

        {/* Batch Generated Variations */}
        {batchPasswords.length > 0 && mode === 'random' && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Alternative Options
            </p>
            <div className="space-y-1.5">
              {batchPasswords.map((bPass, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs font-mono text-slate-700 dark:text-slate-300"
                >
                  <span className="truncate max-w-[80%]">{bPass}</span>
                  <button
                    onClick={() => copyToClipboard(bPass)}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline text-[11px] font-sans"
                  >
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
