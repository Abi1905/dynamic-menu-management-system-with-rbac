import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { Role, Permission, PermissionMatrixData } from '../types';
import { 
  KeyRound, 
  ShieldCheck, 
  Check, 
  X, 
  ShieldAlert, 
  Sparkles,
  Info,
  Lock
} from 'lucide-react';

export const PermissionMatrixPage: React.FC = () => {
  const { user: currentUser, hasPermission, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [matrixData, setMatrixData] = useState<PermissionMatrixData | null>(null);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<number | null>(null);

  const loadMatrix = async () => {
    try {
      setLoading(true);
      const res = await api.permissions.getMatrix();
      if (res.success) {
        setMatrixData(res);
        if (!selectedRole && res.roles.length > 0) {
          // Default to Manager so user can easily see toggleable permissions
          const defaultRole = res.roles.find((r) => r.name === 'Manager') || res.roles[0];
          setSelectedRole(defaultRole);
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Error loading permission matrix', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, []);

  const isAssigned = (roleId: number, permId: number): boolean => {
    if (!matrixData) return false;
    return matrixData.assignments.some(
      (a) => a.role_id === roleId && a.permission_id === permId
    );
  };

  const handleToggle = async (permId: number) => {
    if (!selectedRole || !hasPermission('permissions', 'edit')) return;
    
    // Prevent modifying Admin permissions
    if (selectedRole.name === 'Admin') {
      showToast('Administrator permissions cannot be revoked to preserve system stability.', 'info');
      return;
    }

    const currentlyAssigned = isAssigned(selectedRole.id, permId);
    const newStatus = !currentlyAssigned;

    // Optimistic UI update
    setMatrixData((prev) => {
      if (!prev) return prev;
      const newAssignments = newStatus
        ? [...prev.assignments, { role_id: selectedRole.id, permission_id: permId }]
        : prev.assignments.filter(
            (a) => !(a.role_id === selectedRole.id && a.permission_id === permId)
          );
      return { ...prev, assignments: newAssignments };
    });

    try {
      setUpdating(permId);
      const res = await api.permissions.toggle(selectedRole.id, permId, newStatus);
      showToast(res.message);
      if (currentUser?.role_id === selectedRole.id) {
        await refreshUser();
      }
    } catch (err: any) {
      // Revert optimistic update on failure
      showToast(err.message || 'Failed to update permission', 'error');
      await loadMatrix();
    } finally {
      setUpdating(null);
    }
  };

  const actionsList: ('view' | 'create' | 'edit' | 'delete')[] = ['view', 'create', 'edit', 'delete'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Permission Matrix & RBAC Policy
          </h1>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
            Defense-in-Depth
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Govern granular endpoint and resource access rules (View, Create, Edit, Delete). Backend decorators enforce these rules independently of UI navigation.
        </p>
      </div>

      {/* Role Selector Segmented Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {matrixData?.roles.map((r) => {
            const isSelected = selectedRole?.id === r.id;
            return (
              <button
                key={r.id}
                onClick={() => setSelectedRole(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{r.name}</span>
                {r.name === 'Admin' && (
                  <span className="ml-1.5 text-[10px] text-slate-400 font-mono">(Locked)</span>
                )}
              </button>
            );
          })}
        </div>

        {selectedRole && (
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Configuring policy for: <strong className="text-slate-900">{selectedRole.name}</strong> — {selectedRole.description}
            </span>
          </div>
        )}
      </div>

      {/* Matrix Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3.5 px-4 w-1/3">System Resource Module</th>
                <th className="py-3.5 px-4 text-center">View</th>
                <th className="py-3.5 px-4 text-center">Create</th>
                <th className="py-3.5 px-4 text-center">Edit</th>
                <th className="py-3.5 px-4 text-center">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    Loading permission matrix...
                  </td>
                </tr>
              ) : (
                matrixData?.resources.map((resName) => {
                  return (
                    <tr key={resName} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900 capitalize">
                            {resName.replace('_', ' ')}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono">
                            resource: {resName}
                          </span>
                        </div>
                      </td>

                      {actionsList.map((action) => {
                        const perm = matrixData.permissions.find(
                          (p) => p.resource === resName && p.action === action
                        );

                        if (!perm) {
                          return (
                            <td key={action} className="py-3 px-4 text-center text-slate-300">
                              -
                            </td>
                          );
                        }

                        const assigned = selectedRole ? isAssigned(selectedRole.id, perm.id) : false;
                        const isAdmin = selectedRole?.name === 'Admin';

                        return (
                          <td key={action} className="py-3 px-4 text-center">
                            <button
                              type="button"
                              disabled={isAdmin || !hasPermission('permissions', 'edit')}
                              onClick={() => handleToggle(perm.id)}
                              className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-all ${
                                assigned
                                  ? 'bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                                  : 'bg-slate-100 text-slate-300 hover:bg-slate-200 hover:text-slate-500'
                              } ${
                                isAdmin
                                  ? 'cursor-not-allowed opacity-90'
                                  : 'cursor-pointer active:scale-95'
                              }`}
                              title={
                                isAdmin
                                  ? 'Admin has permanent full access'
                                  : `${assigned ? 'Revoke' : 'Grant'} ${action} on ${resName}`
                              }
                            >
                              {assigned ? (
                                <Check className="w-4 h-4 stroke-[2.5]" />
                              ) : (
                                <X className="w-3.5 h-3.5 stroke-[2]" />
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {selectedRole?.name === 'Admin' && (
          <div className="p-3 bg-amber-50 border-t border-amber-200 text-xs text-amber-800 flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              The <strong>Administrator</strong> role has wildcard permissions granted across all resources by system design to prevent lockout.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
