export interface DailyMotivationItem {
  id: string;
  tag: string;
  quote: string;
  actionTip: string;
}

export const DAILY_CREATIVE_MOTIVATIONS: DailyMotivationItem[] = [
  {
    id: 'm1',
    tag: 'Eksekusi Aktif',
    quote: 'Karya besar selalu lahir dari 20 menit pertama yang langsung dieksekusi, bukan dari menunggu mood sempurna.',
    actionTip: 'Buka 1 proyek prioritas dan selesaikan rough cut atau sketsa awal dulu sebelum memoles detail kecil.',
  },
  {
    id: 'm2',
    tag: 'Solusi Visual',
    quote: 'Setiap revisi klien adalah petunjuk untuk membuat hasil akhir lebih tajam, bukan hambatan kreativitas.',
    actionTip: 'Rangkum catatan klien dalam 3 poin konkret lalu eksekusi berurutan agar cepat ACC sekali kirim.',
  },
  {
    id: 'm3',
    tag: 'Fokus Detail',
    quote: 'Tiga detik pertama menentukan apakah audiens berhenti menggulir atau terus menonton karya Anda.',
    actionTip: 'Tinjau ulang frame pembuka foto, video, atau desain hari ini: pastikan kontras, ritme, dan subjek langsung berbicara.',
  },
  {
    id: 'm4',
    tag: 'Ritme Studio',
    quote: 'Sistem yang rapi membebaskan pikiran kreatif Anda untuk fokus penuh pada rasa, cahaya, dan cerita.',
    actionTip: 'Sisihkan 5 menit merapikan folder raw footage dan preset agar pencarian bahan berikutnya lebih cepat.',
  },
  {
    id: 'm5',
    tag: 'Kepercayaan Klien',
    quote: 'Komunikasi progres yang proaktif memberi rasa tenang pada klien, bahkan sebelum file final terkirim.',
    actionTip: 'Kirim update singkat 1 kalimat ke klien proyek aktif hari ini agar mereka tahu karyanya sedang dikerjakan serius.',
  },
  {
    id: 'm6',
    tag: 'Bertumbuh Konsisten',
    quote: 'Satu eksperimen kecil pada warna, komposisi, atau transisi hari ini akan menaikkan standar studio bulan depan.',
    actionTip: 'Coba satu teknik grading atau layout baru di proyek hari ini, lalu simpan sebagai preset andalan studio.',
  },
  {
    id: 'm7',
    tag: 'Solutif & Tenang',
    quote: 'Saat ide terasa buntu, ubah sudut pandang: lihat masalah klien terlebih dahulu, solusi visualnya akan muncul sendiri.',
    actionTip: 'Tanyakan satu hal sebelum mendesain atau mengedit: emosi apa yang ingin dirasakan penonton setelah melihat karya ini?',
  },
  {
    id: 'm8',
    tag: 'Karya Bernilai',
    quote: 'Harga jasa Anda tumbuh sejalan dengan ketenangan, ketepatan waktu, dan kejelasan solusi yang Anda bawa.',
    actionTip: 'Pastikan setiap proyek selesai hari ini langsung dicek kelengkapan finalnya dan dicatat rapi di Invoice & Keuangan.',
  },
  {
    id: 'm9',
    tag: 'Energi Kreatif',
    quote: 'Mata yang segar menghasilkan grading lebih akurat dan komposisi lebih hidup dibanding bekerja tanpa jeda.',
    actionTip: 'Gunakan ritme fokus 50 menit kerja dan 10 menit istirahat mata sebelum melakukan pengecekan warna akhir.',
  },
  {
    id: 'm10',
    tag: 'Portofolio Hidup',
    quote: 'Setiap proyek klien yang tuntas adalah bukti kualitas terbaik untuk menarik proyek yang lebih besar berikutnya.',
    actionTip: 'Ambil 1 cuplikan atau frame terbaik dari pekerjaan minggu ini untuk disiapkan menjadi etalase karya Ruma Diary Studio.',
  },
  {
    id: 'm11',
    tag: 'Langkah Praktis',
    quote: 'Selesai dan terkirim dengan standar rapi jauh lebih berdampak daripada sempurna yang terus tertunda.',
    actionTip: 'Tetapkan jam kirim draft hari ini, kunci keputusan kreatif utama, lalu kirim preview tepat waktu.',
  },
  {
    id: 'm12',
    tag: 'Arus Kas Sehat',
    quote: 'Kreativitas yang berkelanjutan selalu ditopang pencatatan keuangan yang disiplin dan penagihan yang profesional.',
    actionTip: 'Luangkan 2 menit mengecek daftar invoice siap kirim dan pantau target pemasukan di Database Keuangan.',
  },
];

export function getTimeOfDayCreativePrompt(date = new Date()): {
  phaseLabel: string;
  guidance: string;
} {
  const hour = date.getHours();
  if (hour < 11) {
    return {
      phaseLabel: 'Fokus Pagi',
      guidance: 'Energi sedang puncak: prioritaskan konsep & pengerjaan proyek utama.',
    };
  }
  if (hour < 15) {
    return {
      phaseLabel: 'Momentum Siang',
      guidance: 'Jaga ritme eksekusi, kirim preview draft, dan jawab pesan klien.',
    };
  }
  if (hour < 18) {
    return {
      phaseLabel: 'Finishing Sore',
      guidance: 'Waktunya poles detail akhir, ekspor file, dan kirim tagihan selesai.',
    };
  }
  return {
    phaseLabel: 'Refleksi Malam',
    guidance: 'Kunci progres hari ini, catat target besok, lalu istirahat agar mata segar.',
  };
}

export function getDailyMotivationIndex(date = new Date()): number {
  const daySeed =
    date.getFullYear() * 366 + (date.getMonth() + 1) * 31 + date.getDate();
  return daySeed % DAILY_CREATIVE_MOTIVATIONS.length;
}
