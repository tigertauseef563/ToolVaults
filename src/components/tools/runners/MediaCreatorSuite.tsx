import React, { useState, useRef, useEffect } from 'react';
import {
  Youtube,
  Film,
  AudioLines,
  Mic,
  Download,
  Copy,
  Check,
  Play,
  Square,
  Camera,
  Scissors,
  Upload,
  AlertCircle,
  Sparkles,
  Volume2,
  Monitor,
  Pause,
} from 'lucide-react';
import { api } from '../../../services/api';

export type MediaCreatorMode =
  | 'yt-thumbnail'
  | 'video-extractor'
  | 'audio-cutter'
  | 'screen-recorder';

interface MediaCreatorSuiteProps {
  initialMode?: MediaCreatorMode;
}

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataByteLength = length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataByteLength, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = url.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = url.pathname.split('/').filter(Boolean);
    const idx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
    if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
      return parts[idx + 1];
    }
  } catch {
    return null;
  }
  return null;
}

function getAudioContextCtor(): typeof AudioContext | null {
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

export const MediaCreatorSuite: React.FC<MediaCreatorSuiteProps> = ({
  initialMode = 'yt-thumbnail',
}) => {
  const [mode, setMode] = useState<MediaCreatorMode>(initialMode);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setStatusMsg(null);
    setErrorMsg(null);
  }, [initialMode]);

  // -------------------------------------------------------
  // 1. YouTube Thumbnail & Asset Downloader
  // -------------------------------------------------------
  const [ytInput, setYtInput] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [ytStartSec, setYtStartSec] = useState(0);
  const [copiedEmbed, setCopiedEmbed] = useState(false);

  const ytId = extractYouTubeId(ytInput);
  const ytThumbnails = ytId
    ? [
        { key: 'maxresdefault', label: 'MaxRes HD', dims: '1280 × 720', url: `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg` },
        { key: 'sddefault', label: 'Standard SD', dims: '640 × 480', url: `https://i.ytimg.com/vi/${ytId}/sddefault.jpg` },
        { key: 'hqdefault', label: 'High Quality', dims: '480 × 360', url: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` },
        { key: 'mqdefault', label: 'Medium Preview', dims: '320 × 180', url: `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` },
      ]
    : [];

  const handleDownloadYtThumb = async (thumbUrl: string, qualityKey: string) => {
    if (!ytId) return;
    setErrorMsg(null);
    try {
      const res = await fetch(thumbUrl, { mode: 'cors' });
      if (!res.ok) throw new Error('Thumbnail unavailable at this resolution.');
      const blob = await res.blob();
      triggerBlobDownload(blob, `yt-${ytId}-${qualityKey}.jpg`);
      setStatusMsg(`Downloaded ${qualityKey} thumbnail for video ${ytId}.`);
      api.logHistory({
        toolId: 'tool-yt-thumbnail',
        toolName: 'YouTube Thumbnail & Asset Downloader',
        toolSlug: 'yt-thumbnail-downloader',
        status: 'completed',
        details: `Downloaded ${qualityKey} thumbnail (${ytId})`,
      });
    } catch {
      setErrorMsg(
        'Direct CORS image fetch was blocked by your network or this video does not have a MaxRes frame. Try HQ or Standard quality.'
      );
    }
  };

  const ytEmbedSnippet = ytId
    ? `<iframe width="560" height="315" src="https://www.youtube.com/embed/${ytId}${
        ytStartSec > 0 ? `?start=${ytStartSec}` : ''
      }" title="YouTube video player" frameborder="0" allowfullscreen></iframe>`
    : '';

  // -------------------------------------------------------
  // 2. Video to Audio & Frame Extractor
  // -------------------------------------------------------
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [capturedFrames, setCapturedFrames] = useState<Array<{ time: string; dataUrl: string }>>([]);
  const [extractingAudio, setExtractingAudio] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setCapturedFrames([]);
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(file);
    setVideoUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleGenerateSampleVideo = async () => {
    setErrorMsg(null);
    setStatusMsg('Generating 3-second local sample clip...');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d')!;
      const stream = canvas.captureStream(30);

      // Attach gentle Web Audio tone
      const AudioCtx = getAudioContextCtor();
      if (!AudioCtx) throw new Error('Web Audio API unavailable');
      const audioCtx = new AudioCtx();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const dest = audioCtx.createMediaStreamDestination();
      osc.type = 'triangle';
      osc.frequency.value = 330;
      gain.gain.value = 0.08;
      osc.connect(gain).connect(dest);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      osc.start();

      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      const done = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: chunks[0]?.type || 'video/webm' }));
      });

      recorder.start();
      let frame = 0;
      const timer = window.setInterval(() => {
        frame++;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, 640, 360);
        ctx.fillStyle = '#4f46e5';
        ctx.beginPath();
        ctx.arc(80 + ((frame * 8) % 480), 180, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(`ToolVault Sample Frame #${frame}`, 150, 90);
      }, 33);

      setTimeout(() => {
        window.clearInterval(timer);
        osc.stop();
        audioCtx.close().catch(() => {});
        recorder.stop();
      }, 2200);

      const blob = await done;
      const file = new File([blob], 'toolvault-sample-clip.webm', { type: blob.type });
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      setVideoFile(file);
      setVideoUrl(URL.createObjectURL(file));
      setCapturedFrames([]);
      setStatusMsg('Loaded generated sample video. Scrub & capture PNG frames or extract WAV audio!');
    } catch {
      setErrorMsg('Your browser could not generate a MediaRecorder sample clip. Upload an MP4 or WebM video instead.');
    }
  };

  const handleCaptureFrame = () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth) {
      setErrorMsg('Load a video first to capture frames.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth;
    canvas.height = vid.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');
    const timeStr = `${vid.currentTime.toFixed(2)}s`;
    setCapturedFrames((prev) => [{ time: timeStr, dataUrl }, ...prev].slice(0, 8));
    setStatusMsg(`Captured PNG frame at ${timeStr} (${canvas.width}×${canvas.height}).`);
    api.logHistory({
      toolId: 'tool-video-extractor',
      toolName: 'Video to Audio & Frame Extractor',
      toolSlug: 'video-audio-extractor',
      status: 'completed',
      details: `Captured ${canvas.width}×${canvas.height} frame at ${timeStr}`,
      fileName: videoFile?.name,
    });
  };

  const handleExtractVideoAudio = async () => {
    if (!videoFile) {
      setErrorMsg('Upload a video file first.');
      return;
    }
    setExtractingAudio(true);
    setErrorMsg(null);
    try {
      const arrayBuf = await videoFile.arrayBuffer();
      const AudioCtx = getAudioContextCtor();
      if (!AudioCtx) throw new Error('Web Audio API unavailable');
      const audioCtx = new AudioCtx();
      const decoded = await audioCtx.decodeAudioData(arrayBuf);
      const wavBlob = encodeWavFromAudioBuffer(decoded);
      await audioCtx.close();
      const outName = videoFile.name.replace(/\.[^.]+$/, '') + '-extracted-audio.wav';
      triggerBlobDownload(wavBlob, outName);
      setStatusMsg(`Extracted ${decoded.duration.toFixed(1)}s stereo/mono WAV audio (${(wavBlob.size / 1024).toFixed(0)} KB).`);
      api.logHistory({
        toolId: 'tool-video-extractor',
        toolName: 'Video to Audio & Frame Extractor',
        toolSlug: 'video-audio-extractor',
        status: 'completed',
        details: `Extracted ${decoded.duration.toFixed(1)}s WAV audio track`,
        fileName: outName,
      });
    } catch {
      setErrorMsg('No decodable audio track found in this video container (or codec unsupported by browser).');
    } finally {
      setExtractingAudio(false);
    }
  };

  // -------------------------------------------------------
  // 3. Audio Cutter & WAV Converter
  // -------------------------------------------------------
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioName, setAudioName] = useState('');
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [applyFade, setApplyFade] = useState(true);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const previewCtxRef = useRef<AudioContext | null>(null);

  const drawWaveform = (buf: AudioBuffer, startSec: number, endSec: number) => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Selection highlight
    const startX = (startSec / buf.duration) * w;
    const endX = (endSec / buf.duration) * w;
    ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
    ctx.fillRect(startX, 0, Math.max(2, endX - startX), h);

    const data = buf.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const amp = h / 2;

    for (let x = 0; x < w; x++) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step; j++) {
        const val = data[x * step + j] || 0;
        if (val < min) min = val;
        if (val > max) max = val;
      }
      const inRange = x >= startX && x <= endX;
      ctx.fillStyle = inRange ? '#818cf8' : '#475569';
      const yTop = (1 + min) * amp;
      const barH = Math.max(2, (max - min) * amp);
      ctx.fillRect(x, yTop, 1, barH);
    }
  };

  useEffect(() => {
    if (audioBuffer) {
      drawWaveform(audioBuffer, trimStart, trimEnd);
    }
  }, [audioBuffer, trimStart, trimEnd]);

  useEffect(() => {
    return () => {
      previewSourceRef.current?.stop();
      previewCtxRef.current?.close().catch(() => {});
    };
  }, []);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const buf = await file.arrayBuffer();
      const AudioCtx = getAudioContextCtor();
      if (!AudioCtx) throw new Error('Web Audio API unavailable');
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(buf);
      await ctx.close();
      setAudioBuffer(decoded);
      setAudioName(file.name);
      setTrimStart(0);
      setTrimEnd(Number(decoded.duration.toFixed(2)));
      setStatusMsg(`Loaded "${file.name}" (${decoded.duration.toFixed(2)}s · ${decoded.sampleRate} Hz).`);
    } catch {
      setErrorMsg('Could not decode audio file. Please try MP3, WAV, OGG, or M4A.');
    }
    e.target.value = '';
  };

  const handleLoadDemoAudio = async () => {
    setErrorMsg(null);
    const sampleRate = 44100;
    const duration = 6;
    const offline = new OfflineAudioContext(2, sampleRate * duration, sampleRate);
    const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];

    notes.forEach((freq, idx) => {
      const osc = offline.createOscillator();
      const gain = offline.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = idx * 1.0;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.25, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.92);
      osc.connect(gain).connect(offline.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });

    const rendered = await offline.startRendering();
    setAudioBuffer(rendered);
    setAudioName('demo-synth-chord.wav');
    setTrimStart(0.5);
    setTrimEnd(4.5);
    setStatusMsg('Loaded 6.0s synthesized chord progression. Adjust sliders & export trimmed WAV!');
  };

  const togglePlayTrimPreview = async () => {
    if (!audioBuffer) return;
    if (isPlayingPreview) {
      previewSourceRef.current?.stop();
      setIsPlayingPreview(false);
      return;
    }
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) {
      setErrorMsg('Audio playback is not supported in this browser.');
      return;
    }
    const ctx = new AudioCtx();
    previewCtxRef.current = ctx;
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);
    const dur = Math.max(0.1, trimEnd - trimStart);
    source.onended = () => {
      setIsPlayingPreview(false);
      ctx.close().catch(() => {});
    };
    previewSourceRef.current = source;
    setIsPlayingPreview(true);
    source.start(0, trimStart, dur);
  };

  const handleExportTrimmedWav = async () => {
    if (!audioBuffer) return;
    const startSample = Math.floor(trimStart * audioBuffer.sampleRate);
    const endSample = Math.min(audioBuffer.length, Math.floor(trimEnd * audioBuffer.sampleRate));
    const frameCount = Math.max(1, endSample - startSample);

    const outCtx = new OfflineAudioContext(
      Math.min(2, audioBuffer.numberOfChannels),
      frameCount,
      audioBuffer.sampleRate
    );
    const trimmed = outCtx.createBuffer(
      Math.min(2, audioBuffer.numberOfChannels),
      frameCount,
      audioBuffer.sampleRate
    );

    const fadeSamples = applyFade ? Math.min(Math.floor(frameCount / 4), Math.floor(audioBuffer.sampleRate * 0.5)) : 0;
    for (let c = 0; c < trimmed.numberOfChannels; c++) {
      const src = audioBuffer.getChannelData(c);
      const dst = trimmed.getChannelData(c);
      for (let i = 0; i < frameCount; i++) {
        let sample = src[startSample + i] || 0;
        if (fadeSamples > 0) {
          if (i < fadeSamples) sample *= i / fadeSamples;
          if (i > frameCount - fadeSamples) sample *= (frameCount - i) / fadeSamples;
        }
        dst[i] = sample;
      }
    }

    const wavBlob = encodeWavFromAudioBuffer(trimmed);
    const outName = (audioName.replace(/\.[^.]+$/, '') || 'audio') + '-trimmed.wav';
    triggerBlobDownload(wavBlob, outName);
    setStatusMsg(`Exported ${(frameCount / audioBuffer.sampleRate).toFixed(2)}s WAV (${(wavBlob.size / 1024).toFixed(0)} KB).`);
    api.logHistory({
      toolId: 'tool-audio-cutter',
      toolName: 'Audio Cutter & WAV Converter',
      toolSlug: 'audio-cutter-converter',
      status: 'completed',
      details: `Trimmed ${trimStart.toFixed(1)}s–${trimEnd.toFixed(1)}s to WAV`,
      fileName: outName,
    });
  };

  // -------------------------------------------------------
  // 4. Screen & Audio Recorder
  // -------------------------------------------------------
  const [recSource, setRecSource] = useState<'screen' | 'mic'>('mic');
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recBlob, setRecBlob] = useState<Blob | null>(null);
  const [recPreviewUrl, setRecPreviewUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const recPreviewUrlRef = useRef<string | null>(null);

  useEffect(() => {
    recPreviewUrlRef.current = recPreviewUrl;
  }, [recPreviewUrl]);

  useEffect(() => {
    return () => {
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      activeStreamRef.current?.getTracks().forEach((t) => t.stop());
      if (recPreviewUrlRef.current) URL.revokeObjectURL(recPreviewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (isPlayingPreview) {
      try {
        previewSourceRef.current?.stop();
      } catch {}
      setIsPlayingPreview(false);
    }
  }, [mode]);

  const startRecording = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!navigator.mediaDevices) {
      setErrorMsg('Media capture APIs are not available in this browser context.');
      return;
    }
    try {
      const stream =
        recSource === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ audio: true });

      activeStreamRef.current = stream;
      const chunks: Blob[] = [];
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        const mime = chunks[0]?.type || (recSource === 'screen' ? 'video/webm' : 'audio/webm');
        const blob = new Blob(chunks, { type: mime });
        setRecBlob(blob);
        if (recPreviewUrl) URL.revokeObjectURL(recPreviewUrl);
        setRecPreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
        if (recTimerRef.current) window.clearInterval(recTimerRef.current);
        setRecording(false);
        setStatusMsg(`Recording saved in memory (${(blob.size / 1024).toFixed(0)} KB). Ready to download.`);
        api.logHistory({
          toolId: 'tool-screen-recorder',
          toolName: 'Screen & Audio Recorder',
          toolSlug: 'screen-audio-recorder',
          status: 'completed',
          details: `Recorded ${recSource === 'screen' ? 'screen video' : 'microphone audio'}`,
        });
      };

      stream.getTracks()[0].onended = () => {
        if (recorder.state !== 'inactive') recorder.stop();
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecSeconds(0);
      setRecording(true);
      recTimerRef.current = window.setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      setErrorMsg(
        recSource === 'screen'
          ? 'Screen capture permission was cancelled or unavailable in this browser iframe.'
          : 'Microphone permission was denied or unavailable on this device.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  return (
    <div id="media-creator-suite" className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
        {[
          { id: 'yt-thumbnail', label: 'YouTube Thumbnail & Embed', icon: Youtube },
          { id: 'video-extractor', label: 'Video Audio & Frame Extractor', icon: Film },
          { id: 'audio-cutter', label: 'Audio Cutter & WAV Converter', icon: AudioLines },
          { id: 'screen-recorder', label: 'Screen & Audio Recorder', icon: Mic },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMode(tab.id as MediaCreatorMode);
                setErrorMsg(null);
                setStatusMsg(null);
              }}
              className={`flex-1 min-w-[160px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                active
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Status & Error Banners */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5 font-medium">
          <Check className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* 1. YouTube Thumbnail & Asset Downloader */}
      {mode === 'yt-thumbnail' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="space-y-2">
            <label htmlFor="yt-url-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              YouTube Video, Shorts, or Video ID
            </label>
            <input
              id="yt-url-input"
              type="text"
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
              className="w-full px-4 py-3 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Note: Browser-local execution extracts official HD/SD thumbnail covers and responsive embed codes directly without external APIs. Protected copyrighted video/audio streams from YouTube or Spotify DRM tracks cannot be downloaded client-side—use the <strong>Video Audio &amp; Frame Extractor</strong> or <strong>Audio Cutter</strong> tabs for local media files.
            </p>
          </div>

          {ytId ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {ytThumbnails.map((thumb) => (
                  <div
                    key={thumb.key}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 flex flex-col justify-between"
                  >
                    <img
                      src={thumb.url}
                      alt={`${thumb.label} thumbnail`}
                      className="w-full aspect-video object-cover bg-slate-900"
                    />
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">{thumb.label}</p>
                        <p className="text-[11px] text-slate-400">{thumb.dims}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadYtThumb(thumb.url, thumb.key)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save JPG</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Embed Builder */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Responsive Embed Code (Start Timestamp)
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <label htmlFor="yt-start-sec" className="text-slate-500">Start at (sec):</label>
                    <input
                      id="yt-start-sec"
                      type="number"
                      min={0}
                      value={ytStartSec}
                      onChange={(e) => setYtStartSec(Math.max(0, Number(e.target.value) || 0))}
                      className="w-20 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <pre className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto">
                  {ytEmbedSnippet}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(ytEmbedSnippet);
                    setCopiedEmbed(true);
                    setTimeout(() => setCopiedEmbed(false), 2000);
                  }}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 inline-flex items-center gap-1.5"
                >
                  {copiedEmbed ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedEmbed ? 'Copied Embed HTML' : 'Copy Embed Code'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              Paste a valid YouTube link or 11-character video ID to load thumbnails.
            </div>
          )}
        </div>
      )}

      {/* 2. Video to Audio & Frame Extractor */}
      {mode === 'video-extractor' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Load Any Local Video (MP4, WebM, MOV)
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Scrub to extract crisp PNG frames or strip the audio track into a lossless WAV file locally.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Video</span>
                <input type="file" accept="video/*" onChange={handleVideoUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={handleGenerateSampleVideo}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Generate Sample Clip</span>
              </button>
            </div>
          </div>

          {videoUrl && (
            <div className="space-y-4">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                onLoadedMetadata={(e) => setVideoDuration(e.currentTarget.duration)}
                className="w-full max-h-[380px] rounded-2xl bg-black"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                  {videoFile?.name} &middot; {videoDuration ? `${videoDuration.toFixed(1)}s` : 'Ready'}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capture Current Frame (PNG)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExtractVideoAudio}
                    disabled={extractingAudio}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{extractingAudio ? 'Extracting Audio...' : 'Extract Audio Track (.WAV)'}</span>
                  </button>
                </div>
              </div>

              {capturedFrames.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  {capturedFrames.map((f, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950"
                    >
                      <img src={f.dataUrl} alt={`Frame ${f.time}`} className="w-full aspect-video object-cover" />
                      <div className="p-2 flex items-center justify-between text-[11px]">
                        <span className="font-mono text-slate-500">{f.time}</span>
                        <a
                          href={f.dataUrl}
                          download={`frame-${f.time}.png`}
                          className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Audio Cutter & WAV Converter */}
      {mode === 'audio-cutter' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Load MP3, WAV, OGG, or M4A Audio
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Visualize waveform, trim precise segments with optional fade-in/out, and convert to lossless WAV.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Audio</span>
                <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={handleLoadDemoAudio}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Load Demo Synth Loop</span>
              </button>
            </div>
          </div>

          {audioBuffer && (
            <div className="space-y-4">
              <canvas
                ref={waveCanvasRef}
                width={760}
                height={130}
                className="w-full h-32 rounded-xl border border-slate-200 dark:border-slate-800"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                    <span>Trim Start</span>
                    <span className="font-mono text-indigo-500">{trimStart.toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0.1, trimEnd - 0.1)}
                    step={0.05}
                    value={trimStart}
                    onChange={(e) => setTrimStart(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700 dark:text-slate-300">
                    <span>Trim End</span>
                    <span className="font-mono text-indigo-500">{trimEnd.toFixed(2)}s</span>
                  </div>
                  <input
                    type="range"
                    min={Math.min(audioBuffer.duration, trimStart + 0.1)}
                    max={audioBuffer.duration}
                    step={0.05}
                    value={trimEnd}
                    onChange={(e) => setTrimEnd(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyFade}
                    onChange={(e) => setApplyFade(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Smooth 0.5s Fade-In &amp; Fade-Out</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlayTrimPreview}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white inline-flex items-center gap-1.5"
                  >
                    {isPlayingPreview ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlayingPreview ? 'Stop Preview' : 'Play Selection'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportTrimmedWav}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Export Trimmed WAV</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Screen & Audio Recorder */}
      {mode === 'screen-recorder' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <button
              type="button"
              disabled={recording}
              onClick={() => setRecSource('mic')}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                recSource === 'mic'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>Microphone Audio</span>
            </button>
            <button
              type="button"
              disabled={recording}
              onClick={() => setRecSource('screen')}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                recSource === 'screen'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Monitor className="w-4 h-4" />
              <span>Screen + Tab Audio</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="px-6 py-3 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white inline-flex items-center gap-2 shadow-md"
              >
                <Play className="w-4 h-4" />
                <span>Start {recSource === 'screen' ? 'Screen' : 'Voice'} Recording</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="px-6 py-3 rounded-xl text-xs font-bold bg-slate-900 dark:bg-white text-white dark:text-slate-900 inline-flex items-center gap-2 animate-pulse"
              >
                <Square className="w-4 h-4 fill-rose-500 text-rose-500" />
                <span>Stop Recording ({recSeconds}s)</span>
              </button>
            )}
          </div>

          {recPreviewUrl && recBlob && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              {recBlob.type.startsWith('video') ? (
                <video src={recPreviewUrl} controls className="w-full max-h-80 rounded-xl bg-black" />
              ) : (
                <audio src={recPreviewUrl} controls className="w-full" />
              )}
              <button
                type="button"
                onClick={() =>
                  triggerBlobDownload(
                    recBlob,
                    `toolvault-recording-${Date.now()}.${recBlob.type.includes('mp4') ? 'mp4' : 'webm'}`
                  )
                }
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Recording ({(recBlob.size / 1024).toFixed(0)} KB)</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
