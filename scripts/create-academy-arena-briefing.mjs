import fs from "node:fs/promises";
import path from "node:path";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "outputs", "englisssh-academy-briefing");
const LOGO = path.join(ROOT, "outputs", "englisssh-academy-logo.png");
const PPTX = path.join(ROOT, "outputs", "Englisssh-Academy-Briefing.pptx");
const C = { ink: "#10261E", forest: "#0B4D36", green: "#148A57", lime: "#B8E35A", cream: "#F7F3E7", white: "#FFFDF7", gold: "#E4B648", mist: "#DDEBDD", muted: "#5B6E65" };
const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

function rect(slide, name, left, top, width, height, fill, radius = 0, line = "none") {
  return slide.shapes.add({ geometry: radius ? "roundRect" : "rect", name, position: { left, top, width, height }, fill, line: { style: "solid", fill: line, width: line === "none" ? 0 : 1 }, ...(radius ? { borderRadius: radius } : {}) });
}
function text(slide, name, value, left, top, width, height, size, color, options = {}) {
  const box = slide.shapes.add({ geometry: "textbox", name, position: { left, top, width, height }, fill: "none", line: { style: "solid", fill: "none", width: 0 } });
  box.text = value;
  box.text.style = { fontSize: size, color, bold: options.bold ?? false, typeface: options.typeface || "Trebuchet MS", alignment: options.align || "left", verticalAlignment: options.valign || "top", italic: options.italic || false };
  return box;
}
function chrome(slide, number, dark = false) {
  const color = dark ? C.mist : C.muted;
  text(slide, `brand-${number}`, "ENGLISSSH ACADEMY", 72, 36, 330, 24, 14, color, { bold: true });
  text(slide, `page-${number}`, String(number).padStart(2, "0"), 1160, 36, 48, 24, 14, color, { bold: true, align: "right" });
}
function heading(slide, value, dark = false) {
  text(slide, "slide-title", value, 72, 84, 1136, 92, 40, dark ? C.white : C.ink, { bold: true, typeface: "Georgia" });
}
function notes(slide, body, sources = []) {
  const block = sources.length ? `\n\n[Sources]\n${sources.map((s) => `- ${s}`).join("\n")}` : "";
  slide.speakerNotes.textFrame.setText(body + block);
}

// 1 — Cover
{
  const s = deck.slides.add(); s.background.fill = C.ink;
  rect(s, "lime-edge", 0, 0, 20, 720, C.lime);
  text(s, "eyebrow", "ENGLISH PRACTICE CHALLENGE", 76, 74, 430, 30, 17, C.lime, { bold: true });
  text(s, "cover-title", "ENGLISSSH\nACADEMY", 72, 132, 570, 210, 62, C.white, { bold: true, typeface: "Georgia" });
  text(s, "cover-subtitle", "Latihan kecil. Momentum terlihat.\nTim bertumbuh bersama.", 76, 382, 510, 100, 26, C.mist);
  text(s, "cover-footer", "English practice challenge • Academy Team", 76, 626, 500, 28, 16, C.gold, { bold: true });
  const logoBytes = await fs.readFile(LOGO);
  s.images.add({ blob: logoBytes, contentType: "image/png", alt: "Logo Englisssh Academy dengan maskot burung hantu hijau", fit: "contain", position: { left: 640, top: 36, width: 600, height: 648 } });
  notes(s, "Buka dengan konteks: ini bukan tes bahasa Inggris. Ini challenge untuk membuat latihan menjadi kebiasaan yang terlihat dan saling menguatkan.", ["Logo generated for Englisssh Academy in this project using OpenAI image generation."]);
}

// 2 — Why
{
  const s = deck.slides.add(); s.background.fill = C.cream; chrome(s, 2);
  heading(s, "Kemampuan tumbuh ketika bahasa Inggris benar-benar dipakai");
  text(s, "lead", "Challenge ini mengubah latihan dari niat pribadi menjadi ritme tim yang ringan dan konsisten.", 72, 188, 790, 72, 24, C.muted);
  const rows = [["USE IT", "Pakai dalam aktivitas nyata", C.green], ["NOTICE IT", "Catat apa yang dilakukan", C.forest], ["REPEAT IT", "Kembali di hari berbeda", C.gold]];
  rows.forEach((r, i) => { const y = 304 + i * 104; text(s, `step-${i}`, r[0], 72, y, 285, 62, 35, r[2], { bold: true, typeface: "Georgia" }); text(s, `step-copy-${i}`, r[1], 390, y + 10, 610, 44, 22, C.ink); rect(s, `rule-${i}`, 72, y + 72, 980, 2, C.mist); });
  text(s, "side-quote", "Bukan sekali tampil sempurna.\nYang dicari adalah keberanian untuk terus berlatih.", 914, 188, 294, 110, 22, C.forest, { bold: true, italic: true, typeface: "Georgia" });
  notes(s, "Tekankan bahwa challenge mengurangi beban untuk menunggu sesi formal. Setiap kontak bermakna dengan bahasa Inggris dapat menjadi progres.");
}

// 3 — Loop
{
  const s = deck.slides.add(); s.background.fill = C.forest; chrome(s, 3, true); heading(s, "Satu aktivitas masuk ke loop yang sederhana", true);
  const items = [["01", "PRACTICE", "Pilih aktivitas yang paling relevan hari ini."], ["02", "LOG", "Kirim laporan ringkas ke bot di Google Chat."], ["03", "GROW", "Kumpulkan XP, streak, badge, dan momentum tim."]];
  items.forEach((item, i) => { const x = 76 + i * 400; text(s, `num-${i}`, item[0], x, 232, 90, 66, 48, C.lime, { bold: true, typeface: "Georgia" }); text(s, `loop-${i}`, item[1], x, 318, 320, 50, 28, C.white, { bold: true }); text(s, `loop-copy-${i}`, item[2], x, 382, 310, 100, 20, C.mist); if (i < 2) text(s, `arrow-${i}`, "→", x + 320, 300, 70, 80, 46, C.gold, { bold: true, align: "center" }); });
  rect(s, "bottom-rule", 76, 574, 1128, 2, C.green);
  text(s, "bottom", "Tujuannya bukan mengisi formulir. Tujuannya membuat latihan berikutnya lebih mudah dimulai.", 76, 600, 1040, 46, 22, C.white, { bold: true });
  notes(s, "Jelaskan loop dalam kurang dari satu menit. Peserta tidak perlu menyiapkan laporan panjang untuk aktivitas ringkas.");
}

// 4 — Activities
{
  const s = deck.slides.add(); s.background.fill = C.white; chrome(s, 4); heading(s, "Enam jalur latihan, satu tujuan yang sama");
  const activities = [["SPEAKING", "AI voice, teman, rehearsal, live delivery"], ["LISTENING", "Podcast, video, audiobook"], ["READING", "Buku, artikel, dokumentasi"], ["VOCABULARY", "Recall, missed, accuracy"], ["WRITING", "Journal, email, ringkasan"], ["SHADOWING", "Meniru ritme dan pronunciation"]];
  activities.forEach((item, i) => { const col = i % 2, row = Math.floor(i / 2), x = 72 + col * 570, y = 210 + row * 132; text(s, `activity-${i}`, item[0], x, y, 250, 38, 24, col ? C.green : C.forest, { bold: true }); text(s, `activity-copy-${i}`, item[1], x, y + 50, 500, 42, 19, C.muted); rect(s, `activity-rule-${i}`, x, y + 104, 500, 2, row === 2 ? C.gold : C.mist); });
  text(s, "optional", "Menit, halaman, kata, recalled, missed, dan accuracy boleh dicantumkan — tetapi tidak wajib.", 72, 620, 1110, 38, 20, C.ink, { bold: true });
  notes(s, "Berikan contoh sesuai kebiasaan tim. Metrik membantu refleksi, tetapi ketiadaannya tidak membatalkan aktivitas.");
}

// 5 — Speaking modes
{
  const s = deck.slides.add(); s.background.fill = C.cream; chrome(s, 5); heading(s, "Speaking punya konteks berbeda — tanpa kasta");
  text(s, "xp", "+20", 72, 220, 300, 120, 88, C.green, { bold: true, typeface: "Georgia" });
  text(s, "xp-label", "XP DASAR\nUNTUK SEMUA MODE", 82, 348, 300, 84, 22, C.forest, { bold: true });
  const modes = ["AI Conversation", "Peer Conversation", "Session Rehearsal", "Live Delivery", "Workplace Speaking", "Teach Back"];
  modes.forEach((mode, i) => { const y = 208 + i * 66; text(s, `mode-${i}`, mode, 458, y, 430, 40, 23, C.ink, { bold: i === 3 }); text(s, `mode-mark-${i}`, i === 3 ? "+10 XP pertama/pekan" : "same base reward", 914, y + 2, 270, 34, 17, i === 3 ? C.gold : C.muted, { align: "right", bold: i === 3 }); });
  rect(s, "feedback-box", 72, 610, 1112, 70, C.forest, 18);
  text(s, "feedback", "Feedback diterapkan setelah mencoba ulang", 104, 630, 690, 34, 22, C.white, { bold: true });
  text(s, "feedback-xp", "+5 XP", 930, 624, 210, 42, 30, C.lime, { bold: true, align: "right", typeface: "Georgia" });
  notes(s, "Mode speaking berbeda untuk konteks dan badge, bukan untuk memberi nilai dasar lebih tinggi. Bonus live delivery dibatasi sekali per pekan.");
}

// 6 — Reporting
{
  const s = deck.slides.add(); s.background.fill = C.ink; chrome(s, 6, true); heading(s, "Laporan publik cukup satu baris", true);
  text(s, "mention-label", "PILIH BOT DARI AUTOCOMPLETE", 76, 208, 520, 30, 16, C.lime, { bold: true });
  rect(s, "mention-code", 72, 252, 1136, 104, C.white, 18);
  text(s, "mention-example", "@Academy Arena vocabulary recall 80% accurate", 104, 282, 1072, 48, 27, C.forest, { bold: true, typeface: "Georgia" });
  text(s, "or", "atau gunakan slash command", 76, 398, 350, 30, 17, C.mist, { bold: true });
  rect(s, "slash-code", 72, 446, 760, 82, C.forest, 14, C.green);
  text(s, "slash-example", "/laporan reading 12 halaman", 100, 468, 700, 40, 25, C.white, { bold: true });
  text(s, "requirement", "Mention harus berubah menjadi chip.\nTeks @Academy Arena biasa tidak memanggil bot.", 882, 438, 326, 100, 19, C.gold, { bold: true });
  text(s, "more", "Contoh lain: podcast 20 menit • shadowing • ngobrol sama teman • writing journal", 76, 602, 1080, 42, 18, C.mist);
  notes(s, "Demonstrasikan mention secara langsung. Pemilihan dari autocomplete adalah syarat Google Chat agar event sampai ke bot.");
}

// 7 — Mechanics
{
  const s = deck.slides.add(); s.background.fill = C.white; chrome(s, 7); heading(s, "Game-nya mendorong ritme, bukan spam laporan");
  text(s, "big-20", "20", 72, 212, 240, 132, 100, C.green, { bold: true, typeface: "Georgia" });
  text(s, "base-label", "XP dasar\nper hari", 88, 358, 210, 70, 24, C.forest, { bold: true });
  const mechanics = [["2 hari berbeda", "menyalakan target pekanan dan streak"], ["1 laporan ber-XP/hari", "laporan tambahan tetap masuk histori"], ["Level + badge", "menandai perjalanan, variasi, dan konsistensi"], ["Weekly Arena", "membuat momentum tim terlihat bersama"]];
  mechanics.forEach((item, i) => { const y = 214 + i * 94; text(s, `mechanic-${i}`, item[0], 408, y, 330, 36, 24, C.ink, { bold: true }); text(s, `mechanic-copy-${i}`, item[1], 750, y + 2, 440, 54, 19, C.muted); rect(s, `mechanic-rule-${i}`, 408, y + 62, 782, 2, C.mist); });
  text(s, "principle", "Konsistensi mengalahkan sekali tampil sempurna.", 72, 620, 1110, 42, 25, C.forest, { bold: true, typeface: "Georgia" });
  notes(s, "Batas harian menjaga fairness. Aktivitas kedua pada hari yang sama tetap tercatat, hanya tidak menambah XP dasar lagi.");
}

// 8 — Fairness
{
  const s = deck.slides.add(); s.background.fill = C.cream; chrome(s, 8); heading(s, "Aturan sederhana menjaga challenge tetap fair");
  const rules = [["01", "Semua jenis aktivitas mendapat XP dasar yang sama."], ["02", "Metrik opsional yang kosong tidak mendapat penalti."], ["03", "Skor speaking hanya memakai bukti yang benar-benar diamati."], ["04", "Nama pemain mengikuti akun Google pengirim."], ["05", "Duplicate dan batas reward harian dicek otomatis."]];
  rules.forEach((rule, i) => { const y = 196 + i * 82; text(s, `rule-num-${i}`, rule[0], 72, y, 70, 44, 24, i === 0 ? C.gold : C.green, { bold: true, typeface: "Georgia" }); text(s, `rule-copy-${i}`, rule[1], 170, y, 970, 54, 22, C.ink, { bold: i === 0 }); rect(s, `fair-rule-${i}`, 170, y + 58, 970, 2, C.mist); });
  text(s, "fair-close", "Jujur pada aktivitas. Ringan pada administrasi. Serius pada pertumbuhan.", 72, 628, 1110, 36, 20, C.forest, { bold: true });
  notes(s, "Challenge bukan kompetisi volume; leaderboard hanya salah satu bentuk visibilitas. Samakan ekspektasi ini sebelum mulai.");
}

// 9 — CTA
{
  const s = deck.slides.add(); s.background.fill = C.green; chrome(s, 9, true);
  text(s, "cta-title", "Pilih satu aktivitas.\nMulai hari ini.", 72, 106, 750, 170, 58, C.white, { bold: true, typeface: "Georgia" });
  text(s, "cta-sub", "Tidak perlu menunggu jadwal presentasi. Momentum pertama bisa dimulai dari aktivitas yang paling mudah dilakukan sekarang.", 76, 304, 750, 90, 24, C.mist);
  ["Dengar satu podcast", "Recall vocabulary", "Ngobrol 2 arah"].forEach((prompt, i) => { const y = 442 + i * 58; text(s, `prompt-arrow-${i}`, "→", 76, y, 50, 36, 25, C.lime, { bold: true }); text(s, `prompt-${i}`, prompt, 142, y, 500, 38, 23, C.white, { bold: true }); });
  rect(s, "cta-command", 876, 118, 332, 454, C.ink, 28);
  text(s, "cta-mini", "YOUR FIRST MOVE", 914, 158, 260, 28, 16, C.lime, { bold: true, align: "center" });
  text(s, "cta-command-text", "@Academy Arena\nshadowing", 914, 250, 260, 106, 30, C.white, { bold: true, align: "center", typeface: "Georgia" });
  text(s, "cta-xp", "+20 XP", 914, 408, 260, 56, 34, C.gold, { bold: true, align: "center" });
  text(s, "cta-end", "Keep growing with Englisssh Academy.", 76, 644, 700, 34, 20, C.lime, { bold: true });
  notes(s, "Tutup dengan ajakan konkret. Minta peserta memilih satu aktivitas realistis dan mengirim laporan pertama setelah briefing.");
}

async function writeBlob(filePath, blob) { await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer())); }
await fs.mkdir(OUT, { recursive: true });
for (const [index, slide] of deck.slides.items.entries()) {
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  await writeBlob(path.join(OUT, `${stem}.png`), await deck.export({ slide, format: "png", scale: 1 }));
  await fs.writeFile(path.join(OUT, `${stem}.layout.json`), await (await slide.export({ format: "layout" })).text());
}
await writeBlob(path.join(OUT, "montage.webp"), await deck.export({ format: "webp", montage: true, scale: 1 }));
const pptx = await PresentationFile.exportPptx(deck);
await pptx.save(PPTX);
console.log(PPTX);
