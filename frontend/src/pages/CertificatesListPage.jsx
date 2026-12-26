import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Download, ShieldAlert, Eye, PlusCircle } from 'lucide-react';
import { certificateService } from '../services/api';
import PageHeader from '../components/PageHeader';
import SearchInput from '../components/SearchInput';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ConfirmationDialog from '../components/ConfirmationDialog';

export default function CertificatesListPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, total_pages: 1 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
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
      });
      setData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchCertificates, 200);
    return () => clearTimeout(timer);
  }, [fetchCertificates]);

  const handleRevoke = async () => {
    if (!revokeConfirmId) return;
    setRevokingId(revokeConfirmId);
    setActionError(null);
    try {
      await certificateService.revoke(revokeConfirmId);
      setRevokeConfirmId(null);
      await fetchCertificates();
    } catch (err) {
      setActionError(err.response?.data?.detail || 'Failed to revoke certificate.');
    } finally {
      setRevokingId(null);
    }
  };

  const columns = [
    {
      key: 'certificate_id',
      header: 'Certificate ID',
      render: (cert) => (
        <Link
          to={`/certificate/${cert.certificate_id}`}
          className="font-mono font-semibold text-brand-600 hover:underline"
        >
          {cert.certificate_id}
        </Link>
      ),
    },
    {
      key: 'student_name',
      header: 'Student Name',
      className: 'font-medium text-slate-900',
    },
    {
      key: 'degree',
      header: 'Degree',
      render: (cert) => (
        <span className="text-slate-700 max-w-[240px] truncate block" title={cert.degree}>
          {cert.degree}
        </span>
      ),
    },
    {
      key: 'issue_date',
      header: 'Issue Date',
      className: 'text-slate-500',
    },
    {
      key: 'status',
      header: 'Status',
      render: (cert) => <StatusBadge revoked={cert.revoked} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (cert) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Link
            to={`/certificate/${cert.certificate_id}`}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            title="View details"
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
              title="Revoke certificate"
            >
              <ShieldAlert className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificate Registry"
        subtitle="Search, view, download, or revoke issued certificates."
        actions={
          <Link to="/issue" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Issue Certificate
          </Link>
        }
      />

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {actionError}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="enterprise-card p-4 flex flex-col sm:flex-row items-center gap-3">
        <SearchInput
          value={searchTerm}
          onChange={(val) => {
            setSearchTerm(val);
            setPage(1);
          }}
          placeholder="Search by certificate ID, student name, or degree..."
          className="flex-1 w-full"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="enterprise-input sm:w-44"
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="ISSUED">Valid</option>
          <option value="REVOKED">Revoked</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={data.items}
        keyField="certificate_id"
        loading={loading}
        emptyTitle="No certificates found"
        emptyDescription="Adjust your search or issue a new certificate."
        page={data.page}
        totalPages={data.total_pages}
        onPageChange={setPage}
      />

      <ConfirmationDialog
        open={!!revokeConfirmId}
        title="Revoke Certificate?"
        subtitle="This action cannot be undone."
        message={`Are you sure you want to revoke ${revokeConfirmId}? Future verifications will display this certificate as Revoked.`}
        confirmLabel="Confirm Revocation"
        loading={revokingId === revokeConfirmId}
        onConfirm={handleRevoke}
        onCancel={() => setRevokeConfirmId(null)}
      />
    </div>
  );
}
