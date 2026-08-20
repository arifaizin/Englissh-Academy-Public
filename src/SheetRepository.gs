function getRepository_() {
  return {
    spreadsheet_: function() {
      var id = getRuntimeSettings_().spreadsheetId;
      if (!id) throw new Error('E_CONFIG: SPREADSHEET_ID is missing.');
      return SpreadsheetApp.openById(id);
    },
    sheet_: function(name) {
      var sheet = this.spreadsheet_().getSheetByName(name);
      if (!sheet) throw new Error('E_SCHEMA_MISMATCH: Missing sheet ' + name);
      return sheet;
    },
    readObjects_: function(name) {
      var sheet = this.sheet_(name);
      var lastRow = sheet.getLastRow();
      var headers = validateHeaders_(sheet, name);
      if (lastRow < 2) return [];
      return sheet.getRange(2, 1, lastRow - 1, headers.length).getValues().map(function(values, index) {
        var object = { __rowNumber: index + 2 };
        headers.forEach(function(header, column) { object[header] = normalizeSheetValue_(header, values[column]); });
        return object;
      });
    },
    appendObject_: function(name, object) {
      var sheet = this.sheet_(name);
      var headers = validateHeaders_(sheet, name);
      var row = headers.map(function(header) {
        var value = object[header] === undefined || object[header] === null ? '' : object[header];
        return typeof value === 'string' ? sanitizeSheetText_(value) : value;
      });
      var nextRow = sheet.getLastRow() + 1;
      prepareDateTextCells_(sheet, nextRow, headers);
      sheet.getRange(nextRow, 1, 1, headers.length).setValues([row]);
      return nextRow;
    },
    updateObject_: function(name, rowNumber, changes) {
      var sheet = this.sheet_(name);
      var headers = validateHeaders_(sheet, name);
      var current = sheet.getRange(rowNumber, 1, 1, headers.length).getValues()[0];
      headers.forEach(function(header, index) {
        current[index] = normalizeSheetValue_(header, current[index]);
        if (Object.prototype.hasOwnProperty.call(changes, header)) {
          var value = changes[header];
          current[index] = typeof value === 'string' ? sanitizeSheetText_(value) : value;
        }
      });
      prepareDateTextCells_(sheet, rowNumber, headers);
      sheet.getRange(rowNumber, 1, 1, headers.length).setValues([current]);
    },
    findOne_: function(name, predicate) {
      var rows = this.readObjects_(name);
      for (var index = 0; index < rows.length; index += 1) if (predicate(rows[index])) return rows[index];
      return null;
    },
    appendAudit_: function(action, severity, context) {
      this.appendObject_('AuditLog', {
        log_id: makeId_(), timestamp: nowIso_(), severity: severity || 'INFO', action: action,
        space_id: context.space_id || '', member_key: context.member_key || '', report_id: context.report_id || '',
        source_message_id: context.source_message_id || '', details_json: JSON.stringify(context.details || {})
      });
    }
  };
}

function normalizeSheetValue_(header, value) {
  if (!isDateTextHeader_(header) || !(value instanceof Date)) return value;
  if (typeof Utilities !== 'undefined' && Utilities.formatDate) return Utilities.formatDate(value, APP_DEFAULTS.TIMEZONE, 'yyyy-MM-dd');
  return value.toISOString().slice(0, 10);
}

function prepareDateTextCells_(sheet, rowNumber, headers) {
  headers.forEach(function(header, index) {
    if (isDateTextHeader_(header)) sheet.getRange(rowNumber, index + 1).setNumberFormat('@');
  });
}

function isDateTextHeader_(header) {
  return header === 'local_date' || header === 'week_id' || header === 'last_qualified_week_id' || header === 'start_local_date' || header === 'end_local_date' || header === 'enrollment_end_local_date';
}

function validateHeaders_(sheet, name) {
  var expected = SHEET_HEADERS[name];
  if (!expected) throw new Error('Unknown schema ' + name);
  var actual = sheet.getRange(1, 1, 1, expected.length).getValues()[0];
  expected.forEach(function(header, index) {
    if (actual[index] !== header) throw new Error('E_SCHEMA_MISMATCH: ' + name + ' column ' + (index + 1) + ' must be ' + header);
  });
  return expected;
}

function upsertMember_(repo, identity, timestamp) {
  var memberKey = sha256_(identity.spaceId + '|' + identity.userId);
  var existing = repo.findOne_('Members', function(row) { return row.member_key === memberKey; });
  if (existing) {
    repo.updateObject_('Members', existing.__rowNumber, { display_name: identity.displayName, status: 'ACTIVE', updated_at: timestamp });
    existing.display_name = identity.displayName;
    return existing;
  }
  repo.appendObject_('Members', {
    member_key: memberKey, space_id: identity.spaceId, user_id: identity.userId, display_name: identity.displayName, status: 'ACTIVE',
    first_seen_at: timestamp, last_report_at: '', last_eligible_report_at: '', total_xp_cached: 0, level_cached: 1,
    current_week_streak_cached: 0, best_week_streak_cached: 0, last_qualified_week_id: '', eligible_report_count_cached: 0, updated_at: timestamp
  });
  return repo.findOne_('Members', function(row) { return row.member_key === memberKey; });
}
