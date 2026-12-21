import {
  clearSessionHistory,
  createSession,
  fetchCurrentUser,
  fetchHistory,
  fetchSessions,
  loginUser,
  registerUser,
  sendChatMessage,
} from "./api.js";
import { clearAuthState, loadAuthState, saveAuthState } from "./storage.js";
import { createChatUI } from "./ui.js";
import { validateAuth, validateMessage } from "./validation.js";

const ui = createChatUI();
let authMode = "login";
let authState = loadAuthState();
// Блокирует повторную отправку, пока бот «печатает»
let isSending = false;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Загружаем существующую сессию пользователя или создаём новую + подтягиваем историю из БД
async function enterChat(token, username, savedSessionId = null) {
  let sessionId = savedSessionId;

  if (!sessionId) {
    const sessions = await fetchSessions(token);
    if (sessions.length > 0) {
      sessionId = sessions[0].id;
    } else {
      const created = await createSession(token);
      sessionId = created.id;
    }
  }

  const history = await fetchHistory(token, sessionId);
  authState = { token, username, sessionId };
  saveAuthState(authState);

  ui.showChat(username);
  ui.renderMessages(history.messages);
}

// При загрузке страницы восстанавливаем сессию по JWT из localStorage
async function init() {
  if (!authState?.token) {
    ui.showAuth("login");
    return;
  }

  try {
    const user = await fetchCurrentUser(authState.token);
    await enterChat(authState.token, user.username, authState.sessionId);
  } catch {
    clearAuthState();
    authState = null;
    ui.showAuth("login");
  }
}

async function handleAuthSubmit(event) {
  event.preventDefault();
  const check = validateAuth(ui.authUsername.value, ui.authPassword.value);
  if (!check.ok) {
    ui.showAuthError(check.error);
    return;
  }

  ui.showAuthError("");
  ui.setAuthLoading(true);
  try {
    if (authMode === "register") {
      await registerUser(check.username, check.password);
    }
    const { access_token } = await loginUser(check.username, check.password);
    await enterChat(access_token, check.username);
    ui.authForm.reset();
  } catch (err) {
    ui.showAuthError(err.message || "Ошибка авторизации");
  } finally {
    ui.setAuthLoading(false);
  }
}

// Валидация -> отправка на POST /chat/message -> индикатор печати с блокировкой -> ответ бота
async function handleSend(rawText) {
  if (isSending || !authState) return;

  const check = validateMessage(rawText);
  if (!check.ok) {
    ui.showFormError(check.error);
    return;
  }

  ui.showFormError("");
  ui.inputEl.value = "";
  ui.appendMessage({ sender: "user", text: check.value });

  isSending = true;
  ui.setTyping(true);

  try {
    const [pair] = await Promise.all([
      sendChatMessage(authState.token, authState.sessionId, check.value),
      delay(500),
    ]);
    ui.appendMessage(pair.bot_message);
  } catch (err) {
    if (err.status === 401) {
      logout();
      ui.showAuthError("Сессия истекла. Войдите снова.");
      return;
    }
    ui.showFormError(err.message || "Ошибка при отправке сообщения.");
  } finally {
    isSending = false;
    ui.setTyping(false);
  }
}

function logout() {
  clearAuthState();
  authState = null;
  ui.renderMessages([]);
  ui.showFormError("");
  ui.showAuth("login");
}

ui.authTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    authMode = tab.dataset.mode;
    ui.setAuthMode(authMode);
  });
});

ui.authForm.addEventListener("submit", handleAuthSubmit);

ui.chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleSend(ui.inputEl.value);
});

ui.inputEl.addEventListener("input", () => {
  if (ui.inputEl.classList.contains("is-invalid")) {
    ui.showFormError("");
  }
});

ui.chipsContainer.addEventListener("click", (event) => {
  const btn = event.target.closest(".chip");
  if (!btn || isSending) return;
  handleSend(btn.dataset.text || "");
});

ui.clearBtn.addEventListener("click", async () => {
  if (isSending || !authState) return;
  try {
    await clearSessionHistory(authState.token, authState.sessionId);
    ui.renderMessages([]);
    ui.showFormError("");
    ui.inputEl.focus();
  } catch (err) {
    ui.showFormError(err.message || "Не удалось очистить историю.");
  }
});

ui.logoutBtn.addEventListener("click", () => {
  if (isSending) return;
  logout();
});

init();
