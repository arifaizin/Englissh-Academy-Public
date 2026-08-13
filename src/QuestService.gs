function applyQuest_(repo, ledger, member, spaceId, weekId, eligibleReports, reportId) {
  var quest = ensureWeeklyQuest_(repo, spaceId, weekId);
  var progress = evaluateQuestProgress(quest, eligibleReports.filter(function(report) { return report.week_id === weekId; }));
  var existing = repo.findOne_('QuestProgress', function(row) { return row.quest_id === quest.quest_id && row.member_key === member.member_key && row.week_id === weekId; });
  var wasCompleted = existing && (String(existing.completed) === 'true' || existing.completed === true);
  if (!existing) {
    repo.appendObject_('QuestProgress', { quest_progress_id: makeId_(), idempotency_key: 'QUEST_PROGRESS:' + member.member_key + ':' + quest.quest_id + ':' + weekId, space_id: spaceId, week_id: weekId, quest_id: quest.quest_id, member_key: member.member_key, progress_value: progress.progress, target_value: quest.target_value, completed: progress.completed, completed_at: progress.completed ? nowIso_() : '', xp_transaction_id: '', updated_at: nowIso_() });
    existing = repo.findOne_('QuestProgress', function(row) { return row.quest_id === quest.quest_id && row.member_key === member.member_key && row.week_id === weekId; });
  } else repo.updateObject_('QuestProgress', existing.__rowNumber, { progress_value: progress.progress, completed: progress.completed, completed_at: progress.completed && !existing.completed_at ? nowIso_() : existing.completed_at, updated_at: nowIso_() });
  if (!progress.completed || wasCompleted) return 0;
  var transaction = appendLedger_(repo, ledger, { idempotencyKey: 'QUEST:' + member.member_key + ':' + quest.quest_id + ':' + weekId, spaceId: spaceId, memberKey: member.member_key, reportId: reportId, questId: quest.quest_id, type: 'QUEST_REWARD', points: Number(quest.xp_reward), reason: 'Quest ' + quest.quest_name + ' selesai.', weekId: weekId });
  repo.updateObject_('QuestProgress', existing.__rowNumber, { completed: true, completed_at: nowIso_(), xp_transaction_id: transaction.transaction_id, updated_at: nowIso_() });
  repo.appendAudit_('QUEST_COMPLETED', 'INFO', { space_id: spaceId, member_key: member.member_key, report_id: reportId, details: { quest_id: quest.quest_id } });
  return Number(transaction.points);
}

function ensureWeeklyQuest_(repo, spaceId, weekId) {
  var existing = repo.findOne_('Quests', function(row) { return row.space_id === spaceId && row.week_id === weekId && String(row.status).toUpperCase() === 'ACTIVE'; });
  if (existing) return existing;
  var questId = 'TWO_DAY_MOMENTUM_' + weekId.replace(/-/g, '');
  repo.appendObject_('Quests', { quest_id: questId, space_id: spaceId, week_id: weekId, quest_name: 'Two-Day Momentum', description: 'Latihan pada dua hari berbeda minggu ini.', rule_type: 'DISTINCT_PRACTICE_DAYS', rule_config_json: '{}', target_value: 2, xp_reward: 25, status: 'ACTIVE', start_at: weekId + 'T00:00:00Z', end_at: '', created_at: nowIso_(), updated_at: nowIso_() });
  return repo.findOne_('Quests', function(row) { return row.quest_id === questId && row.space_id === spaceId; });
}
