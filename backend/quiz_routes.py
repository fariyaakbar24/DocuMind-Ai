
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from vector_db import search_chunks
from quiz_service import generate_quiz
from auth_service import get_current_user
from document_routes import require_owned_document


router = APIRouter(
    tags=["Quizzes"]
)


class QuizRequest(BaseModel):

    document_id: str

    topic: str = "Important concepts"

    count: int = Field(
        default=10,
        ge=1,
        le=30
    )

    difficulty: str = "Beginner"

    language: str = "English"


@router.post("/quiz")
def create_quiz(

    request: QuizRequest,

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

            limit=20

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


        questions = generate_quiz(

            sources=sources,

            topic=request.topic,

            count=request.count,

            difficulty=request.difficulty,

            language=request.language

        )


        return {

            "topic": request.topic,

            "difficulty": request.difficulty,

            "language": request.language,

            "total_questions": len(questions),

            "questions": questions

        }


    except HTTPException:

        raise


    except Exception as error:

        print("Quiz generation error:", error)

        raise HTTPException(

            status_code=500,

            detail="Unable to generate quiz"

        )
