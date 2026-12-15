from typing import Literal
from pydantic import BaseModel, Field, ConfigDict


class ChatMessage(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    message: str = Field(min_length=1, max_length=2000)

    history: list[ChatMessage] = Field(
        default_factory=list,
        max_length=10
    )


class ChatResponse(BaseModel):
    answer: str
    model: str
    success: bool = True
