import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  FileText,
  ArrowRight,
  Download,
  Loader2,
} from 'lucide-react';
import { certificateService, authService } from '../services/api';

const CERT_TYPES = [
  'Bachelor of Science Degree',
  'Bachelor of Arts Degree',
  'Master of Science Degree',
  'Master of Business Administration',
  'Doctor of Philosophy (Ph.D.)',
  'Postgraduate Diploma',
];

export default function IssueCertificatePage() {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();
  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    student_name: '',
    student_id: '',
    degree: '',
    department: '',
    institution_name: currentUser?.name || 'Metropolitan State University',
    graduation_year: new Date().getFullYear(),
    certificate_type: 'Bachelor of Science Degree',
    issue_date: today,
    remarks: '',
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [error, setError] = useState(null);
  const [issuedCert, setIssuedCert] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'graduation_year' ? (value === '' ? '' : parseInt(value, 10)) : value,
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleFillPreset = () => {
    setFieldErrors({});
    setFormData({
      student_name: 'Sophia Elena Martinez',
      student_id: `MSU-CS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
      degree: 'Bachelor of Science in Computer Science & Engineering',
      department: 'School of Computing and Information Systems',
      institution_name: currentUser?.name || 'Metropolitan State University',
      graduation_year: new Date().getFullYear(),
      certificate_type: 'Bachelor of Science Degree',
      issue_date: today,
      remarks: 'Summa Cum Laude',
    });
  };

  const validate = () => {
    const errs = {};
    if (!formData.student_name.trim() || formData.student_name.trim().length < 2) {
      errs.student_name = 'Student full name must be at least 2 characters.';
    }
    if (!formData.student_id.trim() || formData.student_id.trim().length < 2) {
      errs.student_id = 'Student ID is required.';
    }
    if (!formData.degree.trim() || formData.degree.trim().length < 2) {
      errs.degree = 'Degree title is required.';
    }
    if (!formData.department.trim() || formData.department.trim().length < 2) {
      errs.department = 'Department is required.';
    }
    if (!formData.institution_name.trim()) {
      errs.institution_name = 'Institution name is required.';
    }
    const yr = Number(formData.graduation_year);
    if (!yr || yr < 1950 || yr > 2100) {
      errs.graduation_year = 'Graduation year must be between 1950 and 2100.';
    }
    if (!formData.issue_date) {
      errs.issue_date = 'Issue date is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setError(null);
    setIssuedCert(null);
    setProgressStep(1);

    const stepTimer1 = setTimeout(() => setProgressStep(2), 400);
    const stepTimer2 = setTimeout(() => setProgressStep(3), 900);

    try {
      const res = await certificateService.issue({
        ...formData,
        remarks: formData.remarks.trim() || null,
      });
      setProgressStep(4);
      setIssuedCert(res);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          'Failed to issue certificate. Verify blockchain node connectivity and try again.'
      );
      setProgressStep(0);
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setLoading(false);
    }
  };

  const previewVerifyUrl = `${window.location.origin}/verify/${
    issuedCert?.certificate_id || 'CERT-PREVIEW'
  }`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">
            Certificate Issuance Studio
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Generate canonical PDF diplomas, compute SHA-256 digests, and anchor proofs on-chain
          </p>
        </div>
        <button type="button" onClick={handleFillPreset} className="btn-secondary">
          <Sparkles className="w-4 h-4 text-brand-600" />
          Load Sample Graduate
        </button>
      </div>

      {/* Issuance Confirmation Banner */}
      {issuedCert && (
        <div className="enterprise-card p-6 border-emerald-300 bg-emerald-50/50 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Certificate Issued & Confirmed On-Chain
                </h3>
                <p className="text-xs text-slate-600">
                  SHA-256 fingerprint anchored at Block #{issuedCert.block_number ?? 'Confirmed'}
                </p>
              </div>
            </div>
            <span className="font-mono text-sm font-bold text-brand-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200">
              {issuedCert.certificate_id}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono p-3.5 rounded-lg bg-white border border-slate-200">
            <div>
              <span className="text-slate-500 block mb-1">SHA-256 Fingerprint:</span>
              <span className="text-slate-900 break-all">{issuedCert.certificate_hash}</span>
            </div>
            <div>
              <span className="text-slate-500 block mb-1">Transaction Hash:</span>
              <span className="text-slate-900 break-all">{issuedCert.blockchain_tx_hash}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={certificateService.getDownloadUrl(issuedCert.certificate_id)}
              target="_blank"
              rel="noreferrer"
              className="btn-primary bg-emerald-600 hover:bg-emerald-700"
            >
              <Download className="w-4 h-4" />
              Download Official PDF
            </a>
            <button
              type="button"
              onClick={() => navigate(`/certificate/${issuedCert.certificate_id}`)}
              className="btn-secondary"
            >
              Inspect Details
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setIssuedCert(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-2"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Issuance Failed (No database record created)</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Main Grid: Form + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="xl:col-span-6 enterprise-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-brand-600" />
              Credential Metadata
            </h2>
            <span className="text-[11px] text-slate-400">* Required fields</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                Student Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="student_name"
                value={formData.student_name}
                onChange={handleChange}
                placeholder="e.g. Sophia Elena Martinez"
                className="enterprise-input"
              />
              {fieldErrors.student_name && (
                <p className="text-[11px] text-red-600">{fieldErrors.student_name}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Student ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="student_id"
                value={formData.student_id}
                onChange={handleChange}
                placeholder="e.g. MSU-CS-2026-042"
                className="enterprise-input"
              />
              {fieldErrors.student_id && (
                <p className="text-[11px] text-red-600">{fieldErrors.student_id}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Graduation Year <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="graduation_year"
                min={1950}
                max={2100}
                value={formData.graduation_year}
                onChange={handleChange}
                className="enterprise-input"
              />
              {fieldErrors.graduation_year && (
                <p className="text-[11px] text-red-600">{fieldErrors.graduation_year}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                Degree Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="degree"
                value={formData.degree}
                onChange={handleChange}
                placeholder="e.g. Bachelor of Science in Computer Science"
                className="enterprise-input"
              />
              {fieldErrors.degree && (
                <p className="text-[11px] text-red-600">{fieldErrors.degree}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                Department / Faculty <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
                placeholder="e.g. School of Computing & Information Systems"
                className="enterprise-input"
              />
              {fieldErrors.department && (
                <p className="text-[11px] text-red-600">{fieldErrors.department}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                Institution Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="institution_name"
                value={formData.institution_name}
                onChange={handleChange}
                className="enterprise-input"
              />
              {fieldErrors.institution_name && (
                <p className="text-[11px] text-red-600">{fieldErrors.institution_name}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Certificate Type</label>
              <select
                name="certificate_type"
                value={formData.certificate_type}
                onChange={handleChange}
                className="enterprise-input"
              >
                {CERT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Issue Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="issue_date"
                value={formData.issue_date}
                onChange={handleChange}
                className="enterprise-input"
              />
              {fieldErrors.issue_date && (
                <p className="text-[11px] text-red-600">{fieldErrors.issue_date}</p>
              )}
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label className="text-xs font-medium text-slate-700">
                Additional Remarks / Honors (Optional)
              </label>
              <textarea
                name="remarks"
                rows={2}
                maxLength={500}
                value={formData.remarks}
                onChange={handleChange}
                placeholder="e.g. Magna Cum Laude, Dean's Honors List"
                className="enterprise-input resize-none"
              />
            </div>
          </div>

          {/* Progress Indicator */}
          {loading && (
            <div className="p-3.5 rounded-lg bg-brand-50 border border-brand-200 text-xs text-brand-800 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span>
                  {progressStep === 1 && 'Generating canonical PDF credential...'}
                  {progressStep === 2 && 'Computing SHA-256 cryptographic digest...'}
                  {progressStep >= 3 && 'Submitting & confirming smart contract transaction...'}
                </span>
              </div>
              <div className="w-full h-1.5 bg-brand-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-all duration-300"
                  style={{ width: `${Math.min(100, progressStep * 30)}%` }}
                />
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <ShieldCheck className="w-4 h-4" />
            {loading ? 'Processing Issuance...' : 'Issue Certificate & Anchor on Blockchain'}
          </button>
        </form>

        {/* Live Diploma Preview */}
        <div className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-brand-600" />
              Live Academic Diploma Preview
            </span>
            <span>Updates in real time</span>
          </div>

          <div className="p-6 sm:p-8 rounded-xl bg-[#FDFBF7] text-[#14213D] shadow-card border-4 border-[#14213D] relative min-h-[420px] flex flex-col justify-between">
            {/* Inner Gold Frame */}
            <div className="absolute inset-2 border border-[#b8860b] pointer-events-none" />

            {/* Header */}
            <div className="text-center space-y-1.5 pt-2 relative z-10">
              <div className="w-10 h-10 rounded-full border-2 border-[#b8860b] mx-auto flex items-center justify-center text-[10px] font-bold text-[#b8860b] mb-1">
                SEAL
              </div>
              <h3 className="font-serif font-bold text-base sm:text-lg tracking-wide uppercase text-[#14213D]">
                {formData.institution_name || 'METROPOLITAN STATE UNIVERSITY'}
              </h3>
              <p className="text-[10px] font-bold tracking-[0.2em] text-[#b8860b] uppercase">
                {formData.certificate_type || 'OFFICIAL ACADEMIC CREDENTIAL'}
              </p>
              <div className="w-24 h-0.5 bg-[#b8860b] mx-auto mt-1" />
            </div>

            {/* Body */}
            <div className="text-center space-y-2 py-5 relative z-10">
              <p className="font-serif italic text-xs text-slate-600">This is to certify that</p>
              <h4 className="font-sans font-extrabold text-xl sm:text-2xl text-[#14213D] tracking-tight">
                {formData.student_name || 'Student Full Name'}
              </h4>
              <p className="text-[11px] text-slate-500 font-mono">
                Student ID: {formData.student_id || 'MSU-XXXX-XXX'}
              </p>
              <p className="font-serif italic text-xs text-slate-600 pt-1">
                having fulfilled all academic requirements is hereby conferred the degree of
              </p>
              <p className="font-sans font-bold text-sm sm:text-base text-[#14213D]">
                {formData.degree || 'Degree Title'}
              </p>
              <p className="text-xs text-slate-600">
                {formData.department || 'Academic Department'} • Class of{' '}
                {formData.graduation_year || new Date().getFullYear()}
              </p>
              {formData.remarks && (
                <p className="text-xs font-serif italic text-[#926908] pt-1">
                  {formData.remarks}
                </p>
              )}
            </div>

            {/* Footer with Signatures & Real QR */}
            <div className="pt-4 border-t border-slate-300 flex items-end justify-between gap-4 relative z-10">
              <div className="text-left space-y-0.5">
                <span className="font-mono text-[10px] font-bold text-[#14213D] block">
                  {issuedCert?.certificate_id || `CERT-${new Date().getFullYear()}-XXXX`}
                </span>
                <span className="text-[10px] text-slate-600 block">
                  Issued: {formData.issue_date || today}
                </span>
              </div>

              <div className="text-center hidden sm:block">
                <div className="w-28 border-b border-slate-400 mb-1" />
                <span className="text-[9px] font-semibold text-[#14213D] block">
                  Authorized Registrar
                </span>
              </div>

              <div className="flex flex-col items-center">
                <div className="p-1 bg-white border border-slate-300 rounded">
                  <QRCodeSVG value={previewVerifyUrl} size={52} level="M" />
                </div>
                <span className="text-[8px] text-slate-500 mt-0.5">Scan to Verify</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
