import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, ArrowLeft, ShieldCheck, ShieldAlert, Copy, Check } from 'lucide-react';
import { certificateService, blockchainService } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import ExpandableDetails from '../components/ExpandableDetails';
import ConfirmationDialog from '../components/ConfirmationDialog';
import LoadingState from '../components/LoadingState';

export default function CertificateDetailPage() {
  const { id } = useParams();
  const [cert, setCert] = useState(null);
  const [networkName, setNetworkName] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadCert() {
      setLoading(true);
      try {
        const [certData, netData] = await Promise.all([
          certificateService.get(id),
          blockchainService.getStatus().catch(() => null),
        ]);
        if (!active) return;
        setCert(certData);
        setNetworkName(netData?.network_name || 'Ethereum EVM');
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.detail || 'Certificate not found.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadCert();
    return () => {
      active = false;
    };
  }, [id]);

  const handleRevoke = async () => {
    setRevoking(true);
    try {
      const updated = await certificateService.revoke(id);
      setCert(updated);
      setConfirmRevoke(false);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to revoke certificate.');
    } finally {
      setRevoking(false);
    }
  };

  const copyText = (val, key) => {
    if (!val) return;
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (loading) {
    return <LoadingState message="Loading certificate..." />;
  }

  if (error || !cert) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Certificate Unavailable</h2>
        <p className="text-xs text-slate-500">{error}</p>
        <Link to="/certificates" className="text-brand-600 text-xs font-semibold hover:underline">
          ← Back to Registry
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          to="/certificates"
          className="text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Registry
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={certificateService.getDownloadUrl(cert.certificate_id)}
            target="_blank"
            rel="noreferrer"
            className="btn-primary text-xs py-2"
          >
            <Download className="w-3.5 h-3.5" />
            Download Certificate
          </a>
          <Link to={`/verify/${cert.certificate_id}`} className="btn-secondary text-xs py-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Verify Certificate
          </Link>
          {!cert.revoked && (
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className="btn-secondary text-xs py-2 text-amber-700 border-amber-300 hover:bg-amber-50"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Revoke Certificate
            </button>
          )}
        </div>
      </div>

      {/* Primary Certificate Info */}
      <div className="enterprise-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded border border-brand-200">
                {cert.certificate_id}
              </span>
              <StatusBadge revoked={cert.revoked} />
            </div>
            <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">{cert.student_name}</h1>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block mb-0.5">Student ID</span>
            <span className="font-mono font-medium text-slate-900">{cert.student_id}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Degree</span>
            <span className="font-semibold text-slate-900">{cert.degree}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Department</span>
            <span className="font-medium text-slate-900">{cert.department}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Institution</span>
            <span className="font-medium text-slate-900">{cert.institution_name}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Graduation Year</span>
            <span className="font-medium text-slate-900">{cert.graduation_year}</span>
          </div>
          <div>
            <span className="text-slate-400 block mb-0.5">Issue Date</span>
            <span className="font-medium text-slate-900">{cert.issue_date}</span>
          </div>
          {cert.remarks && (
            <div className="sm:col-span-2 lg:col-span-3">
              <span className="text-slate-400 block mb-0.5">Remarks</span>
              <span className="text-slate-800">{cert.remarks}</span>
            </div>
          )}
        </div>
      </div>

      {/* Collapsible Advanced Technical Details */}
      <ExpandableDetails title="Advanced Technical Details">
        <div className="space-y-3 text-xs font-mono">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="font-sans font-medium">SHA-256 Fingerprint</span>
              <button
                type="button"
                onClick={() => copyText(cert.certificate_hash, 'hash')}
                className="inline-flex items-center gap-1 hover:text-slate-900 font-sans"
              >
                {copiedKey === 'hash' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'hash' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-slate-800 break-all">{cert.certificate_hash}</p>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center justify-between text-slate-500">
              <span className="font-sans font-medium">Blockchain Transaction Hash</span>
              <button
                type="button"
                onClick={() => copyText(cert.blockchain_tx_hash, 'tx')}
                className="inline-flex items-center gap-1 hover:text-slate-900 font-sans"
              >
                {copiedKey === 'tx' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedKey === 'tx' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-slate-800 break-all">{cert.blockchain_tx_hash}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-sans text-slate-400 block mb-0.5">Block Number</span>
              <span className="text-slate-900">#{cert.block_number ?? 'Confirmed'}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-sans text-slate-400 block mb-0.5">Blockchain Network</span>
              <span className="font-sans text-slate-900">{networkName}</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <span className="font-sans text-slate-400 block mb-0.5">Issuer Wallet</span>
              <span className="text-slate-900 truncate block" title={cert.issuer_wallet}>
                {cert.issuer_wallet || 'Registered Issuer'}
              </span>
            </div>
          </div>
        </div>
      </ExpandableDetails>

      <ConfirmationDialog
        open={confirmRevoke}
        title="Revoke Certificate?"
        subtitle="This action cannot be undone."
        message={`Are you sure you want to revoke ${cert.certificate_id}? Future verifications will display this certificate as Revoked.`}
        confirmLabel="Confirm Revocation"
        loading={revoking}
        onConfirm={handleRevoke}
        onCancel={() => setConfirmRevoke(false)}
      />
    </div>
  );
}
