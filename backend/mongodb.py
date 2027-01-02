import os
import certifi

from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient
from gridfs import GridFS

load_dotenv(Path(__file__).parent / ".env")

uri = os.getenv("MONGODB_URI")

if not uri:
    raise RuntimeError("MONGODB_URI is missing")

client = MongoClient(
    uri,
    tls=True,
    tlsCAFile=certifi.where(),
    serverSelectionTimeoutMS=20000
)

db = client[
    os.getenv("MONGODB_DB_NAME", "documind")
]

users_collection = db["users"]
documents_collection = db["documents"]
chunks_collection = db["chunks"]

fs = GridFS(db)