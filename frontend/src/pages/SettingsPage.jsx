import React, { useState } from 'react';
import { KeyRound, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import { authService } from '../services/api';

export default function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    if (newPassword.length < 8) {
      setStatusMsg({ type: 'error', text: 'New password must be at least 8 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMsg({ type: 'error', text: 'New password and confirmation do not match.' });
      return;
    }

    setLoading(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      setStatusMsg({ type: 'success', text: 'Administrator password updated successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update password.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">Security & Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage administrator credentials and session security
        </p>
      </div>

      <form onSubmit={handlePasswordChange} className="enterprise-card p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <KeyRound className="w-4 h-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-slate-900">Change Administrator Password</h2>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-lg text-xs border flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-700">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="enterprise-input"
            autoComplete="current-password"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-700">New Password (min 8 chars)</label>
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="enterprise-input"
            autoComplete="new-password"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-700">Confirm New Password</label>
          <input
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="enterprise-input"
            autoComplete="new-password"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      <div className="enterprise-card p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Session & Storage Security</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          Authentication tokens are issued as HttpOnly cookies with SameSite protection, and
          document SHA-256 verification is always computed server-side from uploaded PDF bytes.
        </p>
      </div>
    </div>
  );
}
