import json
from flask import Blueprint, request, jsonify
from backend.database import query_one, query_all, execute, execute_many
from backend.auth_utils import (
    hash_password, verify_password, create_access_token,
    require_auth, require_role, require_permission, log_activity, get_current_user
)

from backend import recommender

api = Blueprint('api', __name__, url_prefix='/api')

AVAILABLE_ICONS = [
    "LayoutDashboard", "Users", "UserCheck", "ShieldCheck", "Shield",
    "KeyRound", "Menu", "Building2", "FileBarChart", "History",
    "UserCircle", "Settings", "FolderKanban", "Lock", "Briefcase",
    "Boxes", "Layers", "FileText", "Cpu", "Activity", "Database",
    "Bell", "Globe", "Compass", "Sliders", "BarChart3"
]

# ====================================================================
# 1. AUTHENTICATION MODULE
# ====================================================================

@api.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required."}), 400

    user = query_one(
        """
        SELECT u.id, u.username, u.email, u.password_hash, u.role_id, u.department_id, u.is_active,
               r.name as role_name, d.name as department_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE LOWER(u.email) = ?
        """,
        (email,)
    )

    if not user:
        log_activity(None, email, "LOGIN_FAILED", f"Attempted login with non-existent email: {email}")
        return jsonify({"success": False, "error": "Invalid email or password."}), 401

    if not user["is_active"]:
        log_activity(user["id"], user["username"], "LOGIN_BLOCKED", "Deactivated user attempted login.")
        return jsonify({"success": False, "error": "Account is deactivated. Contact administrator."}), 403

    if not verify_password(user["password_hash"], password):
        log_activity(user["id"], user["username"], "LOGIN_FAILED", "Invalid password provided.")
        return jsonify({"success": False, "error": "Invalid email or password."}), 401

    # Record successful login
    execute("UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?", (user["id"],))
    log_activity(user["id"], user["username"], "LOGIN_SUCCESS", f"User logged in ({user['role_name']})")

    token = create_access_token(user["id"], user["role_name"], user["email"])

    # Fetch user's permissions
    permissions = query_all(
        """
        SELECT p.resource, p.action
        FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.id
        WHERE rp.role_id = ?
        """,
        (user["role_id"],)
    )

    user_info = {
        "id": user["id"],
        "username": user["username"],
        "email": user["email"],
        "role_id": user["role_id"],
        "role": user["role_name"],
        "department_id": user["department_id"],
        "department": user["department_name"],
        "permissions": [f"{p['resource']}:{p['action']}" for p in permissions]
    }

    return jsonify({
        "success": True,
        "message": f"Welcome back, {user['username']}!",
        "token": token,
        "user": user_info
    })

@api.route('/auth/logout', methods=['POST'])
@require_auth
def logout(current_user):
    log_activity(current_user["id"], current_user["username"], "LOGOUT", "User logged out")
    return jsonify({"success": True, "message": "Successfully logged out."})

@api.route('/auth/me', methods=['GET'])
@require_auth
def get_me(current_user):
    permissions = query_all(
        """
        SELECT p.resource, p.action
        FROM role_permissions rp
        JOIN permissions p ON rp.permission_id = p.id
        WHERE rp.role_id = ?
        """,
        (current_user["role_id"],)
    )

    return jsonify({
        "success": True,
        "user": {
            "id": current_user["id"],
            "username": current_user["username"],
            "email": current_user["email"],
            "role_id": current_user["role_id"],
            "role": current_user["role_name"],
            "department_id": current_user["department_id"],
            "department": current_user["department_name"],
            "permissions": [f"{p['resource']}:{p['action']}" for p in permissions]
        }
    })

@api.route('/auth/profile', methods=['PUT'])
@require_auth
def update_profile(current_user):
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    new_password = data.get('password', '').strip()

    if not username:
        return jsonify({"success": False, "error": "Username is required."}), 400

    if new_password:
        hashed = hash_password(new_password)
        execute("UPDATE users SET username = ?, password_hash = ? WHERE id = ?", (username, hashed, current_user["id"]))
        log_activity(current_user["id"], username, "PASSWORD_CHANGED", "User changed their password")
    else:
        execute("UPDATE users SET username = ? WHERE id = ?", (username, current_user["id"]))
        log_activity(current_user["id"], username, "PROFILE_UPDATED", "User updated profile name")

    return jsonify({"success": True, "message": "Profile updated successfully."})

# ====================================================================
# 2. DYNAMIC MENU MANAGEMENT MODULE (PRIMARY FEATURE)
# ====================================================================

def get_allowed_menus(current_user):
    """The single RBAC rule for which menus a user may see."""
    role_id = current_user["role_id"]
    
    # Query all active menus assigned to this role
    # Admin gets all active menus or menus assigned to Admin
    if current_user["role_name"] == "Admin":
        menus = query_all(
            """
            SELECT DISTINCT m.id, m.title, m.route, m.icon, m.parent_id, m.display_order, m.permission_required
            FROM menus m
            WHERE m.is_active = 1
            ORDER BY m.display_order ASC, m.id ASC
            """
        )
    else:
        menus = query_all(
            """
            SELECT DISTINCT m.id, m.title, m.route, m.icon, m.parent_id, m.display_order, m.permission_required
            FROM menus m
            JOIN role_menus rm ON m.id = rm.menu_id
            WHERE rm.role_id = ? AND m.is_active = 1
            ORDER BY m.display_order ASC, m.id ASC
            """,
            (role_id,)
        )
    return menus

def get_suggestable_menus(current_user):
    """Allowed, clickable pages: no accordion parents, one entry per route."""
    menus = get_allowed_menus(current_user)
    parents = {m["parent_id"] for m in menus if m["parent_id"]}
    by_route = {}
    for m in menus:
        if m["id"] not in parents and m["route"] != "/dashboard":
            by_route.setdefault(m["route"], m)
    return by_route


@api.route('/menus/click', methods=['POST'])
@require_auth
def record_menu_click(current_user):
    data = request.get_json(silent=True) or {}
    menu = get_suggestable_menus(current_user).get(str(data.get("route", "")))
    if menu:  # unknown or unauthorized routes are not stored
        execute("INSERT INTO menu_clicks (user_id, role_id, menu_id) VALUES (?, ?, ?)",
                (current_user["id"], current_user["role_id"], menu["id"]))
    return jsonify({"success": True, "recorded": bool(menu)})


@api.route('/menus/recommendations', methods=['GET'])
@require_auth
def get_recommendations(current_user):
    allowed = {m["id"]: m for m in get_suggestable_menus(current_user).values()}
    ids, method = recommender.recommend(current_user, set(allowed))
    items = [{k: allowed[i][k] for k in ("id", "title", "route", "icon")} for i in ids[:3]]
    return jsonify({"success": True, "method": method, "recommendations": items})


@api.route('/menus/nav', methods=['GET'])
@require_auth
def get_navigation_menus(current_user):
    """
    CRUCIAL ENDPOINT: Dynamically returns the hierarchical menu structure
    authorized for the logged-in user's role, strictly ordered by display_order.
    """
    menus = get_allowed_menus(current_user)

    # Build hierarchical tree: parent menus with 'children' submenus
    menu_dict = {}
    for m in menus:
        menu_dict[m["id"]] = {
            "id": m["id"],
            "title": m["title"],
            "route": m["route"],
            "icon": m["icon"] or "Circle",
            "parent_id": m["parent_id"],
            "display_order": m["display_order"],
            "permission_required": m["permission_required"],
            "children": []
        }

    root_menus = []
    for m_id, m_item in menu_dict.items():
        p_id = m_item["parent_id"]
        if p_id and p_id in menu_dict:
            menu_dict[p_id]["children"].append(m_item)
        else:
            root_menus.append(m_item)

    # Sort root menus and their children by display_order
    root_menus.sort(key=lambda x: x["display_order"])
    for r in root_menus:
        r["children"].sort(key=lambda x: x["display_order"])

    return jsonify({"success": True, "menus": root_menus})

@api.route('/menus', methods=['GET'])
@require_auth
@require_permission('menus', 'view')
def get_all_menus(current_user):
    """Returns flat list of all menus with parent titles and assigned role IDs for admin management."""
    menus = query_all(
        """
        SELECT m.id, m.title, m.route, m.icon, m.parent_id, m.display_order, m.is_active,
               m.permission_required, m.created_at, p.title as parent_title
        FROM menus m
        LEFT JOIN menus p ON m.parent_id = p.id
        ORDER BY COALESCE(m.parent_id, m.id), m.display_order ASC
        """
    )
    
    # Attach assigned role IDs for each menu
    for m in menus:
        assigned_roles = query_all("SELECT role_id FROM role_menus WHERE menu_id = ?", (m["id"],))
        m["role_ids"] = [r["role_id"] for r in assigned_roles]

    return jsonify({"success": True, "menus": menus})

@api.route('/menus', methods=['POST'])
@require_auth
@require_permission('menus', 'create')
def create_menu(current_user):
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    route = data.get('route', '').strip()
    icon = data.get('icon', 'Menu').strip()
    parent_id = data.get('parent_id') or None
    display_order = int(data.get('display_order', 0))
    is_active = 1 if data.get('is_active', True) else 0
    permission_required = data.get('permission_required') or None
    role_ids = data.get('role_ids', [])

    if not title or not route:
        return jsonify({"success": False, "error": "Title and route are required."}), 400

    menu_id = execute(
        """
        INSERT INTO menus (title, route, icon, parent_id, display_order, is_active, permission_required)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (title, route, icon, parent_id, display_order, is_active, permission_required)
    )

    # Assign roles
    if role_ids:
        param_list = [(rid, menu_id) for rid in role_ids]
        execute_many("INSERT OR IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)", param_list)

    log_activity(current_user["id"], current_user["username"], "MENU_CREATED", f"Created menu '{title}' (route: {route})")
    return jsonify({"success": True, "message": f"Menu '{title}' created successfully.", "menu_id": menu_id}), 201

@api.route('/menus/<int:menu_id>', methods=['PUT'])
@require_auth
@require_permission('menus', 'edit')
def update_menu(current_user, menu_id):
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    route = data.get('route', '').strip()
    icon = data.get('icon', 'Menu').strip()
    parent_id = data.get('parent_id') or None
    display_order = int(data.get('display_order', 0))
    is_active = 1 if data.get('is_active', True) else 0
    permission_required = data.get('permission_required') or None
    role_ids = data.get('role_ids', [])

    if not title or not route:
        return jsonify({"success": False, "error": "Title and route are required."}), 400

    # Avoid self-referencing parent
    if parent_id == menu_id:
        return jsonify({"success": False, "error": "A menu cannot be its own parent."}), 400

    execute(
        """
        UPDATE menus
        SET title = ?, route = ?, icon = ?, parent_id = ?, display_order = ?, is_active = ?, permission_required = ?
        WHERE id = ?
        """,
        (title, route, icon, parent_id, display_order, is_active, permission_required, menu_id)
    )

    # Update role assignments
    execute("DELETE FROM role_menus WHERE menu_id = ?", (menu_id,))
    if role_ids:
        param_list = [(rid, menu_id) for rid in role_ids]
        execute_many("INSERT OR IGNORE INTO role_menus (role_id, menu_id) VALUES (?, ?)", param_list)

    log_activity(current_user["id"], current_user["username"], "MENU_UPDATED", f"Updated menu '{title}' (ID: {menu_id})")
    return jsonify({"success": True, "message": f"Menu '{title}' updated successfully."})

@api.route('/menus/<int:menu_id>', methods=['DELETE'])
@require_auth
@require_permission('menus', 'delete')
def delete_menu(current_user, menu_id):
    menu = query_one("SELECT title FROM menus WHERE id = ?", (menu_id,))
    if not menu:
        return jsonify({"success": False, "error": "Menu not found."}), 404

    # Delete child submenus first or cascade
    execute("DELETE FROM menus WHERE parent_id = ?", (menu_id,))
    execute("DELETE FROM role_menus WHERE menu_id = ?", (menu_id,))
    execute("DELETE FROM menus WHERE id = ?", (menu_id,))

    log_activity(current_user["id"], current_user["username"], "MENU_DELETED", f"Deleted menu '{menu['title']}' (ID: {menu_id})")
    return jsonify({"success": True, "message": f"Menu '{menu['title']}' and its submenus deleted."})

@api.route('/menus/icons', methods=['GET'])
@require_auth
def get_available_icons(current_user):
    return jsonify({"success": True, "icons": AVAILABLE_ICONS})

# ====================================================================
# 3. USER MANAGEMENT MODULE (CRUD)
# ====================================================================

@api.route('/users', methods=['GET'])
@require_auth
@require_permission('users', 'view')
def get_users(current_user):
    role_filter = request.args.get('role')
    search = request.args.get('search', '').strip().lower()

    sql = """
        SELECT u.id, u.username, u.email, u.role_id, u.department_id, u.is_active,
               u.created_at, u.last_login, r.name as role_name, d.name as department_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE 1=1
    """
    params = []

    if role_filter:
        sql += " AND r.name = ?"
        params.append(role_filter)

    if search:
        sql += " AND (LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ?)"
        params.append(f"%{search}%")
        params.append(f"%{search}%")

    sql += " ORDER BY u.created_at DESC"
    users = query_all(sql, tuple(params))
    return jsonify({"success": True, "users": users})

@api.route('/users', methods=['POST'])
@require_auth
@require_permission('users', 'create')
def create_user(current_user):
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role_id = data.get('role_id')
    department_id = data.get('department_id') or None
    is_active = 1 if data.get('is_active', True) else 0

    if not username or not email or not password or not role_id:
        return jsonify({"success": False, "error": "Username, email, password, and role are required."}), 400

    existing = query_one("SELECT id FROM users WHERE LOWER(email) = ?", (email,))
    if existing:
        return jsonify({"success": False, "error": f"A user with email '{email}' already exists."}), 400

    hashed = hash_password(password)
    user_id = execute(
        """
        INSERT INTO users (username, email, password_hash, role_id, department_id, is_active)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (username, email, hashed, role_id, department_id, is_active)
    )

    log_activity(current_user["id"], current_user["username"], "USER_CREATED", f"Created user {username} ({email})")
    return jsonify({"success": True, "message": f"User '{username}' created successfully.", "user_id": user_id}), 201

@api.route('/users/<int:user_id>', methods=['PUT'])
@require_auth
@require_permission('users', 'edit')
def update_user(current_user, user_id):
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '').strip()
    role_id = data.get('role_id')
    department_id = data.get('department_id') or None
    is_active = 1 if data.get('is_active', True) else 0

    if not username or not email or not role_id:
        return jsonify({"success": False, "error": "Username, email, and role are required."}), 400

    existing = query_one("SELECT id FROM users WHERE LOWER(email) = ? AND id != ?", (email, user_id))
    if existing:
        return jsonify({"success": False, "error": f"Email '{email}' is already in use by another user."}), 400

    if password:
        hashed = hash_password(password)
        execute(
            """
            UPDATE users
            SET username = ?, email = ?, password_hash = ?, role_id = ?, department_id = ?, is_active = ?
            WHERE id = ?
            """,
            (username, email, hashed, role_id, department_id, is_active, user_id)
        )
    else:
        execute(
            """
            UPDATE users
            SET username = ?, email = ?, role_id = ?, department_id = ?, is_active = ?
            WHERE id = ?
            """,
            (username, email, role_id, department_id, is_active, user_id)
        )

    log_activity(current_user["id"], current_user["username"], "USER_UPDATED", f"Updated user {username} (ID: {user_id})")
    return jsonify({"success": True, "message": f"User '{username}' updated successfully."})

@api.route('/users/<int:user_id>', methods=['DELETE'])
@require_auth
@require_permission('users', 'delete')
def delete_user(current_user, user_id):
    if current_user["id"] == user_id:
        return jsonify({"success": False, "error": "You cannot delete your own account."}), 400

    target = query_one("SELECT username FROM users WHERE id = ?", (user_id,))
    if not target:
        return jsonify({"success": False, "error": "User not found."}), 404

    execute("DELETE FROM users WHERE id = ?", (user_id,))
    log_activity(current_user["id"], current_user["username"], "USER_DELETED", f"Deleted user {target['username']} (ID: {user_id})")
    return jsonify({"success": True, "message": f"User '{target['username']}' deleted successfully."})

# ====================================================================
# 4. ROLE & PERMISSION MANAGEMENT (MATRIX)
# ====================================================================

@api.route('/roles', methods=['GET'])
@require_auth
@require_permission('roles', 'view')
def get_roles(current_user):
    roles = query_all(
        """
        SELECT r.id, r.name, r.description, r.created_at,
               (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) as user_count,
               (SELECT COUNT(*) FROM role_permissions rp WHERE rp.role_id = r.id) as permission_count,
               (SELECT COUNT(*) FROM role_menus rm WHERE rm.role_id = r.id) as menu_count
        FROM roles r
        ORDER BY r.id ASC
        """
    )
    return jsonify({"success": True, "roles": roles})

@api.route('/roles', methods=['POST'])
@require_auth
@require_permission('roles', 'create')
def create_role(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()

    if not name:
        return jsonify({"success": False, "error": "Role name is required."}), 400

    existing = query_one("SELECT id FROM roles WHERE LOWER(name) = ?", (name.lower(),))
    if existing:
        return jsonify({"success": False, "error": f"Role '{name}' already exists."}), 400

    role_id = execute("INSERT INTO roles (name, description) VALUES (?, ?)", (name, description))
    log_activity(current_user["id"], current_user["username"], "ROLE_CREATED", f"Created role '{name}'")
    return jsonify({"success": True, "message": f"Role '{name}' created successfully.", "role_id": role_id}), 201

@api.route('/roles/<int:role_id>', methods=['PUT'])
@require_auth
@require_permission('roles', 'edit')
def update_role(current_user, role_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    description = data.get('description', '').strip()

    if not name:
        return jsonify({"success": False, "error": "Role name is required."}), 400

    role = query_one("SELECT name FROM roles WHERE id = ?", (role_id,))
    if not role:
        return jsonify({"success": False, "error": "Role not found."}), 404

    # Protect Admin role name from breaking
    if role["name"] == "Admin" and name != "Admin":
        return jsonify({"success": False, "error": "System Admin role name cannot be modified."}), 400

    execute("UPDATE roles SET name = ?, description = ? WHERE id = ?", (name, description, role_id))
    log_activity(current_user["id"], current_user["username"], "ROLE_UPDATED", f"Updated role '{name}' (ID: {role_id})")
    return jsonify({"success": True, "message": f"Role '{name}' updated successfully."})

@api.route('/roles/<int:role_id>', methods=['DELETE'])
@require_auth
@require_permission('roles', 'delete')
def delete_role(current_user, role_id):
    role = query_one("SELECT name FROM roles WHERE id = ?", (role_id,))
    if not role:
        return jsonify({"success": False, "error": "Role not found."}), 404

    if role["name"] in ["Admin", "Manager", "Employee"]:
        return jsonify({"success": False, "error": f"Default role '{role['name']}' cannot be deleted."}), 400

    users_using = query_one("SELECT COUNT(*) as count FROM users WHERE role_id = ?", (role_id,))
    if users_using and users_using["count"] > 0:
        return jsonify({"success": False, "error": f"Cannot delete role. {users_using['count']} user(s) currently assigned to this role."}), 400

    execute("DELETE FROM roles WHERE id = ?", (role_id,))
    log_activity(current_user["id"], current_user["username"], "ROLE_DELETED", f"Deleted role '{role['name']}' (ID: {role_id})")
    return jsonify({"success": True, "message": f"Role '{role['name']}' deleted."})

@api.route('/permissions/matrix', methods=['GET'])
@require_auth
@require_permission('permissions', 'view')
def get_permission_matrix(current_user):
    """
    Returns full RBAC Permission Matrix:
    - roles list
    - distinct resources list (users, roles, menus, departments, reports, settings, etc.)
    - full mapping of (role_id, resource, action) -> enabled
    """
    roles = query_all("SELECT id, name, description FROM roles ORDER BY id ASC")
    permissions = query_all("SELECT id, resource, action, description FROM permissions ORDER BY resource, action")
    
    # Get all active assignments
    role_perms = query_all("SELECT role_id, permission_id FROM role_permissions")
    
    # Build set of (role_id, perm_id)
    assigned_set = {(rp["role_id"], rp["permission_id"]) for rp in role_perms}

    # Group resources
    resources = sorted(list({p["resource"] for p in permissions}))

    return jsonify({
        "success": True,
        "roles": roles,
        "resources": resources,
        "permissions": permissions,
        "assignments": [{"role_id": r_id, "permission_id": p_id} for (r_id, p_id) in assigned_set]
    })

@api.route('/permissions/matrix/toggle', methods=['POST'])
@require_auth
@require_permission('permissions', 'edit')
def toggle_permission(current_user):
    data = request.get_json() or {}
    role_id = data.get('role_id')
    permission_id = data.get('permission_id')
    enabled = data.get('enabled', False)

    if not role_id or not permission_id:
        return jsonify({"success": False, "error": "Role ID and Permission ID are required."}), 400

    role = query_one("SELECT name FROM roles WHERE id = ?", (role_id,))
    perm = query_one("SELECT resource, action FROM permissions WHERE id = ?", (permission_id,))

    if not role or not perm:
        return jsonify({"success": False, "error": "Invalid role or permission."}), 404

    if role["name"] == "Admin" and not enabled:
        return jsonify({"success": False, "error": "Cannot revoke permissions from the Administrator role."}), 400

    if enabled:
        execute("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)", (role_id, permission_id))
        action_msg = f"Granted '{perm['resource']}:{perm['action']}' to role '{role['name']}'"
    else:
        execute("DELETE FROM role_permissions WHERE role_id = ? AND permission_id = ?", (role_id, permission_id))
        action_msg = f"Revoked '{perm['resource']}:{perm['action']}' from role '{role['name']}'"

    log_activity(current_user["id"], current_user["username"], "PERMISSION_CHANGED", action_msg)
    return jsonify({"success": True, "message": action_msg})

# ====================================================================
# 5. DEPARTMENT MANAGEMENT MODULE
# ====================================================================

@api.route('/departments', methods=['GET'])
@require_auth
@require_permission('departments', 'view')
def get_departments(current_user):
    depts = query_all(
        """
        SELECT d.id, d.name, d.code, d.description, d.created_at,
               (SELECT COUNT(*) FROM users u WHERE u.department_id = d.id) as user_count
        FROM departments d
        ORDER BY d.name ASC
        """
    )
    return jsonify({"success": True, "departments": depts})

@api.route('/departments', methods=['POST'])
@require_auth
@require_permission('departments', 'create')
def create_department(current_user):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper()
    description = data.get('description', '').strip()

    if not name or not code:
        return jsonify({"success": False, "error": "Name and code are required."}), 400

    existing = query_one("SELECT id FROM departments WHERE LOWER(code) = ?", (code.lower(),))
    if existing:
        return jsonify({"success": False, "error": f"Department code '{code}' already exists."}), 400

    dept_id = execute("INSERT INTO departments (name, code, description) VALUES (?, ?, ?)", (name, code, description))
    log_activity(current_user["id"], current_user["username"], "DEPT_CREATED", f"Created department {name} ({code})")
    return jsonify({"success": True, "message": f"Department '{name}' created.", "department_id": dept_id}), 201

@api.route('/departments/<int:dept_id>', methods=['PUT'])
@require_auth
@require_permission('departments', 'edit')
def update_department(current_user, dept_id):
    data = request.get_json() or {}
    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper()
    description = data.get('description', '').strip()

    if not name or not code:
        return jsonify({"success": False, "error": "Name and code are required."}), 400

    existing = query_one("SELECT id FROM departments WHERE LOWER(code) = ? AND id != ?", (code.lower(), dept_id))
    if existing:
        return jsonify({"success": False, "error": f"Department code '{code}' already in use."}), 400

    execute("UPDATE departments SET name = ?, code = ?, description = ? WHERE id = ?", (name, code, description, dept_id))
    log_activity(current_user["id"], current_user["username"], "DEPT_UPDATED", f"Updated department {name} (ID: {dept_id})")
    return jsonify({"success": True, "message": f"Department '{name}' updated."})

@api.route('/departments/<int:dept_id>', methods=['DELETE'])
@require_auth
@require_permission('departments', 'delete')
def delete_department(current_user, dept_id):
    dept = query_one("SELECT name FROM departments WHERE id = ?", (dept_id,))
    if not dept:
        return jsonify({"success": False, "error": "Department not found."}), 404

    execute("DELETE FROM departments WHERE id = ?", (dept_id,))
    log_activity(current_user["id"], current_user["username"], "DEPT_DELETED", f"Deleted department {dept['name']} (ID: {dept_id})")
    return jsonify({"success": True, "message": f"Department '{dept['name']}' deleted."})

# ====================================================================
# 6. AUDIT LOGS MODULE
# ====================================================================

@api.route('/audit-logs', methods=['GET'])
@require_auth
@require_permission('audit_logs', 'view')
def get_audit_logs(current_user):
    limit = int(request.args.get('limit', 100))
    action_filter = request.args.get('action')
    search = request.args.get('search', '').strip().lower()

    sql = "SELECT id, user_id, username, action, details, ip_address, created_at FROM audit_logs WHERE 1=1"
    params = []

    if action_filter:
        sql += " AND action = ?"
        params.append(action_filter)

    if search:
        sql += " AND (LOWER(username) LIKE ? OR LOWER(details) LIKE ? OR LOWER(action) LIKE ?)"
        params.append(f"%{search}%")
        params.append(f"%{search}%")
        params.append(f"%{search}%")

    sql += " ORDER BY created_at DESC LIMIT ?"
    params.append(limit)

    logs = query_all(sql, tuple(params))
    return jsonify({"success": True, "logs": logs})

# ====================================================================
# 7. DASHBOARD MODULE
# ====================================================================

@api.route('/dashboard/stats', methods=['GET'])
@require_auth
def get_dashboard_stats(current_user):
    total_users = query_one("SELECT COUNT(*) as count FROM users")["count"]
    active_users = query_one("SELECT COUNT(*) as count FROM users WHERE is_active = 1")["count"]
    total_roles = query_one("SELECT COUNT(*) as count FROM roles")["count"]
    total_menus = query_one("SELECT COUNT(*) as count FROM menus")["count"]
    total_departments = query_one("SELECT COUNT(*) as count FROM departments")["count"]

    role_dist = query_all(
        """
        SELECT r.name as role_name, COUNT(u.id) as user_count
        FROM roles r
        LEFT JOIN users u ON r.id = u.role_id
        GROUP BY r.id
        ORDER BY user_count DESC
        """
    )

    dept_dist = query_all(
        """
        SELECT d.name as department_name, COUNT(u.id) as user_count
        FROM departments d
        LEFT JOIN users u ON d.id = u.department_id
        GROUP BY d.id
        ORDER BY user_count DESC
        """
    )

    recent_activities = query_all(
        "SELECT id, username, action, details, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 6"
    )

    return jsonify({
        "success": True,
        "stats": {
            "total_users": total_users,
            "active_users": active_users,
            "total_roles": total_roles,
            "total_menus": total_menus,
            "total_departments": total_departments,
            "role_distribution": role_dist,
            "department_distribution": dept_dist,
            "recent_activities": recent_activities,
            "user_role": current_user["role_name"]
        }
    })
