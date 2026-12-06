import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, Shield, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import studioWorkspaceImg from '../../assets/images/about_studio_workspace_1795544707100.jpg';
import founderPortraitImg from '../../assets/images/about_founder_portrait_1795544708021.jpg';

interface AboutPageProps {
  onNavigate: (view: string, param?: string) => void;
  onOpenTool: (slug: string) => void;
}

const KPI_METRICS = [
  { value: '83+', label: 'Browser-Local Tools', detail: 'Every single tool 100% Free to use' },
  { value: '0', label: 'Files Uploaded', detail: 'Strict RAM-only client processing' },
  { value: '8', label: 'Core Suites', detail: 'PDF, Media, Dev, Student & Finance' },
  { value: '100/day', label: 'Free Daily Passes', detail: 'Plus STUDENT100 30-day Unlimited Pro' },
];

const ENGINEERING_PRINCIPLES = [
  {
    number: '01.',
    title: 'Privacy by Architecture, Not Policy',
    body: 'Most online file utilities promise to delete your PDF or contract after an hour. ToolVault eliminates that trust gap entirely: PDF redaction, signing, OCR, image compression, and JWT inspection run purely inside your browser tab.',
  },
  {
    number: '02.',
    title: 'Zero Bloat & Instant Utility',
    body: 'Everyday digital tasks—trimming an audio lecture, converting Word to PDF, generating a clean QR code, or computing semester CGPA—should take seconds without banner pop-ups, fake countdown timers, or forced account walls.',
  },
  {
    number: '03.',
    title: 'Accessible Local & Global Pricing',
    body: 'We built ToolVault with Indian students, freelance creators, and independent engineers in mind. Students unlock Pro free for a month with STUDENT100, and full Pro upgrades activate directly via PhonePe / UPI QR.',
  },
];

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate, onOpenTool }) => {
  const [studioImgFailed, setStudioImgFailed] = useState(false);
  const [portraitImgFailed, setPortraitImgFailed] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMsg = message.trim();

    if (!trimmedName) {
      setFormError('Please enter your name.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (trimmedMsg.length < 10) {
      setFormError('Please write a brief message (at least 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const entry = await api.submitSupportTicket({
        topic: 'general',
        name: trimmedName,
        email: trimmedEmail,
        subject: 'About Page Partnership / Feedback Inquiry',
        message: trimmedMsg,
      });
      setSubmittedTicketId(entry.id);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save inquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="about-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 space-y-24">
      {/* 1. Editorial Hero */}
      <section className="space-y-10">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            About ToolVault · Independent Software Studio
          </p>
          <h1
            className="font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.08]"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            One honest workspace replacing a hundred ad-cluttered utility tabs.
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            ToolVault started from a simple frustration: resizing an image, merging PDF pages, decoding a JWT token, or extracting clean audio shouldn’t require uploading personal files to unknown servers or juggling five separate subscriptions.
          </p>
        </div>

        <div className="w-full aspect-video max-h-[500px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm">
          {!studioImgFailed ? (
            <img
              src={studioWorkspaceImg}
              alt="Sunlit independent engineering studio workspace behind ToolVault"
              referrerPolicy="no-referrer"
              onError={() => setStudioImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center space-y-3 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-900 dark:to-slate-800">
              <Sparkles className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
              <p className="font-semibold text-slate-900 dark:text-white">Independent Craftsmanship</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
                Engineered for creators, students, and developers who value private local software.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. 4-Column Unboxed KPI Strip */}
      <section className="border-y border-slate-200 dark:border-slate-800 py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {KPI_METRICS.map((kpi) => (
            <div key={kpi.label} className="space-y-1.5">
              <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                {kpi.value}
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{kpi.label}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Founder & Builder Story */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <div className="lg:col-span-5">
          <div className="aspect-square rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm">
            {!portraitImgFailed ? (
              <img
                src={founderPortraitImg}
                alt="Portrait of Tauseef Ansari, founder and lead engineer of ToolVault"
                referrerPolicy="no-referrer"
                onError={() => setPortraitImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center space-y-2 bg-slate-100 dark:bg-slate-900">
                <Shield className="w-10 h-10 text-indigo-600 dark:text-indigo-400" />
                <p className="font-bold text-slate-900 dark:text-white">Tauseef Ansari</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Founder & Lead Engineer</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Founder & Craftsmanship
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
              Built in public for students, creators, and pragmatic engineers.
            </h2>
          </div>

          <div className="space-y-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              Created by <strong className="text-slate-900 dark:text-white font-semibold">Tauseef Ansari</strong>, ToolVault brings together 83+ practical utilities—from full PDF editing, OCR, and digital signing to SVG/photo filters, PDF invoicing, SQL/diff dev tools, and YouTube audio tools—inside one responsive keyboard-first interface.
            </p>
            <p>
              Instead of locking essential tools behind paywalls or selling uploaded file metadata, ToolVault keeps all 83+ utilities open and free with a generous 100-pass daily allowance, supports students with a full free month of Unlimited Pro via promo code <span className="font-mono font-semibold text-slate-900 dark:text-white">STUDENT100</span>, and funds ongoing engineering through optional high-volume Pro Creator &amp; Team upgrades via PhonePe / UPI QR.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              onClick={() => onNavigate('tools')}
              className="inline-flex items-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold px-5 py-3 rounded-xl hover:opacity-90 transition-opacity text-sm"
            >
              <span>Explore the Tools</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onOpenTool('pdf-merger')}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Try PDF Merger →
            </button>
            <button
              onClick={() => onNavigate('features')}
              className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              See Platform Features →
            </button>
          </div>
        </div>
      </section>

      {/* 4. Numbered Engineering Principles */}
      <section className="space-y-8">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
            What Guides Every Release
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Three engineering commitments
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ENGINEERING_PRINCIPLES.map((principle) => (
            <div
              key={principle.number}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-3"
            >
              <p className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {principle.number}
              </p>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                {principle.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {principle.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Direct Reach-Out / Feedback Form */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-xs font-semibold uppercase tracking-wider">
            <Mail className="w-4 h-4" />
            <span>Get in Touch</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Have a tool request, campus partnership, or feedback?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every note goes straight into our workspace ticket log. Tell us which browser-local utility would save you time next or ask about Student & Team setups.
          </p>
          <div className="pt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
            <p>
              Direct UPI Merchant: <span className="font-semibold text-slate-800 dark:text-slate-200">Tauseef Ansari (7310359369@ybl)</span>
            </p>
            <p>Need bug triage or feature voting? Open the dedicated Help Center anytime.</p>
          </div>
          <button
            onClick={() => onNavigate('support')}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1.5"
          >
            <span>Open Help Center & FAQ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="lg:col-span-7">
          {submittedTicketId ? (
            <div className="p-6 sm:p-8 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-4">
              <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-bold">Inquiry saved to workspace log</h3>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Reference ID <span className="font-mono font-semibold">{submittedTicketId}</span> has been recorded. Thank you for helping shape ToolVault.
              </p>
              <button
                onClick={() => setSubmittedTicketId(null)}
                className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="about-contact-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Your Name
                  </label>
                  <input
                    id="about-contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="about-contact-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Address
                  </label>
                  <input
                    id="about-contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="about-contact-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Message or Tool Idea
                </label>
                <textarea
                  id="about-contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what tool, format, or workflow you want added next..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-between gap-4 pt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Stored locally in your browser support log.
                </p>
                <button
                  id="about-contact-submit"
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                >
                  <span>{submitting ? 'Sending...' : 'Send Inquiry'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
};
