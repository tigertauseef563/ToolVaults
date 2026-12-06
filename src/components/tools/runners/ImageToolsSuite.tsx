import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Download,
  Crop,
  Sliders,
  RotateCw,
  Image as ImageIcon,
  Check,
  Copy,
  Sparkles,
  Info,
  ShieldCheck,
  Maximize2,
  Wand2,
  AlertCircle
} from 'lucide-react';
import { api } from '../../../services/api';
import { clampNumber } from '../../../utils/numberInput';

interface ImageToolsSuiteProps {
  initialTool?: 'resizer' | 'converter' | 'cropper' | 'metadata';
}

export const ImageToolsSuite: React.FC<ImageToolsSuiteProps> = ({ initialTool = 'resizer' }) => {
  const [activeTab, setActiveTab] = useState<'resizer' | 'converter' | 'cropper' | 'metadata'>(initialTool);
  const [copied, setCopied] = useState<string | null>(null);

  // Common selected image state
  const [sourceImage, setSourceImage] = useState<{
    file: File;
    name: string;
    url: string;
    width: number;
    height: number;
    size: number;
    type: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 1. Resizer State
  const [resizeWidth, setResizeWidth] = useState<number>(1280);
  const [resizeHeight, setResizeHeight] = useState<number>(720);
  const [maintainAspect, setMaintainAspect] = useState<boolean>(true);
  const [resizeRatio, setResizeRatio] = useState<number>(1);
  const [resizedPreviewUrl, setResizedPreviewUrl] = useState<string | null>(null);
  const [resizing, setResizing] = useState<boolean>(false);

  // 2. Converter State
  const [targetFormat, setTargetFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/webp');
  const [conversionQuality, setConversionQuality] = useState<number>(90);
  const [convertedUrl, setConvertedUrl] = useState<string | null>(null);
  const [convertedSize, setConvertedSize] = useState<number | null>(null);
  const [converting, setConverting] = useState<boolean>(false);

  // 3. Cropper State
  const [cropAspect, setCropAspect] = useState<'free' | '1:1' | '16:9' | '4:3' | '3:2'>('1:1');
  const [croppedUrl, setCroppedUrl] = useState<string | null>(null);
  const [cropperZoom, setCropperZoom] = useState<number>(100);
  const [cropOffsetX, setCropOffsetX] = useState<number>(0);
  const [cropOffsetY, setCropOffsetY] = useState<number>(0);

  // 4. Metadata State
  const [metadataList, setMetadataList] = useState<Array<{ key: string; value: string }>>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeUrlsRef = useRef<{ src?: string; resized?: string; converted?: string; cropped?: string }>({});
  useEffect(() => {
    activeUrlsRef.current = {
      src: sourceImage?.url,
      resized: resizedPreviewUrl || undefined,
      converted: convertedUrl || undefined,
      cropped: croppedUrl || undefined,
    };
  }, [sourceImage, resizedPreviewUrl, convertedUrl, croppedUrl]);

  useEffect(() => {
    return () => {
      const u = activeUrlsRef.current;
      if (u.src) URL.revokeObjectURL(u.src);
      if (u.resized) URL.revokeObjectURL(u.resized);
      if (u.converted) URL.revokeObjectURL(u.converted);
      if (u.cropped) URL.revokeObjectURL(u.cropped);
    };
  }, []);

  const copyToClipboard = (text: string, id: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

  const inspectBinaryMetadata = async (file: File, w: number, h: number) => {
    const buf = await file.slice(0, 65536).arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bitDepth = '24-bit RGB (8 bpc)';
    let exifDetected = 'None / Stripped';

    // PNG IHDR parser (bytes 16..28)
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
      const depth = bytes[24];
      const colorType = bytes[25];
      const colorMap: Record<number, string> = {
        0: 'Grayscale',
        2: 'Truecolor RGB',
        3: 'Indexed Palette',
        4: 'Grayscale + Alpha',
        6: 'RGBA (Transparency)',
      };
      bitDepth = `${depth}-bit ${colorMap[colorType] || 'PNG'}`;
    } else if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      // JPEG APP1 / EXIF marker scan
      for (let i = 2; i < bytes.length - 6; i++) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xe1) {
          const header = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
          if (header === 'Exif') {
            exifDetected = 'EXIF APP1 Block Present';
            break;
          }
        }
      }
      bitDepth = '8-bit YCbCr JPEG';
    }

    const divisor = gcd(w, h) || 1;
    const megapixels = ((w * h) / 1_000_000).toFixed(2);
    const uncompressedMb = ((w * h * 4) / (1024 * 1024)).toFixed(2);

    return [
      { key: 'File Name', value: file.name },
      { key: 'Dimensions', value: `${w} × ${h} px (${megapixels} MP)` },
      { key: 'Exact Aspect Ratio', value: `${w / divisor}:${h / divisor} (${(w / h).toFixed(2)}:1)` },
      { key: 'File Size', value: `${(file.size / 1024).toFixed(1)} KB (${file.size.toLocaleString()} B)` },
      { key: 'MIME & Color Depth', value: `${file.type || 'image/unknown'} · ${bitDepth}` },
      { key: 'EXIF Header Scan', value: exifDetected },
      { key: 'Uncompressed RAM', value: `~${uncompressedMb} MB (RGBA)` },
      { key: 'Orientation', value: w > h ? 'Landscape' : h > w ? 'Portrait' : 'Square' },
      { key: 'Last Modified', value: new Date(file.lastModified).toLocaleString() },
    ];
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (PNG, JPG, WebP, SVG, or GIF).');
      return;
    }

    setErrorMsg(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      if (sourceImage?.url) URL.revokeObjectURL(sourceImage.url);
      if (resizedPreviewUrl) URL.revokeObjectURL(resizedPreviewUrl);
      if (convertedUrl) URL.revokeObjectURL(convertedUrl);
      if (croppedUrl) URL.revokeObjectURL(croppedUrl);

      const natW = Math.max(1, img.naturalWidth || 512);
      const natH = Math.max(1, img.naturalHeight || 512);
      setSourceImage({
        file,
        name: file.name,
        url,
        width: natW,
        height: natH,
        size: file.size,
        type: file.type,
      });
      setResizeWidth(natW);
      setResizeHeight(natH);
      setResizeRatio(natW / natH);
      setResizedPreviewUrl(null);
      setConvertedUrl(null);
      setCroppedUrl(null);

      const meta = await inspectBinaryMetadata(file, natW, natH);
      setMetadataList(meta);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setErrorMsg(`Could not decode "${file.name}". Please try another image file.`);
    };
    img.src = url;
  };

  const loadSampleImage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 1280, 800);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#4338ca');
    grad.addColorStop(1, '#06b6d4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 800);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('ToolVault Image Studio', 90, 380);
    ctx.font = '26px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('1280 × 800 Sample · Resize, Crop, Convert & Inspect', 90, 435);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const file = new File([blob], 'toolvault-sample.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      handleFileSelect(dt.files);
    }, 'image/png');
  };

  // Resizer dimension changes with aspect ratio lock
  const handleWidthChange = (w: number) => {
    const safeW = clampNumber(w, 1, 10000);
    setResizeWidth(safeW);
    if (maintainAspect && resizeRatio > 0) {
      setResizeHeight(clampNumber(Math.round(safeW / resizeRatio), 1, 10000));
    }
  };

  const handleHeightChange = (h: number) => {
    const safeH = clampNumber(h, 1, 10000);
    setResizeHeight(safeH);
    if (maintainAspect && resizeRatio > 0) {
      setResizeWidth(clampNumber(Math.round(safeH * resizeRatio), 1, 10000));
    }
  };

  // Perform canvas resize
  const processResize = () => {
    if (!sourceImage) return;
    setErrorMsg(null);
    setResizing(true);
    const safeW = clampNumber(resizeWidth, 1, 10000);
    const safeH = clampNumber(resizeHeight, 1, 10000);
    const canvas = document.createElement('canvas');
    canvas.width = safeW;
    canvas.height = safeH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setResizing(false);
      setErrorMsg('Browser canvas 2D context is unavailable.');
      return;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, safeW, safeH);
      canvas.toBlob((blob) => {
        if (blob) {
          if (resizedPreviewUrl) URL.revokeObjectURL(resizedPreviewUrl);
          const url = URL.createObjectURL(blob);
          setResizedPreviewUrl(url);
          api.logHistory({
            toolId: 'image-resizer',
            toolName: 'Image Resizer',
            toolSlug: 'image-resizer',
            status: 'completed',
            details: `Resized to ${safeW}x${safeH}`
          }).catch(() => {});
        } else {
          setErrorMsg('Failed to encode resized image.');
        }
        setResizing(false);
      }, sourceImage.type === 'image/png' || sourceImage.type === 'image/webp' ? sourceImage.type : 'image/jpeg', 0.92);
    };
    img.onerror = () => {
      setResizing(false);
      setErrorMsg('Failed to load image for resizing.');
    };
    img.src = sourceImage.url;
  };

  // Perform canvas format conversion
  const processConvert = () => {
    if (!sourceImage) return;
    setErrorMsg(null);
    setConverting(true);
    const canvas = document.createElement('canvas');
    canvas.width = sourceImage.width;
    canvas.height = sourceImage.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setConverting(false);
      setErrorMsg('Browser canvas 2D context is unavailable.');
      return;
    }

    const img = new Image();
    img.onload = () => {
      // If converting to JPEG, draw white background first
      if (targetFormat === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            if (convertedUrl) URL.revokeObjectURL(convertedUrl);
            const url = URL.createObjectURL(blob);
            setConvertedUrl(url);
            setConvertedSize(blob.size);
            api.logHistory({
              toolId: 'image-converter',
              toolName: 'Image Converter',
              toolSlug: 'image-converter',
              status: 'completed',
              details: `Converted to ${targetFormat.split('/')[1].toUpperCase()} at ${conversionQuality}% quality`
            }).catch(() => {});
          } else {
            setErrorMsg('Failed to encode converted image.');
          }
          setConverting(false);
        },
        targetFormat,
        conversionQuality / 100
      );
    };
    img.onerror = () => {
      setConverting(false);
      setErrorMsg('Failed to load image for conversion.');
    };
    img.src = sourceImage.url;
  };

  // Perform canvas crop
  const processCrop = () => {
    if (!sourceImage) return;
    setErrorMsg(null);
    const canvas = document.createElement('canvas');

    let targetW = sourceImage.width;
    let targetH = sourceImage.height;

    if (cropAspect === '1:1') {
      const minDim = Math.min(sourceImage.width, sourceImage.height);
      targetW = minDim;
      targetH = minDim;
    } else if (cropAspect === '16:9') {
      targetW = sourceImage.width;
      targetH = Math.round(sourceImage.width * (9 / 16));
      if (targetH > sourceImage.height) {
        targetH = sourceImage.height;
        targetW = Math.round(sourceImage.height * (16 / 9));
      }
    } else if (cropAspect === '4:3') {
      targetW = sourceImage.width;
      targetH = Math.round(sourceImage.width * (3 / 4));
      if (targetH > sourceImage.height) {
        targetH = sourceImage.height;
        targetW = Math.round(sourceImage.height * (4 / 3));
      }
    } else if (cropAspect === '3:2') {
      targetW = sourceImage.width;
      targetH = Math.round(sourceImage.width * (2 / 3));
      if (targetH > sourceImage.height) {
        targetH = sourceImage.height;
        targetW = Math.round(sourceImage.height * (3 / 2));
      }
    }

    // Apply zoom scale safely without exceeding source dimensions
    const zoomFactor = cropperZoom / 100;
    const minCropDimW = Math.min(sourceImage.width, 50);
    const minCropDimH = Math.min(sourceImage.height, 50);
    const finalW = Math.min(sourceImage.width, Math.max(minCropDimW, Math.round(targetW / zoomFactor)));
    const finalH = Math.min(sourceImage.height, Math.max(minCropDimH, Math.round(targetH / zoomFactor)));

    const startX = Math.max(0, Math.min(sourceImage.width - finalW, (sourceImage.width - finalW) / 2 + cropOffsetX));
    const startY = Math.max(0, Math.min(sourceImage.height - finalH, (sourceImage.height - finalH) / 2 + cropOffsetY));

    canvas.width = Math.max(1, targetW);
    canvas.height = Math.max(1, targetH);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, startX, startY, finalW, finalH, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          if (croppedUrl) URL.revokeObjectURL(croppedUrl);
          const url = URL.createObjectURL(blob);
          setCroppedUrl(url);
          api.logHistory({
            toolId: 'image-cropper',
            toolName: 'Image Cropper',
            toolSlug: 'image-cropper',
            status: 'completed',
            details: `Cropped with aspect ratio ${cropAspect}`
          }).catch(() => {});
        }
      }, 'image/png');
    };
    img.onerror = () => setErrorMsg('Failed to load image for cropping.');
    img.src = sourceImage.url;
  };

  // Strip EXIF metadata and download clean image
  const handleDownloadStripped = () => {
    if (!sourceImage) return;
    const canvas = document.createElement('canvas');
    canvas.width = sourceImage.width;
    canvas.height = sourceImage.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `clean-${sourceImage.name.replace(/\.[^/.]+$/, '')}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      }, 'image/png');
    };
    img.onerror = () => setErrorMsg('Failed to strip image metadata.');
    img.src = sourceImage.url;
  };

  return (
    <div className="space-y-6">
      {/* Navigation tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        {[
          { id: 'resizer', label: 'Image Resizer', icon: Sliders },
          { id: 'converter', label: 'Image Converter', icon: RotateCw },
          { id: 'cropper', label: 'Image Cropper', icon: Crop },
          { id: 'metadata', label: 'Metadata & EXIF', icon: Info }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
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

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Upload Dropzone */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileSelect(e.target.files)}
        />

        {!sourceImage ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-500 rounded-2xl p-10 text-center cursor-pointer transition-colors space-y-3 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
              <Upload className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Click or drop any image here
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Supports PNG, JPG, WebP, SVG, GIF up to 50MB (Processed 100% locally in your browser)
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
                Load Sample Image
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <img
                src={sourceImage.url}
                alt="Source preview"
                className="w-14 h-14 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{sourceImage.name}</p>
                <p className="text-xs text-slate-400">
                  {sourceImage.width} × {sourceImage.height} px • {(sourceImage.size / 1024).toFixed(1)} KB
                </p>
              </div>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors"
            >
              Change Image
            </button>
          </div>
        )}

        {/* Tab 1: Image Resizer */}
        {activeTab === 'resizer' && sourceImage && (
          <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Width (pixels)
                </label>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  value={resizeWidth}
                  onChange={(e) => handleWidthChange(parseInt(e.target.value) || 10)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Height (pixels)
                </label>
                <input
                  type="number"
                  min="10"
                  max="10000"
                  value={resizeHeight}
                  onChange={(e) => handleHeightChange(parseInt(e.target.value) || 10)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={maintainAspect}
                    onChange={(e) => setMaintainAspect(e.target.checked)}
                    className="rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Lock Aspect Ratio</span>
                </label>
              </div>
            </div>

            {/* Quick Presets */}
            <div>
              <span className="text-xs font-semibold text-slate-500 mb-2 block">Quick Resolution Presets:</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Full HD (1920×1080)', w: 1920, h: 1080 },
                  { label: 'HD 720p (1280×720)', w: 1280, h: 720 },
                  { label: 'Instagram Square (1080×1080)', w: 1080, h: 1080 },
                  { label: 'Avatar / Icon (512×512)', w: 512, h: 512 },
                  { label: 'Website Thumbnail (640×360)', w: 640, h: 360 }
                ].map((preset) => (
                  <button
                    key={preset.label}
                    onClick={() => {
                      setMaintainAspect(false);
                      setResizeWidth(preset.w);
                      setResizeHeight(preset.h);
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={processResize}
                disabled={resizing}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>{resizing ? 'Rendering Canvas...' : 'Apply Resize'}</span>
              </button>
            </div>

            {/* Resized Result Preview */}
            {resizedPreviewUrl && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Ready for Download ({resizeWidth} × {resizeHeight} px)
                  </span>
                  <a
                    href={resizedPreviewUrl}
                    download={`resized-${resizeWidth}x${resizeHeight}-${sourceImage.name}`}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Image</span>
                  </a>
                </div>
                <div className="flex justify-center bg-slate-100 dark:bg-slate-900 rounded-xl p-4 overflow-hidden max-h-80">
                  <img src={resizedPreviewUrl} alt="Resized" className="max-h-72 object-contain rounded" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Image Converter */}
        {activeTab === 'converter' && sourceImage && (
          <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Target Output Format
                </label>
                <select
                  value={targetFormat}
                  onChange={(e) => setTargetFormat(e.target.value as any)}
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500 cursor-pointer"
                >
                  <option value="image/webp">WebP (Modern Web Standard - Ultra Efficient)</option>
                  <option value="image/png">PNG (Lossless Quality & Alpha Transparency)</option>
                  <option value="image/jpeg">JPEG / JPG (Universal Photo Compatibility)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Output Quality ({conversionQuality}%)
                </label>
                <input
                  type="range"
                  min="20"
                  max="100"
                  value={conversionQuality}
                  onChange={(e) => setConversionQuality(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-2"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={processConvert}
                disabled={converting}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{converting ? 'Converting Format...' : 'Convert Image'}</span>
              </button>
            </div>

            {convertedUrl && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <Check className="w-4 h-4" /> Converted Successfully to {targetFormat.split('/')[1].toUpperCase()}
                    </p>
                    {convertedSize && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        New file size: {(convertedSize / 1024).toFixed(1)} KB (Original: {(sourceImage.size / 1024).toFixed(1)} KB)
                      </p>
                    )}
                  </div>
                  <a
                    href={convertedUrl}
                    download={`converted-${sourceImage.name.replace(/\.[^/.]+$/, '')}.${targetFormat === 'image/jpeg' ? 'jpg' : targetFormat.split('/')[1]}`}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Converted File</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Image Cropper */}
        {activeTab === 'cropper' && sourceImage && (
          <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['free', '1:1', '16:9', '4:3', '3:2'] as const).map((asp) => (
                    <button
                      key={asp}
                      onClick={() => setCropAspect(asp)}
                      className={`py-1.5 rounded-lg text-xs font-bold uppercase transition-all ${
                        cropAspect === asp
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {asp}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Zoom Factor ({cropperZoom}%)
                </label>
                <input
                  type="range"
                  min="100"
                  max="300"
                  value={cropperZoom}
                  onChange={(e) => setCropperZoom(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-2"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={processCrop}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Crop & Generate</span>
              </button>
            </div>

            {croppedUrl && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <Check className="w-4 h-4" /> Crop Result Ready
                  </span>
                  <a
                    href={croppedUrl}
                    download={`cropped-${sourceImage.name}`}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Cropped Area</span>
                  </a>
                </div>
                <div className="flex justify-center bg-slate-100 dark:bg-slate-900 rounded-xl p-4 overflow-hidden max-h-80">
                  <img src={croppedUrl} alt="Cropped" className="max-h-72 object-contain rounded shadow-xs" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: EXIF & Metadata Viewer */}
        {activeTab === 'metadata' && sourceImage && (
          <div className="space-y-6 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Image Metadata Properties
                </h4>
                <p className="text-xs text-slate-400">
                  Analyzed locally from file headers without exposing confidential camera tags to remote servers.
                </p>
              </div>

              <button
                onClick={handleDownloadStripped}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download EXIF-Stripped File</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {metadataList.map((meta, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between"
                >
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{meta.key}</span>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate mr-2">{meta.value}</span>
                    <button
                      onClick={() => copyToClipboard(meta.value, `meta-${i}`)}
                      className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                      title="Copy value"
                    >
                      {copied === `meta-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
