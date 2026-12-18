import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AdminLoginLogEntry, AdminResetTokenRecord } from '../../types/file';
import { AUTHORIZED_ADMIN_GMAIL, authService } from '../../services/authService';
import { AdminResetModal } from './AdminResetModal';

interface AdminSecurityPanelProps {
  onNotify: (message: string) => void;
}

export function AdminSecurityPanel({ onNotify }: AdminSecurityPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  const [sendingReset, setSendingReset] = useState(false);
  const [resetModalPayload, setResetModalPayload] = useState<{
    record: AdminResetTokenRecord;
    resetUrl: string;
    mode: 'preview-simulation';
  } | null>(null);

  const [loginLogs, setLoginLogs] = useState<AdminLoginLogEntry[]>(() =>
    authService.listLoginLogs()
  );
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  const refreshLogs = () => {
    setLoginLogs(authService.listLoginLogs());
  };

  const handlePasswordChange = (e: FormEvent) => {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.trim() !== confirmPassword.trim()) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    const result = authService.changeAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      setPwError(result.message);
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwSuccess(result.message);
    refreshLogs();
    onNotify('Admin password updated');
  };

  const handleSendResetLink = async () => {
    setSendingReset(true);
    try {
      const payload = await authService.sendResetLinkToAuthorizedGmail();
      setResetModalPayload(payload);
      refreshLogs();
      onNotify(`One-time reset link prepared for ${AUTHORIZED_ADMIN_GMAIL}`);
    } finally {
      setSendingReset(false);
    }
  };

  const handleClearLogs = () => {
    authService.clearLoginLogs();
    setLoginLogs([]);
    setConfirmClearLogs(false);
    onNotify('Admin login audit logs cleared');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#F5F5FA]">Admin Security & Login Activity</h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your Admin password, trigger a locked Gmail reset link, and review every sign-in event.
        </p>
      </div>

      {/* Authorized Admin Gmail + Reset Link */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-300 shrink-0">
              <Mail className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#F5F5FA]">Authorized Admin Gmail</h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Recovery and one-time password reset links are permanently locked to this verified Admin Gmail address.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSendResetLink}
            disabled={sendingReset}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl btn-brand whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            {sendingReset ? 'Sending Reset Link...' : 'Send Reset Link to Admin Gmail'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-black/40 border border-white/[0.08] rounded-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <span className="text-sm font-tabular font-medium text-[#F5F5FA] truncate">
              {AUTHORIZED_ADMIN_GMAIL}
            </span>
          </div>
          <span className="text-xs text-emerald-400 font-medium whitespace-nowrap">
            Locked Authorized Gmail
          </span>
        </div>
      </section>

      {/* Change Admin Password */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300 shrink-0">
            <KeyRound className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#F5F5FA]">Change Admin Password</h2>
            <p className="mt-1 text-xs text-slate-400">
              Update your Admin Panel password immediately. Minimum 6 characters.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          {pwError && (
            <p role="alert" className="text-xs text-rose-400">
              {pwError}
            </p>
          )}
          {pwSuccess && (
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {pwSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sec-cur-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                Current Password
              </label>
              <input
                id="sec-cur-pw"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sec-new-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                id="sec-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sec-confirm-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                id="sec-confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3.5 py-2.5 text-sm glass-input rounded-xl text-[#F5F5FA] placeholder:text-slate-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold rounded-xl btn-brand cursor-pointer"
            >
              Update Admin Password
            </button>
          </div>
        </form>
      </section>

      {/* Login Activity / Where Admin Logged In Table */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#F5F5FA]">
                Login Activity — Where Admin Logged In
              </h2>
              <p className="text-xs text-slate-400">
                Tracks every Admin unlock, failed attempt, password update, and Gmail reset request.
              </p>
            </div>
          </div>

          {loginLogs.length > 0 && (
            confirmClearLogs ? (
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-slate-400">Clear audit history?</span>
                <button
                  type="button"
                  onClick={handleClearLogs}
                  className="px-2.5 py-1 font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-md cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearLogs(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-rose-300 bg-white/[0.04] border border-white/[0.08] hover:border-rose-500/35 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Clear Logs
              </button>
            )
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-slate-400 bg-black/35">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Admin Email / Method</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Browser / Device</th>
                <th className="py-3 px-4">IP / Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loginLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-400">
                    No login activity recorded yet.
                  </td>
                </tr>
              ) : (
                loginLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      {log.status === 'success' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Success
                        </span>
                      ) : log.status === 'failed' ? (
                        <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Failed
                        </span>
                      ) : log.status === 'password_changed' ? (
                        <span className="inline-flex items-center gap-1.5 text-violet-300 font-medium">
                          <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Password Changed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Reset Sent
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-[#F5F5FA]">{log.method}</div>
                      <div className="font-tabular text-[11px] text-slate-400">{log.email}</div>
                    </td>

                    <td className="py-3 px-4 font-tabular text-slate-300 whitespace-nowrap">
                      {log.timestamp}
                    </td>

                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      {log.deviceInfo}
                    </td>

                    <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                      {log.ipLocation}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <AdminResetModal
        resetPayload={resetModalPayload}
        onClose={() => setResetModalPayload(null)}
        onPasswordResetSuccess={() => {
          refreshLogs();
          onNotify('Admin password reset via one-time Gmail token');
        }}
      />
    </div>
  );
}
