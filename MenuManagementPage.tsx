import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../api';
import { MenuItem, Role } from '../types';
import { DynamicIcon } from '../components/DynamicIcon';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Layers, 
  Check, 
  X, 
  ChevronRight, 
  ArrowUpDown,
  Search,
  Sparkles,
  AlertTriangle
} from 'lucide-react';

export const MenuManagementPage: React.FC = () => {
  const { hasPermission, refreshNavMenus } = useAuth();
  const { showToast } = useToast();

  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [availableIcons, setAvailableIcons] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [menuToDelete, setMenuToDelete] = useState<MenuItem | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    route: '',
    icon: 'Layers',
    parent_id: '' as string | number,
    display_order: 1,
    is_active: true,
    permission_required: '',
    role_ids: [] as number[],
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [menusRes, rolesRes, iconsRes] = await Promise.all([
        api.menus.getAll(),
        api.roles.getAll(),
        api.menus.getIcons(),
      ]);

      if (menusRes.success) setMenus(menusRes.menus);
      if (rolesRes.success) setRoles(rolesRes.roles);
      if (iconsRes.success) setAvailableIcons(iconsRes.icons);
    } catch (err: any) {
      showToast(err.message || 'Error loading menu data', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = (parentId?: number) => {
    setEditingMenu(null);
    setFormData({
      title: '',
      route: '/',
      icon: 'Layers',
      parent_id: parentId !== undefined ? parentId : '',
      display_order: menus.length + 1,
      is_active: true,
      permission_required: '',
      role_ids: roles.map((r) => r.id), // Default assign to all roles
    });
    setIsModalOpen(true);
  };

  const openEditModal = (menu: MenuItem) => {
    setEditingMenu(menu);
    setFormData({
      title: menu.title,
      route: menu.route,
      icon: menu.icon || 'Layers',
      parent_id: menu.parent_id || '',
      display_order: menu.display_order,
      is_active: Boolean(menu.is_active),
      permission_required: menu.permission_required || '',
      role_ids: menu.role_ids || [],
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.route) {
      showToast('Title and route are required', 'error');
      return;
    }

    try {
      const payload = {
        title: formData.title,
        route: formData.route,
        icon: formData.icon,
        parent_id: formData.parent_id === '' ? null : Number(formData.parent_id),
        display_order: Number(formData.display_order),
        is_active: formData.is_active,
        permission_required: formData.permission_required || null,
        role_ids: formData.role_ids,
      };

      if (editingMenu) {
        await api.menus.update(editingMenu.id, payload);
        showToast(`Menu '${formData.title}' updated successfully.`);
      } else {
        await api.menus.create(payload);
        showToast(`Menu '${formData.title}' created successfully.`);
      }

      setIsModalOpen(false);
      await loadData();
      await refreshNavMenus(); // Live update sidebar
    } catch (err: any) {
      showToast(err.message || 'Failed to save menu', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!menuToDelete) return;
    try {
      await api.menus.delete(menuToDelete.id);
      showToast(`Menu '${menuToDelete.title}' deleted successfully.`);
      setIsDeleteModalOpen(false);
      setMenuToDelete(null);
      await loadData();
      await refreshNavMenus(); // Live update sidebar
    } catch (err: any) {
      showToast(err.message || 'Failed to delete menu', 'error');
    }
  };

  const toggleRoleSelection = (roleId: number) => {
    setFormData((prev) => {
      const exists = prev.role_ids.includes(roleId);
      return {
        ...prev,
        role_ids: exists
          ? prev.role_ids.filter((id) => id !== roleId)
          : [...prev.role_ids, roleId],
      };
    });
  };

  // Group top-level and children menus
  const rootMenus = menus.filter((m) => !m.parent_id);
  const childMenus = menus.filter((m) => !!m.parent_id);

  const filteredRootMenus = rootMenus.filter((m) => {
    if (!search) return true;
    const term = search.toLowerCase();
    const matchesParent = m.title.toLowerCase().includes(term) || m.route.toLowerCase().includes(term);
    const matchesChild = childMenus.some(
      (c) => c.parent_id === m.id && (c.title.toLowerCase().includes(term) || c.route.toLowerCase().includes(term))
    );
    return matchesParent || matchesChild;
  });

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Dynamic Menu Management
            </h1>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Core RBAC Engine
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Define system menus, hierarchical submenus, assign Lucide icons, and map menu visibility to roles in real-time.
          </p>
        </div>

        {hasPermission('menus', 'create') && (
          <button
            onClick={() => openCreateModal()}
            className="flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Top-Level Menu</span>
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menus by title or route..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        <div className="text-xs text-slate-500">
          Total Menus: <strong className="text-slate-900 font-mono tabular-nums">{menus.length}</strong> (Root: {rootMenus.length}, Submenus: {childMenus.length})
        </div>
      </div>

      {/* Menus Hierarchy Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4">Menu Title & Hierarchy</th>
                <th className="py-3 px-3">Route</th>
                <th className="py-3 px-3">Icon</th>
                <th className="py-3 px-3">Order</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Assigned Roles</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading menu configuration from database...
                  </td>
                </tr>
              ) : filteredRootMenus.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No menus found matching your search.
                  </td>
                </tr>
              ) : (
                filteredRootMenus.map((rootMenu) => {
                  const children = childMenus.filter((c) => c.parent_id === rootMenu.id);
                  return (
                    <React.Fragment key={rootMenu.id}>
                      {/* Parent Menu Row */}
                      <tr className="hover:bg-slate-50/70 bg-white transition-colors">
                        <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2.5">
                          <div className="w-6 h-6 rounded bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <DynamicIcon name={rootMenu.icon} className="w-3.5 h-3.5" />
                          </div>
                          <span>{rootMenu.title}</span>
                          {children.length > 0 && (
                            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                              {children.length} sub
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600">{rootMenu.route}</td>
                        <td className="py-3 px-3 font-mono text-slate-500">{rootMenu.icon}</td>
                        <td className="py-3 px-3 font-mono text-slate-700 font-medium tabular-nums">
                          {rootMenu.display_order}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              rootMenu.is_active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {rootMenu.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex flex-wrap gap-1">
                            {rootMenu.role_ids && rootMenu.role_ids.length > 0 ? (
                              rootMenu.role_ids.map((rid) => {
                                const rObj = roles.find((r) => r.id === rid);
                                return (
                                  <span
                                    key={rid}
                                    className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                                  >
                                    {rObj?.name || `Role ${rid}`}
                                  </span>
                                );
                              })
                            ) : (
                              <span className="text-slate-400 italic text-[11px]">None</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {hasPermission('menus', 'create') && (
                              <button
                                onClick={() => openCreateModal(rootMenu.id)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Add Submenu"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {hasPermission('menus', 'edit') && (
                              <button
                                onClick={() => openEditModal(rootMenu)}
                                className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                title="Edit Menu"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {hasPermission('menus', 'delete') && (
                              <button
                                onClick={() => {
                                  setMenuToDelete(rootMenu);
                                  setIsDeleteModalOpen(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                title="Delete Menu"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Submenus of this root menu */}
                      {children.map((child) => (
                        <tr
                          key={child.id}
                          className="hover:bg-slate-50/80 bg-slate-50/30 transition-colors"
                        >
                          <td className="py-2.5 px-4 pl-10 text-slate-700 flex items-center gap-2">
                            <span className="text-slate-300 font-mono">└─</span>
                            <div className="w-5 h-5 rounded bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                              <DynamicIcon name={child.icon} className="w-3 h-3" />
                            </div>
                            <span className="font-medium">{child.title}</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">{child.route}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">{child.icon}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums">
                            {child.display_order}
                          </td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                child.is_active
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {child.is_active ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1">
                              {child.role_ids && child.role_ids.length > 0 ? (
                                child.role_ids.map((rid) => {
                                  const rObj = roles.find((r) => r.id === rid);
                                  return (
                                    <span
                                      key={rid}
                                      className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                                    >
                                      {rObj?.name || `Role ${rid}`}
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">Inherited</span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {hasPermission('menus', 'edit') && (
                                <button
                                  onClick={() => openEditModal(child)}
                                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                  title="Edit Submenu"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {hasPermission('menus', 'delete') && (
                                <button
                                  onClick={() => {
                                    setMenuToDelete(child);
                                    setIsDeleteModalOpen(true);
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                                  title="Delete Submenu"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Menu Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">
                {editingMenu ? `Edit Menu: ${editingMenu.title}` : 'Create Dynamic Menu'}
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
                  Menu Title *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Employee Directory"
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Route Path *
                </label>
                <input
                  type="text"
                  value={formData.route}
                  onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                  placeholder="e.g. /employees or /reports"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lucide Icon
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                      <DynamicIcon name={formData.icon} className="w-4 h-4 text-blue-600" />
                    </div>
                    <select
                      value={formData.icon}
                      onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                    >
                      {availableIcons.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Parent Menu (for Submenus)
                  </label>
                  <select
                    value={formData.parent_id}
                    onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    <option value="">None (Top-Level Menu)</option>
                    {rootMenus
                      .filter((m) => !editingMenu || m.id !== editingMenu.id)
                      .map((rm) => (
                        <option key={rm.id} value={rm.id}>
                          {rm.title}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="99"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status
                  </label>
                  <div className="flex items-center gap-2 mt-2">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active}
                      onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <label htmlFor="is_active" className="text-xs text-slate-700 cursor-pointer">
                      Active (Visible in Nav)
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Assign to Roles (Role-Based Visibility)
                </label>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                  {roles.map((r) => {
                    const checked = formData.role_ids.includes(r.id);
                    return (
                      <label
                        key={r.id}
                        className="flex items-center justify-between p-1.5 rounded hover:bg-slate-100 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRoleSelection(r.id)}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                          />
                          <span className="text-xs font-semibold text-slate-800">{r.name}</span>
                        </div>
                        <span className="text-[11px] text-slate-500">{r.description}</span>
                      </label>
                    );
                  })}
                </div>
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
                  {editingMenu ? 'Save Changes' : 'Create Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && menuToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full p-5 animate-in fade-in zoom-in-95">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Delete Menu "{menuToDelete.title}"?
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              This will permanently delete this menu item and any nested child submenus. This action cannot be undone.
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
                Delete Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
