import React from 'react';
import { ArrowRight, Shield } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onNavigate: (view: string, param?: string) => void;
}

const PRIVACY_SECTIONS = [
  {
    number: '01.',
    title: 'Client-Side File Processing (Zero Server Uploads)',
    paragraphs: [
      'ToolVault processes files—including PDF documents, images, audio clips, video frames, JSON payloads, JWT tokens, and Markdown text—locally inside your web browser using WebAssembly, Canvas 2D, Web Audio, and Web Crypto APIs.',
      'Your uploaded documents and media remain strictly in local browser memory on your device and are not transmitted to or stored on ToolVault servers.',
    ],
  },
  {
    number: '02.',
    title: 'Browser Local Storage & Workspace Data',
    paragraphs: [
      'To preserve your preferences without requiring mandatory account sign-in, ToolVault stores workspace data in your browser localStorage under toolvault_* keys. This includes your theme preference (Light/Dark), favorite tools, local execution history, daily 100-pass counter, STUDENT100 promo redemption record, and locally recorded PhonePe / UPI UTR payment confirmations.',
      'You may export, clear, or reset this local data at any time from your Dashboard or by clearing your browser site storage.',
    ],
  },
  {
    number: '03.',
    title: 'Cookies & Google AdSense Advertising',
    paragraphs: [
      'ToolVault may display third-party advertisements served through Google AdSense to support free access to all 83+ browser-local tools. Third-party vendors, including Google, use cookies to serve ads based on a user’s prior visits to this website or other websites on the internet.',
      'Google’s use of advertising cookies enables it and its partners to serve ads to users based on their visit to ToolVault and/or other sites on the internet. Users may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com) or via https://www.aboutads.info/choices/.',
    ],
  },
  {
    number: '04.',
    title: 'Optional Network Requests Initiated by Specific Tools',
    paragraphs: [
      'While core compression, PDF editing, encoding, and calculation tools operate 100% offline, two optional utilities initiate direct client-side requests only when you actively run them: the Currency Converter fetches live exchange rates from open.er-api.com, and the YouTube Thumbnail & Asset Downloader previews public thumbnail images from img.youtube.com.',
    ],
  },
  {
    number: '05.',
    title: 'Contact Submissions & Support Inquiries',
    paragraphs: [
      'Information you enter into our About Us inquiry form or Help Center support form (name, email, subject, and message) is recorded in your local workspace support log so you can review or manage submitted tickets.',
    ],
  },
  {
    number: '06.',
    title: 'Children’s Privacy',
    paragraphs: [
      'ToolVault is a general-purpose productivity, academic, and developer utility suite and does not knowingly collect personally identifiable information from children under 13 years of age.',
    ],
  },
  {
    number: '07.',
    title: 'Policy Updates & Contact',
    paragraphs: [
      'We may update this Privacy Policy as new tools or advertising integrations are introduced. For privacy questions, cookie opt-out help, or data inquiries, please reach out through our About Us contact form or Help Center.',
    ],
  },
];

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onNavigate }) => {
  return (
    <div id="privacy-policy-page" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 space-y-12">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Legal & Compliance · Updated December 2026
        </p>
        <h1
          className="font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.1]"
          style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)' }}
        >
          Privacy Policy
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          How ToolVault handles browser-local file processing, workspace storage, cookies, and Google AdSense advertising.
        </p>
      </header>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex items-start gap-4">
        <Shield className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Zero-Upload Browser Architecture
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            PDF files, images, audio/video tracks, passwords, and tokens processed on ToolVault stay inside your browser tab and are never saved on remote file servers.
          </p>
        </div>
      </div>

      <section className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {PRIVACY_SECTIONS.map((section) => (
          <article key={section.number} className="py-7 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {section.number}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {section.title}
              </h2>
            </div>
            <div className="space-y-3 pl-0 sm:pl-9">
              {section.paragraphs.map((text) => (
                <p key={text} className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {text}
                </p>
              ))}
            </div>
          </article>
        ))}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 pt-2">
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={() => onNavigate('about')}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <span>Contact Us</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('terms')}
            className="text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Read Terms of Service →
          </button>
        </div>
        <button
          onClick={() => onNavigate('tools')}
          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          Back to Tools Directory
        </button>
      </footer>
    </div>
  );
};
