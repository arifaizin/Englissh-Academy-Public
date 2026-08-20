/* Campaign scoring is separate from lifetime XP and global badges. */

function setupBatch1Campaign() {
  var spaceId = PropertiesService.getScriptProperties().getProperty('BATCH_1_SPACE_ID');
  if (!spaceId) throw new Error('E_CONFIG: Set BATCH_1_SPACE_ID before running setupBatch1Campaign.');
  return createCampaign_(getRepository_(), { campaign_id: 'BATCH_1_20260819', space_id: spaceId, campaign_name: 'Academy Batch 1', start_local_date: '2026-08-19', end_local_date: '2026-09-15', enrollment_end_local_date: '2026-08-24', score_rule: 'Eligible report and weekly quest XP; global badge rewards excluded.', top_rank_limit: 3 });
}

function createCampaign_(repo, input) {
  var existing = repo.findOne_('Campaigns', function(row) { return row.campaign_id === input.campaign_id; });
  if (existing) return existing;
  var overlap = repo.readObjects_('Campaigns').some(function(row) { return row.space_id === input.space_id && String(row.status).toUpperCase() === 'ACTIVE' && input.start_local_date <= row.end_local_date && input.end_local_date >= row.start_local_date; });
  if (overlap) throw new Error('E_CAMPAIGN_OVERLAP: Only one active campaign may overlap in a space.');
  repo.appendObject_('Campaigns', { campaign_id: input.campaign_id, space_id: input.space_id, campaign_name: input.campaign_name, start_local_date: input.start_local_date, end_local_date: input.end_local_date, enrollment_end_local_date: input.enrollment_end_local_date, status: 'ACTIVE', score_rule: input.score_rule, top_rank_limit: Number(input.top_rank_limit || 3), created_at: nowIso_(), updated_at: nowIso_() });
  repo.appendAudit_('CAMPAIGN_CREATED', 'INFO', { space_id: input.space_id, details: { campaign_id: input.campaign_id } });
  return repo.findOne_('Campaigns', function(row) { return row.campaign_id === input.campaign_id; });
}

function findActiveCampaignForDate_(repo, spaceId, localDate) {
  return repo.findOne_('Campaigns', function(row) { return row.space_id === spaceId && String(row.status).toUpperCase() === 'ACTIVE' && row.start_local_date <= localDate && row.end_local_date >= localDate; });
}

function enrollCampaignMember_(repo, campaign, member, enrolledAt, localDate) {
  var existing = repo.findOne_('CampaignMembers', function(row) { return row.campaign_id === campaign.campaign_id && row.member_key === member.member_key; });
  if (existing) return existing;
  var onTime = localDate <= campaign.enrollment_end_local_date;
  repo.appendObject_('CampaignMembers', { campaign_member_id: makeId_(), campaign_id: campaign.campaign_id, space_id: campaign.space_id, member_key: member.member_key, display_name: member.display_name, enrollment_status: onTime ? 'ENROLLED' : 'LATE', eligible_for_award: onTime, enrolled_at: enrolledAt, exemption_reason: '', created_at: nowIso_(), updated_at: nowIso_() });
  repo.appendAudit_('CAMPAIGN_MEMBER_ENROLLED', 'INFO', { space_id: campaign.space_id, member_key: member.member_key, details: { campaign_id: campaign.campaign_id, on_time: onTime } });
  return repo.findOne_('CampaignMembers', function(row) { return row.campaign_id === campaign.campaign_id && row.member_key === member.member_key; });
}

function handleCampaignLeaderboardCommand_(identity) {
  var repo = getRepository_();
  var campaign = findActiveCampaignForDate_(repo, identity.spaceId, localDate_(nowIso_(), getAppConfig_().TIMEZONE));
  if (!campaign) campaign = repo.readObjects_('Campaigns').filter(function(row) { return row.space_id === identity.spaceId; }).sort(function(a, b) { return String(b.end_local_date).localeCompare(String(a.end_local_date)); })[0];
  if (!campaign) return textResponse_('🏆 Belum ada campaign di space ini.');
  return textResponse_(formatCampaignLeaderboardText_(campaign, buildCampaignRanking_(repo, campaign), sha256_(identity.spaceId + '|' + identity.userId)));
}

function buildCampaignRanking_(repo, campaign) {
  var members = repo.readObjects_('CampaignMembers').filter(function(row) { return row.campaign_id === campaign.campaign_id && String(row.enrollment_status).toUpperCase() !== 'EXEMPTED'; });
  var reports = repo.readObjects_('Reports').filter(function(row) { return row.campaign_id === campaign.campaign_id && (String(row.reward_eligible) === 'true' || row.reward_eligible === true); });
  var reportIds = {}; reports.forEach(function(row) { reportIds[row.report_id] = true; });
  var ledger = repo.readObjects_('XpLedger').filter(function(row) { return reportIds[row.report_id] && row.transaction_type !== 'BADGE_REWARD'; });
  var xp = {}; ledger.forEach(function(row) { xp[row.member_key] = Number(xp[row.member_key] || 0) + Number(row.points || 0); });
  var byMember = {}; reports.forEach(function(row) { (byMember[row.member_key] = byMember[row.member_key] || []).push(row); });
  var rows = members.map(function(member) {
    var memberReports = byMember[member.member_key] || [], days = {}, weeks = {}, first = '';
    memberReports.forEach(function(report) { days[report.local_date] = true; weeks[report.week_id] = weeks[report.week_id] || {}; weeks[report.week_id][report.local_date] = true; if (!first || report.submitted_at < first) first = report.submitted_at; });
    var qualified = Object.keys(weeks).filter(function(weekId) { return Object.keys(weeks[weekId]).length >= Number(APP_DEFAULTS.WEEKLY_GOAL_DAYS); }).length;
    return { member: member, xp: Number(xp[member.member_key] || 0), days: Object.keys(days).length, qualifiedWeeks: qualified, firstActivityAt: first };
  });
  rows.sort(function(a, b) { return b.xp - a.xp || b.days - a.days || String(a.firstActivityAt || '9999').localeCompare(String(b.firstActivityAt || '9999')) || String(a.member.display_name).localeCompare(String(b.member.display_name)); });
  rows.forEach(function(row, index) { row.rank = index + 1; });
  return rows;
}

function formatCampaignLeaderboardText_(campaign, rows, currentMemberKey) {
  var lines = ['🏆 ' + String(campaign.campaign_name || 'CAMPAIGN').toUpperCase(), campaign.start_local_date + ' s.d. ' + campaign.end_local_date + ' WIB', ''];
  if (!rows.length) return lines.concat(['Belum ada peserta terdaftar. Kirim /laporan untuk masuk roster campaign.']).join('\n');
  var medals = ['🥇', '🥈', '🥉'];
  rows.slice(0, Number(campaign.top_rank_limit || 3)).forEach(function(row, index) { lines.push((medals[index] || ('#' + row.rank)) + ' ' + row.member.display_name + ' — ' + row.xp + ' Campaign XP • ' + row.days + ' hari'); });
  var current = rows.filter(function(row) { return row.member.member_key === currentMemberKey; })[0];
  lines.push('');
  lines.push(current ? 'Posisimu: #' + current.rank + ' dari ' + rows.length + ' peserta • ' + current.xp + ' Campaign XP' : 'Kirim /laporan untuk masuk roster campaign. Pendaftaran hadiah ditutup ' + campaign.enrollment_end_local_date + '.');
  lines.push('Skor: XP laporan eligible + quest mingguan; badge global tidak dihitung.');
  return lines.join('\n');
}

function closeBatch1Campaign() {
  var repo = getRepository_();
  var campaign = repo.findOne_('Campaigns', function(row) { return row.campaign_id === 'BATCH_1_20260819'; });
  if (!campaign) throw new Error('E_CAMPAIGN_NOT_FOUND: Batch 1 has not been created.');
  if (localDate_(nowIso_(), getAppConfig_().TIMEZONE) <= campaign.end_local_date) throw new Error('E_CAMPAIGN_OPEN: Batch 1 can be closed starting 2026-09-16 WIB.');
  if (String(campaign.status).toUpperCase() === 'CLOSED') return { ok: true, alreadyClosed: true, campaign_id: campaign.campaign_id };
  var rows = buildCampaignRanking_(repo, campaign);
  rows.forEach(function(row) { repo.appendObject_('CampaignSnapshots', { snapshot_id: makeId_(), campaign_id: campaign.campaign_id, space_id: campaign.space_id, member_key: row.member.member_key, display_name: row.member.display_name, rank: row.rank, campaign_xp: row.xp, distinct_practice_days: row.days, qualified_weeks: row.qualifiedWeeks, first_activity_at: row.firstActivityAt, award_eligible: row.member.eligible_for_award, snapshot_at: nowIso_() }); });
  repo.updateObject_('Campaigns', campaign.__rowNumber, { status: 'CLOSED', updated_at: nowIso_() });
  repo.appendAudit_('CAMPAIGN_CLOSED', 'INFO', { space_id: campaign.space_id, details: { campaign_id: campaign.campaign_id, participants: rows.length } });
  return { ok: true, campaign_id: campaign.campaign_id, participants: rows.length };
}
