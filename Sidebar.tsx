import React, { useState } from 'react';
import { MenuItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { DynamicIcon } from './DynamicIcon';
import { RecommendedMenus } from './RecommendedMenus';
import { 
  ChevronDown, 
  ChevronRight, 
  ShieldCheck, 
  Sparkles, 
  LogOut, 
  Layers,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';

interface SidebarProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRoute,
  onNavigate,
  collapsed,
  onToggleCollapse,
}) => {
  const { user, navMenus, logout } = useAuth();
  
  // Track open state of parent accordion menus
  const [openParents, setOpenParents] = useState<Record<number, boolean>>(() => {
    // Default open parent of the currently active route
    const initial: Record<number, boolean> = {};
    navMenus.forEach((menu) => {
      if (menu.children && menu.children.some((c) => c.route === currentRoute)) {
        initial[menu.id] = true;
      }
    });
    return initial;
  });

  const toggleParent = (menuId: number) => {
    setOpenParents((prev) => ({
      ...prev,
      [menuId]: !prev[menuId],
    }));
  };

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'Admin':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Manager':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Employee':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <aside
      className={`relative flex flex-col bg-white border-r border-slate-200 transition-all duration-300 z-30 select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
        {!collapsed && (
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="flex flex-col truncate">
              <span className="text-sm font-bold tracking-tight text-slate-900 leading-tight truncate">
                Nexus RBAC
              </span>
              <span className="text-[11px] font-medium text-slate-500 leading-tight truncate">
                Dynamic Menu Portal
              </span>
            </div>
          </div>
        )}

        {collapsed && (
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-sm mx-auto">
            <Layers className="w-5 h-5" />
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className={`p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors ${
            collapsed ? 'hidden' : 'block'
          }`}
          title="Toggle Sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Dynamic Navigation Section */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 scrollbar-thin">
        <RecommendedMenus currentRoute={currentRoute} onNavigate={onNavigate} hidden={collapsed} />
        {!collapsed && (
          <div className="px-3 pb-2 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Dynamic Navigation
          </div>
        )}

        {navMenus.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-slate-400">
            {collapsed ? '...' : 'No menus authorized for your role.'}
          </div>
        ) : (
          navMenus.map((menu: MenuItem) => {
            const hasChildren = menu.children && menu.children.length > 0;
            const isParentOpen = !!openParents[menu.id];
            const isExactActive = currentRoute === menu.route;
            const isChildActive = hasChildren && menu.children?.some((c) => c.route === currentRoute);
            const isItemActive = isExactActive || (!hasChildren && isExactActive);

            if (hasChildren) {
              return (
                <div key={menu.id} className="space-y-1">
                  {/* Parent Accordion Header */}
                  <button
                    onClick={() => {
                      if (collapsed) {
                        onToggleCollapse();
                      }
                      toggleParent(menu.id);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isChildActive
                        ? 'text-blue-700 bg-blue-50/70 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                    title={collapsed ? menu.title : undefined}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <DynamicIcon
                        name={menu.icon}
                        className={`w-4 h-4 shrink-0 ${
                          isChildActive ? 'text-blue-600' : 'text-slate-500'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{menu.title}</span>}
                    </div>

                    {!collapsed && (
                      <div className="shrink-0 text-slate-400">
                        {isParentOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </div>
                    )}
                  </button>

                  {/* Submenus List */}
                  {!collapsed && isParentOpen && (
                    <div className="pl-6 pr-1 py-1 space-y-1 border-l-2 border-slate-100 ml-4">
                      {menu.children?.map((sub: MenuItem) => {
                        const isSubActive = currentRoute === sub.route;
                        return (
                          <button
                            key={sub.id}
                            onClick={() => onNavigate(sub.route)}
                            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs transition-colors ${
                              isSubActive
                                ? 'bg-blue-600 text-white font-medium shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <DynamicIcon
                              name={sub.icon}
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSubActive ? 'text-white' : 'text-slate-400'
                              }`}
                            />
                            <span className="truncate">{sub.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // Single Menu Item
            return (
              <button
                key={menu.id}
                onClick={() => onNavigate(menu.route)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all ${
                  isItemActive
                    ? 'bg-blue-600 text-white font-medium shadow-xs'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium'
                }`}
                title={collapsed ? menu.title : undefined}
              >
                <DynamicIcon
                  name={menu.icon}
                  className={`w-4 h-4 shrink-0 ${
                    isItemActive ? 'text-white' : 'text-slate-500'
                  }`}
                />
                {!collapsed && <span className="truncate">{menu.title}</span>}
              </button>
            );
          })
        )}
      </div>

      {/* User Status / Bottom Footer */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/50">
        {!collapsed ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center font-bold text-xs shrink-0">
                {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {user?.username || 'Authenticated User'}
                </span>
                <span className="text-[11px] text-slate-500 truncate">
                  {user?.department || user?.email}
                </span>
              </div>
              <span
                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border uppercase tracking-wider ${getRoleBadgeColor(
                  user?.role
                )}`}
              >
                {user?.role}
              </span>
            </div>

            <button
              onClick={logout}
              className="mt-1 w-full flex items-center justify-center gap-1.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 rounded-md border border-rose-100 transition-colors font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <button
            onClick={logout}
            className="w-10 h-10 mx-auto rounded-lg text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </aside>
  );
};
