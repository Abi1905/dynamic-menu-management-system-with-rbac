import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Settings, Database, ShieldCheck, Server, Lock, Cpu } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          System Configuration & Settings
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Global RBAC system parameters, security policies, and database architecture status.
        </p>
      </div>

      {/* System Status Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
          <Server className="w-4 h-4 text-blue-600" />
          <span>Architecture & Runtime Stack</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
              Backend Framework
            </span>
            <p className="font-bold text-slate-900 text-sm">Python 3.10 + Flask 3.1</p>
            <p className="text-slate-500 text-[11px]">RESTful APIs, Blueprints, CORS enabled</p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
              Database Engine
            </span>
            <p className="font-bold text-slate-900 text-sm">SQLite 3 (PRAGMA foreign_keys = ON)</p>
            <p className="text-slate-500 text-[11px]">Location: database/menu_system.db</p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
              Password Security
            </span>
            <p className="font-bold text-slate-900 text-sm">Werkzeug PBKDF2 / SHA-256</p>
            <p className="text-slate-500 text-[11px]">Salted cryptographic key derivation</p>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
            <span className="font-semibold text-slate-500 uppercase text-[10px] tracking-wider">
              Frontend Client
            </span>
            <p className="font-bold text-slate-900 text-sm">React 19 + Vite 8 + Tailwind CSS 4</p>
            <p className="text-slate-500 text-[11px]">Lucide React dynamic icon mapping</p>
          </div>
        </div>
      </div>

      {/* Security Policies */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Active RBAC Security Enforcements</span>
        </h2>

        <div className="space-y-3 text-xs text-slate-600">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50">
            <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
            <div>
              <strong className="text-slate-800">Dynamic Menu Authorization:</strong> Navigation items are filtered by the backend `/api/menus/nav` query based on role assignments stored in SQLite `role_menus` table.
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50">
            <div className="w-2 h-2 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
            <div>
              <strong className="text-slate-800">Backend Endpoint Decorators:</strong> Every API endpoint enforces `@require_permission(resource, action)` or `@require_role(...)`. UI visibility alone is never trusted.
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50">
            <div className="w-2 h-2 rounded-full bg-purple-600 mt-1.5 shrink-0" />
            <div>
              <strong className="text-slate-800">Comprehensive Audit Trail:</strong> All authentication successes/failures, permission toggles, user modifications, and menu CRUD events are persisted in `audit_logs`.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
