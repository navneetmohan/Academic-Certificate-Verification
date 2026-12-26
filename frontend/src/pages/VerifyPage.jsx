import React, { useState, useRef } from 'react';
import { Search, Upload, ShieldCheck, FileText, AlertCircle, Zap } from 'lucide-react';
import { verifyService } from '../services/api';
import VerificationResult from '../components/VerificationResult';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function VerifyPage() {
  const [activeTab, setActiveTab] = useState('id');
  const [certificateId, setCertificateId] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tamperCertId, setTamperCertId] = useState('CERT-2026-0001');
  const fileInputRef = useRef(null);

  const selectFile = (candidate) => {
    setError(null);
    if (!candidate) return;
    if (candidate.type && candidate.type !== 'application/pdf') {
      setError('Please select a valid PDF file (.pdf).');
      return;
    }
    if (!candidate.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a .pdf certificate file.');
      return;
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setError('File exceeds the 10 MB size limit.');
      return;
    }
    if (candidate.size === 0) {
      setError('Selected file is empty.');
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

  const handleVerifyById = async (e) => {
    e.preventDefault();
    if (!certificateId.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await verifyService.verifyById(certificateId.trim());
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Verification service is currently unavailable.');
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
    try {
      const data = await verifyService.verifyFile(file, certificateId.trim() || null);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not verify the uploaded PDF.');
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex p-2.5 rounded-xl bg-[#14213D] text-white">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-3xl font-extrabold text-[#14213D] tracking-tight">
          Verify Certificate
        </h1>
        <p className="text-sm text-slate-600">
          Enter a certificate ID or upload a PDF document to check its authenticity.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex p-1 rounded-xl bg-slate-200/80 max-w-md mx-auto">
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
          Certificate ID
        </button>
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
          Upload PDF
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

      {/* Verify by ID */}
      {activeTab === 'id' && (
        <form onSubmit={handleVerifyById} className="enterprise-card p-6 space-y-4">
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
            {loading ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      )}

      {/* Verify by PDF */}
      {activeTab === 'upload' && (
        <form onSubmit={handleVerifyFile} className="enterprise-card p-6 space-y-4">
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
                  {(file.size / 1024).toFixed(1)} KB • Click to change file
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Upload className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  Drop certificate PDF here, or click to select
                </p>
                <p className="text-xs text-slate-500">PDF files up to 10 MB</p>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600">
              Certificate ID (Optional)
            </label>
            <input
              type="text"
              value={certificateId}
              onChange={(e) => setCertificateId(e.target.value)}
              placeholder="e.g. CERT-2026-0001"
              className="enterprise-input"
            />
          </div>

          <button type="submit" disabled={loading || !file} className="btn-primary w-full py-2.5">
            {loading ? 'Verifying...' : 'Verify PDF'}
          </button>
        </form>
      )}

      {/* Tamper Demo */}
      {activeTab === 'tamper' && (
        <div className="enterprise-card p-6 space-y-4 border-amber-200">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Tamper Detection Demo</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Simulates modifying a registered certificate to demonstrate tamper detection.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Certificate ID</label>
            <input
              type="text"
              value={tamperCertId}
              onChange={(e) => setTamperCertId(e.target.value)}
              className="enterprise-input font-mono"
            />
          </div>

          <button
            type="button"
            disabled={loading || !tamperCertId.trim()}
            onClick={handleRunTamperTest}
            className="btn-primary bg-red-600 hover:bg-red-700 w-full py-2.5"
          >
            {loading ? 'Simulating...' : 'Simulate Tampered Certificate'}
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <VerificationResult result={result} />
    </div>
  );
}
