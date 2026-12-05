import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  Bug,
  Lightbulb,
  ShieldCheck,
  Send,
  CheckCircle2,
  ChevronDown,
  Sparkles,
  MessageSquare
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../../services/api';

interface SupportPageProps {
  initialTopic?: 'general' | 'report' | 'feature';
  onNavigate: (view: string, param?: string) => void;
  onOpenTool: (slug: string) => void;
}

const FAQS = [
  {
    q: 'Does ToolVault upload my files or images to any server?',
    a: 'No. The vast majority of our processing tools (including PDF manipulation, image compression, base64 conversion, hashing, regex testing, and JSON formatting) execute 100% client-side inside your browser via WebAssembly and Canvas. Your confidential files never leave your device.',
  },
  {
    q: 'Which tools are free vs paid?',
    a: 'Free Forever includes 63 everyday, creator media & complete PDF tools (including Organize, Edit, Sign, Redact, OCR, Word/Excel/PPTX conversions, Video/Audio Extractors, and Summarizer) with 15 daily passes. Only 12 special Pro utilities—such as YouTube Title & Description Generators, JWT Decoder, Base64, Markdown Live Editor, Hash Generator, and Image Metadata Viewer—unlock with Pro Creator via UPI QR.',
  },
  {
    q: 'How does the Vault Assistant work without external APIs?',
    a: 'The ToolVault Assistant and Workflow Synthesizer run 100% locally in your browser using deterministic semantic intent matching across all 75+ utilities. It requires zero API keys, works offline, and keeps every prompt private on your device.',
  },
  {
    q: 'Can I use ToolVault tools offline?',
    a: 'Yes. Once loaded, client-side tools continue to operate without an active internet connection. You can compress images, calculate GPA, generate hashes, and format JSON seamlessly in offline environments.',
  },
  {
    q: 'How do Workflows and Batch Chaining function?',
    a: 'Workflows allow you to automate multi-stage operations (such as converting images to WebP, then compressing them, then packing them into a single PDF). You can run pre-configured recipes or design your own custom multi-step pipeline.',
  },
  {
    q: 'What is the maximum file size supported?',
    a: 'Because file processing is performed in your browser using modern streaming APIs, individual files up to 100MB are supported smoothly without server timeouts.',
  }
];

export const SupportPage: React.FC<SupportPageProps> = ({
  initialTopic = 'general',
  onNavigate,
  onOpenTool: _onOpenTool
}) => {
  const [topic, setTopic] = useState<'general' | 'report' | 'feature'>(initialTopic);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  useEffect(() => {
    setTopic(initialTopic);
  }, [initialTopic]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !email.trim()) return;

    setSubmitting(true);
    try {
      await api.submitSupportTicket({
        topic,
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim()
      });
      setSubmitted(true);
      confetti({ particleCount: 60, spread: 70 });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="support-page-view" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Help & Support Center</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          How can we help you today?
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Find instant answers to common questions, report an issue, or request a new tool for our engineering backlog.
        </p>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <button
          onClick={() => {
            setTopic('general');
            setSubject('General Inquiry');
          }}
          className={`p-6 rounded-2xl border text-left transition-all ${
            topic === 'general'
              ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-500 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-3">
            <MessageSquare className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Help & Inquiries</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Questions about tool behavior, privacy guarantees, or API capabilities.
          </p>
        </button>

        <button
          onClick={() => {
            setTopic('report');
            setSubject('Bug Report: ');
          }}
          className={`p-6 rounded-2xl border text-left transition-all ${
            topic === 'report'
              ? 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-500 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-rose-600/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
            <Bug className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Report a Bug</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Encountered unexpected behavior or an error? Let our team inspect it.
          </p>
        </button>

        <button
          onClick={() => {
            setTopic('feature');
            setSubject('Feature / Tool Request: ');
          }}
          className={`p-6 rounded-2xl border text-left transition-all ${
            topic === 'feature'
              ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-500 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="w-10 h-10 rounded-xl bg-amber-600/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
            <Lightbulb className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Request a Tool</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Need a custom converter or utility? Suggest additions to the catalog.
          </p>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Contact Form */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Send a Message</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Our support engineers monitor tickets 24/7.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {topic}
            </span>
          </div>

          {submitted ? (
            <div className="py-12 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ticket Submitted Successfully</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Thank you! We have received your inquiry and our engineering team will follow up at{' '}
                <span className="font-semibold text-slate-900 dark:text-white">{email}</span>.
              </p>
              <button
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                  setSubject('');
                }}
                className="mt-4 px-5 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="support-name" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Your Name
                  </label>
                  <input
                    id="support-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Vance"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="support-email" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address *
                  </label>
                  <input
                    id="support-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="support-subject" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <input
                  id="support-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Issue with PDF splitting or request for audio trimmer"
                  className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="support-message" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Message Details *
                </label>
                <textarea
                  id="support-message"
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your issue or tool idea in detail..."
                  className="w-full p-3.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Encrypted submission</span>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <span>Sending...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* FAQs Accordion */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Frequently Asked Questions</h2>
            <Sparkles className="w-4 h-4 text-indigo-500" />
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const isExpanded = expandedFaq === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setExpandedFaq(isExpanded ? null : idx)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-850 transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform flex-shrink-0 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/60 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Direct links */}
          <div className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 text-indigo-200 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">Need immediate tools?</h4>
            <p className="text-xs text-slate-300">
              Explore our 38 client-side tools or try the AI Assistant for guided recommendations.
            </p>
            <div className="pt-2 flex items-center gap-3">
              <button
                onClick={() => onNavigate('tools')}
                className="text-xs font-bold text-white underline hover:text-indigo-300"
              >
                Browse Catalog &rarr;
              </button>
              <button
                onClick={() => onNavigate('ai')}
                className="text-xs font-bold text-white underline hover:text-indigo-300"
              >
                Launch AI Studio &rarr;
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
