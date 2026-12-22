import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  CheckCircle2,
  Circle,
  Search,
  BookOpen,
  Video,
  GraduationCap,
  UserCheck,
  Building2,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  QrCode,
  FileSpreadsheet,
  ClipboardCheck,
  ShieldCheck,
  Calendar,
  Award,
  Layers,
  Clock,
  Volume2,
  ListChecks,
  HelpCircle,
  MonitorPlay,
  FileText
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

type GuideRole = 'mahasiswa' | 'dosen' | 'tendik';
type GuideCategory =
  | 'Semua'
  | 'Akademik & OBE'
  | 'Presensi & Penilaian'
  | 'Tugas Akhir & Publikasi'
  | 'Mutu & Tata Kelola';

interface VideoChapter {
  id: string;
  title: string;
  durationSec: number;
  screenTitle: string;
  uiArea: string;
  actionButtonLabel: string;
  highlights: string[];
  transcript: string;
  proTip: string;
}

interface VideoTutorialModule {
  id: string;
  role: GuideRole;
  category: Exclude<GuideCategory, 'Semua'>;
  title: string;
  subtitle: string;
  totalDurationLabel: string;
  targetTab: string;
  targetTabLabel: string;
  iconKey: 'qr' | 'ai' | 'assessment' | 'thesis' | 'survey' | 'master' | 'calendar' | 'ppepp';
  chapters: VideoChapter[];
}

interface StepGuideCard {
  id: string;
  role: GuideRole;
  category: Exclude<GuideCategory, 'Semua'>;
  title: string;
  estimatedTime: string;
  targetTab: string;
  targetTabLabel: string;
  steps: string[];
  shortcutNote: string;
}

interface FaqItem {
  id: string;
  roles: GuideRole[];
  question: string;
  answer: string;
}

const CHECKLIST_STORAGE_KEY = 'simprodi_panduan_checklist_v1';

const ROLE_META: Record<
  GuideRole,
  { label: string; shortLabel: string; description: string; icon: React.ComponentType<{ className?: string }> }
> = {
  mahasiswa: {
    label: 'Mahasiswa S2',
    shortLabel: 'Mahasiswa',
    description: 'Panduan presensi QR, penyerahan tugas, bimbingan tesis, publikasi Sinta/HKI, serta pengisian EDOM & survei mutu.',
    icon: GraduationCap
  },
  dosen: {
    label: 'Dosen Pengampu',
    shortLabel: 'Dosen',
    description: 'Panduan presensi kelas & BAP digital, upload RPS dengan AI indikator CPL/CPMK, penilaian 6 komponen, dan bimbingan tesis.',
    icon: UserCheck
  },
  tendik: {
    label: 'Tendik / Admin TU',
    shortLabel: 'Tendik / Admin',
    description: 'Panduan master kurikulum & validasi akun, pengaturan jadwal kuliah/ujian, rekap TA, audit log, dan siklus PPEPP LAMDIK.',
    icon: Building2
  }
};

const CATEGORIES: GuideCategory[] = [
  'Semua',
  'Akademik & OBE',
  'Presensi & Penilaian',
  'Tugas Akhir & Publikasi',
  'Mutu & Tata Kelola'
];

const VIDEO_TUTORIALS: VideoTutorialModule[] = [
  // ================= MAHASISWA =================
  {
    id: 'mhs-presensi-qr',
    role: 'mahasiswa',
    category: 'Presensi & Penilaian',
    title: 'Presensi QR Dinamis & Cek Kehadiran Pertemuan',
    subtitle: 'Cara melakukan check-in kehadiran kelas tatap muka/daring dan memverifikasi rekap pertemuan P1–P16.',
    totalDurationLabel: '02:20',
    targetTab: 'presensi',
    targetTabLabel: 'Presensi Mata Kuliah Saya',
    iconKey: 'qr',
    chapters: [
      {
        id: 'mhs-qr-1',
        title: '1. Buka Menu Presensi & Pilih Mata Kuliah',
        durationSec: 12,
        screenTitle: 'Presensi Mata Kuliah Saya — Semester Aktif',
        uiArea: 'Sidebar -> Presensi Mata Kuliah Saya',
        actionButtonLabel: 'Pilih Mata Kuliah',
        highlights: [
          'Pastikan profil menunjukkan semester aktif Anda (Smt 1–4).',
          'Pilih kartu mata kuliah yang sedang berlangsung sesuai jadwal hari ini.'
        ],
        transcript:
          'Masuk ke menu Presensi Mata Kuliah Saya di panel kiri. Sistem otomatis menampilkan daftar mata kuliah pada semester berjalan beserta persentase kehadiran Anda saat ini.',
        proTip: 'Syarat minimum kehadiran untuk mengikuti UAS di Prodi S2 Dikdas adalah 75% dari total pertemuan.'
      },
      {
        id: 'mhs-qr-2',
        title: '2. Pindai / Masukkan Token QR dari Dosen',
        durationSec: 14,
        screenTitle: 'Panel Check-In QR Dinamis Kelas',
        uiArea: 'Banner Presensi Aktif -> Input Token QR',
        actionButtonLabel: 'Validasi Kehadiran QR',
        highlights: [
          'Token QR berganti berkala mengikuti sesi yang dibuka dosen pengampu.',
          'Masukkan kode sesi atau klik tombol Scan QR saat kelas aktif.'
        ],
        transcript:
          'Ketika dosen membuka sesi QR di layar kelas, masukkan kode verifikasi atau pindai QR. Tekan Validasi Kehadiran agar status pertemuan langsung tercatat Hadir.',
        proTip: 'Jika mengalami kendala jaringan saat kelas berlangsung, segera hubungi dosen agar dicatat manual sebelum BAP dikunci.'
      },
      {
        id: 'mhs-qr-3',
        title: '3. Verifikasi Notifikasi Toast & Riwayat P1–P16',
        durationSec: 12,
        screenTitle: 'Matriks Kehadiran Pertemuan P1–P16',
        uiArea: 'Tabel Riwayat Pertemuan P1–P16',
        actionButtonLabel: 'Cek Status Hadir',
        highlights: [
          'Notifikasi toast hijau menandakan data presensi tersimpan.',
          'Kolom pertemuan berubah menjadi Hadir lengkap dengan stempel waktu.'
        ],
        transcript:
          'Setelah tersimpan, notifikasi konfirmasi muncul di pojok layar dan status pertemuan pada matriks P1 hingga P16 langsung diperbarui secara real-time.',
        proTip: 'Periksa kembali rekap kehadiran Anda di akhir pekan untuk memastikan tidak ada pertemuan yang tertinggal.'
      }
    ]
  },
  {
    id: 'mhs-tugas-obe',
    role: 'mahasiswa',
    category: 'Akademik & OBE',
    title: 'Unggah Tugas Mata Kuliah & Pantau Capaian CPL/CPMK',
    subtitle: 'Alur pengumpulan berkas tugas terstruktur, UTS/UAS, dan melihat ketercapaian CPMK per mata kuliah.',
    totalDurationLabel: '02:45',
    targetTab: 'penilaian',
    targetTabLabel: 'Penyerahan & Penilaian Tugas',
    iconKey: 'assessment',
    chapters: [
      {
        id: 'mhs-obe-1',
        title: '1. Cek Daftar Tugas & Indikator Pertemuan RPS',
        durationSec: 12,
        screenTitle: 'Penyerahan Tugas & Penilaian OBE',
        uiArea: 'Panel Daftar Tugas Aktif -> Detail CPMK',
        actionButtonLabel: 'Lihat Instruksi Tugas',
        highlights: [
          'Setiap tugas terhubung ke kode CPMK dan pertemuan RPS dosen.',
          'Periksa batas waktu unggah dan format file yang diizinkan (PDF/DOCX).'
        ],
        transcript:
          'Di menu Penyerahan & Penilaian Tugas, Anda dapat melihat setiap tagihan tugas dari dosen beserta keterkaitannya dengan CPMK dan indikator pertemuan pada RPS.',
        proTip: 'Baca rubrik dan indikator CPMK sebelum mengunggah dokumen agar fokus analisis sesuai capaian pembelajaran.'
      },
      {
        id: 'mhs-obe-2',
        title: '2. Unggah Berkas atau Tautan Dokumen Tugas',
        durationSec: 14,
        screenTitle: 'Form Unggah Tugas Mahasiswa',
        uiArea: 'Form Upload Berkas -> Kirim Tugas',
        actionButtonLabel: 'Kirim Berkas Tugas',
        highlights: [
          'Lampirkan tautan repositori/drive atau pilih file laporan tugas.',
          'Tambahkan catatan singkat untuk dosen pengampu bila diperlukan.'
        ],
        transcript:
          'Pilih tugas yang dituju, unggah berkas atau tempelkan tautan dokumen resmi Anda, lalu tekan Kirim Tugas. Waktu unggah akan terekam sebagai bukti ketepatan waktu.',
        proTip: 'Gunakan penamaan file standar seperti NIM_Nama_TugasP4.pdf agar mudah diverifikasi dosen.'
      },
      {
        id: 'mhs-obe-3',
        title: '3. Pantau Nilai Komponen & Indeks Mutu Huruf',
        durationSec: 12,
        screenTitle: 'Rapor Capaian Nilai 6 Komponen RPS',
        uiArea: 'Ringkasan Nilai Akhir & Ketercapaian CPMK',
        actionButtonLabel: 'Lihat Transkrip MK',
        highlights: [
          'Bobot komponen mengikuti RPS dosen pengampu (Tugas, Kehadiran, Praktik, UTS, UAS).',
          'Nilai akhir dikonversi otomatis ke mutu (A, A-, B+, dst.).'
        ],
        transcript:
          'Begitu dosen menginput nilai komponen, sistem menghitung nilai akhir sesuai bobot RPS yang berlaku dan menampilkan skor ketercapaian CPMK Anda.',
        proTip: 'Komponen RPS dapat berbeda antar mata kuliah sesuai karakteristik tugas dan praktikum dari dosen.'
      }
    ]
  },
  {
    id: 'mhs-tesis-jurnal',
    role: 'mahasiswa',
    category: 'Tugas Akhir & Publikasi',
    title: 'Logbook Bimbingan, Milestone Tesis & Jurnal Akademik',
    subtitle: 'Mendokumentasikan konsultasi pembimbing, melacak progres sidang, dan mengelola naskah artikel Sinta/HKI.',
    totalDurationLabel: '03:10',
    targetTab: 'milestone-tesis',
    targetTabLabel: 'Tracking Milestone Tesis',
    iconKey: 'thesis',
    chapters: [
      {
        id: 'mhs-tes-1',
        title: '1. Catat Logbook Bimbingan Tesis Secara Rutin',
        durationSec: 13,
        screenTitle: 'Logbook Bimbingan Tesis Digital',
        uiArea: 'Menu Logbook Bimbingan -> Tambah Catatan',
        actionButtonLabel: 'Simpan Logbook Bimbingan',
        highlights: [
          'Catat tanggal konsultasi, pembimbing (Pembimbing 1/2), dan ringkasan revisi.',
          'Tunggu status persetujuan (ACC) digital dari dosen pembimbing.'
        ],
        transcript:
          'Buka menu Logbook Bimbingan Tesis setiap selesai berkonsultasi. Catat pokok bahasan dan arahan revisi agar pembimbing dapat memvalidasi kemajuan bimbingan Anda.',
        proTip: 'Minimal logbook bimbingan yang tervalidasi menjadi syarat pengajuan seminar proposal dan ujian tesis.'
      },
      {
        id: 'mhs-tes-2',
        title: '2. Pantau Milestone & Unggah Berkas di Repositori',
        durationSec: 13,
        screenTitle: 'Tracking Milestone Tesis & Repositori Berkas',
        uiArea: 'Timeline Milestone -> Repositori Berkas Tesis & LoA',
        actionButtonLabel: 'Unggah Berkas Syarat',
        highlights: [
          'Pantau tahapan: Pengajuan Judul, Sempro, Seminar Hasil, dan Sidang Akhir.',
          'Unggah naskah tesis, cek turnitin, dan LoA di Repositori Berkas.'
        ],
        transcript:
          'Menu Tracking Milestone menunjukkan posisi tahapan tugas akhir Anda saat ini, sementara Repositori Berkas menjadi tempat penyimpanan resmi naskah serta Letter of Acceptance.',
        proTip: 'Pastikan seluruh dokumen prasyarat berstatus Terverifikasi sebelum mendaftar slot jadwal sidang.'
      },
      {
        id: 'mhs-tes-3',
        title: '3. Ajukan Review Artikel di Jurnal Akademik & Klaim HKI',
        durationSec: 12,
        screenTitle: 'Alur Naskah Jurnal Akademik & Publikasi Sinta',
        uiArea: 'Menu Jurnal Akademik & Publikasi Sinta/HKI',
        actionButtonLabel: 'Ajukan Review Pembimbing',
        highlights: [
          'Kirim draf artikel untuk ditelaah pembimbing sebelum submit ke jurnal.',
          'Catat bukti terbit Sinta atau sertifikat HKI untuk akreditasi prodi.'
        ],
        transcript:
          'Jika menempuh jalur publikasi atau memenuhi syarat luaran tesis, ajukan telaah naskah lewat Jurnal Akademik dan catatkan publikasi Sinta atau HKI yang telah terbit.',
        proTip: 'Publikasi mahasiswa yang tervalidasi oleh Kaprodi otomatis berkontribusi pada data dukung akreditasi LAMDIK.'
      }
    ]
  },
  {
    id: 'mhs-survei-edom',
    role: 'mahasiswa',
    category: 'Mutu & Tata Kelola',
    title: 'Pengisian Kuesioner EDOM, Visi Keilmuan & Survei Pelayanan',
    subtitle: 'Cara berpartisipasi dalam evaluasi pembelajaran dosen dan survei kepuasan layanan akademik program studi.',
    totalDurationLabel: '02:05',
    targetTab: 'edom-mahasiswa',
    targetTabLabel: 'Kuesioner EDOM Dosen',
    iconKey: 'survey',
    chapters: [
      {
        id: 'mhs-sur-1',
        title: '1. Lengkapi EDOM untuk Setiap Mata Kuliah',
        durationSec: 12,
        screenTitle: 'Evaluasi Dosen Oleh Mahasiswa (EDOM)',
        uiArea: 'Menu Kuesioner EDOM Dosen',
        actionButtonLabel: 'Mulai Evaluasi MK',
        highlights: [
          'Badge kuning menunjukkan jumlah mata kuliah yang belum dinilai.',
          'Nilai aspek pedagogik, profesional, kepribadian, dan sosial secara objektif.'
        ],
        transcript:
          'Pilih menu Kuesioner EDOM Dosen dan evaluasi setiap mata kuliah yang Anda tempuh pada periode berjalan. Penilaian mahasiswa bersifat konstruktif untuk peningkatan mutu kuliah.',
        proTip: 'Pastikan seluruh mata kuliah berstatus Selesai sebelum akhir masa ujian semester.'
      },
      {
        id: 'mhs-sur-2',
        title: '2. Isi Survei Pemahaman Visi & Pelayanan Akademik',
        durationSec: 14,
        screenTitle: 'Instrumen Survei Kepuasan & Visi Keilmuan',
        uiArea: 'Menu Survei Pelayanan & Visi -> Form Skala Likert',
        actionButtonLabel: 'Kirim Jawaban Survei',
        highlights: [
          'Meliputi kepuasan layanan tata usaha, sarana prasarana, bimbingan, dan visi keilmuan.',
          'Berikan masukan tertulis pada kolom saran untuk ditindaklanjuti dalam RTM.'
        ],
        transcript:
          'Selanjutnya buka Survei Pelayanan & Visi. Jawab seluruh butir pernyataan sesuai pengalaman layanan Anda di Pascasarjana dan sertakan saran perbaikan yang konkret.',
        proTip: 'Hasil survei Anda masuk langsung ke rekap GPMF dan Kaprodi untuk ditindaklanjuti dalam Rapat Tinjauan Manajemen (RTM).'
      }
    ]
  },

  // ================= DOSEN =================
  {
    id: 'dos-presensi-bap',
    role: 'dosen',
    category: 'Presensi & Penilaian',
    title: 'Membuka Presensi QR Dinamis & Validasi BAP Digital',
    subtitle: 'Alur pelaksanaan perkuliahan pertemuan 1–16 mulai dari pembukaan QR kelas hingga pengesahan Berita Acara Perkuliahan.',
    totalDurationLabel: '02:35',
    targetTab: 'presensi',
    targetTabLabel: 'Presensi Kelas & BAP',
    iconKey: 'qr',
    chapters: [
      {
        id: 'dos-qr-1',
        title: '1. Pilih Mata Kuliah & Pertemuan ke-N',
        durationSec: 12,
        screenTitle: 'Presensi Kelas & BAP Digital Dosen',
        uiArea: 'Sidebar -> Presensi Kelas & BAP',
        actionButtonLabel: 'Buka Sesi Pertemuan',
        highlights: [
          'Sistem menyaring mata kuliah yang Anda ampu sebagai Koordinator atau Tim.',
          'Pilih nomor pertemuan (P1–P16) sesuai kalender perkuliahan.'
        ],
        transcript:
          'Pada menu Presensi Kelas & BAP, pilih mata kuliah yang Anda ampu lalu tentukan pertemuan ke berapa yang sedang dilaksanakan hari ini.',
        proTip: 'Topik perkuliahan pada BAP akan otomatis merujuk pada indikator pertemuan RPS jika sudah dianalisis.'
      },
      {
        id: 'dos-qr-2',
        title: '2. Tampilkan QR Dinamis untuk Check-In Mahasiswa',
        durationSec: 14,
        screenTitle: 'Modal QR Dinamis Kelas (Aktif Real-Time)',
        uiArea: 'Tombol Buka QR Dinamis -> Layar Proyektor/Zoom',
        actionButtonLabel: 'Aktifkan QR Kelas',
        highlights: [
          'Mahasiswa memindai QR atau memasukkan kode token sesi aktif.',
          'Daftar kehadiran mahasiswa ter-update langsung tanpa input manual satu per satu.'
        ],
        transcript:
          'Klik Buka QR Dinamis agar mahasiswa dapat melakukan presensi mandiri. Anda tetap dapat menyesuaikan status Hadir, Izin, Sakit, atau Alpa secara manual bila diperlukan.',
        proTip: 'Gunakan fitur Share Screen saat perkuliahan daring agar mahasiswa dapat melihat kode sesi dengan jelas.'
      },
      {
        id: 'dos-qr-3',
        title: '3. Lengkapi Materi Ajar & Tanda Tangani BAP Digital',
        durationSec: 12,
        screenTitle: 'Berita Acara Perkuliahan (BAP) & Pengesahan',
        uiArea: 'Form Ringkasan Materi -> Simpan & Ajukan BAP',
        actionButtonLabel: 'Simpan BAP Pertemuan',
        highlights: [
          'Isi pokok bahasan, metode pembelajaran, dan jumlah hadir.',
          'BAP diteruskan untuk diverifikasi perwakilan mahasiswa dan Kaprodi.'
        ],
        transcript:
          'Setelah kelas selesai, lengkapi catatan materi pada form BAP Digital dan simpan. Dokumen BAP ini menjadi bukti pelaksanaan mutu untuk siklus PPEPP.',
        proTip: 'BAP yang tervalidasi Kaprodi terhitung langsung dalam laporan bulanan kinerja dosen.'
      }
    ]
  },
  {
    id: 'dos-rps-ai',
    role: 'dosen',
    category: 'Akademik & OBE',
    title: 'Unggah RPS & Analisis AI Indikator CPL/CPMK (P1–P16)',
    subtitle: 'Memanfaatkan fitur AI pada RPS dosen untuk memetakan indikator CPMK & CPL tiap pertemuan sekaligus mengatur bobot penilaian.',
    totalDurationLabel: '03:15',
    targetTab: 'penilaian',
    targetTabLabel: 'Penilaian Tugas & Ujian MK',
    iconKey: 'ai',
    chapters: [
      {
        id: 'dos-ai-1',
        title: '1. Buka Tab Indikator CPL/CPMK & AI RPS',
        durationSec: 12,
        screenTitle: 'Panel RPS & Pemetaan AI CPL/CPMK',
        uiArea: 'Penilaian Tugas & Ujian MK -> Tab Indikator CPL/CPMK (AI RPS)',
        actionButtonLabel: 'Buka Panel AI RPS',
        highlights: [
          'Tersedia juga langsung dari modal Unggah RPS di Dasbor Dosen.',
          'Menampilkan mata kuliah aktif beserta daftar CPMK dan CPL terkait.'
        ],
        transcript:
          'Buka menu Penilaian Tugas & Ujian MK lalu pilih tab Indikator CPL/CPMK & AI RPS, atau klik Simpan & Analisis AI saat mengunggah file RPS di Dasbor Dosen.',
        proTip: 'Pastikan nama dosen pengampu dan daftar CPMK mata kuliah sudah sesuai sebelum menjalankan analisis.'
      },
      {
        id: 'dos-ai-2',
        title: '2. Unggah Berkas RPS / Tempel Teks Silabus & Jalankan AI',
        durationSec: 15,
        screenTitle: 'Ekstraksi Otomatis Indikator Pertemuan P1–P16',
        uiArea: 'Area Upload Dokumen RPS -> Tombol Analisis RPS dengan AI',
        actionButtonLabel: 'Analisis RPS dengan AI',
        highlights: [
          'Mendukung unggah file teks/dokumen RPS maupun tempel uraian pertemuan.',
          'AI membaca struktur RPS dosen dan menyusun indikator P1–P16 serta bobot CPMK.'
        ],
        transcript:
          'Unggah dokumen RPS atau tempelkan ringkasan Rencana Pembelajaran Semester Anda, lalu tekan Analisis RPS dengan AI. Dalam beberapa detik AI menyusun indikator pengukuran untuk seluruh 16 pertemuan.',
        proTip: 'AI otomatis memetakan minggu UTS (pertemuan 8) dan UAS (pertemuan 16) sesuai kaidah kurikulum OBE.'
      },
      {
        id: 'dos-ai-3',
        title: '3. Review Indikator, Atur Bobot 6 Komponen & Simpan',
        durationSec: 13,
        screenTitle: 'Editor Matriks P1–P16 & Penyeimbang Bobot RPS',
        uiArea: 'Tabel Editor P1–P16 -> Simpan Konfigurasi RPS',
        actionButtonLabel: 'Simpan Indikator & Bobot RPS',
        highlights: [
          'Sesuaikan teks indikator, CPMK terukur, CPL terkait, dan metode asesmen per pertemuan.',
          'Pastikan total bobot 6 komponen penilaian berjumlah tepat 100% lalu klik Simpan.'
        ],
        transcript:
          'Periksa kembali hasil pemetaan AI pada tabel P1 hingga P16. Anda bebas menyunting indikator atau bobot komponen hingga berjumlah 100%, kemudian klik Simpan agar langsung dipakai pada kalkulasi nilai kelas.',
        proTip: 'Semua perhitungan CPMK, transkrip, dan Portofolio PDF akan otomatis mengikuti konfigurasi RPS yang baru disimpan.'
      }
    ]
  },
  {
    id: 'dos-nilai-portofolio',
    role: 'dosen',
    category: 'Presensi & Penilaian',
    title: 'Input Nilai 6 Komponen RPS & Cetak Portofolio CPL/CPMK',
    subtitle: 'Menilai tugas, partisipasi, praktikum, UTS, dan UAS mahasiswa serta mengekspor Formulir Nilai & Portofolio OBE resmi.',
    totalDurationLabel: '02:40',
    targetTab: 'penilaian',
    targetTabLabel: 'Penilaian Tugas & Ujian MK',
    iconKey: 'assessment',
    chapters: [
      {
        id: 'dos-nil-1',
        title: '1. Input Nilai Mahasiswa Per Komponen atau Per Pertemuan',
        durationSec: 13,
        screenTitle: 'Matriks Penilaian Mahasiswa Sesuai Bobot RPS',
        uiArea: 'Tab Penilaian Per Mahasiswa / Rekap Tugas',
        actionButtonLabel: 'Simpan Nilai Mahasiswa',
        highlights: [
          'Komponen penilaian menyesuaikan bobot RPS masing-masing dosen.',
          'Sistem langsung menghitung Nilai Akhir (0–100), Mutu (0.00–4.00), dan Predikat Huruf.'
        ],
        transcript:
          'Pada tab Penilaian Per Mahasiswa, masukkan skor komponen Tugas, Kehadiran, Praktik, UTS, dan UAS. Kalkulasi nilai akhir serta capaian CPMK diperbarui seketika mengikuti bobot RPS mata kuliah.',
        proTip: 'Anda juga bisa memeriksa dan memberi nilai langsung dari tab Berkas Tugas yang diunggah mahasiswa.'
      },
      {
        id: 'dos-nil-2',
        title: '2. Pantau Grafik Ketercapaian CPMK & CPL Kelas',
        durationSec: 12,
        screenTitle: 'Grafik Evaluasi Ketercapaian CPMK & CPL',
        uiArea: 'Kartu Ringkasan CPMK & CPL Kelas',
        actionButtonLabel: 'Audit Sebaran CPMK',
        highlights: [
          'Menampilkan rata-rata skor tiap CPMK dan tingkat kelulusan (ambang >= 70).',
          'Memudahkan identifikasi indikator pertemuan yang perlu penguatan.'
        ],
        transcript:
          'Sistem merangkum performa kelas untuk setiap CPMK dan CPL terkait berdasarkan pemetaan RPS dosen pengampu, membantu Anda menyiapkan evaluasi pembelajaran akhir semester.',
        proTip: 'Gunakan hasil evaluasi ketercapaian CPMK sebagai bahan masukan siklus Pengendalian & Peningkatan mutu.'
      },
      {
        id: 'dos-nil-3',
        title: '3. Ekspor CSV, Formulir Nilai Resmi & Portofolio RPS',
        durationSec: 13,
        screenTitle: 'Ekspor Resmi Nilai Akhir & Portofolio OBE',
        uiArea: 'Toolbar Ekspor CSV / Cetak Formulir Nilai / Cetak Portofolio',
        actionButtonLabel: 'Cetak Portofolio CPL/RPS',
        highlights: [
          'Ekspor CSV berisi daftar nilai lengkap seluruh mahasiswa dan bobot RPS.',
          'PDF Portofolio memuat matriks indikator P1–P16, pemetaan CPMK-CPL, dan tanda tangan.'
        ],
        transcript:
          'Klik tombol Ekspor CSV atau Cetak Portofolio CPL/RPS untuk mengunduh dokumen resmi pengesahan nilai sekaligus portofolio perkuliahan berbasis OBE.',
        proTip: 'Dokumen Portofolio CPL/RPS sudah mencantumkan nama dosen pengampu aktif secara dinamis.'
      }
    ]
  },
  {
    id: 'dos-bimbingan-luaran',
    role: 'dosen',
    category: 'Tugas Akhir & Publikasi',
    title: 'Validasi Logbook Bimbingan, Review Jurnal & Luaran HKI',
    subtitle: 'Menyetujui catatan bimbingan mahasiswa, menelaah artikel ilmiah, dan mencatat kinerja Penelitian/PKM dosen.',
    totalDurationLabel: '02:30',
    targetTab: 'logbook-tesis',
    targetTabLabel: 'Bimbingan & Logbook Tesis',
    iconKey: 'thesis',
    chapters: [
      {
        id: 'dos-bim-1',
        title: '1. Verifikasi Logbook Bimbingan & Penilaian Sidang TA',
        durationSec: 13,
        screenTitle: 'Panel Bimbingan Mahasiswa & Penguji Tesis',
        uiArea: 'Menu Bimbingan & Logbook Tesis / Penilaian TA',
        actionButtonLabel: 'ACC Logbook Bimbingan',
        highlights: [
          'Tinjau catatan revisi yang dikirim mahasiswa bimbingan Anda.',
          'Berikan komentar tindak lanjut dan ubah status menjadi Disetujui.'
        ],
        transcript:
          'Melalui menu Bimbingan & Logbook Tesis, dosen pembimbing dapat meninjau histori konsultasi mahasiswa dan memberikan persetujuan digital maupun catatan perbaikan naskah.',
        proTip: 'Saat bertugas sebagai penguji sidang, gunakan menu Penilaian TA & Penguji untuk mengisi rubrik nilai sidang.'
      },
      {
        id: 'dos-bim-2',
        title: '2. Review Naskah Jurnal Akademik & Catat Luaran Dosen',
        durationSec: 13,
        screenTitle: 'Telaah Jurnal Akademik & Portofolio Penelitian/PKM',
        uiArea: 'Menu Jurnal Akademik & Penelitian, PKM & HKI',
        actionButtonLabel: 'Catat Luaran Dosen',
        highlights: [
          'Setujui atau beri catatan revisi pada draf artikel mahasiswa di Jurnal Akademik.',
          'Tambahkan data publikasi, PKM, dan sertifikat HKI/Paten untuk akreditasi prodi.'
        ],
        transcript:
          'Buka menu Jurnal Akademik untuk menelaah artikel bimbingan, serta manfaatkan menu Penelitian, PKM & HKI untuk mengarsipkan luaran tridharma Anda sebagai data dukung akreditasi LAMDIK.',
        proTip: 'Setiap luaran dosen yang ditambahkan akan otomatis masuk antrean verifikasi Kaprodi.'
      }
    ]
  },

  // ================= TENDIK / ADMIN TU =================
  {
    id: 'tnd-master-validasi',
    role: 'tendik',
    category: 'Akademik & OBE',
    title: 'Master Kurikulum, Validasi Akun & Manajemen Angkatan',
    subtitle: 'Mengelola data master mata kuliah, memvalidasi pendaftaran akun mahasiswa/dosen baru, dan mengatur data angkatan.',
    totalDurationLabel: '02:50',
    targetTab: 'master-data',
    targetTabLabel: 'Master Kurikulum & User',
    iconKey: 'master',
    chapters: [
      {
        id: 'tnd-mst-1',
        title: '1. Validasi Akun Pengguna Baru di Master User',
        durationSec: 13,
        screenTitle: 'Manajemen Akun & Validasi Pendaftar Baru',
        uiArea: 'Master Kurikulum & User -> Tab Akun & Validasi',
        actionButtonLabel: 'Setujui Akun Pengguna',
        highlights: [
          'Periksa akun yang berstatus Menunggu Validasi pada badge notifikasi.',
          'Cocokkan NIM/NIDN serta peran sebelum mengaktifkan akses login.'
        ],
        transcript:
          'Pada menu Master Kurikulum & User, buka tab validasi akun untuk meninjau pendaftar baru. Pastikan kesesuaian identitas sebelum menekan tombol Setujui Akun.',
        proTip: 'Pengguna baru yang baru diaktifkan akan diminta mengganti kata sandi default saat login pertama kali.'
      },
      {
        id: 'tnd-mst-2',
        title: '2. Kelola Dokumen Kurikulum & Data Mahasiswa/Dosen',
        durationSec: 13,
        screenTitle: 'Repositori Dokumen Kurikulum OBE & Angkatan',
        uiArea: 'Master Kurikulum & Kelola Mahasiswa & Dosen',
        actionButtonLabel: 'Tambah / Sinkron Data',
        highlights: [
          'Unggah dokumen SK Kurikulum, pedoman akademik, dan template RPS resmi.',
          'Perbarui status aktif, cuti, atau lulus mahasiswa per angkatan.'
        ],
        transcript:
          'Gunakan menu Kelola Mahasiswa & Dosen untuk memperbarui biodata mahasiswa per angkatan serta memastikan kelengkapan NIDN dan jabatan fungsional dosen.',
        proTip: 'Data master yang rapi memastikan grafik statistik kelulusan dan beban bimbingan selalu akurat.'
      }
    ]
  },
  {
    id: 'tnd-jadwal-ruang',
    role: 'tendik',
    category: 'Akademik & OBE',
    title: 'Pengaturan Jadwal Kuliah, Ruang & Kalender Akademik',
    subtitle: 'Mengatur slot hari, jam, ruang tatap muka atau tautan kelas daring tanpa bentrok jadwal antar semester.',
    totalDurationLabel: '02:15',
    targetTab: 'jadwal',
    targetTabLabel: 'Pengaturan Jadwal Kuliah & Ujian',
    iconKey: 'calendar',
    chapters: [
      {
        id: 'tnd-jdw-1',
        title: '1. Atur Slot Jadwal Mata Kuliah & Ruang Perkuliahan',
        durationSec: 13,
        screenTitle: 'Pengaturan Jadwal Kuliah & Ruang Pascasarjana',
        uiArea: 'Menu Pengaturan Jadwal Kuliah & Ujian',
        actionButtonLabel: 'Simpan Perubahan Jadwal',
        highlights: [
          'Pilih hari, jam mulai-selesai, ruang gedung, dan mode luring/daring.',
          'Perubahan jadwal langsung tersinkron ke kalender dosen dan mahasiswa.'
        ],
        transcript:
          'Masuk ke menu Pengaturan Jadwal Kuliah & Ujian untuk menyusun jadwal perkuliahan tiap semester. Sistem otomatis menyebarkan pembaruan jadwal ke seluruh akun terkait.',
        proTip: 'Periksa ketersediaan ruang sebelum menetapkan jadwal paralel pada hari Jumat dan Sabtu.'
      },
      {
        id: 'tnd-jdw-2',
        title: '2. Sinkronisasi Jadwal Ujian & Kalender Eksternal',
        durationSec: 12,
        screenTitle: 'Ekspor Kalender Akademik (.ICS) & Jadwal Ujian',
        uiArea: 'Panel Ekspor Kalender & Pengaturan Ujian',
        actionButtonLabel: 'Terbitkan Jadwal Resmi',
        highlights: [
          'Dukung pencetakan jadwal resmi untuk papan pengumuman dan mahasiswa.',
          'Mendukung pengingat jadwal ujian tengah/akhir semester.'
        ],
        transcript:
          'Setelah seluruh jadwal tervalidasi, Anda dapat menerbitkan jadwal perkuliahan maupun ujian serta mengunduh format kalender untuk dibagikan ke sivitas akademika.',
        proTip: 'Koordinasikan jadwal sidang tesis bersama Kaprodi agar tidak berbenturan dengan jadwal perkuliahan reguler.'
      }
    ]
  },
  {
    id: 'tnd-hasil-audit',
    role: 'tendik',
    category: 'Tugas Akhir & Publikasi',
    title: 'Rekap Hasil Penilaian TA & Audit Log Tata Kelola',
    subtitle: 'Memantau yudisium nilai tugas akhir mahasiswa serta menelusuri jejak aktivitas sistem pada Audit Log.',
    totalDurationLabel: '02:20',
    targetTab: 'hasil-penilaian',
    targetTabLabel: 'Hasil Penilaian TA & Diseminasi',
    iconKey: 'assessment',
    chapters: [
      {
        id: 'tnd-hsl-1',
        title: '1. Pantau Rekap Hasil Penilaian Tugas Akhir & Diseminasi',
        durationSec: 13,
        screenTitle: 'Rekap Yudisium & Diseminasi Tugas Akhir',
        uiArea: 'Menu Hasil Penilaian TA & Diseminasi',
        actionButtonLabel: 'Unduh Rekap Nilai TA',
        highlights: [
          'Menampilkan nilai gabungan pembimbing dan penguji sidang tesis/artikel.',
          'Memudahkan penyiapan surat keterangan lulus dan arsip akademik.'
        ],
        transcript:
          'Di menu Hasil Penilaian TA & Diseminasi, staf TU dapat melihat rekap nilai ujian tesis maupun jalur rekognisi artikel yang telah disahkan tim penguji.',
        proTip: 'Pastikan status revisi pascasidang telah tuntas sebelum menerbitkan berkas yudisium.'
      },
      {
        id: 'tnd-hsl-2',
        title: '2. Telusuri Aktivitas Sistem di Audit Log Tata Kelola',
        durationSec: 12,
        screenTitle: 'Audit Log Tata Kelola Sistem SIMPRODI',
        uiArea: 'Menu Audit Log Tata Kelola',
        actionButtonLabel: 'Filter Log Aktivitas',
        highlights: [
          'Mencatat perubahan data master, validasi akun, persetujuan BAP, dan sinkronisasi.',
          'Mendukung akuntabilitas tata kelola SPMI dan audit internal.'
        ],
        transcript:
          'Gunakan menu Audit Log Tata Kelola untuk meninjau riwayat aksi penting seluruh pengguna di dalam sistem berdasarkan peran, tanggal, dan jenis modul.',
        proTip: 'Audit log berguna saat evaluasi akhir semester atau pemeriksaan dokumen oleh tim asesor.'
      }
    ]
  },
  {
    id: 'tnd-mutu-ppepp',
    role: 'tendik',
    category: 'Mutu & Tata Kelola',
    title: 'Survei Tendik, Akreditasi Buku 4 & Ekspor Siklus PPEPP',
    subtitle: 'Mengisi survei layanan tenaga kependidikan serta mengelola dan mengekspor dokumen SPMI pada 5 tahap siklus PPEPP.',
    totalDurationLabel: '03:00',
    targetTab: 'survei-mutu-tendik',
    targetTabLabel: 'Survei Mutu (Tendik)',
    iconKey: 'ppepp',
    chapters: [
      {
        id: 'tnd-ppp-1',
        title: '1. Isi Survei Mutu Layanan Tenaga Kependidikan',
        durationSec: 12,
        screenTitle: 'Survei Kepuasan & Pemahaman Visi (Tendik)',
        uiArea: 'Menu Survei Mutu (Tendik)',
        actionButtonLabel: 'Kirim Survei Tendik',
        highlights: [
          'Mengukur kepuasan tendik terhadap sarana kerja, sistem informasi, dan tata kelola.',
          'Mengukur tingkat pemahaman terhadap visi keilmuan Prodi S2 Dikdas.'
        ],
        transcript:
          'Tenaga kependidikan wajib mengisi Survei Mutu (Tendik) secara berkala sebagai umpan balik resmi peningkatan dukungan layanan administrasi Pascasarjana.',
        proTip: 'Data partisipasi tendik direkap langsung pada dasbor GPMF untuk dianalisis bersama hasil EDOM dan survei dosen.'
      },
      {
        id: 'tnd-ppp-2',
        title: '2. Kelola Arsip Akreditasi Buku 4 & Siklus PPEPP Lengkap',
        durationSec: 15,
        screenTitle: 'Pengelolaan Mutu Siklus PPEPP (Penetapan–Peningkatan)',
        uiArea: 'Akreditasi Buku 4 LAMDIK / Modul Survei Mutu -> Tab PPEPP & RTL',
        actionButtonLabel: 'Ekspor Paket Lengkap PPEPP',
        highlights: [
          'Tahapan lengkap: Penetapan, Pelaksanaan, Evaluasi, Pengendalian, dan Peningkatan.',
          'Mendukung tambah/edit dokumen per tahap serta ekspor PDF dan CSV per tahap maupun paket lengkap.'
        ],
        transcript:
          'Untuk kebutuhan akreditasi LAMDIK, seluruh dokumen standar SPMI dapat dikelola berdasarkan 5 tahap PPEPP dan diekspor sekaligus ke format PDF atau CSV resmi oleh tim pengelola mutu dan tata usaha.',
        proTip: 'Gunakan tombol Ekspor Paket Lengkap PPEPP untuk mengunduh bundel dokumen siap arsip dalam sekali klik.'
      }
    ]
  }
];

const STEP_GUIDES: StepGuideCard[] = [
  // Mahasiswa
  {
    id: 'step-mhs-1',
    role: 'mahasiswa',
    category: 'Presensi & Penilaian',
    title: 'Checklist Perkuliahan Mingguan Mahasiswa',
    estimatedTime: '3 Menit / Pertemuan',
    targetTab: 'presensi',
    targetTabLabel: 'Presensi Mata Kuliah Saya',
    steps: [
      'Cek jadwal mata kuliah hari ini beserta ruang/tautan kelas di Dasbor Mahasiswa.',
      'Lakukan check-in QR dinamis saat sesi kelas dibuka oleh dosen pengampu.',
      'Periksa tab Penyerahan & Penilaian Tugas untuk melihat tenggat tugas dan indikator CPMK.',
      'Unggah berkas tugas sebelum batas waktu agar nilai komponen tercatat tepat waktu.'
    ],
    shortcutNote: 'Pantau persentase kehadiran minimal 75% di setiap mata kuliah sebelum pekan UAS.'
  },
  {
    id: 'step-mhs-2',
    role: 'mahasiswa',
    category: 'Tugas Akhir & Publikasi',
    title: 'Checklist Menuju Seminar Proposal & Sidang Tesis',
    estimatedTime: 'Berkala Semester 3–4',
    targetTab: 'milestone-tesis',
    targetTabLabel: 'Tracking Milestone Tesis',
    steps: [
      'Catat seluruh konsultasi pembimbing 1 & 2 pada menu Logbook Bimbingan Tesis hingga disetujui.',
      'Ajukan telaah artikel ilmiah melalui Jurnal Akademik apabila menempuh luaran publikasi.',
      'Unggah naskah, bukti cek plagiasi, dan berkas pendukung di Repositori Berkas Tesis & LoA.',
      'Daftarkan jadwal sidang di menu Pendaftaran Ujian Tugas Akhir setelah syarat lengkap.'
    ],
    shortcutNote: 'Simpan bukti LoA atau sertifikat HKI Anda di menu Publikasi Sinta & Paten HKI.'
  },
  {
    id: 'step-mhs-3',
    role: 'mahasiswa',
    category: 'Mutu & Tata Kelola',
    title: 'Checklist Evaluasi Akhir Semester (EDOM & Survei)',
    estimatedTime: '5 Menit / Semester',
    targetTab: 'edom-mahasiswa',
    targetTabLabel: 'Kuesioner EDOM Dosen',
    steps: [
      'Buka Kuesioner EDOM Dosen dan tuntaskan penilaian seluruh mata kuliah berjalan.',
      'Lanjutkan ke menu Survei Pelayanan & Visi untuk menilai layanan akademik & pemahaman visi prodi.',
      'Pastikan notifikasi toast konfirmasi tersimpan muncul setelah mengirim setiap formulir.'
    ],
    shortcutNote: 'Indikator badge "Selesai" di sidebar menandakan kewajiban survei semester Anda telah tuntas.'
  },

  // Dosen
  {
    id: 'step-dos-1',
    role: 'dosen',
    category: 'Akademik & OBE',
    title: 'Checklist Persiapan RPS & Analisis AI CPL/CPMK Awal Semester',
    estimatedTime: '5 Menit / Mata Kuliah',
    targetTab: 'penilaian',
    targetTabLabel: 'Penilaian Tugas & Ujian MK',
    steps: [
      'Buka menu Penilaian Tugas & Ujian MK dan pilih mata kuliah yang Anda ampu.',
      'Masuk ke tab Indikator CPL/CPMK & AI RPS (atau klik Analisis AI saat upload RPS).',
      'Unggah dokumen/teks RPS dan jalankan AI untuk memetakan indikator P1–P16 dan bobot CPMK.',
      'Sesuaikan bobot 6 komponen penilaian hingga total tepat 100%, lalu klik Simpan Konfigurasi RPS.'
    ],
    shortcutNote: 'Komponen bobot RPS yang disimpan langsung menjadi rumus perhitungan nilai seluruh mahasiswa di kelas tersebut.'
  },
  {
    id: 'step-dos-2',
    role: 'dosen',
    category: 'Presensi & Penilaian',
    title: 'Checklist Perkuliahan, BAP Digital & Penilaian Akhir',
    estimatedTime: '4 Menit / Sesi',
    targetTab: 'presensi',
    targetTabLabel: 'Presensi Kelas & BAP',
    steps: [
      'Buka Presensi Kelas & BAP, pilih pertemuan aktif, dan tampilkan QR Dinamis ke mahasiswa.',
      'Lengkapi ringkasan materi perkuliahan pada BAP Digital dan simpan pengesahan pertemuan.',
      'Nilai berkas tugas serta input skor komponen Tugas, Kehadiran, Praktik, UTS, dan UAS mahasiswa.',
      'Unduh CSV nilai atau cetak PDF Formulir Nilai & Portofolio CPL/RPS di akhir semester.'
    ],
    shortcutNote: 'Perwakilan mahasiswa dan Kaprodi memverifikasi BAP secara digital tanpa perlu formulir kertas.'
  },
  {
    id: 'step-dos-3',
    role: 'dosen',
    category: 'Tugas Akhir & Publikasi',
    title: 'Checklist Pembimbingan Tesis & Pelaporan Luaran Tridharma',
    estimatedTime: 'Berkala',
    targetTab: 'logbook-tesis',
    targetTabLabel: 'Bimbingan & Logbook Tesis',
    steps: [
      'Validasi entri Logbook Bimbingan Tesis mahasiswa bimbingan dengan catatan revisi yang jelas.',
      'Review draf artikel mahasiswa di menu Jurnal Akademik sebelum pengajuan ke jurnal tujuan.',
      'Input capaian Penelitian, PKM, dan HKI/Paten Anda di menu Penelitian, PKM & HKI/Paten.',
      'Isi Survei Visi & Pelayanan Dosen setiap periode evaluasi mutu berjalan.'
    ],
    shortcutNote: 'Seluruh data penelitian dan PKM tervalidasi otomatis memperkuat skor akreditasi LAMDIK prodi.'
  },

  // Tendik
  {
    id: 'step-tnd-1',
    role: 'tendik',
    category: 'Akademik & OBE',
    title: 'Checklist Administrasi Awal Semester (User, Kurikulum & Jadwal)',
    estimatedTime: '10 Menit',
    targetTab: 'master-data',
    targetTabLabel: 'Master Kurikulum & User',
    steps: [
      'Periksa antrean akun baru di Master Kurikulum & User dan lakukan validasi pendaftar.',
      'Verifikasi data mahasiswa aktif tiap angkatan dan biodata dosen di Kelola Mahasiswa & Dosen.',
      'Atur jadwal hari, jam, ruang kelas, dan tautan daring pada Pengaturan Jadwal Kuliah & Ujian.',
      'Pantau perubahan sistem secara berkala melalui Audit Log Tata Kelola.'
    ],
    shortcutNote: 'Gunakan fitur ekspor jadwal dan cek silang dosen pengampu sebelum minggu pertama perkuliahan.'
  },
  {
    id: 'step-tnd-2',
    role: 'tendik',
    category: 'Mutu & Tata Kelola',
    title: 'Checklist Dukungan Mutu, Survei Tendik & Arsip PPEPP LAMDIK',
    estimatedTime: '10 Menit / Periode',
    targetTab: 'survei-mutu-tendik',
    targetTabLabel: 'Survei Mutu (Tendik)',
    steps: [
      'Lengkapi instrumen Survei Mutu (Tendik) untuk menilai layanan manajerial dan pemahaman visi prodi.',
      'Rekap daftar dokumen pendukung Standar Pendidikan, Penelitian, dan PKM di Akreditasi Buku 4.',
      'Bantu dokumentasi 5 tahapan PPEPP (Penetapan, Pelaksanaan, Evaluasi, Pengendalian, Peningkatan).',
      'Ekspor laporan PDF/CSV hasil penilaian TA maupun bundel dokumen PPEPP untuk arsip tata usaha.'
    ],
    shortcutNote: 'Seluruh data Audit Log dan Hasil Penilaian TA tersimpan rapi untuk kebutuhan asesmen lapangan.'
  }
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    roles: ['mahasiswa', 'dosen'],
    question: 'Mengapa kode QR presensi tidak bisa dipindai atau dinyatakan kedaluwarsa?',
    answer:
      'QR Dinamis dibuat per sesi pertemuan oleh dosen pengampu agar presensi berlangsung tepat waktu. Jika sesi sudah ditutup atau koneksi terputus saat perkuliahan berlangsung, silakan konfirmasi langsung ke dosen pengampu agar status pertemuan Anda diperbarui melalui panel Presensi Kelas & BAP.'
  },
  {
    id: 'faq-2',
    roles: ['dosen'],
    question: 'Bagaimana jika total bobot 6 komponen penilaian di RPS bukan 100%?',
    answer:
      'Panel Pengaturan Bobot RPS menjaga total bobot tepat 100% agar nilai akhir mahasiswa valid pada rentang 0–100. Anda dapat menyesuaikan persentase Tugas Terstruktur, Partisipasi/Kehadiran, Praktik/Karya, UTS, dan UAS atau menekan tombol Penyeimbang Otomatis sebelum menyimpan konfigurasi RPS.'
  },
  {
    id: 'faq-3',
    roles: ['dosen'],
    question: 'Format dokumen apa yang dapat dianalisis oleh fitur AI pada RPS?',
    answer:
      'Anda dapat mengunggah berkas teks/RPS (.txt, .md, .csv, atau berkas PDF/DOCX dengan teks deskripsi) maupun menempelkan langsung uraian topik pertemuan 1–16 pada kolom teks RPS. AI akan membaca struktur mata kuliah, menyusun indikator tiap pertemuan, memetakan CPMK & CPL terkait, lalu memungkinkan Anda menyunting hasilnya sebelum disimpan.'
  },
  {
    id: 'faq-4',
    roles: ['mahasiswa'],
    question: 'Apakah nilai saya otomatis berubah jika dosen memperbarui bobot atau indikator RPS?',
    answer:
      'Ya. Mesin kalkulasi SIMPRODI menghitung ulang Nilai Akhir, Mutu, dan ketercapaian CPMK per mahasiswa secara dinamis berdasarkan bobot penilaian dan pemetaan CPMK yang tersimpan pada RPS masing-masing mata kuliah.'
  },
  {
    id: 'faq-5',
    roles: ['tendik', 'dosen', 'mahasiswa'],
    question: 'Mengapa tombol Cetak PDF tidak langsung mengunduh berkas di browser?',
    answer:
      'Fitur Cetak PDF membuka jendela pratinjau cetak resmi berformat dokumen institusi. Pastikan izin pop-up browser tidak diblokir, lalu pilih tujuan "Save as PDF / Simpan sebagai PDF" pada dialog cetak.'
  },
  {
    id: 'faq-6',
    roles: ['tendik'],
    question: 'Di mana staf TU atau tim mutu mengekspor seluruh dokumen siklus PPEPP?',
    answer:
      'Dokumen siklus PPEPP (Penetapan, Pelaksanaan, Evaluasi, Pengendalian, Peningkatan) dapat dikelola dan diekspor oleh Kaprodi maupun GPMF di modul Survei Mutu, Visi & RTL pada tab "Panduan PPEPP & RTL", baik per tahap maupun sekaligus dalam satu paket lengkap PDF dan CSV.'
  }
];

export const PanduanPenggunaanView: React.FC = () => {
  const { userRole, setActiveTab, showToast } = useApp();

  const initialGuideRole: GuideRole =
    userRole === 'mahasiswa'
      ? 'mahasiswa'
      : userRole === 'dosen' || userRole === 'kaprodi'
        ? 'dosen'
        : 'tendik';

  const [selectedRole, setSelectedRole] = useState<GuideRole>(initialGuideRole);
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Interactive Video Player state
  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VIDEO_TUTORIALS.filter((v) => {
      if (v.role !== selectedRole) return false;
      if (selectedCategory !== 'Semua' && v.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        v.title.toLowerCase().includes(q) ||
        v.subtitle.toLowerCase().includes(q) ||
        v.chapters.some(
          (c) => c.title.toLowerCase().includes(q) || c.transcript.toLowerCase().includes(q)
        )
      );
    });
  }, [selectedRole, selectedCategory, searchQuery]);

  const [activeVideoId, setActiveVideoId] = useState<string>(VIDEO_TUTORIALS[0].id);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5>(1);
  const [chapterElapsedSec, setChapterElapsedSec] = useState(0);

  // Sync active video when role/filter changes
  useEffect(() => {
    if (filteredVideos.length > 0 && !filteredVideos.some((v) => v.id === activeVideoId)) {
      setActiveVideoId(filteredVideos[0].id);
      setActiveChapterIdx(0);
      setChapterElapsedSec(0);
      setIsPlaying(false);
    }
  }, [filteredVideos, activeVideoId]);

  const activeVideo =
    filteredVideos.find((v) => v.id === activeVideoId) ||
    filteredVideos[0] ||
    VIDEO_TUTORIALS.find((v) => v.role === selectedRole) ||
    VIDEO_TUTORIALS[0];

  const safeChapterIdx = Math.min(activeChapterIdx, Math.max(0, activeVideo.chapters.length - 1));
  const activeChapter = activeVideo.chapters[safeChapterIdx];

  // Interactive timer for simulated guided video playback
  useEffect(() => {
    if (!isPlaying || !activeChapter) return;
    const tickMs = playbackSpeed === 1.5 ? 667 : 1000;
    const timer = window.setInterval(() => {
      setChapterElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= activeChapter.durationSec) {
          if (safeChapterIdx + 1 < activeVideo.chapters.length) {
            setActiveChapterIdx((c) => c + 1);
            return 0;
          }
          setIsPlaying(false);
          return activeChapter.durationSec;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, playbackSpeed, activeChapter, safeChapterIdx, activeVideo.chapters.length]);

  // Persistent practice checklist
  const [completedStepIds, setCompletedStepIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(completedStepIds));
    } catch {
      // ignore storage errors
    }
  }, [completedStepIds]);

  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  const filteredStepGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return STEP_GUIDES.filter((g) => {
      if (g.role !== selectedRole) return false;
      if (selectedCategory !== 'Semua' && g.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.steps.some((s) => s.toLowerCase().includes(q)) ||
        g.shortcutNote.toLowerCase().includes(q)
      );
    });
  }, [selectedRole, selectedCategory, searchQuery]);

  const filteredFaqs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((f) => {
      if (!f.roles.includes(selectedRole)) return false;
      if (!q) return true;
      return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    });
  }, [selectedRole, searchQuery]);

  const roleStepKeys = useMemo(() => {
    const guides = STEP_GUIDES.filter((g) => g.role === selectedRole);
    return guides.flatMap((g) => g.steps.map((_, idx) => `${g.id}-${idx}`));
  }, [selectedRole]);

  const roleCompletedCount = roleStepKeys.filter((k) => completedStepIds.includes(k)).length;
  const roleProgressPct =
    roleStepKeys.length > 0 ? Math.round((roleCompletedCount / roleStepKeys.length) * 100) : 0;

  const toggleStepDone = (stepKey: string) => {
    setCompletedStepIds((prev) =>
      prev.includes(stepKey) ? prev.filter((id) => id !== stepKey) : [...prev, stepKey]
    );
  };

  const handleResetChecklist = () => {
    setCompletedStepIds((prev) => prev.filter((id) => !roleStepKeys.includes(id)));
    showToast({
      title: 'Checklist Direset',
      message: `Checklist praktik ${ROLE_META[selectedRole].shortLabel} telah direset.`,
      variant: 'info',
      category: 'sistem'
    });
  };

  const handleSelectVideo = (videoId: string) => {
    setActiveVideoId(videoId);
    setActiveChapterIdx(0);
    setChapterElapsedSec(0);
    setIsPlaying(true);
  };

  const handleSelectChapter = (idx: number) => {
    setActiveChapterIdx(idx);
    setChapterElapsedSec(0);
  };

  const handlePrevChapter = () => {
    if (safeChapterIdx > 0) {
      setActiveChapterIdx(safeChapterIdx - 1);
      setChapterElapsedSec(0);
    } else {
      setChapterElapsedSec(0);
    }
  };

  const handleNextChapter = () => {
    if (safeChapterIdx + 1 < activeVideo.chapters.length) {
      setActiveChapterIdx(safeChapterIdx + 1);
      setChapterElapsedSec(0);
    } else {
      setIsPlaying(false);
    }
  };

  const handleQuickJump = (targetTab: string, targetLabel: string, guideRole: GuideRole) => {
    const universalTabs = ['jadwal', 'master-data', 'profil'];
    const roleMatches =
      (guideRole === 'mahasiswa' && userRole === 'mahasiswa') ||
      (guideRole === 'dosen' && userRole === 'dosen') ||
      (guideRole === 'tendik' && userRole === 'admin');

    const adminAccessible =
      userRole === 'admin' &&
      [
        'dashboard',
        'master-data',
        'akreditasi-mutu',
        'jadwal',
        'hasil-penilaian',
        'kelola-data',
        'survei-mutu-tendik',
        'audit-log',
        'presensi',
        'penilaian',
        'profil'
      ].includes(targetTab);

    const kaprodiOrGpmfAccessible =
      (userRole === 'kaprodi' || userRole === 'gpmf') &&
      [
        'dashboard',
        'master-data',
        'akreditasi-mutu',
        'jadwal',
        'kurikulum',
        'penilaian',
        'survei-kepuasan',
        'profil'
      ].includes(targetTab);

    if (roleMatches || adminAccessible || kaprodiOrGpmfAccessible || universalTabs.includes(targetTab)) {
      setActiveTab(targetTab);
      showToast({
        title: 'Membuka Modul',
        message: `Menampilkan halaman "${targetLabel}".`,
        variant: 'info',
        category: 'sistem'
      });
      return;
    }

    const expectedRoleName =
      guideRole === 'mahasiswa'
        ? 'Mahasiswa'
        : guideRole === 'dosen'
          ? 'Dosen Pengampu'
          : 'Tendik / Admin TU';
    showToast({
      title: 'Pratinjau Panduan Peran Lain',
      message: `Anda sedang melihat panduan ${expectedRoleName}. Menu "${targetLabel}" aktif saat masuk menggunakan akun ${expectedRoleName}.`,
      variant: 'info',
      category: 'sistem'
    });
  };

  const renderVideoIcon = (iconKey: VideoTutorialModule['iconKey'], className = 'w-4 h-4') => {
    switch (iconKey) {
      case 'qr':
        return <QrCode className={className} />;
      case 'ai':
        return <Sparkles className={className} />;
      case 'assessment':
        return <FileSpreadsheet className={className} />;
      case 'thesis':
        return <Award className={className} />;
      case 'survey':
        return <ClipboardCheck className={className} />;
      case 'master':
        return <Layers className={className} />;
      case 'calendar':
        return <Calendar className={className} />;
      case 'ppepp':
        return <ShieldCheck className={className} />;
      default:
        return <Video className={className} />;
    }
  };

  const chapterProgressPct = activeChapter
    ? Math.min(100, Math.round((chapterElapsedSec / activeChapter.durationSec) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              <BookOpen className="w-4 h-4" />
              <span>Pusat Bantuan & Dokumentasi Interaktif SIMPRODI</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Panduan Penggunaan & Video Tutorial Terpandu
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              Dokumentasi langkah demi langkah serta simulasi video interaktif untuk{' '}
              <strong className="text-slate-800 dark:text-slate-200">Mahasiswa</strong>,{' '}
              <strong className="text-slate-800 dark:text-slate-200">Dosen Pengampu</strong>, dan{' '}
              <strong className="text-slate-800 dark:text-slate-200">Tendik / Admin TU</strong> Program Studi S2 Pendidikan Dasar UNIMEN.
            </p>
          </div>

          {/* Checklist Progress Summary Box */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 min-w-[230px] shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Progres Praktik ({ROLE_META[selectedRole].shortLabel})
              </span>
              <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                {roleCompletedCount}/{roleStepKeys.length}
              </span>
            </div>
            <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-md overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${roleProgressPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{roleProgressPct}% langkah dikuasai</span>
              {roleCompletedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetChecklist}
                  className="text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 font-semibold underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Role Selector Tabs + Search & Category Filter */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(Object.keys(ROLE_META) as GuideRole[]).map((roleKey) => {
              const meta = ROLE_META[roleKey];
              const Icon = meta.icon;
              const isSelected = selectedRole === roleKey;
              return (
                <button
                  key={roleKey}
                  type="button"
                  onClick={() => {
                    setSelectedRole(roleKey);
                    setIsPlaying(false);
                    setChapterElapsedSec(0);
                    setActiveChapterIdx(0);
                  }}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-500 ring-1 ring-emerald-500/40 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? 'text-emerald-900 dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {meta.label}
                      </span>
                      {((roleKey === 'mahasiswa' && userRole === 'mahasiswa') ||
                        (roleKey === 'dosen' && userRole === 'dosen') ||
                        (roleKey === 'tendik' && userRole === 'admin')) && (
                        <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-600 text-white rounded">
                          Akun Aktif
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {meta.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tutorial, QR, AI RPS, PPEPP..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Interactive Video Tutorial Player */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MonitorPlay className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Pemutar Video Tutorial Interaktif ({ROLE_META[selectedRole].label})</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik Play untuk simulasi alur layar SIMPRODI lengkap dengan penyorotan fitur dan transkrip narasi per bab.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleQuickJump(activeVideo.targetTab, activeVideo.targetTabLabel, activeVideo.role)
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm cursor-pointer shrink-0"
          >
            <span>Buka Fitur: {activeVideo.targetTabLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Main Simulated Screen & Controls */}
          <div className="xl:col-span-8 space-y-4">
            {/* Interactive Video Viewport */}
            <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100 shadow-lg">
              {/* Top Window Bar */}
              <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                    {renderVideoIcon(activeVideo.iconKey, 'w-3.5 h-3.5')}
                  </div>
                  <span className="text-xs font-bold text-slate-100 truncate">
                    {activeVideo.title}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                  <span>
                    Bab {safeChapterIdx + 1}/{activeVideo.chapters.length}
                  </span>
                  <span>•</span>
                  <span>
                    {chapterElapsedSec}s / {activeChapter?.durationSec || 12}s
                  </span>
                </div>
              </div>

              {/* Simulated SIMPRODI Screen Canvas */}
              <div className="p-4 sm:p-5 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 min-h-[280px] flex flex-col justify-between gap-4">
                {/* Simulated App Shell Preview */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1">
                  {/* Mock Mini Sidebar */}
                  <div className="md:col-span-4 rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Navigasi {ROLE_META[activeVideo.role].shortLabel}
                    </div>
                    <div className="space-y-1.5">
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-800/70 text-[11px] text-slate-400">
                        Dasbor Utama
                      </div>
                      <div className="px-2.5 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/60 text-[11px] font-bold text-emerald-300 flex items-center justify-between">
                        <span className="truncate">{activeVideo.targetTabLabel}</span>
                        <span className="text-[10px] font-mono text-emerald-400">AKTIF</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-800/70 text-[11px] text-slate-400">
                        Jadwal & Kalender
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-800/70 text-[11px] text-slate-400">
                        Profil Pengguna
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400">
                      Lokasi Layar:
                      <div className="font-mono text-amber-300 mt-0.5 break-words">
                        {activeChapter?.uiArea}
                      </div>
                    </div>
                  </div>

                  {/* Mock Active Workspace Frame */}
                  <div className="md:col-span-8 rounded-xl bg-slate-900/95 border border-slate-700/80 p-4 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
                          Simulasi Tampilan Modul
                        </span>
                        <h3 className="text-sm font-bold text-white">
                          {activeChapter?.screenTitle}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shadow">
                        {activeChapter?.actionButtonLabel}
                      </span>
                    </div>

                    {/* Step Highlights inside Canvas */}
                    <div className="space-y-2">
                      {activeChapter?.highlights.map((hl, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-800/80 border border-slate-700/70"
                        >
                          <span className="w-5 h-5 rounded-md bg-emerald-600 text-white text-[11px] font-bold font-mono flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <p className="text-xs text-slate-200 leading-relaxed">{hl}</p>
                        </div>
                      ))}
                    </div>

                    {/* Pro Tip inside Video Frame */}
                    <div className="px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Tips Praktik:</strong> {activeChapter?.proTip}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Bar + Control Deck */}
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <div className="w-full h-1.5 bg-slate-800 rounded-md overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${chapterProgressPct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrevChapter}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                        title="Bab Sebelumnya"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPlaying((p) => !p)}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-4 h-4" />
                            <span>Jeda</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" />
                            <span>Putar Panduan</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleNextChapter}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
                        title="Bab Berikutnya"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChapterIdx(0);
                          setChapterElapsedSec(0);
                          setIsPlaying(true);
                        }}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                        title="Ulangi dari Bab 1"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">Kecepatan:</span>
                      <button
                        type="button"
                        onClick={() => setPlaybackSpeed((s) => (s === 1 ? 1.5 : 1))}
                        className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-mono font-bold text-emerald-400 border border-slate-700 cursor-pointer"
                      >
                        {playbackSpeed}x
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Synchronized Narration Transcript Box */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Transkrip Narasi Bab Aktif — {activeChapter?.title}
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {activeChapter?.durationSec} detik
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeChapter?.transcript}
              </p>

              {/* Clickable Chapters Strip */}
              <div className="pt-2 flex flex-wrap gap-2">
                {activeVideo.chapters.map((chap, idx) => {
                  const active = idx === safeChapterIdx;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => handleSelectChapter(idx)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      {chap.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Playlist Selector */}
          <div className="xl:col-span-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Daftar Modul Video ({filteredVideos.length})
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {ROLE_META[selectedRole].shortLabel}
              </span>
            </div>

            {filteredVideos.length === 0 ? (
              <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                Tidak ada modul video yang cocok dengan kata kunci pencarian Anda.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredVideos.map((vid) => {
                  const isCurrent = vid.id === activeVideo.id;
                  return (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => handleSelectVideo(vid.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                        isCurrent
                          ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-500 shadow-sm'
                          : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {renderVideoIcon(vid.iconKey, 'w-4 h-4')}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                            {vid.category}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {vid.totalDurationLabel}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                          {vid.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {vid.subtitle}
                        </p>
                        <div className="mt-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          {vid.chapters.length} bab terpandu
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Interactive Step-by-Step Documentation & Practice Checklist */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span>Dokumentasi Langkah demi Langkah & Checklist Praktik</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Centang setiap langkah yang sudah Anda coba. Progres tersimpan otomatis di perangkat ini.
            </p>
          </div>
        </div>

        {filteredStepGuides.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada panduan tertulis yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredStepGuides.map((guide) => {
              const guideDone = guide.steps.filter((_, idx) =>
                completedStepIds.includes(`${guide.id}-${idx}`)
              ).length;
              return (
                <div
                  key={guide.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                          {guide.category} • Estimasi {guide.estimatedTime}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                          {guide.title}
                        </h3>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-mono tabular-nums font-bold text-slate-700 dark:text-slate-300 shrink-0">
                        {guideDone}/{guide.steps.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {guide.steps.map((stepText, idx) => {
                        const key = `${guide.id}-${idx}`;
                        const isChecked = completedStepIds.includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => toggleStepDone(key)}
                            className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 cursor-pointer ${
                              isChecked
                                ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                                : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            {isChecked ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            )}
                            <span
                              className={`text-xs leading-relaxed ${
                                isChecked
                                  ? 'text-slate-500 dark:text-slate-400 line-through'
                                  : 'text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <strong className="font-mono text-[11px] mr-1">{idx + 1}.</strong>
                              {stepText}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      <strong className="text-slate-700 dark:text-slate-300">Catatan:</strong>{' '}
                      {guide.shortcutNote}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickJump(guide.targetTab, guide.targetTabLabel, guide.role)
                      }
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-200 text-[11px] font-bold transition shrink-0 cursor-pointer"
                    >
                      <span>{guide.targetTabLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 3: FAQ & Troubleshooting Accordion */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>Pertanyaan Umum & Solusi Teknis ({ROLE_META[selectedRole].shortLabel})</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Jawaban cepat atas kendala umum saat mengoperasikan presensi QR, AI RPS, kalkulasi CPMK, dan ekspor dokumen.
          </p>
        </div>

        <div className="space-y-2">
          {filteredFaqs.map((faq) => {
            const isOpen = openFaqId === faq.id;
            return (
              <div
                key={faq.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                  className="w-full px-4 py-3 text-left bg-slate-50/70 dark:bg-slate-800/50 hover:bg-slate-100/70 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
                    {faq.question}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 py-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
