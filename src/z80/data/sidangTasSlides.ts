/**
 * Data naskah (speaker notes) dan target durasi default untuk 13 slide
 * presentasi Sidang TAS Web Simulator Z-80.
 */

export const SLIDE_TITLES: string[] = [
  'Cover',
  'Latar Belakang',
  'Rumusan & Tujuan',
  'Kajian Teori & Penelitian Relevan',
  'Metode Penelitian',
  'Hasil Pengembangan (1/2)',
  'Hasil Pengembangan (2/2)',
  'Revisi Produk',
  'Kelayakan Menurut Ahli',
  'Tanggapan Pengguna',
  'Pembahasan',
  'Simpulan & Saran',
  'Penutup',
];

export const DEFAULT_SLIDE_TIMES: string[] = [
  '0:20',
  '1:00',
  '0:20',
  '0:50',
  '0:30',
  '0:50',
  '1:00',
  '0:30',
  '0:35',
  '0:35',
  '1:05',
  '0:45',
  '0:10',
];

export const DEFAULT_SLIDE_NOTES: string[] = [
  `Assalamu'alaikum warahmatullahi wabarakatuh. Selamat pagi, Bapak dan Ibu penguji.

Saya Yusuf Syaifulloh, NIM 21501241026. Hari ini saya akan menceritakan hasil penelitian saya, yaitu pengembangan Web Simulator Z-80 yang dilengkapi asisten kecerdasan buatan untuk mata kuliah Sistem Mikroprosesor, dengan bimbingan Bapak Dr. Mutaqin.`,

  `Mata kuliah Sistem Mikroprosesor punya tantangan tersendiri. Banyak yang dipelajari tidak terlihat secara langsung, seperti isi register, flag, memori, dan stack, sehingga mahasiswa perlu banyak mencoba sendiri. Di Prodi PTE, mikroprosesor yang dipelajari dan dipraktikkan adalah Z-80, dengan trainer MPF-1.

Di sinilah kendalanya. Kit MPF-1 di laboratorium jumlahnya terbatas, sehingga mahasiswa harus bergantian. Alternatifnya simulator, tetapi simulator Z-80 yang dipakai berbasis desktop, versinya trial, dan hanya berjalan di Windows. Akibatnya, mahasiswa sulit berlatih di luar laboratorium.

Untuk memastikan masalah ini memang dialami mahasiswa, saya menyebar angket ke 30 mahasiswa angkatan 2024. Hasilnya cukup jelas. 94 persen terganggu dengan batas waktu trial. 83 persen kesulitan mencari letak kesalahan di kode mereka sendiri. 70 persen tidak bisa berlatih di luar lab. Dan hampir semuanya, 97 persen, ingin simulator yang gratis dan tidak perlu diinstal.

Dari situ saya melihat ada yang belum tersedia: simulator Z-80 berbasis web yang sekaligus bisa membantu mahasiswa menemukan kesalahan kodenya.`,

  `Dari situ, ada tiga hal yang ingin saya jawab. Pertama, bagaimana proses mengembangkan simulatornya. Kedua, apakah simulator ini layak menurut ahli materi dan ahli media. Dan ketiga, bagaimana tanggapan orang yang benar-benar memakainya, yaitu dosen pengampu dan mahasiswa.`,

  `Sebelum mulai membuat, saya menyiapkan pijakan teorinya dulu. Ada enam, tapi intinya begini. Menurut Kerucut Pengalaman Edgar Dale, simulasi itu dekat dengan pengalaman langsung, jadi cocok untuk konsep abstrak seperti register. Karena berbasis web, simulator bisa dibuka di perangkat apa saja. Dan karena tujuannya belajar mandiri, saya memakai konsep self-regulated learning dari Zimmerman.

Dari penelitian sebelumnya, Wahyudi dan Sabara sudah membuktikan media simulasi yang dikembangkan dengan ADDIE itu layak. Budiarto menunjukkan simulator bisa meningkatkan kemandirian belajar. Kamil dan kawan-kawan menemukan AI efektif sebagai pemberi umpan balik. Tapi penelitian-penelitian itu berjalan sendiri-sendiri. Yang saya coba adalah menggabungkannya: simulator Z-80 di web, ditambah AI yang membantu memeriksa kode.`,

  `Penelitian ini termasuk R&D dengan model ADDIE. Produknya saya uji ke dua ahli materi, dua ahli media, satu dosen pengampu, dan 30 mahasiswa PTE.

Semua penilaian memakai angket skala Likert empat pilihan, totalnya 57 butir. Hasilnya saya ubah ke persentase, dan produk dianggap sangat layak kalau nilainya di atas 82 persen. Khusus angket mahasiswa, saya juga mengecek validitas tiap butir dan reliabilitasnya dengan Cronbach's Alpha.`,

  `Sekarang masuk ke hasil, mulai dari pertanyaan pertama.

Saya mengikuti lima tahap ADDIE. Yang paling menentukan justru tahap analisis, karena setiap fitur saya buat untuk menjawab satu temuan dari angket tadi. Mahasiswa sulit mencari kesalahan kode, maka saya buat AI Code Review. Mereka terganggu versi trial, maka simulatornya gratis tanpa batas waktu. Mereka tidak bisa latihan di luar lab, maka tampilannya bisa dibuka di HP dan bisa dipasang seperti aplikasi. Jadi tidak ada fitur yang muncul hanya karena terlihat menarik.

Setelah itu ada desain, pembuatan, uji coba ke pengguna, dan evaluasi. Evaluasinya berjalan di setiap tahap, dan totalnya menghasilkan tujuh perbaikan.`,

  `Ini wujud produknya. Di sebelah kiri, mahasiswa menulis kode Assembly, lalu bisa menjalankannya sekaligus atau satu instruksi demi satu instruksi. Di sebelahnya langsung terlihat isi register, flag sampai ke tiap bitnya, dan memori. Jadi setiap satu instruksi dijalankan, mahasiswa bisa melihat apa yang berubah.

Di kanan atas ada AI Code Review, yang bekerja dua lapis. Lapis pertama pemeriksa internal yang jalan langsung di browser, tanpa internet. Ini menangkap kesalahan umum, misalnya loop yang tidak pernah berhenti atau program yang lupa diberi HALT. Kalau mahasiswa masih bingung, baru dia bisa meminta analisis lebih dalam ke AI, dan penjelasannya dalam bahasa Indonesia. Sengaja saya buat begitu supaya mahasiswa berpikir dulu, tidak langsung bertanya ke AI.

Di kanan bawah tampilannya di HP. Semuanya bisa dibuka di z80-simulation.web.app.`,

  `Dari masukan validator dan pengguna, ada tujuh perbaikan. Saya ambil beberapa yang paling terasa.

Flag sekarang diberi label bit b7 sampai b0, atas saran ahli materi. Lalu muncul pemberitahuan kalau tombol Run ditekan padahal program belum dimuat, ini dari ahli media. Dan dari dosen pengampu, aturan penulisan kodenya saya sesuaikan dengan sintaks Z-80 yang diajarkan di kelas.`,

  `Pertanyaan kedua, layak atau tidak.

Ahli materi memberi 99,11 persen. Hanya satu butir yang belum penuh, soal perubahan flag, dan itu sudah saya perbaiki. Ahli media memberi 89,06 persen. Keduanya masuk kategori sangat layak.

Tapi ada satu batang kuning di sini, kemudahan penggunaan, 75 persen. Catatan ahli media, petunjuk penggunaannya belum muncul langsung di dalam aplikasi. Ini saya terima sebagai catatan penting, dan nanti muncul lagi di pembahasan.`,

  `Pertanyaan ketiga, tanggapan pengguna.

Dosen pengampu memberi 89,58 persen, dan yang mendapat nilai penuh adalah kebermanfaatannya untuk pembelajaran. Mahasiswa memberi 88,28 persen, dan yang paling tinggi justru kemandirian belajar, yang memang jadi tujuan awal saya.

Kalau dilihat per orang, 20 mahasiswa menilai sangat layak, 9 layak, dan 1 tidak layak. Angketnya valid di semua butir dan reliabel, alfanya 0,944. Kalau keempat sumber dirata-rata, hasilnya 91,51 persen.`,

  `Temuan yang penting justru muncul ketika penilaian keempat sumber ini dibandingkan pada fitur yang sama. Ada tiga hal.

Pertama, soal visualisasi, semuanya sepakat bagus. Ahli, dosen, mahasiswa. Ini temuan paling kuat, dan cocok dengan teori Edgar Dale tadi: konsep yang abstrak jadi lebih mudah dipahami kalau bisa dilihat.

Kedua, soal alur penggunaan. Ahli dan dosen memberi 75 persen, sementara mahasiswa sekitar 87 sampai 89 persen. Menurut saya ahli menilai dari kacamata orang yang baru pertama kali membuka, sedangkan mahasiswa sudah terbiasa. Tapi arahnya tetap sama: bagian inilah yang paling perlu diperjelas.

Ketiga, soal AI. Mahasiswa memberi 90,83 persen, dosen 75 persen. Mahasiswa merasakan manfaatnya langsung, kesalahan lebih cepat ditemukan. Dosen lebih hati-hati karena khawatir mahasiswa jadi bergantung. Dan kekhawatiran itu wajar, karena penelitian ini memang belum mengukur apakah mahasiswa jadi lebih paham. Yang saya ukur baru tanggapan mereka.`,

  `Jadi, untuk menjawab tiga pertanyaan tadi. Simulator ini berhasil dikembangkan lewat lima tahap ADDIE, dengan tujuh perbaikan di sepanjang jalan. Menurut ahli materi dan ahli media, simulator ini sangat layak. Dan dosen serta mahasiswa menanggapinya dengan sangat baik, terutama untuk belajar mandiri.

Saran saya, untuk mahasiswa: coba perbaiki kode sendiri dulu sebelum minta bantuan AI. Untuk pengembang berikutnya, materinya bisa diperluas ke antarmuka seperti PPI 8255, dan ditambah tur panduan untuk pengguna baru. Dan untuk peneliti selanjutnya, yang paling penting adalah menguji apakah simulator ini benar-benar meningkatkan hasil belajar, misalnya lewat kuasi-eksperimen.`,

  `Itu yang bisa saya sampaikan. Terima kasih atas perhatiannya, Bapak dan Ibu. Saya siap menerima pertanyaan dan masukan.`,
];

export const SIDANG_SLIDE_COUNT = DEFAULT_SLIDE_NOTES.length;

export function parseTimeToSeconds(timeStr: string): number {
  const cleaned = timeStr.trim();
  const match = cleaned.match(/^(\d+):(\d{1,2})$/);
  if (!match) return 0;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
}

export function formatTotalSeconds(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatNotesAsText(notes: string[], times: string[]): string {
  const totalSec = times.reduce((acc, t) => acc + parseTimeToSeconds(t), 0);
  const lines: string[] = [
    'NASKAH PRESENTASI SIDANG TAS — WEB SIMULATOR Z-80',
    `Total target durasi: ${formatTotalSeconds(totalSec)}`,
    '='.repeat(60),
    '',
  ];
  notes.forEach((note, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const title = SLIDE_TITLES[idx] || `Slide ${idx + 1}`;
    const time = times[idx] || '';
    lines.push(`[Slide ${num} · ${title}${time ? ` · target ${time}` : ''}]`);
    lines.push(note.trim());
    lines.push('');
    lines.push('-'.repeat(60));
    lines.push('');
  });
  return lines.join('\n');
}
