
import sqlite3

from pathlib import Path
from datetime import datetime, timezone
from contextlib import contextmanager


BASE_DIR = Path(__file__).resolve().parent

DB_PATH = BASE_DIR / "documind.db"

UPLOAD_DIR = BASE_DIR / "uploads"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


# Database connection

@contextmanager
def get_connection():

    conn = sqlite3.connect(
        str(DB_PATH),
        timeout=30
    )

    conn.row_factory = sqlite3.Row

    try:

        yield conn

        conn.commit()

    except Exception:

        conn.rollback()

        raise

    finally:

        conn.close()


# Initialize database and preserve old documents

def init_db():

    with get_connection() as conn:

        conn.execute("BEGIN IMMEDIATE")

        conn.execute("""

            CREATE TABLE IF NOT EXISTS documents (

                id TEXT PRIMARY KEY,

                user_id TEXT,

                filename TEXT NOT NULL,

                stored_filename TEXT NOT NULL UNIQUE,

                total_pages INTEGER NOT NULL,

                total_chunks INTEGER NOT NULL,

                file_size INTEGER NOT NULL,

                file_hash TEXT NOT NULL,

                uploaded_at TEXT NOT NULL,

                UNIQUE(user_id, file_hash)

            )

        """)


        columns = conn.execute(

            "PRAGMA table_info(documents)"

        ).fetchall()


        column_names = [
            column["name"]
            for column in columns
        ]


        # Migrate old database without deleting PDFs

        if "user_id" not in column_names:

            conn.execute("""

                ALTER TABLE documents

                RENAME TO documents_legacy_migration

            """)


            conn.execute("""

                CREATE TABLE documents (

                    id TEXT PRIMARY KEY,

                    user_id TEXT,

                    filename TEXT NOT NULL,

                    stored_filename TEXT NOT NULL UNIQUE,

                    total_pages INTEGER NOT NULL,

                    total_chunks INTEGER NOT NULL,

                    file_size INTEGER NOT NULL,

                    file_hash TEXT NOT NULL,

                    uploaded_at TEXT NOT NULL,

                    UNIQUE(user_id, file_hash)

                )

            """)


            conn.execute("""

                INSERT INTO documents (

                    id,
                    user_id,
                    filename,
                    stored_filename,
                    total_pages,
                    total_chunks,
                    file_size,
                    file_hash,
                    uploaded_at

                )

                SELECT

                    id,
                    NULL,
                    filename,
                    stored_filename,
                    total_pages,
                    total_chunks,
                    file_size,
                    file_hash,
                    uploaded_at

                FROM documents_legacy_migration

            """)


            conn.execute(

                "DROP TABLE documents_legacy_migration"

            )


        conn.execute("""

            CREATE INDEX IF NOT EXISTS

            idx_documents_user_id

            ON documents(user_id)

        """)


    print("DocuMind database initialized successfully.")


# Save document for a specific user

def save_document(

    document_id,

    filename,

    stored_filename,

    total_pages,

    total_chunks,

    file_size,

    file_hash,

    user_id

):

    uploaded_at = datetime.now(
        timezone.utc
    ).isoformat()


    with get_connection() as conn:

        conn.execute("""

            INSERT INTO documents (

                id,
                user_id,
                filename,
                stored_filename,
                total_pages,
                total_chunks,
                file_size,
                file_hash,
                uploaded_at

            )

            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)

        """, (

            document_id,

            user_id,

            filename,

            stored_filename,

            total_pages,

            total_chunks,

            file_size,

            file_hash,

            uploaded_at

        ))


    return get_document(
        document_id,
        user_id
    )


# Get all documents belonging to current user

def get_all_documents(user_id):

    with get_connection() as conn:

        rows = conn.execute("""

            SELECT * FROM documents

            WHERE user_id = ?

            ORDER BY uploaded_at DESC

        """, (user_id,)).fetchall()


        return [
            dict(row)
            for row in rows
        ]


# Get a specific document

def get_document(document_id, user_id):

    with get_connection() as conn:

        row = conn.execute("""

            SELECT * FROM documents

            WHERE id = ?

            AND user_id = ?

        """, (

            document_id,

            user_id

        )).fetchone()


        return dict(row) if row else None


# Detect duplicate PDF for current user

def get_document_by_hash(file_hash, user_id):

    with get_connection() as conn:

        row = conn.execute("""

            SELECT * FROM documents

            WHERE file_hash = ?

            AND user_id = ?

        """, (

            file_hash,

            user_id

        )).fetchone()


        return dict(row) if row else None


# Search user's documents

def search_documents(query, user_id):

    with get_connection() as conn:

        rows = conn.execute("""

            SELECT * FROM documents

            WHERE user_id = ?

            AND instr(

                LOWER(filename),

                LOWER(?)

            ) > 0

            ORDER BY uploaded_at DESC

        """, (

            user_id,

            query

        )).fetchall()


        return [
            dict(row)
            for row in rows
        ]


# Delete user's document

def delete_document(document_id, user_id):

    with get_connection() as conn:

        cursor = conn.execute("""

            DELETE FROM documents

            WHERE id = ?

            AND user_id = ?

        """, (

            document_id,

            user_id

        ))


        return cursor.rowcount > 0


# Get personal library statistics

def get_library_stats(user_id):

    with get_connection() as conn:

        row = conn.execute("""

            SELECT

                COUNT(*) AS total_documents,

                COALESCE(
                    SUM(total_pages), 0
                ) AS total_pages,

                COALESCE(
                    SUM(total_chunks), 0
                ) AS total_chunks,

                COALESCE(
                    SUM(file_size), 0
                ) AS total_storage

            FROM documents

            WHERE user_id = ?

        """, (user_id,)).fetchone()


        return dict(row)


# Initialize database

init_db()
