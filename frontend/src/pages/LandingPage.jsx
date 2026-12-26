import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Upload,
  ShieldCheck,
  Lock,
  EyeOff,
} from 'lucide-react';

export default function LandingPage() {
  const [certIdInput, setCertIdInput] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (certIdInput.trim()) {
      navigate(`/verify/${encodeURIComponent(certIdInput.trim())}`);
    }
  };

  return (
    <div className="space-y-16 py-14">
      {/* Hero Section */}
      <section className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-6">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-[#14213D] tracking-tight leading-tight">
          Verify Academic Credentials.{' '}
          <span className="text-brand-600">Instantly.</span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Verify the authenticity of academic certificates issued by registered institutions.
          Simple, secure and accessible to everyone.
        </p>

        {/* Primary Verification Interaction */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto pt-2 space-y-3">
          <div className="flex items-center bg-white rounded-xl p-1.5 border border-slate-300 shadow-card focus-within:ring-2 focus-within:ring-brand-600/20 focus-within:border-brand-600">
            <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
            <input
              type="text"
              value={certIdInput}
              onChange={(e) => setCertIdInput(e.target.value)}
              placeholder="Enter Certificate ID (e.g. CERT-2026-0001)"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              aria-label="Certificate ID"
            />
            <button type="submit" className="btn-primary py-2.5 px-5 shrink-0">
              Verify
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div>
            <Link
              to="/verify"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              <Upload className="w-3.5 h-3.5" />
              Or upload a certificate PDF
            </Link>
          </div>
        </form>
      </section>

      {/* How It Works */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="enterprise-card p-6 space-y-2">
            <span className="text-[11px] font-bold tracking-wider text-brand-600 uppercase">
              STEP 01: ENTER
            </span>
            <h2 className="text-base font-bold text-[#14213D]">Provide Credential</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Enter the certificate ID or upload the certificate PDF.
            </p>
          </div>

          <div className="enterprise-card p-6 space-y-2">
            <span className="text-[11px] font-bold tracking-wider text-brand-600 uppercase">
              STEP 02: VERIFY
            </span>
            <h2 className="text-base font-bold text-[#14213D]">Check Record</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              CertLedger checks the certificate against its registered record.
            </p>
          </div>

          <div className="enterprise-card p-6 space-y-2">
            <span className="text-[11px] font-bold tracking-wider text-brand-600 uppercase">
              STEP 03: CONFIRM
            </span>
            <h2 className="text-base font-bold text-[#14213D]">View Status</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              View the certificate&apos;s authenticity and current validity status.
            </p>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="enterprise-card p-6 space-y-2.5">
            <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#14213D]">Tamper Detection</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Any alteration to an issued certificate PDF is detected immediately.
            </p>
          </div>

          <div className="enterprise-card p-6 space-y-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#14213D]">Trusted Verification</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Confirm issuance and current revocation status directly from registered institutions.
            </p>
          </div>

          <div className="enterprise-card p-6 space-y-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 text-[#14213D] flex items-center justify-center">
              <EyeOff className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#14213D]">Student Privacy</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Personal student details are never published to public ledgers.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
