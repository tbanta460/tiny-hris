# Data monster dummy

Enam spesies prototype menggunakan ID lama agar referensi habitat, request,
story, dan save tetap cocok. Angka adalah bahan pengujian, bukan lore atau
balancing final. Tidak ada migrasi database atau paket baru.

## Data utama

- `src/Types/monster.ts`: kontrak data.
- `src/Data/monsters.ts`: katalog, stat anggota, profil skill, dan penyesuaian kesiapan.
- `src/server/guild/world.ts`: penanganan sisa pertempuran.
- Atlas & Bestiari: stat dasar, sifat, habitat, skill, potensi dampak, dan penanganan.
- Detail penugasan: stat lawan setelah efek skill serta penangkal dari tim terpilih.

| ID           | Kebutuhan pengujian                                             |
| ------------ | --------------------------------------------------------------- |
| thorn-wolf   | Pengawalan, tekanan kawanan, pengintaian Archer                 |
| stone-boar   | Produksi pangan, pertahanan fisik, penanganan racun dan bangkai |
| goblin-scout | Jebakan, pengawalan, kiriman tertahan                           |
| marsh-slime  | Pertahanan fisik tinggi dan ancaman sumber air                  |
| spore-moth   | Paparan spora, dukungan Priest, bahan obat                      |
| ruin-golem   | Lawan soliter, kekuatan serangan, penembak inti                 |

## Yang sudah bekerja

Stat HP, Attack, Defense, Magic, Resistance, dan Speed tetap memakai skala
prototype lama. Resistance berarti pertahanan sihir, bukan kekebalan umum
terhadap racun atau penyakit.

Skill terstruktur memodifikasi stat lawan atau memberi tekanan pada kesiapan
ekspedisi. Kondisi `outnumbering` aktif hanya saat jumlah lawan lebih besar
daripada anggota. Penangkal job mengurangi tekanan sesuai `mitigation`
(0–1); beberapa anggota dengan job sama tidak menumpuk penangkal yang sama.
Persentase bonus dihitung dari stat dasar dan tidak mengubah data katalog.

Ini estimasi pertemuan untuk aturan ekspedisi yang sudah ada, belum simulasi
giliran, biaya mana, atau urutan penggunaan skill individual. Hasil ekspedisi
masih mengikuti perbandingan kesiapan dengan rekomendasi request.

Kemenangan tetap membuat bangkai atau kristal serta permintaan penanganan.
Risiko bangkai sekarang membaca `aftermath.hazard.delayDays` dan `severity`
dari spesies. Babi Hutan Batu mempertahankan perilaku lama: setelah 3 hari
terlantar, insiden penyakit berkekuatan 12 muncul satu kali. Pembersihan
menyelesaikan insiden dari sumber bangkai tersebut. Kristal tidak membusuk.

`temperament` dan `traits` mendeskripsikan sifat untuk pengembangan AI/event.
Angka agresivitas dan ambang mundur belum mengendalikan AI pertempuran.

## Data efek dunia untuk implementasi berikutnya

`worldEffects` adalah definisi bersyarat dan ditampilkan sebagai potensi
dampak. Belum diterapkan otomatis pada Next Day. Sistem musim 30 hari,
cadangan dinamis, impor, kelaparan, pengungsian, dan pemulihan belum dibuat
dalam perubahan khusus data monster ini.

- `production-loss`: persen kapasitas produksi pada lahan/sumber yang terkena.
- `delivery-loss`: persen kiriman pada jalur yang terkena, sesuai muatan.
- `work-disruption`: persen kegiatan di tempat kerja yang terganggu.
- `exposure`: kekuatan ancaman racun/penyakit pada pihak yang benar-benar terpapar.
- `affectedNeeds`: indikator yang berpotensi terkena secara langsung atau melalui domino;
  bukan instruksi mengurangi semua skor sekaligus.
- `conditions`: semua syarat harus terpenuhi sebelum efek diaktifkan.

Persen kapasitas bukan poin indikator atau persen seluruh negara. Efek harus
diikat ke lokasi dan sumber insiden; beberapa quest penanganan dari sumber
yang sama tidak boleh menumpuk kerusakan yang sama. Gangguan kiriman baru
mengganggu kecukupan pangan/obat jika pasokan dan cadangan tidak mencukupi.
Membunuh monster menghentikan ancaman aktif, tetapi pemulihan sumber daya
dan penanganan sisa pertempuran tetap ditangani terpisah.

## Pemeriksaan

`pnpm typecheck`, `pnpm test`, dan lint pada file TypeScript/TSX yang diubah.
Tes mencakup penangkal, kondisi kawanan, pengaruh stat pada kesiapan,
referensi habitat/encounter, serta timbul dan berhentinya efek bangkai.
