function calculateReportRewards(input) {
  var report = input.report;
  var config = input.config || APP_DEFAULTS;
  var sameDayReports = input.eligibleReportsOnLocalDate || [];
  var previous = (input.previousEligibleReports || []).filter(function(item) { return hasNumericValue_(item.overall_average); }).slice(-Number(config.GROWTH_BASELINE_REPORTS));
  var result = { rewardEligible: true, ineligibleReason: '', overallAverage: report.overall_average, durationRatio: report.duration_ratio, growthBaseline: null, growthDelta: null, directTransactions: [] };
  var activityType = String(report.activity_type || 'SPEAKING').toUpperCase();
  if (activityType === 'SPEAKING' && hasNumericValue_(report.actual_minutes) && Number(report.actual_minutes) < Number(config.MIN_ACTUAL_MINUTES)) {
    result.rewardEligible = false;
    result.ineligibleReason = 'MIN_DURATION_NOT_MET';
    return result;
  }
  var sameCategoryReports = sameDayReports.filter(function(item) {
    return isSpeakingActivity_(item.activity_type) === isSpeakingActivity_(activityType);
  });
  if (sameCategoryReports.length >= Number(config.MAX_REWARDED_REPORTS_PER_CATEGORY_PER_DAY)) {
    result.rewardEligible = false;
    result.ineligibleReason = isSpeakingActivity_(activityType) ? 'DAILY_SPEAKING_REWARD_CAP' : 'DAILY_NON_SPEAKING_REWARD_CAP';
    return result;
  }
  if (!isSpeakingActivity_(activityType)) {
    addReward_(result, 'REPORT_BASE', Number(config.XP_NON_SPEAKING_REPORT_BASE), 'Latihan non-speaking tercatat.');
    return result;
  }
  addReward_(result, 'REPORT_BASE', Number(config.XP_REPORT_BASE), 'Latihan speaking tercatat.');
  if (report.feedback_applied === true || String(report.feedback_applied).toLowerCase() === 'true') addReward_(result, 'FEEDBACK_APPLIED', Number(config.XP_FEEDBACK_APPLIED), 'Feedback langsung diterapkan.');
  var previousThisWeek = input.previousEligibleReportsThisWeek || [];
  var liveAlreadyRewarded = previousThisWeek.some(function(item) { return String(item.speaking_mode || '').toUpperCase() === 'LIVE_DELIVERY'; });
  if (String(report.speaking_mode || '').toUpperCase() === 'LIVE_DELIVERY' && !liveAlreadyRewarded) addReward_(result, 'LIVE_DELIVERY_WEEKLY', Number(config.XP_LIVE_DELIVERY_WEEKLY), 'Live delivery pertama pekan ini.');
  if (isDurationMatch_(report, config)) addReward_(result, 'DURATION_TARGET', Number(config.XP_DURATION_TARGET), 'Target waktu tercapai.');
  if (hasNumericValue_(report.overall_average) && previous.length === Number(config.GROWTH_BASELINE_REPORTS)) {
    result.growthBaseline = round_(average_(previous.map(function(item) { return Number(item.overall_average); })), 4);
    result.growthDelta = round_(Number(report.overall_average) - result.growthBaseline, 4);
    if (result.growthDelta >= Number(config.GROWTH_LARGE_THRESHOLD)) addReward_(result, 'GROWTH_LARGE', Number(config.XP_GROWTH_LARGE), 'Kemajuan besar dari baseline pribadi.');
    else if (result.growthDelta >= Number(config.GROWTH_SMALL_THRESHOLD)) addReward_(result, 'GROWTH_SMALL', Number(config.XP_GROWTH_SMALL), 'Kemajuan dari baseline pribadi.');
  }
  var scores = deliveryScoreKeys_(report);
  if (scores.every(function(key) { return Number(report[key]) >= 4; })) addReward_(result, 'BALANCED_DELIVERY', Number(config.XP_BALANCED_DELIVERY), 'Balanced delivery.');
  return result;
}

function isSpeakingActivity_(activityType) {
  return String(activityType || 'SPEAKING').toUpperCase() === 'SPEAKING';
}

function hasNumericValue_(value) {
  return value !== '' && value !== null && value !== undefined && !isNaN(Number(value));
}

function isDurationMatch_(report, config) {
  return hasNumericValue_(report.duration_ratio) && Number(report.duration_ratio) >= Number(config.DURATION_RATIO_MIN) && Number(report.duration_ratio) <= Number(config.DURATION_RATIO_MAX);
}

function deliveryScoreKeys_(report) {
  var keys = ['structure_score', 'clarity_score', 'pronunciation_score', 'fluency_score', 'energy_score'];
  if (hasNumericValue_(report.time_score)) keys.push('time_score');
  return keys;
}

function addReward_(result, type, points, reason) {
  result.directTransactions.push({ type: type, points: points, reason: reason, idempotencySuffix: type });
}

function calculateLevel(totalXp) {
  var selected = APP_LEVELS[0];
  APP_LEVELS.forEach(function(level) { if (Number(totalXp) >= level.minimumXp) selected = level; });
  return selected;
}

function calculateStreak(eligibleReports, currentWeekId, weeklyGoalDays) {
  var daySets = {};
  (eligibleReports || []).forEach(function(report) {
    if (!report.week_id || !report.local_date) return;
    daySets[report.week_id] = daySets[report.week_id] || {};
    daySets[report.week_id][report.local_date] = true;
  });
  var qualified = {};
  Object.keys(daySets).forEach(function(weekId) { qualified[weekId] = Object.keys(daySets[weekId]).length >= Number(weeklyGoalDays); });
  var start = qualified[currentWeekId] ? currentWeekId : previousWeekId_(currentWeekId);
  var current = 0;
  while (qualified[start]) { current += 1; start = previousWeekId_(start); }
  var sorted = Object.keys(qualified).sort();
  var best = 0;
  var run = 0;
  sorted.forEach(function(weekId) {
    if (qualified[weekId]) { run += 1; best = Math.max(best, run); }
    else run = 0;
  });
  return { current: current, best: best, qualified: qualified };
}

function evaluateQuestProgress(quest, eligibleReports) {
  var reports = eligibleReports || [];
  if (!quest) return { progress: 0, completed: false };
  var type = quest.rule_type;
  var progress = 0;
  if (type === 'DISTINCT_PRACTICE_DAYS') {
    var days = {}; reports.forEach(function(report) { days[report.local_date] = true; }); progress = Object.keys(days).length;
  } else if (type === 'DURATION_MATCH_COUNT') {
    progress = reports.filter(function(report) { return isDurationMatch_(report, APP_DEFAULTS); }).length;
  } else if (type === 'UNIQUE_TOPIC_COUNT') {
    var topics = {}; reports.forEach(function(report) { topics[String(report.topic || '').trim().toLowerCase()] = true; }); progress = Object.keys(topics).filter(Boolean).length;
  } else if (type === 'BALANCED_REPORT_COUNT') {
    progress = reports.filter(function(report) { return deliveryScoreKeys_(report).every(function(key) { return Number(report[key]) >= 4; }); }).length;
  }
  return { progress: progress, completed: progress >= Number(quest.target_value) };
}

function evaluateBadgeRules(badges, state) {
  var earned = state.earnedBadgeIds || {};
  var count = state.eligibleReports.length;
  var durationCount = state.eligibleReports.filter(function(report) { return isDurationMatch_(report, APP_DEFAULTS); }).length;
  var uniqueTopics = {}; state.eligibleReports.forEach(function(report) { uniqueTopics[String(report.topic || '').trim().toLowerCase()] = true; });
  var growthCount = state.ledger.filter(function(item) { return item.transaction_type === 'GROWTH_SMALL' || item.transaction_type === 'GROWTH_LARGE'; }).length;
  var balancedCount = state.ledger.filter(function(item) { return item.transaction_type === 'BALANCED_DELIVERY'; }).length;
  var feedbackCount = state.ledger.filter(function(item) { return item.transaction_type === 'FEEDBACK_APPLIED'; }).length;
  return (badges || []).filter(function(badge) {
    if (!badge.active || earned[badge.badge_id]) return false;
    var rule = badge.rule_type;
    var options = parseRuleConfig_(badge.rule_config_json);
    if (rule === 'FIRST_REPORT') return count >= 1;
    if (rule === 'FIRST_QUALIFIED_WEEK') return state.streak.current >= 1;
    if (rule === 'STREAK_AT_LEAST') return state.streak.current >= Number(options.target || 0);
    if (rule === 'DURATION_MATCH_COUNT') return durationCount >= Number(options.target || 0);
    if (rule === 'UNIQUE_TOPIC_COUNT') return Object.keys(uniqueTopics).filter(Boolean).length >= Number(options.target || 0);
    if (rule === 'GROWTH_COUNT') return growthCount >= Number(options.target || 0);
    if (rule === 'BALANCED_COUNT') return balancedCount >= Number(options.target || 0);
    if (rule === 'FEEDBACK_COUNT') return feedbackCount >= Number(options.target || 0);
    if (rule === 'MODE_COUNT') return state.eligibleReports.filter(function(report) { return String(report.speaking_mode || 'GENERAL_PRACTICE').toUpperCase() === String(options.mode || '').toUpperCase(); }).length >= Number(options.target || 0);
    if (rule === 'PRACTICE_TO_STAGE') return hasModeJourney_(state.eligibleReports, 'SESSION_REHEARSAL', 'LIVE_DELIVERY');
    if (rule === 'AI_TO_HUMAN') return hasModeJourney_(state.eligibleReports, 'AI_CONVERSATION', 'PEER_CONVERSATION');
    if (rule === 'COMEBACK_DAYS') return state.daysSincePreviousEligible !== null && state.daysSincePreviousEligible >= Number(options.target || 0);
    return false;
  });
}

function hasModeJourney_(reports, firstMode, secondMode) {
  var firstTopics = {};
  for (var index = 0; index < (reports || []).length; index += 1) {
    var report = reports[index];
    var topic = String(report.topic || '').trim().toLowerCase();
    var mode = String(report.speaking_mode || 'GENERAL_PRACTICE').toUpperCase();
    if (!topic) continue;
    if (mode === firstMode) firstTopics[topic] = true;
    if (mode === secondMode && firstTopics[topic]) return true;
  }
  return false;
}

function parseRuleConfig_(value) {
  try { return JSON.parse(value || '{}'); } catch (error) { console.error('Invalid badge rule config: ' + error.message); return {}; }
}
