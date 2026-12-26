import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  PlusCircle,
  Files,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';
import { statsService, certificateService } from '../services/api';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentCerts, setRecentCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const [statsData, certsData] = await Promise.all([
          statsService.getDashboardStats(),
          certificateService.list({ page: 1, page_size: 5 }),
        ]);
        if (!active) return;
        setStats(statsData);
        setRecentCerts(certsData.items || []);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.detail || 'Failed to load dashboard overview.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingState message="Loading overview..." />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle={stats?.institution_name || 'Institution Portal'}
        actions={
          <>
            <Link to="/certificates" className="btn-secondary">
              <Files className="w-4 h-4" />
              View Registry
            </Link>
            <Link to="/verify" className="btn-secondary hidden sm:inline-flex">
              <ShieldCheck className="w-4 h-4" />
              Verify Certificate
            </Link>
            <Link to="/issue" className="btn-primary">
              <PlusCircle className="w-4 h-4" />
              Issue Certificate
            </Link>
          </>
        }
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* 4 Primary Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Certificates"
          value={stats?.total_certificates ?? 0}
          icon={Award}
        />
        <StatCard
          label="Active Certificates"
          value={stats?.valid_certificates ?? 0}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Revoked Certificates"
          value={stats?.revoked_certificates ?? 0}
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Issued This Month"
          value={stats?.issued_this_month ?? 0}
          icon={Calendar}
          tone="brand"
        />
      </div>

      {/* Recently Issued Certificates & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recently Issued */}
        <div className="enterprise-card overflow-hidden lg:col-span-7">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recently Issued Certificates</h2>
            <Link
              to="/certificates"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View Registry
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentCerts.length === 0 ? (
            <EmptyState
              title="No certificates issued yet"
              description="Issue your first academic certificate to get started."
              action={
                <Link to="/issue" className="btn-primary text-xs">
                  <PlusCircle className="w-3.5 h-3.5" />
                  Issue Certificate
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {recentCerts.map((cert) => (
                <Link
                  key={cert.certificate_id}
                  to={`/certificate/${cert.certificate_id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-600">
                        {cert.certificate_id}
                      </span>
                      <span className="text-xs font-medium text-slate-900 truncate">
                        {cert.student_name}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{cert.degree}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      {cert.issue_date}
                    </span>
                    <StatusBadge revoked={cert.revoked} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="enterprise-card overflow-hidden lg:col-span-5">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Activity</h2>
            <Link
              to="/activity"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats?.recent_activity?.length ? (
            <EmptyState title="No recent activity" description="Activity events will appear here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recent_activity.slice(0, 6).map((item) => (
                <div key={item.id} className="px-5 py-3 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">{item.action}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate">
                    {item.details || item.resource_id || 'System event'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
