import os
import json
import re
from pathlib import Path

from dotenv import load_dotenv
from google import genai
from google.genai import types

from .prompts import SYSTEM_PROMPT
from .retriever import retrieve_context
from .schemas import ChatRequest, ChatResponse

load_dotenv(Path(__file__).with_name(".env"))

MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.1-flash-lite"
)


def contains_sensitive_data(text: str) -> bool:

    normalized = re.sub(r"[\s-]", "", text)

    patterns = [
        r"\d{12,}",
        r"AIza[A-Za-z0-9_-]{30,}",
    ]

    return any(
        re.search(pattern, normalized)
        for pattern in patterns
    )


def generate_reply(request: ChatRequest) -> ChatResponse:

    messages = [request.message] + [
        item.content for item in request.history
    ]

    if any(contains_sensitive_data(text) for text in messages):
        return ChatResponse(
            answer=(
                "For your privacy, please remove sensitive "
                "identification numbers or credentials "
                "and try again."
            ),
            model=MODEL,
            success=False
        )

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise RuntimeError("AI service is not configured.")

    retrieval_query = " ".join(messages)
    context = retrieve_context(retrieval_query)

    history = [
        item.model_dump()
        for item in request.history[-6:]
    ]

    prompt = json.dumps({
        "knowledge_context": json.loads(context),
        "conversation_history": history,
        "current_question": request.message
    }, ensure_ascii=False)

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=30000,
            retry_options=types.HttpRetryOptions(attempts=1)
        )
    )

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                temperature=0.2,
                max_output_tokens=2048
            )
        )

        answer = response.text

        if not answer or not answer.strip():
            raise RuntimeError("Empty AI response.")

        return ChatResponse(
            answer=answer.strip(),
            model=MODEL,
            success=True
        )

    finally:
        client.close()
