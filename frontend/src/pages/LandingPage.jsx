import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  Award,
  CheckCircle2,
  Lock,
  FileText,
  ArrowRight,
  EyeOff,
  RefreshCw,
  Upload,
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
    <div className="space-y-16 py-12">
      {/* Hero Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-600" />
          <span>Blockchain-Anchored Academic Credential Verification</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-[#14213D] tracking-tight leading-tight">
          Verifiable Academic Credentials{' '}
          <span className="text-brand-600">Without Compromising Privacy</span>
        </h1>

        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
          CertLedger anchors cryptographic SHA-256 diploma fingerprints to Ethereum smart
          contracts while keeping student records off-chain. Instant, tamper-evident verification
          for employers and universities.
        </p>

        {/* Quick Verify Search */}
        <form onSubmit={handleSearch} className="max-w-xl mx-auto pt-2">
          <div className="flex items-center bg-white rounded-xl p-1.5 border border-slate-300 shadow-card focus-within:ring-2 focus-within:ring-brand-600/20 focus-within:border-brand-600">
            <Search className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
            <input
              type="text"
              value={certIdInput}
              onChange={(e) => setCertIdInput(e.target.value)}
              placeholder="Enter Certificate ID (e.g. CERT-2026-0001)..."
              className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            <button type="submit" className="btn-primary shrink-0">
              Verify
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-center gap-4 mt-4 text-xs text-slate-500">
            <Link
              to="/verify"
              className="inline-flex items-center gap-1.5 text-brand-600 hover:text-brand-700 font-semibold"
            >
              <Upload className="w-3.5 h-3.5" />
              Or upload a PDF certificate for byte-level SHA-256 verification
            </Link>
          </div>
        </form>
      </section>

      {/* Three-Tier Architecture */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold text-[#14213D]">Built for Every Stakeholder</h2>
          <p className="text-sm text-slate-500 mt-1">
            Streamlined workflows for registrars, graduates, and third-party verifiers
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="enterprise-card p-6 space-y-4 hover:shadow-card-hover transition-shadow">
            <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">1. Issuing Institutions</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Authorized university registrars generate canonical PDF diplomas, compute SHA-256
              digests, and anchor immutable proofs on-chain.
            </p>
            <ul className="text-xs text-slate-600 space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Deterministic PDF + QR generation
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                On-chain smart contract registration
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Real-time credential revocation
              </li>
            </ul>
          </div>

          <div className="enterprise-card p-6 space-y-4 hover:shadow-card-hover transition-shadow">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">2. Graduates</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Graduates receive portable PDF credentials with embedded QR verification links
              without needing cryptocurrency wallets or gas fees.
            </p>
            <ul className="text-xs text-slate-600 space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Self-contained verifiable PDF diploma
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Mobile-ready QR verification link
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Zero personal data exposed on-chain
              </li>
            </ul>
          </div>

          <div className="enterprise-card p-6 space-y-4 hover:shadow-card-hover transition-shadow">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-[#14213D] border border-slate-200 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">3. Employers & Verifiers</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Recruiters and licensing boards verify authenticity in seconds via PDF upload,
              Certificate ID lookup, or QR scan.
            </p>
            <ul className="text-xs text-slate-600 space-y-2 pt-1">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Byte-exact SHA-256 tamper detection
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                Authoritative issuer & revocation check
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                No account or login required
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Hybrid Privacy Architecture */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="enterprise-card p-8 md:p-10 bg-white">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold text-brand-600 uppercase tracking-wider">
              Hybrid Security Architecture
            </span>
            <h2 className="text-2xl font-bold text-[#14213D] mt-1">
              Why Only Cryptographic Hashes Are Stored On-Chain
            </h2>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Storing student names or grades directly on a public ledger violates privacy
              regulations (GDPR, FERPA) and wastes gas. CertLedger separates personal metadata
              from cryptographic proof.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <EyeOff className="w-5 h-5 text-emerald-600 mb-2" />
              <h4 className="text-sm font-semibold text-slate-900">Zero PII On-Chain</h4>
              <p className="text-xs text-slate-500 mt-1">
                Student names and academic records remain strictly in off-chain storage.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <Lock className="w-5 h-5 text-brand-600 mb-2" />
              <h4 className="text-sm font-semibold text-slate-900">Tamper-Evident</h4>
              <p className="text-xs text-slate-500 mt-1">
                Altering a single byte in the PDF invalidates the SHA-256 fingerprint.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <ShieldCheck className="w-5 h-5 text-[#14213D] mb-2" />
              <h4 className="text-sm font-semibold text-slate-900">Issuer Authorization</h4>
              <p className="text-xs text-slate-500 mt-1">
                Smart contract enforces that only owner-authorized wallets can issue.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <RefreshCw className="w-5 h-5 text-amber-600 mb-2" />
              <h4 className="text-sm font-semibold text-slate-900">Instant Revocation</h4>
              <p className="text-xs text-slate-500 mt-1">
                Original issuer can revoke a compromised credential on-chain anytime.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
