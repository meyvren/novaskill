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
    if (typeof data.email !== "string" ||
        !/^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@example\.(?:com|org|net)$/i.test(data.email) ||
        data.email.split("@")[0].length > 64 ||
        typeof data.eventId !== "string" || !/^[a-f\d]{64}$/.test(data.eventId)) {
      return json_({ ok: false });
    }

    lock.waitLock(5000);
    const book = SpreadsheetApp.openById(properties.getProperty("SPREADSHEET_ID"));
    const sheet = book.getSheetByName(EMAIL_TAB);
    const lastRow = sheet.getLastRow();
    const alreadySaved = lastRow > 1 && sheet.getRange(2, 3, lastRow - 1, 1)
      .createTextFinder(data.eventId).matchEntireCell(true).findNext();

    if (!alreadySaved) {
      const email = /^[=+\-]/.test(data.email) ? "'" + data.email : data.email;
      sheet.appendRow([email, new Date(), data.eventId]);
      SpreadsheetApp.flush();
    }
    return json_({ ok: true });
  } catch {
    return json_({ ok: false });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

function json_(result) {
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}
