function onAddToSpace(event) {
  try {
    var config = getAppConfig_();
    var identity = normalizeChatIdentity_(event);
    if (!isAllowedSpace_(identity.spaceId, getRuntimeSettings_())) return textResponse_('🔒 Space ini belum masuk arena Academy. Hubungi admin untuk membuka akses.');
    ensureSpace_(getRepository_(), identity.spaceId, identity.spaceDisplayName, config);
    return textResponse_('🎮 Academy Arena siap!\n\nGunakan /laporan setelah latihan pertamamu, lalu pantau perjalanan lewat /profil, /peringkat, dan /rekap.\n\nKetik /bantuan untuk membuka panduan lengkap.');
  } catch (error) {
    console.error(error.stack || error);
    return textResponse_('🛠️ Academy Arena belum selesai disiapkan. Hubungi admin untuk menjalankan bootstrap.');
  }
}

function onRemoveFromSpace(event) {
  try {
    var identity = normalizeChatIdentity_(event);
    var repo = getRepository_();
    var space = repo.findOne_('Spaces', function(row) { return row.space_id === identity.spaceId; });
    if (space) repo.updateObject_('Spaces', space.__rowNumber, { status: 'INACTIVE', removed_at: nowIso_(), updated_at: nowIso_() });
    return {};
  } catch (error) { console.error(error.stack || error); return {}; }
}

function onMessage(event) {
  requireChatUserAuthorization_();
  try {
    var identity = normalizeChatIdentity_(event);
    var settings = getRuntimeSettings_();
    if (!isAllowedSpace_(identity.spaceId, settings)) return textResponse_('🔒 Space ini belum masuk arena Academy. Hubungi admin untuk membuka akses.');
    if (isDirectMessage_(event) && !getAppConfig_().ALLOW_DIRECT_MESSAGE_REPORTS) return textResponse_('🧭 Pindah ke team space agar XP, streak, dan leaderboard tetap menyatu.\n\n' + helpMessage_());
    var command = getCommand_(event);
    if (command === 'REPORT') return handleReportCommand_(event, identity);
    if (command === 'PROFILE') return handleProfileCommand_(identity);
    if (command === 'LEADERBOARD') return handleLeaderboardCommand_(identity, getMessageArgument_(event));
    if (command === 'RECAP') return handleRecapCommand_(identity, getMessageArgument_(event));
    return textResponse_(helpMessage_());
  } catch (error) {
    console.error(error.stack || error);
    return textResponse_('⚠️ Arena sedang mengalami gangguan. Progres belum diklaim berhasil tercatat. Coba lagi sebentar atau hubungi admin.');
  }
}

function normalizeChatIdentity_(event) {
  var space = event.space || (event.message && event.message.space) || {};
  var user = event.user || (event.message && event.message.sender) || {};
  return {
    spaceId: space.name || '', spaceDisplayName: space.displayName || '', userId: user.name || '', displayName: user.displayName || 'Anggota',
    sourceMessageId: event.message && event.message.name || '', sourceThreadId: event.message && event.message.thread && event.message.thread.name || '',
    submittedAt: event.message && event.message.createTime || event.eventTime || nowIso_()
  };
}

function isDirectMessage_(event) {
  return (event.space && event.space.type === 'DIRECT_MESSAGE') || (event.message && event.message.space && event.message.space.type === 'DIRECT_MESSAGE');
}

function getCommand_(event) {
  var id = event.message && event.message.slashCommand && Number(event.message.slashCommand.commandId);
  id = id || (event.appCommandMetadata && Number(event.appCommandMetadata.appCommandId));
  if (id === COMMAND_IDS.REPORT) return 'REPORT';
  if (id === COMMAND_IDS.PROFILE) return 'PROFILE';
  if (id === COMMAND_IDS.LEADERBOARD) return 'LEADERBOARD';
  if (id === COMMAND_IDS.RECAP) return 'RECAP';
  if (id === COMMAND_IDS.HELP) return 'HELP';
  var text = getMessageArgument_(event).toLowerCase();
  if (text.indexOf('#laporan') !== -1 || /\blaporan\b/.test(text)) return 'REPORT';
  if (/\bprofil\b/.test(text)) return 'PROFILE';
  if (/\bperingkat\b/.test(text)) return 'LEADERBOARD';
  if (/\brekap\b/.test(text)) return 'RECAP';
  if (detectActivity_(text) || isStructuredSpeakingReport_(text)) return 'REPORT';
  return 'HELP';
}

function getMessageArgument_(event) {
  return String((event.message && (event.message.argumentText || event.message.text)) || '');
}

function handleReportCommand_(event, identity) {
  if (!identity.sourceMessageId) return textResponse_('🛠️ Laporan belum dapat diproses karena message ID tidak tersedia. Coba kirim ulang melalui /laporan.');
  var config = getAppConfig_();
  var parsed = parsePracticeReport(getMessageArgument_(event), config);
  if (!parsed.ok) return textResponse_(formatParseError_(parsed.errors));
  parsed.value.report_name = identity.displayName;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(Number(config.LOCK_TIMEOUT_MS))) return textResponse_('⏳ Arena sedang mencatat laporan lain. Coba lagi dalam beberapa detik.');
  try {
    return textResponse_(persistReport_(identity, parsed, config));
  } finally { lock.releaseLock(); }
}

function persistReport_(identity, parsed, config) {
  var repo = getRepository_();
  ensureSpace_(repo, identity.spaceId, identity.spaceDisplayName, config);
  var existingMessage = repo.findOne_('Reports', function(row) { return row.source_message_id === identity.sourceMessageId; });
  if (existingMessage) return existingMessage.response_text || 'Laporan ini sudah pernah tercatat, jadi XP dan progres tidak ditambahkan lagi.';
  var member = upsertMember_(repo, identity, identity.submittedAt);
  var localDate = localDate_(identity.submittedAt, config.TIMEZONE);
  var weekId = weekIdFromLocalDate_(localDate);
  var fingerprint = sha256_(identity.spaceId + '|' + identity.userId + '|' + parsed.normalizedText);
  var reports = repo.readObjects_('Reports').filter(function(row) { return row.member_key === member.member_key; });
  var duplicate = reports.some(function(row) { return row.fingerprint_sha256 === fingerprint && Math.abs(new Date(identity.submittedAt).getTime() - new Date(row.submitted_at).getTime()) < Number(config.DUPLICATE_WINDOW_HOURS) * 3600000; });
  if (duplicate) return 'Laporan ini sudah pernah tercatat, jadi XP dan progres tidak ditambahkan lagi.';
  var eligibleReports = reports.filter(function(row) { return String(row.reward_eligible) === 'true' || row.reward_eligible === true; });
  var todayEligible = eligibleReports.filter(function(row) { return row.local_date === localDate; });
  var reward = calculateReportRewards({ report: parsed.value, previousEligibleReports: eligibleReports, previousEligibleReportsThisWeek: eligibleReports.filter(function(row) { return row.week_id === weekId; }), eligibleReportsOnLocalDate: todayEligible, config: config });
  var reportId = makeId_();
  var campaign = findActiveCampaignForDate_(repo, identity.spaceId, localDate);
  if (campaign && reward.rewardEligible) enrollCampaignMember_(repo, campaign, member, identity.submittedAt, localDate);
  var beforeLedger = repo.readObjects_('XpLedger').filter(function(row) { return row.member_key === member.member_key; });
  var totalBefore = beforeLedger.reduce(function(total, row) { return total + Number(row.points || 0); }, 0);
  var levelBefore = calculateLevel(totalBefore);
  var reportRow = repo.appendObject_('Reports', reportRowObject_(reportId, identity, member, parsed.value, parsed.normalizedText, fingerprint, localDate, weekId, reward, campaign && campaign.campaign_id));
  var ledger = beforeLedger.slice();
  reward.directTransactions.forEach(function(transaction) { ledger.push(appendLedger_(repo, ledger, { idempotencyKey: 'REPORT:' + reportId + ':' + transaction.type, spaceId: identity.spaceId, memberKey: member.member_key, reportId: reportId, type: transaction.type, points: transaction.points, reason: transaction.reason, weekId: weekId })); });
  var reportForHistory = cloneObject_(parsed.value); reportForHistory.report_id = reportId; reportForHistory.local_date = localDate; reportForHistory.week_id = weekId; reportForHistory.submitted_at = identity.submittedAt; reportForHistory.reward_eligible = reward.rewardEligible;
  var updatedEligible = reward.rewardEligible ? eligibleReports.concat([reportForHistory]) : eligibleReports;
  var streak = calculateStreak(updatedEligible, weekId, Number(config.WEEKLY_GOAL_DAYS));
  var questXp = 0;
  if (reward.rewardEligible) questXp = applyQuest_(repo, ledger, member, identity.spaceId, weekId, updatedEligible, reportId);
  var badges = reward.rewardEligible ? applyBadges_(repo, ledger, member, identity, reportId, updatedEligible, streak, eligibleReports, config) : [];
  // Re-read the ledger so badge and quest transactions are included in the cached lifetime total.
  var totalAfter = repo.readObjects_('XpLedger').filter(function(row) { return row.member_key === member.member_key; }).reduce(function(total, row) { return total + Number(row.points || 0); }, 0);
  var levelAfter = calculateLevel(totalAfter);
  var weekDays = {}; updatedEligible.filter(function(row) { return row.week_id === weekId; }).forEach(function(row) { weekDays[row.local_date] = true; });
  var previousBestStreak = Number(member.best_week_streak_cached || 0);
  member.total_xp_cached = totalAfter; member.level_cached = levelAfter.level; member.current_week_streak_cached = streak.current; member.best_week_streak_cached = Math.max(Number(member.best_week_streak_cached || 0), streak.best);
  member.last_report_at = identity.submittedAt; if (reward.rewardEligible) { member.last_eligible_report_at = identity.submittedAt; member.eligible_report_count_cached = updatedEligible.length; if (streak.qualified[weekId]) member.last_qualified_week_id = weekId; }
  member.updated_at = nowIso_(); repo.updateObject_('Members', member.__rowNumber, member);
  var response = formatReportSuccess_(identity, member, reward, { questXp: questXp, badges: badges, weekDistinctDays: Object.keys(weekDays).length, weeklyGoalDays: config.WEEKLY_GOAL_DAYS, levelBefore: levelBefore, isNewBestStreak: streak.best > previousBestStreak, phraseSuggestion: parsed.value.phrase_suggestion, speakingMode: parsed.value.speaking_mode, activityType: parsed.value.activity_type || 'SPEAKING', activityDetail: parsed.value.activity_detail, quantityValue: parsed.value.quantity_value, quantityUnit: parsed.value.quantity_unit, secondaryQuantityValue: parsed.value.secondary_quantity_value, secondaryQuantityUnit: parsed.value.secondary_quantity_unit, accuracyPercentage: parsed.value.accuracy_percentage }, levelAfter, streak);
  repo.updateObject_('Reports', reportRow, { xp_total: totalAfter - totalBefore, level_before: levelBefore.level, level_after: levelAfter.level, processing_status: 'COMPLETED', response_text: response, updated_at: nowIso_() });
  repo.appendAudit_('REPORT_COMPLETED', 'INFO', { space_id: identity.spaceId, member_key: member.member_key, report_id: reportId, source_message_id: identity.sourceMessageId });
  return response;
}

function reportRowObject_(reportId, identity, member, report, raw, fingerprint, localDate, weekId, reward, campaignId) {
  var row = cloneObject_(report);
  row.report_id = reportId; row.source_message_id = identity.sourceMessageId; row.source_thread_id = identity.sourceThreadId; row.fingerprint_sha256 = fingerprint; row.space_id = identity.spaceId; row.member_key = member.member_key; row.user_id = identity.userId; row.sender_display_name = identity.displayName; row.submitted_at = identity.submittedAt; row.local_date = localDate; row.week_id = weekId; row.raw_message = raw; row.parser_version = report.parser_version; row.reward_eligible = reward.rewardEligible; row.reward_ineligible_reason = reward.ineligibleReason; row.growth_baseline = reward.growthBaseline === null ? '' : reward.growthBaseline; row.growth_delta = reward.growthDelta === null ? '' : reward.growthDelta; row.xp_total = 0; row.level_before = ''; row.level_after = ''; row.processing_status = 'PROCESSING'; row.response_text = ''; row.created_at = nowIso_(); row.updated_at = nowIso_(); row.campaign_id = campaignId || '';
  return row;
}

function appendLedger_(repo, ledger, input) {
  var existing = ledger.filter(function(row) { return row.idempotency_key === input.idempotencyKey; })[0];
  if (existing) return existing;
  var row = { transaction_id: makeId_(), idempotency_key: input.idempotencyKey, space_id: input.spaceId, member_key: input.memberKey, report_id: input.reportId || '', quest_id: input.questId || '', badge_id: input.badgeId || '', transaction_type: input.type, points: input.points, reason: input.reason, week_id: input.weekId, occurred_at: nowIso_(), created_at: nowIso_() };
  repo.appendObject_('XpLedger', row); return row;
}
