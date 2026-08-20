import fs from 'node:fs/promises';
import path from 'node:path';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

const outputDir = path.resolve('outputs', 'academy-arena');
const outputPath = path.join(outputDir, 'academy-arena-data-store.xlsx');

const headers = {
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

const workbook = Workbook.create();
for (const [name, headerRow] of Object.entries(headers)) {
  const sheet = workbook.worksheets.add(name);
  const endColumn = String.fromCharCode(64 + Math.min(headerRow.length, 26));
  sheet.getRange(`A1:${endColumn}1`).values = [headerRow];
  const headerRange = sheet.getRange(`A1:${endColumn}1`);
  headerRange.format = { fill: '#E5E7EB', font: { bold: true, color: '#111827' }, wrapText: true, borders: { preset: 'outside', style: 'thin', color: '#D1D5DB' } };
  headerRange.format.rowHeight = 30;
  headerRange.format.columnWidth = 18;
  sheet.freezePanes.freezeRows(1);
  sheet.showGridLines = true;
}

await fs.mkdir(outputDir, { recursive: true });
const summary = await workbook.inspect({ kind: 'sheet', include: 'id,name', maxChars: 4000 });
console.log(summary.ndjson);
const preview = await workbook.render({ sheetName: 'Reports', range: 'A1:AN3', scale: 1, format: 'png' });
await fs.writeFile(path.join(outputDir, 'reports-preview.png'), new Uint8Array(await preview.arrayBuffer()));
const file = await SpreadsheetFile.exportXlsx(workbook);
await file.save(outputPath);
console.log(outputPath);
