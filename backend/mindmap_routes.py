
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from vector_db import search_chunks
from mindmap_service import generate_mindmap
from auth_service import get_current_user
from document_routes import require_owned_document


router = APIRouter(
    tags=["Mind Maps"]
)


class MindMapRequest(BaseModel):

    document_id: str

    topic: str = Field(

        default="Important concepts",

        min_length=1,

        max_length=300

    )

    language: str = "English"


@router.post("/mindmap")
def create_mindmap(

    request: MindMapRequest,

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

            limit=25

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


        mindmap = generate_mindmap(

            sources=sources,

            topic=request.topic,

            language=request.language

        )


        return {

            "document_id": request.document_id,

            "topic": request.topic,

            "language": request.language,

            "title": mindmap["title"],

            "total_nodes": len(mindmap["nodes"]),

            "nodes": mindmap["nodes"]

        }


    except HTTPException:

        raise


    except Exception as error:

        print("Mind map generation error:", error)

        raise HTTPException(

            status_code=500,

            detail="Unable to generate mind map"

        )
