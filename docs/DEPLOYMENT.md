# Deployment Guide

Source di `src/` siap dipindahkan ke Google Apps Script. Deployment Google Chat
tetap membutuhkan akun Google Workspace yang berwenang.

## 1. Buat data store

1. Buat satu Google Sheet khusus Academy Arena.
2. Buat Apps Script project standalone dan hubungkan ke Google Cloud project yang
   sama dengan Google Chat app.
3. Set Script Property `SPREADSHEET_ID` ke ID Sheet tersebut.
4. Set `APP_ENV=development` untuk test pertama.
5. Set `ADMIN_USER_IDS` ke resource name user admin jika sudah tersedia.

Jalankan `bootstrapApplication()` dari Apps Script editor dan izinkan scope yang
diminta. Fungsi ini membuat semua tab, header, config, dan badge seed. Aman
dijalankan berulang kali jika header belum diubah.

## 2. Push source dengan clasp

1. Install dan login `clasp` pada mesin admin.
2. Salin `.clasp.json.example` menjadi `.clasp.json`.
3. Isi `scriptId` dengan ID Apps Script project.
4. Jalankan `clasp push`.
5. Jalankan `runAllTests()` di Apps Script editor.
6. Buat test deployment dan salin deployment ID.

Jangan commit `.clasp.json`, spreadsheet ID, atau private key.

## 3. Konfigurasi Google Chat

1. Aktifkan Google Chat API pada Cloud project yang sama.
2. Buka Chat API Configuration.
3. Pilih Apps Script sebagai connection setting dan masukkan deployment ID.
4. Aktifkan interactive features dan `Join spaces and group conversations`.
5. Batasi visibility ke tester atau Google Group tim.
6. Tambahkan command berikut tanpa dialog:

| ID | Slash command |
|---:|---|
| 1 | `/laporan` |
| 2 | `/profil` |
| 3 | `/peringkat` |
| 4 | `/rekap` |
| 5 | `/bantuan` |

7. Tambahkan app ke test space.
8. Cari `space_id` pada tab `Spaces`, lalu set `ALLOWED_SPACE_IDS` dan ubah
   `APP_ENV=production` sebelum rollout tim.

### Otorisasi anggota

Data store tetap memakai kredensial pengguna Apps Script. Bagikan Sheet ke
Google Group audiens (misalnya `english-team@example.com`) sebagai editor. Pada
slash command pertama, aplikasi menampilkan kartu otorisasi Google Sheets di
Google Chat. Anggota memilih **Authorize**, menyetujui izin, lalu menjalankan
ulang command. Otorisasi hanya diperlukan sekali per akun selama izin tidak
dicabut atau scope aplikasi tidak berubah.

## 4. Uji end-to-end

1. Kirim valid fixture dari Appendix A blueprint melalui `/laporan`.
2. Pastikan `Reports`, `XpLedger`, `Members`, `Quests`, `QuestProgress`, dan
   `MemberBadges` berubah sesuai reward.
3. Kirim ulang pesan yang sama dan pastikan tidak ada reward tambahan.
4. Kirim laporan eligible pada hari lokal berikutnya dan pastikan quest dua hari
   memberi reward tepat satu kali.
5. Jalankan `/profil`, `/peringkat`, dan `/rekap`.
6. Catat hasil di `IMPLEMENTATION_STATUS.md`.

## 5. Scheduled recap opsional

Scheduled recap default tidak aktif. Untuk mengaktifkannya:

1. Tambahkan library OAuth2 Apps Script yang maintained oleh Google Workspace
   community: https://github.com/googleworkspace/apps-script-oauth2
2. Buat service account pada Cloud project yang sama.
3. Simpan `SERVICE_ACCOUNT_EMAIL` dan `SERVICE_ACCOUNT_PRIVATE_KEY` hanya di
   Script Properties.
4. Set `SCHEDULED_POST_MODE=APP_CREDENTIALS`.
5. Pastikan app masih menjadi member target space.
6. Set `weekly_recap_enabled=true` pada row `Spaces` target.
7. Jalankan `verifyAppCredentials()`, lalu `runWeeklyRecapDryRun()`.
8. Jalankan `installWeeklyRecapTrigger()` sekali.

Apps Script dapat menjalankan trigger pada waktu acak dalam jam yang dipilih.
Default recap memakai Jumat sekitar pukul 16.00 Asia/Jakarta.

## 6. Rollback

1. Set `SCHEDULED_POST_MODE=DISABLED` untuk menghentikan recap proaktif.
2. Jalankan `removeWeeklyRecapTrigger()`.
3. Batasi visibility app atau keluarkan app dari space jika perlu menghentikan
   invocation.
4. Jangan menghapus Sheet atau mengedit XpLedger untuk rollback reward. Gunakan
   adjustment ledger pada rilis admin berikutnya.
