function textResponse_(text) {
  return { text: text };
}

function helpMessage_() {
  return [
    '🎮 ACADEMY ARENA GUIDE',
    'Bangun kebiasaan berbahasa Inggris, kumpulkan XP, dan naik level bersama tim.',
    '',
    '🎙️ /laporan — Catat hasil latihan dan klaim XP',
    '👤 /profil — Buka Player Card milikmu',
    '🏆 /peringkat — Lihat Weekly Arena',
    '🌟 /peringkat all — Lihat peringkat Lifetime XP',
    '🎯 /peringkat batch — Lihat peringkat campaign aktif',
    '📣 /rekap — Baca perkembangan tim pekan ini',
    '❓ /bantuan — Tampilkan panduan ini',
    '',
    'Cara mulai',
    '1. Latihan dengan English Academy.',
    '2. Gunakan /laporan dan tempel hasilnya.',
    '3. Kembali latihan pada hari berbeda untuk menyalakan streak 🔥',
    '',
    'Aktivitas ringkas: speaking, listening, reading, vocabulary, writing, atau shadowing.',
    'Contoh: /laporan vocabulary recall 80% accurate',
    'Contoh: /laporan reading 12 halaman atau /laporan podcast 20 menit',
    'Versi publik: mention app dari autocomplete, lalu tulis @Academy Arena vocabulary recall 80% accurate',
    'Mode speaking: AI Conversation, Peer Conversation, Session Rehearsal, Live Delivery, Workplace Speaking, atau Teach Back.',
    '',
    'Untuk laporan speaking terstruktur, lima skor inti wajib. Pada aktivitas ringkas, semua angka bersifat opsional.'
  ].join('\n');
}

function formatParseError_(errors) {
  var lines = errors.slice(0, 5).map(function(error) { return '• ' + error.message; });
  return '🛠️ Laporan hampir siap dicatat\nLengkapi bagian berikut agar progres dan XP dapat dihitung:\n\n' + lines.join('\n') + '\n\nKirim ulang lewat /laporan. Data waktu boleh dikosongkan tanpa penalti.';
}

function formatReportSuccess_(identity, member, rewards, extra, level, streak) {
  var directXp = rewards.directTransactions.reduce(function(total, item) { return total + item.points; }, 0);
  var badgeXp = extra.badges.reduce(function(total, badge) { return total + Number(badge.xp_reward || 0); }, 0);
  var totalXp = directXp + Number(extra.questXp || 0) + badgeXp;
  var lines = [];

  if (rewards.rewardEligible) {
    lines.push('🎙️ Latihan masuk, ' + identity.displayName + '!');
    if (String(extra.activityType || 'SPEAKING').toUpperCase() === 'SPEAKING') lines.push('🎯 Mode: ' + speakingModeLabel_(extra.speakingMode));
    else lines.push('🎯 Aktivitas: ' + activityTypeLabel_(extra.activityType));
    var metricLine = formatActivityMetric_(extra);
    if (metricLine) lines.push('📊 ' + metricLine);
    lines.push(weeklyMomentumLine_(extra.weekDistinctDays, extra.weeklyGoalDays, streak.current));
    lines.push('');
    lines.push('⭐ +' + totalXp + ' XP');

    var details = rewards.directTransactions.map(function(item) { return '+ ' + item.reason.replace(/\.$/, '') + ' +' + item.points + ' XP'; });
    if (extra.questXp) details.push('+ Misi mingguan selesai +' + extra.questXp + ' XP');
    lines = lines.concat(details);
  } else if (rewards.ineligibleReason === 'DAILY_SPEAKING_REWARD_CAP' || rewards.ineligibleReason === 'DAILY_NON_SPEAKING_REWARD_CAP') {
    lines.push('🎙️ Latihan tambahan tercatat, ' + identity.displayName + '!');
    var cappedCategory = rewards.ineligibleReason === 'DAILY_SPEAKING_REWARD_CAP' ? 'speaking' : 'non-speaking';
    lines.push('Kamu sudah mengambil XP aktivitas ' + cappedCategory + ' hari ini. Laporan ini tetap masuk histori tanpa XP tambahan.');
  } else {
    lines.push('🎙️ Laporan tercatat, ' + identity.displayName + '.');
    lines.push('Latihan ini belum memenuhi durasi minimum untuk memperoleh XP.');
  }

  if (extra.levelBefore.level < level.level) {
    lines.push('');
    lines.push('⚔️ LEVEL UP! Lv.' + extra.levelBefore.level + ' → Lv.' + level.level);
    lines.push(level.name + '');
  }

  if (extra.isNewBestStreak && streak.best > 0) {
    lines.push('');
    lines.push('🏆 Rekor streak baru: ' + streak.best + ' pekan!');
  }

  if (extra.badges.length) {
    lines.push('');
    lines.push('🏅 Badge baru');
    extra.badges.forEach(function(badge) {
      lines.push(badgeIcon_(badge.category) + ' ' + badge.badge_name + ' (+' + Number(badge.xp_reward || 0) + ' XP)');
      if (badge.description) lines.push(badge.description);
    });
  }

  lines.push('');
  lines.push('💰 Total XP: ' + member.total_xp_cached);
  lines.push(formatLevelProgress_(Number(member.total_xp_cached), level));

  if (extra.phraseSuggestion) {
    lines.push('');
    lines.push('💬 Next move: coba pakai');
    lines.push('“' + stripOuterQuotes_(extra.phraseSuggestion) + '”');
  }

  if (rewards.rewardEligible && String(extra.activityType || 'SPEAKING').toUpperCase() === 'SPEAKING' && !hasNumericValue_(rewards.durationRatio)) {
    lines.push('');
    lines.push('Waktu tidak diukur, jadi bonus durasi dilewati tanpa penalti.');
  }
  return lines.join('\n');
}

function formatActivityMetric_(extra) {
  var parts = [];
  if (hasNumericValue_(extra.quantityValue)) parts.push(extra.quantityValue + ' ' + String(extra.quantityUnit || 'unit'));
  if (hasNumericValue_(extra.secondaryQuantityValue)) parts.push(extra.secondaryQuantityValue + ' ' + String(extra.secondaryQuantityUnit || 'unit'));
  if (hasNumericValue_(extra.accuracyPercentage)) parts.push('Accuracy ' + extra.accuracyPercentage + '%');
  return parts.join(' • ');
}

function weeklyMomentumLine_(distinctDays, goalDays, weekStreak) {
  var days = Number(distinctDays || 0);
  var goal = Number(goalDays || 0);
  if (goal > 0 && days >= goal) return 'Target pekan ini lengkap: ' + days + '/' + goal + ' hari. Streak ' + weekStreak + ' pekan menyala 🔥';
  var remaining = Math.max(0, goal - days);
  return days + '/' + goal + ' hari latihan pekan ini. Tinggal ' + remaining + ' hari lagi untuk menyalakan streak 🔥';
}

function formatLevelProgress_(totalXp, level) {
  var currentIndex = APP_LEVELS.map(function(item) { return item.level; }).indexOf(level.level);
  var next = APP_LEVELS[currentIndex + 1];
  if (!next) return 'Lv.' + level.level + ' ' + level.name + ' ' + progressBar_(1) + ' MAX';
  var earned = Math.max(0, totalXp - Number(level.minimumXp));
  var needed = Number(next.minimumXp) - Number(level.minimumXp);
  var ratio = needed > 0 ? Math.min(1, earned / needed) : 1;
  return 'Lv.' + level.level + ' ' + level.name + ' ' + progressBar_(ratio) + ' ' + earned + '/' + needed + ' XP → ' + next.name;
}

function progressBar_(ratio) {
  var filled = Math.max(0, Math.min(10, Math.floor(Number(ratio || 0) * 10)));
  return '[' + new Array(filled + 1).join('■') + new Array(11 - filled).join('□') + ']';
}

function badgeIcon_(category) {
  var icons = { CONSISTENCY: '🔥', DELIVERY: '🎯', EXPLORATION: '🧭', GROWTH: '📈', MILESTONE: '🌱' };
  return icons[String(category || '').toUpperCase()] || '✨';
}

function stripOuterQuotes_(value) {
  return String(value || '').trim().replace(/^[\"“”']+|[\"“”']+$/g, '');
}
