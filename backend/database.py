import re

from pathlib import Path
from datetime import datetime, timezone
from mongodb import documents_collection

BASE_DIR = Path(__file__).resolve().parent

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def init_db():

    documents_collection.create_index(
        "id",
        unique=True
    )

    documents_collection.create_index(
        [("user_id", 1), ("file_hash", 1)],
        unique=True
    )

    documents_collection.create_index("user_id")

    print("MongoDB Document Database Ready")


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

    document = {
        "id": document_id,
        "user_id": user_id,
        "filename": filename,
        "stored_filename": stored_filename,
        "total_pages": total_pages,
        "total_chunks": total_chunks,
        "file_size": file_size,
        "file_hash": file_hash,
        "uploaded_at": datetime.now(
            timezone.utc
        ).isoformat()
    }

    documents_collection.insert_one(document)

    document.pop("_id", None)

    return document


def get_all_documents(user_id):

    return list(
        documents_collection.find(
            {"user_id": user_id},
            {"_id": 0}
        ).sort("uploaded_at", -1)
    )


def get_document(document_id, user_id):

    return documents_collection.find_one(
        {
            "id": document_id,
            "user_id": user_id
        },
        {"_id": 0}
    )


def get_document_by_hash(file_hash, user_id):

    return documents_collection.find_one(
        {
            "file_hash": file_hash,
            "user_id": user_id
        },
        {"_id": 0}
    )


def search_documents(query, user_id):

    return list(
        documents_collection.find(
            {
                "user_id": user_id,
                "filename": {
                    "$regex": re.escape(query),
                    "$options": "i"
                }
            },
            {"_id": 0}
        ).sort("uploaded_at", -1)
    )


def delete_document(document_id, user_id):

    result = documents_collection.delete_one(
        {
            "id": document_id,
            "user_id": user_id
        }
    )

    return result.deleted_count > 0


def get_library_stats(user_id):

    pipeline = [
        {
            "$match": {
                "user_id": user_id
            }
        },
        {
            "$group": {
                "_id": None,
                "total_documents": {"$sum": 1},
                "total_pages": {"$sum": "$total_pages"},
                "total_chunks": {"$sum": "$total_chunks"},
                "total_storage": {"$sum": "$file_size"}
            }
        }
    ]

    result = next(
        documents_collection.aggregate(pipeline),
        None
    )

    if result:
        result.pop("_id", None)
        return result

    return {
        "total_documents": 0,
        "total_pages": 0,
        "total_chunks": 0,
        "total_storage": 0
    }


init_db()