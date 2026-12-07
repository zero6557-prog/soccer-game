# Sepak Senja — Liga Kampung

[![Bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/zero6557-prog/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/zero6557-prog/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Game sepak bola 2D orisinal: **Merah Senja vs Biru Pantai**, 5 lawan 5 di lapangan
kampung saat senja. Pertandingan 2 menit, lengkap dengan papan skor, jam
pertandingan, stamina, operan, tembakan charge, kiper, penonton yang bersorak,
dan suara sintetis. Dibuat untuk bounty make.fun
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

## Cara main

- **Tujuan:** cetak gol lebih banyak dari Biru Pantai sebelum jam habis (2 menit).
- Pemain aktif (cincin kuning) adalah pemain Merah Senja terdekat bola dan
  berganti otomatis. Rekan setim dan lawan digerakkan AI: formasi, pressing,
  operan, tembakan, dan kiper yang menutup sudut gawang.
- Setelah gol ada selebrasi singkat lalu kick-off ulang. Bola keluar sisi
  lapangan dikembalikan lewat lemparan ke dalam; keluar garis gawang jadi
  tendangan gawang.
- Saat jam habis, peluit akhir berbunyi dan layar hasil menampilkan
  MENANG / SERI / KALAH. Tekan **R** untuk main lagi.

## Kontrol

| Input | Aksi |
| --- | --- |
| WASD / panah | Gerakkan pemain aktif |
| Spasi (tahan, lalu lepas) | Charge lalu tembak ke gawang lawan (tembakan keras membuat bola naik) |
| X atau klik kiri mouse | Operan ke rekan setim (searah hadap / ke titik klik) |
| Shift | Sprint — menguras stamina (bar di kiri bawah) |
| Enter / klik | Mulai dari menu |
| R | Main lagi setelah full-time |

## Cara jalan

Tidak ada build step dan tidak ada network. Buka langsung di desktop Chrome:

```sh
# cara 1: buka file-nya
open game/index.html

# cara 2: server statis (dari root repo)
python3 -m http.server 8080 --directory game
# lalu buka http://localhost:8080/
```

## Struktur

- `game/index.html` — halaman game (canvas 1280×720).
- `game/src/main.js` — loop game, state menu/kickoff/play/goal/fulltime, input.
- `game/src/state.js` — konstanta lapangan, formasi, dan state pertandingan.
- `game/src/pitch.js` — langit senja, tribun + penonton, lapangan, gawang.
- `game/src/players.js` — pemain, formasi, stamina, ganti pemain aktif.
- `game/src/ball.js` — fisika bola, tembakan, operan, deteksi gol & tiang.
- `game/src/ai.js` — AI rekan setim, lawan, dan kiper.
- `game/src/sound.js` — efek suara WebAudio sintetis (peluit, tendangan, sorakan).
- `game/src/ui.js` — papan skor, jam, bar stamina, banner gol, layar akhir.
- `game/src/shots.js` — mode screenshot deterministik (`?shot=start|play|goal|end`).
- `main.ts` — program penyerahan: menyalin `game/` + `screenshots/` ke output
  dan menulis `dossier.json` (deterministik, dua kali jalan byte-identik).
- `vendor/makefun-game.ts` — pustaka dossier make.fun, disalin dari kit tanpa diubah.

## Lisensi

MIT — lihat `LICENSE`.
