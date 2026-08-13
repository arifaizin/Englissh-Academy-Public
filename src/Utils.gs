function splitCsv_(value) {
  return String(value || '').split(',').map(function(item) { return item.trim(); }).filter(Boolean);
}

function cloneObject_(value) {
  return JSON.parse(JSON.stringify(value));
}

function nowIso_() {
  return new Date().toISOString();
}

function makeId_() {
  if (typeof Utilities !== 'undefined' && Utilities.getUuid) return Utilities.getUuid();
  return 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2);
}

function sha256_(value) {
  if (typeof Utilities !== 'undefined' && Utilities.computeDigest) {
    return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(value))
      .map(function(byte) { return ('0' + (byte & 0xff).toString(16)).slice(-2); }).join('');
  }
  var hash = 0;
  String(value).split('').forEach(function(character) { hash = ((hash << 5) - hash) + character.charCodeAt(0); hash |= 0; });
  return 'local-' + (hash >>> 0).toString(16);
}

function sanitizeSheetText_(value) {
  var text = String(value === undefined || value === null ? '' : value);
  return /^[=+\-@]/.test(text.trim()) ? "'" + text : text;
}

function toNumber_(value) {
  var normalized = String(value).trim().replace(',', '.');
  var number = Number(normalized);
  return Number.isFinite(number) ? number : null;
}

function average_(numbers) {
  if (!numbers || !numbers.length) return null;
  return numbers.reduce(function(total, number) { return total + Number(number); }, 0) / numbers.length;
}

function round_(value, places) {
  var multiplier = Math.pow(10, places || 0);
  return Math.round((Number(value) + Number.EPSILON) * multiplier) / multiplier;
}

function localDate_(date, timezone) {
  if (typeof Utilities !== 'undefined' && Utilities.formatDate) return Utilities.formatDate(new Date(date), timezone, 'yyyy-MM-dd');
  return new Date(date).toISOString().slice(0, 10);
}

function weekIdFromLocalDate_(localDate) {
  var date = new Date(localDate + 'T00:00:00Z');
  var weekday = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() - weekday + 1);
  return date.toISOString().slice(0, 10);
}

function previousWeekId_(weekId) {
  var date = new Date(weekId + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() - 7);
  return date.toISOString().slice(0, 10);
}

function truncate_(value, maxLength) {
  var text = String(value || '');
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}

function normalizeLine_(line) {
  return String(line || '').replace(/[\u00a0\t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function isAllowedSpace_(spaceId, settings) {
  return settings.environment !== 'production' || settings.allowedSpaceIds.indexOf(spaceId) !== -1;
}
