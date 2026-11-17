# Navigasi dan beranda guild

Route group `src/app/(guild)` memiliki satu layout dengan GuildShell yang
tetap terpasang saat navigasi Next Link. URL tetap `/dashboard`, `/requests`,
dan lainnya. Page container tidak lagi membungkus shell masing-masing.
Save dimuat saat shell pertama dipasang; perpindahan menu memakai store
yang sama. Provider pada root tetap berlaku untuk route di luar guild.

Beranda memakai daftar tindakan dan kabar mendesak. Peta berada di
`/dashboard#peta-wilayah`, di atas indikator kesejahteraan. Peta tampil sendiri
tanpa daftar atau panel tambahan; pin membuka profil lokasi. Info Monster
berada di `/monsters`; URL lama `/world` dialihkan ke halaman ini.
Detail lokasi memakai `/world/[locationId]`, sehingga bisa dibuka langsung
dan mengikuti Back/Forward. Filter serta pilihan pekerjaan memakai query URL
di `/requests`. Layout tidak diulang saat URL berubah dalam kelompok guild.

Level/EXP berada di sidebar; tanggal, dana dan Next Day berada pada bar atas.
Reset berada di admin serta Panduan & pengaturan. Detail teknis pemulihan
dan kalimat berulang dihapus dari halaman pemain; simulasi tidak diubah.

Periksa desktop dan mobile, navigasi beranda → wilayah → kembali, deep link
pekerjaan, refresh detail lokasi dan panel Next Day/Reset. Build dan semua
tes backend tetap menjadi pemeriksaan regresi.

Di bawah peta beranda, lima indikator kesejahteraan memakai `regionalScores`:
gabungan wilayah layanan dengan bobot masing-masing indikator dari data world.
Nilainya mengikuti kondisi terbaru yang sama dengan rincian wilayah.

Waktu pada kartu/panel permintaan adalah satu estimasi total (`request.duration`),
termasuk perjalanan pergi, waktu bertugas, dan pulang. Kalkulator lokasi memakai
`requestTravel` dengan satu hari bertugas secara default; asal dan waktu bertugas
bisa diubah di dalam detail. Kalkulator ini tidak mengubah durasi quest atau save.

Halaman `/world/[locationId]` menampilkan peta lokal berisi `place.sites`,
dengan posisi visual di container GuildLocation. Klik pin membuka fungsi tempat
dan kondisi terkini dari eventSystem; posisi tidak memengaruhi simulasi/rute.
Tempat tanpa sublokasi memakai penanda lokasi itu sendiri. Lima indikator lokal
di bawah peta memakai `localScores`, dengan komponen dan CSS yang sama dengan
indikator gabungan beranda. Tidak ada nilai kesejahteraan buatan untuk lokasi
tanpa penduduk/baseline. Profil tambahan tetap tersedia di bawah indikator.

Kondisi anggota menampilkan Stamina (100 berarti tenaga penuh, 0 berarti habis)
secara konsisten pada profil, kartu anggota, dan pilihan tim. Nilainya adalah
100 - fatigue; anggota gugur menampilkan nol. Warna bar hijau mulai 60, kuning
mulai 30, dan merah di bawah 30. Data simpanan dan aturan kerja/istirahat tetap
memakai fatigue sehingga pembalikan tampilan tidak mengubah progres atau balance.
