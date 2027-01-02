import math
import heapq

from pymongo import ReplaceOne
from mongodb import chunks_collection
from embeddings import generate_embeddings


chunks_collection.create_index("document_id")

chunks_collection.create_index(
    [("document_id", 1), ("chunk_index", 1)],
    unique=True
)


# Compatibility with existing routes

class VectorCollection:

    def delete(self, where):
        document_id = where["document_id"]

        return chunks_collection.delete_many({
            "document_id": document_id
        })


collection = VectorCollection()


# Cosine similarity

def cosine_similarity(a, b):

    if len(a) != len(b):
        raise ValueError("Vector dimensions mismatch")

    dot = sum(x * y for x, y in zip(a, b))

    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))

    if not norm_a or not norm_b:
        return 0.0

    return dot / (norm_a * norm_b)


# Store document chunks

def store_chunks(document_id, chunks):

    for start in range(0, len(chunks), 32):

        batch = chunks[start:start + 32]

        texts = [
            chunk["text"]
            for chunk in batch
        ]

        embeddings = generate_embeddings(texts)

        if len(embeddings) != len(batch):
            raise ValueError("Embedding count mismatch")

        operations = []

        for index, (chunk, embedding) in enumerate(
            zip(batch, embeddings),
            start=start
        ):

            if len(embedding) != 768:
                raise ValueError("Invalid embedding dimensions")

            document = {
                "document_id": document_id,
                "chunk_index": index,
                "text": chunk["text"],
                "page": chunk["page"],
                "embedding": embedding
            }

            operations.append(
                ReplaceOne(
                    {
                        "document_id": document_id,
                        "chunk_index": index
                    },
                    document,
                    upsert=True
                )
            )

        if operations:
            chunks_collection.bulk_write(operations)

    chunks_collection.delete_many({
        "document_id": document_id,
        "chunk_index": {"$gte": len(chunks)}
    })


# Search relevant chunks

def search_chunks(document_id, question, limit=5):

    if limit <= 0:
        raise ValueError("Invalid search limit")

    query_embedding = generate_embeddings(
        [question],
        task_type="RETRIEVAL_QUERY"
    )[0]

    cursor = chunks_collection.find(
        {"document_id": document_id},
        {"_id": 0}
    ).batch_size(32)

    best = []

    try:

        for chunk in cursor:

            score = cosine_similarity(
                query_embedding,
                chunk["embedding"]
            )

            item = (
                score,
                chunk["chunk_index"],
                chunk["text"],
                chunk["page"]
            )

            if len(best) < limit:
                heapq.heappush(best, item)

            elif item > best[0]:
                heapq.heapreplace(best, item)

    finally:
        cursor.close()

    results = sorted(best, reverse=True)

    return {
        "ids": [[
            f"{document_id}_{item[1]}"
            for item in results
        ]],

        "documents": [[
            item[2]
            for item in results
        ]],

        "metadatas": [[
            {
                "document_id": document_id,
                "page": item[3]
            }
            for item in results
        ]],

        "distances": [[
            1 - item[0]
            for item in results
        ]]
    }