function handleProfileCommand_(identity) {
  var repo = getRepository_();
  var memberKey = sha256_(identity.spaceId + '|' + identity.userId);
  var member = repo.findOne_('Members', function(row) { return row.member_key === memberKey; });
  if (!member) return textResponse_('🌱 Player Card belum terbentuk\nKirim latihan pertamamu lewat /laporan untuk mulai mengumpulkan XP.');

  var config = getAppConfig_();
  var weekId = weekIdFromLocalDate_(localDate_(nowIso_(), config.TIMEZONE));
  var reports = repo.readObjects_('Reports').filter(function(row) {
    return row.member_key === memberKey && (String(row.reward_eligible) === 'true' || row.reward_eligible === true) && row.week_id === weekId;
  });
  var quest = repo.findOne_('Quests', function(row) { return row.space_id === identity.spaceId && row.week_id === weekId && String(row.status).toUpperCase() === 'ACTIVE'; });
  var questProgress = quest && repo.findOne_('QuestProgress', function(row) { return row.quest_id === quest.quest_id && row.member_key === memberKey; });
  var latestMemberBadge = repo.readObjects_('MemberBadges').filter(function(row) { return row.member_key === memberKey; }).slice(-1)[0];
  var latestBadge = latestMemberBadge && repo.findOne_('Badges', function(row) { return row.badge_id === latestMemberBadge.badge_id; });
  member.total_xp_cached = repo.readObjects_('XpLedger').filter(function(row) { return row.member_key === memberKey; }).reduce(function(total, row) { return total + Number(row.points || 0); }, 0);
  var days = {};
  reports.forEach(function(report) { days[report.local_date] = true; });
  var modeCounts = countSpeakingModes_(reports);
  var activityCounts = countActivityTypes_(reports);

  return textResponse_(formatProfileText_({
    member: member,
    level: calculateLevel(Number(member.total_xp_cached)),
    distinctDays: Object.keys(days).length,
    weeklyGoalDays: config.WEEKLY_GOAL_DAYS,
    quest: quest,
    questProgress: questProgress,
    latestBadge: latestBadge,
    modeCounts: modeCounts,
    activityCounts: activityCounts
  }));
}

function formatProfileText_(input) {
  var member = input.member;
  var lines = [
    '👤 PLAYER CARD',
    member.display_name,
    '',
    formatLevelProgress_(Number(member.total_xp_cached), input.level),
    '💰 Lifetime XP: ' + Number(member.total_xp_cached || 0),
    '',
    '🔥 Streak: ' + Number(member.current_week_streak_cached || 0) + ' pekan | Rekor: ' + Number(member.best_week_streak_cached || 0) + ' pekan',
    '📅 Pekan ini: ' + Number(input.distinctDays || 0) + '/' + Number(input.weeklyGoalDays || 0) + ' hari latihan',
    '🎙️ Total latihan: ' + Number(member.eligible_report_count_cached || 0),
    '🧭 Aktivitas pekan ini: ' + formatActivityCounts_(input.activityCounts)
  ];
  if (input.quest) {
    var progress = input.questProgress ? Number(input.questProgress.progress_value || 0) : 0;
    var completed = input.questProgress && (String(input.questProgress.completed) === 'true' || input.questProgress.completed === true);
    lines.push('🎯 Misi: ' + input.quest.quest_name + ' ' + progress + '/' + Number(input.quest.target_value || 0) + (completed ? ' ✅' : ''));
  }
  if (input.latestBadge) lines.push('🏅 Badge terbaru: ' + input.latestBadge.badge_name);
  lines.push('', Number(input.distinctDays || 0) >= Number(input.weeklyGoalDays || 0) ? 'Momentum terjaga. Pertahankan ritmenya 🔥' : 'Satu sesi pada hari berbeda bisa membawa streak-mu lebih dekat menyala.');
  return lines.join('\n');
}

function handleLeaderboardCommand_(identity, argument) {
  if (/\bbatch\b|\bcampaign\b/i.test(String(argument || ''))) return handleCampaignLeaderboardCommand_(identity);
  if (/\ball(?:-?time)?\b|\blifetime\b|\bsemua\b/i.test(String(argument || ''))) return handleLifetimeLeaderboardCommand_(identity);
  var repo = getRepository_();
  var config = getAppConfig_();
  var weekId = weekIdFromLocalDate_(localDate_(nowIso_(), config.TIMEZONE));
  var members = repo.readObjects_('Members').filter(function(row) { return row.space_id === identity.spaceId && row.status === 'ACTIVE'; });
  var ledger = repo.readObjects_('XpLedger').filter(function(row) { return row.space_id === identity.spaceId && row.week_id === weekId; });
  var reports = repo.readObjects_('Reports').filter(function(row) { return row.space_id === identity.spaceId && row.week_id === weekId && (String(row.reward_eligible) === 'true' || row.reward_eligible === true); });
  var rows = members.map(function(member) {
    var days = {};
    reports.filter(function(report) { return report.member_key === member.member_key; }).forEach(function(report) { days[report.local_date] = true; });
    return { member: member, xp: ledger.filter(function(item) { return item.member_key === member.member_key; }).reduce(function(total, item) { return total + Number(item.points || 0); }, 0), days: Object.keys(days).length };
  }).filter(function(row) { return row.xp > 0; }).sort(function(a, b) { return b.xp - a.xp || b.days - a.days || String(a.member.display_name).localeCompare(String(b.member.display_name)); });

  var currentMemberKey = sha256_(identity.spaceId + '|' + identity.userId);
  return textResponse_(formatLeaderboardText_(rows, currentMemberKey, weekId, Number(config.LEADERBOARD_LIMIT)));
}

function handleLifetimeLeaderboardCommand_(identity) {
  var repo = getRepository_();
  var rows = buildLifetimeRanking_(repo, identity.spaceId);
  var currentMemberKey = sha256_(identity.spaceId + '|' + identity.userId);
  return textResponse_(formatLifetimeLeaderboardText_(rows, currentMemberKey, Number(getAppConfig_().LEADERBOARD_LIMIT)));
}

function buildLifetimeRanking_(repo, spaceId) {
  var members = repo.readObjects_('Members').filter(function(row) {
    return row.space_id === spaceId && String(row.status).toUpperCase() === 'ACTIVE';
  });
  var ledger = repo.readObjects_('XpLedger').filter(function(row) { return row.space_id === spaceId; });
  var reports = repo.readObjects_('Reports').filter(function(row) {
    return row.space_id === spaceId && (String(row.reward_eligible) === 'true' || row.reward_eligible === true);
  });
  return members.map(function(member) {
    return {
      member: member,
      xp: ledger.filter(function(item) { return item.member_key === member.member_key; }).reduce(function(total, item) { return total + Number(item.points || 0); }, 0),
      reports: reports.filter(function(report) { return report.member_key === member.member_key; }).length
    };
  }).filter(function(row) { return row.xp > 0; }).sort(function(a, b) {
    return b.xp - a.xp || b.reports - a.reports || String(a.member.display_name).localeCompare(String(b.member.display_name));
  });
}

function formatLifetimeLeaderboardText_(rows, currentMemberKey, limit) {
  if (!rows.length) return '🏆 ALL-TIME ARENA\nBelum ada Lifetime XP di arena ini.';
  var medals = ['🥇', '🥈', '🥉'];
  var lines = ['🏆 ALL-TIME ARENA', 'Akumulasi sejak pertama bergabung', ''];
  rows.slice(0, limit).forEach(function(row, index) {
    lines.push((medals[index] || ((index + 1) + '.')) + ' ' + row.member.display_name);
    lines.push('   ' + row.xp + ' Lifetime XP • ' + row.reports + ' latihan');
  });
  var position = -1;
  rows.forEach(function(row, index) { if (row.member.member_key === currentMemberKey) position = index + 1; });
  lines.push('');
  if (position > 0) lines.push('⚔️ Posisimu: #' + position + ' dari ' + rows.length + ' pemain aktif');
  else lines.push('⚔️ Kamu belum memiliki Lifetime XP di arena ini.');
  lines.push('Untuk hadiah Batch 1, gunakan /peringkat batch.');
  return lines.join('\n');
}

function formatLeaderboardText_(rows, currentMemberKey, weekId, limit) {
  if (!rows.length) return '🏆 WEEKLY ARENA\nArena masih sepi pekan ini. Jadilah yang pertama masuk lewat /laporan.';
  var medals = ['🥇', '🥈', '🥉'];
  var lines = ['🏆 WEEKLY ARENA', 'Pekan ' + weekId, ''];
  rows.slice(0, limit).forEach(function(row, index) {
    lines.push((medals[index] || ((index + 1) + '.')) + ' ' + row.member.display_name);
    lines.push('   ' + row.xp + ' XP • ' + row.days + ' hari latihan');
  });
  var position = -1;
  rows.forEach(function(row, index) { if (row.member.member_key === currentMemberKey) position = index + 1; });
  lines.push('');
  if (position > 0) lines.push('⚔️ Posisimu: #' + position + ' dari ' + rows.length + ' pemain aktif');
  else lines.push('⚔️ Kamu belum masuk arena pekan ini. Gunakan /laporan untuk mulai.');
  lines.push('Konsistensi mengalahkan sekali tampil sempurna. Terus bergerak 🔥');
  return lines.join('\n');
}

function handleRecapCommand_(identity, argument) {
  var config = getAppConfig_();
  var current = weekIdFromLocalDate_(localDate_(nowIso_(), config.TIMEZONE));
  var weekId = /\blalu\b/i.test(argument) ? previousWeekId_(current) : current;
  return textResponse_(buildRecapText_(identity.spaceId, weekId, config));
}

function buildRecapText_(spaceId, weekId, config) {
  var repo = getRepository_();
  var reports = repo.readObjects_('Reports').filter(function(row) { return row.space_id === spaceId && row.week_id === weekId; });
  if (!reports.length) return '📣 WEEKLY ACADEMY RECAP\nBelum ada latihan untuk pekan ' + weekId + '. Mulai momentum tim lewat /laporan.';
  var eligible = reports.filter(function(row) { return String(row.reward_eligible) === 'true' || row.reward_eligible === true; });
  var memberKeys = {};
  eligible.forEach(function(row) { memberKeys[row.member_key] = true; });
  var scoreKeys = ['structure_score', 'clarity_score', 'pronunciation_score', 'fluency_score', 'energy_score', 'time_score'];
  var averages = {};
  scoreKeys.forEach(function(key) {
    var values = eligible.filter(function(row) { return hasNumericValue_(row[key]); }).map(function(row) { return Number(row[key]); });
    if (values.length) averages[key] = average_(values);
  });
  var ordered = scoreKeys.filter(function(key) { return averages[key] !== undefined; }).sort(function(a, b) { return averages[b] - averages[a]; });
  var ledger = repo.readObjects_('XpLedger').filter(function(row) { return row.space_id === spaceId && row.week_id === weekId; });
  var xp = ledger.reduce(function(total, row) { return total + Number(row.points || 0); }, 0);
  var days = {};
  eligible.forEach(function(row) { days[row.local_date] = true; });
  var modeCounts = countSpeakingModes_(eligible);
  var activityCounts = countActivityTypes_(eligible);
  var memberNames = {};
  repo.readObjects_('Members').filter(function(row) { return row.space_id === spaceId; }).forEach(function(row) { memberNames[row.member_key] = row.display_name; });
  var xpByMember = {};
  ledger.forEach(function(row) { xpByMember[row.member_key] = Number(xpByMember[row.member_key] || 0) + Number(row.points || 0); });
  var mvpKey = Object.keys(xpByMember).sort(function(a, b) { return xpByMember[b] - xpByMember[a]; })[0];
  return formatRecapText_({
    weekId: weekId,
    activeMembers: Object.keys(memberKeys).length,
    reportCount: reports.length,
    eligibleCount: eligible.length,
    distinctDays: Object.keys(days).length,
    xp: xp,
    deliveryAverage: average_(eligible.filter(function(row) { return hasNumericValue_(row.overall_average); }).map(function(row) { return Number(row.overall_average); })) || 0,
    strength: ordered.length ? labelForField_(ordered[0]) : 'Belum cukup data',
    focus: ordered.length ? labelForField_(ordered[ordered.length - 1]) : 'Belum cukup data',
    modeCounts: modeCounts,
    activityCounts: activityCounts,
    mvpName: mvpKey ? (memberNames[mvpKey] || 'Anggota Academy') : '',
    mvpXp: mvpKey ? xpByMember[mvpKey] : 0
  });
}

function formatRecapText_(summary) {
  var lines = [
    '📣 WEEKLY ACADEMY RECAP',
    'Pekan ' + summary.weekId,
    '',
    '👥 ' + summary.activeMembers + ' anggota aktif',
    '🎙️ ' + summary.eligibleCount + '/' + summary.reportCount + ' laporan menghasilkan reward',
    '📅 ' + summary.distinctDays + ' hari latihan bersama',
    '⭐ ' + summary.xp + ' XP dikumpulkan tim',
    '📊 Rata-rata delivery: ' + Number(summary.deliveryAverage || 0).toFixed(1) + '/5',
    '🧭 Aktivitas: ' + formatActivityCounts_(summary.activityCounts),
    '',
    '💪 Kekuatan tim: ' + summary.strength,
    '🎯 Fokus berikutnya: ' + summary.focus
  ];
  if (summary.mvpName) lines.push('', '🏆 MVP pekan ini: ' + summary.mvpName + ' • ' + summary.mvpXp + ' XP');
  lines.push('', 'Setiap latihan menambah keberanian tim. Sampai jumpa di arena berikutnya 🔥');
  return lines.join('\n');
}

function countSpeakingModes_(reports) {
  var counts = {};
  (reports || []).forEach(function(report) {
    if (String(report.activity_type || 'SPEAKING').toUpperCase() !== 'SPEAKING') return;
    var mode = String(report.speaking_mode || 'GENERAL_PRACTICE').toUpperCase();
    counts[mode] = Number(counts[mode] || 0) + 1;
  });
  return counts;
}

function countActivityTypes_(reports) {
  var counts = {};
  (reports || []).forEach(function(report) {
    var type = String(report.activity_type || 'SPEAKING').toUpperCase();
    counts[type] = Number(counts[type] || 0) + 1;
  });
  return counts;
}

function formatActivityCounts_(counts) {
  var rows = Object.keys(counts || {}).map(function(type) { return { type: type, count: Number(counts[type] || 0) }; }).filter(function(row) { return row.count > 0; });
  rows.sort(function(a, b) { return b.count - a.count || activityTypeLabel_(a.type).localeCompare(activityTypeLabel_(b.type)); });
  if (!rows.length) return 'Belum ada';
  return rows.map(function(row) { return activityTypeLabel_(row.type) + ' ' + row.count; }).join(' • ');
}

function formatModeCounts_(counts) {
  var rows = Object.keys(counts || {}).map(function(mode) { return { mode: mode, count: Number(counts[mode] || 0) }; }).filter(function(row) { return row.count > 0; });
  rows.sort(function(a, b) { return b.count - a.count || speakingModeLabel_(a.mode).localeCompare(speakingModeLabel_(b.mode)); });
  if (!rows.length) return 'Belum ada';
  return rows.map(function(row) { return speakingModeLabel_(row.mode) + ' ' + row.count; }).join(' • ');
}
