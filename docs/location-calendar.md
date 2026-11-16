# Fondasi lokasi, perjalanan, dan kalender

Negara: Valencia. Kawasan awal: Valenwood. Balai guild: Aurelia.
Empat musim berurutan: Semi, Panas, Gugur, Dingin. Masing-masing 30 hari;
tahun berikutnya dimulai setelah 120 hari. Kalender diturunkan dari hari
absolut dalam save sehingga waktu penugasan tetap konsisten lintas musim/tahun.

`src/Data/travel.ts` menyimpan jarak sambungan rute dua arah. Peta menggambar
sambungan yang sama. Estimasi menggunakan rute terpendek yang sudah dikenal,
patokan 20 km per hari dalam dunia game. Satu arah = jarak total rute dibagi
20 lalu dibulatkan ke atas. Pulang-pergi = dua kali hari satu arah. Perjalanan
di lokasi yang sama adalah 0 hari. Durasi penugasan = hari pergi + hari kerja

- hari pulang, minimum 1 hari. Jam tidak ditampilkan atau dipakai sebagai
  satuan penugasan baru. Field workHours pada save lama dikonversi untuk
  kompatibilitas; ekspedisi yang sudah berangkat tetap memakai tanggal kembali
  yang telah dijadwalkan.
  Estimasi hutan/sungai menuju titik akses di peta. Kecepatan karavan/pengungsi,
  medan dan pengaruh cuaca belum disimulasikan.

Klik lokasi pada Beranda Guild atau Atlas; ubah asal perjalanan pada profil
lokasi untuk membandingkan rute antarpermukiman. Dua tugas perkenalan memakai
perhitungan perjalanan yang sama dengan server.

## Awal baru dan simpanan lama

Save baru serta tombol Reset Data memakai `createGuildStart`: Hari 1 Musim
Semi Tahun 1, anggota siap, dua tugas perkenalan, tanpa kejadian darurat aktif.
Reset memerlukan konfirmasi di aplikasi dan hanya mengganti save sesi guild
yang sedang digunakan. Revisi tetap bertambah; sesi lain tidak dihapus.
Reset tidak dijalankan otomatis terhadap save yang sudah ada.

Save lama tetap memakai skenario prototype, termasuk waktu ekspedisi yang
sudah berjalan. Fungsi `createGuildPrototype` dipertahankan sebagai fixture
regresi. Mode fondasi menonaktifkan injeksi kejadian lama berdasarkan tanggal,
patroli otomatis, ancaman otomatis dan pengurangan gandum demo. Cerita yang
dimulai manual masih tersedia. Biaya anggota dan aktivitas guild tetap berjalan.

Kalender kini aktif, tetapi pergantian musim belum mengubah cuaca, pangan,
impor, wabah atau pengungsian. Angka cadangan dan baseline wilayah pada awal
baru masih data persiapan; simulasi domino akan dikerjakan terpisah.
