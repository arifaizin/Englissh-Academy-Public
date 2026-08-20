# Englisssh Academy

Englisssh Academy adalah Google Chat app untuk membangun kebiasaan belajar
bahasa Inggris lewat laporan singkat, XP, level, streak, badge, quest, dan rekap
tim. Anggota tetap berlatih dengan cara yang paling sesuai, lalu app mengubah
aktivitas tersebut menjadi progres yang terlihat bersama.

> Repository ini berisi source code dan dokumentasi. Setiap instalasi publik
> harus memakai Google Cloud project, Apps Script deployment, dan Google Sheet
> miliknya sendiri.

## Fitur utama

- Mencatat speaking, listening, reading, vocabulary, writing, dan shadowing.
- Mendukung laporan ringkas; durasi dan informasi non-metrik boleh dikosongkan.
- Mengambil nama anggota dari akun Google Chat pengirim.
- Memberikan XP, level, streak, badge, quest, dan milestone secara deterministik.
- Menampilkan profil, peringkat mingguan, all-time, campaign, bantuan, dan rekap tim.
- Menyimpan laporan dan ledger XP secara append-only di Google Sheets.
- Mencegah pemberian reward ganda ketika event yang sama dikirim ulang.

## Command

| Command | Fungsi |
|---|---|
| `/laporan` | Mencatat aktivitas dan menghitung reward |
| `/profil` | Menampilkan progres pribadi |
| `/peringkat` | Menampilkan leaderboard pekan berjalan |
| `/peringkat all` | Menampilkan peringkat Lifetime XP |
| `/peringkat batch` | Menampilkan peringkat total campaign aktif |
| `/rekap` | Merangkum aktivitas dan tren tim |
| `/bantuan` | Menampilkan format dan contoh laporan |

Contoh laporan ringkas:

```text
/laporan vocabulary recall 80% accurate
```

```text
/laporan listening podcast 20 menit
```

```text
/laporan Mode: Peer Conversation (tentang inisiatif latihan bahasa Inggris tim)
Struktur 4/5
Clarity 4/5
Pronunciation 4/5
Fluency 4/5
Energy 3/5
Kekuatan: Ide dan ajakan sudah konkret.
Fokus perbaikan: Perkuat energi saat mengajak.
Coba pakai: "Let's sharpen our English together!"
```

Mode speaking dikenali secara toleran dan dinormalisasi menjadi enam mode:
AI Conversation, Peer Conversation, Session Rehearsal, Live Delivery,
Workplace Speaking, dan Teach Back. Detail kontraknya tersedia di
[`docs/SPEAKING_MODES.md`](docs/SPEAKING_MODES.md).

## Arsitektur

```text
Google Chat
    -> Apps Script event handler
    -> parser dan validator aktivitas
    -> gamification service
    -> append-only Google Sheets repository
    -> respons publik di space
```

Source Apps Script berada di `src/`. Aturan produk, skema data, dan acceptance
criteria berada di [`docs/IMPLEMENTATION_BLUEPRINT.md`](docs/IMPLEMENTATION_BLUEPRINT.md).

## Menjalankan test

Prasyarat: Node.js versi modern. Test murni tidak memerlukan akses ke Google
Workspace.

```powershell
node scripts/run-pure-tests.mjs
```

Test integrasi Apps Script dijalankan melalui fungsi `runAllTests()` setelah
source dipasang ke project milik pengelola.

## Deployment

Ikuti [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Credential OAuth, refresh
token, private key, ID data store produksi, dan export laporan tidak boleh
disimpan di repository. Sebelum mengubah visibility menjadi public, ikuti
[`docs/PUBLIC_RELEASE_CHECKLIST.md`](docs/PUBLIC_RELEASE_CHECKLIST.md).

## Privasi

Google Sheet produksi dapat menyimpan nama tampilan, Google Chat user/space ID,
message/thread ID, isi laporan latihan, feedback, dan histori XP. Sheet, export,
log, serta screenshot yang memuat data tersebut harus tetap private dan hanya
diberikan kepada pengelola yang berwenang. Lihat [`SECURITY.md`](SECURITY.md).

## Menjalankan Academy Batch 1

Setelah source dideploy dan `bootstrapApplication()` selesai, set Script Property
`BATCH_1_SPACE_ID` ke ID Google Chat space tujuan lalu jalankan
`setupBatch1Campaign()`. Campaign ini berlangsung 19 Agustus–15 September 2026
WIB; peserta yang mengirim laporan eligible sampai 24 Agustus otomatis masuk
roster hadiah. Jalankan `closeBatch1Campaign()` mulai 16 September untuk membuat
snapshot hasil yang tidak berubah.

## Status dan lisensi

Implementasi digunakan secara internal dan masih berkembang. Source code
tersedia menggunakan [MIT License](LICENSE).
