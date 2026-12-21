# ТехноМаркет — Чат-бот поддержки (Full-Stack)

Единое веб-приложение чат-бота поддержки интернет-магазина:
- **Backend:** FastAPI, SQLAlchemy 2.0 (async + aiosqlite), Alembic, Pydantic v2, bcrypt, PyJWT (HS256), middleware-логирование (`logs/app.log`), автотесты Pytest.
- **Frontend:** HTML5, CSS3 (переменные `:root`, псевдоклассы/псевдоэлементы, адаптив), модульный JavaScript (`type="module"`, `fetch`, `async/await`, `localStorage`, валидация).

## Установка и запуск

```bash
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
# source .venv/bin/activate

pip install -r requirements.txt
```

Применение миграций базы данных:

```bash
alembic upgrade head
```

Запуск приложения (API + Frontend на одном порту):

```bash
uvicorn app.main:app --reload
```

После запуска доступны:
- Веб-интерфейс чата: `http://127.0.0.1:8000/`
- Документация Swagger UI: `http://127.0.0.1:8000/docs`

## Запуск автотестов

```bash
pytest -v
```

Тесты используют изолированную временную SQLite-базу в `tmp_path` (`tests/conftest.py`) и не затрагивают рабочую `chat.db`.

## Примеры запросов к API

```bash
# Регистрация
curl -X POST http://127.0.0.1:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "user1", "password": "password123"}'

# Вход (получение JWT)
curl -X POST http://127.0.0.1:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "user1", "password": "password123"}'

# Создание сессии
curl -X POST http://127.0.0.1:8000/chat/session \
  -H "Authorization: Bearer <TOKEN>"

# Отправка сообщения
curl -X POST http://127.0.0.1:8000/chat/message \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"session_id": 1, "text": "Как работает доставка?"}'

# Получение истории
curl http://127.0.0.1:8000/chat/history/1 \
  -H "Authorization: Bearer <TOKEN>"
```
