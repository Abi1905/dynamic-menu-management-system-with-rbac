import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, 
  UserCircle, 
  LogOut, 
  Building2, 
  Layers,
  Sparkles,
  ArrowRightLeft
} from 'lucide-react';

interface NavbarProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onQuickSwitchPersona?: (email: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, onNavigate }) => {
  const { user, logout } = useAuth();

  const getBreadcrumbTitle = (path: string) => {
    switch (path) {
      case '/dashboard':
        return 'System Overview & Analytics';
      case '/users':
      case '/employees':
        return 'User & Employee Directory';
      case '/roles':
        return 'Role-Based Access Management';
      case '/permissions':
        return 'Granular Permission Matrix';
      case '/menus':
        return 'Dynamic Navigation & Menu Management';
      case '/departments':
        return 'Departmental Structures';
      case '/reports':
        return 'Analytical Reports & Summaries';
      case '/audit-logs':
        return 'System Security Audit Trail';
      case '/profile':
        return 'User Profile & Credentials';
      case '/settings':
        return 'Global Application Settings';
      default:
        return 'Management Console';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 z-20">
      {/* Zone 1: Brand title & Context Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Dynamic RBAC
        </span>
        <span className="text-slate-300 font-light" aria-hidden="true">
          /
        </span>
        <span className="text-xs font-medium text-slate-600 truncate">
          {getBreadcrumbTitle(currentRoute)}
        </span>
      </div>

      {/* Zone 2: Quiet Metadata */}
      <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
        <span>SQLite 3</span>
        <span aria-hidden="true">·</span>
        <span>Python Flask REST API</span>
        <span aria-hidden="true">·</span>
        <span className="font-medium text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
          Role: {user?.role}
        </span>
      </div>

      {/* Zone 3: Account Action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={() => onNavigate('/profile')}
          className="flex items-center gap-2 py-1.5 px-3 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors border border-slate-200 whitespace-nowrap shrink-0"
        >
          <UserCircle className="w-4 h-4 text-slate-500" />
          <span className="truncate max-w-[120px]">{user?.username}</span>
        </button>

        <button
          onClick={logout}
          className="px-3 py-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          title="Sign Out"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
};
