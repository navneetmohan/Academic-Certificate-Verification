import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, EyeOff, Mail } from 'lucide-react';
import PageHeader from '../components/PageHeader';

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <PageHeader
        title="About CertLedger"
        subtitle="Technical overview, privacy architecture, and contact information."
      />

      <div className="enterprise-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
          <ShieldCheck className="w-4 h-4 text-brand-600" />
          <span>How Verification Works</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          CertLedger uses a hybrid on-chain/off-chain architecture. When an authorized institution
          issues an academic certificate, a canonical PDF is generated and its SHA-256
          cryptographic fingerprint is anchored to an Ethereum EVM smart contract
          (`AcademicCertificateRegistry`). Third-party verifiers can confirm document integrity and
          revocation status without an account.
        </p>
      </div>

      <div id="privacy" className="enterprise-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
          <EyeOff className="w-4 h-4 text-emerald-600" />
          <span>Privacy & Data Protection</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          No personally identifiable information (student names, IDs, or grades) is written to the
          blockchain. Only a 32-byte one-way SHA-256 digest, the issuer wallet address, issuance
          timestamp, and revocation flag are recorded on-chain.
        </p>
      </div>

      <div id="contact" className="enterprise-card p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#14213D]">
          <Mail className="w-4 h-4 text-brand-600" />
          <span>Support & Institution Onboarding</span>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          For institution onboarding or verification inquiries, contact your university registrar
          or system administrator.
        </p>
        <div className="pt-1">
          <Link to="/verify" className="btn-primary text-xs">
            <Lock className="w-3.5 h-3.5" />
            Go to Verification Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
