# Satu event pengujian: serangan monster ganas

Panel `/admin` tersedia di development. Production menolak perintah admin
kecuali server mengaktifkan `GUILD_DEBUG_ADMIN=true`. Menyembunyikan tautan
bukan satu-satunya pembatas: otorisasi diperiksa pada mutasi server.

## Cara mencoba

1. Buka Admin · Uji Event dan matikan pemicu jadwal untuk uji manual terisolasi.
2. Pilih Alderfall → Ladang Barat → Low/Medium/High; picu serangan.
3. Next Day tanpa menanganinya: lihat kerusakan dan persediaan. Setiap dua
   hari kawanan dapat bergerak ke tempat berikutnya di jalur serangan.
4. Buka Papan Permintaan atau profil wilayah dan kirim anggota untuk merebut
   tempat. Hasil terjadi saat pekerjaan selesai di tujuan, sebelum tim pulang.
5. Setelah aman, kerusakan pulih 50 poin per hari mulai hari berikutnya.
6. Ajukan pengawalan pangan impor untuk menguji bantuan ketika cadangan habis.
7. Tombol admin menghentikan serangan tanpa hadiah EXP, tetapi menyisakan
   kerusakan untuk pengujian pemulihan. Reset Data mengembalikan seluruh save.

## Batas event

Hanya kelompok `destruction` dan jenis `monster-assault` yang dijalankan.
Lawan sementara memakai Serigala Duri tanpa racun. Tidak ada event wabah,
pencemaran, bangkai berpenyakit, pengungsian, patroli otomatis atau demo
cerita yang ikut berjalan pada mode ini. Skenario lama dipertahankan sebagai
fixture regresi eksplisit; save lama diarsipkan kejadian demonya saat migrasi,
tanpa menghapus dana, anggota atau pekerjaan yang sedang dalam perjalanan.

Low/Medium/High adalah ancaman awal. Kerusakan tempat terpisah pada 0–100%:
Low 1–30, Medium 31–60, High 61–100. Pendudukan menghentikan fungsi tempat.
Tempat aman yang masih rusak bekerja sesuai kapasitas tersisa. Satu tempat
hanya dimiliki satu instance serangan; admin tetap tidak boleh menimpanya.
Kawanan tambahan pada perluasan menaikkan jumlah lawan dan kebutuhan quest;
kerusakan bangunan sendiri tidak menaikkan stat monster.

## Kalender kejadian

Kalender tetap 4 × 30 hari. Pada awal musim, generator menyimpan daftar
jadwal satu kali memakai seed per save. Daftar tidak menjalankan event.
Rentang adalah 1–10, 11–20, 21–30. Satu kelompok efek per wilayah per rentang,
jarak pemicu kelompok sama di wilayah sama minimal 10 hari. Slot tidak wajib
terisi. Level guild mengubah anggaran serta batas ancaman musim selanjutnya;
perubahan level tidak mengundi ulang jadwal yang tersimpan.

Next Day menjalankan entri yang tanggalnya tiba. Konflik serangan aktif atau
jeda menunda entri dalam rentang asal; jika rentang habis, entri dilewati.
Serangan aktif tetap berlanjut melewati pergantian musim. Wilayah berbeda
dapat diserang bersamaan. Admin melewati syarat kalender, jeda dan level.
Mematikan pemicu jadwal tidak menghentikan serangan aktif atau pemulihan.

## Pangan dan pengalaman

Setiap wilayah memakai satu unit konsumsi per penduduk per hari, dengan
cadangan awal setara 13 hari. Pasokan rutin mengikuti fungsi tempat pangan.
Jika pasokan kurang, cadangan menutupnya; skor kecukupan tidak langsung turun
hanya karena cadangan menipis. Kerusakan gudang menghancurkan fraksi baru
persediaan satu kali, tanpa mengurangi kerusakan yang sama berulang-ulang.
Kekurangan menurunkan skor pangan dan berangsur mengganggu kesehatan serta
penghidupan. Pengawalan impor menambah 5 hari kebutuhan di tujuan; jalur utama
yang terganggu memakai alternatif dengan muatan minimum 50%. Pemulihan
kecukupan pangan bertahap, bukan langsung ke baseline setelah kiriman tiba.

EXP guild diberikan per quest berhasil dan bonus event selesai satu kali
untuk sumber masing-masing. Gagal atau pembatalan admin tidak memberi EXP
guild. EXP anggota dan rank job tetap terpisah. Rank pada quest merupakan
rekomendasi; stat, komposisi tim dan kesiapan tetap menentukan hasil.

Semua angka adalah parameter prototype. Belum ada simulasi protes/kerusuhan,
cuaca acak, diplomasi impor, atau rangkaian event lain. Data efek utama sudah
memiliki kelompok agar tipe berbeda kelak dapat berjalan bersamaan.
