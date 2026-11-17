# Susunan tim, jangkauan, dan korban

Data/mission adalah penilaian bersama untuk preview dan server. Jangkauan berasal
dari perlengkapan dasar job, kemampuan terstruktur anggota, dan efek perlengkapan.
Archer 40m, Mage 20m, Priest 12m, Warrior 2m. Grounding hanya bekerja jika ada
kemampuan groundingRange eksplisit. Kecepatan dapat mengejar target darat; tidak
menambah kemampuan menjangkau target terbang. Stat tinggi tidak menambah jangkauan.

Simulasi mempertimbangkan HP, Attack/Defense, Magic/Resistance, Speed, tekanan skill,
jumlah monster, kondisi, pelindung, penyembuh, dan serangan area. Hanya anggota
yang dapat menjangkau target menyumbang serangan. Tim dapat bertahan tetapi gagal
menuntaskan pembasmian. Rekomendasi job/kemampuan adalah panduan, bukan syarat kemenangan.
Rank hanya sertifikasi pekerjaan biasa: tim membutuhkan setidaknya satu pemimpin
dengan rank yang dipersyaratkan. Tugas event tidak dikunci rank. Rank tidak memberi
bonus Attack atau penyembuhan; keduanya dihitung dari kemampuan nyata anggota.

Mode fondasi menyimpan snapshot rencana saat berangkat; client hanya mengirim ID
anggota dan sikap safe/balanced/determined. Risiko ditampilkan sebelum dispatch.
Default safe mundur saat kondisi anggota menurun. Kematian hanya mungkin jika
simulasi mencapai kondisi kritis; penyembuh hidup menurunkan risiko. Hasil korban
diputuskan deterministik di server per ekspedisi/anggota dan diterapkan sekali.
Kematian permanen, jasa pendidikan/perawatan dan dispatch tidak membangkitkan anggota.
Arsip dan laporan tetap ada; biaya harian serta kapasitas menghitung anggota hidup.
Perlengkapan korban ditandai hilang. Ekspedisi lama tanpa snapshot dan skenario
demo legacy mempertahankan aturan lamanya untuk kompatibilitas simpanan.

Tujuan dan korban diselesaikan saat waktu pengerjaan berakhir sebelum perjalanan
pulang; tidak ada efek dunia/bangkai dari pembasmian yang tidak berhasil. Hadiah
serta XP anggota dibagikan setelah kembali. Admin serangan dapat memilih monster
untuk menguji jangkauan (Ngengat Spora), serangan darat, dan tingkat ancaman.
