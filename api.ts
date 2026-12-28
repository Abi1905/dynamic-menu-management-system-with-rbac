import { User, Role, MenuItem, Department, AuditLog, DashboardStats, PermissionMatrixData } from './types';

const API_BASE = '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('rbac_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP error ${res.status}`);
  }
  return data;
}

export const api = {
  // Authentication
  auth: {
    async login(email: string, password: string): Promise<{ success: boolean; token: string; user: User; message: string }> {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      return handleResponse(res);
    },
    async logout(): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async me(): Promise<{ success: boolean; user: User }> {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async updateProfile(username: string, password?: string): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/auth/profile`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ username, password }),
      });
      return handleResponse(res);
    },
  },

  // Dynamic Navigation & Menu Management
  menus: {
    async recordClick(route: string): Promise<{ success: boolean }> {
      const res = await fetch(`${API_BASE}/menus/click`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ route }),
      });
      return handleResponse(res);
    },
    async getRecommendations(): Promise<{ success: boolean; recommendations: MenuItem[] }> {
      const res = await fetch(`${API_BASE}/menus/recommendations`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async getNav(): Promise<{ success: boolean; menus: MenuItem[] }> {
      const res = await fetch(`${API_BASE}/menus/nav`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async getAll(): Promise<{ success: boolean; menus: MenuItem[] }> {
      const res = await fetch(`${API_BASE}/menus`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async create(menu: Partial<MenuItem>): Promise<{ success: boolean; message: string; menu_id: number }> {
      const res = await fetch(`${API_BASE}/menus`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(menu),
      });
      return handleResponse(res);
    },
    async update(id: number, menu: Partial<MenuItem>): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/menus/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(menu),
      });
      return handleResponse(res);
    },
    async delete(id: number): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/menus/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async getIcons(): Promise<{ success: boolean; icons: string[] }> {
      const res = await fetch(`${API_BASE}/menus/icons`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },

  // User Management
  users: {
    async getAll(params?: { role?: string; search?: string }): Promise<{ success: boolean; users: User[] }> {
      const query = new URLSearchParams();
      if (params?.role) query.set('role', params.role);
      if (params?.search) query.set('search', params.search);
      const url = `${API_BASE}/users${query.toString() ? '?' + query.toString() : ''}`;
      const res = await fetch(url, { headers: getHeaders() });
      return handleResponse(res);
    },
    async create(user: { username: string; email: string; password: string; role_id: number; department_id?: number | null; is_active?: boolean }): Promise<{ success: boolean; message: string; user_id: number }> {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(user),
      });
      return handleResponse(res);
    },
    async update(id: number, user: Partial<User> & { password?: string }): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/users/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(user),
      });
      return handleResponse(res);
    },
    async delete(id: number): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/users/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },

  // Role Management
  roles: {
    async getAll(): Promise<{ success: boolean; roles: Role[] }> {
      const res = await fetch(`${API_BASE}/roles`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async create(role: { name: string; description: string }): Promise<{ success: boolean; message: string; role_id: number }> {
      const res = await fetch(`${API_BASE}/roles`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(role),
      });
      return handleResponse(res);
    },
    async update(id: number, role: { name: string; description: string }): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/roles/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(role),
      });
      return handleResponse(res);
    },
    async delete(id: number): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/roles/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },

  // Permission Matrix
  permissions: {
    async getMatrix(): Promise<PermissionMatrixData & { success: boolean }> {
      const res = await fetch(`${API_BASE}/permissions/matrix`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async toggle(role_id: number, permission_id: number, enabled: boolean): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/permissions/matrix/toggle`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ role_id, permission_id, enabled }),
      });
      return handleResponse(res);
    },
  },

  // Departments
  departments: {
    async getAll(): Promise<{ success: boolean; departments: Department[] }> {
      const res = await fetch(`${API_BASE}/departments`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
    async create(dept: { name: string; code: string; description?: string }): Promise<{ success: boolean; message: string; department_id: number }> {
      const res = await fetch(`${API_BASE}/departments`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(dept),
      });
      return handleResponse(res);
    },
    async update(id: number, dept: { name: string; code: string; description?: string }): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/departments/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(dept),
      });
      return handleResponse(res);
    },
    async delete(id: number): Promise<{ success: boolean; message: string }> {
      const res = await fetch(`${API_BASE}/departments/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },

  // Audit Logs
  audit: {
    async getLogs(params?: { action?: string; search?: string; limit?: number }): Promise<{ success: boolean; logs: AuditLog[] }> {
      const query = new URLSearchParams();
      if (params?.action) query.set('action', params.action);
      if (params?.search) query.set('search', params.search);
      if (params?.limit) query.set('limit', params.limit.toString());
      const url = `${API_BASE}/audit-logs${query.toString() ? '?' + query.toString() : ''}`;
      const res = await fetch(url, { headers: getHeaders() });
      return handleResponse(res);
    },
  },

  // Dashboard
  dashboard: {
    async getStats(): Promise<{ success: boolean; stats: DashboardStats }> {
      const res = await fetch(`${API_BASE}/dashboard/stats`, {
        headers: getHeaders(),
      });
      return handleResponse(res);
    },
  },
};
