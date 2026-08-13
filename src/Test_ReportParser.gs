function testParserCanonical_() {
  var result = parsePracticeReport(validReportFixture_(), APP_DEFAULTS);
  assertTrue_(result.ok, 'Canonical report should parse.');
  assertEqual_(result.value.report_name, 'Rani');
  assertEqual_(result.value.actual_minutes, 4.5);
  assertEqual_(result.value.effective_percentage, 78);
  assertEqual_(result.value.overall_average, 3.8333);
}

function testParserValidation_() {
  var invalid = validReportFixture_().replace('Clarity 4/5', 'Clarity 7/5').replace('Waktu 4/5', 'Waktu 8/5').replace('target 5m', 'target 0m');
  var result = parsePracticeReport(invalid, APP_DEFAULTS);
  assertTrue_(!result.ok, 'Invalid report should fail.');
  assertTrue_(result.errors.length >= 3, 'Should report multiple validation errors.');
}

function reportWithoutTimingFixture_() {
  return validReportFixture_().replace(/\s+Waktu 4\/5/, '').split('\n').filter(function(line) { return line.indexOf('Waktu:') === -1; }).join('\n');
}

function testParserWithoutTiming_() {
  var result = parsePracticeReport(reportWithoutTimingFixture_(), APP_DEFAULTS);
  assertTrue_(result.ok, 'Report without timing should parse.');
  assertEqual_(result.value.time_score, '');
  assertEqual_(result.value.actual_minutes, '');
  assertEqual_(result.value.effective_percentage, '');
  assertEqual_(result.value.overall_average, 3.8);
}

function testParserWithoutReportName_() {
  var withoutName = validReportFixture_().replace(/Laporan Latihan[^\n]*/, 'Laporan Latihan');
  var result = parsePracticeReport(withoutName, APP_DEFAULTS);
  assertTrue_(result.ok, 'Report name should be supplied by the Chat sender identity.');
  assertEqual_(result.value.report_name, '');
}

function testParserSpeakingMode_() {
  var withMode = validReportFixture_().replace('\n🗣', '\n🎯 Mode: AI Voice\n🔁 Feedback diterapkan: Ya\n🗣');
  var result = parsePracticeReport(withMode, APP_DEFAULTS);
  assertTrue_(result.ok, 'Speaking mode and feedback should parse.');
  assertEqual_(result.value.speaking_mode, 'AI_CONVERSATION');
  assertEqual_(result.value.feedback_applied, true);
  var legacy = parsePracticeReport(validReportFixture_(), APP_DEFAULTS);
  assertEqual_(legacy.value.speaking_mode, 'GENERAL_PRACTICE', 'Reports without mode should stay valid.');
}

function testParserInvalidMode_() {
  var invalid = validReportFixture_().replace('\n🗣', '\n🎯 Mode: Karaoke\n🗣');
  var result = parsePracticeReport(invalid, APP_DEFAULTS);
  assertTrue_(!result.ok, 'Unknown speaking mode should fail clearly.');
  assertTrue_(result.errors.some(function(error) { return error.code === 'INVALID_MODE'; }), 'Invalid mode error should be returned.');
}

function testParserModeWithInlineTopic_() {
  var report = [
    'Mode: Peer Conversation (tentang inisiatif latihan bahasa Inggris tim)',
    'Struktur 4/5 – Urutannya sudah jelas, ada usulan langkah.',
    'Clarity 4/5 – Maksudnya mudah ditangkap.',
    'Pronunciation 4/5 – Intonasi mudah dipahami.',
    'Fluency 4/5 – Alur bicara lancar.',
    'Energy 3/5 – Bisa sedikit lebih dinamis.',
    'Kekuatan: Ide inisiatif jelas, ajakan latihan konkret.',
    'Fokus perbaikan: Perkuat energi saat mengajak.',
    'Coba pakai: "Let’s sharpen our English together!"'
  ].join('\n');
  var result = parsePracticeReport(report, APP_DEFAULTS);
  assertTrue_(result.ok, 'Mode with an inline topic should parse.');
  assertEqual_(result.value.speaking_mode, 'PEER_CONVERSATION');
  assertEqual_(result.value.topic, 'inisiatif latihan bahasa Inggris tim');
  assertEqual_(result.value.overall_average, 3.8);
}

function testParserTopicOptional_() {
  var withoutTopic = validReportFixture_().split('\n').filter(function(line) { return line.indexOf('Topik:') === -1; }).join('\n');
  var result = parsePracticeReport(withoutTopic, APP_DEFAULTS);
  assertTrue_(result.ok, 'Structured speaking topic should be optional.');
  assertEqual_(result.value.topic, '');
}

function testParserCompactVocabulary_() {
  var result = parsePracticeReport('vocabulary recall 80% accurate', APP_DEFAULTS);
  assertTrue_(result.ok, 'Compact vocabulary report should parse.');
  assertEqual_(result.value.activity_type, 'VOCABULARY');
  assertEqual_(result.value.accuracy_percentage, 80);
  assertEqual_(result.value.quantity_value, '', 'Accuracy must not be treated as recalled count.');
  assertEqual_(result.value.overall_average, '');
}

function testParserCompactVocabularyCounts_() {
  var result = parsePracticeReport('/laporan vocab 16 recalled 4 missed', APP_DEFAULTS);
  assertTrue_(result.ok, 'Vocabulary counts should parse without speaking fields.');
  assertEqual_(result.value.quantity_value, 16);
  assertEqual_(result.value.secondary_quantity_value, 4);
  assertEqual_(result.value.accuracy_percentage, 80);
}

function testParserOtherCompactActivities_() {
  var cases = [
    ['podcast', 'LISTENING', ''],
    ['listening podcast 20 menit', 'LISTENING', 20],
    ['reading buku Inggris 12 halaman', 'READING', 12],
    ['writing journal 250 words', 'WRITING', 250],
    ['shadowing', 'SHADOWING', ''],
    ['ngobrol sama teman', 'SPEAKING', '']
  ];
  cases.forEach(function(item) {
    var result = parsePracticeReport(item[0], APP_DEFAULTS);
    assertTrue_(result.ok, item[0] + ' should parse.');
    assertEqual_(result.value.activity_type, item[1]);
    assertEqual_(result.value.quantity_value, item[2]);
  });
}

function testParserUnknownCompactActivity_() {
  var result = parsePracticeReport('latihan sesuatu', APP_DEFAULTS);
  assertTrue_(!result.ok, 'Unknown compact activity should fail clearly.');
  assertEqual_(result.errors[0].code, 'UNKNOWN_ACTIVITY');
}
