import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Upload, AlertTriangle } from 'lucide-react';
import { verifyService } from '../services/api';
import VerificationResultCard from '../components/VerificationResultCard';

export default function DirectVerifyPage() {
  const { id } = useParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [file, setFile] = useState(null);
  const [fileVerifying, setFileVerifying] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError(null);
    verifyService
      .verifyById(id)
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.detail || 'Verification service unavailable.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleVerifyUploadedFile = async (e) => {
    e.preventDefault();
    if (!file) return;
    setFileVerifying(true);
    setError(null);
    try {
      const data = await verifyService.verifyFile(file, id);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to verify uploaded PDF.');
    } finally {
      setFileVerifying(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <Link
          to="/verify"
          className="text-xs text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Verification Portal
        </Link>
      </div>

      {loading ? (
        <div className="enterprise-card py-20 text-center space-y-3">
          <div className="w-7 h-7 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-700">
            Querying Ethereum Smart Contract...
          </p>
          <p className="text-xs text-slate-500 font-mono">{id}</p>
        </div>
      ) : error ? (
        <div className="enterprise-card p-6 border-red-200 text-center space-y-2">
          <AlertTriangle className="w-7 h-7 text-red-600 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Verification Error</h2>
          <p className="text-xs text-slate-600">{error}</p>
        </div>
      ) : (
        <div className="space-y-6">
          <VerificationResultCard result={result} />

          {result && result.status !== 'NOT_FOUND' && result.blockchain_available && (
            <div className="enterprise-card p-5 space-y-3">
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Cross-Verify PDF File Integrity
                </h3>
                <p className="text-xs text-slate-500">
                  Upload the candidate&apos;s PDF file to verify its byte-exact SHA-256 hash against
                  this on-chain record.
                </p>
              </div>
              <form
                onSubmit={handleVerifyUploadedFile}
                className="flex flex-col sm:flex-row items-center gap-3"
              >
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
                />
                <button
                  type="submit"
                  disabled={fileVerifying || !file}
                  className="btn-primary whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {fileVerifying ? 'Checking...' : 'Compare PDF Hash'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
