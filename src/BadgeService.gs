function applyBadges_(repo, ledger, member, identity, reportId, eligibleReports, streak, previousEligibleReports, config) {
  var earned = {}; repo.readObjects_('MemberBadges').filter(function(row) { return row.member_key === member.member_key; }).forEach(function(row) { earned[row.badge_id] = true; });
  var lastPrevious = previousEligibleReports.length ? previousEligibleReports[previousEligibleReports.length - 1] : null;
  var daysSince = lastPrevious ? Math.floor((new Date(identity.submittedAt).getTime() - new Date(lastPrevious.submitted_at).getTime()) / 86400000) : null;
  var badges = evaluateBadgeRules(repo.readObjects_('Badges'), { earnedBadgeIds: earned, eligibleReports: eligibleReports, ledger: ledger, streak: streak, daysSincePreviousEligible: daysSince });
  badges.forEach(function(badge) {
    var idempotencyKey = 'BADGE:' + member.member_key + ':' + badge.badge_id;
    var existing = repo.findOne_('MemberBadges', function(row) { return row.idempotency_key === idempotencyKey; });
    if (existing) return;
    var transaction = appendLedger_(repo, ledger, { idempotencyKey: idempotencyKey, spaceId: identity.spaceId, memberKey: member.member_key, reportId: reportId, badgeId: badge.badge_id, type: 'BADGE_REWARD', points: Number(badge.xp_reward), reason: 'Badge ' + badge.badge_name + '.', weekId: weekIdFromLocalDate_(localDate_(identity.submittedAt, config.TIMEZONE)) });
    repo.appendObject_('MemberBadges', { member_badge_id: makeId_(), idempotency_key: idempotencyKey, space_id: identity.spaceId, member_key: member.member_key, badge_id: badge.badge_id, source_report_id: reportId, earned_at: nowIso_(), xp_transaction_id: transaction.transaction_id, created_at: nowIso_() });
    repo.appendAudit_('BADGE_AWARDED', 'INFO', { space_id: identity.spaceId, member_key: member.member_key, report_id: reportId, details: { badge_id: badge.badge_id } });
  });
  return badges;
}
