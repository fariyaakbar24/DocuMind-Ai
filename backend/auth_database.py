
import sqlite3
import uuid

from pathlib import Path
from datetime import datetime, timezone
from contextlib import contextmanager


BASE_DIR = Path(__file__).resolve().parent

AUTH_DB_PATH = BASE_DIR / "users.db"


# Database connection

@contextmanager
def get_auth_connection():

    conn = sqlite3.connect(
        str(AUTH_DB_PATH),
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


# Create users table

def init_auth_db():

    with get_auth_connection() as conn:

        conn.execute("""

            CREATE TABLE IF NOT EXISTS users (

                id TEXT PRIMARY KEY,

                name TEXT NOT NULL,

                email TEXT NOT NULL UNIQUE,

                password_hash TEXT NOT NULL,

                created_at TEXT NOT NULL

            )

        """)

    print("User database initialized successfully.")


# Find user by email

def get_user_by_email(email):

    email = email.strip().lower()

    with get_auth_connection() as conn:

        user = conn.execute(

            "SELECT * FROM users WHERE email = ?",

            (email,)

        ).fetchone()

        return dict(user) if user else None


# Find user by ID

def get_user_by_id(user_id):

    with get_auth_connection() as conn:

        user = conn.execute(

            "SELECT * FROM users WHERE id = ?",

            (user_id,)

        ).fetchone()

        return dict(user) if user else None


# Create new user

def create_user(name, email, password_hash):

    user_id = str(uuid.uuid4())

    name = name.strip()

    email = email.strip().lower()

    created_at = datetime.now(
        timezone.utc
    ).isoformat()


    with get_auth_connection() as conn:

        conn.execute("""

            INSERT INTO users (

                id,

                name,

                email,

                password_hash,

                created_at

            )

            VALUES (?, ?, ?, ?, ?)

        """, (

            user_id,

            name,

            email,

            password_hash,

            created_at

        ))


    return {

        "id": user_id,

        "name": name,

        "email": email,

        "created_at": created_at

    }


# Initialize database

init_auth_db()


if __name__ == "__main__":

    print("Database location:", AUTH_DB_PATH)
