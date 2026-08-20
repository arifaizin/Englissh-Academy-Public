function runAllTests() {
  var tests = [testParserCanonical_, testParserValidation_, testParserWithoutTiming_, testParserWithoutReportName_, testParserSpeakingMode_, testParserInvalidMode_, testParserModeWithInlineTopic_, testParserTopicOptional_, testParserCompactVocabulary_, testParserCompactVocabularyCounts_, testParserOtherCompactActivities_, testParserUnknownCompactActivity_, testMentionReportRouting_, testRewardFirstReport_, testRewardDailyCap_, testRewardDailyCategoryCaps_, testRewardWithoutTiming_, testRewardCompactActivity_, testGrowthAndBalanced_, testSpeakingModeRewards_, testModeBadgeRules_, testStreak_, testQuest_, testSheetDateNormalization_, testReportSuccessMessage_, testReportDailyCapMessage_, testCompactActivitySuccessMessage_, testHelpMessage_, testProfileMessage_, testLeaderboardMessage_, testLifetimeLeaderboardMessage_, testCampaignLeaderboardMessage_, testRecapMessage_];
  var failures = [];
  tests.forEach(function(test) {
    try { test(); console.log('PASS ' + test.name); }
    catch (error) { failures.push(test.name + ': ' + error.message); console.error('FAIL ' + test.name + ': ' + error.stack); }
  });
  if (failures.length) throw new Error(failures.join('\n'));
  return { passed: tests.length, failed: 0 };
}

function testSheetDateNormalization_() {
  assertEqual_(normalizeSheetValue_('week_id', new Date('2026-08-10T00:00:00Z')), '2026-08-10');
  assertEqual_(normalizeSheetValue_('points', 20), 20);
}

function testMentionReportRouting_() {
  assertEqual_(getCommand_({ message: { argumentText: 'vocabulary recall 80% accurate' } }), 'REPORT');
  assertEqual_(getCommand_({ message: { argumentText: 'laporan reading 12 halaman' } }), 'REPORT');
  assertEqual_(getCommand_({ message: { argumentText: 'profil' } }), 'PROFILE');
  assertEqual_(getCommand_({ message: { argumentText: 'halo' } }), 'HELP');
}

function testReportSuccessMessage_() {
  var response = formatReportSuccess_(
    { displayName: 'Dedy' },
    { total_xp_cached: 112 },
    { rewardEligible: true, durationRatio: '', directTransactions: [{ points: 20, reason: 'Latihan tercatat.' }] },
    { questXp: 25, badges: [{ badge_name: 'First Step', description: 'Laporan eligible pertama.', category: 'MILESTONE', xp_reward: 10 }], weekDistinctDays: 2, weeklyGoalDays: 2, levelBefore: APP_LEVELS[0], isNewBestStreak: true, phraseSuggestion: '“Let me walk you through it.”', speakingMode: 'AI_CONVERSATION' },
    APP_LEVELS[1],
    { current: 1, best: 1 }
  );
  assertTrue_(response.indexOf('⭐ +55 XP') !== -1, 'Total session XP should include direct, quest, and badge rewards.');
  assertTrue_(response.indexOf('Mode: AI Conversation') !== -1, 'Speaking mode should be visible in the reward response.');
  assertTrue_(response.indexOf('⚔️ LEVEL UP! Lv.1 → Lv.2') !== -1, 'Level-up moment should be shown.');
  assertTrue_(response.indexOf('🏅 Badge baru') !== -1, 'Badge unlock should be shown.');
  assertTrue_(response.indexOf('[□□□□□□□□□□] 12/150 XP') !== -1, 'Level progress should use XP inside the current level.');
  assertTrue_(response.indexOf('“Let me walk you through it.”') !== -1, 'Suggested phrase should be shown once with clean quotes.');
}

function testReportDailyCapMessage_() {
  var response = formatReportSuccess_(
    { displayName: 'Dedy' },
    { total_xp_cached: 20 },
    { rewardEligible: false, ineligibleReason: 'DAILY_SPEAKING_REWARD_CAP', durationRatio: '', directTransactions: [] },
    { questXp: 0, badges: [], weekDistinctDays: 1, weeklyGoalDays: 2, levelBefore: APP_LEVELS[0], isNewBestStreak: false, phraseSuggestion: '' },
    APP_LEVELS[0],
    { current: 0, best: 0 }
  );
  assertTrue_(response.indexOf('tanpa XP tambahan') !== -1, 'Daily cap should be explained clearly.');
  assertTrue_(response.indexOf('⭐ +0 XP') === -1, 'Daily cap response should not celebrate zero XP.');
}

function testCompactActivitySuccessMessage_() {
  var response = formatReportSuccess_(
    { displayName: 'Dedy' },
    { total_xp_cached: 20 },
    { rewardEligible: true, durationRatio: '', directTransactions: [{ points: 20, reason: 'Latihan tercatat.' }] },
    { questXp: 0, badges: [], weekDistinctDays: 1, weeklyGoalDays: 2, levelBefore: APP_LEVELS[0], isNewBestStreak: false, phraseSuggestion: '', activityType: 'VOCABULARY', accuracyPercentage: 80 },
    APP_LEVELS[0],
    { current: 0, best: 0 }
  );
  assertTrue_(response.indexOf('Aktivitas: Vocabulary') !== -1, 'Compact activity should not be labeled as a speaking mode.');
  assertTrue_(response.indexOf('Accuracy 80%') !== -1, 'Provided optional metrics should be echoed back.');
}

function testHelpMessage_() {
  var response = helpMessage_();
  assertTrue_(response.indexOf('ACADEMY ARENA GUIDE') !== -1, 'Help should use the shared game identity.');
  ['/laporan', '/profil', '/peringkat', '/rekap', '/bantuan'].forEach(function(command) { assertTrue_(response.indexOf(command) !== -1, 'Help should list ' + command); });
}

function testProfileMessage_() {
  var response = formatProfileText_({
    member: { display_name: 'Rani', total_xp_cached: 120, current_week_streak_cached: 2, best_week_streak_cached: 3, eligible_report_count_cached: 8 },
    level: APP_LEVELS[1], distinctDays: 2, weeklyGoalDays: 2,
    quest: { quest_name: 'Two-Day Momentum', target_value: 2 },
    questProgress: { progress_value: 2, completed: true },
    latestBadge: { badge_name: 'Week Ready' }, modeCounts: { AI_CONVERSATION: 1, PEER_CONVERSATION: 1 }, activityCounts: { SPEAKING: 2, VOCABULARY: 1 }
  });
  assertTrue_(response.indexOf('PLAYER CARD') !== -1, 'Profile should render as a Player Card.');
  assertTrue_(response.indexOf('Two-Day Momentum 2/2') !== -1, 'Profile should show quest progress.');
  assertTrue_(response.indexOf('Badge terbaru: Week Ready') !== -1, 'Profile should show the badge name.');
}

function testLeaderboardMessage_() {
  var rows = [
    { member: { member_key: 'a', display_name: 'Rani' }, xp: 80, days: 2 },
    { member: { member_key: 'b', display_name: 'Dedy' }, xp: 60, days: 2 },
    { member: { member_key: 'c', display_name: 'Ayu' }, xp: 40, days: 1 },
    { member: { member_key: 'me', display_name: 'Arif' }, xp: 20, days: 1 }
  ];
  var response = formatLeaderboardText_(rows, 'me', '2026-08-10', 3);
  assertTrue_(response.indexOf('WEEKLY ARENA') !== -1, 'Leaderboard should use the shared game identity.');
  assertTrue_(response.indexOf('Posisimu: #4') !== -1, 'Leaderboard should show the current member position.');
}

function testLifetimeLeaderboardMessage_() {
  var rows = buildLifetimeRanking_({ readObjects_: function(name) {
    if (name === 'Members') return [
      { space_id: 'space-a', member_key: 'rani', display_name: 'Rani', status: 'ACTIVE' },
      { space_id: 'space-a', member_key: 'ded', display_name: 'Dedy', status: 'ACTIVE' },
      { space_id: 'space-b', member_key: 'other', display_name: 'Other', status: 'ACTIVE' }
    ];
    if (name === 'XpLedger') return [
      { space_id: 'space-a', member_key: 'rani', points: 20 },
      { space_id: 'space-a', member_key: 'rani', points: 10 },
      { space_id: 'space-a', member_key: 'ded', points: 25 },
      { space_id: 'space-b', member_key: 'other', points: 999 }
    ];
    if (name === 'Reports') return [
      { space_id: 'space-a', member_key: 'rani', reward_eligible: true },
      { space_id: 'space-a', member_key: 'ded', reward_eligible: true },
      { space_id: 'space-b', member_key: 'other', reward_eligible: true }
    ];
    return [];
  } }, 'space-a');
  var response = formatLifetimeLeaderboardText_(rows, 'ded', 3);
  assertEqual_(rows[0].member.display_name, 'Rani', 'Lifetime board should rank total ledger XP inside the current space.');
  assertEqual_(rows[0].xp, 30, 'Lifetime board should include every XP transaction type.');
  assertTrue_(response.indexOf('ALL-TIME ARENA') !== -1, 'Lifetime leaderboard should have a distinct title.');
  assertTrue_(response.indexOf('Posisimu: #2') !== -1, 'Lifetime leaderboard should show the current member position.');
}

function testCampaignLeaderboardMessage_() {
  var campaign = { campaign_id: 'BATCH_1_20260819', campaign_name: 'Academy Batch 1', start_local_date: '2026-08-19', end_local_date: '2026-09-15', top_rank_limit: 3 };
  var rows = buildCampaignRanking_({ readObjects_: function(name) {
    if (name === 'CampaignMembers') return [{ campaign_id: campaign.campaign_id, member_key: 'rani', display_name: 'Rani', enrollment_status: 'ENROLLED', eligible_for_award: true }, { campaign_id: campaign.campaign_id, member_key: 'ded', display_name: 'Dedy', enrollment_status: 'ENROLLED', eligible_for_award: true }];
    if (name === 'Reports') return [{ campaign_id: campaign.campaign_id, report_id: 'r1', member_key: 'rani', reward_eligible: true, local_date: '2026-08-19', week_id: '2026-08-17', submitted_at: '2026-08-19T01:00:00Z' }, { campaign_id: campaign.campaign_id, report_id: 'r2', member_key: 'rani', reward_eligible: true, local_date: '2026-08-20', week_id: '2026-08-17', submitted_at: '2026-08-20T01:00:00Z' }, { campaign_id: campaign.campaign_id, report_id: 'd1', member_key: 'ded', reward_eligible: true, local_date: '2026-08-19', week_id: '2026-08-17', submitted_at: '2026-08-19T02:00:00Z' }];
    if (name === 'XpLedger') return [{ report_id: 'r1', member_key: 'rani', transaction_type: 'REPORT_BASE', points: 20 }, { report_id: 'r2', member_key: 'rani', transaction_type: 'QUEST_REWARD', points: 25 }, { report_id: 'r2', member_key: 'rani', transaction_type: 'BADGE_REWARD', points: 10 }, { report_id: 'd1', member_key: 'ded', transaction_type: 'REPORT_BASE', points: 20 }];
    return [];
  } }, campaign);
  assertEqual_(rows[0].member.display_name, 'Rani', 'Campaign should rank eligible campaign XP and exclude badge XP.');
  assertEqual_(rows[0].xp, 45, 'Campaign XP should include report and quest rewards only.');
  assertEqual_(rows[0].qualifiedWeeks, 1, 'Campaign should count qualified weeks from distinct local dates.');
  assertTrue_(formatCampaignLeaderboardText_(campaign, rows, 'ded').indexOf('Posisimu: #2') !== -1, 'Campaign board should show the member position.');
}

function testRecapMessage_() {
  var response = formatRecapText_({ weekId: '2026-08-10', activeMembers: 4, reportCount: 6, eligibleCount: 5, distinctDays: 3, xp: 180, deliveryAverage: 3.8, strength: 'Clarity', focus: 'Pronunciation', modeCounts: { AI_CONVERSATION: 3, LIVE_DELIVERY: 2 }, activityCounts: { SPEAKING: 3, VOCABULARY: 2 }, mvpName: 'Rani', mvpXp: 80 });
  assertTrue_(response.indexOf('WEEKLY ACADEMY RECAP') !== -1, 'Recap should use the shared game identity.');
  assertTrue_(response.indexOf('MVP pekan ini: Rani') !== -1, 'Recap should celebrate the weekly MVP.');
  assertTrue_(response.indexOf('Rata-rata delivery: 3.8/5') !== -1, 'Recap should format delivery average.');
  assertTrue_(response.indexOf('Speaking 3') !== -1, 'Recap should show the activity mix.');
}

function assertTrue_(condition, message) {
  if (!condition) throw new Error(message || 'Expected true.');
}

function assertEqual_(actual, expected, message) {
  if (actual !== expected) throw new Error((message || 'Values differ.') + ' expected=' + expected + ' actual=' + actual);
}
