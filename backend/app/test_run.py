import asyncio
from main import _run_full_analysis
import logging
logging.basicConfig(level=logging.INFO)

def test():
    from database.db import get_db
    db = get_db()
    row = db.execute("SELECT id FROM meetings ORDER BY created_at DESC LIMIT 1").fetchone()
    if row:
        mid = row["id"]
        print(f"Testing with meeting {mid}")
        _run_full_analysis(mid)
    else:
        print("No meetings found")

if __name__ == "__main__":
    test()
