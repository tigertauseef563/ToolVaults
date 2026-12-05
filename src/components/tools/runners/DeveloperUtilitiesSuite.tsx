import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Hash,
  Binary,
  ShieldAlert,
  KeyRound,
  Sparkles,
  RefreshCw,
  Code2,
  Link as LinkIcon
} from 'lucide-react';
import { api } from '../../../services/api';

interface DeveloperUtilitiesSuiteProps {
  initialTool?: 'base64' | 'jwt' | 'hash' | 'uuid' | 'regex' | 'url';
}

export const DeveloperUtilitiesSuite: React.FC<DeveloperUtilitiesSuiteProps> = ({ initialTool = 'base64' }) => {
  const [activeTab, setActiveTab] = useState<'base64' | 'jwt' | 'hash' | 'uuid' | 'regex' | 'url'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);

  // 1. Base64 state
  const [b64Input, setB64Input] = useState('ToolVault: Secure Developer Utilities');
  const [b64Output, setB64Output] = useState('');
  const [b64Mode, setB64Mode] = useState<'encode' | 'decode'>('encode');

  // 2. JWT state
  const [jwtInput, setJwtInput] = useState(
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlZhdWx0IFVzZXIiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE1MTYyMzkwMjIsImV4cCI6MTk5OTk5OTk5OX0.4flgW_i6Y5s2W78b8l2o0L_p_5wQx1m-rZqN3A6X9vY'
  );
  const [jwtHeader, setJwtHeader] = useState<string>('');
  const [jwtPayload, setJwtPayload] = useState<string>('');
  const [jwtExpired, setJwtExpired] = useState<boolean | null>(null);

  // 3. Hash state
  const [hashInput, setHashInput] = useState('ToolVault High Speed Hash Engine');
  const [hashAlgorithm, setHashAlgorithm] = useState<'SHA-256' | 'SHA-512' | 'SHA-1'>('SHA-256');
  const [hashOutput, setHashOutput] = useState('');

  // 4. UUID state
  const [uuidList, setUuidList] = useState<string[]>([]);
  const [uuidCount, setUuidCount] = useState(5);
  const [uuidHyphens, setUuidHyphens] = useState(true);
  const [uuidUppercase, setUuidUppercase] = useState(false);

  // 5. Regex Tester State
  const [regexPattern, setRegexPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [regexFlags, setRegexFlags] = useState({ g: true, i: true, m: false });
  const [regexTestString, setRegexTestString] = useState(
    'Contact our engineering team at support@toolvault.dev or sales-inquiries@cloudvault.io for assistance.'
  );
  const [regexMatches, setRegexMatches] = useState<Array<{ match: string; index: number; groups: string[] }>>([]);
  const [regexError, setRegexError] = useState<string | null>(null);
  const [regexReplaceWith, setRegexReplaceWith] = useState('[REDACTED EMAIL]');
  const [regexReplacedOutput, setRegexReplacedOutput] = useState('');

  // 6. URL Encoder/Decoder State
  const [urlInput, setUrlInput] = useState('https://toolvault.dev/search?category=developer&query=react native+hooks&sort=top');
  const [urlMode, setUrlMode] = useState<'encode' | 'decode'>('encode');
  const [urlOutput, setUrlOutput] = useState('');
  const [parsedParams, setParsedParams] = useState<Array<{ key: string; value: string }>>([]);

  // Base64 actions
  const processBase64 = (text: string, mode: 'encode' | 'decode') => {
    try {
      if (mode === 'encode') {
        const encoded = btoa(unescape(encodeURIComponent(text)));
        setB64Output(encoded);
      } else {
        const decoded = decodeURIComponent(escape(atob(text)));
        setB64Output(decoded);
      }
    } catch {
      setB64Output('Error: Invalid base64 encoding sequence.');
    }
  };

  // JWT parse action
  const processJwt = (token: string) => {
    try {
      const parts = token.trim().split('.');
      if (parts.length < 2) {
        setJwtHeader('Invalid JWT format (requires 3 parts separated by dots)');
        setJwtPayload('');
        setJwtExpired(null);
        return;
      }
      const headerObj = JSON.parse(atob(parts[0].replace(/-/g, '+').replace(/_/g, '/')));
      const payloadObj = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));

      setJwtHeader(JSON.stringify(headerObj, null, 2));
      setJwtPayload(JSON.stringify(payloadObj, null, 2));

      if (payloadObj.exp) {
        const isExp = Date.now() >= payloadObj.exp * 1000;
        setJwtExpired(isExp);
      } else {
        setJwtExpired(null);
      }
    } catch (e: any) {
      setJwtHeader(`Failed to parse JWT: ${e.message}`);
      setJwtPayload('');
      setJwtExpired(null);
    }
  };

  // Hash action
  const computeHash = async (text: string, algo: string) => {
    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await crypto.subtle.digest(algo, data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
      setHashOutput(hashHex);
    } catch {
      setHashOutput('Crypto subtle hashing failed');
    }
  };

  // UUID generator
  const generateUuids = () => {
    const list: string[] = [];
    for (let i = 0; i < uuidCount; i++) {
      let u = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
      if (!uuidHyphens) u = u.replace(/-/g, '');
      if (uuidUppercase) u = u.toUpperCase();
      list.push(u);
    }
    setUuidList(list);
  };

  // Regex evaluator
  const evaluateRegex = () => {
    setRegexError(null);
    try {
      let flags = '';
      if (regexFlags.g) flags += 'g';
      if (regexFlags.i) flags += 'i';
      if (regexFlags.m) flags += 'm';

      const re = new RegExp(regexPattern, flags);
      const matches: Array<{ match: string; index: number; groups: string[] }> = [];

      if (regexFlags.g) {
        let match;
        let count = 0;
        while ((match = re.exec(regexTestString)) !== null && count < 100) {
          matches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
          count++;
          if (match.index === re.lastIndex) re.lastIndex++;
        }
      } else {
        const match = re.exec(regexTestString);
        if (match) {
          matches.push({
            match: match[0],
            index: match.index,
            groups: match.slice(1)
          });
        }
      }

      setRegexMatches(matches);
      setRegexReplacedOutput(regexTestString.replace(re, regexReplaceWith));
    } catch (err: any) {
      setRegexError(err.message || 'Invalid regular expression syntax');
      setRegexMatches([]);
    }
  };

  // URL encoder/decoder evaluator
  const processUrl = () => {
    try {
      if (urlMode === 'encode') {
        setUrlOutput(encodeURIComponent(urlInput));
      } else {
        setUrlOutput(decodeURIComponent(urlInput));
      }

      // Parse query params if available
      try {
        const urlToParse = urlInput.startsWith('http') ? urlInput : `https://example.com/${urlInput.startsWith('?') ? '' : '?'}${urlInput}`;
        const u = new URL(urlToParse);
        const params: Array<{ key: string; value: string }> = [];
        u.searchParams.forEach((value, key) => {
          params.push({ key, value });
        });
        setParsedParams(params);
      } catch {
        setParsedParams([]);
      }
    } catch {
      setUrlOutput('Error: Unable to encode/decode URL string.');
      setParsedParams([]);
    }
  };

  useEffect(() => {
    processBase64(b64Input, b64Mode);
  }, [b64Input, b64Mode]);

  useEffect(() => {
    processJwt(jwtInput);
  }, [jwtInput]);

  useEffect(() => {
    computeHash(hashInput, hashAlgorithm);
  }, [hashInput, hashAlgorithm]);

  useEffect(() => {
    generateUuids();
  }, [uuidCount, uuidHyphens, uuidUppercase]);

  useEffect(() => {
    evaluateRegex();
  }, [regexPattern, regexFlags, regexTestString, regexReplaceWith]);

  useEffect(() => {
    processUrl();
  }, [urlInput, urlMode]);

  const copyVal = (val: string, tag: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopied(tag);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div id="developer-tools-runner" className="space-y-6">
      {/* Sub-tab navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
        {[
          { id: 'base64', label: 'Base64 Encoder/Decoder', icon: Binary },
          { id: 'jwt', label: 'JWT Token Inspector', icon: KeyRound },
          { id: 'hash', label: 'Cryptographic Hasher', icon: Hash },
          { id: 'uuid', label: 'UUID / GUID Generator', icon: Sparkles },
          { id: 'regex', label: 'Regex Tester & Replace', icon: Code2 },
          { id: 'url', label: 'URL Encoder / Decoder', icon: LinkIcon }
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

      {/* 1. Base64 */}
      {activeTab === 'base64' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button
              onClick={() => setB64Mode('encode')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                b64Mode === 'encode'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Encode to Base64
            </button>
            <button
              onClick={() => setB64Mode('decode')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                b64Mode === 'decode'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Decode Base64
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {b64Mode === 'encode' ? 'Plaintext Input' : 'Base64 Encoded Input'}
              </label>
              <textarea
                rows={7}
                value={b64Input}
                onChange={(e) => setB64Input(e.target.value)}
                className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-indigo-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {b64Mode === 'encode' ? 'Base64 Result' : 'Decoded Output'}
                </label>
                <button
                  onClick={() => copyVal(b64Output, 'b64')}
                  className="text-xs text-indigo-500 hover:underline flex items-center gap-1"
                >
                  {copied === 'b64' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copied === 'b64' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <textarea
                rows={7}
                readOnly
                value={b64Output}
                className="w-full p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. JWT Inspector */}
      {activeTab === 'jwt' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Encoded JWT Token String
            </label>
            <textarea
              rows={3}
              value={jwtInput}
              onChange={(e) => setJwtInput(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-bold text-rose-500 uppercase tracking-wider block mb-1">
                Header (Algorithm & Type)
              </span>
              <pre className="p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white overflow-x-auto min-h-[140px]">
                {jwtHeader}
              </pre>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">
                  Payload (Claims & Expiration)
                </span>
                {jwtExpired !== null && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                      jwtExpired
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {jwtExpired ? 'TOKEN EXPIRED' : 'TOKEN ACTIVE'}
                  </span>
                )}
              </div>
              <pre className="p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white overflow-x-auto min-h-[140px]">
                {jwtPayload}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* 3. Hasher */}
      {activeTab === 'hash' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {(['SHA-256', 'SHA-512', 'SHA-1'] as const).map((algo) => (
                <button
                  key={algo}
                  onClick={() => setHashAlgorithm(algo)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    hashAlgorithm === algo
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {algo}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-400">Browser WebCrypto API</span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Input Text to Digest
            </label>
            <textarea
              rows={4}
              value={hashInput}
              onChange={(e) => setHashInput(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Calculated {hashAlgorithm} Digest (Hexadecimal)
              </label>
              <button
                onClick={() => copyVal(hashOutput, 'hash')}
                className="text-xs text-indigo-500 hover:underline flex items-center gap-1"
              >
                {copied === 'hash' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                {copied === 'hash' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white break-all select-all">
              {hashOutput}
            </div>
          </div>
        </div>
      )}

      {/* 4. UUID Generator */}
      {activeTab === 'uuid' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 mr-2">Quantity:</label>
                <select
                  value={uuidCount}
                  onChange={(e) => setUuidCount(Number(e.target.value))}
                  className="px-2 py-1 text-xs rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="1">1 UUID</option>
                  <option value="5">5 UUIDs</option>
                  <option value="10">10 UUIDs</option>
                  <option value="25">25 UUIDs</option>
                </select>
              </div>

              <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uuidHyphens}
                  onChange={(e) => setUuidHyphens(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                Include Hyphens
              </label>

              <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uuidUppercase}
                  onChange={(e) => setUuidUppercase(e.target.checked)}
                  className="rounded text-indigo-600"
                />
                Uppercase
              </label>
            </div>

            <button
              onClick={generateUuids}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-500 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Regenerate
            </button>
          </div>

          <div className="space-y-2">
            {uuidList.map((uuid, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-xs text-slate-900 dark:text-white"
              >
                <span>{uuid}</span>
                <button
                  onClick={() => copyVal(uuid, `uuid-${i}`)}
                  className="text-xs text-indigo-500 hover:underline flex items-center gap-1"
                >
                  {copied === `uuid-${i}` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copied === `uuid-${i}` ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Regex Tester */}
      {activeTab === 'regex' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Regular Expression Pattern
              </label>
              <div className="flex items-center rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1 font-mono text-sm">
                <span className="text-slate-400 select-none mr-1">/</span>
                <input
                  type="text"
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  className="w-full py-1 text-xs font-mono bg-transparent border-none outline-hidden text-slate-900 dark:text-white"
                />
                <span className="text-slate-400 select-none ml-1">/</span>
              </div>
            </div>

            <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 h-[38px]">
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regexFlags.g}
                  onChange={(e) => setRegexFlags({ ...regexFlags, g: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <span>g</span>
              </label>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regexFlags.i}
                  onChange={(e) => setRegexFlags({ ...regexFlags, i: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <span>i</span>
              </label>
              <label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={regexFlags.m}
                  onChange={(e) => setRegexFlags({ ...regexFlags, m: e.target.checked })}
                  className="rounded text-indigo-600"
                />
                <span>m</span>
              </label>
            </div>
          </div>

          {regexError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{regexError}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Test String</label>
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-bold">
                {regexMatches.length} match{regexMatches.length !== 1 ? 'es' : ''} found
              </span>
            </div>
            <textarea
              rows={4}
              value={regexTestString}
              onChange={(e) => setRegexTestString(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
          </div>

          {/* Matches itemized */}
          {regexMatches.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Extracted Matches & Positions:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                {regexMatches.map((m, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono flex items-center justify-between"
                  >
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold truncate mr-2">{m.match}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">index: {m.index}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Substitution tool */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Substitution / Replacement
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={regexReplaceWith}
                onChange={(e) => setRegexReplaceWith(e.target.value)}
                placeholder="Replacement string..."
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono"
              />
              <button
                onClick={() => copyVal(regexReplacedOutput, 'regex-replace')}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
              >
                {copied === 'regex-replace' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Copy Output</span>
              </button>
            </div>
            <div className="p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white max-h-28 overflow-y-auto">
              {regexReplacedOutput}
            </div>
          </div>
        </div>
      )}

      {/* 6. URL Encoder / Decoder */}
      {activeTab === 'url' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <button
              onClick={() => setUrlMode('encode')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                urlMode === 'encode'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Encode (RFC 3986)
            </button>
            <button
              onClick={() => setUrlMode('decode')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                urlMode === 'decode'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              Decode URL
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {urlMode === 'encode' ? 'Raw URL / String Input' : 'Encoded URI Component Input'}
              </label>
              <textarea
                rows={6}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                className="w-full p-3 text-xs font-mono rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-indigo-500"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {urlMode === 'encode' ? 'Encoded URI Output' : 'Decoded String Output'}
                </label>
                <button
                  onClick={() => copyVal(urlOutput, 'url')}
                  className="text-xs text-indigo-500 hover:underline flex items-center gap-1"
                >
                  {copied === 'url' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                  {copied === 'url' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <textarea
                rows={6}
                readOnly
                value={urlOutput}
                className="w-full p-3 text-xs font-mono rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* URL Parameters Table */}
          {parsedParams.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Parsed Query Parameters ({parsedParams.length}):
              </span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {parsedParams.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-900 text-xs">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{p.key}</span>
                    <span className="font-mono text-slate-600 dark:text-slate-300 truncate max-w-xs">{p.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
