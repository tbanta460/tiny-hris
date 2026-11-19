# Geografi Valenwood

- Sungai Barat berhulu di Punggung Aurel di utara dan mengalir ke selatan, di sisi barat Aurelia.
- Aurelia berada di tepi timur; Alderfall dan Jalan Barat di sisi barat. Cabang irigasi dari sungai mengairi ladang Alderfall.
- Willowmere berada di tepi barat bagian hilir, sebelah selatan Aurelia. Pasar ikan, permukiman tepian, dan tempat pengambilan air berada di sisi desa yang menghadap sungai.
- Jembatan Willowmere berada di utara desa dan melintang pada aliran utama. Jalur Aurelia–Jalan Barat serta Aurelia–Willowmere menggunakan penyeberangan ini pada gambar.
- Lokasi yang dapat dikunjungi ber-ID `river` bernama **Tepian Sungai Barat**, yaitu tempat pengambilan air di tepi timur, selatan jembatan. Bentang alamnya tetap bernama **Sungai Barat**. ID tetap agar simpanan, quest dan event lama tetap terhubung.

`Data/mapGeography.ts` mengatur bentuk aliran dan penyeberangan. Aliran dan gambar jembatan menggunakan anchor yang sama dari `worldLocations`, sehingga posisi keduanya selaras. `WorldRoute.mapVia` hanya membentuk tikungan pada peta. Peta bersifat skematis, bukan skala jarak.

Graf perjalanan juga melewati jembatan: Aurelia–Jembatan 6 km, Jembatan–Jalan Barat 2 km, Jalan Barat–Alderfall 12 km, Jembatan–Willowmere 14 km, dan Jembatan–Tepian 10 km. Total dari guild tetap 20 km ke Alderfall, 20 km ke Willowmere, 16 km ke Tepian, dan 8 km ke Jalan Barat. Estimasi penugasan dari guild tetap sama; jarak antar lokasi lain mengikuti graf yang telah dirapikan. Memblokir rute Aurelia–Jembatan sekarang memutus akses dari ibu kota ke sisi barat sampai tersedia penyeberangan alternatif yang nyata.

Garis sungai dan jalan dibedakan melalui legenda. Garis putus-putus dekoratif lama yang memotong medan di luar rute telah dihapus. Peta lokal Willowmere, jembatan, dan tepian juga menempatkan penanda pada lokasi yang sesuai dengan air dan daratan.
