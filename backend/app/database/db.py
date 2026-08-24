import sqlite3
import json
from pathlib import Path

DB_FILE = Path("meetings.db")

def get_db():
    conn = sqlite3.connect(str(DB_FILE))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # Users Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE,
            password_hash TEXT,
            created_at TEXT
        )
    """)

    # Meetings Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            title TEXT,
            description TEXT,
            date TEXT,
            time TEXT,
            duration INTEGER,
            host_name TEXT,
            status TEXT,
            created_at TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    """)

    # Try to add user_id column to meetings table if it already exists
    try:
        cursor.execute("ALTER TABLE meetings ADD COLUMN user_id TEXT REFERENCES users(id)")
    except sqlite3.OperationalError:
        pass # Column likely already exists

    # Transcripts Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transcripts (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            speaker_name TEXT,
            original_text TEXT,
            original_language TEXT,
            translated_text TEXT,
            translated_language TEXT,
            start_time REAL,
            created_at TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    # Recordings Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS recordings (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            recording_url TEXT,
            duration INTEGER,
            created_at TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    # AI Timeline Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS ai_timeline (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            timestamp_sec INTEGER,
            title TEXT,
            description TEXT,
            category TEXT,
            importance TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    # Action Items Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS action_items (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            task TEXT,
            assigned_to TEXT,
            priority TEXT,
            deadline TEXT,
            source_timestamp REAL,
            status TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    # Decisions Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS decisions (
            id TEXT PRIMARY KEY,
            meeting_id TEXT,
            decision_text TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    # Summary Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS summaries (
            meeting_id TEXT PRIMARY KEY,
            executive_summary TEXT,
            key_points TEXT,
            sentiment TEXT,
            generated_at TEXT,
            FOREIGN KEY(meeting_id) REFERENCES meetings(id)
        )
    """)

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully.")
