import os
import sqlite3
from typing import Any, Dict, List, Optional

# Resolve SQLite database path
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_DIR = os.path.join(BASE_DIR, "database")
DB_PATH = os.path.join(DB_DIR, "menu_system.db")

def ensure_db_dir():
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR, exist_ok=True)

def get_connection() -> sqlite3.Connection:
    """Returns a SQLite connection with dict row factory and foreign keys enabled."""
    ensure_db_dir()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def dict_from_row(row: Optional[sqlite3.Row]) -> Optional[Dict[str, Any]]:
    if row is None:
        return None
    return {k: row[k] for k in row.keys()}

def dict_list_from_rows(rows: List[sqlite3.Row]) -> List[Dict[str, Any]]:
    return [dict_from_row(r) for r in rows if r is not None]

def query_one(sql: str, params: tuple = ()) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, params)
        row = cur.fetchone()
        return dict_from_row(row)
    finally:
        conn.close()

def query_all(sql: str, params: tuple = ()) -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, params)
        rows = cur.fetchall()
        return dict_list_from_rows(rows)
    finally:
        conn.close()

def execute(sql: str, params: tuple = ()) -> int:
    """Executes a write query and returns lastrowid."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, params)
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()

def execute_many(sql: str, param_list: List[tuple]) -> None:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.executemany(sql, param_list)
        conn.commit()
    finally:
        conn.close()

def execute_script(script: str) -> None:
    conn = get_connection()
    try:
        conn.executescript(script)
        conn.commit()
    finally:
        conn.close()
