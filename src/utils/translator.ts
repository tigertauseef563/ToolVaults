export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  speechLang: string;
}

export const TRANSLATION_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', speechLang: 'en-US' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechLang: 'hi-IN' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', speechLang: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', speechLang: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', speechLang: 'de-DE' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', speechLang: 'ar-SA' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', speechLang: 'ja-JP' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', speechLang: 'ko-KR' },
  { code: 'zh-CN', name: 'Chinese (Simplified)', nativeName: '简体中文', speechLang: 'zh-CN' },
  { code: 'zh-TW', name: 'Chinese (Traditional)', nativeName: '繁體中文', speechLang: 'zh-TW' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', speechLang: 'pt-BR' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', speechLang: 'ru-RU' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', speechLang: 'it-IT' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', speechLang: 'tr-TR' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechLang: 'bn-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechLang: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechLang: 'te-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechLang: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechLang: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechLang: 'pa-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechLang: 'ur-PK' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', speechLang: 'nl-NL' },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', speechLang: 'pl-PL' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', speechLang: 'vi-VN' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', speechLang: 'th-TH' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', speechLang: 'id-ID' },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', speechLang: 'ms-MY' },
  { code: 'sv', name: 'Swedish', nativeName: 'Svenska', speechLang: 'sv-SE' },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', speechLang: 'el-GR' },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', speechLang: 'uk-UA' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', speechLang: 'he-IL' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', speechLang: 'fa-IR' },
];

export function detectScriptLanguage(text: string): string {
  const sample = text.trim();
  if (!sample) return 'en';

  if (/[\u0900-\u097F]/.test(sample)) return 'hi';
  if (/[\u0980-\u09FF]/.test(sample)) return 'bn';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te';
  if (/[\u0A80-\u0AFF]/.test(sample)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(sample)) return 'pa';
  if (/[\u0600-\u06FF]/.test(sample)) return 'ar';
  if (/[\u0590-\u05FF]/.test(sample)) return 'he';
  if (/[\u0E00-\u0E7F]/.test(sample)) return 'th';
  if (/[\u0370-\u03FF]/.test(sample)) return 'el';
  if (/[\u0400-\u04FF]/.test(sample)) return 'ru';
  if (/[\u3040-\u30FF]/.test(sample)) return 'ja';
  if (/[\uAC00-\uD7AF]/.test(sample)) return 'ko';
  if (/[\u4E00-\u9FFF]/.test(sample)) return 'zh-CN';

  const lower = ` ${sample.toLowerCase()} `;
  if (/\b(hola|gracias|buenos|buenas|cómo|estás|amigo|para|por favor|adiós)\b/.test(lower) || /[ñ¿¡]/.test(sample)) return 'es';
  if (/\b(bonjour|merci|comment|avec|pourquoi|être|très|salut|bonsoir)\b/.test(lower)) return 'fr';
  if (/\b(hallo|danke|bitte|nicht|und|ich|wie geht|guten|morgen)\b/.test(lower) || /ß/.test(sample)) return 'de';
  if (/\b(olá|obrigado|obrigada|você|bom dia|tudo bem|boa noite)\b/.test(lower)) return 'pt';
  if (/\b(ciao|grazie|buongiorno|per favore|come stai|buonasera)\b/.test(lower)) return 'it';
  if (/\b(merhaba|teşekkür|nasılsın|lütfen|günaydın)\b/.test(lower)) return 'tr';

  return 'en';
}

function isNonLatin(text: string): boolean {
  return /[\u0370-\u06FF\u0900-\u0EFF\u3040-\u9FFF\uAC00-\uD7AF]/.test(text);
}

function toWmCloudCode(code: string): string {
  if (code === 'zh-CN' || code === 'zh-TW') return 'zh';
  return code;
}

const VALID_CODES = new Set(TRANSLATION_LANGUAGES.map((l) => l.code));

async function detectLatinLanguageRemote(sample: string, targetLang: string): Promise<string | null> {
  const snippet = sample.trim().slice(0, 140);
  if (!snippet) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const pivotTarget = targetLang === 'en' ? 'hi' : 'en';
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(snippet)}&langpair=${encodeURIComponent(`autodetect|${pivotTarget}`)}`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const detected = data?.responseData?.detectedLanguage;
    if (typeof detected === 'string' && detected) {
      const base = detected.split('-')[0];
      if (VALID_CODES.has(detected)) return detected;
      if (VALID_CODES.has(base)) return base;
    }
  } catch {
    // ignore timeout / offline
  }
  return null;
}

function splitLinesPreservingFormat(text: string, maxChunkLen = 700): string[] {
  const lines = text.split('\n');
  const groups: string[] = [];
  let buffer = '';

  for (const line of lines) {
    if (line.length > maxChunkLen) {
      if (buffer) {
        groups.push(buffer);
        buffer = '';
      }
      const sentences = line.match(/[^.!?]+[.!?]*\s*/g) || [line];
      let sentBuf = '';
      for (const s of sentences) {
        if ((sentBuf + s).length > maxChunkLen) {
          if (sentBuf) groups.push(sentBuf.trim());
          if (s.length > maxChunkLen) {
            for (let i = 0; i < s.length; i += maxChunkLen) {
              groups.push(s.slice(i, i + maxChunkLen));
            }
            sentBuf = '';
          } else {
            sentBuf = s;
          }
        } else {
          sentBuf += s;
        }
      }
      if (sentBuf) groups.push(sentBuf.trim());
    } else {
      const candidate = buffer ? `${buffer}\n${line}` : line;
      if (candidate.length > maxChunkLen) {
        groups.push(buffer);
        buffer = line;
      } else {
        buffer = candidate;
      }
    }
  }
  if (buffer) groups.push(buffer);
  return groups;
}

async function translateLineViaWmCloud(line: string, src: string, tgt: string): Promise<string> {
  if (!line.trim()) return line;
  const s = toWmCloudCode(src);
  const t = toWmCloudCode(tgt);
  if (s === t) return line;

  const callWm = async (fromCode: string, toCode: string, content: string): Promise<string> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch('https://translate.wmcloud.org/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        source_language: fromCode,
        target_language: toCode,
        content,
        format: 'text',
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`WMCloud status ${res.status}`);
    }
    const data = await res.json();
    if (!data?.translation || typeof data.translation !== 'string') {
      throw new Error('Empty WMCloud translation');
    }
    return data.translation;
  };

  try {
    return await callWm(s, t, line);
  } catch (err) {
    // Pivot through English if direct non-English pair isn't directly registered
    if (s !== 'en' && t !== 'en') {
      const englishMid = await callWm(s, 'en', line);
      return await callWm('en', t, englishMid);
    }
    throw err;
  }
}

async function translateChunkViaGoogleGtx(text: string, src: string, tgt: string): Promise<{ text: string; detected?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(src)}&tl=${encodeURIComponent(tgt)}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await fetch(url, { signal: controller.signal });
  clearTimeout(timer);
  if (!res.ok) throw new Error(`GTX ${res.status}`);
  const data = await res.json();
  const segments = Array.isArray(data?.[0]) ? data[0] : null;
  if (!segments) throw new Error('Invalid GTX response');
  const translated = segments.map((seg: any) => seg?.[0] || '').join('');
  if (!translated.trim()) throw new Error('Empty GTX response');
  return {
    text: translated,
    detected: typeof data?.[2] === 'string' ? data[2] : undefined,
  };
}

function isPoisonedMemoryMatch(candidate: string, original: string): boolean {
  const tr = candidate.trim();
  const orig = original.trim();
  if (!tr) return true;
  if (/^test\d*$/i.test(tr)) return true;
  if (/<g\s+id=|<x\s+id=/i.test(tr)) return true;
  if (tr.toUpperCase().includes('MYMEMORY WARNING')) return true;
  if (tr.toLowerCase() === orig.toLowerCase() && orig.length > 2) return true;
  return false;
}

async function translateChunkViaMyMemory(text: string, src: string, tgt: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(`${src}|${tgt}`)}`;
  const res = await fetch(url, { signal: controller.signal });
  clearTimeout(timer);
  if (!res.ok) throw new Error(`MyMemory ${res.status}`);
  const data = await res.json();

  // Prefer official MT! machine translation match if available (immune to user spam)
  const matches = Array.isArray(data?.matches) ? data.matches : [];
  const mtMatch = matches.find(
    (m: any) => m?.['created-by'] === 'MT!' && typeof m?.translation === 'string' && !isPoisonedMemoryMatch(m.translation, text)
  );
  if (mtMatch?.translation) return mtMatch.translation;

  const primary = data?.responseData?.translatedText;
  if (typeof primary === 'string' && !isPoisonedMemoryMatch(primary, text)) {
    return primary;
  }

  const cleanHuman = matches.find(
    (m: any) => typeof m?.translation === 'string' && !isPoisonedMemoryMatch(m.translation, text)
  );
  if (cleanHuman?.translation) return cleanHuman.translation;

  throw new Error('No clean translation returned');
}

export interface TranslateTextOptions {
  text: string;
  sourceLang: string; // 'auto' or language code
  targetLang: string;
}

export interface TranslateTextResult {
  translatedText: string;
  detectedSourceLang: string;
  provider: 'wmcloud' | 'google' | 'mymemory' | 'identity';
}

export async function translateText({
  text,
  sourceLang,
  targetLang,
}: TranslateTextOptions): Promise<TranslateTextResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    return { translatedText: '', detectedSourceLang: sourceLang === 'auto' ? 'en' : sourceLang, provider: 'identity' };
  }

  let resolvedSrc = sourceLang;
  if (sourceLang === 'auto') {
    const heuristic = detectScriptLanguage(trimmed);
    if (isNonLatin(trimmed) || heuristic !== 'en') {
      resolvedSrc = heuristic;
    } else {
      const remoteDetected = await detectLatinLanguageRemote(trimmed, targetLang);
      resolvedSrc = remoteDetected || heuristic;
    }
  }

  if (toWmCloudCode(resolvedSrc) === toWmCloudCode(targetLang) && resolvedSrc === targetLang) {
    return { translatedText: text, detectedSourceLang: resolvedSrc, provider: 'identity' };
  }

  // Translate line-by-line within Wikimedia MinT (preserves exact newlines & handles paragraphs cleanly)
  const lines = trimmed.split('\n');
  try {
    const translatedLines = await Promise.all(
      lines.map(async (line) => {
        if (!line.trim()) return '';
        const chunks = splitLinesPreservingFormat(line, 650);
        const parts = await Promise.all(chunks.map((c) => translateLineViaWmCloud(c, resolvedSrc, targetLang)));
        return parts.join(' ');
      })
    );
    return {
      translatedText: translatedLines.join('\n'),
      detectedSourceLang: resolvedSrc,
      provider: 'wmcloud',
    };
  } catch {
    // Fallback 1: Google GTX (works directly on user browsers)
    try {
      const chunks = splitLinesPreservingFormat(trimmed, 900);
      let detectedFromGtx = resolvedSrc;
      const gtxParts = await Promise.all(
        chunks.map(async (chunk) => {
          const res = await translateChunkViaGoogleGtx(chunk, sourceLang === 'auto' ? 'auto' : resolvedSrc, targetLang);
          if (res.detected && VALID_CODES.has(res.detected)) detectedFromGtx = res.detected;
          return res.text;
        })
      );
      return {
        translatedText: gtxParts.join('\n'),
        detectedSourceLang: detectedFromGtx,
        provider: 'google',
      };
    } catch {
      // Fallback 2: Clean MyMemory (filtering out spam matches)
      const chunks = splitLinesPreservingFormat(trimmed, 420);
      const mmParts: string[] = [];
      for (const chunk of chunks) {
        const res = await translateChunkViaMyMemory(chunk, resolvedSrc, targetLang);
        mmParts.push(res);
      }
      return {
        translatedText: mmParts.join('\n'),
        detectedSourceLang: resolvedSrc,
        provider: 'mymemory',
      };
    }
  }
}
