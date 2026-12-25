import React, { useState, useEffect } from 'react';
import { Building2, ShieldCheck, CheckCircle2, AlertTriangle, Save } from 'lucide-react';
import { institutionService } from '../services/api';

export default function InstitutionManagementPage() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    institutionService
      .get()
      .then((data) => {
        setProfile(data);
        setName(data.name || '');
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setMessage(null);
    try {
      const updated = await institutionService.update({ name: name.trim() });
      setProfile((p) => ({ ...p, name: updated.name }));
      const stored = JSON.parse(localStorage.getItem('auth_user') || '{}');
      localStorage.setItem('auth_user', JSON.stringify({ ...stored, name: updated.name }));
      setMessage({ type: 'success', text: 'Institution name updated successfully.' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update institution profile.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading institution profile...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">Institution Management</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your institution identity and verify on-chain issuer authorization
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs text-slate-500 font-medium">Off-Chain Account</span>
          <div className="flex items-center gap-2 pt-0.5">
            {profile?.is_authorized ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            )}
            <span className="text-sm font-bold text-slate-900">
              {profile?.is_authorized ? 'Authorized' : 'Suspended'}
            </span>
          </div>
        </div>

        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs text-slate-500 font-medium">On-Chain Issuer Status</span>
          <div className="flex items-center gap-2 pt-0.5">
            <ShieldCheck
              className={`w-4 h-4 ${
                profile?.onchain_authorized ? 'text-emerald-600' : 'text-slate-400'
              }`}
            />
            <span className="text-sm font-bold text-slate-900">
              {profile?.onchain_authorized === true
                ? 'Authorized on Contract'
                : profile?.onchain_authorized === false
                ? 'Not Authorized'
                : 'Node Offline'}
            </span>
          </div>
        </div>

        <div className="enterprise-card p-4 space-y-1">
          <span className="text-xs text-slate-500 font-medium">Credentials Issued</span>
          <div className="text-xl font-bold text-slate-900">
            {profile?.certificates_issued ?? 0}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({profile?.certificates_revoked ?? 0} revoked)
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="enterprise-card p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <Building2 className="w-4 h-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-slate-900">Institution Profile</h2>
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg text-xs border ${
              message.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">Institution Display Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="enterprise-input"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Administrator Email</label>
            <input
              type="text"
              disabled
              value={profile?.email || ''}
              className="enterprise-input bg-slate-50 text-slate-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700">Role</label>
            <input
              type="text"
              disabled
              value={(profile?.role || 'admin').toUpperCase()}
              className="enterprise-input bg-slate-50 text-slate-500"
            />
          </div>

          <div className="space-y-1 sm:col-span-2">
            <label className="text-xs font-medium text-slate-700">
              Authorized Ethereum Issuer Wallet
            </label>
            <input
              type="text"
              disabled
              value={profile?.wallet_address || ''}
              className="enterprise-input bg-slate-50 text-slate-600 font-mono text-xs"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Institution Profile'}
        </button>
      </form>
    </div>
  );
}
