# Blueprint Implementasi Google Chat Gamification Bot

## 0. Kontrol Dokumen

| Atribut | Nilai |
|---|---|
| Status | Siap diimplementasikan |
| Versi | 1.0 |
| Tanggal keputusan | 2026-08-10 |
| Pemilik produk | Tim Academy, dapat diganti melalui konfigurasi |
| Target pengguna awal | Sekitar 12-20 anggota dalam satu Google Chat space |
| Stack MVP | Google Chat app, Google Apps Script, Google Sheets |
| Bahasa antarmuka | Bahasa Indonesia |
| Zona waktu default | Asia/Jakarta |
| Ketergantungan LLM | Tidak ada di dalam bot |

Dokumen ini adalah sumber kebenaran produk dan teknis. Model implementasi harus
mengikuti keputusan P0 di dalam dokumen ini. Perubahan pada rumus XP, identitas,
idempotensi, atau cara app menerima pesan merupakan perubahan material dan harus
dicatat sebelum diterapkan.

## 1. Ringkasan Eksekutif

Anggota berlatih presentasi bahasa Inggris dengan GPT voice coach yang sudah
tersedia. Setelah sesi, GPT menghasilkan laporan terstruktur. Anggota mengirim
laporan tersebut ke Google Chat. Chat app memvalidasi dan menyimpannya, lalu
memberikan XP, level, weekly streak, badge, quest progress, profil, leaderboard,
dan recap mingguan.

Bot berfokus pada konsistensi dan pertumbuhan pribadi. Skor tinggi bukan sumber
utama XP karena skor berasal dari coach dan berpotensi berbeda antar-sesi. Tidak
ada peringkat peserta terbawah, penalti XP, atau streak harian yang menghukum
akhir pekan.

```text
GPT voice coach
      |
      | structured report copied by member
      v
Google Chat space
      |
      | /laporan or @mention
      v
Google Chat app on Apps Script
      |
      +--> parser + validator
      +--> gamification engine
      +--> recap engine
      |
      v
Google Sheets append-only logs + cached member state
```

## 2. Masalah yang Diselesaikan

Feedback tentang delivery bahasa Inggris sulit ditindaklanjuti jika latihan
bergantung pada satu fasilitator, progres tersebar, dan tidak ada ritme tim. GPT
coach sudah memecahkan sisi latihan dan feedback. Bot ini memecahkan sisi habit:

- Membuat latihan terlihat dan mudah dirayakan.
- Memberi reward atas konsistensi, bukan hanya kemampuan awal.
- Menyediakan progres individu tanpa mempermalukan peserta.
- Memberi ringkasan tim yang dapat langsung ditindaklanjuti.
- Menyimpan data yang dapat diaudit tanpa menyimpan audio atau percakapan GPT.

## 3. Tujuan dan Bukan Tujuan

### 3.1 Tujuan P0

- Menerima laporan melalui `/laporan` dan fallback @mention.
- Mem-parse format laporan dengan toleransi minor pada emoji dan whitespace.
- Menolak laporan tidak valid dengan pesan yang ramah dan spesifik.
- Menambahkan laporan valid sekali ke Google Sheet dan membuat business fields
  immutable setelah processing selesai.
- Memberikan XP deterministik dan dapat diaudit.
- Menampilkan level, weekly streak, dan progress quest.
- Memberikan badge tepat satu kali.
- Mendukung `/profil`, `/peringkat`, `/rekap`, dan `/bantuan`.
- Mendukung recap otomatis mingguan yang dapat diaktifkan setelah app
  authentication tersedia.
- Aman terhadap duplicate delivery dan concurrent submissions.
- Generic untuk space atau tim lain melalui konfigurasi.

### 3.2 Bukan tujuan MVP

- Menjalankan voice coaching atau menghasilkan feedback baru dengan AI.
- Menilai kualitas laporan dengan LLM.
- Mendengarkan atau menyimpan audio.
- Membaca seluruh percakapan Google Chat secara pasif.
- Mengelola hadiah material, uang, atau performance appraisal.
- Membuat web dashboard terpisah.
- Mengubah data historis secara manual dari Chat.
- Mengirim DM reminder personal otomatis.

### 3.3 Kandidat fase lanjutan

- Google Workspace Events API untuk memantau pesan biasa tanpa invocation.
- Card UI untuk profil dan leaderboard.
- Dashboard Looker Studio dari Google Sheet.
- Peer kudos dan cooperative team quest.
- Admin console untuk mengelola quest dan koreksi data.

## 4. Prinsip Produk

1. **Reward action, not talent.** XP utama berasal dari latihan yang sah.
2. **Consistency beats intensity.** Streak dihitung mingguan dan memerlukan dua
   hari latihan yang berbeda.
3. **Growth is personal.** Improvement dibandingkan rolling baseline milik
   anggota sendiri.
4. **No public shaming.** Tidak ada bottom rank, penalti, atau daftar anggota
   yang belum latihan.
5. **Every point is explainable.** Setiap perubahan XP memiliki entri ledger.
6. **Small-team friendly.** Operasional harus ringan dan tidak membutuhkan
   server tambahan untuk MVP.
7. **Data minimization.** Hanya laporan hasil akhir yang disimpan.

## 5. Persona dan Journey Utama

### 5.1 Anggota

Anggota selesai berlatih, menyalin laporan dari GPT, lalu mengetik `/laporan`
dan menempelkan laporan. Dalam satu respons, anggota mengetahui laporan tercatat,
XP yang didapat, progres level, streak, quest, dan badge baru.

Anggota sewaktu-waktu dapat melihat `/profil` dan `/peringkat`.

### 5.2 Lead atau fasilitator

Lead menjalankan `/rekap` untuk melihat partisipasi, tren rubric, dan highlight
anggota. Lead tidak perlu mengolah Sheet secara manual untuk recap rutin.

### 5.3 Admin teknis

Admin menjalankan bootstrap, mengatur Script Properties, mengonfigurasi Chat API,
mengaktifkan slash commands, memasang trigger, dan mengelola seed quest atau
badge. Admin dapat memeriksa Sheet dan Apps Script Executions ketika ada error.

## 6. Keputusan Arsitektur yang Dikunci

| ID | Keputusan | Alasan |
|---|---|---|
| ADR-001 | Apps Script + Google Sheets untuk MVP | Cocok untuk skala awal, ownership mudah, dan tanpa server tambahan |
| ADR-002 | `/laporan` menjadi input utama | Interactive Chat app hanya menerima pesan saat di-invoke |
| ADR-003 | @mention dengan `#laporan` menjadi fallback | Menjaga kompatibilitas dengan kebiasaan awal |
| ADR-004 | Tidak ada LLM di bot | Ringkasan dan reward harus murah, cepat, dan deterministik |
| ADR-005 | Identitas memakai `event.user.name` | Stabil dan tidak bergantung pada nama atau isi laporan |
| ADR-006 | Statistik di-scope per space | Satu deployment dapat melayani tim berbeda tanpa mencampur progres |
| ADR-007 | XP memakai append-only ledger | Reward dapat diaudit dan dihitung ulang |
| ADR-008 | Weekly streak, bukan daily streak | Lebih sehat untuk ritme kerja dan tidak menghukum akhir pekan |
| ADR-009 | Maksimum satu laporan ber-reward per anggota per hari | Mengurangi spam tanpa melarang latihan tambahan |
| ADR-010 | Weekly recap default nonaktif | Proactive message memerlukan autentikasi tambahan yang harus disiapkan admin |

### 6.1 Batas penting Google Chat

`#laporan` adalah teks biasa, bukan mekanisme subscription. Interactive Chat app
akan menerima event `MESSAGE` di space ketika app di-mention atau slash command
dipakai. Karena itu, pesan yang hanya berisi `#laporan` tidak memenuhi kontrak
MVP.

Jika organisasi benar-benar memerlukan passive monitoring, implementasinya harus
berpindah ke Google Workspace Events API + Pub/Sub + backend HTTP seperti Cloud
Run. Jalur itu memerlukan OAuth, subscription lifecycle, dan operasional cloud,
sehingga tidak dipilih untuk tim awal.

## 7. Scope Rilis

### 7.1 MVP P0

- Bootstrap seluruh tab dan seed default.
- Interactive event handlers.
- Parser, validation, storage, dan duplicate protection.
- XP, level, streak, badge, dan satu active weekly quest.
- Lima slash commands.
- Rule-based current-week dan previous-week recap.
- Optional scheduled recap dengan app credentials.
- Apps Script test runner dan fixture.
- Deployment guide dan implementation status.

### 7.2 P1 setelah MVP stabil

- Card UI.
- Cooperative team goal.
- Admin adjustment dengan ledger, bukan edit total XP.
- Archive data tahunan.
- Monitoring alert ke admin space.

## 8. Kontrak Perintah dan Interaksi

### 8.1 Slash command IDs

Command ID adalah kontrak konfigurasi Google Chat API dan harus sama di source.

| Command ID | Command | Akses | Perilaku |
|---:|---|---|---|
| 1 | `/laporan` | Semua anggota | Parse, simpan, dan beri reward |
| 2 | `/profil` | Semua anggota | Profil pemanggil di space aktif |
| 3 | `/peringkat` | Semua anggota | Leaderboard positif minggu berjalan |
| 4 | `/rekap` | Semua anggota | Recap minggu berjalan; argumen `lalu` untuk minggu sebelumnya |
| 5 | `/bantuan` | Semua anggota | Panduan singkat dan format input |

`/laporan` menerima multiline text setelah command. Parser harus mengambil
`message.argumentText` jika ada, lalu fallback ke `message.text`. Hapus slash
command, mention token, dan tag `#laporan` sebelum parsing.

### 8.2 Fallback @mention

Format yang diterima:

```text
@Academy Arena #laporan
<laporan lengkap>
```

Command dari free text yang boleh diterima:

```text
@Academy Arena profil
@Academy Arena peringkat
@Academy Arena rekap
@Academy Arena bantuan
```

Slash command tetap menjadi jalur dokumentasi utama karena lebih mudah ditemukan
dan lebih sedikit ambiguity.

### 8.3 Event lifecycle

- `onAddToSpace(event)` menyimpan atau mengaktifkan konfigurasi space dan
  mengembalikan welcome message.
- `onMessage(event)` merutekan command berdasarkan `commandId`, lalu free text.
- `onRemoveFromSpace(event)` menandai space `INACTIVE`; tidak menghapus histori.
- Event lain diabaikan dengan aman sampai fitur card ditambahkan.

## 9. Kontrak Laporan

### 9.1 Format canonical

Laporan parser v1.1 menambahkan dua baris setelah judul laporan:

```yaml
🎯 Mode: AI Conversation | Peer Conversation | Session Rehearsal | Live Delivery | Workplace Speaking | Teach Back
🔁 Feedback diterapkan: Ya | Tidak
```

Kedua baris bersifat backward-compatible. Mode yang kosong menjadi
`GENERAL_PRACTICE`, sedangkan feedback yang kosong menjadi `false`.

```yaml
📋 Laporan Latihan • <Nama>
🗣 Topik: ...
⭐ Struktur X/5 • Clarity X/5 • Pronunciation X/5 • Fluency X/5 • Energy X/5 • Waktu X/5
⏱ Waktu: Xm (target Ym) • bicara efektif ±Z%
✅ Kekuatan: ...
🔧 Fokus perbaikan: ...
💬 Coba pakai: "<frasa>"
```

Nama di teks laporan tidak wajib dan tidak dipakai sebagai identitas. Nilai
`report_name` selalu diisi dari display name akun pengirim pada event Google Chat.

### 9.2 Field wajib dan opsional

| Field | Tipe | Aturan |
|---|---|---|
| `report_name` | string turunan | Diisi dari display name akun Google Chat pengirim |
| `topic` | string | 1-300 karakter |
| `speaking_mode` | enum opsional | Default `GENERAL_PRACTICE` untuk laporan lama |
| `feedback_applied` | boolean opsional | `Ya` atau `Tidak`; default `false` |
| Lima rubric inti | integer | Struktur, clarity, pronunciation, fluency, dan energy; masing-masing 1-5 |
| `time_score` | integer opsional | 1-5 jika tersedia |
| `actual_minutes` | decimal opsional | Lebih dari 0 dan maksimal 180 jika tersedia |
| `target_minutes` | decimal opsional | Lebih dari 0 dan maksimal 180 jika tersedia |
| `effective_percentage` | integer opsional | 0-100 jika tersedia |
| `strengths` | string | 1-1000 karakter |
| `improvement_focus` | string | 1-1000 karakter |
| `phrase_suggestion` | string | 1-500 karakter |

Rubric canonical:

- `structure_score`
- `clarity_score`
- `pronunciation_score`
- `fluency_score`
- `energy_score`
- `time_score`

### 9.3 Toleransi parser

Parser boleh menerima:

- Emoji hilang atau berbeda varian presentation selector.
- Spasi berlebih, tab, dan blank line.
- Huruf besar atau kecil pada label.
- Separator `•`, `|`, atau beberapa spasi pada baris rubric.
- Decimal menit dengan titik atau koma.
- Tanda `±`, `~`, atau tanpa tanda sebelum persentase.
- Quote lurus atau curly quote pada phrase.
- `#laporan` di awal atau akhir.

Parser tidak boleh menebak field wajib yang hilang atau score yang ambigu. Semua
field waktu boleh kosong karena voice coach tidak menyediakan timestamp presisi.

### 9.4 Strategi parser

1. Normalisasi line ending ke `\n`.
2. Hapus invocation metadata, bukan isi laporan.
3. Normalisasi Unicode whitespace dan trim tiap baris.
4. Cari field berdasarkan label, bukan posisi baris semata.
5. Parse lima rubric inti dan rubric waktu opsional secara independen.
6. Parse actual, target, dan percentage secara opsional dan independen.
7. Kumpulkan seluruh validation error sebelum merespons.
8. Return typed object atau structured error; jangan throw untuk input user.

Kontrak pure function:

```javascript
parsePracticeReport(rawText) => {
  ok: boolean,
  value?: ParsedPracticeReport,
  errors?: Array<{ field: string, code: string, message: string }>,
  normalizedText: string,
  parserVersion: string
}
```

### 9.5 Friendly error

Contoh:

```text
Laporannya belum bisa dicatat. Bagian yang perlu diperbaiki:
- Clarity harus berupa nilai 1-5.

Kirim ulang lewat /laporan dengan lima rubric inti. Data waktu boleh dikosongkan.
```

Raw invalid input boleh dicatat ke `AuditLog` secara terpotong, tetapi tidak
masuk sebagai row valid di `Reports` dan tidak menghasilkan reward.

## 10. Sistem Gamification

### 10.1 Filosofi reward

Bot tidak memberi XP langsung berdasarkan besarnya score. Semua orang mendapat
base XP yang sama saat latihan sah. Bonus score hanya diberikan untuk pertumbuhan
personal dan keseimbangan seluruh rubric.

Satu laporan menjadi `reward_eligible=true` jika:

- Parse dan seluruh validasi berhasil.
- Jika aktivitasnya speaking dan `actual_minutes` tersedia, nilainya harus
  `>= MIN_ACTUAL_MINUTES`.
- Belum ada laporan reward-eligible dari anggota tersebut pada tanggal lokal
  yang sama dalam kategori yang sama: satu speaking dan satu non-speaking.
- Bukan duplicate message atau duplicate report fingerprint dalam window 24 jam.

Laporan valid tambahan dalam kategori yang sama pada hari yang sama tetap disimpan dengan
`reward_eligible=false`, `xp_total=0`, dan alasan cap kategori. Laporan ini
boleh masuk analitik volume, tetapi tidak memajukan streak, quest, badge berbasis
count, atau rolling baseline reward.

### 10.2 Default XP

| Komponen | Kondisi | XP | Idempotency suffix |
|---|---|---:|---|
| Speaking base | Laporan speaking reward-eligible | 20 | `REPORT_BASE` |
| Non-speaking base | Laporan non-speaking reward-eligible | 10 | `REPORT_BASE` |
| Duration match | Actual berada 80%-120% dari target | 5 | `DURATION_TARGET` |
| Small growth | Overall average naik >= 0.20 dan < 0.50 dari baseline | 5 | `GROWTH_SMALL` |
| Large growth | Overall average naik >= 0.50 dari baseline | 10 | `GROWTH_LARGE` |
| Balanced delivery | Semua enam rubric >= 4 | 5 | `BALANCED_DELIVERY` |
| Weekly quest | Satu active quest selesai | 25 | `QUEST_REWARD` |
| Badge | Sesuai `xp_reward` pada badge | Variabel | `BADGE_REWARD:<badge_id>` |

Small growth dan large growth saling eksklusif. Maksimum XP langsung dari satu
report sebelum quest atau badge adalah 40.

`overall_average` adalah rata-rata aritmetika enam score, disimpan dengan empat
decimal dan ditampilkan dengan satu decimal.

### 10.3 Rolling baseline pertumbuhan

- Gunakan tiga report reward-eligible sebelumnya milik anggota di space yang sama.
- Minimal tiga report sebelumnya diperlukan.
- Baseline adalah rata-rata `overall_average` ketiga report tersebut.
- Report saat ini tidak masuk baseline.
- `growth_delta = current_overall_average - baseline`.
- Jika belum cukup histori, delta disimpan `null` dan tidak ada growth bonus.

### 10.4 Level

| Level | Nama | Minimum lifetime XP |
|---:|---|---:|
| 1 | First Voice | 0 |
| 2 | Ice Breaker | 100 |
| 3 | Clear Communicator | 250 |
| 4 | Confident Speaker | 450 |
| 5 | Stage Navigator | 700 |
| 6 | Story Crafter | 1000 |
| 7 | Academy Ambassador | 1400 |

Level tidak pernah turun. Gunakan total dari `XpLedger` sebagai sumber kebenaran;
`Members.total_xp_cached` dan `Members.level_cached` hanya cache yang harus dapat
dibangun ulang.

Level up diumumkan hanya jika `level_after > level_before` pada transaksi report.

### 10.5 Weekly streak

- Pekan adalah Senin 00:00 sampai Minggu 23:59:59 di timezone space.
- Satu qualified week memerlukan minimal dua report reward-eligible pada dua
  tanggal lokal berbeda.
- Streak bertambah ketika sebuah pekan pertama kali menjadi qualified.
- Pekan berjalan yang belum qualified tidak langsung memutus streak.
- Streak putus setelah pekan sebelumnya selesai tanpa qualified activity.
- Backdated report tidak didukung MVP; waktu event Chat menjadi waktu submission.
- Streak tidak menghasilkan XP otomatis agar ledger dan motivasi tidak terlalu
  kompleks. Badge dan quest dapat merayakan streak.

### 10.6 Badge seed

| Badge ID | Nama | Rule | XP |
|---|---|---|---:|
| `FIRST_STEP` | First Step | Report reward-eligible pertama | 10 |
| `WEEK_READY` | Week Ready | Pekan qualified pertama | 10 |
| `STREAK_3` | Momentum Maker | Streak 3 pekan | 20 |
| `STREAK_6` | Consistency Builder | Streak 6 pekan | 30 |
| `STREAK_12` | Habit Keeper | Streak 12 pekan | 50 |
| `TARGET_5` | Time Navigator | Duration match pada 5 report eligible | 20 |
| `VARIETY_5` | Topic Explorer | 5 topik unik pada report eligible | 20 |
| `GROWTH_3` | Growth Mindset | Mendapat growth bonus pada 3 report | 25 |
| `BALANCED_3` | Balanced Speaker | Balanced delivery pada 3 report | 25 |
| `COMEBACK` | Welcome Back | Memiliki histori, lalu report eligible setelah >= 21 hari tanpa report eligible | 15 |

Badge dievaluasi sesudah ledger report ditulis. `MemberBadges` harus unique secara
logis pada `(member_key, badge_id)`. XP badge mempunyai idempotency key terpisah.

### 10.7 Weekly quest

MVP mendukung tepat satu active quest per space dan week. Seed default:

```json
{
  "quest_id": "TWO_DAY_MOMENTUM",
  "name": "Two-Day Momentum",
  "rule_type": "DISTINCT_PRACTICE_DAYS",
  "target_value": 2,
  "xp_reward": 25
}
```

Quest selesai setelah anggota mengirim report reward-eligible pada dua tanggal
lokal berbeda dalam week yang sama. Reward diberikan sekali. Admin dapat mengganti
quest melalui `Quests` tanpa deployment selama `rule_type` didukung.

Rule types P0:

- `DISTINCT_PRACTICE_DAYS`
- `DURATION_MATCH_COUNT`
- `UNIQUE_TOPIC_COUNT`
- `BALANCED_REPORT_COUNT`

### 10.8 Leaderboard

`/peringkat` menampilkan data minggu berjalan:

1. Top 3 weekly XP.
2. Top 3 most improved yang memiliki baseline valid.
3. Team quest completion count dan total practice days.

Tie-breaker weekly XP:

1. Weekly XP descending.
2. Jumlah distinct practice days descending.
3. Waktu pertama mencapai XP tersebut ascending.
4. Display name ascending.

Jangan menampilkan anggota terbawah, peserta dengan nol latihan, atau label gagal.

## 11. Copy untuk Respons Bot

### 11.1 Laporan berhasil

```text
Laporan tercatat, Rani.
+30 XP: latihan +20, target waktu +5, balanced delivery +5
Level 2 Ice Breaker - 145 XP total
Pekan ini: 2/2 hari - streak 3 pekan
Quest Two-Day Momentum selesai: +25 XP
Badge baru: Momentum Maker
```

Tampilkan hanya baris yang relevan. Jika tidak ada bonus, jangan menampilkan
komponen bonus bernilai nol.

### 11.2 Daily cap

```text
Laporan kedua hari ini tetap tercatat untuk histori, tetapi tidak menambah XP.
Reward latihan berikutnya tersedia besok. Profilmu saat ini: Level 2, 145 XP.
```

### 11.3 Duplicate

```text
Laporan ini sudah pernah tercatat, jadi XP dan progres tidak ditambahkan lagi.
```

### 11.4 Profil

```text
Profil Rani
Level 3 Clear Communicator - 318 XP
Streak: 4 pekan (terbaik 6)
Pekan ini: 1/2 hari
Total latihan eligible: 13
Quest: Two-Day Momentum 1/2
Badge terbaru: Growth Mindset
```

### 11.5 Welcome message

```text
Academy Arena siap dipakai.

Setelah latihan dengan English Academy, ketik /laporan lalu tempel laporan dari
coach. Gunakan /profil untuk progresmu, /peringkat untuk highlight pekan ini, dan
/rekap untuk ringkasan tim.

Catatan privasi: app menyimpan laporan hasil akhir dan skor, bukan audio atau
percakapanmu dengan coach.
```

## 12. Recap

### 12.1 `/rekap`

Default adalah week berjalan. `/rekap lalu` mengambil week lengkap sebelumnya.
`/rekap semua` menampilkan lifetime summary tanpa merinci setiap report.

Current atau previous week recap memuat:

- Jumlah anggota aktif dan total anggota yang pernah terdaftar.
- Total report valid, report eligible, dan distinct practice days.
- Total XP yang diperoleh pada week tersebut.
- Rata-rata enam rubric dan overall average.
- Strongest dimension berdasarkan average tertinggi.
- Focus dimension berdasarkan average terendah.
- Perubahan overall average terhadap week sebelumnya jika comparable.
- Satu baris per anggota aktif: count, weekly XP, average, delta jika tersedia.
- Badge dan quest completion highlight.
- Tiga leaderboard category tanpa bottom rank.

Jika tidak ada report:

```text
Belum ada laporan latihan untuk pekan ini. Mulai dengan /laporan setelah sesi
berikutnya. Target tim tetap sederhana: dua hari latihan per orang per pekan.
```

### 12.2 Rule-based trend

Tidak ada generative AI. Trend ditentukan secara deterministik:

- `strongest_dimension`: max average dengan tie mengikuti urutan rubric canonical.
- `focus_dimension`: min average dengan tie mengikuti urutan rubric canonical.
- `team_delta`: current week overall average dikurangi previous week overall
  average, hanya jika kedua week memiliki minimal tiga eligible reports total.
- `most_improved`: member dengan delta positive terbesar dan minimal dua eligible
  reports pada kedua week yang dibandingkan.

Gunakan copy netral: `area fokus bersama`, bukan `kelemahan tim`.

### 12.3 Scheduled weekly recap

- Default: Jumat, `atHour(16)`, Asia/Jakarta.
- Apps Script time-driven trigger dapat berjalan pada waktu acak di dalam jam
  tersebut; dokumentasi UI tidak boleh menjanjikan tepat 16:00.
- Weekly recap hanya aktif jika `WEEKLY_RECAP_ENABLED=true` pada space dan app
  credentials telah valid.
- `RecapRuns` mencegah pengiriman ulang untuk `(space_id, week_id, run_type)`.
- Manual `/rekap` tidak mengunci scheduled recap karena `run_type` berbeda.
- Jika send gagal, simpan `FAILED` dan boleh retry dengan deterministic client
  message ID yang sama agar response yang hilang tidak menyebabkan message ganda.

Untuk pesan proaktif atas nama app, gunakan service account dan scope
`https://www.googleapis.com/auth/chat.bot`. Simpan service account email dan
private key hanya di Script Properties. Jangan commit key. Advanced Chat service
dapat menerima Authorization header dari OAuth2 service.

Fallback user-auth boleh disediakan untuk development, tetapi pesan akan
diatribusikan ke user pemilik trigger. Production default tetap app-auth.

## 13. Arsitektur Teknis

### 13.1 Komponen

| Komponen | Tanggung jawab |
|---|---|
| Google Chat | Invocation dan rendering response |
| Apps Script event handlers | Routing synchronous event |
| Parser | Normalisasi, extraction, validation |
| Repository | Batch read/write Sheet dan schema mapping |
| Gamification engine | Eligibility, XP, level, streak, badge, quest |
| Recap engine | Aggregation dan copy deterministik |
| Google Sheets | Append-only logs, config, dan cached state |
| Script Properties | Deployment config dan secret |
| LockService | Serialize mutation kritis |
| CacheService | Cache config/read-heavy data, bukan source of truth |
| Advanced Chat service | Proactive weekly message |

### 13.2 Struktur source yang diharapkan

```text
src/
  appsscript.json
  Config.gs
  Main.gs
  CommandRouter.gs
  ReportParser.gs
  ReportValidator.gs
  SheetRepository.gs
  GamificationService.gs
  BadgeService.gs
  QuestService.gs
  RecapService.gs
  ChatMessageService.gs
  TriggerService.gs
  AuthService.gs
  Bootstrap.gs
  Utils.gs
  TestRunner.gs
  Test_Fixtures.gs
  Test_ReportParser.gs
  Test_Gamification.gs
  Test_Repository.gs
  Test_Recap.gs
docs/
  IMPLEMENTATION_BLUEPRINT.md
  EXECUTOR_PROMPT.md
  DEPLOYMENT.md
  IMPLEMENTATION_STATUS.md
.clasp.json.example
.gitignore
```

Apps Script memakai global namespace. Semua function internal diberi suffix `_`
untuk mengurangi accidental exposure. Hanya entry point, bootstrap command, dan
test runner yang public. Simpan test `.gs` di bawah `src/` agar ikut ter-push oleh
`clasp` dengan `rootDir=src`; Apps Script tidak memiliki module test terpisah.

### 13.3 Batas fungsi

Pure logic, tanpa akses Apps Script service:

- `parsePracticeReport`
- `validatePracticeReport`
- `calculateReportRewards`
- `calculateLevel`
- `calculateWeekId`
- `evaluateBadgeRules`
- `evaluateQuestRule`
- `buildRecapModel`
- `formatChatResponse`

Integration logic:

- Membaca event Google Chat.
- Membaca dan menulis Sheet.
- Lock, cache, UUID, digest, timezone formatting.
- Mengirim proactive message.

## 14. Alur Pemrosesan Laporan

```text
onMessage
  -> authorize space and route /laporan
  -> extract raw report text
  -> parse and validate
  -> return friendly error if invalid
  -> acquire ScriptLock
  -> check source_message_id
  -> check normalized fingerprint in 24-hour window
  -> upsert member by space_id + user_id
  -> determine reward eligibility
  -> append report with PROCESSING status
  -> calculate and append XP ledger entries
  -> evaluate quest and append reward once
  -> evaluate badges and append rewards once
  -> update cached member state
  -> mark report COMPLETED and store response snapshot
  -> release lock in finally
  -> return synchronous Chat response
```

Seluruh jalur normal harus selesai jauh di bawah batas synchronous response 30
detik. Gunakan satu batch read untuk histori relevan dan batch write per sheet
sebisa mungkin. Jangan scan raw message seluruh Sheet pada setiap request.

### 14.1 Duplicate strategy

Ada dua lapis:

1. `source_message_id` melindungi retry event yang sama.
2. `fingerprint_sha256` melindungi laporan sama yang dikirim ulang sebagai pesan
   baru dalam 24 jam oleh anggota dan space yang sama.

Fingerprint input:

```text
space_id + "|" + user_id + "|" + normalized_report_text
```

Jangan memasukkan timestamp ke fingerprint. Stored fingerprint tidak mengandung
raw text.

Jika duplicate report ditemukan, jangan buat `Reports` row kedua dan jangan buat
ledger. Kembalikan stored response atau duplicate copy.

### 14.2 Recovery status

`Reports.processing_status` dapat bernilai:

- `PROCESSING`
- `COMPLETED`
- `FAILED`

Jika retry menemukan `PROCESSING` yang lebih muda dari lima menit, kembalikan
pesan bahwa laporan sedang diproses. Jika lebih tua, recovery boleh melanjutkan
dengan mengecek ledger idempotency key sebelum menulis reward.

## 15. Model Data Google Sheets

`XpLedger`, `MemberBadges`, `WeeklySnapshots`, dan `AuditLog` adalah append-only.
`Reports` di-append sekali, lalu processing fields boleh diperbarui sampai status
`COMPLETED`; setelah itu business fields immutable. Koreksi XP dilakukan dengan
ledger adjustment, bukan mengedit transaksi lama. `Members`, `Spaces`,
`QuestProgress`, `RecapRuns`, dan `Config` adalah mutable projection atau
operational state.

Semua timestamp disimpan dalam RFC 3339 UTC. Field `local_date` dan `week_id`
disimpan terpisah untuk query gamification. Header di bawah bersifat kontrak;
urutan kolom hanya boleh berubah melalui schema migration yang eksplisit.

### 15.1 `Spaces`

```text
space_id
space_display_name
status
timezone
weekly_goal_days
weekly_recap_enabled
weekly_recap_day
weekly_recap_hour
first_added_at
removed_at
updated_at
```

Primary key logis: `space_id` seperti `spaces/AAA...`.

### 15.2 `Members`

```text
member_key
space_id
user_id
display_name
status
first_seen_at
last_report_at
last_eligible_report_at
total_xp_cached
level_cached
current_week_streak_cached
best_week_streak_cached
last_qualified_week_id
eligible_report_count_cached
updated_at
```

`member_key = sha256(space_id + "|" + user_id)` atau deterministic escaped
composite. Jangan gunakan display name sebagai key.

### 15.3 `Reports`

```text
report_id
source_message_id
source_thread_id
fingerprint_sha256
space_id
member_key
user_id
sender_display_name
report_name
submitted_at
local_date
week_id
topic
structure_score
clarity_score
pronunciation_score
fluency_score
energy_score
time_score
overall_average
actual_minutes
target_minutes
duration_ratio
effective_percentage
strengths
improvement_focus
phrase_suggestion
raw_message
parser_version
reward_eligible
reward_ineligible_reason
growth_baseline
growth_delta
xp_total
level_before
level_after
processing_status
response_text
created_at
updated_at
```

Unique logis: `source_message_id`; fingerprint unique hanya dalam duplicate window,
bukan global selamanya.

### 15.4 `XpLedger`

```text
transaction_id
idempotency_key
space_id
member_key
report_id
quest_id
badge_id
transaction_type
points
reason
week_id
occurred_at
created_at
```

`idempotency_key` wajib dan unique logis. Contoh:

```text
REPORT:<report_id>:REPORT_BASE
REPORT:<report_id>:DURATION_TARGET
QUEST:<member_key>:<quest_id>:<week_id>
BADGE:<member_key>:<badge_id>
```

### 15.5 `Badges`

```text
badge_id
badge_name
description
category
rule_type
rule_config_json
xp_reward
active
display_order
created_at
updated_at
```

Seed harus idempotent berdasarkan `badge_id`.

### 15.6 `MemberBadges`

```text
member_badge_id
idempotency_key
space_id
member_key
badge_id
source_report_id
earned_at
xp_transaction_id
created_at
```

Unique logis: `(member_key, badge_id)`.

### 15.7 `Quests`

```text
quest_id
space_id
week_id
quest_name
description
rule_type
rule_config_json
target_value
xp_reward
status
start_at
end_at
created_at
updated_at
```

`space_id=GLOBAL` dapat dipakai sebagai template seed. Bootstrap space baru
menyalin quest template untuk week berjalan jika belum ada quest aktif.

### 15.8 `QuestProgress`

```text
quest_progress_id
idempotency_key
space_id
week_id
quest_id
member_key
progress_value
target_value
completed
completed_at
xp_transaction_id
updated_at
```

Unique logis: `(quest_id, member_key, week_id)`.

### 15.9 `WeeklySnapshots`

```text
snapshot_id
recap_run_id
space_id
week_id
member_key
display_name
valid_report_count
eligible_report_count
distinct_practice_days
weekly_xp
overall_average
structure_average
clarity_average
pronunciation_average
fluency_average
energy_average
time_average
overall_delta_vs_previous_week
week_streak
weekly_rank
quest_completed
generated_at
```

Snapshot dibuat saat scheduled recap. Manual recap boleh dihitung live dan tidak
harus menulis snapshot.

### 15.10 `RecapRuns`

```text
recap_run_id
idempotency_key
space_id
week_id
run_type
status
content_hash
chat_message_id
error_code
error_message
started_at
completed_at
created_at
```

`run_type`: `SCHEDULED` atau `MANUAL`. Scheduled retry memperbarui row logical
run yang sama dan menambah detail attempt ke `AuditLog`; jangan membuat logical
run baru. Hanya `SCHEDULED` yang memakai unique key
`SCHEDULED:<space_id>:<week_id>`. Gunakan deterministic Chat client message ID
berbasis hash key tersebut untuk setiap retry.

### 15.11 `Config`

```text
key
value
value_type
description
updated_at
```

### 15.12 `AuditLog`

```text
log_id
timestamp
severity
action
space_id
member_key
report_id
source_message_id
details_json
```

Audit log tidak menyimpan service account key, access token, atau full event
payload.

## 16. Konfigurasi

### 16.1 Script Properties

| Property | Wajib | Keterangan |
|---|---|---|
| `SPREADSHEET_ID` | Ya | Data store utama |
| `APP_ENV` | Ya | `development`, `staging`, atau `production` |
| `ALLOWED_SPACE_IDS` | Production | Comma-separated allowlist; kosong hanya untuk development |
| `ADMIN_USER_IDS` | Ya | Comma-separated `users/...` |
| `SERVICE_ACCOUNT_EMAIL` | Scheduled recap | App-auth issuer |
| `SERVICE_ACCOUNT_PRIVATE_KEY` | Scheduled recap | Secret PEM, newline dipulihkan saat runtime |
| `SCHEDULED_POST_MODE` | Ya | Default `DISABLED`; opsi `APP_CREDENTIALS`, `USER_CREDENTIALS` |

### 16.2 Default Config sheet

| Key | Default | Type |
|---|---:|---|
| `APP_NAME` | Academy Arena | string |
| `TIMEZONE` | Asia/Jakarta | string |
| `WEEKLY_GOAL_DAYS` | 2 | integer |
| `MIN_ACTUAL_MINUTES` | 2 | decimal |
| `MAX_REWARDED_REPORTS_PER_CATEGORY_PER_DAY` | 1 | integer |
| `DURATION_RATIO_MIN` | 0.8 | decimal |
| `DURATION_RATIO_MAX` | 1.2 | decimal |
| `GROWTH_BASELINE_REPORTS` | 3 | integer |
| `GROWTH_SMALL_THRESHOLD` | 0.2 | decimal |
| `GROWTH_LARGE_THRESHOLD` | 0.5 | decimal |
| `XP_REPORT_BASE` | 20 | integer |
| `XP_NON_SPEAKING_REPORT_BASE` | 10 | integer |
| `XP_DURATION_TARGET` | 5 | integer |
| `XP_GROWTH_SMALL` | 5 | integer |
| `XP_GROWTH_LARGE` | 10 | integer |
| `XP_BALANCED_DELIVERY` | 5 | integer |
| `LEADERBOARD_LIMIT` | 3 | integer |
| `DUPLICATE_WINDOW_HOURS` | 24 | integer |
| `WEEKLY_RECAP_DAY` | FRIDAY | enum |
| `WEEKLY_RECAP_HOUR` | 16 | integer |
| `PARSER_VERSION` | 1.0 | string |
| `SCHEMA_VERSION` | 1 | integer |

Default source berada pada satu object immutable di bagian atas `Config.gs`.
Nilai dari `Config` sheet boleh meng-override default setelah type validation.
Cache maksimal lima menit dan harus dapat dihapus oleh bootstrap.

Tambahan safety default:

| Key | Default | Type |
|---|---:|---|
| `ALLOW_DIRECT_MESSAGE_REPORTS` | false | boolean |
| `MAX_INPUT_LENGTH` | 8000 | integer |
| `MAX_AUDIT_RAW_LENGTH` | 2000 | integer |
| `LOCK_TIMEOUT_MS` | 5000 | integer |
| `MAX_RECAP_MEMBER_LINES` | 20 | integer |
| `CONFIG_CACHE_SECONDS` | 300 | integer |

## 17. Kontrak Event dan Normalisasi Identitas

Gunakan fallback defensif karena event shape dapat berbeda antar jenis invocation:

| Data | Sumber utama | Fallback |
|---|---|---|
| `space_id` | `event.space.name` | `event.message.space.name` |
| `space_display_name` | `event.space.displayName` | string kosong |
| `user_id` | `event.user.name` | `event.message.sender.name` |
| `display_name` | `event.user.displayName` | `event.message.sender.displayName`, lalu `Unknown User` |
| `source_message_id` | `event.message.name` | hard error; mutation tidak boleh diteruskan |
| `source_thread_id` | `event.message.thread.name` | string kosong |
| `submitted_at` | `event.message.createTime` | `event.eventTime`, lalu current time |
| command ID | `event.message.slashCommand.commandId` | `event.appCommandMetadata.appCommandId` jika tersedia |
| report text | `event.message.argumentText` | sanitized `event.message.text` |

Display name boleh berubah dan selalu di-refresh pada interaksi terbaru. User ID
tidak boleh diambil dari report name. Email tidak diperlukan untuk MVP.

Perbedaan `report_name` dengan Chat display name tidak membuat laporan ditolak.
Simpan keduanya untuk audit dan tetap sapa pengguna dengan Chat display name.

Jika `ALLOW_DIRECT_MESSAGE_REPORTS=false`, `/bantuan` tetap bekerja di DM tetapi
command data mengarahkan pengguna ke team space agar statistik tidak terpecah.

## 18. Algoritma Inti

### 18.1 Week ID

`week_id` adalah tanggal Senin lokal dalam format `YYYY-MM-DD`, bukan nomor ISO
week. Contoh: seluruh event dari Senin 10 Agustus sampai Minggu 16 Agustus 2026
memakai `week_id=2026-08-10`. Format ini mengurangi ambiguity pada pergantian
tahun.

### 18.2 Reward calculation

Input pure function:

```javascript
{
  report,
  previousEligibleReports,
  eligibleReportsOnLocalDate,
  config
}
```

Output:

```javascript
{
  rewardEligible,
  ineligibleReason,
  overallAverage,
  durationRatio,
  growthBaseline,
  growthDelta,
  directTransactions: [
    { type, points, reason, idempotencySuffix }
  ]
}
```

Urutan evaluasi:

1. Cek minimum duration dan daily reward cap.
2. Hitung overall average dan duration ratio.
3. Jika eligible, tambahkan base.
4. Tambahkan duration bonus jika ratio inklusif pada batas 0.8 dan 1.2.
5. Hitung baseline dari tiga eligible report sebelumnya.
6. Tambahkan tepat satu growth bonus.
7. Tambahkan balanced bonus jika semua score >= 4.

`Reports.xp_total` adalah total seluruh ledger transaction yang disebabkan report,
termasuk quest dan badge reward. `level_before` diambil sebelum transaksi apa pun;
`level_after` diambil setelah seluruh transaksi report, quest, dan badge selesai.

### 18.3 Level calculation

Iterasi threshold dari terbesar ke terkecil dan pilih threshold tertinggi yang
`total_xp >= minimum_xp`. Total XP negatif hanya mungkin dari future admin
adjustment; level tetap tidak turun dari cached historical max.

### 18.4 Streak calculation

1. Bentuk map `week_id -> set(local_date)` dari eligible reports.
2. Qualified week memiliki set size >= `WEEKLY_GOAL_DAYS`.
3. Jika current week qualified, hitung run mundur mulai current week.
4. Jika current week belum qualified, hitung run mundur mulai previous week.
5. Jika start week tidak qualified, current streak adalah 0.
6. Best streak adalah run qualified terpanjang di seluruh histori.

Jalankan dengan helper date yang timezone-aware. Jangan memakai timezone runtime
lokal secara implisit.

### 18.5 Quest completion

Quest progress hanya memakai eligible report. Evaluasi nilai baru, lalu:

1. Upsert `QuestProgress` dengan lock masih aktif.
2. Jika melintasi target dan belum completed, append satu quest ledger entry.
3. Simpan transaction ID dan `completed_at`.
4. Jika sudah completed, tidak ada mutasi reward.

### 18.6 Badge completion

Badge service menerima snapshot histori setelah report dan quest diterapkan.
Untuk setiap badge aktif:

1. Skip jika `(member_key, badge_id)` sudah ada.
2. Evaluate rule type yang dikenal.
3. Jika true, append `MemberBadges` dan badge ledger dengan idempotency key.
4. Unknown rule type ditulis sebagai warning dan dilewati, bukan membuat request
   pengguna gagal.

### 18.7 Rebuild cache

Sediakan admin function `rebuildMemberProjections()` yang:

- Membaca ledger, reports, dan badges.
- Menghitung ulang seluruh cached field pada `Members`.
- Tidak mengubah append-only logs.
- Aman dijalankan berulang kali.
- Memerlukan pemanggil admin ketika diekspos melalui UI; untuk MVP boleh hanya
  dijalankan manual dari Apps Script editor.

## 19. Repository dan Konsistensi Data

### 19.1 Header mapping

Repository membaca header row dan membuat `columnName -> index`. Dilarang menulis
berdasarkan hard-coded column number tanpa validasi header. Missing atau duplicate
header menghasilkan `E_SCHEMA_MISMATCH` dan menghentikan mutation.

### 19.2 Bootstrap

`bootstrapApplication()` harus idempotent:

- Membuat tab yang belum ada.
- Menulis exact header pada tab baru atau kosong.
- Memvalidasi tab existing tanpa menghapus atau mengurutkan ulang data.
- Menambahkan seed Config dan Badge hanya jika key belum ada.
- Tidak menimpa custom config atau badge yang sudah ada.
- Menyediakan quest template default.
- Freeze dan format header untuk usability, tanpa formula business logic.
- Menulis `SCHEMA_VERSION=1`.

Jika tab existing memiliki schema berbeda, bootstrap harus fail dengan instruksi
migration. Jangan otomatis menggeser kolom berisi data.

### 19.3 Lock dan write ordering

Gunakan `LockService.getScriptLock()` untuk seluruh transaction report. Selalu
release pada `finally`. Jika lock tidak didapat dalam `LOCK_TIMEOUT_MS`, kembalikan
pesan retry dan jangan melakukan partial write.

Urutan write yang disarankan:

1. Append report `PROCESSING`.
2. Append direct XP ledger.
3. Upsert quest progress dan append quest reward jika ada.
4. Append member badges dan badge rewards jika ada.
5. Update `Members` projection.
6. Update report `COMPLETED`, final XP, level, dan response snapshot.

Setiap ledger append memeriksa idempotency key. Recovery dapat melanjutkan urutan
tanpa menduplikasi poin.

### 19.4 Formula injection

Semua free-text input dianggap tidak tepercaya. Untuk field text yang akan ditulis
ke Sheet:

- Prefix apostrophe jika trimmed value dimulai dengan `=`, `+`, `-`, atau `@`.
- Set number format text pada kolom raw/free text.
- Jangan pernah mengevaluasi Config value sebagai formula atau JavaScript.
- Numeric field hanya ditulis setelah strict numeric validation.

## 20. Error Handling dan Observability

### 20.1 Error code

| Code | Contoh | Respons user |
|---|---|---|
| `E_PARSE_INVALID` | Field laporan kurang | Daftar field yang perlu diperbaiki |
| `E_INPUT_TOO_LONG` | Input > batas | Minta laporan yang lebih ringkas |
| `E_SPACE_NOT_ALLOWED` | Space di luar allowlist | Hubungi admin |
| `E_DM_DISABLED` | Laporan dikirim dari DM | Gunakan team space |
| `E_DUPLICATE` | Message atau fingerprint sama | Sudah tercatat, tanpa reward baru |
| `E_LOCK_TIMEOUT` | Submission bersamaan | Minta retry beberapa detik lagi |
| `E_SCHEMA_MISMATCH` | Header Sheet berubah | Pesan maintenance dan audit error |
| `E_STORAGE_WRITE` | Sheet write gagal | Pesan maintenance, jangan klaim sukses |
| `E_AUTH_APP` | App credentials gagal | Scheduled recap gagal, interaction tetap hidup |
| `E_RECAP_SEND` | Chat API send gagal | Mark recap failed dan bisa retry |

Pesan user tidak boleh memuat stack trace, spreadsheet ID, token, private key, atau
internal row number.

### 20.2 Audit

Audit action minimum:

- `APP_ADDED_TO_SPACE`
- `APP_REMOVED_FROM_SPACE`
- `REPORT_PARSE_REJECTED`
- `REPORT_DUPLICATE`
- `REPORT_COMPLETED`
- `REPORT_PROCESSING_FAILED`
- `BADGE_AWARDED`
- `QUEST_COMPLETED`
- `RECAP_SENT`
- `RECAP_FAILED`
- `SCHEMA_MISMATCH`

Gunakan `console.error` untuk exception teknis agar terlihat di Apps Script
Executions, lalu tulis sanitized summary ke `AuditLog` jika storage masih sehat.

### 20.3 Performance target

- Normal `/laporan`: target < 5 detik, hard platform response < 30 detik.
- Read dan write dilakukan secara batch.
- Scope MVP diasumsikan sampai sekitar 10.000 report. Setelah itu lakukan archive
  tahunan atau pindah data store.
- Cache hanya optimization. Request tetap benar jika cache kosong.

## 21. Security dan Privacy

- Gunakan Sheet dengan akses terbatas ke admin atau lead yang membutuhkan.
- Gunakan allowlist space pada production.
- Simpan secret hanya di Script Properties.
- Gunakan OAuth scope minimum.
- Jangan menyimpan audio, transcript lengkap voice session, atau GPT conversation.
- Simpan raw report karena dibutuhkan untuk audit parser, tetapi jangan kirim ulang
  raw report pada leaderboard atau recap.
- Jangan memakai email sebagai key atau menampilkan user ID di Chat.
- Jangan menampilkan daftar anggota yang belum latihan.
- Tandai app sebagai internal/private sesuai kebijakan Workspace organisasi.
- Rotasi service account key jika terekspos dan nonaktifkan scheduled recap sampai
  key baru terpasang.
- `onRemoveFromSpace` tidak menghapus data historis. Retention dan deletion request
  ditangani admin di luar MVP dengan backup dan audit.

## 22. Manifest dan Dependency

`appsscript.json` minimum harus memakai V8, timezone yang benar, Stackdriver
exception logging, dan Advanced Chat service v1. Scope minimum:

```text
https://www.googleapis.com/auth/spreadsheets
https://www.googleapis.com/auth/script.scriptapp
https://www.googleapis.com/auth/script.external_request
```

Jika `USER_CREDENTIALS` fallback diaktifkan, tambahkan:

```text
https://www.googleapis.com/auth/chat.messages.create
```

Scope `chat.bot` digunakan oleh service account OAuth service, bukan token user
Apps Script. Implementasi app-auth membutuhkan Apps Script OAuth2 library atau
helper setara untuk membuat access token service account. Jangan membuat custom
crypto/JWT jika library resmi/de facto maintained tersedia di environment.

## 23. Setup dan Deployment

### 23.1 Prasyarat manual

- Google Workspace account dalam domain organisasi.
- Hak membuat Google Cloud project dan Apps Script project.
- Google Sheet kosong khusus aplikasi.
- Izin untuk mengaktifkan Google Chat API.
- Group atau daftar user untuk Visibility testing.
- Service account hanya jika scheduled recap diaktifkan.

### 23.2 Urutan deployment interactive MVP

1. Buat atau pilih standard Google Cloud project.
2. Aktifkan Google Chat API.
3. Buat Apps Script project dan hubungkan ke Cloud project yang sama.
4. Push source dengan `clasp` atau tempel source terverifikasi.
5. Aktifkan Advanced Google service `Chat API v1`.
6. Set `SPREADSHEET_ID`, `APP_ENV`, `ALLOWED_SPACE_IDS`, dan `ADMIN_USER_IDS` pada
   Script Properties.
7. Jalankan `bootstrapApplication()` dan periksa seluruh tab serta seed.
8. Jalankan `runAllTests()`; jangan lanjut jika ada failure.
9. Buat test deployment dan salin deployment ID.
10. Di Google Chat API Configuration, nonaktifkan mode Workspace add-on jika
    memakai classic Chat app, aktifkan interactive features, pilih Apps Script,
    lalu masukkan deployment ID.
11. Aktifkan `Join spaces and group conversations`.
12. Daftarkan lima slash commands dengan ID persis dari bagian 8.1.
13. Batasi Visibility ke tester atau Google Group tim.
14. Tambahkan app ke test space dan verifikasi welcome message.
15. Kirim valid fixture melalui `/laporan`, lalu cek response, Reports, XpLedger,
    Members, badge, dan quest.
16. Kirim fixture sama dua kali untuk memverifikasi idempotensi.

Untuk first-time setup ketika space ID belum diketahui, gunakan
`APP_ENV=development` dengan allowlist kosong hanya selama test, tambahkan app ke
space, lalu ambil `event.space.name` dari tab `Spaces` atau execution log. Setelah
itu isi `ALLOWED_SPACE_IDS` dan ubah environment ke production. Semua slash
command P0 dikonfigurasi tanpa membuka dialog.

### 23.3 Mengaktifkan scheduled recap

1. Buat service account pada Cloud project yang sama dengan Chat app.
2. Siapkan OAuth2 service dengan scope `https://www.googleapis.com/auth/chat.bot`.
3. Simpan email dan private key di Script Properties.
4. Set `SCHEDULED_POST_MODE=APP_CREDENTIALS`.
5. Jalankan `verifyAppCredentials()` untuk mengirim pesan test ke allowlisted
   space atau melakukan harmless authenticated check.
6. Set `weekly_recap_enabled=true` pada row `Spaces` yang dituju.
7. Jalankan `installWeeklyRecapTrigger()`; fungsi harus menghapus duplicate
   trigger milik fungsi yang sama sebelum membuat satu trigger baru.
8. Jalankan `runWeeklyRecapDryRun()` dan periksa output tanpa mengirim.
9. Jalankan satu manual send dan periksa `RecapRuns` serta Chat message ID.

App harus tetap menjadi member target space. Scope `chat.bot` biasanya tidak
memerlukan consent user, tetapi kebijakan organisasi dapat membatasi pembuatan
atau penyimpanan service account key dan harus dihormati.

Time-driven trigger berjalan sebagai akun pembuat trigger dan dapat bergeser di
dalam jam terpilih. App message tetap memakai service account access token.

### 23.4 Rollback

- Nonaktifkan Chat app Visibility atau keluarkan app dari space untuk menghentikan
  invocation baru.
- Hapus weekly trigger melalui Apps Script UI atau helper idempotent.
- Set `SCHEDULED_POST_MODE=DISABLED` untuk menghentikan proactive posts.
- Jangan menghapus Sheet. Backup sebelum schema migration atau data correction.
- Redeploy versi source sebelumnya jika diperlukan; jangan melakukan perubahan
  manual pada ledger lama.

## 24. Test Strategy

### 24.1 Prinsip

- Business logic diuji sebagai pure function dengan deterministic clock.
- Repository diuji dengan fake repository atau disposable test spreadsheet.
- Test tidak boleh menulis ke production spreadsheet.
- Semua date test menyebut timezone secara eksplisit.
- Fixture event menyertakan `message.name`, `space.name`, dan `user.name`.
- `runAllTests()` menghasilkan jumlah passed, failed, dan detail assertion.
- Test failure harus throw pada akhir agar terlihat sebagai failed execution.

### 24.2 Parser test minimum

| ID | Kasus | Expected |
|---|---|---|
| P-001 | Format canonical lengkap | Parse sukses seluruh field |
| P-002 | Emoji dihapus | Parse sukses |
| P-003 | Extra blank line dan whitespace | Parse sukses |
| P-004 | Menit decimal memakai koma | Nilai decimal benar |
| P-005 | Separator rubric `|` | Enam score benar |
| P-006 | Curly quote pada phrase | Phrase tanpa quote wrapper |
| P-007 | Satu rubric hilang | Error menunjuk rubric tersebut |
| P-008 | Score 0 atau 6 | Validation error |
| P-009 | Percentage 101 | Validation error |
| P-010 | Target minute nol | Validation error |
| P-011 | Report lebih dari max input | `E_INPUT_TOO_LONG` |
| P-012 | Topic diawali formula marker | Stored safely as text |
| P-013 | Label muncul di isi strengths | Parser tidak salah mengambil field |
| P-014 | Tag dan mention berada di awal | Invocation berhasil dibuang |

### 24.3 Gamification test minimum

| ID | Kasus | Expected |
|---|---|---|
| G-001 | Report eligible pertama | Base XP dan First Step sekali |
| G-002 | Duration ratio tepat 0.8 | Bonus diberikan |
| G-003 | Duration ratio tepat 1.2 | Bonus diberikan |
| G-004 | Report kedua pada local date sama | Disimpan, XP 0, quest tidak maju |
| G-005 | Dua report berbeda di dua hari | Week qualified dan quest complete |
| G-006 | Baru dua previous reports | Growth baseline null |
| G-007 | Tiga previous reports dan delta 0.20 | Small growth |
| G-008 | Delta tepat 0.50 | Large growth saja |
| G-009 | Semua score tepat 4 | Balanced bonus |
| G-010 | Total melintasi threshold level | Satu level-up message |
| G-011 | Current week belum qualified, previous qualified | Streak belum putus |
| G-012 | Previous week tidak qualified | Streak 0 |
| G-013 | Badge rule true dua kali | Badge dan XP hanya sekali |
| G-014 | Quest event di-retry | Quest XP hanya sekali |
| G-015 | Comeback setelah tepat 21 hari | Badge diberikan |
| G-016 | Sunday to Monday Asia/Jakarta | Week ID berpindah benar |
| G-017 | UTC timestamp dekat midnight Jakarta | Local date benar |

### 24.4 Repository dan reliability test minimum

| ID | Kasus | Expected |
|---|---|---|
| R-001 | Bootstrap pada Sheet kosong | Semua tab, header, dan seed dibuat |
| R-002 | Bootstrap dijalankan dua kali | Tidak ada duplicate |
| R-003 | Header mandatory hilang | Fail fast `E_SCHEMA_MISMATCH` |
| R-004 | Duplicate source message ID | Tidak ada row atau ledger baru |
| R-005 | Fingerprint sama dalam 24 jam | Tidak ada reward baru |
| R-006 | Fingerprint sama setelah 24 jam | Boleh menjadi report baru jika hari berbeda |
| R-007 | Lock tidak diperoleh | Tidak ada partial mutation |
| R-008 | Recovery report PROCESSING lama | Melanjutkan tanpa duplicate ledger |
| R-009 | Formula-like free text | Cell tidak dieksekusi sebagai formula |
| R-010 | Members cache dihapus lalu rebuild | Sama dengan ledger source of truth |

### 24.5 Command dan recap test minimum

| ID | Kasus | Expected |
|---|---|---|
| C-001 | Slash command ID 1 | Routed ke laporan |
| C-002 | @mention `#laporan` | Routed ke laporan |
| C-003 | Unknown command | Bantuan ringkas |
| C-004 | `/profil` tanpa histori | Empty-state yang ramah |
| C-005 | `/peringkat` tie | Tie-breaker deterministik |
| C-006 | `/rekap` tanpa data | Empty-state, tidak divide by zero |
| C-007 | Recap dengan 12 anggota | Semua anggota aktif tercakup |
| C-008 | Current/previous comparable | Team delta benar |
| C-009 | Data belum cukup untuk delta | Tidak mengarang trend |
| C-010 | Scheduled recap dipanggil dua kali | Hanya satu message |
| C-011 | Scheduled post disabled | Dry/no-op yang tercatat, tanpa send |
| C-012 | App auth gagal | Recap FAILED, interaction command tetap hidup |

## 25. Acceptance Criteria P0

Model implementasi harus membuat `docs/IMPLEMENTATION_STATUS.md` dan memetakan
setiap ID berikut ke test atau bukti manual.

| ID | Acceptance criterion |
|---|---|
| AC-001 | Bootstrap dapat dijalankan dua kali tanpa duplicate tab, header, seed, atau data |
| AC-002 | `/laporan` canonical tersimpan dan menghasilkan respons reward |
| AC-003 | @mention dengan `#laporan` bekerja sebagai fallback |
| AC-004 | Invalid report menghasilkan seluruh error yang relevan dan tidak membuat reward |
| AC-005 | Member identity berasal dari Chat user ID, bukan report name atau display name |
| AC-006 | Laporan valid disimpan dengan raw dan parsed fields lengkap |
| AC-007 | Duplicate event dan duplicate report tidak menggandakan data atau XP |
| AC-008 | Report valid kedua pada hari lokal sama disimpan dengan XP 0 |
| AC-009 | Report di bawah minimum duration disimpan non-eligible dengan alasan yang jelas |
| AC-010 | Setiap perubahan XP memiliki unique ledger entry dan reason |
| AC-011 | Base, duration, growth, dan balanced reward mengikuti boundary default |
| AC-012 | Growth memakai tepat tiga eligible report sebelumnya milik anggota yang sama |
| AC-013 | Level dihitung dari ledger total dan level-up diumumkan sekali |
| AC-014 | Weekly streak mengikuti dua distinct local dates dan tidak putus prematur |
| AC-015 | Setiap badge hanya dapat diperoleh dan diberi XP sekali |
| AC-016 | Weekly quest progress dan reward idempotent |
| AC-017 | `/profil` menampilkan level, XP, streak, week progress, quest, dan badge |
| AC-018 | `/peringkat` deterministik dan tidak menampilkan bottom rank atau zero-activity list |
| AC-019 | `/rekap`, `/rekap lalu`, dan `/rekap semua` menghasilkan agregasi yang benar |
| AC-020 | Recap tanpa data aman dan memiliki empty-state |
| AC-021 | Scheduled recap default disabled dan tidak mengirim tanpa konfigurasi |
| AC-022 | Scheduled recap app-auth mencatat send result dan tidak terkirim dua kali |
| AC-023 | Installer trigger idempotent dan tidak membuat duplicate weekly trigger |
| AC-024 | Semua free text aman dari formula injection |
| AC-025 | Production menolak space di luar allowlist tanpa mutation |
| AC-026 | Storage failure tidak pernah menghasilkan pesan palsu bahwa laporan sukses |
| AC-027 | Recovery dari PROCESSING state tidak menduplikasi ledger |
| AC-028 | Tidak ada spreadsheet ID, private key, token, atau admin identity di repository |
| AC-029 | Seluruh test minimum pada bagian 24 lulus |
| AC-030 | Deployment guide dapat diikuti admin dan memisahkan langkah otomatis dari manual |

## 26. Rencana Implementasi untuk Model Eksekutor

### Fase 0 - Orientasi dan scaffolding

Output:

- Struktur folder dan placeholder file.
- `.gitignore` dan `.clasp.json.example`.
- Constants, pure utility, test harness skeleton.
- `docs/IMPLEMENTATION_STATUS.md` dengan seluruh AC berstatus pending.

Exit gate: source dapat dipush sebagai Apps Script project tanpa syntax error.

### Fase 1 - Schema dan repository

Output:

- Exact header constants.
- Idempotent bootstrap dan seed.
- Header mapping, batch read/write, text sanitization.
- Script Properties loader dan typed Config loader.
- Repository tests R-001 sampai R-003 dan R-009.

Exit gate: bootstrap kedua tidak mengubah row count atau schema.

### Fase 2 - Parser dan validator

Output:

- Invocation cleanup.
- Tolerant parser dan strict validator.
- Friendly validation formatter.
- Parser tests P-001 sampai P-014.

Exit gate: semua valid dan invalid fixture terklasifikasi benar.

### Fase 3 - Transaction dan idempotensi

Output:

- Identity normalization.
- Message ID dan fingerprint duplicate checks.
- Lock, PROCESSING/COMPLETED/FAILED workflow.
- Recovery path dan AuditLog.
- Repository tests R-004 sampai R-008.

Exit gate: replay event tidak mengubah total row atau total XP.

### Fase 4 - Gamification engine

Output:

- Reward eligibility dan ledger.
- Level, streak, quest, badge, cache projection.
- `rebuildMemberProjections()`.
- Gamification tests G-001 sampai G-017.

Exit gate: jumlah XP cached sama dengan sum ledger untuk setiap member fixture.

### Fase 5 - Chat commands

Output:

- `onAddToSpace`, `onMessage`, `onRemoveFromSpace`.
- Slash command router dan @mention fallback.
- `/laporan`, `/profil`, `/peringkat`, `/bantuan`.
- User copy dan command tests.

Exit gate: fixture event untuk lima command tidak throw dan menghasilkan payload
Chat yang valid.

### Fase 6 - Recap

Output:

- Current, previous, dan lifetime aggregation.
- Deterministic trend dan tie-breakers.
- `/rekap` formatting.
- Recap tests C-006 sampai C-009.

Exit gate: aggregate fixture dapat dihitung ulang manual dan hasilnya sama.

### Fase 7 - Scheduled recap

Output:

- OAuth2 app credentials helper.
- Advanced Chat proactive send.
- Idempotent `RecapRuns` dan message ID.
- Trigger install/remove, dry run, dan verification helper.
- Tests dengan mocked sender; manual verification dicatat terpisah.

Exit gate: mode disabled no-op, duplicate run no-op, dan auth failure recoverable.

### Fase 8 - Hardening dan handoff

Output:

- Full test run.
- Scope dan secret scan.
- `docs/DEPLOYMENT.md` langkah demi langkah.
- `docs/IMPLEMENTATION_STATUS.md` berisi status, evidence, dan known limitations.
- Sample Sheet screenshot atau header verification log jika deployment tersedia.

Exit gate: AC-001 sampai AC-030 memiliki bukti atau secara jujur ditandai manual
pending karena membutuhkan akses Google Workspace.

## 27. Aturan untuk Model Eksekutor

- Jangan menambahkan database, framework web, atau LLM tanpa kebutuhan baru.
- Jangan mengubah `/laporan` menjadi passive hashtag listener pada Apps Script.
- Jangan mengganti append-only ledger dengan edit langsung total XP.
- Jangan menghitung streak berdasarkan server timezone.
- Jangan menggunakan `appendRow` berkali-kali dalam loop jika batch write dapat
  dilakukan.
- Jangan menyembunyikan test failure atau mengklaim deployment tanpa bukti.
- Jangan memasukkan sample secret yang menyerupai key valid.
- Jangan menghapus tab atau row user saat bootstrap maupun recovery.
- Jangan memberi reward pada unknown badge/quest rule.
- Jika dokumentasi Google saat implementasi berbeda dari blueprint pada aspek
  platform, ikuti dokumentasi resmi terbaru dan catat ADR baru beserta dampaknya.

## 28. Keputusan yang Masih Dapat Dikonfigurasi

Hal berikut tidak memblokir implementasi:

| Topik | Default | Cara mengubah |
|---|---|---|
| Nama app | Academy Arena | Chat API config + `APP_NAME` |
| Nama tim | Tidak di-hard-code | Space display name/Config |
| Avatar | Disiapkan saat deployment | Chat API Configuration |
| Minimum sesi | 2 menit | Config sheet |
| Target konsistensi | 2 hari per week | Space/Config |
| Recap | Jumat jam 16-an | Space/Config + reinstall trigger |
| Public command access | Semua anggota | Tambahkan admin check jika kebijakan berubah |
| Data retention | Tidak dihapus otomatis | Kebijakan admin setelah MVP |

Nama app final dan avatar adalah keputusan branding, bukan keputusan arsitektur.

## 29. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Pengguna hanya menulis `#laporan` | Bot tidak menerima event | Onboarding menekankan `/laporan`; fallback @mention |
| GPT mengubah format report | Parser reject meningkat | Toleransi minor, parser version, fixture regression |
| Spam laporan | Inflasi XP | Daily reward cap, duplicate fingerprint |
| Score coach tidak konsisten | Kompetisi tidak adil | XP utama dari action, growth personal |
| Concurrent submit | Duplicate reward | ScriptLock + ledger idempotency |
| Sheet schema diedit manual | Data salah kolom | Header validation dan fail fast |
| Trigger mengirim recap dua kali | Noise | RecapRuns idempotency + deterministic message ID |
| Service account key bocor | Security incident | Script Properties, least scope, rotation procedure |
| Apps Script quota/latency | Request timeout | Batch operations, cache, scale ceiling documented |
| Leaderboard menurunkan motivasi | Partisipasi turun | Tidak ada bottom rank, tampilkan growth dan team goal |

## 30. Referensi Resmi

Validasi ulang referensi ini ketika implementasi dilakukan karena Google Workspace
API dapat berubah.

- [Build a Google Chat app with Apps Script](https://developers.google.com/workspace/chat/quickstart/apps-script-app)
- [Receive and respond to interaction events](https://developers.google.com/workspace/chat/receive-respond-interactions)
- [Google Chat interaction event types](https://developers.google.com/workspace/chat/api/reference/rest/v1/EventType)
- [Google Chat Event resource](https://developers.google.com/workspace/chat/api/reference/rest/v1/Event)
- [Respond to Google Chat app commands](https://developers.google.com/workspace/chat/commands)
- [Authenticate and authorize Chat apps](https://developers.google.com/workspace/chat/authenticate-authorize)
- [Send a message using the Google Chat API](https://developers.google.com/workspace/chat/create-messages)
- [Apps Script installable triggers](https://developers.google.com/apps-script/guides/triggers/installable)
- [Apps Script advanced Google services](https://developers.google.com/apps-script/guides/services/advanced)
- [Google Workspace Events API for Chat](https://developers.google.com/workspace/events/guides/events-chat)

## Appendix A - Valid Fixture

```text
📋 Laporan Latihan • Rani
🗣 Topik: Menjelaskan roadmap Academy Q4
⭐ Struktur 4/5 • Clarity 4/5 • Pronunciation 3/5 • Fluency 4/5 • Energy 4/5 • Waktu 4/5
⏱ Waktu: 4.5m (target 5m) • bicara efektif ±78%
✅ Kekuatan: Alur pembuka dan transisi antarpoin sudah jelas.
🔧 Fokus perbaikan: Kurangi filler saat berpindah ke bagian demo.
💬 Coba pakai: "Let me walk you through the next step."
```

Expected parsed highlights:

```json
{
  "report_name": "Rani",
  "topic": "Menjelaskan roadmap Academy Q4",
  "overall_average": 3.8333,
  "actual_minutes": 4.5,
  "target_minutes": 5,
  "duration_ratio": 0.9,
  "effective_percentage": 78
}
```

Pada eligible report pertama, direct XP adalah 25: base 20 dan duration 5.
`FIRST_STEP` menambah 10 melalui badge ledger. Quest menjadi 1/2 dan tidak memberi
reward sampai hari eligible kedua.

## Appendix B - Invalid Fixture

```text
📋 Laporan Latihan • Rani
🗣 Topik: Demo fitur
⭐ Struktur 4/5 • Clarity 7/5 • Pronunciation 3/5 • Fluency 4/5 • Energy 4/5
⏱ Waktu: 4m (target 0m)
✅ Kekuatan: Pembuka jelas.
🔧 Fokus perbaikan: Pronunciation.
💬 Coba pakai: "Here is the key point."
```

Expected errors minimum:

- `clarity_score` di luar 1-5.
- `target_minutes` harus lebih dari 0.

`time_score` dan `effective_percentage` yang hilang tidak menghasilkan error.

## Appendix C - Final Handoff Checklist

- [ ] Seluruh source dan manifest tersedia.
- [ ] Tidak ada secret atau production ID di repository.
- [ ] Bootstrap idempotent.
- [ ] Seluruh parser tests lulus.
- [ ] Seluruh gamification tests lulus.
- [ ] Seluruh repository/reliability tests lulus.
- [ ] Seluruh command/recap tests lulus.
- [ ] Dry run recap terverifikasi.
- [ ] Manual Chat deployment steps terdokumentasi.
- [ ] App-auth scheduled message terverifikasi atau jelas ditandai pending admin.
- [ ] `IMPLEMENTATION_STATUS.md` memetakan AC-001 sampai AC-030.
- [ ] Known limitations dan rollback terdokumentasi.
