
import pymupdf
import time
from pathlib import Path
from chunker import create_chunks
from embeddings import generate_embeddings


def test_pdf(pdf_path):

    start_time = time.perf_counter()

    all_chunks = []
    readable_pages = 0

    with pymupdf.open(pdf_path) as doc:

        total_pages = len(doc)

        print("Total Pages:", total_pages)

        for page_number, page in enumerate(doc, start=1):

            text = page.get_text()

            if text.strip():
                readable_pages += 1

            chunks = create_chunks(text)

            for chunk in chunks:

                all_chunks.append({
                    "page": page_number,
                    "text": chunk
                })

            if page_number % 20 == 0:

                print(
                    f"Processed {page_number}/{total_pages} pages"
                )

    extraction_time = time.perf_counter() - start_time

    print("\nGenerating embeddings...")

    embedding_start = time.perf_counter()

    batch_size = 32
    total_embeddings = 0

    for start in range(0, len(all_chunks), batch_size):

        batch = all_chunks[start:start + batch_size]

        texts = [chunk["text"] for chunk in batch]

        embeddings = generate_embeddings(texts)

        total_embeddings += len(embeddings)

        print(
            f"Embeddings: {total_embeddings}/{len(all_chunks)}"
        )

    embedding_time = time.perf_counter() - embedding_start

    total_time = time.perf_counter() - start_time

    print("\n===== PERFORMANCE REPORT =====")

    print("Total Pages:", total_pages)
    print("Readable Pages:", readable_pages)
    print("Total Chunks:", len(all_chunks))
    print("Total Embeddings:", total_embeddings)

    print("Extraction Time:", round(extraction_time, 2), "seconds")
    print("Embedding Time:", round(embedding_time, 2), "seconds")
    print("Total Time:", round(total_time, 2), "seconds")


if __name__ == "__main__":

    pdf_path = input("Enter PDF path: ").strip().strip('"')

    if not Path(pdf_path).is_file():

        print("PDF file not found")

    else:

        test_pdf(pdf_path)
