/**
 * Stock list, shared by every device (hidden page in the breaksheet app: Ctrl+Alt+S, or the address ending in #stock).
 *
 * The page reads the list with  action=stock  and saves it with  action=stock_save&stock=…  (no PIN, owner's choice).
 * The list is kept in Script Properties as STOCK_LIST.
 *
 * Setup (Apps Script editor), one time:
 *  1. Paste this whole file into the project as a new file, e.g. stock-list.gs.
 *  2. At the very top of doGet(e), before anything else, add:
 *
 *       const stockReply = handleStock_(e);
 *       if (stockReply) return stockReply;
 *
 *  3. Deploy > Manage deployments > edit (pencil) > Version: New version > Deploy.
 *     Editing the existing deployment keeps the same URL, so the page keeps working.
 *
 * Until this is done the page still works, but the list is kept on each device only.
 */
function handleStock_(e) {
  const action = String((e && e.parameter && e.parameter.action) || '');
  if (action !== 'stock' && action !== 'stock_save') return null;
  const reply = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const props = PropertiesService.getScriptProperties();

  if (action === 'stock') {
    const saved = props.getProperty('STOCK_LIST');
    return reply({ ok: true, stock: saved ? JSON.parse(saved) : null });
  }

  let stock;
  try { stock = JSON.parse(String(e.parameter.stock || '')); } catch (err) { stock = null; }
  if (!stock || !Array.isArray(stock.cats) || stock.cats.length > 12) return reply({ ok: false, error: 'The stock list could not be read.' });
  const text = JSON.stringify(stock);
  if (text.length > 8500) return reply({ ok: false, error: 'The stock list is too long to save.' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const old = props.getProperty('STOCK_LIST');
    const oldSaved = old ? Number(JSON.parse(old).saved) || 0 : 0;
    if ((Number(stock.saved) || 0) >= oldSaved) props.setProperty('STOCK_LIST', text);
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true, stock: JSON.parse(props.getProperty('STOCK_LIST')) });
}
