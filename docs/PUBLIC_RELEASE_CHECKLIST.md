# Public Release Checklist

Gunakan checklist ini sebelum mengubah visibility repository menjadi public.

## Blocker saat audit 13 Agustus 2026

- [ ] Rotasi OAuth client secret yang pernah masuk ke commit dan remote.
- [ ] Buat repository publik baru dari snapshot bersih, atau bersihkan seluruh
      history dengan alat seperti `git-filter-repo` setelah berkoordinasi dengan
      semua collaborator.
- [ ] Pindahkan Apps Script ID, deployment ID, dan spreadsheet ID produksi dari
      source/operator script ke konfigurasi lokal atau Script Properties.
- [ ] Pastikan file `.config/`, operator script lokal, dan `outputs/` tidak ikut
      ke repository publik.
- [x] Lisensi MIT telah ditambahkan untuk publikasi open source.

Repository **belum aman dibuat public** selama item blocker di atas belum
selesai. Menghapus credential pada commit baru tidak cukup karena commit lama
tetap dapat diakses dari history.

## Source dan dokumentasi

- [ ] Tidak ada alamat email internal, ID produksi, URL callback, atau nama
      anggota nyata di source, dokumentasi, fixture, maupun screenshot.
- [ ] Semua contoh menggunakan domain `example.com` dan identifier dummy.
- [ ] README menjelaskan kebutuhan deployment milik sendiri.
- [ ] Dokumentasi tidak menjanjikan fitur yang belum diuji.
- [ ] Tidak ada komentar, issue template, atau artifact yang memuat konteks
      internal yang tidak perlu diketahui publik.

## Data dan privasi

- [ ] Google Sheet produksi tetap private.
- [ ] Tidak ada export `Reports`, `Members`, `XpLedger`, atau tab lain di Git.
- [ ] Tidak ada user ID, space ID, message ID, display name, laporan, atau
      leaderboard nyata di fixture dan log.
- [ ] Retensi data, akses admin, dan cara meminta koreksi/penghapusan disepakati.
- [ ] Peserta memahami bahwa laporan dan progresnya terlihat sesuai ruang lingkup
      Google Chat space dan Sheet yang digunakan.

## Secret scan

Jalankan pemeriksaan pada working tree **dan seluruh history**, misalnya dengan
GitHub secret scanning atau Gitleaks. Periksa pola berikut tanpa mencetak nilai
credential ke log publik:

```text
client_secret
refresh_token
private_key
BEGIN PRIVATE KEY
AKfyc
SPREADSHEET_ID
DEPLOYMENT_ID
```

Jika scanner menemukan credential, rotasi dahulu. Jangan hanya memasukkan nilai
tersebut ke `.gitignore`.

## Pilihan publikasi yang direkomendasikan

Untuk proyek ini, opsi paling aman adalah membuat repository publik baru dari
snapshot source yang sudah disanitasi. Repository internal lama tetap private
sebagai riwayat operasional. Pilihan ini menghindari force-push dan risiko satu
commit lama terlewat saat membersihkan history.

Sebelum publikasi final:

- [ ] Clone repository publik ke folder baru.
- [ ] Jalankan test lokal.
- [ ] Jalankan secret scan terhadap folder dan history repository baru.
- [ ] Baca seluruh file Markdown seperti pembaca eksternal.
- [ ] Pastikan clone baru dapat disiapkan menggunakan placeholder dan petunjuk
      README, tanpa bergantung pada akun atau resource produksi.
