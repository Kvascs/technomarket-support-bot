from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.chat import Message, Session
from app.models.user import User
from app.schemas.chat import HistoryOut, MessageCreate, MessageOut, MessagePairOut, SessionOut
from app.services.bot import generate_reply
from app.services.security import get_current_user

router = APIRouter(prefix="/chat", tags=["Chat"])


# Общая проверка: сессия должна существовать и принадлежать текущему пользователю
async def _get_owned_session(session_id: int, user: User, db: AsyncSession) -> Session:
    result = await db.execute(select(Session).where(Session.id == session_id))
    chat_session = result.scalar_one_or_none()
    if chat_session is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Сессия не найдена")
    if chat_session.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Нет доступа к этой сессии")
    return chat_session


@router.post("/session", response_model=SessionOut, status_code=status.HTTP_201_CREATED, summary="Создать новую сессию")
async def create_session(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> Session:
    chat_session = Session(user_id=current_user.id)
    db.add(chat_session)
    await db.commit()
    await db.refresh(chat_session)
    return chat_session


@router.get("/sessions", response_model=list[SessionOut], summary="Список сессий текущего пользователя")
async def list_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[Session]:
    result = await db.execute(
        select(Session).where(Session.user_id == current_user.id).order_by(Session.id.desc())
    )
    return list(result.scalars().all())


@router.post("/message", response_model=MessagePairOut, status_code=status.HTTP_201_CREATED, summary="Отправить сообщение боту")
async def send_message(
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> MessagePairOut:
    await _get_owned_session(payload.session_id, current_user, db)

    # Сохраняем оба сообщения (пользователя и бота) в одной транзакции
    user_msg = Message(session_id=payload.session_id, sender="user", text=payload.text)
    bot_msg = Message(session_id=payload.session_id, sender="bot", text=generate_reply(payload.text))
    db.add_all([user_msg, bot_msg])
    await db.commit()
    await db.refresh(user_msg)
    await db.refresh(bot_msg)

    return MessagePairOut(
        user_message=MessageOut.model_validate(user_msg),
        bot_message=MessageOut.model_validate(bot_msg),
    )


@router.get("/history/{session_id}", response_model=HistoryOut, summary="Получить историю сообщений сессии")
async def get_history(
    session_id: int = Path(..., gt=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> HistoryOut:
    await _get_owned_session(session_id, current_user, db)
    result = await db.execute(
        select(Message).where(Message.session_id == session_id).order_by(Message.id.asc())
    )
    messages = [MessageOut.model_validate(m) for m in result.scalars().all()]
    return HistoryOut(session_id=session_id, messages=messages)


@router.delete("/history/{session_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Очистить историю сессии")
async def clear_history(
    session_id: int = Path(..., gt=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await _get_owned_session(session_id, current_user, db)
    await db.execute(delete(Message).where(Message.session_id == session_id))
    await db.commit()
