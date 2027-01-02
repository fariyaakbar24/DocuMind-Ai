from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field, ValidationError
from google.genai import errors

from vector_db import search_chunks
from quiz_service import generate_quiz
from auth_service import get_current_user
from document_routes import require_owned_document


router = APIRouter(tags=["Quizzes"])


class QuizRequest(BaseModel):
    document_id: str
    topic: str = "Important concepts"
    count: int = Field(default=10, ge=1, le=30)
    difficulty: str = "Beginner"
    language: str = "English"


@router.post("/quiz")
def create_quiz(
    request: QuizRequest,
    user: dict = Depends(get_current_user)
):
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

    except errors.APIError as error:

        print("Quiz Gemini API error:", error.code, flush=True)

        if error.code == 429:
            raise HTTPException(
                status_code=429,
                detail="AI usage limit reached. Please try again later."
            )

        if error.code in (500, 502, 503, 504):
            raise HTTPException(
                status_code=503,
                detail="AI service is temporarily busy. Please try again."
            )

        raise HTTPException(
            status_code=502,
            detail="AI provider request failed."
        )

    except ValidationError:

        raise HTTPException(
            status_code=502,
            detail="AI returned an invalid quiz. Please generate again."
        )

    except ValueError as error:

        print("Quiz validation error:", error, flush=True)

        raise HTTPException(
            status_code=422,
            detail="Unable to generate valid questions from this content."
        )

    except Exception as error:

        print("Quiz generation error:", error, flush=True)

        raise HTTPException(
            status_code=500,
            detail="Unable to generate quiz."
        )
