import React, { useState, useRef } from 'react';
import {
  Search,
  Upload,
  ShieldCheck,
  XCircle,
  CheckCircle2,
  Zap,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { verifyService } from '../services/api';
import VerificationResultCard from '../components/VerificationResultCard';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export default function VerifyPage() {
  const [activeTab, setActiveTab] = useState('upload');
  const [certificateId, setCertificateId] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tamperCertId, setTamperCertId] = useState('CERT-2026-0001');
  const fileInputRef = useRef(null);

  const selectFile = (candidate) => {
    setError(null);
    if (!candidate) return;
    if (candidate.type && candidate.type !== 'application/pdf') {
      setError('Invalid file type. Please select a PDF document (.pdf).');
      return;
    }
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
      setError('Invalid file extension. Please upload a .pdf certificate.');
      return;
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setError('File exceeds the 10 MB maximum upload limit.');
      return;
    }
    if (candidate.size === 0) {
      setError('Selected PDF file is empty.');
      return;
    }
    setFile(candidate);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer?.files?.[0]) {
      selectFile(e.dataTransfer.files[0]);
    }
  };

  const handleVerifyById = async (e, overrideId = null) => {
    e?.preventDefault();
    const targetId = (overrideId ?? certificateId).trim();
    if (!targetId) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await verifyService.verifyById(targetId);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Verification service unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyFile = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setUploadProgress(0);

    try {
      const data = await verifyService.verifyFile(
        file,
        certificateId ? certificateId.trim() : null,
        (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        }
      );
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'File verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunTamperTest = async () => {
    if (!tamperCertId.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await verifyService.testTamper(tamperCertId.trim());
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Tamper simulation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-xl bg-[#14213D] text-white mb-1">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-3xl font-extrabold text-[#14213D] tracking-tight">
          Public Certificate Verification Portal
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto">
          Verify academic credential authenticity, detect PDF tampering, and check on-chain
          revocation status without signing in.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex p-1 rounded-xl bg-slate-200/80 max-w-md mx-auto">
        <button
          type="button"
          onClick={() => {
            setActiveTab('upload');
            setResult(null);
            setError(null);
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeTab === 'upload'
              ? 'bg-white text-[#14213D] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Verify by PDF
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('id');
            setResult(null);
            setError(null);
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeTab === 'id'
              ? 'bg-white text-[#14213D] shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Verify by ID
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('tamper');
            setResult(null);
            setError(null);
          }}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeTab === 'tamper'
              ? 'bg-white text-amber-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Tamper Demo
        </button>
      </div>

      {/* Tab 1: PDF Upload */}
      {activeTab === 'upload' && (
        <form onSubmit={handleVerifyFile} className="enterprise-card p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Certificate ID (Optional)
            </label>
            <input
              type="text"
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value)}
              placeholder="e.g. CERT-2026-0001 (auto-detected from PDF hash if omitted)"
              className="enterprise-input"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Upload Certificate PDF (Max 10 MB)
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                dragActive
                  ? 'border-brand-600 bg-brand-50'
                  : 'border-slate-300 hover:border-brand-500 bg-slate-50/70'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => selectFile(e.target.files?.[0])}
                className="hidden"
              />
              {file ? (
                <div className="space-y-1">
                  <FileText className="w-8 h-8 text-brand-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB • Click or drop another PDF to replace
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">
                    Drag and drop a PDF certificate here, or click to browse
                  </p>
                  <p className="text-xs text-slate-500">
                    SHA-256 is computed server-side from the original uploaded bytes
                  </p>
                </div>
              )}
            </div>
          </div>

          {loading && uploadProgress > 0 && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>Uploading & verifying SHA-256...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading || !file} className="btn-primary w-full py-2.5">
            <ShieldCheck className="w-4 h-4" />
            {loading ? 'Verifying on Blockchain...' : 'Verify PDF Authenticity'}
          </button>
        </form>
      )}

      {/* Tab 2: ID Lookup */}
      {activeTab === 'id' && (
        <form onSubmit={handleVerifyById} className="enterprise-card p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Certificate ID</label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
                placeholder="e.g. CERT-2026-0001"
                className="enterprise-input pl-10"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !certificateId.trim()}
            className="btn-primary w-full py-2.5"
          >
            {loading ? 'Querying Smart Contract...' : 'Verify Certificate ID'}
          </button>
        </form>
      )}

      {/* Tab 3: Tamper Demo */}
      {activeTab === 'tamper' && (
        <div className="enterprise-card p-6 sm:p-8 space-y-5 border-amber-200">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Cryptographic Tamper Detection Demo
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Simulates altering 10 bytes inside an issued PDF to demonstrate SHA-256 avalanche
                tamper detection against the on-chain record.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Target Certificate ID</label>
            <input
              type="text"
              value={tamperCertId}
              onChange={(e) => setTamperCertId(e.target.value)}
              className="enterprise-input font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleRunTamperTest}
              className="btn-primary bg-red-600 hover:bg-red-700 py-2.5"
            >
              <XCircle className="w-4 h-4" />
              {loading ? 'Simulating...' : 'Test Tampered PDF'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setCertificateId(tamperCertId);
                setActiveTab('id');
                handleVerifyById(null, tamperCertId);
              }}
              className="btn-primary bg-emerald-600 hover:bg-emerald-700 py-2.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Test Authentic Record
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <VerificationResultCard result={result} />
    </div>
  );
}
