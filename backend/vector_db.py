
import chromadb
from embeddings import generate_embeddings
from pathlib import Path

db_path = Path(__file__).parent / "chroma_db"

client = chromadb.PersistentClient(
    path=str(db_path)
)

collection = client.get_or_create_collection(
    name="documind_documents"
)


def store_chunks(document_id, chunks):

    texts = [chunk["text"] for chunk in chunks]

    embeddings = generate_embeddings(texts)

    ids = [
        f"{document_id}_{i}"
        for i in range(len(chunks))
    ]

    metadatas = [
        {
            "document_id": document_id,
            "page": chunk["page"]
        }
        for chunk in chunks
    ]

    collection.upsert(
        ids=ids,
        documents=texts,
        embeddings=embeddings,
        metadatas=metadatas
    )


def search_chunks(document_id, question, limit=5):

    question_embedding = generate_embeddings(
        [question]
    )

    results = collection.query(
        query_embeddings=question_embedding,
        n_results=limit,
        where={"document_id": document_id}
    )

    return results


if __name__ == "__main__":

    chunks = [
        {
            "page": 1,
            "text": "The Earth revolves around the Sun."
        },
        {
            "page": 2,
            "text": "Python is a programming language."
        },
        {
            "page": 3,
            "text": "Plants produce food through photosynthesis."
        }
    ]

    store_chunks("test_document", chunks)

    results = search_chunks(
        "test_document",
        "How do plants make food?",
        limit=1
    )

    print("Search Result:")
    print(results["documents"][0])
    print("Page:", results["metadatas"][0][0]["page"])
