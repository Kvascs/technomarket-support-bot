from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import FRONTEND_DIR
from app.logging_config import setup_logging
from app.middleware import RequestLoggingMiddleware
from app.routers import auth, chat

# Инициализация логирования (консоль + logs/app.log)
setup_logging()

app = FastAPI(
    title="ТехноМаркет — Чат-бот поддержки API",
    version="1.0.0",
    description="Единый Full-Stack проект: FastAPI + JWT + SQLAlchemy + Alembic + модульный Frontend JS.",
)

app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(chat.router)


@app.get("/health", tags=["Service"], summary="Проверка состояния сервиса")
async def health() -> dict[str, str]:
    return {"status": "ok"}


# Раздаём фронтенд прямо с того же сервера (http://127.0.0.1:8000/)
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
