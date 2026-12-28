export interface User {
  id: number;
  username: string;
  email: string;
  role_id: number;
  role: string;
  department_id?: number | null;
  department?: string | null;
  is_active: number | boolean;
  created_at?: string;
  last_login?: string | null;
  permissions?: string[];
}

export interface Role {
  id: number;
  name: string;
  description: string;
  created_at?: string;
  user_count?: number;
  permission_count?: number;
  menu_count?: number;
}

export interface Permission {
  id: number;
  resource: string;
  action: 'view' | 'create' | 'edit' | 'delete';
  description?: string;
}

export interface MenuItem {
  id: number;
  title: string;
  route: string;
  icon: string;
  parent_id?: number | null;
  parent_title?: string | null;
  display_order: number;
  is_active: number | boolean;
  permission_required?: string | null;
  role_ids?: number[];
  children?: MenuItem[];
  created_at?: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  created_at?: string;
  user_count?: number;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  username: string;
  action: string;
  details: string;
  ip_address?: string;
  created_at: string;
}

export interface DashboardStats {
  total_users: number;
  active_users: number;
  total_roles: number;
  total_menus: number;
  total_departments: number;
  role_distribution: { role_name: string; user_count: number }[];
  department_distribution: { department_name: string; user_count: number }[];
  recent_activities: AuditLog[];
  user_role: string;
}

export interface PermissionMatrixData {
  roles: Role[];
  resources: string[];
  permissions: Permission[];
  assignments: { role_id: number; permission_id: number }[];
}
