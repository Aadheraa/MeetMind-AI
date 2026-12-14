
import sqlite3
from pathlib import Path

# Database file location
BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "meetmind.db"


# Connect to SQLite database
def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)

    # Return rows as dictionary-like objects
    connection.row_factory = sqlite3.Row

    return connection


# Create the meetings table
def init_db():
    connection = get_db_connection()

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meetings (
            id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            stored_filename TEXT NOT NULL,
            media_type TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            transcript TEXT DEFAULT '',
            language TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'uploaded',
            created_at TEXT NOT NULL
        )
    """)

    connection.commit()
    connection.close()


# Save a newly uploaded meeting
def create_meeting(
    meeting_id,
    filename,
    stored_filename,
    media_type,
    file_size,
    created_at
):
    connection = get_db_connection()

    connection.execute("""
        INSERT INTO meetings (
            id,
            filename,
            stored_filename,
            media_type,
            file_size,
            created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        meeting_id,
        filename,
        stored_filename,
        media_type,
        file_size,
        created_at
    ))

    connection.commit()
    connection.close()


# Save the generated transcript
def update_meeting_transcript(
    meeting_id,
    transcript,
    language
):
    connection = get_db_connection()

    connection.execute("""
        UPDATE meetings
        SET transcript = ?,
            language = ?,
            status = 'transcribed'
        WHERE id = ?
    """, (
        transcript,
        language,
        meeting_id
    ))

    connection.commit()
    connection.close()


# Retrieve one meeting
def get_meeting(meeting_id):
    connection = get_db_connection()

    meeting = connection.execute("""
        SELECT * FROM meetings
        WHERE id = ?
    """, (meeting_id,)).fetchone()

    connection.close()

    return dict(meeting) if meeting else None


# Retrieve all meetings
def get_all_meetings():
    connection = get_db_connection()

    meetings = connection.execute("""
        SELECT * FROM meetings
        ORDER BY created_at DESC
    """).fetchall()

    connection.close()

    return [dict(meeting) for meeting in meetings]
