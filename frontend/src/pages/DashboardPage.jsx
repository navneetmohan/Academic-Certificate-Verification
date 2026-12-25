import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  AlertTriangle,
  Blocks,
  PlusCircle,
  ArrowUpRight,
  Calendar,
  Activity,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { statsService, certificateService } from '../services/api';
import StatusBadge from '../components/StatusBadge';

const PIE_COLORS = ['#059669', '#D97706'];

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
        setError(err.response?.data?.detail || 'Failed to load dashboard analytics.');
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
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-slate-200 rounded-lg w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 bg-white border border-slate-200 rounded-xl" />
          <div className="h-72 bg-white border border-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14213D] tracking-tight">Institution Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {stats?.institution_name || 'Metropolitan State University'} • Credential & Ledger Operations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/explorer" className="btn-secondary">
            <Blocks className="w-4 h-4" />
            Explorer
          </Link>
          <Link to="/issue" className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            Issue Certificate
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
          {error}
        </div>
      )}

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Total Issued</span>
            <Award className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats?.total_certificates ?? 0}</div>
          <p className="text-[11px] text-slate-500">All-time credentials</p>
        </div>

        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Active</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{stats?.valid_certificates ?? 0}</div>
          <p className="text-[11px] text-slate-500">Valid & unrevoked</p>
        </div>

        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Revoked</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-600">{stats?.revoked_certificates ?? 0}</div>
          <p className="text-[11px] text-slate-500">Revoked on-chain</p>
        </div>

        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">This Month</span>
            <Calendar className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats?.issued_this_month ?? 0}</div>
          <p className="text-[11px] text-slate-500">Current month issuance</p>
        </div>

        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Blockchain Txs</span>
            <Blocks className="w-4 h-4 text-[#14213D]" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{stats?.total_transactions ?? 0}</div>
          <p className="text-[11px] text-slate-500">
            {stats?.blockchain_connected ? `Block #${stats.latest_block}` : 'Node offline'}
          </p>
        </div>

        <div className="enterprise-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Institution Status</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-center gap-2 pt-0.5">
            <span
              className={`w-2 h-2 rounded-full ${
                stats?.institution_authorized ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            <span className="text-sm font-bold text-slate-900">
              {stats?.institution_authorized ? 'Authorized' : 'Suspended'}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 truncate">{stats?.network_name}</p>
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Issuance Trend */}
        <div className="enterprise-card p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Certificate Issuance Over Time</h2>
              <p className="text-xs text-slate-500">Monthly issuance and revocation volume (last 6 months)</p>
            </div>
          </div>
          <div className="h-64 w-full">
            {stats?.monthly_trends?.some((m) => m.issued > 0 || m.revoked > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.monthly_trends} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="issuedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="issued"
                    name="Issued"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#issuedFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="revoked"
                    name="Revoked"
                    stroke="#D97706"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No issuance activity recorded in the last 6 months.
              </div>
            )}
          </div>
        </div>

        {/* Status Distribution */}
        <div className="enterprise-card p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Status Distribution</h2>
            <p className="text-xs text-slate-500">Active vs. revoked credentials</p>
          </div>
          <div className="h-52 w-full">
            {stats?.total_certificates > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.status_distribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {stats.status_distribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No certificates issued yet.
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-6 pt-2 border-t border-slate-100 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <span className="text-slate-600">Active ({stats?.valid_certificates ?? 0})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
              <span className="text-slate-600">Revoked ({stats?.revoked_certificates ?? 0})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Degree Distribution + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Degree Distribution */}
        <div className="enterprise-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Degree Distribution</h2>
            <p className="text-xs text-slate-500">Top conferred programs</p>
          </div>
          <div className="h-60 w-full">
            {stats?.degree_distribution?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.degree_distribution}
                  layout="vertical"
                  margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={120}
                    tick={{ fontSize: 10, fill: '#475569' }}
                    tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 18)}…` : v)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Certificates" fill="#14213D" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No degree data available.
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="enterprise-card p-5 lg:col-span-2 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-600" />
                Recent Operations
              </h2>
              <p className="text-xs text-slate-500">Latest issuance, verification, revocation, and auth events</p>
            </div>
            <Link
              to="/activity"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              View All
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats?.recent_activity?.length ? (
            <div className="flex-1 flex items-center justify-center py-10 text-xs text-slate-400">
              No operational events recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {stats.recent_activity.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          item.status === 'SUCCESS'
                            ? 'bg-emerald-500'
                            : item.status === 'WARNING'
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                      />
                      <span className="text-xs font-semibold text-slate-900">{item.action}</span>
                      {item.resource_id && (
                        <span className="text-[11px] font-mono text-brand-600 bg-brand-50 px-1.5 py-0.5 rounded">
                          {item.resource_id}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5 pl-4">
                      {item.details || item.actor_email || 'System event'}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Certificates Table */}
      <div className="enterprise-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent Certificates</h2>
            <p className="text-xs text-slate-500">Latest credentials registered on-chain</p>
          </div>
          <Link
            to="/certificates"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            Open Registry
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentCerts.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">No certificates issued yet</p>
            <Link to="/issue" className="btn-primary mt-2">
              <PlusCircle className="w-4 h-4" />
              Issue First Certificate
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Certificate ID</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Degree</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentCerts.map((cert) => (
                  <tr key={cert.certificate_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-brand-600">
                      {cert.certificate_id}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{cert.student_name}</td>
                    <td className="py-3 px-4 text-slate-600">{cert.degree}</td>
                    <td className="py-3 px-4 text-slate-500">{cert.issue_date}</td>
                    <td className="py-3 px-4">
                      <StatusBadge revoked={cert.revoked} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/certificate/${cert.certificate_id}`}
                        className="text-brand-600 hover:underline font-medium"
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
