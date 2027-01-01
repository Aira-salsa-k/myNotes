---
name: video-iklan
description: Membuat atau mengubah video iklan Reminderkuh (landscape 1920×1080, 60 fps) dari komponen React asli. Pakai saat pengguna meminta video iklan, promo, teaser, naskah iklan, storyboard, atau perubahan adegan, durasi, teks, dan narasi video.
---

# Video iklan Reminderkuh

Urutannya: naskah → storyboard → persetujuan → animasi → persetujuan → render.
**Jangan menganimasikan sebelum storyboard disetujui, dan jangan merender sebelum animasi disetujui.** Status terakhir ada di `video/PRD.md`.

## File

| File | Isi |
|---|---|
| `video/PRD.md` | Tujuan, spesifikasi, naskah, aturan isi, keputusan terbuka |
| `video/src/scenes.js` | Sumber utama naskah, durasi, dan urutan adegan |
| `video/src/SceneFrame.jsx` | Tata letak tiap adegan dengan komponen asli |
| `video/src/PlanIcons.jsx`, `Books.jsx`, `Breakdown.jsx` | Ilustrasi pembuka: ikon beranimasi, buku, dan pecahan tahun ke hari |
| `video/src/timing.js` | Waktu kejadian di dalam adegan, dipakai animasi dan efek suara |
| `video/src/Film.jsx` | Seluruh film pada satu detik: `window.film.renderAt(detik)` |
| `video/src/demoStores.js` | Mengisi store Zustand dengan data demo, dan mengubahnya mengikuti waktu |
| `video/src/audio.js` | Daftar efek suara dan campurannya |
| `video/audio/LISENSI.md` | Sumber dan lisensi setiap file audio |
| `scripts/demo-data.mjs` | Data dummy, dipakai juga oleh `npm run demo` |

Preview: `npm run storyboard` membuka http://localhost:5181/video/.
Satu adegan diam ukuran penuh: `/video/?scene=<id>`. Film tanpa kontrol: `/video/?film`.

## 1. Naskah

1. Baca `video/PRD.md`, lalu ubah `scenes.js` dan samakan tabel naskah di PRD.
2. Total durasi mengikuti PRD. Durasi × 60 harus bilangan bulat.
3. Videonya tanpa narasi, jadi teks layar harus bisa dimengerti sendiri.
4. Satu adegan, satu gagasan. Teks layar dua baris pendek: `title` putih, `highlight` hijau.
5. Ambil kalimat dari `src/feature/landing/landingContent.js` kalau ada. Jangan membuat klaim yang tidak benar di aplikasi.

## 2. Storyboard

1. Impor komponen dari `src/`. Jangan menggambar ulang UI.
2. Bungkus dengan `Zoom` untuk memperbesar. Jangan mengubah komponen aplikasi demi video.
3. Jaga margin minimal 80 px dari tepi, kecuali papan yang memang sengaja terpotong.
4. Screenshot semua adegan di 1920×1080 dan lihat hasilnya sebelum melapor. Periksa teks terpotong, tumpang tindih, dan status loading.
5. Tunjukkan ke pengguna dan minta persetujuan.

Hal yang mudah salah:

- Breakpoint Tailwind mengikuti lebar viewport, jadi tiap adegan ada di iframe 1920×1080.
- `PomodoroTimer` memakai `position: fixed`. `transform` pada `Zoom` yang menahannya di dalam adegan.
- `GoalCard` memakai dnd-kit, jadi harus di dalam `DndContext`.
- Nama kategori panjang membuat ikon rantai menimpa judul di kartu sempit.
- Jam browser digeser oleh `VITE_DEMO_DATE`, jadi selalu jalankan Vite dengan `--mode demo`.
- Input bulan bawaan browser memakai bahasa Chrome. `Rekap` di `SceneFrame.jsx` menulis ulang teksnya ke bahasa Indonesia.
- Port 5180, 8080, dan 9099 mungkin dipakai `npm run demo` milik pengguna. Jangan menghentikannya.

## 3. Animasi (setelah storyboard disetujui)

- Setiap adegan adalah fungsi murni dari waktu `t` dalam detik. Pakai `progress()` dan `rise()` dari `anim.js`.
- Jangan memakai transisi CSS, `setInterval`, atau `requestAnimationFrame` di dalam adegan. `Film.jsx` sudah mematikan transisi bawaan komponen.
- Untuk mengubah isi UI (centang, timer, total jam), ubah store lewat `syncStores()`, bukan menimpa tampilannya.
- Waktu kejadian ditulis di `timing.js`, supaya gerakan dan efek suara selalu pas.
- Simpan komponen berat dengan `useMemo` agar tidak dirender ulang tiap frame.
- Pakai ease-out, tanpa efek memantul.
- Uji determinisme: screenshot detik yang sama sebelum dan sesudah melompat ke detik lain harus identik.

### Audio

- Pengguna memilih efek suara saja: tanpa musik dan tanpa narasi.
- Hanya pakai audio CC0. Baca lisensi di halaman sumbernya, lalu catat di `LISENSI.md`.
- Claude tidak bisa mendengar audio. Minta pengguna menilai suara dan volumenya.

## 4. Render (setelah animasi disetujui)

- Buka `/video/?film` di 1920×1080, panggil `window.film.renderAt(n / 60)` untuk frame `n` dari 0 sampai `TOTAL_FRAMES - 1`, ambil gambarnya, lalu gabungkan dengan ffmpeg. Jangan merekam layar langsung, karena frame bisa hilang.
- Hasil akhir disimpan di `video/hasil/`. Tiga browser paralel merender 2.790 frame dalam sekitar 3,5 menit.
- Ukur waktu untuk 60 frame dulu, lalu beri tahu perkiraan total sebelum merender semuanya.
- Setelah selesai, periksa jumlah frame, fps, dan ukuran dengan `ffprobe`, lalu lihat contoh frame dari setiap adegan.
- Suara diambil dari `mixAudio()` yang sama dengan preview, disimpan sebagai WAV.
