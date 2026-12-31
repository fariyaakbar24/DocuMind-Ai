
from functools import lru_cache
from transformers import AutoTokenizer


@lru_cache(maxsize=1)
def get_tokenizer():
    return AutoTokenizer.from_pretrained(
        "sentence-transformers/all-MiniLM-L6-v2"
    )


def create_chunks(text, chunk_size=220, overlap=40):

    if not text.strip():
        return []

    if chunk_size <= 0 or not 0 <= overlap < chunk_size:
        raise ValueError("Invalid chunk configuration")

    tokenizer = get_tokenizer()

    tokens = tokenizer.encode(
        text,
        add_special_tokens=False,
        truncation=False
    )

    chunks = []
    start = 0

    while start < len(tokens):

        end = min(start + chunk_size, len(tokens))

        chunk = tokenizer.decode(
            tokens[start:end],
            skip_special_tokens=True
        )

        if chunk.strip():
            chunks.append(chunk)

        if end >= len(tokens):
            break

        start = end - overlap

    return chunks


if __name__ == "__main__":

    text = """
    Artificial Intelligence is a branch of computer
    science. Machine Learning allows computers to
    learn patterns from data. Deep Learning uses
    neural networks to solve complex problems.
    """ * 30

    chunks = create_chunks(text)

    print("Total Chunks:", len(chunks))

    for index, chunk in enumerate(chunks, start=1):

        print(f"\nChunk {index}")
        print(chunk[:150])
