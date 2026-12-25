import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  WifiOff,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import BlockchainProofCard from './BlockchainProofCard';

const STATUS_CONFIG = {
  VALID: {
    title: 'VERIFIED AND VALID',
    subtitle: 'Cryptographic integrity and on-chain registration confirmed',
    icon: CheckCircle2,
    border: 'border-emerald-300',
    bg: 'bg-emerald-50/60',
    iconBg: 'bg-emerald-100 text-emerald-700',
    badge: 'text-emerald-700',
  },
  REVOKED: {
    title: 'REVOKED',
    subtitle: 'This credential has been revoked by the issuing institution',
    icon: AlertTriangle,
    border: 'border-amber-300',
    bg: 'bg-amber-50/60',
    iconBg: 'bg-amber-100 text-amber-700',
    badge: 'text-amber-700',
  },
  INVALID: {
    title: 'TAMPERED / HASH MISMATCH',
    subtitle: 'Document SHA-256 fingerprint does not match the blockchain record',
    icon: XCircle,
    border: 'border-red-300',
    bg: 'bg-red-50/60',
    iconBg: 'bg-red-100 text-red-700',
    badge: 'text-red-700',
  },
  NOT_FOUND: {
    title: 'CERTIFICATE NOT FOUND',
    subtitle: 'No matching record exists on the smart contract ledger',
    icon: HelpCircle,
    border: 'border-slate-300',
    bg: 'bg-slate-50',
    iconBg: 'bg-slate-200 text-slate-600',
    badge: 'text-slate-700',
  },
  BLOCKCHAIN_UNAVAILABLE: {
    title: 'BLOCKCHAIN UNAVAILABLE',
    subtitle: 'Could not reach the blockchain node to establish verification status',
    icon: WifiOff,
    border: 'border-slate-300',
    bg: 'bg-slate-50',
    iconBg: 'bg-amber-100 text-amber-700',
    badge: 'text-amber-700',
  },
  ERROR: {
    title: 'VERIFICATION ERROR',
    subtitle: 'An unexpected error occurred while verifying this credential',
    icon: ShieldAlert,
    border: 'border-red-300',
    bg: 'bg-red-50/40',
    iconBg: 'bg-red-100 text-red-700',
    badge: 'text-red-700',
  },
};

export default function VerificationResultCard({ result }) {
  if (!result) return null;

  const cfg = STATUS_CONFIG[result.status] || STATUS_CONFIG.ERROR;
  const Icon = cfg.icon;
  const showMetadata = ['VALID', 'REVOKED', 'INVALID'].includes(result.status);

  return (
    <div className="space-y-5">
      {/* Primary Verdict Banner */}
      <div className={`enterprise-card p-6 border-2 ${cfg.border} ${cfg.bg} space-y-5`}>
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-xl shrink-0 ${cfg.iconBg}`}>
            <Icon className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <span className={`text-[11px] font-bold uppercase tracking-wider block ${cfg.badge}`}>
              {cfg.subtitle}
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#14213D] mt-0.5">
              {cfg.title}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{result.message}</p>
          </div>
        </div>

        {/* 4-Pillar Trust Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-white border border-slate-200">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Cryptographic Integrity
            </span>
            <span
              className={`text-xs font-bold mt-0.5 block ${
                !result.blockchain_available || result.status === 'NOT_FOUND'
                  ? 'text-slate-500'
                  : result.hash_matches
                  ? 'text-emerald-700'
                  : 'text-red-700'
              }`}
            >
              {!result.blockchain_available || result.status === 'NOT_FOUND'
                ? 'Unverified'
                : result.hash_matches
                ? 'Hash Verified'
                : 'Hash Mismatch'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-white border border-slate-200">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Issuer Authorization
            </span>
            <span
              className={`text-xs font-bold mt-0.5 block ${
                result.issuer_authorized === true
                  ? 'text-emerald-700'
                  : result.issuer_authorized === false
                  ? 'text-red-700'
                  : 'text-slate-500'
              }`}
            >
              {result.issuer_authorized === true
                ? 'Authorized Issuer'
                : result.issuer_authorized === false
                ? 'Unauthorized'
                : 'Unavailable'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-white border border-slate-200">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Revocation Status
            </span>
            <span
              className={`text-xs font-bold mt-0.5 block ${
                !result.blockchain_available || result.status === 'NOT_FOUND'
                  ? 'text-slate-500'
                  : result.is_revoked
                  ? 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {!result.blockchain_available || result.status === 'NOT_FOUND'
                ? 'Unknown'
                : result.is_revoked
                ? 'Revoked'
                : 'Not Revoked'}
            </span>
          </div>

          <div className="p-3 rounded-lg bg-white border border-slate-200">
            <span className="text-[10px] font-semibold uppercase text-slate-400 block">
              Node Availability
            </span>
            <span
              className={`text-xs font-bold mt-0.5 block ${
                result.blockchain_available ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {result.blockchain_available ? 'Online' : 'Unavailable'}
            </span>
          </div>
        </div>

        {/* Credential Metadata */}
        {showMetadata && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-lg bg-white border border-slate-200 text-xs">
            <div>
              <span className="text-slate-400 block mb-0.5">Certificate ID</span>
              <span className="font-mono font-bold text-slate-900">{result.certificate_id}</span>
            </div>
            {result.student_name && (
              <div>
                <span className="text-slate-400 block mb-0.5">Graduate Name</span>
                <span className="font-semibold text-slate-900">{result.student_name}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block mb-0.5">Issuing Institution</span>
              <span className="font-medium text-slate-900">
                {result.institution_name || 'Authorized Institution'}
              </span>
            </div>
            {result.degree && (
              <div>
                <span className="text-slate-400 block mb-0.5">Degree</span>
                <span className="font-medium text-slate-900">{result.degree}</span>
              </div>
            )}
            {result.graduation_year && (
              <div>
                <span className="text-slate-400 block mb-0.5">Graduation Year</span>
                <span className="font-medium text-slate-900">Class of {result.graduation_year}</span>
              </div>
            )}
            <div>
              <span className="text-slate-400 block mb-0.5">Issuance Date</span>
              <span className="font-medium text-slate-900">
                {result.issue_date || result.issued_at_iso || 'N/A'}
              </span>
            </div>
            {result.revoked_at_iso && (
              <div>
                <span className="text-amber-600 block mb-0.5">Revoked At</span>
                <span className="font-medium text-amber-800">{result.revoked_at_iso}</span>
              </div>
            )}
          </div>
        )}

        {/* Hash Mismatch Comparison */}
        {result.status === 'INVALID' && (
          <div className="p-4 rounded-lg bg-white border border-red-200 text-xs font-mono space-y-2">
            <div>
              <span className="text-red-700 font-bold block mb-0.5">
                Uploaded Document SHA-256:
              </span>
              <span className="text-slate-700 break-all">{result.calculated_hash}</span>
            </div>
            <div className="pt-2 border-t border-slate-100">
              <span className="text-emerald-700 font-bold block mb-0.5">
                On-Chain Registered SHA-256:
              </span>
              <span className="text-slate-700 break-all">{result.onchain_hash}</span>
            </div>
          </div>
        )}
      </div>

      {/* Blockchain Proof Card */}
      {showMetadata && (
        <BlockchainProofCard
          certificateHash={result.onchain_hash}
          blockchainTxHash={result.tx_hash}
          issuerAddress={result.issuer_address}
          issuedAt={result.issued_at}
          issuedAtIso={result.issued_at_iso}
          blockNumber={result.block_number}
        />
      )}
    </div>
  );
}
