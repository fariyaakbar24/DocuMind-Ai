import uuid

from datetime import datetime, timezone
from mongodb import users_collection


def init_auth_db():
    users_collection.create_index(
        "email",
        unique=True
    )

    users_collection.create_index(
        "id",
        unique=True
    )

    print("MongoDB User Database Ready")


def get_user_by_email(email):
    return users_collection.find_one(
        {"email": email.strip().lower()},
        {"_id": 0}
    )


def get_user_by_id(user_id):
    return users_collection.find_one(
        {"id": user_id},
        {"_id": 0}
    )


def create_user(name, email, password_hash):

    user = {
        "id": str(uuid.uuid4()),
        "name": name.strip(),
        "email": email.strip().lower(),
        "password_hash": password_hash,
        "created_at": datetime.now(
            timezone.utc
        ).isoformat()
    }

    users_collection.insert_one(user)

    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "created_at": user["created_at"]
    }


init_auth_db()