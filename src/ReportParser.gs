function parsePracticeReport(rawText, config) {
  var options = config || APP_DEFAULTS;
  var raw = String(rawText || '');
  if (raw.length > Number(options.MAX_INPUT_LENGTH)) return parseFailure_([{ field: 'report', code: 'E_INPUT_TOO_LONG', message: 'Laporan terlalu panjang.' }], raw, options);
  var text = normalizeReportText_(raw);
  var compact = parseCompactActivity_(text, options);
  if (compact) return compact;
  if (!isStructuredSpeakingReport_(text)) return parseFailure_([{ field: 'activity_type', code: 'UNKNOWN_ACTIVITY', message: 'Jenis aktivitas belum dikenali. Gunakan speaking, listening, reading, vocabulary, writing, atau shadowing.' }], text, options);
  var lines = text.split('\n').map(normalizeLine_).filter(Boolean);
  var errors = [];
  var rawMode = findLineValue_(lines, /(?:Speaking\s+Mode|Jenis\s+Speaking|Mode)\s*:\s*(.+)$/i);
  var rawFeedback = findLineValue_(lines, /(?:Feedback\s+diterapkan|Applied\s+Feedback|Coba\s+ulang)\s*:\s*(.+)$/i);
  var explicitTopic = findLineValue_(lines, /(?:Topik)\s*:\s*(.+)$/i);
  var report = {
    report_name: findLineValue_(lines, /(?:Laporan\s+Latihan)\s*(?:[|•:\-])?\s*(.+)$/i),
    topic: explicitTopic || inferTopicFromMode_(rawMode),
    strengths: findLineValue_(lines, /(?:Kekuatan)\s*:\s*(.+)$/i),
    improvement_focus: findLineValue_(lines, /(?:Fokus\s+perbaikan)\s*:\s*(.+)$/i),
    phrase_suggestion: cleanQuote_(findLineValue_(lines, /(?:Coba\s+pakai)\s*:\s*(.+)$/i)),
    speaking_mode: normalizeSpeakingMode_(rawMode),
    feedback_applied: normalizeOptionalBoolean_(rawFeedback),
    activity_type: 'SPEAKING',
    activity_detail: '',
    quantity_value: '',
    quantity_unit: '',
    secondary_quantity_value: '',
    secondary_quantity_unit: '',
    accuracy_percentage: '',
    time_score: '',
    actual_minutes: '',
    target_minutes: '',
    duration_ratio: '',
    effective_percentage: '',
    normalized_text: text,
    parser_version: options.PARSER_VERSION || '1.0'
  };
  if (rawMode && !report.speaking_mode) errors.push({ field: 'speaking_mode', code: 'INVALID_MODE', message: 'Mode speaking belum dikenali. Gunakan AI Conversation, Peer Conversation, Session Rehearsal, Live Delivery, Workplace Speaking, atau Teach Back.' });
  if (rawFeedback && report.feedback_applied === '') errors.push({ field: 'feedback_applied', code: 'INVALID_BOOLEAN', message: 'Feedback diterapkan harus bernilai Ya atau Tidak.' });
  if (!rawMode) report.speaking_mode = 'GENERAL_PRACTICE';
  if (!rawFeedback) report.feedback_applied = false;
  ['strengths', 'improvement_focus', 'phrase_suggestion'].forEach(function(field) {
    if (!report[field]) errors.push({ field: field, code: 'REQUIRED', message: labelForField_(field) + ' belum ditemukan.' });
  });
  var joined = lines.join(' ');
  var rubric = [
    ['structure_score', '(?:Struktur|Structure)'], ['clarity_score', 'Clarity'], ['pronunciation_score', 'Pronunciation'],
    ['fluency_score', 'Fluency'], ['energy_score', 'Energy'], ['time_score', '(?:Waktu|Time)']
  ];
  rubric.forEach(function(item) {
    var match = joined.match(new RegExp(item[1] + '\\s*:?\\s*(\\d+)\\s*\\/\\s*5', 'i'));
    if (!match && item[0] !== 'time_score') errors.push({ field: item[0], code: 'REQUIRED', message: labelForField_(item[0]) + ' belum ditemukan.' });
    else {
      if (match) {
        report[item[0]] = Number(match[1]);
        if (report[item[0]] < 1 || report[item[0]] > 5) errors.push({ field: item[0], code: 'OUT_OF_RANGE', message: labelForField_(item[0]) + ' harus bernilai 1-5.' });
      }
    }
  });
  var duration = joined.match(/Waktu\s*:\s*(\d+(?:[\.,]\d+)?)\s*(?:m|menit)?\s*\(\s*target\s*(\d+(?:[\.,]\d+)?)\s*(?:m|menit)?\s*\)/i);
  if (duration) {
    report.actual_minutes = toNumber_(duration[1]);
    report.target_minutes = toNumber_(duration[2]);
    if (report.actual_minutes <= 0 || report.actual_minutes > 180) errors.push({ field: 'actual_minutes', code: 'OUT_OF_RANGE', message: 'Waktu aktual harus lebih dari 0 dan maksimal 180 menit.' });
    if (report.target_minutes <= 0 || report.target_minutes > 180) errors.push({ field: 'target_minutes', code: 'OUT_OF_RANGE', message: 'Target waktu harus lebih dari 0 dan maksimal 180 menit.' });
  }
  var percentage = joined.match(/bicara\s+efektif\s*(?:[±~+\-]\s*)?(\d{1,3})\s*%/i);
  if (percentage) {
    report.effective_percentage = Number(percentage[1]);
    if (report.effective_percentage < 0 || report.effective_percentage > 100) errors.push({ field: 'effective_percentage', code: 'OUT_OF_RANGE', message: 'Bicara efektif harus bernilai 0-100%.' });
  }
  if (report.topic && report.topic.length > 300) errors.push({ field: 'topic', code: 'TOO_LONG', message: 'Topik maksimal 300 karakter.' });
  if (errors.length) return parseFailure_(errors, text, options);
  var scoreValues = [report.structure_score, report.clarity_score, report.pronunciation_score, report.fluency_score, report.energy_score];
  if (report.time_score !== '') scoreValues.push(report.time_score);
  report.overall_average = round_(average_(scoreValues), 4);
  if (report.actual_minutes !== '' && report.target_minutes !== '') report.duration_ratio = round_(report.actual_minutes / report.target_minutes, 4);
  return { ok: true, value: report, normalizedText: text, parserVersion: report.parser_version };
}

function normalizeReportText_(raw) {
  return String(raw || '').replace(/\r\n?/g, '\n').replace(/\uFE0F/g, '').split('\n')
    .filter(function(line) { return !/^\s*#laporan\s*$/i.test(line) && !/^\s*@[^\n]+#laporan\s*$/i.test(line); })
    .join('\n').replace(/^\s*\/laporan\b\s*/i, '').trim();
}

function parseCompactActivity_(text, options) {
  var cleaned = String(text || '').replace(/#laporan\b/ig, '').replace(/<users\/[^>]+>/ig, '').trim();
  if (!cleaned || isStructuredSpeakingReport_(cleaned)) return null;
  var activity = detectActivity_(cleaned);
  if (!activity) return null;
  var report = emptyCompactReport_(cleaned, activity, options);
  var minutes = findMetric_(cleaned, ['m', 'min', 'mins', 'minute', 'minutes', 'menit']);
  var pages = findMetric_(cleaned, ['page', 'pages', 'halaman', 'hlm']);
  var words = findMetric_(cleaned, ['word', 'words', 'kata']);
  var recalled = findMetric_(cleaned, ['recall', 'recalled', 'remembered', 'benar']);
  var missed = findMetric_(cleaned, ['miss', 'missed', 'lupa', 'salah']);
  var accuracy = findPercentage_(cleaned);

  if (activity.type === 'VOCABULARY') {
    setMetric_(report, recalled, 'recalled', false);
    setMetric_(report, missed, 'missed', true);
    if (accuracy === '' && recalled !== '' && missed !== '' && Number(recalled) + Number(missed) > 0) accuracy = round_(Number(recalled) / (Number(recalled) + Number(missed)) * 100, 2);
    report.accuracy_percentage = accuracy;
  } else if (activity.type === 'READING') {
    setMetric_(report, pages, 'pages', false);
    setMetric_(report, minutes, 'minutes', pages !== '');
    report.actual_minutes = minutes;
  } else if (activity.type === 'WRITING') {
    setMetric_(report, words, 'words', false);
    setMetric_(report, minutes, 'minutes', words !== '');
    report.actual_minutes = minutes;
  } else {
    setMetric_(report, minutes, 'minutes', false);
    report.actual_minutes = minutes;
  }
  return { ok: true, value: report, normalizedText: cleaned, parserVersion: report.parser_version };
}

function isStructuredSpeakingReport_(text) {
  return /(?:Laporan\s+Latihan|Topik\s*:|Kekuatan\s*:|Fokus\s+perbaikan\s*:|Coba\s+pakai\s*:|(?:Struktur|Structure)\s*:?\s*\d+\s*\/\s*5)/i.test(text);
}

function detectActivity_(text) {
  var value = String(text || '').toLowerCase();
  if (/\b(?:vocab(?:ulary)?|kosakata|flashcards?)\b/.test(value)) return { type: 'VOCABULARY', label: 'Vocabulary' };
  if (/\b(?:shadow(?:ing)?|menirukan|repeat\s+after)\b/.test(value)) return { type: 'SHADOWING', label: 'Shadowing' };
  if (/\b(?:read(?:ing)?|baca|membaca|book|buku|article|artikel)\b/.test(value)) return { type: 'READING', label: 'Reading' };
  if (/\b(?:writ(?:e|ing)|menulis|journal|jurnal|essay|esai)\b/.test(value)) return { type: 'WRITING', label: 'Writing' };
  if (/\b(?:listen(?:ing)?|podcast|audio\s*book|audiobook|watch(?:ing)?|menonton|video)\b/.test(value)) return { type: 'LISTENING', label: 'Listening' };
  var mode = detectCompactSpeakingMode_(value);
  if (mode) return { type: 'SPEAKING', label: speakingModeLabel_(mode), speakingMode: mode };
  return null;
}

function detectCompactSpeakingMode_(value) {
  var aliases = [
    [/\b(?:ai\s+(?:conversation|voice)|diskusi\s+(?:dengan\s+)?ai|ngobrol\s+(?:dengan\s+)?ai)\b/, 'AI_CONVERSATION'],
    [/\b(?:peer\s+conversation|ngobrol\s+(?:dengan\s+|sama\s+)?teman|percakapan\s+(?:dengan\s+)?teman)\b/, 'PEER_CONVERSATION'],
    [/\b(?:session\s+rehearsal|rehearsal|latihan\s+(?:sesi|presentasi))\b/, 'SESSION_REHEARSAL'],
    [/\b(?:live\s+delivery|deliver\s+sesi|presentasi\s+langsung)\b/, 'LIVE_DELIVERY'],
    [/\b(?:workplace\s+speaking|meeting|standup)\b/, 'WORKPLACE_SPEAKING'],
    [/\b(?:teach\s*back|retelling|menjelaskan\s+kembali)\b/, 'TEACH_BACK'],
    [/\b(?:speaking|berbicara|presentasi)\b/, 'GENERAL_PRACTICE']
  ];
  for (var index = 0; index < aliases.length; index += 1) if (aliases[index][0].test(value)) return aliases[index][1];
  return '';
}

function emptyCompactReport_(text, activity, options) {
  return {
    report_name: '', topic: activity.label, strengths: '', improvement_focus: '', phrase_suggestion: '',
    speaking_mode: activity.speakingMode || '', feedback_applied: false, activity_type: activity.type,
    activity_detail: String(text || '').slice(0, 300), quantity_value: '', quantity_unit: '',
    secondary_quantity_value: '', secondary_quantity_unit: '', accuracy_percentage: '',
    structure_score: '', clarity_score: '', pronunciation_score: '', fluency_score: '', energy_score: '', time_score: '',
    overall_average: '', actual_minutes: '', target_minutes: '', duration_ratio: '', effective_percentage: '',
    normalized_text: text, parser_version: options.PARSER_VERSION || '1.2'
  };
}

function findMetric_(text, units) {
  var names = units.join('|');
  var after = String(text || '').match(new RegExp('(\\d+(?:[\\.,]\\d+)?)\\s*(?:' + names + ')\\b', 'i'));
  if (after) return toNumber_(after[1]);
  var before = String(text || '').match(new RegExp('(?:' + names + ')\\s*:?\\s*(\\d+(?:[\\.,]\\d+)?)(?!\\s*%)\\b', 'i'));
  return before ? toNumber_(before[1]) : '';
}

function findPercentage_(text) {
  var percent = String(text || '').match(/(\d+(?:[\.,]\d+)?)\s*%/);
  if (!percent) return '';
  var value = toNumber_(percent[1]);
  return value >= 0 && value <= 100 ? value : '';
}

function setMetric_(report, value, unit, secondary) {
  if (value === '') return;
  var prefix = secondary ? 'secondary_' : '';
  report[prefix + 'quantity_value'] = value;
  report[prefix + 'quantity_unit'] = unit;
}

function activityTypeLabel_(type) {
  var labels = { SPEAKING: 'Speaking', LISTENING: 'Listening', READING: 'Reading', VOCABULARY: 'Vocabulary', WRITING: 'Writing', SHADOWING: 'Shadowing' };
  return labels[String(type || 'SPEAKING').toUpperCase()] || 'Practice';
}

function findLineValue_(lines, expression) {
  for (var index = 0; index < lines.length; index += 1) {
    var match = lines[index].match(expression);
    if (match) return String(match[1] || '').trim();
  }
  return '';
}

function cleanQuote_(value) {
  return String(value || '').replace(/^["'“”]\s*/, '').replace(/\s*["'“”]$/, '').trim();
}

function normalizeSpeakingMode_(value) {
  var normalized = String(value || '').trim().toLowerCase()
    .replace(/\s*[\(\[].*$/, '')
    .replace(/\s*[–—|]\s*.*$/, '')
    .replace(/\s+(?:tentang|topik|about)\b.*$/, '')
    .replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!normalized) return '';
  var aliases = {
    'ai conversation': 'AI_CONVERSATION', 'ai voice': 'AI_CONVERSATION', 'diskusi ai': 'AI_CONVERSATION', 'conversation with ai': 'AI_CONVERSATION',
    'peer conversation': 'PEER_CONVERSATION', 'ngobrol dengan teman': 'PEER_CONVERSATION', 'percakapan dengan teman': 'PEER_CONVERSATION', 'human conversation': 'PEER_CONVERSATION',
    'session rehearsal': 'SESSION_REHEARSAL', 'rehearsal': 'SESSION_REHEARSAL', 'latihan sesi': 'SESSION_REHEARSAL', 'latihan presentasi': 'SESSION_REHEARSAL',
    'live delivery': 'LIVE_DELIVERY', 'deliver sesi': 'LIVE_DELIVERY', 'sesi langsung': 'LIVE_DELIVERY', 'presentasi langsung': 'LIVE_DELIVERY',
    'workplace speaking': 'WORKPLACE_SPEAKING', 'workplace': 'WORKPLACE_SPEAKING', 'meeting': 'WORKPLACE_SPEAKING', 'standup': 'WORKPLACE_SPEAKING',
    'teach back': 'TEACH_BACK', 'teachback': 'TEACH_BACK', 'retelling': 'TEACH_BACK', 'menjelaskan kembali': 'TEACH_BACK',
    'general practice': 'GENERAL_PRACTICE', 'general': 'GENERAL_PRACTICE'
  };
  if (aliases[normalized]) return aliases[normalized];
  if (/\b(?:ai\s+conversation|ai\s+voice|conversation\s+with\s+ai|diskusi\s+ai)\b/.test(normalized)) return 'AI_CONVERSATION';
  if (/\b(?:peer\s+conversation|human\s+conversation|ngobrol\s+(?:dengan|sama)\s+teman)\b/.test(normalized)) return 'PEER_CONVERSATION';
  if (/\b(?:session\s+rehearsal|latihan\s+(?:sesi|presentasi)|rehearsal)\b/.test(normalized)) return 'SESSION_REHEARSAL';
  if (/\b(?:live\s+delivery|deliver\s+sesi|presentasi\s+langsung|sesi\s+langsung)\b/.test(normalized)) return 'LIVE_DELIVERY';
  if (/\b(?:workplace\s+speaking|workplace|meeting|standup)\b/.test(normalized)) return 'WORKPLACE_SPEAKING';
  if (/\b(?:teach\s*back|retelling|menjelaskan\s+kembali)\b/.test(normalized)) return 'TEACH_BACK';
  return '';
}

function inferTopicFromMode_(value) {
  var raw = String(value || '').trim();
  var parenthetical = raw.match(/[\(\[]\s*(?:(?:tentang|topik|about)\s*[:\-]?\s*)?([^\)\]]+)[\)\]]/i);
  if (parenthetical) return String(parenthetical[1] || '').trim();
  var suffix = raw.match(/(?:\s*[–—|]\s*|\s+(?:tentang|topik|about)\s*[:\-]?\s*)(.+)$/i);
  return suffix ? String(suffix[1] || '').trim() : '';
}

function normalizeOptionalBoolean_(value) {
  var normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return '';
  if (/^(ya|yes|true|sudah|diterapkan)$/.test(normalized)) return true;
  if (/^(tidak|no|false|belum)$/.test(normalized)) return false;
  return '';
}

function speakingModeLabel_(mode) {
  var labels = {
    AI_CONVERSATION: 'AI Conversation', PEER_CONVERSATION: 'Peer Conversation', SESSION_REHEARSAL: 'Session Rehearsal',
    LIVE_DELIVERY: 'Live Delivery', WORKPLACE_SPEAKING: 'Workplace Speaking', TEACH_BACK: 'Teach Back', GENERAL_PRACTICE: 'General Practice'
  };
  return labels[String(mode || '').toUpperCase()] || 'General Practice';
}

function parseFailure_(errors, text, options) {
  return { ok: false, errors: errors, normalizedText: text, parserVersion: options.PARSER_VERSION || '1.0' };
}

function labelForField_(field) {
  var labels = { report_name: 'Nama', topic: 'Topik', speaking_mode: 'Mode speaking', feedback_applied: 'Feedback diterapkan', strengths: 'Kekuatan', improvement_focus: 'Fokus perbaikan', phrase_suggestion: 'Coba pakai', structure_score: 'Struktur', clarity_score: 'Clarity', pronunciation_score: 'Pronunciation', fluency_score: 'Fluency', energy_score: 'Energy', time_score: 'Waktu' };
  return labels[field] || field;
}
