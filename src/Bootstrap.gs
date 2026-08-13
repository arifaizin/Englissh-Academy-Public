function bootstrapApplication() {
  var repo = getRepository_();
  var spreadsheet = repo.spreadsheet_();
  Object.keys(SHEET_HEADERS).forEach(function(name) {
    var sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
    prepareSheetSchema_(sheet, name);
  });
  seedConfig_(repo);
  seedBadges_(repo);
  if (typeof CacheService !== 'undefined') CacheService.getScriptCache().remove('app-config-v1');
  return { ok: true, schemaVersion: APP_DEFAULTS.SCHEMA_VERSION };
}

function prepareSheetSchema_(sheet, name) {
  var expected = SHEET_HEADERS[name];
  if (sheet.getLastRow() > 1) {
    appendTrailingHeaders_(sheet, name, expected);
    return;
  }

  // Header-only templates are safe to normalize; sheets with data fail closed above.
  if (sheet.getMaxColumns() < expected.length) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), expected.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, sheet.getMaxColumns()).clearContent();
  sheet.getRange(1, 1, 1, expected.length).setValues([expected]);
  sheet.getRange(1, 1, 1, expected.length).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function appendTrailingHeaders_(sheet, name, expected) {
  if (sheet.getMaxColumns() < expected.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), expected.length - sheet.getMaxColumns());
  var actual = sheet.getRange(1, 1, 1, expected.length).getValues()[0];
  var existingWidth = actual.length;
  while (existingWidth > 0 && String(actual[existingWidth - 1] || '').trim() === '') existingWidth -= 1;
  for (var index = 0; index < existingWidth; index += 1) {
    if (actual[index] !== expected[index]) throw new Error('E_SCHEMA_MISMATCH: ' + name + ' column ' + (index + 1) + ' must be ' + expected[index]);
  }
  if (existingWidth < expected.length) {
    var missing = expected.slice(existingWidth);
    sheet.getRange(1, existingWidth + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
  }
}

function seedConfig_(repo) {
  var existing = {}; repo.readObjects_('Config').forEach(function(row) { existing[row.key] = true; });
  Object.keys(APP_DEFAULTS).forEach(function(key) {
    if (!existing[key]) repo.appendObject_('Config', { key: key, value: APP_DEFAULTS[key], value_type: configType_(APP_DEFAULTS[key]), description: 'Default ' + key, updated_at: nowIso_() });
  });
}

function configType_(value) {
  if (typeof value === 'boolean') return 'boolean';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'decimal';
  return 'string';
}

function seedBadges_(repo) {
  var badges = [
    ['FIRST_STEP', 'First Step', 'Laporan eligible pertama.', 'MILESTONE', 'FIRST_REPORT', {}, 10, 1],
    ['WEEK_READY', 'Week Ready', 'Pekan qualified pertama.', 'CONSISTENCY', 'FIRST_QUALIFIED_WEEK', {}, 10, 2],
    ['STREAK_3', 'Momentum Maker', 'Streak tiga pekan.', 'CONSISTENCY', 'STREAK_AT_LEAST', { target: 3 }, 20, 3],
    ['STREAK_6', 'Consistency Builder', 'Streak enam pekan.', 'CONSISTENCY', 'STREAK_AT_LEAST', { target: 6 }, 30, 4],
    ['STREAK_12', 'Habit Keeper', 'Streak dua belas pekan.', 'CONSISTENCY', 'STREAK_AT_LEAST', { target: 12 }, 50, 5],
    ['TARGET_5', 'Time Navigator', 'Lima duration match.', 'DELIVERY', 'DURATION_MATCH_COUNT', { target: 5 }, 20, 6],
    ['VARIETY_5', 'Topic Explorer', 'Lima topik unik.', 'EXPLORATION', 'UNIQUE_TOPIC_COUNT', { target: 5 }, 20, 7],
    ['GROWTH_3', 'Growth Mindset', 'Tiga growth reward.', 'GROWTH', 'GROWTH_COUNT', { target: 3 }, 25, 8],
    ['BALANCED_3', 'Balanced Speaker', 'Tiga balanced delivery.', 'DELIVERY', 'BALANCED_COUNT', { target: 3 }, 25, 9],
    ['COMEBACK', 'Welcome Back', 'Kembali setelah 21 hari.', 'CONSISTENCY', 'COMEBACK_DAYS', { target: 21 }, 15, 10],
    ['AI_SPAR_5', 'AI Sparring Partner', 'Lima sesi AI Conversation.', 'EXPLORATION', 'MODE_COUNT', { mode: 'AI_CONVERSATION', target: 5 }, 15, 11],
    ['PEER_3', 'Conversation Connector', 'Tiga sesi Peer Conversation.', 'EXPLORATION', 'MODE_COUNT', { mode: 'PEER_CONVERSATION', target: 3 }, 15, 12],
    ['REHEARSAL_3', 'Rehearsal Regular', 'Tiga Session Rehearsal.', 'DELIVERY', 'MODE_COUNT', { mode: 'SESSION_REHEARSAL', target: 3 }, 15, 13],
    ['STAGE_DEBUT', 'Stage Ready', 'Live Delivery pertama.', 'MILESTONE', 'MODE_COUNT', { mode: 'LIVE_DELIVERY', target: 1 }, 10, 14],
    ['WORKPLACE_3', 'Workplace Communicator', 'Tiga Workplace Speaking.', 'DELIVERY', 'MODE_COUNT', { mode: 'WORKPLACE_SPEAKING', target: 3 }, 15, 15],
    ['TEACH_BACK_3', 'Knowledge Sharer', 'Tiga sesi Teach Back.', 'EXPLORATION', 'MODE_COUNT', { mode: 'TEACH_BACK', target: 3 }, 15, 16],
    ['FEEDBACK_3', 'Feedback Champion', 'Menerapkan feedback pada tiga sesi.', 'GROWTH', 'FEEDBACK_COUNT', { target: 3 }, 20, 17],
    ['PRACTICE_STAGE', 'Practice to Stage', 'Rehearsal lalu Live Delivery untuk topik yang sama.', 'DELIVERY', 'PRACTICE_TO_STAGE', {}, 20, 18],
    ['AI_HUMAN', 'AI to Human', 'Latihan dengan AI lalu membahas topik yang sama dengan manusia.', 'EXPLORATION', 'AI_TO_HUMAN', {}, 20, 19]
  ];
  var existing = {}; repo.readObjects_('Badges').forEach(function(row) { existing[row.badge_id] = true; });
  badges.forEach(function(badge) {
    if (!existing[badge[0]]) repo.appendObject_('Badges', { badge_id: badge[0], badge_name: badge[1], description: badge[2], category: badge[3], rule_type: badge[4], rule_config_json: JSON.stringify(badge[5]), xp_reward: badge[6], active: true, display_order: badge[7], created_at: nowIso_(), updated_at: nowIso_() });
  });
}

function ensureSpace_(repo, spaceId, displayName, config) {
  var existing = repo.findOne_('Spaces', function(row) { return row.space_id === spaceId; });
  if (existing) { repo.updateObject_('Spaces', existing.__rowNumber, { status: 'ACTIVE', space_display_name: displayName || existing.space_display_name, updated_at: nowIso_() }); return existing; }
  repo.appendObject_('Spaces', { space_id: spaceId, space_display_name: displayName || '', status: 'ACTIVE', timezone: config.TIMEZONE, weekly_goal_days: config.WEEKLY_GOAL_DAYS, weekly_recap_enabled: false, weekly_recap_day: config.WEEKLY_RECAP_DAY, weekly_recap_hour: config.WEEKLY_RECAP_HOUR, first_added_at: nowIso_(), removed_at: '', updated_at: nowIso_() });
  return repo.findOne_('Spaces', function(row) { return row.space_id === spaceId; });
}
