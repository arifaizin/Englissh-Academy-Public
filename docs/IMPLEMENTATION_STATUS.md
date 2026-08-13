# Implementation Status

Status keseluruhan: **MVP deployed to a restricted Google Chat test audience**

Dokumen ini diperbarui oleh model eksekutor. Status yang diizinkan:

- `PENDING`: belum dikerjakan.
- `IN_PROGRESS`: sedang dikerjakan dan belum memenuhi exit gate.
- `PASS`: terverifikasi dengan evidence.
- `BLOCKED_MANUAL`: memerlukan akses atau tindakan admin Google Workspace.
- `FAIL`: implementasi atau test belum benar.

`PASS` wajib menyertakan nama test, execution result, atau bukti manual yang dapat
ditelusuri. Keberadaan source saja bukan evidence bahwa behavior sudah bekerja.

## Phase Status

| Phase | Status | Evidence/notes |
|---|---|---|
| 0. Orientation and scaffolding | PASS | 17 Apps Script files parse locally |
| 1. Schema and repository | PASS | Live bootstrap completed against the provisioned Google Sheet |
| 2. Parser and validator | PASS | Parser accepts missing timing and report name; sender display name supplies identity |
| 3. Transaction and idempotency | IN_PROGRESS | Lock, fingerprint, and ledger code implemented; needs Sheet-backed replay test |
| 4. Gamification engine | IN_PROGRESS | Daily cap, growth, balanced, streak, quest, speaking modes, feedback/live bonuses, level progress, and badge tests pass |
| 5. Chat commands | PASS | Speaking modes plus first-use Sheets authorization card deployed in production version 8 |
| 6. Recap | IN_PROGRESS | Rule-based recap implemented; needs Sheet-backed aggregate test |
| 7. Scheduled recap | BLOCKED_MANUAL | Requires service account, OAuth2 library, and Chat API setup |
| 8. Hardening and handoff | IN_PROGRESS | Local syntax and pure tests pass; end-to-end validation pending |

## Acceptance Criteria

Detail criterion ada di bagian 25 `IMPLEMENTATION_BLUEPRINT.md`.

| ID | Status | Evidence/notes |
|---|---|---|
| AC-001 | PENDING | |
| AC-002 | PENDING | |
| AC-003 | PENDING | |
| AC-004 | PENDING | |
| AC-005 | PENDING | |
| AC-006 | PENDING | |
| AC-007 | PENDING | |
| AC-008 | PENDING | |
| AC-009 | PENDING | |
| AC-010 | PENDING | |
| AC-011 | PENDING | |
| AC-012 | PENDING | |
| AC-013 | PENDING | |
| AC-014 | PENDING | |
| AC-015 | PENDING | |
| AC-016 | PENDING | |
| AC-017 | PENDING | |
| AC-018 | PENDING | |
| AC-019 | PENDING | |
| AC-020 | PENDING | |
| AC-021 | PENDING | |
| AC-022 | PENDING | |
| AC-023 | PENDING | |
| AC-024 | PENDING | |
| AC-025 | PENDING | |
| AC-026 | PENDING | |
| AC-027 | PENDING | |
| AC-028 | PENDING | |
| AC-029 | PENDING | |
| AC-030 | PENDING | |

## Manual Validation

| Item | Status | Evidence/notes |
|---|---|---|
| Apps Script linked to intended Cloud project | PASS | Cloud project `englissh-academy` |
| Chat API interactive configuration saved | PASS | Versioned Apps Script deployment configured |
| Five slash command IDs match source | PASS | `/laporan`, `/profil`, `/peringkat`, `/rekap`, `/bantuan` visible |
| Aligned slash command smoke test | PASS | Live Player Card, Weekly Arena, Weekly Academy Recap, and Academy Arena Guide responses verified on version 6 |
| Speaking mode migration | PASS | Reports gained trailing `speaking_mode` and `feedback_applied` columns; legacy report renders as General Practice |
| Speaking mode production smoke test | PASS | `/bantuan` lists six modes and `/profil` reads legacy data on version 7 |
| Member authorization flow | PENDING | Version 8 calls `ScriptApp.requireScopes` before handler try/catch; needs one first-use confirmation from a non-owner member |
| App audience configured | PASS | Internal user and Google Group configured; data Sheet shared to the group |
| App added to allowlisted test space | PASS | `Englisssh Academy` space |
| Canonical `/laporan` end-to-end test | PENDING | |
| Duplicate submission end-to-end test | PENDING | |
| App-auth scheduled recap test | PENDING | |
| Rollback procedure reviewed by admin | PENDING | |

## Known Limitations

- Interactive Apps Script app tidak menerima pesan biasa yang hanya memiliki
  `#laporan`; anggota harus memakai `/laporan` atau @mention.
- Skor waktu, durasi aktual/target, dan persentase bicara efektif bersifat
  opsional. Laporan tanpa metrik waktu tidak mendapat bonus target durasi, tetapi
  tetap eligible untuk XP dasar tanpa penalti.
- Repository menormalisasi kolom tanggal Sheet (`local_date`, `week_id`, dan
  `last_qualified_week_id`) menjadi string ISO agar filter mingguan konsisten.
- Total lifetime anggota dihitung ulang dari XP ledger setelah reward laporan,
  quest, dan badge agar profil, respons, dan leaderboard tetap konsisten.
- Laporan mendukung enam speaking mode, feedback-applied bonus, weekly live
  delivery bonus, mode mix di profil/rekap, dan badge lintas-mode.
- Weekly proactive recap belum dapat berfungsi sebelum service account dan
  Script Properties disiapkan.
- Deployment dan Chat API configuration membutuhkan tindakan manual admin.
- Anggota perlu menyelesaikan kartu otorisasi Google Sheets saat command
  pertama. Handler memanggil `ScriptApp.requireScopes` di luar `try/catch` agar
  Google Chat dapat menampilkan alur otorisasi, bukan pesan `not responding`.
