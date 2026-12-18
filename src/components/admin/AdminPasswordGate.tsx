import { FormEvent, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { authService } from '../../services/authService';
import { AdminResetTokenRecord } from '../../types/file';
import { AdminResetModal } from './AdminResetModal';

interface AdminPasswordGateProps {
  brandLogoUrl: string;
  onUnlock: () => void;
  onCancel: () => void;
}

type LoginStep = 'gmail' | 'password';

export function AdminPasswordGate({
  brandLogoUrl,
  onUnlock,
  onCancel,
}: AdminPasswordGateProps) {
  const [step, setStep] = useState<LoginStep>('gmail');
  const [gmailInput, setGmailInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const [resetPayload, setResetPayload] = useState<{
    record: AdminResetTokenRecord;
    resetUrl: string;
    mode: 'preview-simulation';
  } | null>(null);

  const handleGmailStepSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (authService.verifyAdminGmail(gmailInput)) {
      setError('');
      setPassword('');
      setStep('password');
    } else {
      setError('Invalid credentials');
    }
  };

  const handlePasswordStepSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (authService.verifyAdminPassword(password)) {
      setError('');
      onUnlock();
    } else {
      setError('Invalid credentials');
    }
  };

  const handleChangeGmail = () => {
    setStep('gmail');
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleSendReset = async () => {
    setSendingReset(true);
    setError('');
    try {
      const payload = await authService.sendResetLinkToAuthorizedGmail();
      setResetPayload(payload);
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-panel rounded-2xl p-7 shadow-[0_24px_80px_-20px_rgba(124,58,237,0.4)]">
        <div className="flex items-center gap-3">
          <BrandLogo src={brandLogoUrl} size="md" />
          <div>
            <h1 className="text-xl font-bold text-[#F5F5FA]">ABHIXFFLIVE Admin</h1>
            <p className="text-xs text-slate-400">
              {step === 'gmail'
                ? 'Step 1 of 2 · Verify Admin Gmail'
                : 'Step 2 of 2 · Enter Admin Password'}
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-300/85 leading-relaxed">
          {step === 'gmail'
            ? 'Enter the authorized administrator Gmail address to continue to password verification.'
            : 'Administrator email verified. Enter your password to unlock the ABHIXFFLIVE Admin Panel.'}
        </p>

        {step === 'gmail' ? (
          <form key="admin-step-gmail" onSubmit={handleGmailStepSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-gmail"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Admin Gmail
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  key="admin-gmail-input"
                  id="admin-gmail"
                  type="email"
                  value={gmailInput}
                  onChange={(e) => {
                    setGmailInput(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter admin Gmail address"
                  autoComplete="username"
                  autoFocus
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              {error && (
                <p role="alert" className="mt-2 text-xs text-rose-400">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-2.5 px-4 text-sm font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-xl transition-colors cursor-pointer"
              >
                Back to Catalog
              </button>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        ) : (
          <form
            key="admin-step-password"
            onSubmit={handlePasswordStepSubmit}
            className="mt-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-black/40 border border-emerald-400/25 rounded-xl text-xs">
              <span className="inline-flex items-center gap-2 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Admin Gmail verified
              </span>
              <button
                type="button"
                onClick={handleChangeGmail}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-medium cursor-pointer"
              >
                <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                Change Gmail
              </button>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  key="admin-password-input"
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter admin password"
                  autoComplete="current-password"
                  autoFocus
                  className="w-full pl-10 pr-10 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && (
                <p role="alert" className="mt-2 text-xs text-rose-400">
                  {error}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end text-xs text-slate-400">
              <button
                type="button"
                onClick={handleSendReset}
                disabled={sendingReset}
                className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-medium cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                {sendingReset ? 'Sending...' : 'Send Reset Link to Gmail'}
              </button>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-2.5 px-4 text-sm font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-xl transition-colors cursor-pointer"
              >
                Back to Catalog
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 text-sm font-semibold rounded-xl btn-brand cursor-pointer"
              >
                Unlock Panel
              </button>
            </div>
          </form>
        )}
      </div>

      <AdminResetModal
        key={resetPayload?.record.token ?? 'closed'}
        resetPayload={resetPayload}
        onClose={() => setResetPayload(null)}
        onPasswordResetSuccess={() => {
          setPassword('');
          setError('');
        }}
      />
    </main>
  );
}
