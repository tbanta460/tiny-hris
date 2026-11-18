# Hubungan lembaga dan layanan

Hubungan guild dengan Solmere, Whitehaven, dan Ironroot meningkat +8 setelah
pekerjaan biasa lembaga berhasil dan tim kembali. Kegagalan pekerjaan yang sudah
diterima menurunkan hubungan 2 poin; setiap hasil diproses sekali. Penawaran yang
tidak diambil tidak menurunkan hubungan. Nilai dibatasi 0–100. Menggunakan layanan,
membeli barang, dan merawat stok tidak memberi poin hubungan. Perintah partner lama
ditolak tanpa membebankan iuran atau mengubah hubungan.

Permintaan memakai institutionId terstruktur, bukan pencocokan narasi. Migrasi
mengenali hanya pekerjaan legacy biasa herbs dan dungeon. Semua pekerjaan bertanda
event, epidemic, remains, resolveIncidentIds atau story dikecualikan, termasuk jika
issuer/institutionId menyebut lembaga. Hubungan tidak mengubah durasi/biaya/reward
tugas event. Perawatan anggota secara pribadi tetap layanan biasa.

| Hubungan | Harga | Durasi pendidikan/perawatan |
| --- | --- | --- |
| 0–24 | 130% | +2 hari |
| 25–49 | 115% | +1 hari |
| 50–74 | 100% | normal |
| 75–100 | 85% | −1 hari, minimal 1 hari |

Data/institutions merupakan sumber quote yang dipakai preview dan server. Harga
dibulatkan ke atas. Biaya program pendidikan dihitung dari durasi dasarnya terlebih
dahulu, lalu dikalikan pengaruh relasi sekali. Penambahan waktu akibat relasi tidak
ikut menambah biaya lagi. Program gabungan dasar 5 hari/267 G menjadi 4 hari/227 G
pada hubungan baik, atau 7 hari/348 G pada hubungan renggang. Peningkatan atribut dan
progres sertifikasi tidak berubah. Training menyimpan quote; treatment menyimpan
tanggal selesai pada availableDay. Perubahan hubungan selanjutnya tidak mengubah
pendidikan/perawatan yang sedang berlangsung.

Tiga pekerjaan rutin tersedia melalui papan permintaan dan tautan pada lembaga.
Setiap lembaga memiliki maksimal satu penawaran belum selesai atau tim yang masih
dalam perjalanan pulang. Sesudah berhasil, penawaran berikutnya tersedia setelah
lima hari. Tidak ada tenggat pada penawaran tersebut. Hubungan gagal diproses per
expedition, hubungan sukses per request. Ledger institutionRelations mencegah
penggandaan setelah reload/retry dan mengingat cooldown penawaran berikutnya.

Ironroot menjual peralatan ke gudang guild melalui purchaseStock (1–10 barang).
Biaya per unit adalah ceil(harga dasar template × pengali relasi), dibayar kas
guild. purchaseCost mencatat biaya perolehan, price tetap harga dasar jual kepada
anggota. Anggota membayar harga jual × kondisi, tanpa pengali relasi lagi. Stok
baru mendapat ID serial tersimpan. Pembelian tidak menaikkan hubungan. Perawatan
stok Ironroot juga memakai harga relasi dan tetap bekerja langsung seperti semula;
perubahan ini tidak menambah waktu pengerjaan bengkel.

Simpanan lama mempertahankan hubungan, dunia, tanggal, barang, dan jadwal layanan
yang sedang berjalan. Tidak ada hadiah relasi retroaktif untuk tugas yang sudah
selesai sebelum migrasi. Reset mengosongkan ledger/serial/penawaran bersama progres
guild dan tetap terisolasi per session. Semua mutasi memakai revisi dan transaksi
simpan yang sudah ada.

Verifikasi: tests/institution-relations.test.ts memeriksa batas tier, biaya dan
waktu terpisah, hasil latihan tetap, pengecualian event, idempotensi hasil,
penawaran ulang, transaksi stok dan harga jual, legacy migration, reload dan reset.
