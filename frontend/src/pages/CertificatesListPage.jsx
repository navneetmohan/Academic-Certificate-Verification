import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Download,
  ShieldAlert,
  AlertTriangle,
  Eye,
  RefreshCw,
  PlusCircle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FileText,
} from 'lucide-react';
import { certificateService } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function CertificatesListPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, total_pages: 1, degrees: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [degreeFilter, setDegreeFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [revokingId, setRevokingId] = useState(null);
  const [revokeConfirmId, setRevokeConfirmId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const fetchCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await certificateService.list({
        page,
        page_size: 10,
        search: searchTerm.trim() || undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        degree: degreeFilter !== 'ALL' ? degreeFilter : undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort_by: sortBy,
        sort_dir: sortDir,
      });
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, statusFilter, degreeFilter, dateFrom, dateTo, sortBy, sortDir]);

  useEffect(() => {
    const timer = setTimeout(fetchCertificates, 200);
    return () => clearTimeout(timer);
  }, [fetchCertificates]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleRevoke = async (certificateId) => {
    setRevokingId(certificateId);
    setActionError(null);
    try {
      await certificateService.revoke(certificateId);
      setRevokeConfirmId(null);
      await fetchCertificates();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to revoke certificate on blockchain.');
    } finally {
      setRevokingId(null);
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setDegreeFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">Certificate Registry</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Search, filter, inspect, download, or revoke issued academic credentials
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={fetchCertificates}
            className="btn-secondary"
            title="Refresh Registry"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <Link to="/issue" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Issue Certificate
          </Link>
        </div>
      </div>

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="enterprise-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-4">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, student name, student ID, degree..."
              className="enterprise-input pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="enterprise-input"
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              <option value="ISSUED">Valid / Active</option>
              <option value="REVOKED">Revoked</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={degreeFilter}
              onChange={(e) => {
                setDegreeFilter(e.target.value);
                setPage(1);
              }}
              className="enterprise-input"
              aria-label="Filter by degree"
            >
              <option value="ALL">All Degrees</option>
              {(data.degrees || []).map((deg) => (
                <option key={deg} value={deg}>
                  {deg}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="enterprise-input text-xs"
              title="From issue date"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="enterprise-input text-xs"
              title="To issue date"
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>
            Total matching records: <strong className="text-slate-900">{data.total}</strong>
          </span>
          {(searchTerm || statusFilter !== 'ALL' || degreeFilter !== 'ALL' || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-brand-600 hover:underline font-medium"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="enterprise-card overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-lg" />
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">No certificates found</p>
            <p className="text-xs text-slate-500">
              Try adjusting your search or filters, or issue a new certificate.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('certificate_id')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Certificate ID
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('student_name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Student Name
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Degree</th>
                  <th className="py-3 px-4">Year</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('issue_date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      Issue Date
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Blockchain</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((cert) => (
                  <tr key={cert.certificate_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-brand-600">
                      <Link to={`/certificate/${cert.certificate_id}`} className="hover:underline">
                        {cert.certificate_id}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{cert.student_name}</td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">{cert.student_id}</td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-[220px] truncate" title={cert.degree}>
                      {cert.degree}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{cert.graduation_year}</td>
                    <td className="py-3.5 px-4 text-slate-500">{cert.issue_date}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge revoked={cert.revoked} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                      {cert.block_number ? `Block #${cert.block_number}` : 'Confirmed'}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/certificate/${cert.certificate_id}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          title="Inspect Details & Blockchain Proof"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <a
                          href={certificateService.getDownloadUrl(cert.certificate_id)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        {!cert.revoked && (
                          <button
                            type="button"
                            onClick={() => setRevokeConfirmId(cert.certificate_id)}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                            title="Revoke Certificate"
                          >
                            <ShieldAlert className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data.total_pages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>
              Page <strong>{data.page}</strong> of <strong>{data.total_pages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Revocation Modal */}
      {revokeConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="enterprise-card max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Revoke Certificate On-Chain?</h3>
                <p className="text-xs text-slate-500">Permanent smart contract state update</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              You are about to revoke{' '}
              <span className="font-mono font-bold text-slate-900">{revokeConfirmId}</span>. This
              submits a transaction to <code className="text-brand-600">revokeCertificate()</code>.
              All future verifications will report this credential as <strong>REVOKED</strong>.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRevokeConfirmId(null)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={revokingId === revokeConfirmId}
                onClick={() => handleRevoke(revokeConfirmId)}
                className="btn-primary bg-amber-600 hover:bg-amber-700"
              >
                {revokingId === revokeConfirmId ? 'Submitting Tx...' : 'Confirm Revocation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
