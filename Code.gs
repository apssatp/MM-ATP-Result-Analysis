// Never authorize from request parameters, workbook link visibility or cached data.
function requireOfficial_() {
  const email = Session.getActiveUser().getEmail().trim().toLowerCase();
  const allowed = (PropertiesService.getScriptProperties().getProperty('OFFICIAL_EMAILS') || '')
    .toLowerCase().split(/[,;\s]+/).filter(Boolean);
  if (!email || email !== Session.getEffectiveUser().getEmail().trim().toLowerCase() || !allowed.includes(email))
    throw Error('Access restricted to authorised officials.');
}
function doGet() {
  requireOfficial_();
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Mission March – 2027')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}
function shared_() {
  return '<script>' + [analytics_, review_].map((f) => f.toString()).join('\n') + '</script>';
}
function loadDashboard(force) {
  requireOfficial_();
  // Always check spreadsheet access under the requesting user's identity.
  if (!CONFIG.id) throw Error('Set SPREADSHEET_ID in Project Settings > Script properties.');
  const book = SpreadsheetApp.openById(CONFIG.id);
  const cache = CacheService.getUserCache(),
    key = 'mm27-calendar-v4-' + Utilities.formatDate(new Date(), CONFIG.zone, 'yyyyMMdd');
  const lock = LockService.getUserLock();
  lock.waitLock(25000);
  try {
    if (force) cache.remove(key);
    const names = JSON.parse(cache.get(key) || '[]');
    if (names.length) {
      const parts = cache.getAll(names);
      if (names.every((n) => parts[n]))
        return Utilities.ungzip(
          Utilities.newBlob(
            Utilities.base64Decode(names.map((n) => parts[n]).join('')),
            'application/gzip',
          ),
        ).getDataAsString();
    }
    const read = (name) => {
      const sheet = book.getSheetByName(name);
      if (!sheet) throw Error('Cannot find ' + name);
      return sheet.getDataRange().getValues();
    };
    const data = prepare_(
      read('Master'),
      read(book.getSheetByName('School Master')?'School Master':'List'),
      Utilities.formatDate(new Date(), CONFIG.zone, 'yyyy-MM-dd'),
      CONFIG,
    );
    data.time = Date.now();
    const json = JSON.stringify(data);
    try {
      const chunks = Utilities.base64Encode(
        Utilities.gzip(Utilities.newBlob(json, 'application/json', 'data.json')).getBytes(),
      ).match(/.{1,90000}/g);
      const keys = chunks.map((v, i) => key + '-' + data.time + '-' + i);
      chunks.forEach((v, i) => cache.put(keys[i], v, CONFIG.ttl));
      cache.put(key, JSON.stringify(keys), CONFIG.ttl);
    } catch (e) {
      console.warn('Cache bypassed');
    }
    return json;
  } finally {
    lock.releaseLock();
  }
}
// Run from the editor as a read-only deployment smoke test. No school names in logs.
function verifyLive_() {
  const data = JSON.parse(loadDashboard(true));
  const engine = analytics_(data);
  const summary = engine.stats(data.rows);
  if (
    summary.appeared !== null &&
    (summary.appeared + summary.absent !== summary.reported ||
      summary.high + summary.mid + summary.low !== summary.starTotal || (summary.enrolled != null && summary.starTotal > summary.enrolled))
  )
    throw Error('Consolidation failed');
  console.log(JSON.stringify({ summary, issues: data.issues.length, confirmed: data.confirmed }));
  return summary;
}
