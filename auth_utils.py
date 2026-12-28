import os
import json
import base64
import hmac
import hashlib
import time
from functools import wraps
from typing import Optional, Dict, Any
from flask import request, jsonify
from werkzeug.security import generate_password_hash, check_password_hash
from backend.database import query_one, execute

SECRET_KEY = os.environ.get("SECRET_KEY", "mca-rbac-dynamic-menu-secret-key-2026")

def hash_password(password: str) -> str:
    """Hashes a plaintext password securely using werkzeug PBKDF2/SHA256."""
    return generate_password_hash(password)

def verify_password(stored_hash: str, password: str) -> bool:
    """Verifies a plaintext password against the stored hash."""
    return check_password_hash(stored_hash, password)

def create_access_token(user_id: int, role: str, email: str, expires_in_seconds: int = 86400) -> str:
    """Creates a secure HMAC-SHA256 signed bearer token."""
    payload = {
        "user_id": user_id,
        "role": role,
        "email": email,
        "exp": int(time.time()) + expires_in_seconds
    }
    payload_json = json.dumps(payload, separators=(',', ':')).encode('utf-8')
    b64_payload = base64.urlsafe_b64encode(payload_json).decode('utf-8').rstrip('=')
    
    signature = hmac.new(SECRET_KEY.encode('utf-8'), b64_payload.encode('utf-8'), hashlib.sha256).digest()
    b64_sig = base64.urlsafe_b64encode(signature).decode('utf-8').rstrip('=')
    
    return f"{b64_payload}.{b64_sig}"

def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Validates the HMAC-SHA256 signature and returns payload if valid and not expired."""
    try:
        parts = token.split('.')
        if len(parts) != 2:
            return None
        b64_payload, b64_sig = parts
        
        # Verify signature
        expected_sig = hmac.new(SECRET_KEY.encode('utf-8'), b64_payload.encode('utf-8'), hashlib.sha256).digest()
        expected_b64_sig = base64.urlsafe_b64encode(expected_sig).decode('utf-8').rstrip('=')
        
        if not hmac.compare_digest(b64_sig, expected_b64_sig):
            return None
        
        # Add padding back if necessary
        padded_payload = b64_payload + '=' * (-len(b64_payload) % 4)
        payload_bytes = base64.urlsafe_b64decode(padded_payload)
        payload = json.loads(payload_bytes.decode('utf-8'))
        
        if payload.get("exp", 0) < int(time.time()):
            return None
            
        return payload
    except Exception:
        return None

def get_current_user() -> Optional[Dict[str, Any]]:
    """Extracts bearer token from Authorization header or session and looks up active user."""
    auth_header = request.headers.get("Authorization")
    token = None
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1].strip()
    elif request.cookies.get("auth_token"):
        token = request.cookies.get("auth_token")
        
    if not token:
        return None
        
    payload = decode_access_token(token)
    if not payload:
        return None
        
    user = query_one(
        """
        SELECT u.id, u.username, u.email, u.role_id, u.department_id, u.is_active,
               r.name as role_name, d.name as department_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN departments d ON u.department_id = d.id
        WHERE u.id = ? AND u.is_active = 1
        """,
        (payload["user_id"],)
    )
    return user

def require_auth(f):
    """Decorator ensuring request has valid authenticated user."""
    @wraps(f)
    def decorated(*args, **kwargs):
        current_user = kwargs.get("current_user") or get_current_user()
        if not current_user:
            return jsonify({"success": False, "error": "Unauthorized: Please log in."}), 401
        if "current_user" not in kwargs:
            kwargs["current_user"] = current_user
        return f(*args, **kwargs)
    return decorated

def require_role(allowed_roles: list):
    """Decorator ensuring user belongs to one of allowed roles."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            current_user = kwargs.get("current_user") or get_current_user()
            if not current_user:
                return jsonify({"success": False, "error": "Unauthorized: Please log in."}), 401
            if current_user["role_name"] not in allowed_roles:
                return jsonify({
                    "success": False,
                    "error": f"Forbidden: Role '{current_user['role_name']}' lacks permission."
                }), 403
            if "current_user" not in kwargs:
                kwargs["current_user"] = current_user
            return f(*args, **kwargs)
        return decorated
    return decorator

def require_permission(resource: str, action: str):
    """Decorator checking if the user's role has the requested resource action permission."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            current_user = kwargs.get("current_user") or get_current_user()
            if not current_user:
                return jsonify({"success": False, "error": "Unauthorized: Please log in."}), 401
            
            # Super Admin override
            if current_user["role_name"] == "Admin":
                if "current_user" not in kwargs:
                    kwargs["current_user"] = current_user
                return f(*args, **kwargs)
                
            has_perm = query_one(
                """
                SELECT 1 FROM role_permissions rp
                JOIN permissions p ON rp.permission_id = p.id
                WHERE rp.role_id = ? AND p.resource = ? AND p.action = ?
                """,
                (current_user["role_id"], resource, action)
            )
            
            if not has_perm:
                return jsonify({
                    "success": False,
                    "error": f"Forbidden: You do not have permission to {action} {resource}."
                }), 403
                
            if "current_user" not in kwargs:
                kwargs["current_user"] = current_user
            return f(*args, **kwargs)
        return decorated
    return decorator

def log_activity(user_id: Optional[int], username: Optional[str], action: str, details: str, ip: Optional[str] = None):
    """Logs security and business events to the audit_logs table."""
    try:
        execute(
            """
            INSERT INTO audit_logs (user_id, username, action, details, ip_address)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, username or "System", action, details, ip or (request.remote_addr if request else "127.0.0.1"))
        )
    except Exception as e:
        print(f"Error logging activity: {e}")
