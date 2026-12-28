import sqlite3
from pathlib import Path
import json
import uuid
from datetime import datetime, timezone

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

    # Add duration_seconds column if it doesn't already exist
    columns = connection.execute(
        "PRAGMA table_info(meetings)"
    ).fetchall()

    column_names = [column[1] for column in columns]

    if "duration_seconds" not in column_names:
        connection.execute(
            "ALTER TABLE meetings ADD COLUMN duration_seconds REAL DEFAULT 0"
        )
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS meeting_analysis (
            meeting_id TEXT PRIMARY KEY,
            summary TEXT NOT NULL,
            key_points TEXT NOT NULL,
            decisions TEXT NOT NULL,
            action_items TEXT NOT NULL,
            generated_at TEXT NOT NULL,
            FOREIGN KEY (meeting_id) REFERENCES meetings(id)
        )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS action_items (
        task_id TEXT PRIMARY KEY,
        meeting_id TEXT NOT NULL,
        task TEXT NOT NULL,
        owner TEXT DEFAULT 'Not specified',
        deadline TEXT DEFAULT NULL,
        status TEXT NOT NULL DEFAULT 'Pending',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (meeting_id) REFERENCES meetings(id)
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
    duration_seconds,
    created_at
):
    connection = get_db_connection()

    try:
        connection.execute("""
            INSERT INTO meetings (
                id,
                filename,
                stored_filename,
                media_type,
                file_size,
                duration_seconds,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (
            meeting_id,
            filename,
            stored_filename,
            media_type,
            file_size,
            duration_seconds,
            created_at
        ))

        connection.commit()

    finally:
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



def save_meeting_analysis(meeting_id, analysis, generated_at):
    connection = get_db_connection()

    connection.execute("""
        INSERT INTO meeting_analysis (
            meeting_id,
            summary,
            key_points,
            decisions,
            action_items,
            generated_at
        )
        VALUES (?, ?, ?, ?, ?, ?)

        ON CONFLICT(meeting_id) DO UPDATE SET
            summary = excluded.summary,
            key_points = excluded.key_points,
            decisions = excluded.decisions,
            action_items = excluded.action_items,
            generated_at = excluded.generated_at
    """, (
        meeting_id,
        analysis["summary"],
        json.dumps(analysis["key_points"]),
        json.dumps(analysis["decisions"]),
        json.dumps(analysis["action_items"]),
        generated_at
    ))

    connection.commit()
    connection.close()


def get_meeting_analysis(meeting_id):
    connection = get_db_connection()

    result = connection.execute("""
        SELECT * FROM meeting_analysis
        WHERE meeting_id = ?
    """, (meeting_id,)).fetchone()

    connection.close()

    if not result:
        return None

    analysis = dict(result)

    analysis["key_points"] = json.loads(analysis["key_points"])
    analysis["decisions"] = json.loads(analysis["decisions"])
    analysis["action_items"] = json.loads(analysis["action_items"])

    return analysis

def create_action_item(meeting_id, task, owner, deadline):

    connection = get_db_connection()

    task_id = str(uuid.uuid4())
    current_time = datetime.now(timezone.utc).isoformat()

    connection.execute("""
        INSERT INTO action_items (
            task_id,
            meeting_id,
            task,
            owner,
            deadline,
            status,
            created_at,
            updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        task_id,
        meeting_id,
        task,
        owner or "Not specified",
        deadline,
        "Pending",
        current_time,
        current_time
    ))

    connection.commit()
    connection.close()

    return task_id

def get_action_items(meeting_id):

    connection = get_db_connection()

    items = connection.execute("""
        SELECT * FROM action_items
        WHERE meeting_id = ?
        ORDER BY created_at DESC
    """, (meeting_id,)).fetchall()

    connection.close()

    return [dict(item) for item in items]

def update_action_item_status(task_id, status):

    connection = get_db_connection()

    cursor = connection.execute("""
        UPDATE action_items
        SET status = ?, updated_at = ?
        WHERE task_id = ?
    """, (
        status,
        datetime.now(timezone.utc).isoformat(),
        task_id
    ))

    connection.commit()
    updated = cursor.rowcount > 0
    connection.close()

    return updated

def delete_action_item(task_id):

    connection = get_db_connection()

    try:
        cursor = connection.execute("""
            DELETE FROM action_items
            WHERE task_id = ?
        """, (task_id,))

        connection.commit()

        deleted = cursor.rowcount > 0

        return deleted

    finally:
        connection.close()

def get_all_action_items():

    connection = get_db_connection()

    items = connection.execute("""
        SELECT * FROM action_items
        ORDER BY created_at DESC
    """).fetchall()

    connection.close()

    return [dict(item) for item in items]

    
def delete_meeting(meeting_id):
    connection = get_db_connection()

    try:
        # Delete tasks associated with this meeting
        connection.execute(
            "DELETE FROM action_items WHERE meeting_id = ?",
            (meeting_id,)
        )

        # Delete the AI analysis
        connection.execute(
            "DELETE FROM meeting_analysis WHERE meeting_id = ?",
            (meeting_id,)
        )

        # Delete the meeting record
        cursor = connection.execute(
            "DELETE FROM meetings WHERE id = ?",
            (meeting_id,)
        )

        connection.commit()

        return cursor.rowcount > 0

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def update_action_item(task_id, task, owner, deadline):
    connection = get_db_connection()

    try:
        cursor = connection.execute("""
            UPDATE action_items
            SET task = ?,
                owner = ?,
                deadline = ?,
                updated_at = ?
            WHERE task_id = ?
        """, (
            task.strip(),
            owner or "Not specified",
            deadline,
            datetime.now(timezone.utc).isoformat(),
            task_id
        ))

        connection.commit()

        return cursor.rowcount > 0

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()