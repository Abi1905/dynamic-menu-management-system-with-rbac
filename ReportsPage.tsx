import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { DashboardStats } from '../types';
import { FileBarChart, Download, Users, Building2, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        setLoading(true);
        const res = await api.dashboard.getStats();
        if (res.success) setStats(res.stats);
      } catch (err) {
        console.error('Error loading report stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const handleExportCSV = () => {
    if (!stats) return;
    const rows = [
      ['Metric', 'Value'],
      ['Total Users', stats.total_users],
      ['Active Users', stats.active_users],
      ['Total Roles', stats.total_roles],
      ['Total Menus', stats.total_menus],
      ['Total Departments', stats.total_departments],
      [],
      ['Role Name', 'User Count'],
      ...stats.role_distribution.map((r) => [r.role_name, r.user_count]),
      [],
      ['Department Name', 'User Count'],
      ...stats.department_distribution.map((d) => [d.department_name, d.user_count]),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'rbac_system_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            System Reports & Analytics
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Overview of organizational access distributions, role assignments, and menu telemetry.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Summary (CSV)</span>
        </button>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Role Allocation Report */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">Role Allocation Distribution</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {stats?.total_roles || 0} Roles
            </span>
          </div>

          <div className="space-y-3">
            {stats?.role_distribution.map((r) => {
              const total = stats.total_users || 1;
              const pct = Math.round((r.user_count / total) * 100);
              return (
                <div key={r.role_name} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-semibold text-slate-800">{r.role_name}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {r.user_count} User(s) · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${Math.max(pct, 5)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Department Headcount Report */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Departmental Headcount</h2>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {stats?.total_departments || 0} Depts
            </span>
          </div>

          <div className="space-y-3">
            {stats?.department_distribution.map((d) => {
              const total = stats.total_users || 1;
              const pct = Math.round((d.user_count / total) * 100);
              return (
                <div key={d.department_name} className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-semibold text-slate-800">{d.department_name}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {d.user_count} Member(s) · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${Math.max(pct, 5)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
