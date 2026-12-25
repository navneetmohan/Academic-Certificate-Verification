import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, WifiOff } from 'lucide-react';

export default function StatusBadge({ status, revoked = false, className = '' }) {
  const s = (status || (revoked ? 'REVOKED' : 'VALID')).toUpperCase();

  if (s === 'VALID' || s === 'ACTIVE' || s === 'ISSUED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        VALID
      </span>
    );
  }

  if (s === 'REVOKED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
      >
        <AlertTriangle className="w-3.5 h-3.5" />
        REVOKED
      </span>
    );
  }

  if (s === 'INVALID' || s === 'MODIFIED' || s === 'TAMPERED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 ${className}`}
      >
        <XCircle className="w-3.5 h-3.5" />
        TAMPERED / INVALID
      </span>
    );
  }

  if (s === 'BLOCKCHAIN_UNAVAILABLE' || s === 'ERROR') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300 ${className}`}
      >
        <WifiOff className="w-3.5 h-3.5" />
        {s === 'BLOCKCHAIN_UNAVAILABLE' ? 'NODE UNAVAILABLE' : 'ERROR'}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 ${className}`}
    >
      <HelpCircle className="w-3.5 h-3.5" />
      NOT FOUND
    </span>
  );
}
