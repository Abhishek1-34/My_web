import { FormEvent, useState } from 'react';
import { CheckCircle2, KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import { AdminResetTokenRecord } from '../../types/file';
import { authService } from '../../services/authService';

interface AdminResetModalProps {
  resetPayload: {
    record: AdminResetTokenRecord;
    resetUrl: string;
    mode: 'preview-simulation';
  } | null;
  onClose: () => void;
  onPasswordResetSuccess: () => void;
}

export function AdminResetModal({
  resetPayload,
  onClose,
  onPasswordResetSuccess,
}: AdminResetModalProps) {
  const [step, setStep] = useState<'preview' | 'apply' | 'done'>('preview');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  if (!resetPayload) return null;

  const handleApplyReset = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setError('Passwords do not match.');
      return;
    }

    const res = authService.completePasswordResetWithToken(
      resetPayload.record.token,
      newPassword
    );
    if (!res.ok) {
      setError(res.message);
      return;
    }

    setStep('done');
    setNewPassword('');
    setConfirmPassword('');
    onPasswordResetSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md glass-panel rounded-2xl overflow-hidden shadow-[0_24px_80px_-20px_rgba(124,58,237,0.45)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300">
              <Mail className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 id="reset-modal-title" className="text-sm font-bold text-[#F5F5FA]">
                Admin Gmail Reset Link
              </h2>
              <p className="text-[11px] text-slate-400">Preview Simulation · One-Time Token</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close reset modal"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {step === 'preview' && (
            <>
              <div className="p-4 bg-black/40 border border-white/[0.08] rounded-xl space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Authorized Recipient:</span>
                  <span className="text-emerald-400 font-medium">
                    Verified Admin Gmail (Hidden)
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>One-Time Token:</span>
                  <code className="font-tabular text-violet-300">
                    {resetPayload.record.token.slice(0, 14)}...
                  </code>
                </div>
                <div className="pt-2 border-t border-white/[0.06] text-slate-400 leading-relaxed">
                  In production, <code className="font-tabular text-slate-300">authService</code>{' '}
                  dispatches this single-use 15-minute reset link directly to your configured
                  administrator inbox. Use the button below to simulate opening the emailed link.
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.1] rounded-xl cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setStep('apply')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  Open Reset Link
                </button>
              </div>
            </>
          )}

          {step === 'apply' && (
            <form onSubmit={handleApplyReset} className="space-y-4">
              <div className="text-xs text-slate-300">
                Setting a new Admin password for your verified administrator account. This token can
                only be used once.
              </div>

              {error && (
                <p role="alert" className="text-xs text-rose-400">
                  {error}
                </p>
              )}

              <div>
                <label htmlFor="reset-new-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                  New Admin Password (min 6 characters)
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  autoFocus
                  className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reset-confirm-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm-pw"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="pt-1 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep('preview')}
                  className="flex-1 py-2.5 px-4 text-xs font-medium text-slate-200 bg-white/[0.06] border border-white/[0.1] rounded-xl cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  Save New Password
                </button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="py-4 text-center space-y-3">
              <div className="w-11 h-11 mx-auto rounded-full bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[#F5F5FA]">Admin Password Updated</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your one-time reset token has been consumed and the event was logged in Admin Login Activity.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 px-5 py-2.5 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
