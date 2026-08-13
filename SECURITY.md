# Security and Privacy

## Supported use

Englisssh Academy memproses laporan latihan yang dikirim melalui Google Chat dan
menyimpannya di Google Sheets. Pengelola deployment bertanggung jawab mengatur
akses Google Cloud, Apps Script, Google Chat, dan Sheet sesuai kebijakan
organisasinya.

## Jangan commit

- OAuth client secret, refresh token, access token, atau service-account key.
- `.clasp.json`, file konfigurasi CLI, atau export autentikasi lokal.
- ID deployment dan ID data store produksi pada script publik.
- Export Sheet, log, screenshot, atau fixture yang berasal dari penggunaan nyata.
- Alamat email internal bila tidak memang ditujukan sebagai kontak publik.

Gunakan Script Properties atau secret store pada lingkungan deployment. File
lokal seperti `.env`, `.config/`, dan `outputs/` sudah dikecualikan oleh
`.gitignore`, tetapi pengelola tetap harus menjalankan secret scan sebelum push.

## Data pribadi

Deployment produksi dapat menyimpan:

- nama tampilan dan identifier akun Google Chat;
- identifier space, message, dan thread;
- isi laporan, topik, feedback, dan frasa latihan;
- skor, durasi opsional, XP, streak, badge, dan posisi leaderboard.

Jangan menjadikan Google Sheet produksi public. Batasi akses pada anggota dan
pengelola yang membutuhkan, tetapkan periode retensi, serta sediakan proses
penghapusan atau koreksi data sesuai kebijakan organisasi.

## Jika secret terlanjur ter-commit

1. Anggap secret sudah bocor meskipun repository masih private.
2. Cabut atau rotasi credential melalui Google Cloud Console.
3. Hapus secret dari seluruh riwayat Git atau publikasikan repository baru dari
   snapshot yang sudah bersih.
4. Periksa fork, cache CI, artifact, release, dan log yang mungkin menyimpan
   salinannya.
5. Jalankan secret scanner sebelum repository dibuka kembali.

Menghapus file pada commit terbaru saja tidak menghapus secret dari commit lama.

## Melaporkan kerentanan

Jangan membuka issue publik yang berisi credential, data pengguna, atau langkah
eksploitasi terhadap deployment aktif. Laporkan melalui kanal keamanan privat
milik organisasi pengelola.
