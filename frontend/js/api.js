// Клиент FastAPI: все запросы выполняются через fetch + async/await с проверкой статусов
const API_BASE = "";

async function request(path, { method = "GET", token = null, body = null } = {}) {
  const headers = {};
  if (body !== null) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : null,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail[0]?.msg || "Ошибка валидации"
      : data.detail || `Ошибка сервера (${response.status})`;
    const error = new Error(detail);
    error.status = response.status;
    throw error;
  }

  return data;
}

export function registerUser(username, password) {
  return request("/auth/register", { method: "POST", body: { username, password } });
}

export function loginUser(username, password) {
  return request("/auth/login", { method: "POST", body: { username, password } });
}

export function fetchCurrentUser(token) {
  return request("/auth/me", { token });
}

export function fetchSessions(token) {
  return request("/chat/sessions", { token });
}

export function createSession(token) {
  return request("/chat/session", { method: "POST", token });
}

export function fetchHistory(token, sessionId) {
  return request(`/chat/history/${sessionId}`, { token });
}

export function sendChatMessage(token, sessionId, text) {
  return request("/chat/message", {
    method: "POST",
    token,
    body: { session_id: sessionId, text },
  });
}

export function clearSessionHistory(token, sessionId) {
  return request(`/chat/history/${sessionId}`, { method: "DELETE", token });
}
