import React from 'react';
import { ArrowRight } from 'lucide-react';

interface TermsOfServicePageProps {
  onNavigate: (view: string, param?: string) => void;
}

const TERMS_SECTIONS = [
  {
    number: '01.',
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing or using ToolVault, its browser-based utilities, workflows, or Pro/Team plans, you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree with any part of these terms, please discontinue use of the platform.',
    ],
  },
  {
    number: '02.',
    title: 'Permitted Use & Content Ownership',
    paragraphs: [
      'ToolVault provides browser-local utilities for editing PDFs, compressing images, converting audio/video files you own, inspecting developer tokens, and performing productivity or academic calculations.',
      'You retain 100% ownership of all files and inputs processed in your browser. You agree to use ToolVault only for lawful purposes and only with files, thumbnails, or media for which you hold the necessary rights or permissions.',
    ],
  },
  {
    number: '03.',
    title: 'Free Plan, Student Promo & Pro UPI Unlocks',
    paragraphs: [
      'The Free Forever tier includes full access to all 83+ browser utilities with a generous daily limit of 100 tool passes per calendar day (resetting at midnight local time) and 25 MB per file.',
      'Students may apply promo code STUDENT100 once per workspace for 1 complimentary month (30 days) of Pro Creator access. Paid Pro Creator and Team plans unlock unlimited daily passes, 500 MB–2 GB file caps, 100-file batch queues, custom brand presets, and an ad-free studio upon valid UPI / PhonePe UTR reference confirmation.',
    ],
  },
  {
    number: '04.',
    title: 'Informational Calculators Disclaimer',
    paragraphs: [
      'Financial, tax, currency, BMI, and GPA/CGPA tools (including Loan EMI, Compound Interest, SIP, and Discount calculators) are provided strictly for educational and informational estimation. They do not constitute financial, investment, tax, medical, or academic advising.',
    ],
  },
  {
    number: '05.',
    title: 'Service Availability & Modifications',
    paragraphs: [
      'We continually update ToolVault tools, daily quota policies, and interface features. Because processing executes inside your browser, performance and maximum supported file sizes depend on your device hardware and browser memory.',
    ],
  },
  {
    number: '06.',
    title: 'Limitation of Liability',
    paragraphs: [
      'ToolVault is provided on an "as-is" and "as-available" basis without warranties of any kind. Always keep backups of critical legal, financial, or academic documents before performing compression, redaction, or format conversion.',
    ],
  },
  {
    number: '07.',
    title: 'Support, Refunds & Contact',
    paragraphs: [
      'Pro plan upgrades carry a 30-day satisfaction guarantee. For billing questions, UTR verification assistance, bug reports, or legal inquiries, please contact us via the Help Center or About Us page.',
    ],
  },
];

export const TermsOfServicePage: React.FC<TermsOfServicePageProps> = ({ onNavigate }) => {
  return (
    <div id="terms-of-service-page" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 space-y-12">
      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          Legal & Compliance · Effective December 2026
        </p>
        <h1
          className="font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.1]"
          style={{ fontSize: 'clamp(2rem, 3.5vw, 3rem)' }}
        >
          Terms of Service
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Clear rules covering acceptable use, client-side tool execution, daily free passes, STUDENT100 access, and UPI Pro unlocks.
        </p>
      </header>

      <section className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
        {TERMS_SECTIONS.map((section) => (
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
            onClick={() => onNavigate('support')}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <span>Open Help Center</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigate('privacy')}
            className="text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            Read Privacy Policy →
          </button>
        </div>
        <button
          onClick={() => onNavigate('pricing')}
          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          View Pricing Plans
        </button>
      </footer>
    </div>
  );
};
