from urllib.parse import quote
from pdf_storage import get_pdf, pdf_exists, delete_pdf, stream_pdf

from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Depends
)

from fastapi.responses import StreamingResponse

from database import (
    get_all_documents,
    get_document,
    search_documents,
    delete_document,
    get_library_stats,
    UPLOAD_DIR
)

from auth_service import get_current_user

from vector_db import collection


router = APIRouter(

    prefix="/documents",

    tags=["Document Library"]

)


# Check document ownership

def require_owned_document(document_id, user_id):

    document = get_document(
        document_id,
        user_id
    )

    if not document:

        raise HTTPException(

            status_code=404,

            detail="Document not found"

        )

    return document


# Get current user's documents

@router.get("")
def list_documents(

    user: dict = Depends(get_current_user)

):

    documents = get_all_documents(
        user["id"]
    )

    return {

        "total_documents": len(documents),

        "documents": documents

    }


# Get personal library statistics

@router.get("/stats")
def library_statistics(

    user: dict = Depends(get_current_user)

):

    return get_library_stats(
        user["id"]
    )


# Search personal documents

@router.get("/search")
def find_documents(

    query: str = Query(
        default="",
        max_length=200
    ),

    user: dict = Depends(get_current_user)

):

    documents = search_documents(

        query.strip(),

        user["id"]

    )

    return {

        "query": query,

        "total_results": len(documents),

        "documents": documents

    }


# Get document details

@router.get("/{document_id}")
def document_details(

    document_id: str,

    user: dict = Depends(get_current_user)

):

    return require_owned_document(

        document_id,

        user["id"]

    )


# Open user's saved PDF

@router.get("/{document_id}/file")
def open_document(
    document_id: str,
    user: dict = Depends(get_current_user)
):

    document = require_owned_document(
        document_id,
        user["id"]
    )

    if not pdf_exists(document_id):
        raise HTTPException(
            status_code=404,
            detail="PDF file not found"
        )

    pdf = get_pdf(document_id)

    try:
        file_size = pdf.length
    finally:
        pdf.close()

    filename = quote(document["filename"], safe="")

    return StreamingResponse(
        stream_pdf(document_id),
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                "inline; filename*=UTF-8''" + filename,
            "Content-Length": str(file_size),
            "Cache-Control": "private, no-store"
        }
    )


# Delete user's document

@router.delete("/{document_id}")
def remove_document(

    document_id: str,

    user: dict = Depends(get_current_user)

):

    document = require_owned_document(

        document_id,

        user["id"]

    )




    try:

        # Delete document embeddings

        collection.delete(

            where={
                "document_id": document_id
            }

        )


        # Delete original PDF

        delete_pdf(document_id)


        # Delete document metadata

        delete_document(

            document_id,

            user["id"]

        )


        return {

            "message": "Document deleted successfully",

            "document_id": document_id,

            "filename": document["filename"]

        }


    except Exception as error:

        print("Document deletion error:", error)


        raise HTTPException(

            status_code=500,

            detail=(
                "Unable to completely delete document. "
                "Please retry."
            )

        )
