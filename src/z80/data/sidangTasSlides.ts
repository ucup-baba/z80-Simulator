/**
 * Data naskah (speaker notes) dan target durasi default untuk 14 slide
 * presentasi Sidang TAS Web Simulator Z-80.
 */

export const SLIDE_TITLES: string[] = [
  'Cover',
  'Latar Belakang',
  'Rumusan & Tujuan',
  'Kajian Teori',
  'Metode Penelitian',
  'Hasil Pengembangan (1/5) · ADDIE',
  'Hasil Pengembangan (2/5) · Web',
  'Hasil Pengembangan (3/5) · AI Analyzer',
  'Hasil Pengembangan (4/5) · Mobile',
  'Hasil Pengembangan (5/5) · Produk Akhir',
  'Kelayakan Menurut Ahli',
  'Tanggapan Pengguna & Pembahasan',
  'Simpulan & Saran',
  'Penutup',
];

export const DEFAULT_SLIDE_TIMES: string[] = [
  '0:50',
  '1:05',
  '0:15',
  '1:20',
  '0:50',
  '0:45',
  '0:35',
  '0:35',
  '0:25',
  '0:45',
  '0:30',
  '1:20',
  '1:00',
  '0:10',
];

export const DEFAULT_SLIDE_NOTES: string[] = [
  `Assalamu'alaikum warahmatullahi wabarakatuh.

Selamat siang, Bapak-bapak.

Sebelumnya,  saya mengucapkan terima kasih kepada  ketua penguji sekaligus dosen pembimbing saya, Bapak Dr. Drs. Mutaqin, M.Pd., M.T. , yang telah membimbing dan mengarahkan saya sejak proses awal penyusunan skripsi hingga akhirnya saya dapat sampai pada tahap sidang skripsi siang hari ini.

Selanjutnya, saya juga mengucapkan terima kasih kepada Bapak Dr. Ir. Drs. Totok Heru Tri Maryadi M.Pd. , selaku penguji utama serta Bapak Deny Budi Hertanto, S.Si., M.Kom. selaku sekretaris penguji, yang telah berkenan meluangkan waktu dan hadir untuk menguji serta memberikan masukan terhadap skripsi saya.

Izin, Bapak, pada kesempatan ini saya akan mempresentasikan hasil Tugas Akhir Skripsi saya yang berjudul:

"Pengembangan Web Simulator Z-80 Terintegrasi Asisten Kecerdasan Buatan sebagai Media Pembelajaran pada Mata Kuliah Sistem Mikroprosesor "

Baik, Bapak, saya akan memulai presentasi.`,

  `Mata kuliah Sistem Mikroprosesor punya tantangan tersendiri. Banyak yang dipelajari tidak terlihat secara langsung, seperti isi register, flag, memori, dan stack, sehingga mahasiswa perlu banyak mencoba sendiri. Di Prodi PTE, mikroprosesor yang dipelajari dan dipraktikkan salah satunya adalah Z-80, dengan trainer MPF-1.

Di sinilah kendalanya. Kit MPF-1 di laboratorium jumlahnya terbatas, sehingga mahasiswa harus bergantian. Alternatifnya dengan menggunakan simulator, tetapi simulator Z-80 yang dipakai sekarang  berbasis desktop, versinya trial, dan hanya berjalan di Windows. Akibatnya, mahasiswa sulit berlatih di luar laboratorium.

Untuk memastikan masalah ini memang dialami mahasiswa, pada bulan april  2026 saya menyebar angket ke 30 mahasiswa angkatan 2024. Hasilnya cukup jelas. 94 persen terganggu dengan batas waktu trial. 83 persen kesulitan mencari letak kesalahan di kode mereka sendiri. 70 persen tidak bisa berlatih di luar lab. Dan hampir semuanya, 97 persen, ingin simulator yang gratis dan tidak perlu diinstal.

Dari situ saya melihat ada yang belum tersedia: simulator Z-80 berbasis web yang sekaligus bisa membantu mahasiswa menemukan kesalahan kodenya.`,

  `Dari situ, ada tiga hal yang ingin saya jawab. Pertama, bagaimana proses mengembangkan simulatornya. Kedua, apakah simulator ini layak menurut ahli materi dan ahli media. Dan ketiga, bagaimana tanggapan orang yang benar-benar memakainya, yaitu dosen pengampu dan mahasiswa.`,

  `Landasan teorinya ada enam.

Pertama, media pembelajaran. Menurut Silahuddin (2022) dan Nurfadhillah (2021), media berfungsi menarik perhatian, membangkitkan sikap, memperjelas pemahaman, dan membantu yang kesulitan memahami teks. Dalam Kerucut Pengalaman Edgar Dale, simulasi dekat dengan pengalaman langsung, jadi cocok untuk konsep abstrak. Kelayakannya saya nilai dari aspek materi, media, dan pengguna, mengacu pada Walker dan Hess dalam Arsyad (2017).

Kedua, web simulator. Chon dan kawan-kawan (2018) serta Wahyudi dan Sabara (2022) menunjukkan simulator web bisa meniru praktik nyata tanpa instalasi dan tanpa alat laboratorium yang mahal.

Ketiga, Sistem Mikroprosesor. Z-80 adalah mikroprosesor 8-bit dengan 158 instruksi (Zilog, 2016) yang tepat untuk pemula (Fathia dkk., 2018). Tantangannya, menurut Permata dan Irwanto (2022): konsep abstrak, kit MPF-1 terbatas, dan debugging sulit.

Keempat, kecerdasan buatan. Rifky (2024) dan Kamil dkk. (2025) menyebut AI memberi umpan balik yang cepat dan personal, tetapi Firdaus dkk. (2025) mengingatkan risiko ketergantungan. Karena itu AI di sini saya posisikan sebagai pendamping.

Kelima, aplikasi web modern: interaktif dan lintas perangkat (Fasa dan Purwanti, 2023), dan dengan PWA bisa dipakai tanpa internet.

Keenam, kemandirian belajar. Tsusayya dkk. (2023) dan Afrida dkk. (2025) menjelaskan self-regulated learning sebagai kemampuan merencanakan, melaksanakan, dan merefleksikan belajar, yang didukung media dengan umpan balik langsung.`,

  `Penelitian ini R&D dengan model ADDIE dari Branch (2009). Produknya diuji oleh dua ahli materi dan dua ahli media, serta melibatkan satu dosen pengampu dan 30 mahasiswa PTE sebagai responden uji coba.

Tempatnya di Prodi Pendidikan Teknik Elektro FT UNY, dari April sampai Oktober 2026: analisis kebutuhan April, validasi instrumen 7 Juli, validasi ahli dan revisi Agustus sampai September, respons pengguna Agustus sampai awal Oktober, lalu analisis data Oktober.

Instrumennya empat angket Likert empat pilihan, total 57 butir, divalidasi melalui expert judgment oleh Prof. Dr. Edy Supriyadi. Angket mahasiswa juga diuji statistik: r hitung 0,584 sampai 0,806, lebih besar dari r tabel 0,361, jadi semua butir valid, dan Cronbach's Alpha 0,944, sangat reliabel. Produk dinyatakan sangat layak bila nilainya di atas 82 persen.`,

  `Sekarang masuk ke hasil, mulai dari pertanyaan pertama.

Saya mengikuti lima tahap ADDIE. Yang paling menentukan justru tahap analisis, karena setiap fitur saya buat untuk menjawab satu temuan dari angket tadi. Mahasiswa sulit mencari kesalahan kode, maka saya buat AI Code Review. Mereka terganggu versi trial, maka simulatornya gratis tanpa batas waktu. Mereka tidak bisa latihan di luar lab, maka tampilannya bisa dibuka di HP dan bisa dipasang seperti aplikasi. Jadi tidak ada fitur yang muncul hanya karena terlihat menarik.

Setelah itu ada desain, pembuatan, uji coba ke pengguna, dan evaluasi. Evaluasinya berjalan di setiap tahap, dan totalnya menghasilkan tujuh perbaikan, yang akan saya tunjukkan di akhir bagian hasil ini.`,

  `Ini tampilan lengkapnya di komputer, semuanya dalam satu layar.

Di kiri, mahasiswa menulis kode Assembly di editor, menekan Load, lalu menjalankannya sekaligus dengan Run atau satu instruksi demi satu instruksi dengan Step. Di kanan, CPU State langsung menampilkan isi register utama dan alternatif, flag sampai ke tiap bitnya, serta jumlah siklus dan instruksi. Di bawah ada Execution Log yang mencatat setiap instruksi yang sudah dijalankan.

Jadi setiap satu instruksi dijalankan, mahasiswa bisa melihat apa yang berubah. Selain itu, di tab atas ada Memory Editor, Watch, dan Stack.`,

  `Fitur berikutnya AI Analyzer, yang bekerja dua tahap.

Tahap pertama Engine Linter Internal, yang berjalan langsung di browser tanpa internet. Contohnya di layar ini: programnya lupa mengurangi counter, sehingga linter langsung menandai infinite loop, memberi skor kesehatan kode, dan memberi saran perbaikan, misalnya memakai DJNZ.

Kalau mahasiswa masih bingung, barulah ia bisa menekan Deep Scan. Kode dikirim ke Gemini API, dan mahasiswa mendapat penjelasan dalam bahasa Indonesia: apa yang salah, mengapa, dan bagaimana memperbaikinya. Urutan ini sengaja saya buat supaya mahasiswa berpikir dulu, tidak langsung bertanya ke AI.`,

  `Fitur ketiga, tampilan di HP. Karena 70 persen mahasiswa tidak bisa berlatih di luar laboratorium, tampilannya saya buat responsif.

Di HP, panel dipisah menjadi Code, CPU, Memory, dan Log yang dipilih dari navigasi bawah, sementara tombol Load, Step, dan Run selalu terlihat. Simulator ini juga bisa dipasang seperti aplikasi lewat PWA, sehingga tetap bisa dipakai tanpa internet, kecuali untuk AI Deep Scan.`,

  `Jadi, inilah produk akhirnya: tampilan web, AI Analyzer, dan tampilan mobile dalam satu aplikasi, yang bisa dibuka di z80-simulation.web.app.

Perlu saya sampaikan, produk yang Bapak lihat ini sudah termasuk perbaikan dari tujuh saran validator dan pengguna. Dari ahli materi, flag diberi label bit b7 sampai b0 dan ditambah panduan input data di Memory Editor. Dari ahli media, muncul notifikasi kalau Run atau Step ditekan padahal program belum di-Load. Dari dosen pengampu, aturan penulisan kode disesuaikan dengan sintaks Z-80 yang diajarkan di kelas, dan menu Export diganti Save As. Dan dari mahasiswa, ditambahkan panduan ikon untuk tampilan Android, serta tombol di HP diberi label dan area sentuhnya diperbesar.`,

  `Pertanyaan kedua, layak atau tidak.

Ahli materi memberi 99,11 persen. Hanya satu butir yang belum penuh, soal perubahan flag, dan itu sudah saya perbaiki. Ahli media memberi 89,06 persen. Keduanya masuk kategori sangat layak.

Tapi ada satu batang kuning di sini, kemudahan penggunaan, 75 persen. Catatan ahli media, petunjuk penggunaannya belum muncul langsung di dalam aplikasi. Ini saya terima sebagai catatan penting, dan akan saya bahas bersama tanggapan pengguna.`,

  `Pertanyaan ketiga, tanggapan pengguna.

Dosen pengampu memberi 89,58 persen, dan yang mendapat nilai penuh adalah kebermanfaatannya untuk pembelajaran. Mahasiswa memberi 88,28 persen, dan yang paling tinggi justru kemandirian belajar, yang memang jadi tujuan awal saya.

Kalau dilihat per orang, 20 mahasiswa menilai sangat layak, 9 layak, dan 1 tidak layak. Kalau keempat sumber dirata-rata, hasilnya 91,51 persen.

Kalau penilaian keempat sumber ini dibandingkan pada fitur yang sama, ada tiga hal yang bisa saya bahas.

Pertama, soal visualisasi, semuanya sepakat bagus: ahli, dosen, dan mahasiswa. Ini temuan paling kuat, dan sejalan dengan Kerucut Pengalaman Edgar Dale tadi: konsep yang abstrak lebih mudah dipahami kalau bisa dilihat.

Kedua, soal alur penggunaan. Ahli media dan dosen memberi 75 persen, sementara mahasiswa sekitar 87 sampai 89 persen. Menurut saya, ahli menilai dari kacamata orang yang baru pertama kali membuka, sedangkan sebagian mahasiswa sudah memakai versi yang direvisi. Tapi arahnya sama: bagian inilah yang paling perlu diperjelas.

Ketiga, soal AI. Mahasiswa memberi 90,83 persen, dosen 75 persen. Mahasiswa merasakan manfaatnya langsung, kesalahan lebih cepat ditemukan. Dosen lebih hati-hati karena khawatir mahasiswa jadi bergantung. Kekhawatiran itu wajar, karena penelitian ini memang belum mengukur apakah mahasiswa jadi lebih paham; yang saya ukur baru tanggapan mereka.`,

  `Jadi, untuk menjawab tiga pertanyaan tadi. Simulator ini berhasil dikembangkan lewat lima tahap ADDIE, dengan tujuh perbaikan. Menurut ahli materi dan ahli media, simulator ini sangat layak. Dan dosen serta mahasiswa menanggapinya dengan sangat baik, terutama untuk belajar mandiri.

Sarannya saya ambil dari keterbatasan penelitian ini. Pertama, hasil belajar belum diukur, jadi perlu kuasi-eksperimen dengan pretest, posttest, dan kelompok pembanding. Kedua, datanya baru persepsi dari angket, jadi perlu dilengkapi observasi, log penggunaan, dan tugas debugging tanpa AI. Ketiga, ketepatan AI Deep Scan belum diuji, jadi perlu diuji dengan program yang kesalahannya sudah diketahui dan dinilai ahli materi. Keempat, pengguna baru dilibatkan setelah validasi ahli, jadi sebaiknya ada uji coba perorangan dan kelompok kecil lebih awal, dengan versi produk yang dibekukan.

Selain itu, instrumen sebaiknya memuat pernyataan positif dan negatif, kesepakatan antarpenilai dihitung misalnya dengan Aiken's V, dan riwayat responden menempuh mata kuliah ikut didata.`,

  `Itu yang bisa saya sampaikan. Terima kasih atas perhatiannya, Bapak`,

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
