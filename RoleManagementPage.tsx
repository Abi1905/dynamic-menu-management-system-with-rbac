import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { Role } from '../types';
import { 
  Plus, 
  ShieldCheck, 
  Edit2, 
  Trash2, 
  Users, 
  KeyRound, 
  Menu, 
  X,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';

interface RoleManagementPageProps {
  onNavigate: (route: string) => void;
}

export const RoleManagementPage: React.FC<RoleManagementPageProps> = ({ onNavigate }) => {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const loadRoles = async () => {
    try {
      setLoading(true);
      const res = await api.roles.getAll();
      if (res.success) setRoles(res.roles);
    } catch (err: any) {
      showToast(err.message || 'Error loading roles', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const openCreateModal = () => {
    setEditingRole(null);
    setName('');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (role: Role) => {
    setEditingRole(role);
    setName(role.name);
    setDescription(role.description || '');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Role name is required', 'error');
      return;
    }

    try {
      if (editingRole) {
        await api.roles.update(editingRole.id, { name, description });
        showToast(`Role '${name}' updated successfully.`);
      } else {
        await api.roles.create({ name, description });
        showToast(`Role '${name}' created successfully.`);
      }
      setIsModalOpen(false);
      await loadRoles();
    } catch (err: any) {
      showToast(err.message || 'Failed to save role', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!roleToDelete) return;
    try {
      await api.roles.delete(roleToDelete.id);
      showToast(`Role '${roleToDelete.name}' deleted.`);
      setIsDeleteModalOpen(false);
      setRoleToDelete(null);
      await loadRoles();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete role', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Role Management
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Define organizational roles, configure permission baselines, and control menu access policies.
          </p>
        </div>

        {hasPermission('roles', 'create') && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Role</span>
          </button>
        )}
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 py-12 text-center text-slate-400 text-xs">
            Loading roles...
          </div>
        ) : (
          roles.map((r) => {
            const isDefault = ['Admin', 'Manager', 'Employee'].includes(r.name);
            return (
              <div
                key={r.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <h2 className="text-sm font-bold text-slate-900">{r.name}</h2>
                    </div>

                    {isDefault ? (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        System Default
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        Custom Role
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 min-h-[36px] line-clamp-2">
                    {r.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded bg-slate-50">
                      <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums">
                        {r.user_count ?? 0}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Users
                      </span>
                    </div>

                    <div className="p-2 rounded bg-slate-50">
                      <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums">
                        {r.permission_count ?? 0}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Perms
                      </span>
                    </div>

                    <div className="p-2 rounded bg-slate-50">
                      <span className="block text-xs font-bold text-slate-900 font-mono tabular-nums">
                        {r.menu_count ?? 0}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                        Menus
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onNavigate('/permissions')}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
                  >
                    <span>Permissions</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>

                  <div className="flex items-center gap-1">
                    {hasPermission('roles', 'edit') && (
                      <button
                        onClick={() => openEditModal(r)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title="Edit Role"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {hasPermission('roles', 'delete') && !isDefault && (
                      <button
                        onClick={() => {
                          setRoleToDelete(r);
                          setIsDeleteModalOpen(true);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                        title="Delete Role"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Role Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                {editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Role'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Auditor or Supervisor"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe duties and access scope..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
                >
                  {editingRole ? 'Save Changes' : 'Create Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && roleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 animate-in fade-in zoom-in-95">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Delete Role "{roleToDelete.name}"?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Are you sure you want to delete this role? Any menu and permission mappings associated with this role will be removed.
            </p>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-xs transition-colors"
              >
                Delete Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
