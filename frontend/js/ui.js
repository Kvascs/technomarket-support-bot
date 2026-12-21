export function formatTime(isoString) {
  if (!isoString) {
    return new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }
  const hasZone = /[zZ]|[+-]\d{2}:\d{2}$/.test(isoString);
  const date = new Date(hasZone ? isoString : `${isoString}Z`);
  return date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function createChatUI() {
  const statusLabel = document.getElementById("status-label");
  const chatActions = document.getElementById("chat-actions");
  const authView = document.getElementById("auth-view");
  const chatView = document.getElementById("chat-view");

  const authTabs = document.querySelectorAll(".auth-tab");
  const authForm = document.getElementById("auth-form");
  const authUsername = document.getElementById("auth-username");
  const authPassword = document.getElementById("auth-password");
  const authError = document.getElementById("auth-error");
  const authSubmit = document.getElementById("auth-submit");

  const messagesEl = document.getElementById("messages");
  const typingEl = document.getElementById("typing");
  const chatForm = document.getElementById("chat-form");
  const inputEl = document.getElementById("message-input");
  const sendBtn = document.getElementById("send-btn");
  const clearBtn = document.getElementById("clear-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const formError = document.getElementById("form-error");
  const chipsContainer = document.getElementById("quick-replies");

  function showAuth(mode = "login") {
    authView.hidden = false;
    chatView.hidden = true;
    chatActions.hidden = true;
    statusLabel.textContent = "Бот онлайн";
    setAuthMode(mode);
  }

  function showChat(username) {
    authView.hidden = true;
    chatView.hidden = false;
    chatActions.hidden = false;
    statusLabel.textContent = `Онлайн · ${username}`;
    inputEl.focus();
  }

  function setAuthMode(mode) {
    authTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
    authSubmit.textContent = mode === "register" ? "Зарегистрироваться" : "Войти";
    authError.textContent = "";
  }

  function setAuthLoading(isLoading) {
    authSubmit.disabled = isLoading;
    authUsername.disabled = isLoading;
    authPassword.disabled = isLoading;
  }

  function showAuthError(message) {
    authError.textContent = message;
  }

  // Добавляем сообщение через textContent (защита от XSS) и прокручиваем ленту вниз
  function appendMessage({ sender, text, created_at }) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${sender}`;

    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;

    const timeEl = document.createElement("span");
    timeEl.className = "msg-time";
    timeEl.textContent = formatTime(created_at);

    wrapper.append(bubble, timeEl);
    messagesEl.append(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderMessages(messages) {
    messagesEl.innerHTML = "";
    for (const msg of messages) {
      appendMessage(msg);
    }
  }

  // Показываем/скрываем «Бот печатает...» и блокируем элементы управления на время ответа
  function setTyping(isTyping) {
    typingEl.classList.toggle("visible", isTyping);
    typingEl.setAttribute("aria-hidden", String(!isTyping));
    inputEl.disabled = isTyping;
    sendBtn.disabled = isTyping;
    clearBtn.disabled = isTyping;
    logoutBtn.disabled = isTyping;

    chipsContainer.querySelectorAll(".chip").forEach((btn) => {
      btn.disabled = isTyping;
    });

    if (!isTyping) {
      inputEl.focus();
    }
  }

  function showFormError(message) {
    formError.textContent = message;
    inputEl.classList.toggle("is-invalid", Boolean(message));
  }

  return {
    authTabs,
    authForm,
    authUsername,
    authPassword,
    chatForm,
    inputEl,
    clearBtn,
    logoutBtn,
    chipsContainer,
    showAuth,
    showChat,
    setAuthMode,
    setAuthLoading,
    showAuthError,
    appendMessage,
    renderMessages,
    setTyping,
    showFormError,
  };
}
