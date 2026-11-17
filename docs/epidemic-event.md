# Wabah air

Satu sistem wabah, dua sumber: jadwal kelompok illness yang disimpan per musim,
dan bangkai monster di tempat yang terhubung dengan air. Peta waterSites adalah
aturan keterhubungan eksplisit, bukan seluruh bangkai mencemari seluruh sungai.
Jalur udara dan kontak belum diaktifkan; tahap ini fokus bangkai → air → warga.

Sisa monster dibuat saat tujuan pertempuran selesai, sebelum tim pulang. Kristal
tetap dapat diangkut tetapi tidak membusuk. Permintaan pembersihan bertugas nol
hari di lokasi, dengan perjalanan sesuai rute. Bangkai berisiko mencemari air
setelah tiga hari (atau hazard.delayDays monster). Pembersihan pada hari batas
diselesaikan sebelum tick wabah sehingga masih mencegah kontaminasi.

Wabah memiliki sumber, kontaminasi, beban penyakit, perlindungan air empat hari,
dan dukungan perawatan lima hari. Sumber air langsung butuh penyelidikan sebelum
pembersihan. Membersihkan air tidak menyembuhkan pasien; menangani bangkai tidak
menghapus pencemaran yang sudah terjadi. Sumber aktif menambah kontaminasi enam
poin/hari; tanpa sumber berkurang empat. Paparan menambah beban penyakit dan
perawatan menguranginya. Nilai lokal diterjemahkan melalui localScores, kemudian
regionalScores memberi bobot wilayah. Tidak ada penyebaran antardesa otomatis.

Sumber baru dalam wilayah bergabung dengan wabah aktif, setiap sumber hanya sekali.
Quest per tindakan dibatasi satu yang open/active; kebutuhan berulang dapat membuat
kiriman air/obat baru setelah bantuan habis. XP tujuan event sekali, hadiah quest
saat kembali. Admin bisa memicu wabah, sisa bangkai/kristal, dan mengakhiri tanpa XP.
Sakelar jadwal serangan juga menjeda jadwal wabah; perkembangan aktif tetap berjalan.

Migrasi tidak mereset simpanan atau membuat wabah dari bangkai lama. Jadwal baru
dimulai paling cepat hari setelah migrasi; normalisasi tidak menjalankan event.
Reset menghapus sistem wabah dan normalisasi membuat jadwal awal baru.

Impor pangan dipisahkan ke /imports. Wilayah menampilkan status cadangan saja.
