from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.chat import ChatTurnIn, ChatTurnOut
from app.services.chat_agent import process_turn

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/turn", response_model=ChatTurnOut)
def chat_turn(payload: ChatTurnIn, db: Session = Depends(get_db)) -> ChatTurnOut:
    """No auth required — the chatbot is usable by guests (QR table
    ordering) as well as signed-in customers, same as the mock it replaces."""
    next_state, messages = process_turn(db, payload.state, payload.user_text)
    return ChatTurnOut(state=next_state, messages=messages)
