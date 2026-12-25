import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 py-10 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-100">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-[#14213D] font-bold text-base">
              <ShieldCheck className="w-5 h-5 text-brand-600" />
              <span>CertLedger</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              Hybrid on-chain/off-chain academic credential verification platform.
              Cryptographic SHA-256 fingerprints anchored on Ethereum EVM smart contracts
              while keeping student PII strictly off-chain.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Verification & Access
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/verify" className="hover:text-brand-600 transition-colors">
                  Public Verification Portal
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-brand-600 transition-colors">
                  Institution Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-900 uppercase tracking-wider mb-3">
              Architecture Standards
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-500">
              <li>SHA-256 (FIPS 180-4) Document Fingerprinting</li>
              <li>Solidity ^0.8.20 Smart Contract Registry</li>
              <li>Zero-PII On-Chain Privacy Model</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>© {new Date().getFullYear()} CertLedger Academic Credential Verification Platform.</p>
          <span className="font-mono text-[11px] text-slate-400">
            EVM Smart Contract Verification
          </span>
        </div>
      </div>
    </footer>
  );
}
