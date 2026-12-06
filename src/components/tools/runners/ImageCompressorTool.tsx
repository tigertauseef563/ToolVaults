import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, RefreshCw, Sliders, Sparkles, Layers, Archive, Eye, Wand2, AlertCircle } from 'lucide-react';
import JSZip from 'jszip';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

interface ImageItem {
  file: File;
  originalUrl: string;
  compressedUrl?: string;
  compressedBlob?: Blob;
  originalSize: number;
  compressedSize?: number;
  savingsPercent?: number;
  width?: number;
  height?: number;
  error?: string;
}

export const ImageCompressorTool: React.FC = () => {
  const [files, setFiles] = useState<ImageItem[]>([]);
  const [quality, setQuality] = useState<number>(75);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/webp' | 'image/png'>('image/jpeg');
  const [maxDimension, setMaxDimension] = useState<number>(2048);
  const [targetKb, setTargetKb] = useState<number>(0); // 0 = disabled, >0 = auto-fit under KB
  const [processing, setProcessing] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<ImageItem[]>([]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((f) => {
        URL.revokeObjectURL(f.originalUrl);
        if (f.compressedUrl) URL.revokeObjectURL(f.compressedUrl);
      });
    };
  }, []);

  const handleFiles = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    const newItems: ImageItem[] = [];
    Array.from(selectedFiles).forEach((f) => {
      if (f.type.startsWith('image/')) {
        newItems.push({
          file: f,
          originalUrl: URL.createObjectURL(f),
          originalSize: f.size,
        });
      }
    });
    setFiles((prev) => [...prev, ...newItems]);
  };

  const loadSampleImage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 1600, 1000);
    grad.addColorStop(0, '#312e81');
    grad.addColorStop(0.5, '#4f46e5');
    grad.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1600, 1000);

    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.05 + (i % 4) * 0.04})`;
      ctx.beginPath();
      ctx.arc((i * 173) % 1600, (i * 211) % 1000, 60 + (i % 5) * 35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('ToolVault Sample Banner', 120, 480);
    ctx.font = '32px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('1600 × 1000 px · Client-Side Compression Test Image', 120, 545);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const sampleFile = new File([blob], 'sample-banner.png', { type: 'image/png' });
      setFiles((prev) => [
        ...prev,
        {
          file: sampleFile,
          originalUrl: URL.createObjectURL(sampleFile),
          originalSize: sampleFile.size,
        },
      ]);
    }, 'image/png');
  };

  const canvasToBlobPromise = (
    canvas: HTMLCanvasElement,
    format: string,
    q: number
  ): Promise<Blob | null> =>
    new Promise((resolve) => canvas.toBlob((b) => resolve(b), format, q));

  const compressSingleImage = (item: ImageItem): Promise<ImageItem> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = async () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(item);

        if (outputFormat === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        let effectiveFormat = outputFormat;
        let bestBlob: Blob | null = null;

        if (targetKb > 0) {
          // PNG ignores quality parameter in browsers; use JPEG/WebP when enforcing target KB
          if (effectiveFormat === 'image/png') {
            effectiveFormat = 'image/webp';
          }
          const targetBytes = targetKb * 1024;
          let low = 0.1;
          let high = 0.95;
          for (let step = 0; step < 6; step++) {
            const mid = (low + high) / 2;
            const probe = await canvasToBlobPromise(canvas, effectiveFormat, mid);
            if (!probe) break;
            bestBlob = probe;
            if (probe.size > targetBytes) {
              high = mid;
            } else {
              low = mid;
            }
          }
          // If still slightly above target at lowest quality, downscale dimensions 25%
          if (bestBlob && bestBlob.size > targetBytes && width > 400) {
            canvas.width = Math.round(width * 0.72);
            canvas.height = Math.round(height * 0.72);
            if (effectiveFormat === 'image/jpeg') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const scaledBlob = await canvasToBlobPromise(canvas, effectiveFormat, 0.65);
            if (scaledBlob) bestBlob = scaledBlob;
          }
        } else {
          bestBlob = await canvasToBlobPromise(canvas, effectiveFormat, quality / 100);
        }

        if (!bestBlob) return resolve({ ...item, error: 'Encoding failed' });
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl);
        const compressedUrl = URL.createObjectURL(bestBlob);
        const compressedSize = bestBlob.size;
        const savingsPercent = Math.max(
          0,
          Math.round(((item.originalSize - compressedSize) / Math.max(1, item.originalSize)) * 100)
        );

        resolve({
          ...item,
          compressedUrl,
          compressedBlob: bestBlob,
          compressedSize,
          savingsPercent,
          width: canvas.width,
          height: canvas.height,
          error: undefined,
        });
      };
      img.onerror = () => {
        resolve({ ...item, error: `Could not decode "${item.file.name}".` });
      };
      img.src = item.originalUrl;
    });
  };

  const handleCompressAll = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setErrorMsg(null);

    try {
      const updated = await Promise.all(files.map((item) => compressSingleImage(item)));
      setFiles(updated);
      const failedCount = updated.filter((u) => u.error).length;
      if (failedCount > 0) {
        setErrorMsg(`${failedCount} image(s) could not be decoded cleanly.`);
      } else {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.85 } });
      }

      const totalSaved = updated.reduce(
        (acc, cur) => acc + Math.max(0, cur.originalSize - (cur.compressedSize || cur.originalSize)),
        0
      );
      api.logHistory({
        toolId: 'tool-img-compress',
        toolName: 'Image Compressor',
        toolSlug: 'image-compressor',
        status: 'completed',
        details: `Compressed ${updated.length} image(s). Saved ${(totalSaved / (1024 * 1024)).toFixed(2)} MB.`,
        fileName: updated[0]?.file.name,
        fileSize: `${((updated[0]?.originalSize || 0) / 1024).toFixed(1)} KB`,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAllZip = async () => {
    const readyItems = files.filter((f) => f.compressedBlob);
    if (readyItems.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const ext = outputFormat === 'image/png' && targetKb > 0 ? 'webp' : outputFormat.split('/')[1];
      readyItems.forEach((item, i) => {
        if (item.compressedBlob) {
          const base = item.file.name.replace(/\.[^/.]+$/, '');
          zip.file(`compressed-${i + 1}-${base}.${ext}`, item.compressedBlob);
        }
      });
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `toolvault-compressed-${Date.now()}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setZipping(false);
    }
  };

  const applyPreset = (preset: 'portal' | 'web' | 'high') => {
    if (preset === 'portal') {
      setOutputFormat('image/jpeg');
      setMaxDimension(1280);
      setQuality(65);
      setTargetKb(100);
    } else if (preset === 'web') {
      setOutputFormat('image/webp');
      setMaxDimension(1920);
      setQuality(75);
      setTargetKb(0);
    } else {
      setOutputFormat('image/webp');
      setMaxDimension(4096);
      setQuality(90);
      setTargetKb(0);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const compressedCount = files.filter((f) => Boolean(f.compressedUrl)).length;
  const totalOrigBytes = files.reduce((a, b) => a + b.originalSize, 0);
  const totalCompBytes = files.reduce((a, b) => a + (b.compressedSize ?? b.originalSize), 0);

  return (
    <div id="image-compressor-runner" className="space-y-6">
      {/* Quick Presets + Configuration Bar */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-bold text-slate-900 dark:text-white">Compression Settings</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">One-Click Presets:</span>
            <button
              type="button"
              onClick={() => applyPreset('portal')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                targetKb === 100
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              Exam / Form (&lt;100 KB)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('web')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                targetKb === 0 && outputFormat === 'image/webp' && quality === 75
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              Fast Web (WebP 75%)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('high')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                targetKb === 0 && quality === 90
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              Ultra Crisp (90%)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Quality Slider */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="comp-quality-slider" className="text-slate-700 dark:text-slate-300">
                Quality
              </label>
              <span className="text-indigo-600 dark:text-indigo-400 font-mono">
                {targetKb > 0 ? 'Auto' : `${quality}%`}
              </span>
            </div>
            <input
              id="comp-quality-slider"
              type="range"
              min="10"
              max="95"
              step="5"
              disabled={targetKb > 0}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer disabled:opacity-40"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>Smallest</span>
              <span>Balanced (75%)</span>
              <span>Sharp</span>
            </div>
          </div>

          {/* Target File Size Cap */}
          <div>
            <label htmlFor="comp-targetkb-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Size Limit
            </label>
            <select
              id="comp-targetkb-select"
              value={targetKb}
              onChange={(e) => setTargetKb(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-indigo-500"
            >
              <option value={0}>Manual Quality Slider</option>
              <option value={50}>Under 50 KB (ID / Signature)</option>
              <option value={100}>Under 100 KB (Exam / Portal)</option>
              <option value={200}>Under 200 KB (Passport Photo)</option>
              <option value={500}>Under 500 KB (Email Ready)</option>
            </select>
          </div>

          {/* Output Format */}
          <div>
            <label htmlFor="comp-format-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Output Format
            </label>
            <select
              id="comp-format-select"
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as 'image/jpeg' | 'image/webp' | 'image/png')}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-indigo-500"
            >
              <option value="image/jpeg">JPEG (Universal / Smallest)</option>
              <option value="image/webp">WebP (Modern Next-Gen)</option>
              <option value="image/png">PNG (Lossless / Transparent)</option>
            </select>
          </div>

          {/* Max Resolution */}
          <div>
            <label htmlFor="comp-res-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Max Dimension
            </label>
            <select
              id="comp-res-select"
              value={maxDimension}
              onChange={(e) => setMaxDimension(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 focus:outline-indigo-500"
            >
              <option value="4096">4K Ultra (4096px)</option>
              <option value="2048">2K Standard (2048px)</option>
              <option value="1920">Full HD (1920px)</option>
              <option value="1280">HD (1280px - Web Optimized)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        id="image-dropzone"
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-150 ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
            : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 bg-white dark:bg-slate-900/40'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="w-12 h-12 mx-auto rounded-full bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-800 dark:text-white">
          Click to upload or drag &amp; drop single or multiple images
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Supports PNG, JPG, JPEG, and WebP. Batch compress &amp; download as ZIP locally.
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            loadSampleImage();
          }}
          className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
        >
          <Wand2 className="w-3.5 h-3.5 text-indigo-500" />
          Load Sample Photo
        </button>
      </div>

      {/* Action Controls */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/50 dark:border-indigo-800/50">
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>{files.length} file(s)</span>
            <span className="text-slate-500 dark:text-slate-400 font-mono">
              Total: {formatSize(totalOrigBytes)}
              {compressedCount > 0 && ` → ${formatSize(totalCompBytes)}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="clear-images-btn"
              onClick={() => {
                files.forEach((f) => {
                  URL.revokeObjectURL(f.originalUrl);
                  if (f.compressedUrl) URL.revokeObjectURL(f.compressedUrl);
                });
                setFiles([]);
                setPreviewIdx(null);
                setErrorMsg(null);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              Clear All
            </button>

            {compressedCount >= 2 && (
              <button
                type="button"
                onClick={handleDownloadAllZip}
                disabled={zipping}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <Archive className="w-3.5 h-3.5" />
                {zipping ? 'Creating ZIP...' : `Download ZIP (${compressedCount})`}
              </button>
            )}

            <button
              id="compress-all-btn"
              onClick={handleCompressAll}
              disabled={processing}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-50"
            >
              {processing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Compressing...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Compress All ({files.length})
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Processed Files Grid */}
      {files.length > 0 && (
        <div className="space-y-3">
          {files.map((item, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-4 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                  <img
                    src={item.compressedUrl || item.originalUrl}
                    alt={item.file.name}
                    className="w-14 h-14 object-cover rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate max-w-xs">
                      {item.file.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5 font-mono">
                      <span>Original: {formatSize(item.originalSize)}</span>
                      {item.compressedSize && (
                        <>
                          <span>→</span>
                          <span className="font-bold text-emerald-500">{formatSize(item.compressedSize)}</span>
                          {item.width && item.height && (
                            <span className="text-slate-400">
                              ({item.width}×{item.height})
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
                  {item.savingsPercent !== undefined && (
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                      -{item.savingsPercent}% Saved
                    </span>
                  )}

                  {item.compressedUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewIdx(previewIdx === idx ? null : idx)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Compare
                    </button>
                  )}

                  {item.compressedUrl ? (
                    <a
                      id={`download-img-${idx}`}
                      href={item.compressedUrl}
                      download={`compressed-${item.file.name.replace(/\.[^/.]+$/, '')}.${
                        outputFormat === 'image/png' && targetKb > 0 ? 'webp' : outputFormat.split('/')[1]
                      }`}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1.5 shadow-xs shadow-emerald-600/20"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  ) : (
                    <button
                      onClick={async () => {
                        const res = await compressSingleImage(item);
                        const copy = [...files];
                        copy[idx] = res;
                        setFiles(copy);
                      }}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      Compress
                    </button>
                  )}
                </div>
              </div>

              {/* Side-by-Side Comparison */}
              {previewIdx === idx && item.compressedUrl && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Original ({formatSize(item.originalSize)})
                    </p>
                    <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-2 flex justify-center">
                      <img src={item.originalUrl} alt="Original" className="max-h-56 object-contain rounded" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Compressed ({item.compressedSize ? formatSize(item.compressedSize) : ''})
                    </p>
                    <div className="rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-950 border border-emerald-200 dark:border-emerald-900 p-2 flex justify-center">
                      <img src={item.compressedUrl} alt="Compressed" className="max-h-56 object-contain rounded" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
