import sqlite3, pathlib
p = pathlib.Path(r'C:\Users\V Sai Jyotsna\OneDrive\Desktop\MeetWise-AI\backend\app\meetings.db')
conn = sqlite3.connect(p)
conn.row_factory = sqlite3.Row
print('tables:', [r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()])
print('meetings:', conn.execute("SELECT id,title,status,duration FROM meetings LIMIT 10").fetchall())
print('summaries count:', conn.execute("SELECT COUNT(*) FROM summaries").fetchone()[0])
print('decisions count:', conn.execute("SELECT COUNT(*) FROM decisions").fetchone()[0])
print('action_items count:', conn.execute("SELECT COUNT(*) FROM action_items").fetchone()[0])
conn.close()
