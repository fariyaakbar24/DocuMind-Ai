from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-MiniLM-L6-v2")


def generate_embeddings(texts):
    embeddings = model.encode(texts)
    return embeddings.tolist()


if __name__ == "__main__":
    result = generate_embeddings([
        "Artificial Intelligence",
        "Learning from documents"
    ])

    print("Total embeddings:", len(result))
    print("Vector dimensions:", len(result[0]))