import React, { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { AuditLog } from '../types';
import { History, Search, Filter, ShieldCheck, RefreshCw } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = async () => {
    try {
      setLoading(true);
      const res = await api.audit.getLogs({
        action: actionFilter || undefined,
        search: search || undefined,
        limit: 150,
      });
      if (res.success) setLogs(res.logs);
    } catch (err: any) {
      showToast(err.message || 'Error loading audit logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [actionFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const getActionBadgeClass = (action: string) => {
    if (action.includes('LOGIN_SUCCESS')) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (action.includes('LOGIN_FAILED') || action.includes('BLOCKED')) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (action.includes('MENU')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (action.includes('PERMISSION')) return 'bg-amber-50 text-amber-700 border-amber-200';
    if (action.includes('USER')) return 'bg-blue-50 text-blue-700 border-blue-200';
    if (action.includes('ROLE')) return 'bg-purple-50 text-purple-700 border-purple-200';
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            System Activity & Audit Trail
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Immutable system logs documenting logins, role modifications, menu alterations, and security actions.
          </p>
        </div>

        <button
          onClick={loadLogs}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg shadow-xs transition-colors shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by username, action, or details..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="">All Action Categories</option>
            <option value="LOGIN_SUCCESS">Login Successful</option>
            <option value="LOGIN_FAILED">Login Failed</option>
            <option value="LOGOUT">User Logout</option>
            <option value="MENU_CREATED">Menu Created</option>
            <option value="MENU_UPDATED">Menu Updated</option>
            <option value="MENU_DELETED">Menu Deleted</option>
            <option value="PERMISSION_CHANGED">Permission Changed</option>
            <option value="USER_CREATED">User Created</option>
            <option value="USER_UPDATED">User Updated</option>
            <option value="ROLE_CREATED">Role Created</option>
          </select>

          <button
            type="submit"
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs"
          >
            Filter
          </button>
        </form>

        <div className="text-xs text-slate-500 whitespace-nowrap">
          Total Logs: <strong className="text-slate-900 font-mono tabular-nums">{logs.length}</strong>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 w-44">Timestamp</th>
                <th className="py-3 px-3 w-40">User</th>
                <th className="py-3 px-3 w-44">Action</th>
                <th className="py-3 px-3">Audit Details</th>
                <th className="py-3 px-4 w-28 text-right">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    No audit records found matching criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {log.created_at ? log.created_at.replace('T', ' ').substring(0, 19) : '-'}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800 whitespace-nowrap">
                      {log.username || 'System'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold border ${getActionBadgeClass(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {log.details}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400 text-right text-[11px] whitespace-nowrap">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
