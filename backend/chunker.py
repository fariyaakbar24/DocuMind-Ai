import re


def create_chunks(
    text,
    chunk_size=220,
    overlap=40
):
    if not text.strip():
        return []

    if chunk_size <= 0 or not 0 <= overlap < chunk_size:
        raise ValueError("Invalid chunk configuration")

    words = list(re.finditer(r"\S+", text))

    chunks = []
    start = 0

    while start < len(words):

        end = min(
            start + chunk_size,
            len(words)
        )

        chunk = text[
            words[start].start():
            words[end - 1].end()
        ]

        chunks.append(chunk)

        if end == len(words):
            break

        start = end - overlap

    return chunks