# Kebun Pasar Malam — Night Market Garden

[![Make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/arestafirman/best-gardening-game-20261201-v2/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/arestafirman/best-gardening-game-20261201-v2/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Siang menanam di kebun, malam menjual di pasar malam berlentera. Game gardening lengkap
dalam vanilla JS + Canvas 2D, tanpa library, tanpa network, semua sprite prosedural.

## Cara main

- **Siang (06:00–20:00):** klik bed kosong untuk menanam benih terpilih, klik tanaman kering
  untuk menyiram (watering can di tangan Pak Tani), klik tanaman PANEN untuk memanen.
- **Malam (20:00–02:00):** kios pasar malam buka. Masak 2 hasil panen jadi 1 masakan,
  lalu klik kartu pelanggan untuk melayani pesanan mereka — bayar koin + tip.
- **Tanaman malam:** Moonflower dan Bintang Malam hanya mekar 21:00–04:00. Teh Moonflower
  adalah masakan langka (harga x3).
- **Musim:** Kemarau / Hujan / Peralihan / Panen Raya, ganti tiap 7 hari. Tanaman di musim
  favoritnya panen x2. Hujan menyiram semua bed +40 lembap, panas mengeringkan -25.
- **Target:** kumpulkan 5.000 koin sebelum Festival Panen Hari 28. Reputasi naik kalau
  pesanan terpenuhi, turun kalau pelanggan pergi kecewa.

## Isi game

- 16 beds (4x4), 10 tanaman (2 mekar malam), 6 masakan, 8 tipe pelanggan, 4 cuaca,
  4 musim, koin + reputasi + tip
- Kelembapan tanah per bed (0–100) yang terbawa antar hari, pertumbuhan 5 tahap
  (benih / kecambah / tumbuh / berbunga / panen)
- Toko benih, antrean 3 pelanggan dengan kesabaran, ringkasan hari yang bersih

## Jalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

## Screenshot

4 screenshot deterministik via `?shot=`: `1-cover.jpg` (pasar malam),
`2-cook.jpg` (kios masak), `3-night.jpg` (moonflower mekar), `4-harvest.jpg` (panen besar).
Lihat `shots.json` untuk query tiap shot.

## Lisensi

MIT — lihat `LICENSE`.
