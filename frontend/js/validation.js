// Валидация полей авторизации и текста сообщения до отправки на сервер
const MAX_MESSAGE_LENGTH = 1000;

export function validateAuth(username, password) {
  const cleanUser = username.trim();
  if (cleanUser.length < 3) {
    return { ok: false, error: "Имя пользователя должно быть от 3 символов." };
  }
  if (!password.trim() || password.length < 6) {
    return { ok: false, error: "Пароль должен содержать минимум 6 символов." };
  }
  return { ok: true, username: cleanUser, password, error: "" };
}

export function validateMessage(rawText) {
  const value = rawText.trim();
  if (!value) {
    return { ok: false, value: "", error: "Введите текст сообщения." };
  }
  if (value.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, value: "", error: `Максимум ${MAX_MESSAGE_LENGTH} символов.` };
  }
  return { ok: true, value, error: "" };
}
