import React, { useState, useRef } from 'react';
import { Upload, Download, Check, RefreshCw, Sliders, Image as ImageIcon, Sparkles, Layers } from 'lucide-react';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

export const ImageCompressorTool: React.FC = () => {
  const [files, setFiles] = useState<Array<{
    file: File;
    originalUrl: string;
    compressedUrl?: string;
    originalSize: number;
    compressedSize?: number;
    savingsPercent?: number;
  }>>([]);
  const [quality, setQuality] = useState<number>(75);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/webp' | 'image/png'>('image/jpeg');
  const [maxDimension, setMaxDimension] = useState<number>(2048);
  const [processing, setProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    const newItems: typeof files = [];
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

  const compressSingleImage = (item: typeof files[0]): Promise<typeof item> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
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

        // Fill white for transparent PNG when converting to JPEG
        if (outputFormat === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(item);
            const compressedUrl = URL.createObjectURL(blob);
            const compressedSize = blob.size;
            const savingsPercent = Math.max(0, Math.round(((item.originalSize - compressedSize) / item.originalSize) * 100));

            resolve({
              ...item,
              compressedUrl,
              compressedSize,
              savingsPercent,
            });
          },
          outputFormat,
          quality / 100
        );
      };
      img.src = item.originalUrl;
    });
  };

  const handleCompressAll = async () => {
    if (files.length === 0) return;
    setProcessing(true);

    const updated = await Promise.all(files.map((item) => compressSingleImage(item)));
    setFiles(updated);
    setProcessing(false);

    // Trigger celebration & log history
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.85 } });

    const totalSaved = updated.reduce((acc, cur) => acc + (cur.originalSize - (cur.compressedSize || cur.originalSize)), 0);
    api.logHistory({
      toolId: 'tool-img-compress',
      toolName: 'Image Compressor',
      toolSlug: 'image-compressor',
      status: 'completed',
      details: `Compressed ${updated.length} image(s). Saved ${(totalSaved / (1024 * 1024)).toFixed(2)} MB.`,
      fileName: updated[0]?.file.name,
      fileSize: `${(updated[0]?.originalSize / 1024).toFixed(1)} KB`
    });
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div id="image-compressor-runner" className="space-y-6">
      {/* Configuration Bar */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-500" />
            <span className="text-sm font-bold text-slate-900 dark:text-white">Compression Settings</span>
          </div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            Client-Side Hardware Accelerated
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {/* Quality Slider */}
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1.5">
              <label htmlFor="comp-quality-slider" className="text-slate-700 dark:text-slate-300">Compression Quality</label>
              <span className="text-indigo-600 dark:text-indigo-400">{quality}%</span>
            </div>
            <input
              id="comp-quality-slider"
              type="range"
              min="10"
              max="95"
              step="5"
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>Max Compression</span>
              <span>Balanced (75%)</span>
              <span>High Quality</span>
            </div>
          </div>

          {/* Output Format */}
          <div>
            <label htmlFor="comp-format-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Output Format
            </label>
            <select
              id="comp-format-select"
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value as any)}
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
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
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
          Click to upload or drag & drop images
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Supports PNG, JPG, JPEG, and WebP up to 50MB each. Safe client-side execution.
        </p>
      </div>

      {/* Action Controls */}
      {files.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/50 dark:border-indigo-800/50">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span>{files.length} file(s) selected</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="clear-images-btn"
              onClick={() => setFiles([])}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              Clear All
            </button>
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

      {/* Processed Files Grid */}
      {files.length > 0 && (
        <div className="space-y-3">
          {files.map((item, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs"
            >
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
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                    <span>Original: {formatSize(item.originalSize)}</span>
                    {item.compressedSize && (
                      <>
                        <span>→</span>
                        <span className="font-bold text-emerald-500">
                          {formatSize(item.compressedSize)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                {item.savingsPercent !== undefined && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                    -{item.savingsPercent}% Saved
                  </span>
                )}

                {item.compressedUrl ? (
                  <a
                    id={`download-img-${idx}`}
                    href={item.compressedUrl}
                    download={`compressed-${item.file.name.replace(/\.[^/.]+$/, '')}.${outputFormat.split('/')[1]}`}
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
          ))}
        </div>
      )}
    </div>
  );
};
