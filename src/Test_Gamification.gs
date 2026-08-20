function testRewardFirstReport_() {
  var parsed = parsePracticeReport(validReportFixture_(), APP_DEFAULTS).value;
  var reward = calculateReportRewards({ report: parsed, previousEligibleReports: [], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertTrue_(reward.rewardEligible, 'First report should be eligible.');
  assertEqual_(reward.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 25);
}

function testRewardDailyCap_() {
  var parsed = parsePracticeReport(validReportFixture_(), APP_DEFAULTS).value;
  var reward = calculateReportRewards({ report: parsed, previousEligibleReports: [], eligibleReportsOnLocalDate: [{}], config: APP_DEFAULTS });
  assertTrue_(!reward.rewardEligible, 'Second report today should not be eligible.');
  assertEqual_(reward.ineligibleReason, 'DAILY_SPEAKING_REWARD_CAP');
}

function testRewardDailyCategoryCaps_() {
  var speaking = parsePracticeReport(reportWithoutTimingFixture_(), APP_DEFAULTS).value;
  var listening = parsePracticeReport('listening podcast 1 menit', APP_DEFAULTS).value;
  var speakingAfterListening = calculateReportRewards({ report: speaking, previousEligibleReports: [], eligibleReportsOnLocalDate: [{ activity_type: 'LISTENING' }], config: APP_DEFAULTS });
  var listeningAfterSpeaking = calculateReportRewards({ report: listening, previousEligibleReports: [], eligibleReportsOnLocalDate: [{ activity_type: 'SPEAKING' }], config: APP_DEFAULTS });
  var secondListening = calculateReportRewards({ report: listening, previousEligibleReports: [], eligibleReportsOnLocalDate: [{ activity_type: 'READING' }], config: APP_DEFAULTS });
  assertEqual_(speakingAfterListening.directTransactions[0].points, 20, 'Speaking should remain available after a non-speaking activity.');
  assertEqual_(listeningAfterSpeaking.directTransactions[0].points, 10, 'Non-speaking should remain available after a speaking activity.');
  assertTrue_(!secondListening.rewardEligible, 'A second non-speaking activity should be capped.');
  assertEqual_(secondListening.ineligibleReason, 'DAILY_NON_SPEAKING_REWARD_CAP');
}

function testRewardWithoutTiming_() {
  var parsed = parsePracticeReport(reportWithoutTimingFixture_(), APP_DEFAULTS).value;
  var reward = calculateReportRewards({ report: parsed, previousEligibleReports: [], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertTrue_(reward.rewardEligible, 'Missing timing should not make a report ineligible.');
  assertEqual_(reward.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 20);
  assertTrue_(!reward.directTransactions.some(function(item) { return item.type === 'DURATION_TARGET'; }), 'Duration bonus should be skipped.');
}

function testRewardCompactActivity_() {
  var parsed = parsePracticeReport('listening podcast 1 menit', APP_DEFAULTS).value;
  var reward = calculateReportRewards({ report: parsed, previousEligibleReports: [{ overall_average: 4 }, { overall_average: 4 }, { overall_average: 4 }], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertTrue_(reward.rewardEligible, 'Optional passive-activity duration must not block XP.');
  assertEqual_(reward.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 10);
  assertEqual_(reward.growthBaseline, null, 'Unscored activities must not enter speaking growth calculations.');
}

function testGrowthAndBalanced_() {
  var parsed = parsePracticeReport(validReportFixture_().replace('Pronunciation 3/5', 'Pronunciation 5/5'), APP_DEFAULTS).value;
  var previous = [{ overall_average: 3.5 }, { overall_average: 3.5 }, { overall_average: 3.5 }];
  var reward = calculateReportRewards({ report: parsed, previousEligibleReports: previous, eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertTrue_(reward.directTransactions.some(function(item) { return item.type === 'GROWTH_LARGE'; }), 'Should earn large growth.');
  assertTrue_(reward.directTransactions.some(function(item) { return item.type === 'BALANCED_DELIVERY'; }), 'Should earn balanced delivery.');
}

function testSpeakingModeRewards_() {
  var aiReport = parsePracticeReport(reportWithoutTimingFixture_().replace('\n🗣', '\n🎯 Mode: AI Conversation\n🔁 Feedback diterapkan: Ya\n🗣'), APP_DEFAULTS).value;
  var aiReward = calculateReportRewards({ report: aiReport, previousEligibleReports: [], previousEligibleReportsThisWeek: [], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertEqual_(aiReward.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 25, 'Applied feedback should add 5 XP.');
  var liveReport = parsePracticeReport(reportWithoutTimingFixture_().replace('\n🗣', '\n🎯 Mode: Live Delivery\n🗣'), APP_DEFAULTS).value;
  var firstLive = calculateReportRewards({ report: liveReport, previousEligibleReports: [], previousEligibleReportsThisWeek: [], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertEqual_(firstLive.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 30, 'First weekly live delivery should add 10 XP.');
  var secondLive = calculateReportRewards({ report: liveReport, previousEligibleReports: [], previousEligibleReportsThisWeek: [{ speaking_mode: 'LIVE_DELIVERY' }], eligibleReportsOnLocalDate: [], config: APP_DEFAULTS });
  assertEqual_(secondLive.directTransactions.reduce(function(total, item) { return total + item.points; }, 0), 20, 'Live bonus should be capped to once per week.');
}

function testModeBadgeRules_() {
  var badges = [
    { badge_id: 'STAGE', active: true, rule_type: 'MODE_COUNT', rule_config_json: '{"mode":"LIVE_DELIVERY","target":1}' },
    { badge_id: 'P2S', active: true, rule_type: 'PRACTICE_TO_STAGE', rule_config_json: '{}' },
    { badge_id: 'A2H', active: true, rule_type: 'AI_TO_HUMAN', rule_config_json: '{}' },
    { badge_id: 'FB', active: true, rule_type: 'FEEDBACK_COUNT', rule_config_json: '{"target":3}' }
  ];
  var reports = [
    { topic: 'Roadmap', speaking_mode: 'SESSION_REHEARSAL' }, { topic: 'Roadmap', speaking_mode: 'LIVE_DELIVERY' },
    { topic: 'Career', speaking_mode: 'AI_CONVERSATION' }, { topic: 'Career', speaking_mode: 'PEER_CONVERSATION' }
  ];
  var ledger = [{ transaction_type: 'FEEDBACK_APPLIED' }, { transaction_type: 'FEEDBACK_APPLIED' }, { transaction_type: 'FEEDBACK_APPLIED' }];
  var earned = evaluateBadgeRules(badges, { earnedBadgeIds: {}, eligibleReports: reports, ledger: ledger, streak: { current: 0 }, daysSincePreviousEligible: 0 });
  assertEqual_(earned.length, 4, 'Mode counts and cross-mode journeys should unlock their badges.');
}

function testStreak_() {
  var reports = [
    { week_id: '2026-08-03', local_date: '2026-08-03' }, { week_id: '2026-08-03', local_date: '2026-08-05' },
    { week_id: '2026-08-10', local_date: '2026-08-10' }, { week_id: '2026-08-10', local_date: '2026-08-12' }
  ];
  var streak = calculateStreak(reports, '2026-08-10', 2);
  assertEqual_(streak.current, 2);
  assertEqual_(streak.best, 2);
}

function testQuest_() {
  var quest = { rule_type: 'DISTINCT_PRACTICE_DAYS', target_value: 2 };
  var result = evaluateQuestProgress(quest, [{ local_date: '2026-08-10' }, { local_date: '2026-08-12' }]);
  assertEqual_(result.progress, 2);
  assertTrue_(result.completed, 'Quest should complete.');
}
