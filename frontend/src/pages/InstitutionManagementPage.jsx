import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Save } from 'lucide-react';
import { institutionService } from '../services/api';
import PageHeader from '../components/PageHeader';
import LoadingState from '../components/LoadingState';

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
      setMessage({ type: 'success', text: 'Institution name updated.' });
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
    return <LoadingState message="Loading institution details..." />;
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Institution Management"
        subtitle="Manage institution profile and registration status."
      />

      {/* Core Institution Details */}
      <div className="enterprise-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-slate-400 block mb-0.5">Institution Name</span>
          <span className="font-semibold text-slate-900 text-sm">{profile?.name}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Institution ID</span>
          <span className="font-mono font-medium text-slate-900">INST-{profile?.id}</span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Registration Status</span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
            {profile?.is_authorized ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Registered & Authorized
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Suspended
              </>
            )}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block mb-0.5">Issued Certificates</span>
          <span className="font-semibold text-slate-900">
            {profile?.certificates_issued ?? 0}
          </span>
        </div>
        <div className="sm:col-span-2 pt-2 border-t border-slate-100">
          <span className="text-slate-400 block mb-1">Authorized Administrators</span>
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="font-medium text-slate-900">{profile?.email}</span>
            <span className="text-[11px] font-semibold uppercase text-slate-500">
              {profile?.role || 'admin'}
            </span>
          </div>
        </div>
      </div>

      {/* Update Form */}
      <form onSubmit={handleSave} className="enterprise-card p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Update Institution Name</h2>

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

        <div className="space-y-1">
          <label className="text-xs font-medium text-slate-700">Institution Name</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="enterprise-input"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
