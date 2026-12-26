import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Download,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { certificateService, authService } from '../services/api';
import PageHeader from '../components/PageHeader';
import ExpandableDetails from '../components/ExpandableDetails';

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
      degree: 'Bachelor of Science in Computer Science',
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
      errs.student_name = 'Full name is required.';
    }
    if (!formData.student_id.trim() || formData.student_id.trim().length < 2) {
      errs.student_id = 'Student ID is required.';
    }
    if (!formData.degree.trim() || formData.degree.trim().length < 2) {
      errs.degree = 'Degree is required.';
    }
    if (!formData.department.trim() || formData.department.trim().length < 2) {
      errs.department = 'Department is required.';
    }
    const yr = Number(formData.graduation_year);
    if (!yr || yr < 1950 || yr > 2100) {
      errs.graduation_year = 'Enter a valid year (1950–2100).';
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

    try {
      const res = await certificateService.issue({
        ...formData,
        remarks: formData.remarks.trim() || null,
      });
      setIssuedCert(res);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to issue certificate. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const previewVerifyUrl = `${window.location.origin}/verify/${
    issuedCert?.certificate_id || 'CERT-PREVIEW'
  }`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Issue Certificate"
        subtitle="Create and register an official academic certificate."
        actions={
          <button type="button" onClick={handleFillPreset} className="btn-secondary">
            <Sparkles className="w-4 h-4 text-brand-600" />
            Fill Sample
          </button>
        }
      />

      {/* Simple Confirmation Screen */}
      {issuedCert && (
        <div className="space-y-4">
          <div className="enterprise-card p-6 border-emerald-300 bg-emerald-50/50 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Certificate Issued</h2>
                  <p className="text-xs text-slate-600">
                    Issued to <strong>{issuedCert.student_name}</strong> ({issuedCert.certificate_id})
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={certificateService.getDownloadUrl(issuedCert.certificate_id)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary bg-emerald-600 hover:bg-emerald-700"
                >
                  <Download className="w-4 h-4" />
                  Download PDF
                </a>
                <button
                  type="button"
                  onClick={() => navigate(`/certificate/${issuedCert.certificate_id}`)}
                  className="btn-secondary"
                >
                  View Certificate
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <ExpandableDetails title="Advanced Technical Details">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block mb-1">Block Number</span>
                <span className="text-slate-900">#{issuedCert.block_number ?? 'Confirmed'}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 md:col-span-2">
                <span className="text-slate-400 block mb-1">SHA-256 Fingerprint</span>
                <span className="text-slate-900 break-all">{issuedCert.certificate_hash}</span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 md:col-span-3">
                <span className="text-slate-400 block mb-1">Blockchain Transaction</span>
                <span className="text-slate-900 break-all">{issuedCert.blockchain_tx_hash}</span>
              </div>
            </div>
          </ExpandableDetails>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} noValidate className="lg:col-span-6 enterprise-card p-6 space-y-6">
          {/* Group 1: Student Information */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Student Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="student_name"
                  value={formData.student_name}
                  onChange={handleChange}
                  placeholder="John Doe"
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
                  placeholder="STU-2026-001"
                  className="enterprise-input"
                />
                {fieldErrors.student_id && (
                  <p className="text-[11px] text-red-600">{fieldErrors.student_id}</p>
                )}
              </div>
            </div>
          </div>

          {/* Group 2: Academic Information */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Academic Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  Degree <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="degree"
                  value={formData.degree}
                  onChange={handleChange}
                  placeholder="Bachelor of Science in Computer Science"
                  className="enterprise-input"
                />
                {fieldErrors.degree && (
                  <p className="text-[11px] text-red-600">{fieldErrors.degree}</p>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">
                  Department <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="Computer Science"
                  className="enterprise-input"
                />
                {fieldErrors.department && (
                  <p className="text-[11px] text-red-600">{fieldErrors.department}</p>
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
            </div>
          </div>

          {/* Group 3: Certificate Information */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Certificate Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-700">
                  Additional Remarks (Optional)
                </label>
                <input
                  type="text"
                  name="remarks"
                  maxLength={500}
                  value={formData.remarks}
                  onChange={handleChange}
                  placeholder="e.g. First Class with Distinction"
                  className="enterprise-input"
                />
              </div>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Issuing Certificate...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Issue Certificate
              </>
            )}
          </button>
        </form>

        {/* Live Certificate Preview */}
        <div className="lg:col-span-6 space-y-2.5">
          <span className="text-xs font-semibold text-slate-600 block">Certificate Preview</span>

          <div className="p-6 sm:p-8 rounded-xl bg-[#FDFBF7] text-[#14213D] shadow-card border-4 border-[#14213D] relative min-h-[400px] flex flex-col justify-between">
            <div className="absolute inset-2 border border-[#b8860b] pointer-events-none" />

            <div className="text-center space-y-1.5 pt-2 relative z-10">
              <div className="w-9 h-9 rounded-full border-2 border-[#b8860b] mx-auto flex items-center justify-center text-[9px] font-bold text-[#b8860b]">
                SEAL
              </div>
              <h3 className="font-serif font-bold text-base tracking-wide uppercase text-[#14213D]">
                {formData.institution_name || 'UNIVERSITY'}
              </h3>
              <p className="text-[10px] font-bold tracking-[0.18em] text-[#b8860b] uppercase">
                {formData.certificate_type}
              </p>
              <div className="w-20 h-0.5 bg-[#b8860b] mx-auto" />
            </div>

            <div className="text-center space-y-1.5 py-5 relative z-10">
              <p className="font-serif italic text-xs text-slate-600">This certifies that</p>
              <h4 className="font-sans font-extrabold text-xl text-[#14213D]">
                {formData.student_name || 'Student Name'}
              </h4>
              <p className="text-[11px] text-slate-500 font-mono">
                {formData.student_id || 'Student ID'}
              </p>
              <p className="font-serif italic text-xs text-slate-600 pt-1">
                has been conferred the degree of
              </p>
              <p className="font-sans font-bold text-sm text-[#14213D]">
                {formData.degree || 'Degree Title'}
              </p>
              <p className="text-xs text-slate-600">
                {formData.department || 'Department'} • Class of {formData.graduation_year}
              </p>
              {formData.remarks && (
                <p className="text-xs font-serif italic text-[#926908] pt-1">{formData.remarks}</p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-300 flex items-end justify-between gap-4 relative z-10">
              <div className="text-left text-[10px] text-slate-600">
                <span className="font-mono font-bold text-[#14213D] block">
                  {issuedCert?.certificate_id || `CERT-${new Date().getFullYear()}-XXXX`}
                </span>
                <span>Issued: {formData.issue_date || today}</span>
              </div>

              <div className="p-1 bg-white border border-slate-300 rounded">
                <QRCodeSVG value={previewVerifyUrl} size={48} level="M" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
