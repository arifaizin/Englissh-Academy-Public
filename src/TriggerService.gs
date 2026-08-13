function installWeeklyRecapTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) { if (trigger.getHandlerFunction() === 'weeklyRecapTrigger') ScriptApp.deleteTrigger(trigger); });
  var config = getAppConfig_();
  return ScriptApp.newTrigger('weeklyRecapTrigger').timeBased().onWeekDay(ScriptApp.WeekDay[String(config.WEEKLY_RECAP_DAY).toUpperCase()] || ScriptApp.WeekDay.FRIDAY).atHour(Number(config.WEEKLY_RECAP_HOUR)).create().getUniqueId();
}

function removeWeeklyRecapTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(trigger) { if (trigger.getHandlerFunction() === 'weeklyRecapTrigger') ScriptApp.deleteTrigger(trigger); });
}

function runWeeklyRecapDryRun() {
  var config = getAppConfig_(); var repo = getRepository_(); var weekId = weekIdFromLocalDate_(localDate_(nowIso_(), config.TIMEZONE));
  return repo.readObjects_('Spaces').filter(function(space) { return space.status === 'ACTIVE' && (space.weekly_recap_enabled === true || String(space.weekly_recap_enabled).toLowerCase() === 'true'); }).map(function(space) { return { spaceId: space.space_id, weekId: weekId, text: buildRecapText_(space.space_id, weekId, config) }; });
}

function weeklyRecapTrigger() {
  var settings = getRuntimeSettings_();
  if (settings.scheduledPostMode !== 'APP_CREDENTIALS') return { skipped: true, reason: 'SCHEDULED_POST_MODE is not APP_CREDENTIALS' };
  var config = getAppConfig_(); var repo = getRepository_(); var weekId = weekIdFromLocalDate_(localDate_(nowIso_(), config.TIMEZONE));
  var spaces = repo.readObjects_('Spaces').filter(function(space) { return space.status === 'ACTIVE' && (space.weekly_recap_enabled === true || String(space.weekly_recap_enabled).toLowerCase() === 'true'); });
  var results = [];
  spaces.forEach(function(space) {
    var key = 'SCHEDULED:' + space.space_id + ':' + weekId;
    var run = repo.findOne_('RecapRuns', function(row) { return row.idempotency_key === key; });
    if (run && run.status === 'SENT') { results.push({ spaceId: space.space_id, skipped: true }); return; }
    if (!run) { repo.appendObject_('RecapRuns', { recap_run_id: makeId_(), idempotency_key: key, space_id: space.space_id, week_id: weekId, run_type: 'SCHEDULED', status: 'PROCESSING', content_hash: '', chat_message_id: '', error_code: '', error_message: '', started_at: nowIso_(), completed_at: '', created_at: nowIso_() }); run = repo.findOne_('RecapRuns', function(row) { return row.idempotency_key === key; }); }
    try {
      var text = buildRecapText_(space.space_id, weekId, config); var clientId = 'client-academy-recap-' + sha256_(key).slice(0, 24); var response = sendChatAppMessage_(space.space_id, text, clientId);
      repo.updateObject_('RecapRuns', run.__rowNumber, { status: 'SENT', content_hash: sha256_(text), chat_message_id: response.name || clientId, completed_at: nowIso_(), error_code: '', error_message: '' });
      repo.appendAudit_('RECAP_SENT', 'INFO', { space_id: space.space_id, details: { week_id: weekId } }); results.push({ spaceId: space.space_id, sent: true });
    } catch (error) {
      repo.updateObject_('RecapRuns', run.__rowNumber, { status: 'FAILED', error_code: 'E_RECAP_SEND', error_message: truncate_(error.message, 500), completed_at: nowIso_() });
      repo.appendAudit_('RECAP_FAILED', 'ERROR', { space_id: space.space_id, details: { week_id: weekId, error: truncate_(error.message, 500) } }); results.push({ spaceId: space.space_id, sent: false });
    }
  });
  return results;
}
