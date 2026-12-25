import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, ArrowLeft, Share2, Check, ExternalLink, ShieldCheck } from 'lucide-react';
import { certificateService } from '../services/api';
import BlockchainProofCard from '../components/BlockchainProofCard';
import StatusBadge from '../components/StatusBadge';

export default function CertificateDetailPage() {
  const { id } = useParams();
  const [cert, setCert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    async function loadCert() {
      setLoading(true);
      try {
        const data = await certificateService.get(id);
        setCert(data);
      } catch (err) {
        setError(err.response?.data?.detail || 'Certificate not found or unauthorized.');
      } finally {
        setLoading(false);
      }
    }
    loadCert();
  }, [id]);

  const copyVerifyLink = () => {
    const url = `${window.location.origin}/verify/${id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return <div className="py-20 text-center text-slate-500 text-sm">Loading certificate details...</div>;
  }

  if (error || !cert) {
    return (
      <div className="max-w-lg mx-auto py-20 text-center space-y-3">
        <h2 className="text-lg font-bold text-slate-900">Certificate Unavailable</h2>
        <p className="text-xs text-slate-500">{error}</p>
        <Link to="/certificates" className="text-brand-600 text-xs font-semibold hover:underline">
          ← Back to Registry
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          to="/certificates"
          className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Certificate Registry
        </Link>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={copyVerifyLink} className="btn-secondary text-xs py-1.5">
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
            {copiedLink ? 'Link Copied' : 'Share Verification Link'}
          </button>
          <a
            href={certificateService.getDownloadUrl(cert.certificate_id)}
            target="_blank"
            rel="noreferrer"
            className="btn-primary text-xs py-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </a>
        </div>
      </div>

      {/* Overview Card */}
      <div className="enterprise-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded border border-brand-200">
                {cert.certificate_id}
              </span>
              <StatusBadge revoked={cert.revoked} />
            </div>
            <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">{cert.student_name}</h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              Student ID: {cert.student_id} • {cert.institution_name}
            </p>
          </div>

          <div className="sm:text-right">
            <span className="text-[11px] text-slate-400 uppercase font-semibold block">Issue Date</span>
            <span className="text-sm font-semibold text-slate-900">{cert.issue_date}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block mb-1">Degree Title</span>
            <span className="text-slate-900 font-semibold">{cert.degree}</span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block mb-1">Department</span>
            <span className="text-slate-900 font-medium">{cert.department}</span>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="text-slate-500 block mb-1">Graduation Year</span>
            <span className="text-slate-900 font-semibold">Class of {cert.graduation_year}</span>
          </div>
        </div>

        {cert.remarks && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
            <span className="text-slate-500 block mb-1">Additional Remarks</span>
            <span className="text-slate-800">{cert.remarks}</span>
          </div>
        )}

        <div className="p-4 rounded-lg bg-brand-50/60 border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-brand-600 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-slate-900">Public Verification Link</h4>
              <p className="text-[11px] text-slate-600">
                Third parties can verify this credential without logging in.
              </p>
            </div>
          </div>
          <Link to={`/verify/${cert.certificate_id}`} className="btn-primary text-xs py-1.5 shrink-0">
            Open Public Portal
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      <BlockchainProofCard
        certificateHash={cert.certificate_hash}
        blockchainTxHash={cert.blockchain_tx_hash}
        issuerAddress={cert.issuer_wallet}
        issuedAt={Math.floor(new Date(cert.created_at).getTime() / 1000)}
        issuedAtIso={cert.created_at}
        blockNumber={cert.block_number}
      />
    </div>
  );
}
