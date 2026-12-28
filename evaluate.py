"""Top-3 hit rate on the newest 20% of clicks: python -m backend.evaluate"""
from backend.database import query_all
from backend.recommender import load_history, train, features, init_table


def main():
    init_table()
    for role in query_all("SELECT id, name FROM roles"):
        df = load_history(role["id"])
        if len(df) < 50:
            print(f"{role['name']}: not enough data ({len(df)} clicks)")
            continue
        cut = int(len(df) * 0.8)
        past, test = df.iloc[:cut], df.iloc[cut:]
        model = train(past)
        hits = base = 0
        for r in test.itertuples():
            probs = model.predict_proba([features(r.user_id, r.previous, r.clicked_at)])[0]
            top = [m for _, m in sorted(zip(probs, model.classes_), reverse=True)[:3]]
            mine = past[past["user_id"] == r.user_id]["menu_id"]
            hits += r.menu_id in top
            base += r.menu_id in mine.value_counts().index[:3]
        print(f"{role['name']}: model {hits / len(test):.0%}, "
              f"frequency baseline {base / len(test):.0%} ({len(test)} test clicks)")


if __name__ == "__main__":
    main()
