#!/usr/bin/env python3
"""
Dynamic Menu Management System with RBAC
Local Execution Runner for Flask Backend
Usage:
    python backend/run.py
"""
import os
import sys

# Ensure project root is in sys.path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from backend.app import create_app

if __name__ == "__main__":
    app = create_app()
    port = int(os.environ.get("FLASK_PORT", 5001))
    print(f"\n=======================================================")
    print(f"  RBAC Dynamic Menu Management System - Flask Backend")
    print(f"  Running on: http://127.0.0.1:{port}")
    print(f"  Database:   SQLite (database/menu_system.db)")
    print(f"=======================================================\n")
    app.run(host="127.0.0.1", port=port, debug=False)
