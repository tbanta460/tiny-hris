# Kebakaran hutan dan habitat

## Lokasi dan data

Empat zona ditentukan di `Data/forests.ts`: Mistwood, Hutan Jalan Barat, Hutan Tepian, Hutan Emberfall. Zona menumpang lokasi perjalanan yang sudah ada (`mistwood`, `west-road`, `river`, `emberfall`) dan memiliki daftar spesies, populasi awal, respons terhadap api, akses air, serta permukiman/situs tujuan migrasi. Tiga zona tambahan memiliki penanda pohon pada peta; Mistwood memakai penanda yang sudah ada. Ini bukan penambahan desa.

`GuildState.forests` menyimpan kekeringan, kerusakan, populasi tersisa, kebakaran, kawanan migrasi, jadwal, seed, dan hari simulasi terakhir. Save lama diinisialisasi tanpa reset; reload tidak melakukan tick, mengganti jadwal, atau mengembalikan populasi. ID lokasi sungai tidak diubah.

## Musim dan jadwal

- Calon event dibuat sekali per musim, tidak langsung menyalakan api. Musim Panas memiliki peluang utama; Musim Gugur lebih rendah, sedangkan Semi/Dingin tidak menjadwalkan api alami pada versi ini.
- Cuaca harian sederhana ditentukan seed + hari. Peluang hujan: Semi 45%, Panas 12%, Gugur 30%, Dingin 28%. Tidak ada prakiraan cuaca atau simulasi iklim lengkap.
- Api alami memerlukan minimal tiga hari kering. Ambang kekeringan zona jauh/sedang/dekat sungai: 50/60/70. Hutan dekat air mengering lebih lambat.
- Jadwal dibatasi level guild dan berjarak minimal 10 hari untuk zona yang sama. Slot yang tidak memperoleh kondisi sesuai sampai rentangnya habis dilewati. Sakelar jadwal event yang ada juga mengatur kebakaran, tanpa menghentikan api aktif.
- Admin dapat memicu setiap zona dan tingkat kapan pun, melewati syarat musim, kekeringan dan jeda, tetapi tidak menimpa kebakaran yang masih berjalan.

## Api, kerusakan, dan penanganan

Ketiganya dipisah: intensitas api menentukan bahaya saat ini; kerusakan zona menentukan pemulihan; tekanan migrasi mengukur gangguan habitat. Intensitas awal kecil/sedang/besar = 20/45/75, kerusakan awal = 5/15/30. Api bertambah saat kering, berkurang oleh hujan; kerusakan tidak hilang hanya karena api padam.

Satu permintaan pemadaman per kebakaran, memakai sistem penugasan yang sama. Atribut tenaga, ketahanan, kecerdasan, pengamatan, perlengkapan dan dukungan penyembuhan berpengaruh. Paparan asap mengurangi kesehatan melalui engine penilaian bersama; sikap aman mengurangi paparannya. Job Mage tidak otomatis dianggap memiliki sihir air. Rank sertifikasi tidak mengunci bantuan event.

Hasil dievaluasi saat tim mencapai tujuan dan bekerja, sebelum pulang. Intensitas terkini dapat menaikkan kebutuhan kemampuan ketika api membesar selama perjalanan. Jumlah minimum tim dan imbalan yang telah diterima tidak diubah secara retroaktif. Keberhasilan membuat api terkendali: perluasan dan penambahan tekanan migrasi berhenti. Sisa api dipadamkan penjaga setempat pada hari berikutnya. Tenggang tekanan awal disesuaikan perjalanan satu arah + satu hari kerja, sehingga respons langsung memiliki kesempatan nyata menekan migrasi.

Kerusakan pulih empat poin per hari setelah api padam. Ini indeks pemulihan akses/hasil hutan, bukan simulasi pertumbuhan kembali setiap pohon. Populasi yang sudah keluar tidak diisi ulang otomatis; ekologi reproduksi belum dimodelkan.

## Migrasi dan sebab akibat

- Setelah tenggang, tekanan naik bila api diabaikan. Pada tekanan >=45 ada peluang migrasi yang meningkat bersama tekanan (maksimal 95% per hari).
- Versi pertama menghasilkan maksimal satu kawanan migrasi per kebakaran. Spesies dipilih hanya dari penghuni zona yang populasinya masih tersedia, berbobot respons api. Ukuran 2/3/5 mengikuti intensitas saat keluar, dibatasi populasi yang ada.
- Populasi asal berkurang satu kali. Kawanan disimpan dengan asal kebakaran, spesies, jumlah, tujuan dan waktu tiba. Pergantian hari tidak menciptakan gelombang identik baru.
- Selama tiga hari perjalanan menuju permukiman tersedia permintaan pencegatan di lokasi asal. Penyelesaian di tujuan pada hari kedatangan diproses sebelum migrasi, sehingga masih dapat mencegah serangan.
- Jika terlewat, kawanan menjadi event serangan yang terhubung dengan kebakaran. Mistwood menuju Ladang Barat Alderfall; hutan jalan menuju Gerbang Barat Aurelia; hutan tepian menuju pengambilan air Willowmere; Emberfall lebih dahulu mengancam pekerja/jalur tambang lalu Gerbang Timur Aurelia.
- Kawanan yang tujuannya sudah diduduki menunggu dan tetap dapat dicegat; tidak menimpa event lain atau mengambil populasi lagi. Sebab akibat migrasi dapat melewati jeda serangan acak, karena bukan penjadwalan kejadian baru yang tidak terkait.
- Serangan migrasi memakai jumlah kawanan tetap, tanpa penambahan monster pada setiap tahap. Kemenangan terhadap kawanan mengakhiri seluruh pendudukan miliknya, menutup permintaan duplikat dan menghasilkan sisa monster satu kali. Serangan biasa tetap mengikuti aturan lama.
- Memadamkan api tidak menyelesaikan kawanan yang sudah keluar. Membasmi kawanan tidak memadamkan api asal.

## Kondisi masyarakat

Gangguan hutan memengaruhi wilayah terkait, lalu ringkasan menggunakan bobot wilayah yang sudah ada. Asap memengaruhi kesehatan, kerusakan menurunkan akses/penghidupan. Kehilangan hasil pangan hutan mengurangi produksi harian: cadangan dipakai dahulu sebelum skor kecukupan pangan jatuh. Tidak ada pengurangan pangan ganda langsung pada indikator. Kelangkaan kayu/herba diwakili dampak kebutuhan wilayah; inventori material produksi tersendiri belum dimodelkan.

## Admin dan verifikasi

Admin → **Uji kebakaran hutan**:

1. Pilih zona dan tingkat, lalu **Picu kebakaran sekarang**.
2. **Lihat habitat & permintaan** untuk mengirim tim sungguhan, atau **Lanjut 1 hari** untuk menguji pengabaian.
3. **Picu migrasi habitat** melewati syarat tekanan, tetap mengurangi populasi dan menolak gelombang duplikat.
4. **Padamkan tanpa EXP** menghentikan api, mempertahankan kerusakan serta kawanan yang sudah keluar.
5. **Terapkan kondisi kering** mengubah kekeringan zona dan menandai cuaca uji kering minimal tiga hari.

Kalender admin menerjemahkan timer kebakaran/migrasi tanpa menjalankan hari yang dilewati, menagih biaya, menambah kerusakan atau mengubah populasi. Reset mengembalikan habitat dan menghapus kejadian. Semua perintah admin divalidasi dan diperiksa izinnya di backend. `tests/forest.test.ts` memverifikasi populasi, migrasi, penanganan cepat, pendudukan, cadangan, jadwal, kalender, serta transaksi/revisi save.
