import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { DashboardStats, MenuItem } from '../types';
import { DynamicIcon } from '../components/DynamicIcon';
import { 
  Users, 
  ShieldCheck, 
  Menu as MenuIcon, 
  Activity, 
  Building2, 
  CheckCircle, 
  Clock, 
  ArrowRight,
  Shield,
  Layers
} from 'lucide-react';

interface DashboardPageProps {
  onNavigate: (route: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { user, navMenus } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await api.dashboard.getStats();
        if (res.success && res.stats) {
          setStats(res.stats);
        }
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.username}
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              {user?.role}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {user?.role === 'Admin'
              ? 'You have unrestricted control over dynamic navigation menus, user accounts, and RBAC permissions.'
              : user?.role === 'Manager'
              ? 'You have oversight of department records, employee details, and analytical reporting.'
              : 'You have access to your personal employee profile and assigned self-service tools.'}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3.5 py-2 rounded-lg border border-slate-200">
          <Building2 className="w-4 h-4 text-slate-400" />
          <span>Department: <strong className="text-slate-800">{user?.department || 'Operations'}</strong></span>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Users
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {loading ? '-' : stats?.total_users ?? 0}
            </span>
            <span className="text-xs text-emerald-600 font-medium">
              {stats?.active_users ?? 0} active
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Registered system accounts</p>
        </div>

        {/* Total Roles */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              RBAC Roles
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {loading ? '-' : stats?.total_roles ?? 0}
            </span>
            <span className="text-xs text-slate-500 font-medium">Configured</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Admin, Manager, Employee</p>
        </div>

        {/* Dynamic Menus */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Dynamic Menus
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <MenuIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {loading ? '-' : stats?.total_menus ?? 0}
            </span>
            <span className="text-xs text-blue-600 font-medium">
              {navMenus.length} in your nav
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Database-driven sidebar items</p>
        </div>

        {/* Active Departments */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Departments
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
              {loading ? '-' : stats?.total_departments ?? 0}
            </span>
            <span className="text-xs text-slate-500 font-medium">Divisions</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Engineering, HR, Ops, Finance</p>
        </div>
      </div>

      {/* Main Grid: Role Distribution & Recent Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Role Distribution & Authorized Navigation Preview */}
        <div className="lg:col-span-1 space-y-6">
          {/* Role Distribution Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 mb-1">Role Distribution</h2>
            <p className="text-xs text-slate-500 mb-4">Breakdown of user assignments across roles</p>

            <div className="space-y-3">
              {stats?.role_distribution.map((r) => {
                const total = stats.total_users || 1;
                const percentage = Math.round((r.user_count / total) * 100);
                return (
                  <div key={r.role_name} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{r.role_name}</span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {r.user_count} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          r.role_name === 'Admin'
                            ? 'bg-blue-600'
                            : r.role_name === 'Manager'
                            ? 'bg-emerald-500'
                            : 'bg-purple-500'
                        }`}
                        style={{ width: `${Math.max(percentage, 8)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dynamic Menu Proof Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-slate-900">Your Authorized Menus</h2>
              <span className="text-[11px] text-blue-600 font-semibold font-mono">
                {navMenus.length} Root Menus
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Loaded dynamically for <strong className="text-slate-800">{user?.role}</strong> role from database:
            </p>

            <div className="space-y-1.5">
              {navMenus.map((m: MenuItem) => (
                <div
                  key={m.id}
                  onClick={() => onNavigate(m.route)}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer border border-slate-200/60"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <DynamicIcon name={m.icon} className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="text-xs font-medium text-slate-800 truncate">{m.title}</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">{m.route}</span>
                </div>
              ))}
            </div>

            {user?.role === 'Admin' && (
              <button
                onClick={() => onNavigate('/menus')}
                className="mt-4 w-full py-2 px-3 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Manage Dynamic Menus</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Recent Audit Activities Feed */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Activity Logs</h2>
              <p className="text-xs text-slate-500">Real-time audit trail of logins, menu edits, and permission changes</p>
            </div>
            {user?.role === 'Admin' && (
              <button
                onClick={() => onNavigate('/audit-logs')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
              >
                View All Logs →
              </button>
            )}
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">User</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats?.recent_activities && stats.recent_activities.length > 0 ? (
                  stats.recent_activities.map((log) => {
                    const isLogin = log.action.includes('LOGIN');
                    const isMenu = log.action.includes('MENU');
                    const isPerm = log.action.includes('PERMISSION');
                    const isUser = log.action.includes('USER');

                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                          {log.created_at ? log.created_at.replace('T', ' ').substring(0, 19) : '-'}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {log.username || 'System'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tracking-wide ${
                              isLogin
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                : isMenu
                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                                : isPerm
                                ? 'bg-amber-50 text-amber-700 border border-amber-100'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 truncate max-w-xs">
                          {log.details}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No activity logs recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
