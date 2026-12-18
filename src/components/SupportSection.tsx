import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, Send } from 'lucide-react';
import { SupportRequest, SupportRequestType } from '../types/file';
import {
  TELEGRAM_CHANNEL_URL,
  TelegramLogoIcon,
  YOUTUBE_CHANNEL_URL,
  YouTubeLogoIcon,
} from './SocialIcons';

interface SupportSectionProps {
  prefilledSubject?: string;
  prefilledType?: SupportRequestType;
  onSubmitRequest: (req: SupportRequest) => void;
}

const FAQ_ITEMS = [
  {
    id: 'faq-how-to-download',
    question: 'How to Download files from ABHIXFFLIVE?',
    answer:
      '1. Pick any mod, config, or tool from Gaming Files & Downloads and click Download. 2. Wait for the 3-second preparation countdown to finish. 3. Complete the short verification flow naturally without skipping or using bypass extensions. 4. Once unlocked, your file download starts immediately—no account or login required.',
  },
  {
    id: 'faq-how-to-apply',
    question: 'How to Apply downloaded ZIP configs, mods, or APKs safely?',
    answer:
      'For ZIP packs (Hologram, Invisible Gloo, Configs, Scripts), extract the archive with ZArchiver or your device file manager, then copy the extracted folder into the path listed in the file notes (usually Android/data/com.dts.freefiremax/files/contentcache or your app folder) and restart the game. For APK releases, enable "Install from unknown sources" for your browser, install the package, and test on a secondary/practice account first.',
  },
  {
    id: 'faq-updates-broken-links',
    question: 'How do I check for OB File Updates or report Broken Links?',
    answer:
      'Every time a new Free Fire OB update drops, updated files are posted right here in Gaming Files & Downloads and announced on YouTube (@ABHIXFFLIVE) and Telegram (ABHIXFFLIVEMODS). If a mirror expires or stops working, click "Report broken link" inside the file detail popup or submit the form beside this FAQ to request a fresh mirror.',
  },
];

export function SupportSection({
  prefilledSubject = '',
  prefilledType = 'file-request',
  onSubmitRequest,
}: SupportSectionProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [requestType, setRequestType] = useState<SupportRequestType>(prefilledType);
  const [subject, setSubject] = useState(prefilledSubject);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (prefilledSubject) {
      setSubject(prefilledSubject);
      setRequestType(prefilledType);
      setSubmitted(false);
    }
  }, [prefilledSubject, prefilledType]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setError('Please complete all fields before submitting your request.');
      return;
    }

    const newRequest: SupportRequest = {
      id: `req-${Date.now().toString(36)}`,
      name: name.trim(),
      email: email.trim(),
      type: requestType,
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString().split('T')[0],
      status: 'open',
    };

    onSubmitRequest(newRequest);
    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <section
      id="support"
      className="mt-20 pt-16 border-t border-white/[0.08]"
      aria-labelledby="support-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2
            id="support-heading"
            className="text-2xl sm:text-3xl font-bold text-[#F5F5FA] text-balance"
          >
            Support & File Requests
          </h2>
          <p className="mt-2 text-sm text-slate-400 leading-relaxed">
            Step-by-step help on downloading, applying files, checking OB updates, or requesting fresh mirrors from @ABHIXFFLIVE.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-rose-100 bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 rounded-xl transition-colors whitespace-nowrap"
          >
            <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
            @ABHIXFFLIVE
          </a>
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-sky-100 bg-sky-500/15 border border-sky-400/35 hover:bg-sky-500/25 rounded-xl transition-colors whitespace-nowrap"
          >
            <TelegramLogoIcon className="w-4 h-4 shrink-0" />
            ABHIXFFLIVEMODS
          </a>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* FAQ Accordion */}
        <div id="faq" className="lg:col-span-6 scroll-mt-24">
          <h3 className="text-sm font-semibold text-slate-200 mb-4">Frequently Asked Questions</h3>
          <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="text-sm font-medium text-[#F5F5FA] group-hover:text-violet-300 transition-colors">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-violet-400' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 pr-6 text-sm text-slate-300/85 leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact / Request a File Form */}
        <div
          id="request-file"
          className="lg:col-span-6 scroll-mt-24 glass-panel rounded-2xl p-6"
        >
          <h3 className="text-base font-bold text-[#F5F5FA]">Contact or Request a File</h3>
          <p className="mt-1 text-xs text-slate-400">
            Need a specific Free Fire Max APK, sensitivity config, GFX tool, or mirror fix on ABHIXFFLIVE? Send a request below.
          </p>

          {submitted ? (
            <div className="mt-6 py-8 text-center space-y-3">
              <div className="w-11 h-11 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h4 className="text-base font-semibold text-[#F5F5FA]">Request Received</h4>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                Your submission has been saved for the ABHIXFFLIVE team to review.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg btn-brand cursor-pointer"
              >
                Submit Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <p role="alert" className="text-xs text-rose-400">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="support-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Your Name
                  </label>
                  <input
                    id="support-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="support-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="support-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="support-type" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Request Type
                  </label>
                  <select
                    id="support-type"
                    value={requestType}
                    onChange={(e) => setRequestType(e.target.value as SupportRequestType)}
                    className="w-full px-3 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] focus:outline-none"
                  >
                    <option value="file-request" className="bg-[#0D0C14]">
                      Request a File
                    </option>
                    <option value="broken-link" className="bg-[#0D0C14]">
                      Report Broken Link
                    </option>
                    <option value="general" className="bg-[#0D0C14]">
                      General Support
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="support-subject" className="block text-xs font-medium text-slate-300 mb-1.5">
                    File Name or Topic
                  </label>
                  <input
                    id="support-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. FF Max OB47 Sensitivity Config"
                    className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="support-message" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Details
                </label>
                <textarea
                  id="support-message"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share version requirements, platform (Android/Windows/Linux), or issue details..."
                  className="w-full px-3.5 py-2 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Send Request
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
