import { createHmac } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const sheetsUrl = process.env.SHEETS_WEB_APP_URL?.trim();
const sheetsSecret = process.env.SHEETS_SHARED_SECRET?.trim();

if (!/^\d+:[\w-]+$/.test(token ?? "") ||
    !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(sheetsUrl ?? "") ||
    (sheetsSecret?.length ?? 0) < 32) {
  console.error("Укажите TELEGRAM_BOT_TOKEN, SHEETS_WEB_APP_URL и SHEETS_SHARED_SECRET в bot/.env.");
  process.exit(1);
}

const shutdown = new AbortController();
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => shutdown.abort());
}

const help = "Я сохраняю тестовый email и дату добавления в демонстрационную Google Таблицу, доступную по ссылке. Отправьте вымышленный адрес, например demo@example.com.";
const invalidEmail = "Проверьте формат и отправьте один email, например demo@example.com.";
const demoOnly = "Для демонстрации подойдут только вымышленные адреса на example.com, example.org или example.net.";
const saveFailed = "Сейчас не удалось подтвердить запись в таблицу. Загляните в таблицу или попробуйте позже.";

function requestSignal(milliseconds) {
  return AbortSignal.any([shutdown.signal, AbortSignal.timeout(milliseconds)]);
}

async function telegram(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: requestSignal(40_000),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) {
    const error = new Error(`Telegram ${method}: HTTP ${response.status}`);
    error.status = response.status;
    error.retryAfter = result.parameters?.retry_after;
    throw error;
  }
  return result.result;
}

function validEmail(value) {
  const parts = value.split("@");
  return parts.length === 2 && value.length <= 254 && parts[0].length <= 64 &&
    /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*$/i.test(parts[0]) &&
    /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(parts[1]);
}

async function appendEmail(email, updateId) {
  const eventId = createHmac("sha256", sheetsSecret).update(`${token.split(":")[0]}:${updateId}`).digest("hex");
  const response = await fetch(sheetsUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ secret: sheetsSecret, email, eventId }),
    signal: requestSignal(15_000),
  });
  if (!response.ok || (await response.json()).ok !== true) {
    throw new Error("Apps Script did not confirm the write");
  }
}

async function replyFor(update) {
  const message = update.message;
  const text = message?.text?.trim();
  if (message?.chat?.type !== "private") return;
  if (text && /^\/start(?:@\w+)?(?:\s|$)/i.test(text)) return help;
  if (!text || !validEmail(text)) return invalidEmail;
  if (!/@example\.(?:com|org|net)$/i.test(text)) return demoOnly;

  try {
    await appendEmail(text, update.update_id);
    return "Готово! Тестовый email сохранён в таблице.";
  } catch {
    if (!shutdown.signal.aborted) console.error("Google Sheets не подтвердила запись.");
    return saveFailed;
  }
}

let offset;
console.log("NovaSkill email bot запущен.");

while (!shutdown.signal.aborted) {
  try {
    const updates = await telegram("getUpdates", { offset, timeout: 25, allowed_updates: ["message"] });
    for (const update of updates) {
      const text = await replyFor(update);
      if (text && !shutdown.signal.aborted) {
        try {
          await telegram("sendMessage", { chat_id: update.message.chat.id, text });
        } catch (error) {
          if (error.status !== 400 && error.status !== 403) throw error;
        }
      }
      if (shutdown.signal.aborted) break;
      offset = update.update_id + 1;
    }
  } catch (error) {
    if (shutdown.signal.aborted) break;
    if (error.status === 401 || error.status === 404) {
      console.error("Telegram отклонил токен бота.");
      process.exitCode = 1;
      break;
    }
    console.error("Связь с Telegram прервалась. Повторяем подключение.");
    const retrySeconds = Number(error.retryAfter) || 3;
    await sleep(retrySeconds * 1000, undefined, { signal: shutdown.signal }).catch(() => {});
  }
}
