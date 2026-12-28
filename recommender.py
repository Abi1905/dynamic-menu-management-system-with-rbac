"""Personalized menu recommendations (pandas + scikit-learn)."""
import pandas as pd
from sklearn.feature_extraction import DictVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

from backend.database import query_all, execute_script

MIN_EVENTS = 30          # below this, use frequency counts instead of ML
SESSION_MINUTES = 30
HISTORY_DAYS = 90


def init_table():
    execute_script("""
    CREATE TABLE IF NOT EXISTS menu_clicks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role_id INTEGER NOT NULL,
        menu_id INTEGER NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
        is_demo INTEGER NOT NULL DEFAULT 0,
        clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_clicks_role ON menu_clicks(role_id, clicked_at);
    """)


def load_history(role_id):
    """Recent clicks of one role, so other roles' habits never leak in."""
    rows = query_all(
        "SELECT user_id, menu_id, clicked_at FROM menu_clicks "
        "WHERE role_id = ? AND clicked_at >= datetime('now', ?) ORDER BY clicked_at, id",
        (role_id, f"-{HISTORY_DAYS} days"))
    df = pd.DataFrame(rows, columns=["user_id", "menu_id", "clicked_at"])
    df["clicked_at"] = pd.to_datetime(df["clicked_at"])
    by_user = df.groupby("user_id")
    recent = by_user["clicked_at"].diff() <= pd.Timedelta(minutes=SESSION_MINUTES)
    df["previous"] = by_user["menu_id"].shift().where(recent, 0).fillna(0).astype(int)
    return df


def features(user_id, previous, when):
    return {
        f"user={user_id}": 1,
        f"previous={previous}": 1,
        f"time={when.hour // 6}": 1,
        f"weekend={int(when.weekday() >= 5)}": 1,
    }


def train(df):
    model = make_pipeline(DictVectorizer(), MultinomialNB(alpha=0.5))
    X = [features(r.user_id, r.previous, r.clicked_at) for r in df.itertuples()]
    model.fit(X, df["menu_id"])
    return model


def rank(df, user_id, allowed_ids, now, previous):
    """Returns (menu_ids best first, method). Only ids in allowed_ids are returned."""
    if df.empty:
        return [], "none"
    mine = df[df["user_id"] == user_id]
    if len(df) >= MIN_EVENTS and len(mine) >= 5 and df["menu_id"].nunique() > 1:
        model = train(df)
        probs = model.predict_proba([features(user_id, previous, now)])[0]
        scores = pd.Series(probs, index=model.classes_)
        # Offer only pages this user has actually opened before
        scores, method = scores[scores.index.isin(mine["menu_id"])], "ml"
    elif not mine.empty:
        scores, method = mine["menu_id"].value_counts(), "frequency"
    else:
        scores, method = df["menu_id"].value_counts(), "role_popular"
    scores = scores[scores.index.isin(allowed_ids)].sort_values(ascending=False)
    return [int(i) for i in scores.index], method


def recommend(user, allowed_ids):
    df = load_history(user["role_id"])
    now = pd.Timestamp.now(tz="UTC").tz_localize(None)
    mine = df[df["user_id"] == user["id"]]
    previous = 0
    if not mine.empty and now - mine["clicked_at"].iloc[-1] <= pd.Timedelta(minutes=SESSION_MINUTES):
        previous = int(mine["menu_id"].iloc[-1])
    return rank(df, user["id"], allowed_ids, now, previous)
