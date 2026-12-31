
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from vector_db import search_chunks
from flashcard_service import generate_flashcards
from auth_service import get_current_user
from document_routes import require_owned_document


router = APIRouter(
    tags=["Flashcards"]
)


class FlashcardRequest(BaseModel):

    document_id: str

    topic: str = "Important concepts"

    count: int = Field(
        default=10,
        ge=1,
        le=30
    )

    difficulty: str = "Beginner"

    language: str = "English"


@router.post("/flashcards")
def create_flashcards(

    request: FlashcardRequest,

    user: dict = Depends(get_current_user)

):

    # Check document ownership

    require_owned_document(
        request.document_id,
        user["id"]
    )


    if not request.topic.strip():

        raise HTTPException(
            status_code=400,
            detail="Topic cannot be empty"
        )


    try:

        results = search_chunks(

            request.document_id,

            request.topic,

            limit=15

        )


        sources = [

            {
                "text": text,
                "page": metadata["page"]
            }

            for text, metadata in zip(

                results["documents"][0],

                results["metadatas"][0]

            )

        ]


        if not sources:

            raise HTTPException(
                status_code=404,
                detail="Document content not found"
            )


        flashcards = generate_flashcards(

            sources=sources,

            topic=request.topic,

            count=request.count,

            difficulty=request.difficulty,

            language=request.language

        )


        return {

            "topic": request.topic,

            "total_flashcards": len(flashcards),

            "flashcards": flashcards

        }


    except HTTPException:

        raise


    except Exception as error:

        print("Flashcard generation error:", error)

        raise HTTPException(

            status_code=500,

            detail="Unable to generate flashcards"

        )
