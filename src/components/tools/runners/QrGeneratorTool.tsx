import React, { useState, useRef, useEffect } from 'react';
import { Download, Copy, Check, Wifi, Mail, Phone, Globe } from 'lucide-react';
import QRCode from 'qrcode';
import { api } from '../../../services/api';
import confetti from 'canvas-confetti';

export const QrGeneratorTool: React.FC = () => {
  const [type, setType] = useState<'url' | 'wifi' | 'vcard' | 'email'>('url');
  const [content, setContent] = useState('https://toolvault.io');
  const [fgColor, setFgColor] = useState('#0f172a');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState(300);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // WiFi states
  const [ssid, setSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [encryption, setEncryption] = useState('WPA');

  // Contact vCard states
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Email states
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');

  const getPayload = () => {
    if (type === 'url') return content || 'https://toolvault.io';
    if (type === 'wifi') {
      return `WIFI:S:${ssid};T:${encryption};P:${wifiPass};;`;
    }
    if (type === 'vcard') {
      return `BEGIN:VCARD\nVERSION:3.0\nN:${contactName}\nTEL:${contactPhone}\nEMAIL:${contactEmail}\nEND:VCARD`;
    }
    if (type === 'email') {
      return `mailto:${emailTo}?subject=${encodeURIComponent(emailSubject)}`;
    }
    return content || 'https://toolvault.io';
  };

  const payload = getPayload();

  // Render real ISO-compliant scannable QR code onto Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: size,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: fgColor,
          light: bgColor,
        },
      },
      (err) => {
        if (err) console.error('QR generation error:', err);
      }
    );
  }, [payload, fgColor, bgColor, size]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `toolvault-qr-${Date.now()}.png`;
    a.click();

    confetti({ particleCount: 35, spread: 50 });
    api.logHistory({
      toolId: 'tool-qr-generator',
      toolName: 'QR Code Generator',
      toolSlug: 'qr-generator',
      status: 'completed',
      details: `Generated scannable PNG QR code for: ${payload.slice(0, 40)}`,
    });
  };

  const handleDownloadSvg = async () => {
    try {
      const svg = await QRCode.toString(payload, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: 'M',
        color: { dark: fgColor, light: bgColor },
      });
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `toolvault-qr-${Date.now()}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      api.logHistory({
        toolId: 'tool-qr-generator',
        toolName: 'QR Code Generator',
        toolSlug: 'qr-generator',
        status: 'completed',
        details: `Exported vector SVG QR code for: ${payload.slice(0, 40)}`,
      });
    } catch {}
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (blob && typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
          return;
        } catch {
          // fallback to text
        }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(payload);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {}
      }
    });
  };

  return (
    <div id="qr-generator-runner" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Form & Mode Selector */}
      <div className="lg:col-span-7 space-y-6">
        <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
          {[
            { id: 'url', label: 'URL / Text', icon: Globe },
            { id: 'wifi', label: 'WiFi Network', icon: Wifi },
            { id: 'vcard', label: 'Contact Card', icon: Phone },
            { id: 'email', label: 'Email', icon: Mail },
          ].map((item) => {
            const Icon = item.icon;
            const active = type === item.id;
            return (
              <button
                key={item.id}
                id={`qr-tab-${item.id}`}
                onClick={() => setType(item.id as any)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xs">
          {type === 'url' && (
            <div>
              <label htmlFor="qr-input-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Target URL or Text Message
              </label>
              <textarea
                id="qr-input-url"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="https://yourwebsite.com or any raw text..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 focus:outline-indigo-500 text-slate-900 dark:text-white"
              />
            </div>
          )}

          {type === 'wifi' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="qr-input-ssid" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Network Name (SSID)</label>
                <input
                  id="qr-input-ssid"
                  type="text"
                  value={ssid}
                  onChange={(e) => setSsid(e.target.value)}
                  placeholder="e.g. Office_Guest_5G"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="qr-input-wifipass" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <input
                  id="qr-input-wifipass"
                  type="password"
                  value={wifiPass}
                  onChange={(e) => setWifiPass(e.target.value)}
                  placeholder="Network password"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="qr-input-wifi-enc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Security Type</label>
                <select
                  id="qr-input-wifi-enc"
                  value={encryption}
                  onChange={(e) => setEncryption(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="WPA">WPA / WPA2 / WPA3 Personal</option>
                  <option value="WEP">WEP (Legacy)</option>
                  <option value="nopass">No Encryption (Open)</option>
                </select>
              </div>
            </div>
          )}

          {type === 'vcard' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="qr-input-vcard-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  id="qr-input-vcard-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="qr-input-vcard-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                <input
                  id="qr-input-vcard-phone"
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="qr-input-vcard-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                <input
                  id="qr-input-vcard-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="jane.doe@company.com"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {type === 'email' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="qr-input-email-to" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Recipient Email</label>
                <input
                  id="qr-input-email-to"
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="support@toolvault.io"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="qr-input-email-sub" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Pre-filled Subject</label>
                <input
                  id="qr-input-email-sub"
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Product Inquiry"
                  className="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Styling, Resolution & Color Pickers */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="qr-fg-color" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Pattern Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-fg-color"
                  type="color"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300">{fgColor}</span>
              </div>
            </div>

            <div>
              <label htmlFor="qr-bg-color" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Background Color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="qr-bg-color"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer border-0 bg-transparent"
                />
                <span className="text-xs font-mono text-slate-600 dark:text-slate-300">{bgColor}</span>
              </div>
            </div>

            <div>
              <label htmlFor="qr-size-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Resolution
              </label>
              <select
                id="qr-size-select"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value={240}>240 × 240 px</option>
                <option value={300}>300 × 300 px</option>
                <option value={512}>512 × 512 px</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Live QR Preview & Actions */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5">
        <div className="p-4 bg-white rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700/60">
          <canvas ref={canvasRef} className="rounded-lg max-w-full h-auto" />
        </div>

        <div className="w-full space-y-3">
          <div className="flex flex-wrap gap-2 justify-center">
            <button
              id="download-qr-btn"
              onClick={handleDownloadPng}
              className="flex-1 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              PNG
            </button>
            <button
              id="download-qr-svg-btn"
              onClick={handleDownloadSvg}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              SVG
            </button>
            <button
              id="copy-qr-btn"
              onClick={handleCopyImage}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            ISO/IEC 18004 scannable QR code. Point any phone camera to test.
          </p>
        </div>
      </div>
    </div>
  );
};
