# Speaking Modes

Academy Arena membedakan konteks speaking tanpa membuat satu mode lebih rendah
dari mode lain. Semua mode mendapat base XP yang sama.

## Format untuk Custom GPT

Custom GPT sebaiknya menghasilkan laporan berikut setelah setiap sesi:

```yaml
📋 Laporan Latihan
🎯 Mode: <mode>
🔁 Feedback diterapkan: Ya | Tidak
🗣 Topik: ...
⭐ Struktur X/5 • Clarity X/5 • Pronunciation X/5 • Fluency X/5 • Energy X/5
✅ Kekuatan: ...
🔧 Fokus perbaikan: ...
💬 Coba pakai: "<frasa>"
```

`Feedback diterapkan` bernilai `Ya` hanya jika anggota menerima koreksi dan
mencoba versi yang telah diperbaiki dalam sesi tersebut. Baris waktu tetap
opsional.

## Mode yang Didukung

| Nilai laporan | Kegunaan |
|---|---|
| `AI Conversation` | Diskusi dua arah dengan AI voice |
| `Peer Conversation` | Percakapan dengan teman atau rekan |
| `Session Rehearsal` | Latihan presentasi atau sesi sebelum tampil |
| `Live Delivery` | Presentasi, mengajar, atau memimpin sesi nyata |
| `Workplace Speaking` | Meeting, standup, mentoring, atau penjelasan kerja |
| `Teach Back` | Menjelaskan kembali materi dengan kata-kata sendiri |

Laporan lama tanpa `Mode` tetap valid dan disimpan sebagai `General Practice`.

## Reward

| Reward | XP | Batas |
|---|---:|---|
| Laporan eligible | 20 | Sekali per hari |
| Feedback langsung diterapkan | 5 | Mengikuti laporan eligible |
| Live Delivery pertama pekan ini | 10 | Sekali per pekan |

Aktivitas non-speaking (vocabulary, reading, writing, listening, dan shadowing)
mendapat 10 XP, maksimum sekali per hari. Slot ini terpisah dari slot speaking:
anggota dapat memperoleh satu reward speaking dan satu reward non-speaking pada
hari yang sama.

Bonus durasi, growth, balanced delivery, quest, dan badge yang sudah ada tetap
berlaku. Memilih mode tertentu tanpa melakukan aksi tambahannya tidak otomatis
memberi XP lebih besar.

## Badge Mode

- `AI Sparring Partner`: lima AI Conversation.
- `Conversation Connector`: tiga Peer Conversation.
- `Rehearsal Regular`: tiga Session Rehearsal.
- `Stage Ready`: Live Delivery pertama.
- `Workplace Communicator`: tiga Workplace Speaking.
- `Knowledge Sharer`: tiga Teach Back.
- `Feedback Champion`: menerapkan feedback pada tiga sesi.
- `Practice to Stage`: rehearsal lalu live delivery untuk topik yang sama.
- `AI to Human`: latihan dengan AI lalu membahas topik yang sama dengan manusia.
