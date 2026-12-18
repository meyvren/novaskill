function setupSheetsWebApp() {
  setupWorkbook();
  const book = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", book.getId());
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
    const book = SpreadsheetApp.openById(properties.getProperty("SPREADSHEET_ID"));
    appendEmail_(book, data.email, data.eventId);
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
