from fastapi import APIRouter, HTTPException

from .schemas import ChatRequest, ChatResponse
from .service import generate_reply

router = APIRouter(
    prefix="/api/chatbot",
    tags=["AI Chatbot"]
)


@router.get("/health")
def chatbot_health():
    return {
        "status": "running",
        "service": "Scheme Sahayak AI"
    }


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    try:
        return generate_reply(request)

    except Exception as error:

        status = getattr(error, "code", None)

        if status == 429:
            raise HTTPException(
                status_code=429,
                detail="AI usage limit reached. Try again later."
            ) from None

        raise HTTPException(
            status_code=503,
            detail="AI assistant temporarily unavailable."
        ) from None
