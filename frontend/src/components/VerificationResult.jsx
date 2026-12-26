import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  WifiOff,
  Copy,
  Check,
} from 'lucide-react';
import ExpandableDetails from './ExpandableDetails';
import StatusBadge from './StatusBadge';

const STATUS_META = {
  VALID: {
    heading: 'CERTIFICATE VERIFIED',
    badgeLabel: 'VERIFIED',
    icon: CheckCircle2,
    border: 'border-emerald-300',
    bg: 'bg-emerald-50/50',
    iconStyle: 'bg-emerald-100 text-emerald-700',
  },
  REVOKED: {
    heading: 'CERTIFICATE REVOKED',
    badgeLabel: 'REVOKED',
    icon: AlertTriangle,
    border: 'border-amber-300',
    bg: 'bg-amber-50/50',
    iconStyle: 'bg-amber-100 text-amber-700',
  },
  INVALID: {
    heading: 'TAMPERED DOCUMENT DETECTED',
    badgeLabel: 'TAMPERED',
    icon: XCircle,
    border: 'border-red-300',
    bg: 'bg-red-50/50',
    iconStyle: 'bg-red-100 text-red-700',
  },
  NOT_FOUND: {
    heading: 'CERTIFICATE NOT FOUND',
    badgeLabel: 'NOT FOUND',
    icon: HelpCircle,
    border: 'border-slate-300',
    bg: 'bg-slate-50',
    iconStyle: 'bg-slate-200 text-slate-600',
  },
  BLOCKCHAIN_UNAVAILABLE: {
    heading: 'VERIFICATION UNAVAILABLE',
    badgeLabel: 'VERIFICATION UNAVAILABLE',
    icon: WifiOff,
    border: 'border-slate-300',
    bg: 'bg-slate-50',
    iconStyle: 'bg-amber-100 text-amber-700',
  },
  ERROR: {
    heading: 'VERIFICATION UNAVAILABLE',
    badgeLabel: 'VERIFICATION UNAVAILABLE',
    icon: WifiOff,
    border: 'border-red-300',
    bg: 'bg-red-50/40',
    iconStyle: 'bg-red-100 text-red-700',
  },
};

export default function VerificationResult({ result }) {
  const [copiedField, setCopiedField] = useState(null);

  if (!result) return null;

  const isVerified = result.status === 'VALID' && result.blockchain_available !== false;
  const meta = STATUS_META[result.status] || STATUS_META.ERROR;
  const Icon = meta.icon;
  const showCertInfo = ['VALID', 'REVOKED', 'INVALID'].includes(result.status);

  const copyText = (val, key) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <div className="space-y-4">
      <div className={`enterprise-card p-6 border-2 ${meta.border} ${meta.bg} space-y-5`}>
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl shrink-0 ${meta.iconStyle}`}>
            <Icon className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-bold tracking-wider uppercase text-slate-500">
                {meta.badgeLabel}
              </span>
              <StatusBadge status={isVerified ? 'VALID' : result.status} />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#14213D] mt-1">
              {meta.heading}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{result.message}</p>
          </div>
        </div>

        {showCertInfo && (
          <div className="p-4 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {result.student_name && (
              <div>
                <span className="text-slate-400 block">Student</span>
                <span className="font-semibold text-slate-900">{result.student_name}</span>
              </div>
            )}
            {result.degree && (
              <div>
                <span className="text-slate-400 block">Degree</span>
                <span className="font-semibold text-slate-900">{result.degree}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block">Institution</span>
              <span className="font-medium text-slate-900">
                {result.institution_name || 'Registered Institution'}
              </span>
            </div>
            {result.graduation_year && (
              <div>
                <span className="text-slate-400 block">Graduation Year</span>
                <span className="font-medium text-slate-900">{result.graduation_year}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block">Certificate ID</span>
              <span className="font-mono font-semibold text-slate-900">
                {result.certificate_id}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Status</span>
              <span className="font-semibold text-slate-900">
                {isVerified ? 'Valid' : meta.badgeLabel}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Expandable Technical Details */}
      <ExpandableDetails title="View Verification Details">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block mb-0.5">Document Integrity</span>
              <span className="font-semibold text-slate-900">
                {!result.blockchain_available || result.status === 'NOT_FOUND'
                  ? 'Unverified'
                  : result.hash_matches
                  ? 'Verified'
                  : 'Hash Mismatch'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block mb-0.5">Issuer Authorization</span>
              <span className="font-semibold text-slate-900">
                {result.issuer_authorized === true
                  ? 'Authorized'
                  : result.issuer_authorized === false
                  ? 'Unauthorized'
                  : 'Unavailable'}
              </span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="text-slate-400 block mb-0.5">Revocation Status</span>
              <span className="font-semibold text-slate-900">
                {!result.blockchain_available || result.status === 'NOT_FOUND'
                  ? 'Unknown'
                  : result.is_revoked
                  ? 'Revoked'
                  : 'Not Revoked'}
              </span>
            </div>
          </div>

          {result.onchain_hash && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="font-medium">SHA-256 Fingerprint</span>
                <button
                  type="button"
                  onClick={() => copyText(result.onchain_hash, 'hash')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  {copiedField === 'hash' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedField === 'hash' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="font-mono text-[11px] text-slate-800 break-all">
                {result.onchain_hash}
              </p>
            </div>
          )}

          {result.status === 'INVALID' && result.calculated_hash && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-1">
              <span className="font-medium text-red-700 block">Uploaded Document Hash</span>
              <p className="font-mono text-[11px] text-red-800 break-all">
                {result.calculated_hash}
              </p>
            </div>
          )}

          {result.tx_hash && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="flex items-center justify-between text-slate-500">
                <span className="font-medium">
                  Blockchain Transaction {result.block_number ? `(Block #${result.block_number})` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => copyText(result.tx_hash, 'tx')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  {copiedField === 'tx' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedField === 'tx' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="font-mono text-[11px] text-slate-800 break-all">{result.tx_hash}</p>
            </div>
          )}

          {result.verified_at && (
            <div className="text-[11px] text-slate-500">
              Verification Timestamp:{' '}
              <span className="font-mono text-slate-700">
                {new Date(result.verified_at).toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </ExpandableDetails>
    </div>
  );
}
