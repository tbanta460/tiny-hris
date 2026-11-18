# Rekomendasi lulusan dan kalender admin

Setiap akademi menerbitkan tiga calon pada Hari 26 Musim Gugur. Batas eksklusif
adalah Hari 6 Musim Dingin: calon tersedia pada 26–30 Gugur dan 1–5 Dingin,
tepat sepuluh hari. Anggota yang sudah direkrut tetap menjadi anggota. Pemberitahuan
persiapan muncul mulai Hari 21 Gugur sekali per angkatan. Tidak ada perubahan
kesejahteraan/event krisis atau poin relasi hanya karena masa kelulusan.

academyGraduation menyimpan cohort per institutionId/tahun, hubungan ketika
diterbitkan, tanggal publikasi/batas, dan seluruh kandidat asli. Daftar calon aktif
dibentuk dari snapshot tersebut, mengecualikan ID anggota yang sudah direkrut.
Pergantian hari, reload dan perubahan hubungan tidak mengacak ulang angkatan.
Tahun berikutnya memakai identitas dan seed berbeda. Migrasi saat sudah berada
dalam periode kelulusan menerbitkan angkatan pertama saat fitur dibaca, memakai
hubungan saat itu dan batas kalender aslinya.

| Hubungan | Biasa | Menjanjikan | Unggulan |
| --- | --- | --- | --- |
| 0–24 | 85% | 14% | 1% |
| 25–49 | 65% | 30% | 5% |
| 50–74 | 35% | 50% | 15% |
| 75–100 | 10% | 50% | 40% |

Kualitas memengaruhi rentang atribut sesuai job, level (3–5/6–8/9–11), jumlah
teknik nyata (1/2/3) dan biaya (120–180/230–320/380–500 G). Semua rank I;
progres sertifikasi awal 10/20/30 seluruhnya dari pendidikan sehingga masih
memerlukan pengalaman lapangan. Tidak ada atribut potensi tersembunyi. Kualitas
tidak membuat seluruh atribut sama tinggi; kelemahan tiap job tetap terlihat.
Mereka sehat, mempunyai uang pribadi awal dan senjata awal sesuai alur anggota
yang sudah ada. Biaya rekrut mengikuti calon, tidak menerapkan diskon pendidikan.

Recruit tetap menggunakan command ID, kas guild, batas kapasitas, validasi tanggal,
dan transaksi revisi yang sama. Tidak ada pembayaran ganda atau pemunculan ulang
anggota yang sudah diterima/gugur. Rekomendasi statis lama yang tidak punya angkatan
(misalnya Oren) dipertahankan sebagai pendaftaran umum. Alumni yang sudah bergabung
tidak berubah. Tampilan latar belakang tidak ditambahkan kembali.

## Admin

adminSetCalendar(seasonIndex,dayOfSeason) hanya diizinkan ketika allowDebug aktif
di server; parser membatasi musim 0–3 dan hari 1–30. UI Admin menyediakan pilihan
musim/hari serta preset Awal rekomendasi (Gugur 26), Hari terakhir (Dingin 5),
dan Setelah penutupan (Dingin 6). Tanggal yang sudah lewat memilih kejadian
berikutnya pada tahun depan. Target tanggal ditampilkan sebelum penerapan.

Ini translasi kalender untuk testing, bukan simulasi puluhan Next Day. Kas, kondisi
anggota, XP, kerusakan dan persediaan tidak diubah. Semua tanggal kegiatan dan umur
kejadian yang terkait digeser dengan delta yang sama: perjalanan/tujuan/pulang,
pendidikan/perawatan, tenggat, penyebaran serangan, bangkai, dukungan/pemulihan
wabah, cooldown pekerjaan lembaga, serta catatan sejarah. lastDay wabah mengikuti
tanggal tujuan supaya Next Day selanjutnya hanya menjalankan satu tick.

Jadwal serangan/wabah musim tujuan disiapkan ulang secara deterministik, dimulai
paling awal hari berikutnya; event aktif dan sisa waktunya tetap dipertahankan.
Angkatan akademi tetap terikat kalender, bukan digeser, sehingga preset Dingin 6
menutup tawaran. Menerapkan tanggal yang sama tidak mengganti jadwal/angkatan.
Reset membersihkan angkatan dan pemberitahuan bersama progres session.

Verifikasi: academy-graduation.test mencakup sepuluh hari, batas akhir, cohort
tersimpan, pengaruh kualitas, pembayaran/perlengkapan, kapasitas, pergantian tahun,
migrasi, otorisasi, reload, reset dan kegiatan/event yang sedang berlangsung.
