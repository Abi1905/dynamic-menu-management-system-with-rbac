import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { RoleManagementPage } from './pages/RoleManagementPage';
import { PermissionMatrixPage } from './pages/PermissionMatrixPage';
import { MenuManagementPage } from './pages/MenuManagementPage';
import { DepartmentManagementPage } from './pages/DepartmentManagementPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { Layers } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<string>('/dashboard');
  const [collapsed, setCollapsed] = useState<boolean>(false);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md animate-pulse">
            <Layers className="w-6 h-6" />
          </div>
          <p className="text-xs font-semibold text-slate-500">Initializing RBAC session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const renderCurrentView = () => {
    switch (currentRoute) {
      case '/dashboard':
        return <DashboardPage onNavigate={setCurrentRoute} />;
      case '/users':
      case '/employees':
        return <UserManagementPage />;
      case '/roles':
        return <RoleManagementPage onNavigate={setCurrentRoute} />;
      case '/permissions':
        return <PermissionMatrixPage />;
      case '/menus':
        return <MenuManagementPage />;
      case '/departments':
        return <DepartmentManagementPage />;
      case '/reports':
        return <ReportsPage />;
      case '/audit-logs':
        return <AuditLogsPage />;
      case '/profile':
        return <ProfilePage />;
      case '/settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={setCurrentRoute} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans text-slate-900">
      {/* Dynamic Database-Driven Sidebar */}
      <Sidebar
        currentRoute={currentRoute}
        onNavigate={setCurrentRoute}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar currentRoute={currentRoute} onNavigate={setCurrentRoute} />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{renderCurrentView()}</div>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
