const RESULTS_TAB = "Задание №1";
const EMAIL_TAB = "Задача 2";

function setupWorkbook() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  if (!book) throw new Error("Откройте Apps Script из Google Таблицы.");

  const properties = PropertiesService.getScriptProperties();
  properties.setProperty("SPREADSHEET_ID", book.getId());

  let report = book.getSheetByName(RESULTS_TAB);
  if (!report) {
    const first = book.getSheets()[0];
    report = book.getSheets().length === 1 && first.getName() !== EMAIL_TAB && first.getLastRow() === 0
      ? first.setName(RESULTS_TAB)
      : book.insertSheet(RESULTS_TAB);
  }
  const emails = book.getSheetByName(EMAIL_TAB) || book.insertSheet(EMAIL_TAB);

  if (report.getLastRow() === 0) {
    report.getRange("A1:B6").setValues([
      ["NovaSkill", "Интерактивный отчёт"],
      ["Дашборд", "https://meyvren.github.io/novaskill/"],
      ["Исходный код", "https://github.com/meyvren/novaskill"],
      ["Вывод", "Стоит поэтапно перейти на собственный отдел, начав с вечерних смен, когда приходит 64% контактов. Для ежедневного покрытия при 5/2 нужны 10 сотрудников, с резервом — 12. В пилоте сравните скорость первого касания и оплаты, а на дни запуска предусмотрите дополнительную смену."],
      ["Фактическое время", "Около 20 минут на разработку, публикацию и проверку дашборда."],
      ["AI-инструменты", "OpenAI Codex"],
    ]);
    styleHeader_(report, "A1:B1");
    report.getRange("A2:A6").setFontWeight("bold");
    report.getRange("B2:B6").setWrap(true);
    report.setColumnWidth(1, 180);
    report.setColumnWidth(2, 490);
    report.autoResizeRows(2, 5);
  }

  if (emails.getLastRow() === 0) {
    emails.getRange("A1:C1").setValues([["Email", "Дата и время добавления", "ID записи"]]);
    styleHeader_(emails, "A1:B1");
    emails.getRange("A:A").setNumberFormat("@");
    emails.getRange("B2:B").setNumberFormat("dd.MM.yyyy HH:mm:ss");
    emails.getRange("C:C").setNumberFormat("@");
    emails.setColumnWidth(1, 260);
    emails.setColumnWidth(2, 220);
    emails.hideColumns(3);
  }
}

function styleHeader_(sheet, range) {
  sheet.getRange(range).setFontWeight("bold").setBackground("#172f25").setFontColor("#ffffff");
  sheet.setFrozenRows(1);
}

function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(event.postData.contents);
    const properties = PropertiesService.getScriptProperties();
    const secret = properties.getProperty("SHEETS_SHARED_SECRET");
    if (!secret || data.secret !== secret) return json_({ ok: false });
    if (!isEmail_(data.email) || !isDemoAddress_(data.email) ||
        typeof data.eventId !== "string" || !/^[a-f\d]{64}$/.test(data.eventId)) {
      return json_({ ok: false });
    }

    lock.waitLock(5000);
    appendEmail_(properties, data.email, data.eventId);
    return json_({ ok: true });
  } catch {
    return json_({ ok: false });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function isEmail_(address) {
  if (typeof address !== "string" || address.length > 254) return false;
  const [local, domain, extra] = address.split("@");
  return Boolean(domain && extra === undefined && local.length <= 64 &&
    /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*$/i.test(local) &&
    /^(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(domain));
}

function isDemoAddress_(email) {
  return /@example\.(?:com|org|net)$/i.test(email);
}

function appendEmail_(properties, address, eventId) {
  const book = SpreadsheetApp.openById(properties.getProperty("SPREADSHEET_ID"));
  const sheet = book.getSheetByName(EMAIL_TAB);
  const lastRow = sheet.getLastRow();
  const alreadySaved = lastRow > 1 && sheet.getRange(2, 3, lastRow - 1, 1)
    .createTextFinder(eventId).matchEntireCell(true).findNext();
  if (alreadySaved) return;

  const email = /^[=+\-]/.test(address) ? "'" + address : address;
  sheet.appendRow([email, new Date(), eventId]);
  SpreadsheetApp.flush();
}

function startTelegramBot() {
  const properties = PropertiesService.getScriptProperties();
  const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
  if (!/^\d+:[\w-]+$/.test(token || "")) throw new Error("Добавьте TELEGRAM_BOT_TOKEN в свойства проекта Apps Script.");
  const bot = telegramRequest_(token, "getMe", {}).result;
  const webhook = telegramRequest_(token, "getWebhookInfo", {}).result;
  if (webhook.url) throw new Error("У этого бота уже настроен webhook. Используйте токен нового бота.");

  setupWorkbook();
  if (!ScriptApp.getProjectTriggers().some((trigger) => trigger.getHandlerFunction() === "pollTelegram")) {
    ScriptApp.newTrigger("pollTelegram").timeBased().everyMinutes(1).create();
  }
  console.log("Бот запущен: @" + bot.username);
}

function pollTelegram() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(100)) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const token = properties.getProperty("TELEGRAM_BOT_TOKEN");
    if (!token) throw new Error("Укажите токен в свойствах проекта Apps Script.");
    const checkpoint = JSON.parse(properties.getProperty("TELEGRAM_CHECKPOINT") || "null");
    const useOffset = checkpoint && checkpoint.botId === token.split(":")[0] &&
      Date.now() - checkpoint.time < 6 * 24 * 60 * 60 * 1000;
    const updates = telegramRequest_(token, "getUpdates", {
      offset: useOffset ? checkpoint.offset : undefined,
      timeout: 1,
      limit: 25,
      allowed_updates: ["message"],
    }).result;

    for (const update of updates) {
      const message = update.message;
      if (message && message.chat.type === "private") {
        const reply = telegramReply_(properties, token, update);
        telegramRequest_(token, "sendMessage", { chat_id: message.chat.id, text: reply }, [400, 403]);
      }
      properties.setProperty("TELEGRAM_CHECKPOINT", JSON.stringify({
        botId: token.split(":")[0],
        offset: update.update_id + 1,
        time: Date.now(),
      }));
    }
  } finally {
    lock.releaseLock();
  }
}

function telegramReply_(properties, token, update) {
  const text = (update.message.text || "").trim();
  if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
    return "Я сохраняю тестовый email и дату добавления в демонстрационную Google Таблицу, доступную по ссылке. Отправьте вымышленный адрес, например demo@example.com.";
  }
  if (!isEmail_(text)) return "Проверьте формат и отправьте один email, например demo@example.com.";
  if (!isDemoAddress_(text)) return "Для демонстрации подойдут только вымышленные адреса на example.com, example.org или example.net.";

  const eventId = Utilities.computeHmacSha256Signature(String(update.update_id), token)
    .map((byte) => (byte & 255).toString(16).padStart(2, "0")).join("");
  try {
    appendEmail_(properties, text, eventId);
    return "Готово! Тестовый email сохранён в таблице.";
  } catch {
    return "Сейчас не удалось подтвердить запись в таблицу. Загляните в таблицу или попробуйте позже.";
  }
}

function telegramRequest_(token, method, data, ignoredStatuses = []) {
  let response;
  let result;
  try {
    response = UrlFetchApp.fetch("https://api.telegram.org/bot" + token + "/" + method, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(data),
      muteHttpExceptions: true,
    });
    result = JSON.parse(response.getContentText());
  } catch {
    throw new Error("Telegram API недоступен.");
  }
  if (!result.ok && !ignoredStatuses.includes(response.getResponseCode())) {
    throw new Error("Telegram не выполнил " + method + " (HTTP " + response.getResponseCode() + ").");
  }
  return result;
}

function json_(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
