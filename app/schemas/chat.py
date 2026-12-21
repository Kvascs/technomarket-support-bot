from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    created_at: datetime


class MessageCreate(BaseModel):
    session_id: int = Field(..., gt=0)
    text: str = Field(..., min_length=1, max_length=1000)

    # Отсекаем сообщения, состоящие только из пробелов
    @field_validator("text")
    @classmethod
    def check_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Текст сообщения не может быть пустым")
        return cleaned


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    sender: str
    text: str
    created_at: datetime


class MessagePairOut(BaseModel):
    user_message: MessageOut
    bot_message: MessageOut


class HistoryOut(BaseModel):
    session_id: int
    messages: list[MessageOut]
