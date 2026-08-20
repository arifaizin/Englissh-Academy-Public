var APP_DEFAULTS = Object.freeze({
  APP_NAME: 'Academy Arena',
  TIMEZONE: 'Asia/Jakarta',
  WEEKLY_GOAL_DAYS: 2,
  MIN_ACTUAL_MINUTES: 2,
  MAX_REWARDED_REPORTS_PER_CATEGORY_PER_DAY: 1,
  DURATION_RATIO_MIN: 0.8,
  DURATION_RATIO_MAX: 1.2,
  GROWTH_BASELINE_REPORTS: 3,
  GROWTH_SMALL_THRESHOLD: 0.2,
  GROWTH_LARGE_THRESHOLD: 0.5,
  XP_REPORT_BASE: 20,
  XP_NON_SPEAKING_REPORT_BASE: 10,
  XP_DURATION_TARGET: 5,
  XP_GROWTH_SMALL: 5,
  XP_GROWTH_LARGE: 10,
  XP_BALANCED_DELIVERY: 5,
  XP_FEEDBACK_APPLIED: 5,
  XP_LIVE_DELIVERY_WEEKLY: 10,
  LEADERBOARD_LIMIT: 3,
  DUPLICATE_WINDOW_HOURS: 24,
  WEEKLY_RECAP_DAY: 'FRIDAY',
  WEEKLY_RECAP_HOUR: 16,
  PARSER_VERSION: '1.3',
  SCHEMA_VERSION: 3,
  ALLOW_DIRECT_MESSAGE_REPORTS: false,
  MAX_INPUT_LENGTH: 8000,
  MAX_AUDIT_RAW_LENGTH: 2000,
  LOCK_TIMEOUT_MS: 5000,
  MAX_RECAP_MEMBER_LINES: 20,
  CONFIG_CACHE_SECONDS: 300
});

var APP_LEVELS = [
  { level: 1, name: 'First Voice', minimumXp: 0 },
  { level: 2, name: 'Ice Breaker', minimumXp: 100 },
  { level: 3, name: 'Clear Communicator', minimumXp: 250 },
  { level: 4, name: 'Confident Speaker', minimumXp: 450 },
  { level: 5, name: 'Stage Navigator', minimumXp: 700 },
  { level: 6, name: 'Story Crafter', minimumXp: 1000 },
  { level: 7, name: 'Academy Ambassador', minimumXp: 1400 }
];

var SHEET_HEADERS = {
  Spaces: ['space_id', 'space_display_name', 'status', 'timezone', 'weekly_goal_days', 'weekly_recap_enabled', 'weekly_recap_day', 'weekly_recap_hour', 'first_added_at', 'removed_at', 'updated_at'],
  Members: ['member_key', 'space_id', 'user_id', 'display_name', 'status', 'first_seen_at', 'last_report_at', 'last_eligible_report_at', 'total_xp_cached', 'level_cached', 'current_week_streak_cached', 'best_week_streak_cached', 'last_qualified_week_id', 'eligible_report_count_cached', 'updated_at'],
  Reports: ['report_id', 'source_message_id', 'source_thread_id', 'fingerprint_sha256', 'space_id', 'member_key', 'user_id', 'sender_display_name', 'report_name', 'submitted_at', 'local_date', 'week_id', 'topic', 'structure_score', 'clarity_score', 'pronunciation_score', 'fluency_score', 'energy_score', 'time_score', 'overall_average', 'actual_minutes', 'target_minutes', 'duration_ratio', 'effective_percentage', 'strengths', 'improvement_focus', 'phrase_suggestion', 'raw_message', 'parser_version', 'reward_eligible', 'reward_ineligible_reason', 'growth_baseline', 'growth_delta', 'xp_total', 'level_before', 'level_after', 'processing_status', 'response_text', 'created_at', 'updated_at', 'speaking_mode', 'feedback_applied', 'activity_type', 'activity_detail', 'quantity_value', 'quantity_unit', 'secondary_quantity_value', 'secondary_quantity_unit', 'accuracy_percentage', 'campaign_id'],
  XpLedger: ['transaction_id', 'idempotency_key', 'space_id', 'member_key', 'report_id', 'quest_id', 'badge_id', 'transaction_type', 'points', 'reason', 'week_id', 'occurred_at', 'created_at'],
  Badges: ['badge_id', 'badge_name', 'description', 'category', 'rule_type', 'rule_config_json', 'xp_reward', 'active', 'display_order', 'created_at', 'updated_at'],
  MemberBadges: ['member_badge_id', 'idempotency_key', 'space_id', 'member_key', 'badge_id', 'source_report_id', 'earned_at', 'xp_transaction_id', 'created_at'],
  Quests: ['quest_id', 'space_id', 'week_id', 'quest_name', 'description', 'rule_type', 'rule_config_json', 'target_value', 'xp_reward', 'status', 'start_at', 'end_at', 'created_at', 'updated_at'],
  QuestProgress: ['quest_progress_id', 'idempotency_key', 'space_id', 'week_id', 'quest_id', 'member_key', 'progress_value', 'target_value', 'completed', 'completed_at', 'xp_transaction_id', 'updated_at'],
  WeeklySnapshots: ['snapshot_id', 'recap_run_id', 'space_id', 'week_id', 'member_key', 'display_name', 'valid_report_count', 'eligible_report_count', 'distinct_practice_days', 'weekly_xp', 'overall_average', 'structure_average', 'clarity_average', 'pronunciation_average', 'fluency_average', 'energy_average', 'time_average', 'overall_delta_vs_previous_week', 'week_streak', 'weekly_rank', 'quest_completed', 'generated_at'],
  RecapRuns: ['recap_run_id', 'idempotency_key', 'space_id', 'week_id', 'run_type', 'status', 'content_hash', 'chat_message_id', 'error_code', 'error_message', 'started_at', 'completed_at', 'created_at'],
  Campaigns: ['campaign_id', 'space_id', 'campaign_name', 'start_local_date', 'end_local_date', 'enrollment_end_local_date', 'status', 'score_rule', 'top_rank_limit', 'created_at', 'updated_at'],
  CampaignMembers: ['campaign_member_id', 'campaign_id', 'space_id', 'member_key', 'display_name', 'enrollment_status', 'eligible_for_award', 'enrolled_at', 'exemption_reason', 'created_at', 'updated_at'],
  CampaignSnapshots: ['snapshot_id', 'campaign_id', 'space_id', 'member_key', 'display_name', 'rank', 'campaign_xp', 'distinct_practice_days', 'qualified_weeks', 'first_activity_at', 'award_eligible', 'snapshot_at'],
  Config: ['key', 'value', 'value_type', 'description', 'updated_at'],
  AuditLog: ['log_id', 'timestamp', 'severity', 'action', 'space_id', 'member_key', 'report_id', 'source_message_id', 'details_json']
};

var COMMAND_IDS = { REPORT: 1, PROFILE: 2, LEADERBOARD: 3, RECAP: 4, HELP: 5 };

// Every deployment must provide its own data store through Script Properties.
var DEPLOYMENT_DEFAULTS = Object.freeze({
  SPREADSHEET_ID: ''
});

function getRuntimeSettings_() {
  var properties = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: properties.getProperty('SPREADSHEET_ID') || DEPLOYMENT_DEFAULTS.SPREADSHEET_ID,
    environment: properties.getProperty('APP_ENV') || 'development',
    allowedSpaceIds: splitCsv_(properties.getProperty('ALLOWED_SPACE_IDS')),
    adminUserIds: splitCsv_(properties.getProperty('ADMIN_USER_IDS')),
    scheduledPostMode: properties.getProperty('SCHEDULED_POST_MODE') || 'DISABLED',
    serviceAccountEmail: properties.getProperty('SERVICE_ACCOUNT_EMAIL'),
    serviceAccountPrivateKey: properties.getProperty('SERVICE_ACCOUNT_PRIVATE_KEY')
  };
}

function getAppConfig_() {
  var defaults = cloneObject_(APP_DEFAULTS);
  if (typeof CacheService === 'undefined' || typeof SpreadsheetApp === 'undefined') return defaults;
  var cache = CacheService.getScriptCache();
  var cached = cache.get('app-config-v1');
  if (cached) return JSON.parse(cached);
  try {
    var rows = getRepository_().readObjects_('Config');
    rows.forEach(function(row) {
      if (Object.prototype.hasOwnProperty.call(defaults, row.key)) defaults[row.key] = coerceConfigValue_(row.value, row.value_type, defaults[row.key]);
    });
    cache.put('app-config-v1', JSON.stringify(defaults), Number(defaults.CONFIG_CACHE_SECONDS));
  } catch (error) {
    console.error('Config fallback: ' + error.message);
  }
  return defaults;
}

function coerceConfigValue_(value, type, fallback) {
  if (type === 'integer') return Number.isInteger(Number(value)) ? Number(value) : fallback;
  if (type === 'decimal') return Number.isFinite(Number(value)) ? Number(value) : fallback;
  if (type === 'boolean') return String(value).toLowerCase() === 'true';
  return value === undefined || value === null || value === '' ? fallback : String(value);
}
