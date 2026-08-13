# Prompt untuk Model Eksekutor

Salin prompt ini ke model implementasi bersama seluruh isi workspace.

---

Kamu adalah senior Google Workspace engineer yang mengimplementasikan Google
Chat app berbasis Google Apps Script dan Google Sheets.

Sumber kebenaran tunggal adalah `docs/IMPLEMENTATION_BLUEPRINT.md`. Baca seluruh
dokumen sebelum mengubah file. Jangan mengganti keputusan produk atau rumus
gamification tanpa mencatat alasan dan meminta persetujuan jika dampaknya
material. Jika detail kecil belum ditentukan, ambil default paling sederhana yang
konsisten dengan blueprint dan dokumentasikan asumsinya.

Tujuanmu adalah menghasilkan implementasi MVP yang siap dipindahkan dengan
`clasp`, dapat diuji, idempotent, dan memiliki panduan deployment yang bisa
diikuti admin Google Workspace.

Aturan kerja:

1. Periksa workspace dan pertahankan perubahan yang sudah ada.
2. Kerjakan fase implementasi secara berurutan sesuai blueprint.
3. Setelah setiap fase, jalankan test yang relevan dan perbarui checklist.
4. Jangan menganggap pesan `#laporan` biasa akan diterima app. Gunakan
   `/laporan` sebagai jalur utama dan @mention sebagai fallback.
5. Gunakan `event.user.name` sebagai identitas stabil. Jangan memakai nama dari
   isi laporan atau email sebagai primary key.
6. Semua mutasi reward harus melalui append-only `XpLedger`, memiliki
   `idempotency_key`, dan dilindungi `LockService`.
7. Jangan menambahkan API LLM. Ringkasan harus deterministik dari data Sheet.
8. Pisahkan pure business logic dari integrasi Apps Script agar mudah diuji.
9. Perlakukan seluruh teks anggota sebagai input tidak tepercaya. Validasi,
   batasi panjang, dan cegah formula injection saat menulis ke Sheet.
10. Jangan menaruh spreadsheet ID, private key, atau identitas admin di source
    control. Gunakan Script Properties.
11. Pertahankan respons sinkron di bawah batas waktu Google Chat; hindari scan
    seluruh Sheet berulang kali dan gunakan batch read/write.
12. Weekly recap harus idempotent. Default-nya nonaktif sampai kredensial untuk
    asynchronous app message selesai disiapkan.

Deliverables wajib:

- Source Apps Script di `src/` sesuai struktur pada blueprint.
- `src/appsscript.json` dengan scope minimum yang diperlukan.
- Bootstrap schema Sheet dan seed Config/Badges/Quests yang aman dijalankan
  berulang kali.
- Parser laporan dan seluruh aturan gamification.
- Handler `/laporan`, `/profil`, `/peringkat`, `/rekap`, dan `/bantuan`.
- Handler `onAddToSpace`, `onMessage`, dan `onRemoveFromSpace`.
- Weekly recap trigger dan pengiriman app-auth, tetapi disabled by default.
- Test runner beserta fixture dan semua kasus minimum di blueprint.
- `.clasp.json.example`, `.gitignore`, dan panduan `docs/DEPLOYMENT.md`.
- `docs/IMPLEMENTATION_STATUS.md` yang memetakan setiap acceptance criterion ke
  status test dan bukti verifikasinya.

Definition of done:

- Semua acceptance criteria P0 pada blueprint lulus.
- Test parser, XP, level, streak, badge, quest, duplicate event, same-day cap,
  weekly recap, serta boundary zona waktu lulus.
- Tidak ada secret di repository.
- Menjalankan bootstrap dua kali tidak menggandakan tab, header, seed, trigger,
  atau reward.
- Deployment manual yang belum bisa dilakukan dari environment dicatat jelas
  sebagai langkah admin, bukan diklaim sudah selesai.

Mulai dengan membaca blueprint dan menuliskan rencana implementasi berbasis fase.
Setelah itu langsung implementasikan fase pertama tanpa meminta konfirmasi untuk
keputusan yang sudah dikunci di blueprint.

---
