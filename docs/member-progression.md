# Perkembangan dan kepemilikan anggota

## Satu perhitungan untuk profil dan penugasan

`Data/equipment` menyimpan template, slot, harga, bonus atribut dan bonus langsung.
Teks UI dihasilkan dari data efek yang sama, bukan parsing deskripsi lama `bonus`.
Urutan: atribut dasar + atribut peralatan yang dipakai → rumus job/level → teknik
dan bonus status langsung → kondisi mood/stamina. Kondisi peralatan mengalikan
bonus numerik (dibulatkan); barang rusak, hilang, belum dibagikan, tersimpan, atau
bukan milik anggota tidak memberi efek. Hanya satu barang per slot dihitung.
Bonus atribut peralatan bukan hasil latihan permanen dan dapat melampaui 100;
batas 100 berlaku untuk kemampuan dasar hasil latihan.

Rank tidak mengubah stat atau healing. Level menambah HP 4, Attack 0.4, Defense
0.2, Magic 0.35, Resistance 0.2, Speed 0.1 per level sebelum pembulatan/kondisi.
Pembobotan atribut dan identitas job tetap berasal dari `adventurerBattleStats`.
Teknik yang dikenal pada seed mempunyai efek stat/tugas terstruktur dalam
`Data/memberSkills`; nama teknik tak dikenal ditandai catatan, bukan bonus aktif.
Tugas non-tempur menilai atribut sesuai tujuan (misalnya Perception/Intelligence
untuk investigasi, Intelligence/Willpower untuk perawatan), ditambah kondisi,
dukungan, teknik dan perlengkapan. Monster tetap memakai BattleStats langsung.
Angka ini fondasi yang dapat diseimbangkan; bukan klaim katalog monster final.

## Sertifikasi dan level

`rankXp` (0–100) terpisah dari `levelXp`; `xp` tetap sebagai alias kompatibilitas.
Sukses tugas memberi progres sertifikasi `max(3,18+(tingkatTugas-rank)*6)`.
Tingkat event memakai low=1/medium=2/high=3, pekerjaan biasa memakai rank-nya.
Kegagalan tidak memberi sertifikasi. Level menerima 35 + 5×rank pekerjaan
(maksimal III), atau 10 ketika gagal; tidak ada EXP untuk tugas dibatalkan.
Kebutuhan EXP per level adalah `100 + (level-1)*15`. Progres diberikan sekali
ketika anggota hidup kembali ke guild, bukan saat membuka laporan.

Pendidikan menyumbang maksimal 30 poin sertifikasi per rank. Ujian memerlukan
100 poin, minimal 70 dari lapangan, anggota siap/sehat tanpa cedera, stamina ≥40,
dan skor kemampuan bidang ≥`50+rank*7`. Skor: Warrior STR .6/VIT .4; Archer
AGI .5/PER .5; Mage INT .7/WILL .3; Priest WILL .6/INT .4. Biaya 180 G;
lulus hanya menaikkan rank dan mengosongkan progres sertifikasi, tanpa bonus stat.
Rank V maksimal. Untuk pekerjaan biasa, setidaknya satu pemimpin memenuhi rank;
anggota lebih rendah boleh ikut. Permintaan event, pembersihan, dan cerita
tidak memerlukan sertifikasi administratif. Risiko tetap memakai kemampuan nyata.

## Pendidikan

Player memilih 1–3 atribut. Singkat: satu atribut, 2 hari, dasar +2. Intensif:
satu atribut, 4 hari, dasar +5. Gabungan dua atribut: 5 hari, dasar +3 masing-masing;
tiga atribut: 7 hari, dasar +3 masing-masing. Atribut 60–79 mendapat floor(70%)
dan ≥80 mendapat floor(40%), minimal +1, maksimal kemampuan dasar 100.
Biaya dasar = ceil(harga layanan akademi × durasi dasar / 3). Pengaruh relasi
mengubah biaya dan durasi secara terpisah (lihat institution-relations.md),
tanpa mengubah hasil latihan. Bonus sertifikasi 4/8/6,
dibatasi sisa kuota pendidikan dan sisa progres menuju ujian. Tidak memberi level.

Preview dan server memakai `trainingPreview` yang sama. Server menghitung ulang
dari atribut asli, mengabaikan gain/harga kiriman client, lalu menyimpan snapshot
hasil dan tanggal selesai. Tidak ada hasil acak. Pilihan, biaya, dan hasil tetap
setelah reload. Anggota tidak dapat diutus/mengganti peralatan selama pendidikan.
Hasil diterapkan sekali pada endDay. Pendidikan lama yang sedang berlangsung
tetap selesai pada tanggal semula dengan bonus Intelligence lamanya.

## Inventori dan uang pribadi

`ownerId` menyatakan pemilik; `holderId` menyatakan barang sedang dipakai.
Lepas barang menyimpan ke inventori pemilik, bukan gudang. Slot weapon, offhand,
armor, accessory; memakai barang baru menanggalkan barang lama pada slot yang sama.
Pembelian memotong uang pribadi dan menambah kas guild dengan jumlah yang sama;
harga mengikuti kondisi. Tidak ada pinjam, transfer antaranggota, atau jual balik.
Biaya akademi/perawatan dan kebutuhan harian tetap ditanggung kas guild.

Imbalan tunai tugas dibagi: 30% dibagi rata kepada anggota hidup yang kembali,
70% serta sisa pembulatan ke kas guild. Anggota gugur tidak menerima uang/EXP.
Modal pribadi awal/migrasi adalah 120 G satu kali. Anggota baru membawa senjata
awal sesuai job. Gudang hanya menjual barang tanpa owner dan tanpa lootId.
Perbaikan stok tidak memperbaiki barang pribadi/hilang/hadiah menunggu pembagian.

`equipmentRewards` pada request memakai template ID dan jumlah; mekanisme ini
dapat digunakan oleh quest maupun dungeon. Tidak ada dungeon baru pada perubahan
ini. Contoh aktif: tugas pencatatan Willowmere menghadiahkan satu zirah.
Sukses dan kembali menghasilkan batch `loot`, bukan kepemilikan langsung. Player
memilih penerima dari anggota rombongan hidup di guild; pemberian sekali saja.
Barang belum dibagikan tidak dapat dijual/dipakai. Barang yang dibawa anggota
gugur tetap hilang; inventori tersimpan miliknya tidak menjadi stok guild.

## Migrasi dan verifikasi

`memberSystemVersion:1` menginisialisasi wallet, memisahkan EXP, dan mengubah
barang yang dipinjam menjadi milik pemegangnya sekali saja. Dunia, tanggal,
kas, cerita dan snapshot ekspedisi berjalan dipertahankan. Tidak perlu reset.
Database memakai tabel relasional dan optimistic revision, sehingga transaksi pembelian,
latihan, pembagian loot dan reload dilindungi aturan server yang sama.

`tests/member-systems.test.ts` memeriksa rank vs combat, bonus sekali, efek teknik,
pembobotan tugas, syarat pemimpin/event, kuota sertifikasi, level terpisah,
preview/penyelesaian latihan, ujian, uang/ownership, loot, migrasi dan reload.
