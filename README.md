# Dynamic Menu Management System with Role-Based Access Control (RBAC)

A full-stack, enterprise web application built for an MCA final-year capstone project that dynamically generates navigation menus and enforces resource-level security based on database-backed roles, granular permissions, and user credentials.

---

## 1. Project Overview

In traditional web applications, navigation menus and routes are hardcoded into the client codebase, and access control is often managed via simple frontend conditionals. 

This project solves this limitation by implementing a **fully dynamic, database-driven navigation menu architecture**:
1. **Dynamic Navigation Trees**: Menus and submenus are retrieved directly from SQLite database tables upon authentication.
2. **True Defense-in-Depth**: The frontend displays only authorized menus, while the Python Flask backend independently protects every REST API endpoint using `@require_permission` and `@require_role` decorators.
3. **Interactive Control Plane**: Administrators can create, edit, delete, reorder, assign icons, and associate menus with specific roles without touching any code.
4. **Granular RBAC Matrix**: 2D Permission Matrix allowing view, create, edit, and delete permissions to be assigned across system resources.

---

## 2. Technology Stack

- **Frontend**:
  - React.js 19
  - Vite 8
  - TypeScript
  - Tailwind CSS 4
  - Lucide React (Dynamic Icon Catalog)
- **Backend**:
  - Python 3.10+
  - Flask 3.1 RESTful APIs
  - Werkzeug Security (PBKDF2 / SHA-256 password hashing)
  - Flask-CORS
- **Database**:
  - SQLite 3 (`database/menu_system.db`)
  - Enforced Foreign Key Constraints (`PRAGMA foreign_keys = ON`)

---

## 3. Demo Login Credentials

The system automatically initializes and seeds demo accounts for local demonstration:

| Persona | Email | Password | Assigned Role | Default Accessible Menus |
| :--- | :--- | :--- | :--- | :--- |
| **System Administrator** | `admin@abc.com` | `Admin@123` | **Admin** | Dashboard, User Directory, Departments, Role Management, Permission Matrix, Menu Management, Reports, Activity Logs, Settings |
| **Department Manager** | `manager@abc.com` | `Manager@123` | **Manager** | Dashboard, Employee Details, Department Management, Reports |
| **Staff Employee** | `employee@abc.com` | `Employee@123` | **Employee** | Dashboard, My Profile |

*Note: All passwords are encrypted in the SQLite database using salted PBKDF2-SHA256 password hashes.*

---

## 4. Local Execution & Installation Guide (Windows / Linux / macOS)

### Prerequisites
- **Python 3.8+** installed ([python.org](https://www.python.org/))
- **Node.js 18+** & npm installed ([nodejs.org](https://nodejs.org/))

### Step 1: Clone or Navigate to Project
```bash
cd project
```

### Step 2: Set Up Python Backend Dependencies
```bash
# Optional: Create and activate virtual environment
python -m venv venv

# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

# Install Flask dependencies
pip install -r requirements.txt
```

### Step 3: Initialize Database (Automatic on First Run)
```bash
python -m backend.seed
```
*This creates `database/menu_system.db` with all tables, constraints, permissions, dynamic menus, and demo users.*

### Step 4: Run the Application

#### Option A: Integrated Development Server (Recommended)
Install Node dependencies and start the full-stack server (auto-spawns Python Flask and proxies all requests):
```bash
npm install
npm run dev
```
Open your browser at: **`http://localhost:3000`**

#### Option B: Standalone Two-Terminal Setup (Standard College Demo)
**Terminal 1 (Backend - Python Flask):**
```bash
python backend/run.py
```
*Backend runs on `http://127.0.0.1:5001`*

**Terminal 2 (Frontend - React + Vite):**
```bash
npm install
npm run dev
```
*Frontend runs on `http://localhost:3000`*

---

## 5. Database Schema Architecture

The database (`database/menu_system.db`) consists of 8 interconnected relational tables:

```
┌───────────┐         ┌───────────┐         ┌─────────────────────┐         ┌─────────────────┐
│   users   │ ──────> │   roles   │ <────── │  role_permissions   │ ──────> │   permissions   │
└─────┬─────┘         └─────┬─────┘         └─────────────────────┘         └─────────────────┘
      │                     │
      ▼                     ▼
┌───────────┐         ┌─────────────────┐
│departments│         │   role_menus    │
└───────────┘         └────────┬────────┘
                               │
                               ▼
                      ┌─────────────────┐
                      │      menus      │ (parent_id self-reference for submenus)
                      └─────────────────┘
```

1. **`roles`**: `id`, `name`, `description`, `created_at`
2. **`departments`**: `id`, `name`, `code`, `description`, `created_at`
3. **`users`**: `id`, `username`, `email`, `password_hash`, `role_id`, `department_id`, `is_active`, `created_at`, `last_login`
4. **`permissions`**: `id`, `resource`, `action` (view, create, edit, delete), `description`
5. **`role_permissions`**: `role_id`, `permission_id` (Composite Primary Key)
6. **`menus`**: `id`, `title`, `route`, `icon`, `parent_id`, `display_order`, `is_active`, `permission_required`
7. **`role_menus`**: `role_id`, `menu_id` (Composite Primary Key)
8. **`audit_logs`**: `id`, `user_id`, `username`, `action`, `details`, `ip_address`, `created_at`

---

## 6. Implemented Features

### 1. Authentication & Security
- Secure login portal with password hashing verification (PBKDF2/SHA-256).
- 1-Click Persona Quick-Fill cards for rapid examination demonstration.
- Protected API routes enforcing HMAC signed session tokens.
- Secure logout with activity audit logging.

### 2. Dynamic Menu Management (Core Feature)
- Backend endpoint `/api/menus/nav` queries SQLite to build a hierarchical navigation tree for the authenticated user's role.
- Support for top-level menus and nested child submenus.
- Visual icon selector connected to the Lucide icon catalog.
- Role-to-menu visibility assignment with live synchronization to the sidebar.
- Display ordering configuration.
- Active/Inactive status toggle.

### 3. Role-Based Access Control (RBAC) & Permission Matrix
- Full 2D Permission Matrix (Resources vs Actions: View, Create, Edit, Delete).
- Role assignment and permission toggle with immediate database persistence.
- Protected Admin superuser role to avoid lockout conditions.

### 4. User & Department Management
- Full CRUD operations: Add, Edit, Delete, Deactivate users.
- Live search and filtering by role and status.
- Department assignments and headcount tracking.

### 5. Audit Trail & Activity Logs
- Automatic logging of user logins, logouts, user creations, permission adjustments, and menu modifications.
- Filterable and searchable audit trail table.

### 6. Analytics Dashboard
- Metric counters: Total Users, Active Users, Roles, Dynamic Menus, Departments.
- Role and department distribution charts.
- Recent activities feed.

---

## 7. Limitations & Future Scope

- **Email Verification**: Currently, demo accounts are pre-verified for local development. In production, SMTP verification can be added.
- **Two-Factor Authentication (2FA)**: Time-based One-Time Password (TOTP) can be integrated in future phases.

## AI Menu Recommendations

The sidebar shows up to 3 "Suggested for you" pages. Menu clicks are stored in `menu_clicks`.
A Naive Bayes model (scikit-learn), trained per role on the last 90 days, uses the user,
previous page, time of day and weekend flag. With little data it falls back to click counts.
Results are filtered by the same RBAC rule as the sidebar.

    pip install -r requirements.txt
    python -m backend.demo_data           # add SYNTHETIC clicks for a demo
    python -m backend.demo_data --clear   # remove them
    python -m backend.evaluate            # compare model with a frequency baseline
