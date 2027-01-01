# PRD: Video iklan Reminderkuh

Status: naskah dan storyboard disetujui 31 Desember 2026, lalu pembuka diganti atas permintaan pengguna. Animasi disetujui dan video dirender 1 Januari 2027: `video/hasil/reminderkuh-iklan.mp4`.

## Tujuan

Dalam 46,5 detik, penonton yang belum kenal Reminderkuh paham tiga hal:

1. **Janji:** keinginan besar bisa jadi kenyataan kalau dipecah jadi langkah kecil.
2. **Cara:** goal tahunan, bulanan, mingguan, dan harian saling terhubung.
3. **Ajakan:** daftar gratis hari ini.

**Penonton:** mahasiswa dan pekerja muda yang punya banyak target tapi sulit konsisten.

## Spesifikasi

| Hal | Nilai |
|---|---|
| Rasio & ukuran | Landscape 16:9, 1920×1080 |
| Frame rate | 60 fps |
| Durasi | 46,5 detik (2.790 frame) |
| Bahasa | Indonesia |
| Tampilan | Dark mode, hijau lime, font Host Grotesk & Plus Jakarta Sans (sama dengan landing page) |
| Suara | Efek suara CC0 saja, tanpa musik dan narasi. Lisensi: `video/audio/LISENSI.md` |
| Situs di penutup | reminderkuh.web.app |
| Hasil akhir | MP4 H.264 + AAC |

## Pesan: fitur dan manfaat

| Fitur | Manfaat bagi pengguna | Adegan |
|---|---|---|
| Goal terkoneksi | Target besar tidak lagi terasa jauh | 6, 7, 8 |
| Papan bulanan | Rencana setahun terlihat sekaligus | 9 |
| Pomodoro di kartu | Bisa langsung mulai tanpa pindah aplikasi | 10 |
| Daily Routine & kalender | Konsistensi terlihat, jadi semangat meneruskan | 11 |
| Rekapan Waktu | Tahu waktu habis untuk apa | 12 |

## Naskah

Sumber utama: `video/src/scenes.js`. Tabel ini harus selalu sama dengan file itu.

| # | Waktu | Teks di layar | Suara | Gerakan |
|---|---|---|---|---|
| 1. Pembuka | 0,0–2,5 | Target besar, **tapi hanya angan-angan?** | Swish, lalu satu petikan nada saat baris kedua muncul. | Baris pertama muncul, jeda 0,4 detik, lalu baris kedua menyala hijau. |
| 2. Tentukan goal | 2,5–4,5 | Tentukan **goalmu,** | Swish, lalu klik saat panah menancap. | Lingkaran target tergambar, panah melesat dan menancap di tengah. |
| 3. Petakan | 4,5–6,5 | petakan jadi **kegiatan nyata** | Swish, lalu bunyi lembut tiap kegiatan tercentang. | Satu titik bercabang ke tiga kegiatan yang tercentang berurutan. |
| 4. Konsisten | 6,5–8,5 | yang konsisten **untuk mencapainya.** | Swish, nada makin tinggi tiap anak tangga, lalu nada konfirmasi saat bendera muncul. | Empat anak tangga tumbuh berurutan, lalu bendera berkibar di puncak. |
| 5. Contoh | 8,5–11,0 | Contoh: kamu ingin **konsisten baca buku.** | Swish, lalu swish pelan tiap halaman terbalik. | Buku tertutup terbuka, lalu halamannya terbalik satu per satu. |
| 6. Pecahan goal | 11,0–19,5 | Goal setahun: **12 buku.** → 1 bulan, **1 buku.** → 1 minggu, **60 halaman.** → 1 hari, **cukup 10 halaman.** | Swish, nada makin tinggi tiap pecahan, klik lembut tiap hari tercentang, lalu nada konfirmasi. | 12 buku muncul di kotak 2027 lalu jatuh ke tiap bulan. Januari terbelah jadi 4 minggu, Minggu 1 jadi 7 hari, lalu Senin sampai Sabtu tercentang. |
| 7. Hero | 19,5–24,0 | Buat Keinginan, **jadi kenyataan.** | Swish, lalu nada konfirmasi saat rutinitas tercentang. | Kartu naik dari bawah. Rutinitas tercentang, lalu cincin progres bergerak 92% ke 100%. |
| 8. Goal terkoneksi | 24,0–29,0 | Satu target, **langkah yang terhubung.** | Swish, lalu satu petikan nada untuk setiap kartu. | Kartu muncul berurutan dari Tahunan ke Harian, garis penghubung ikut tergambar. |
| 9. Papan bulanan | 29,0–33,0 | Setahun penuh, **satu papan.** | Swish. | Papan bergeser pelan dari Januari ke Desember. |
| 10. Pomodoro | 33,0–37,0 | Mulai fokus, **langsung dari kartu.** | Swish, lalu klik saat timer dimulai. | Timer meluncur dari kartu tugas, lalu angka berjalan mundur. |
| 11. Daily Routine | 37,0–41,0 | Rutinitas kecil, **konsisten tiap hari.** | Swish, klik lembut tiap centang, nada konfirmasi saat lengkap. | Tiga rutinitas tercentang berurutan, kotak hari ini di kalender makin terang. |
| 12. Rekapan Waktu | 41,0–44,0 | Waktumu, **terlihat jelas.** | Swish, lalu nada naik saat angka bertambah. | Total jam menghitung naik, bar kategori memanjang. |
| 13. Penutup | 44,0–46,5 | Mulai gratis **hari ini.** | Swish, lalu nada penutup saat tombol muncul. | Logo, teks, tombol, dan alamat situs muncul berurutan, lalu diam 1 detik terakhir. |

## Aturan isi

- Tampilan produk selalu memakai komponen React asli dari `src/`, bukan gambar ulang. Pengecualian: gambar di adegan 2–5 dan adegan Pecahan goal adalah ilustrasi.
- Data selalu data dummy 2027 dari `scripts/demo-data.mjs`. Jangan pakai data pengguna asli.
- Klaim hanya yang benar di aplikasi. Jangan memakai jumlah pengguna, testimoni, atau penghargaan yang tidak ada.
- Pengingat tidak ditampilkan di video ini. Kalau nanti ditambahkan, jangan menjanjikan notifikasi saat aplikasi ditutup, karena notifikasi hanya jalan selama aplikasi terbuka.

## Tahapan

1. PRD dan naskah: selesai
2. Storyboard dengan komponen asli: disetujui
3. Animasi dan efek suara: `npm run storyboard`
4. Persetujuan animasi: selesai
5. Render 60 fps menjadi MP4: selesai

## Kriteria selesai

- Tepat 2.790 frame, 1920×1080, 60 fps, tanpa frame hilang.
- Semua teks utama terbaca saat video diputar selebar 640 px.
- Pesan tetap dimengerti tanpa suara.
- Tidak ada teks terpotong, tumpang tindih, atau status loading.
