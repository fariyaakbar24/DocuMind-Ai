import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv(Path(__file__).parent / ".env")

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

MODEL = os.getenv(
    "GEMINI_EMBEDDING_MODEL",
    "gemini-embedding-001"
)


def generate_embeddings(
    texts,
    task_type="RETRIEVAL_DOCUMENT"
):
    embeddings = []

    for start in range(0, len(texts), 32):

        batch = texts[start:start + 32]

        response = client.models.embed_content(
            model=MODEL,
            contents=batch,
            config=types.EmbedContentConfig(
                task_type=task_type,
                output_dimensionality=768
            )
        )

        embeddings.extend(
            list(item.values)
            for item in response.embeddings
        )

    return embeddings