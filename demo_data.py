"""Adds or removes SYNTHETIC click history: python -m backend.demo_data [--clear]"""
import random
import sys
from datetime import datetime, timedelta, timezone

from backend.database import query_all, execute, execute_many
from backend.recommender import init_table
from backend.routes import get_suggestable_menus


def main():
    init_table()
    execute("DELETE FROM menu_clicks WHERE is_demo = 1")
    if "--clear" in sys.argv:
        return print("Demo clicks removed.")
    random.seed(42)
    now = datetime.now(timezone.utc)
    users = query_all("SELECT u.id, u.role_id, r.name AS role_name FROM users u "
                      "JOIN roles r ON r.id = u.role_id WHERE u.is_active = 1")
    rows = []
    for user in users:
        ids = [m["id"] for m in get_suggestable_menus(user).values()]
        if not ids:
            continue
        random.shuffle(ids)
        weights = [1 / (n + 1) ** 1.5 for n in range(len(ids))]  # a few favourites
        for _ in range(120):
            when = now - timedelta(minutes=random.randint(60, 60 * 24 * 60))
            rows.append((user["id"], user["role_id"], random.choices(ids, weights)[0],
                         when.strftime("%Y-%m-%d %H:%M:%S")))
    execute_many("INSERT INTO menu_clicks (user_id, role_id, menu_id, clicked_at, is_demo) "
                 "VALUES (?, ?, ?, ?, 1)", rows)
    print(f"Added {len(rows)} synthetic clicks.")


if __name__ == "__main__":
    main()
