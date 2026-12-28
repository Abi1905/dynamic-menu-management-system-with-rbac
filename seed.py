import os
from backend.database import get_connection, execute, query_one, query_all
from backend.auth_utils import hash_password, log_activity

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA_PATH = os.path.join(BASE_DIR, "database", "schema.sql")

def initialize_database():
    """Initializes tables using schema.sql and seeds demo data."""
    print("Initializing SQLite database...")
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    conn = get_connection()
    try:
        conn.executescript(schema_sql)
        conn.commit()
    finally:
        conn.close()

    print("Schema initialized. Checking seed data...")
    seed_departments()
    seed_roles()
    seed_permissions()
    seed_role_permissions()
    seed_menus()
    seed_users()
    print("Database seeding completed successfully.")

def seed_departments():
    depts = [
        ("Engineering & Technology", "ENG", "Core software development, DevOps, and IT systems"),
        ("Human Resources", "HR", "Personnel management, talent recruitment, and company culture"),
        ("Finance & Accounts", "FIN", "Financial planning, payroll, audits, and taxation"),
        ("Operations & Logistics", "OPS", "Supply chain, facility operations, and vendor management"),
    ]
    for name, code, desc in depts:
        existing = query_one("SELECT id FROM departments WHERE code = ?", (code,))
        if not existing:
            execute(
                "INSERT INTO departments (name, code, description) VALUES (?, ?, ?)",
                (name, code, desc)
            )

def seed_roles():
    roles = [
        ("Admin", "Full administrative control with unrestricted system and menu access"),
        ("Manager", "Department-level management, employee oversight, and operational reporting"),
        ("Employee", "Standard staff member with access to personal profile and assigned tasks"),
    ]
    for name, desc in roles:
        existing = query_one("SELECT id FROM roles WHERE name = ?", (name,))
        if not existing:
            execute("INSERT INTO roles (name, description) VALUES (?, ?)", (name, desc))

def seed_permissions():
    resources = ["users", "roles", "permissions", "menus", "departments", "reports", "audit_logs", "settings"]
    actions = ["view", "create", "edit", "delete"]
    
    for res in resources:
        for act in actions:
            # Skip non-applicable actions if any
            desc = f"Allows user to {act} {res.replace('_', ' ')}"
            existing = query_one("SELECT id FROM permissions WHERE resource = ? AND action = ?", (res, act))
            if not existing:
                execute(
                    "INSERT INTO permissions (resource, action, description) VALUES (?, ?, ?)",
                    (res, act, desc)
                )

def seed_role_permissions():
    admin_role = query_one("SELECT id FROM roles WHERE name = 'Admin'")
    manager_role = query_one("SELECT id FROM roles WHERE name = 'Manager'")
    employee_role = query_one("SELECT id FROM roles WHERE name = 'Employee'")
    
    all_perms = query_all("SELECT id, resource, action FROM permissions")
    
    if admin_role:
        for p in all_perms:
            execute(
                "INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)",
                (admin_role["id"], p["id"])
            )
            
    if manager_role:
        manager_allowed = [
            ("users", "view"),
            ("departments", "view"),
            ("departments", "edit"),
            ("reports", "view"),
            ("reports", "create"),
            ("audit_logs", "view")
        ]
        for p in all_perms:
            if (p["resource"], p["action"]) in manager_allowed:
                execute(
                    "INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)",
                    (manager_role["id"], p["id"])
                )

    if employee_role:
        employee_allowed = [
            ("reports", "view")
        ]
        for p in all_perms:
            if (p["resource"], p["action"]) in employee_allowed:
                execute(
                    "INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)",
                    (employee_role["id"], p["id"])
                )

def seed_menus():
    # If menus already exist, don't re-seed
    count = query_one("SELECT COUNT(*) as cnt FROM menus")
    if count and count["cnt"] > 0:
        return

    admin_role = query_one("SELECT id FROM roles WHERE name = 'Admin'")
    manager_role = query_one("SELECT id FROM roles WHERE name = 'Manager'")
    employee_role = query_one("SELECT id FROM roles WHERE name = 'Employee'")
    
    admin_id = admin_role["id"] if admin_role else 1
    manager_id = manager_role["id"] if manager_role else 2
    employee_id = employee_role["id"] if employee_role else 3

    # Define menus structure
    # Format: (title, route, icon, parent_id, display_order, permission_required, [assigned_role_ids])
    
    # 1. Dashboard (All roles)
    m_dashboard = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, NULL)",
        ("Dashboard", "/dashboard", "LayoutDashboard", 1)
    )
    for rid in [admin_id, manager_id, employee_id]:
        execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (rid, m_dashboard))

    # 2. User Management (Admin Top Menu with Submenus)
    m_user_mgmt = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'users:view')",
        ("User Management", "/users", "Users", 2)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_user_mgmt))
    
    # Submenu 2.1: All Users
    m_all_users = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, ?, ?, 1, 'users:view')",
        ("User Directory", "/users", "UserCheck", m_user_mgmt, 1)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_all_users))
    
    # Submenu 2.2: Departments (for Admin)
    m_admin_depts = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, ?, ?, 1, 'departments:view')",
        ("Departments", "/departments", "Building2", m_user_mgmt, 2)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_admin_depts))

    # 3. Access Control (Admin Top Menu with Submenus)
    m_access = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'roles:view')",
        ("Access Control", "/access-control", "ShieldCheck", 3)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_access))
    
    m_role_mgmt = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, ?, ?, 1, 'roles:view')",
        ("Role Management", "/roles", "Shield", m_access, 1)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_role_mgmt))
    
    m_perm_mgmt = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, ?, ?, 1, 'permissions:view')",
        ("Permission Matrix", "/permissions", "KeyRound", m_access, 2)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_perm_mgmt))

    # 4. Menu Management (Admin - MAIN PROJECT FEATURE)
    m_menus = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'menus:view')",
        ("Menu Management", "/menus", "Menu", 4)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_menus))

    # 5. Manager: Employee Details
    m_mgr_emp = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'users:view')",
        ("Employee Details", "/employees", "Users", 2)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (manager_id, m_mgr_emp))

    # 6. Manager: Department Management
    m_mgr_dept = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'departments:view')",
        ("Department Management", "/departments", "Building2", 3)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (manager_id, m_mgr_dept))

    # 7. Reports (Admin & Manager)
    m_reports = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'reports:view')",
        ("Reports", "/reports", "FileBarChart", 5)
    )
    for rid in [admin_id, manager_id]:
        execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (rid, m_reports))

    # 8. Activity Logs (Admin)
    m_audit = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'audit_logs:view')",
        ("Activity Logs", "/audit-logs", "History", 6)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_audit))

    # 9. My Profile (Employee)
    m_profile = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, NULL)",
        ("My Profile", "/profile", "UserCircle", 2)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (employee_id, m_profile))

    # 10. System Settings (Admin)
    m_settings = execute(
        "INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required) VALUES (?, ?, ?, NULL, ?, 1, 'settings:view')",
        ("Settings", "/settings", "Settings", 7)
    )
    execute("INSERT INTO role_menus (role_id, menu_id) VALUES (?, ?)", (admin_id, m_settings))

def seed_users():
    admin_role = query_one("SELECT id FROM roles WHERE name = 'Admin'")
    manager_role = query_one("SELECT id FROM roles WHERE name = 'Manager'")
    employee_role = query_one("SELECT id FROM roles WHERE name = 'Employee'")
    
    eng_dept = query_one("SELECT id FROM departments WHERE code = 'ENG'")
    hr_dept = query_one("SELECT id FROM departments WHERE code = 'HR'")
    ops_dept = query_one("SELECT id FROM departments WHERE code = 'OPS'")

    users_data = [
        {
            "username": "System Administrator",
            "email": "admin@abc.com",
            "password": "Admin@123",
            "role_id": admin_role["id"] if admin_role else 1,
            "department_id": eng_dept["id"] if eng_dept else 1
        },
        {
            "username": "Operations Manager",
            "email": "manager@abc.com",
            "password": "Manager@123",
            "role_id": manager_role["id"] if manager_role else 2,
            "department_id": ops_dept["id"] if ops_dept else 4
        },
        {
            "username": "Software Associate",
            "email": "employee@abc.com",
            "password": "Employee@123",
            "role_id": employee_role["id"] if employee_role else 3,
            "department_id": hr_dept["id"] if hr_dept else 2
        }
    ]

    for u in users_data:
        existing = query_one("SELECT id FROM users WHERE email = ?", (u["email"],))
        if not existing:
            hashed = hash_password(u["password"])
            user_id = execute(
                """
                INSERT INTO users (username, email, password_hash, role_id, department_id, is_active)
                VALUES (?, ?, ?, ?, ?, 1)
                """,
                (u["username"], u["email"], hashed, u["role_id"], u["department_id"])
            )
            log_activity(
                user_id=user_id,
                username=u["username"],
                action="USER_CREATED",
                details=f"Demo user initialized ({u['email']})"
            )

if __name__ == "__main__":
    initialize_database()
