
from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field
from typing import Literal
from threading import Lock

from chunker import create_chunks

from vector_db import (
    store_chunks,
    search_chunks,
    collection
)

from ai_service import (
    generate_answer,
    rewrite_question
)

from auth_service import get_current_user

from auth_routes import router as auth_router

from flashcard_routes import router as flashcard_router

from quiz_routes import router as quiz_router

from mindmap_routes import router as mindmap_router

from document_routes import (
    router as document_router,
    require_owned_document
)

from database import (
    UPLOAD_DIR,
    save_document,
    get_document_by_hash
)

import pymupdf
import uuid
import hashlib


app = FastAPI(title="DocuMind AI")


# CORS configuration

app.add_middleware(

    CORSMiddleware,

    allow_origins=["https://docu-mind-ai-c4y8.vercel.app", 
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],

    allow_methods=["*"],

    allow_headers=["*"]

)


# Register APIs

app.include_router(auth_router)

app.include_router(document_router)

app.include_router(
    flashcard_router,
    dependencies=[Depends(get_current_user)]
)

app.include_router(
    quiz_router,
    dependencies=[Depends(get_current_user)]
)

app.include_router(
    mindmap_router,
    dependencies=[Depends(get_current_user)]
)


MAX_FILE_SIZE = 20 * 1024 * 1024

upload_lock = Lock()


# Home API

@app.get("/")
def home():

    return {
        "message": "Welcome to DocuMind AI"
    }


# Document response

def document_response(document, duplicate=False):

    return {

        "message": (
            "PDF already exists in your library"
            if duplicate
            else "PDF uploaded successfully"
        ),

        "document_id": document["id"],

        "filename": document["filename"],

        "total_pages": document["total_pages"],

        "total_chunks": document["total_chunks"],

        "file_size": document["file_size"],

        "uploaded_at": document["uploaded_at"],

        "file_url": (
            f"/documents/{document['id']}/file"
        ),

        "duplicate": duplicate

    }


# Protected PDF upload

@app.post("/upload")
def upload_pdf(

    file: UploadFile = File(...),

    user: dict = Depends(get_current_user)

):

    user_id = user["id"]


    if (
        not file.filename
        or not file.filename.lower().endswith(".pdf")
    ):

        raise HTTPException(

            status_code=400,

            detail="Only PDF files are allowed"

        )


    content = file.file.read(MAX_FILE_SIZE + 1)


    if not content:

        raise HTTPException(

            status_code=400,

            detail="PDF file is empty"

        )


    if len(content) > MAX_FILE_SIZE:

        raise HTTPException(

            status_code=400,

            detail="PDF must be under 20 MB"

        )


    file_hash = hashlib.sha256(
        content
    ).hexdigest()


    with upload_lock:

        # Check duplicates within user's library

        existing_document = get_document_by_hash(

            file_hash,

            user_id

        )


        if existing_document:

            existing_path = (

                UPLOAD_DIR
                / existing_document["stored_filename"]

            )


            if not existing_path.is_file():

                raise HTTPException(

                    status_code=409,

                    detail=(
                        "Saved PDF is missing. "
                        "Remove its library entry and upload again."
                    )

                )


            return document_response(

                existing_document,

                duplicate=True

            )


        all_chunks = []


        # Extract PDF content

        try:

            with pymupdf.open(

                stream=content,

                filetype="pdf"

            ) as doc:

                if doc.needs_pass:

                    raise HTTPException(

                        status_code=400,

                        detail=(
                            "Password-protected PDFs "
                            "are not supported"
                        )

                    )


                total_pages = len(doc)


                for page_number, page in enumerate(

                    doc,

                    start=1

                ):

                    text = page.get_text()

                    chunks = create_chunks(text)


                    for chunk in chunks:

                        all_chunks.append({

                            "page": page_number,

                            "text": chunk

                        })


        except HTTPException:

            raise


        except Exception as error:

            print("PDF extraction error:", error)

            raise HTTPException(

                status_code=400,

                detail="Unable to read PDF"

            )


        if not all_chunks:

            raise HTTPException(

                status_code=400,

                detail="No readable text found in PDF"

            )


        document_id = str(uuid.uuid4())

        stored_filename = f"{document_id}.pdf"

        file_path = UPLOAD_DIR / stored_filename


        # Save PDF and user ownership

        try:

            file_path.write_bytes(content)


            store_chunks(

                document_id,

                all_chunks

            )


            document = save_document(

                document_id=document_id,

                filename=file.filename,

                stored_filename=stored_filename,

                total_pages=total_pages,

                total_chunks=len(all_chunks),

                file_size=len(content),

                file_hash=file_hash,

                user_id=user_id

            )


        except Exception as error:

            print("Document storage error:", error)


            try:

                collection.delete(

                    where={
                        "document_id": document_id
                    }

                )

            except Exception as cleanup_error:

                print(

                    "Vector cleanup error:",

                    cleanup_error

                )


            try:

                file_path.unlink(missing_ok=True)

            except Exception as cleanup_error:

                print(

                    "File cleanup error:",

                    cleanup_error

                )


            raise HTTPException(

                status_code=500,

                detail="Unable to save document"

            )


        return document_response(document)


# Chat history model

class ChatMessage(BaseModel):

    role: Literal["user", "assistant"]

    text: str


# Search request model

class SearchRequest(BaseModel):

    document_id: str

    question: str


# AI Teacher request model

class AskRequest(BaseModel):

    document_id: str

    question: str

    mode: str = "Deep Learning"

    language: str = "English"

    difficulty: str = "Beginner"

    marks: str = "5"

    history: list[ChatMessage] = Field(

        default_factory=list,

        max_length=10

    )


# Retrieve relevant document chunks

def retrieve_sources(document_id, question):

    results = search_chunks(

        document_id,

        question,

        limit=5

    )


    documents = results["documents"][0]

    metadatas = results["metadatas"][0]


    sources = []


    for text, metadata in zip(

        documents,

        metadatas

    ):

        sources.append({

            "text": text,

            "page": metadata["page"]

        })


    return sources


# Protected Search API

@app.post("/search")
def search_document(

    request: SearchRequest,

    user: dict = Depends(get_current_user)

):

    # Verify document ownership

    require_owned_document(

        request.document_id,

        user["id"]

    )


    if not request.question.strip():

        raise HTTPException(

            status_code=400,

            detail="Question cannot be empty"

        )


    sources = retrieve_sources(

        request.document_id,

        request.question

    )


    return {

        "question": request.question,

        "sources": sources

    }


# Protected AI Teacher API

@app.post("/ask")
def ask_question(

    request: AskRequest,

    user: dict = Depends(get_current_user)

):

    # Verify document ownership

    require_owned_document(

        request.document_id,

        user["id"]

    )


    if not request.question.strip():

        raise HTTPException(

            status_code=400,

            detail="Question cannot be empty"

        )


    history = [

        message.model_dump()

        for message in request.history

    ]


    search_question = rewrite_question(

        request.question,

        history

    )


    sources = retrieve_sources(

        request.document_id,

        search_question

    )


    if not sources:

        raise HTTPException(

            status_code=404,

            detail="Document content not found"

        )


    marks_instruction = ""


    if request.mode == "Exam Preparation":

        marks_instruction = (

            f"Answer for {request.marks} marks."

        )


    enhanced_question = f"""

    Question: {request.question}

    Understood question: {search_question}

    Language: {request.language}

    Difficulty: {request.difficulty}

    {marks_instruction}

    """


    try:

        answer = generate_answer(

            enhanced_question,

            sources,

            request.mode,

            history

        )


        if not answer:

            raise ValueError("Empty AI response")


    except Exception as error:

        print("AI generation error:", error)


        raise HTTPException(

            status_code=502,

            detail="AI answer generation failed"

        )


    return {

        "question": request.question,

        "search_question": search_question,

        "answer": answer,

        "mode": request.mode,

        "source_pages": sorted({

            source["page"]

            for source in sources

        }),

        "sources": sources

    }
