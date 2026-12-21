from httpx import AsyncClient


async def test_register_and_auth_me(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    resp = await client.get("/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    assert resp.json()["username"] == "alice"


async def test_create_session(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    resp = await client.post("/chat/session", headers=auth_headers)
    assert resp.status_code == 201
    data = resp.json()
    assert data["id"] > 0
    assert data["user_id"] > 0


async def test_send_message_and_get_history(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    session_id = (await client.post("/chat/session", headers=auth_headers)).json()["id"]

    msg_resp = await client.post(
        "/chat/message",
        json={"session_id": session_id, "text": "Сколько стоит доставка?"},
        headers=auth_headers,
    )
    assert msg_resp.status_code == 201
    pair = msg_resp.json()
    assert pair["user_message"]["sender"] == "user"
    assert pair["bot_message"]["sender"] == "bot"
    assert "Доставка" in pair["bot_message"]["text"]

    hist_resp = await client.get(f"/chat/history/{session_id}", headers=auth_headers)
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()["messages"]) == 2


async def test_default_bot_reply(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    session_id = (await client.post("/chat/session", headers=auth_headers)).json()["id"]
    resp = await client.post(
        "/chat/message",
        json={"session_id": session_id, "text": "абракадабра 123"},
        headers=auth_headers,
    )
    assert resp.status_code == 201
    assert "Не совсем понял" in resp.json()["bot_message"]["text"]


async def test_clear_history(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    session_id = (await client.post("/chat/session", headers=auth_headers)).json()["id"]
    await client.post("/chat/message", json={"session_id": session_id, "text": "Привет"}, headers=auth_headers)

    del_resp = await client.delete(f"/chat/history/{session_id}", headers=auth_headers)
    assert del_resp.status_code == 204

    hist_resp = await client.get(f"/chat/history/{session_id}", headers=auth_headers)
    assert hist_resp.json()["messages"] == []


async def test_foreign_session_forbidden(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    session_id = (await client.post("/chat/session", headers=auth_headers)).json()["id"]

    await client.post("/auth/register", json={"username": "bob", "password": "secret123"})
    bob_token = (
        await client.post("/auth/login", json={"username": "bob", "password": "secret123"})
    ).json()["access_token"]
    bob_headers = {"Authorization": f"Bearer {bob_token}"}

    resp = await client.get(f"/chat/history/{session_id}", headers=bob_headers)
    assert resp.status_code == 403


async def test_unauthorized_access_rejected(client: AsyncClient) -> None:
    resp = await client.post("/chat/session")
    assert resp.status_code == 401


async def test_empty_message_validation_error(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    session_id = (await client.post("/chat/session", headers=auth_headers)).json()["id"]
    resp = await client.post(
        "/chat/message",
        json={"session_id": session_id, "text": "   "},
        headers=auth_headers,
    )
    assert resp.status_code == 422


async def test_missing_session_returns_404(client: AsyncClient, auth_headers: dict[str, str]) -> None:
    resp = await client.get("/chat/history/9999", headers=auth_headers)
    assert resp.status_code == 404
