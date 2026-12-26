import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-500 py-8 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 text-[#14213D] font-semibold">
          <ShieldCheck className="w-4 h-4 text-brand-600" />
          <span>CertLedger</span>
          <span className="text-slate-400 font-normal">
            © {new Date().getFullYear()}
          </span>
        </div>

        <nav className="flex flex-wrap items-center justify-center gap-5">
          <Link to="/about" className="hover:text-slate-900 transition-colors">
            About
          </Link>
          <Link to="/verify" className="hover:text-slate-900 transition-colors">
            Verify Certificate
          </Link>
          <Link to="/login" className="hover:text-slate-900 transition-colors">
            Institution Login
          </Link>
          <Link to="/about#privacy" className="hover:text-slate-900 transition-colors">
            Privacy
          </Link>
          <Link to="/about#contact" className="hover:text-slate-900 transition-colors">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
