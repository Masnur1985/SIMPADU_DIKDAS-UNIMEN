import {
  DokumenPengesahanSurvei,
  KelompokStakeholderVisi,
  LamaKeterlibatanProdi,
  PpeppDokumenItem,
  PpeppTahap,
  SurveiRtlItem,
  SurveiVisiPeriod,
  SurveiVisiQuestion,
  SurveiVisiSubmission,
  VisiCodingLevel,
  VisiDimensi,
  VisiDimensiMeta,
  VisiOpenResponses
} from '../types/surveiVisi';

export const VISI_KEILMUAN_PRODI_VERBATIM =
  'Menjadi Program Studi Magister Pendidikan Dasar yang unggul dalam pengembangan keilmuan, inovasi pembelajaran, dan riset pendidikan dasar yang inklusif, adaptif, berbasis kearifan lokal, berwawasan multidisipliner, serta berlandaskan nilai Islam berkemajuan dan Kemuhammadiyahan.';

export const KELOMPOK_STAKEHOLDER_VISI_OPTIONS: KelompokStakeholderVisi[] = [
  'Mahasiswa',
  'Dosen',
  'Tenaga Kependidikan',
  'Alumni',
  'Pengguna Lulusan',
  'Mitra Sekolah',
  'Lainnya'
];

export const LAMA_KETERLIBATAN_OPTIONS: LamaKeterlibatanProdi[] = [
  '<1 tahun',
  '1–3 tahun',
  '>3 tahun',
  'Tidak relevan'
];

export const VISI_DIMENSI_META: VisiDimensiMeta[] = [
  {
    kode: 'A',
    dimensi: 'Pengetahuan dan akses informasi',
    shortLabel: 'Pengetahuan & Akses',
    butirRange: '1–3',
    jumlahButir: 3,
    caraAnalisis: 'Rerata dan persentase responden yang menyatakan mengetahui/menerima informasi.'
  },
  {
    kode: 'B',
    dimensi: 'Pemahaman substansi',
    shortLabel: 'Pemahaman Substansi',
    butirRange: '4–7',
    jumlahButir: 4,
    caraAnalisis: 'Skor persepsi dilengkapi pengodean jawaban terbuka dengan rubrik pemahaman.'
  },
  {
    kode: 'C',
    dimensi: 'Relevansi dan kekhasan',
    shortLabel: 'Relevansi & Kekhasan',
    butirRange: '8–10',
    jumlahButir: 3,
    caraAnalisis: 'Rerata per butir dan analisis komentar stakeholder.'
  },
  {
    kode: 'D',
    dimensi: 'Internalisasi dan implementasi',
    shortLabel: 'Internalisasi & Implementasi',
    butirRange: '11–14',
    jumlahButir: 4,
    caraAnalisis: 'Rerata serta triangulasi dengan kurikulum, RPS, roadmap riset/PkM, dan program kemitraan.'
  },
  {
    kode: 'E',
    dimensi: 'Komunikasi dan pelibatan stakeholder',
    shortLabel: 'Komunikasi & Pelibatan',
    butirRange: '15–17',
    jumlahButir: 3,
    caraAnalisis: 'Rerata, kanal komunikasi yang efektif, serta bukti tindak lanjut masukan.'
  }
];

export const SURVEI_VISI_QUESTIONS: SurveiVisiQuestion[] = [
  // A. Pengetahuan dan akses informasi (1–3)
  {
    id: 'svk-q1',
    nomor: 1,
    nomorDalamDimensi: 1,
    dimensi: 'Pengetahuan dan akses informasi',
    dimensiKode: 'A',
    pertanyaan:
      'Saya mengetahui bahwa Program Studi memiliki visi keilmuan yang menjadi arah pengembangan keilmuan dan tridharma.'
  },
  {
    id: 'svk-q2',
    nomor: 2,
    nomorDalamDimensi: 2,
    dimensi: 'Pengetahuan dan akses informasi',
    dimensiKode: 'A',
    pertanyaan: 'Saya mengetahui media/saluran resmi yang memuat visi keilmuan Program Studi.'
  },
  {
    id: 'svk-q3',
    nomor: 3,
    nomorDalamDimensi: 3,
    dimensi: 'Pengetahuan dan akses informasi',
    dimensiKode: 'A',
    pertanyaan: 'Saya pernah memperoleh penjelasan mengenai visi keilmuan Program Studi.'
  },

  // B. Pemahaman substansi (4–7)
  {
    id: 'svk-q4',
    nomor: 4,
    nomorDalamDimensi: 1,
    dimensi: 'Pemahaman substansi',
    dimensiKode: 'B',
    pertanyaan:
      'Saya dapat menjelaskan kembali pokok-pokok penting dalam rumusan visi keilmuan Program Studi.'
  },
  {
    id: 'svk-q5',
    nomor: 5,
    nomorDalamDimensi: 2,
    dimensi: 'Pemahaman substansi',
    dimensiKode: 'B',
    pertanyaan: 'Saya memahami bidang keilmuan atau kekhasan yang menjadi fokus Program Studi.'
  },
  {
    id: 'svk-q6',
    nomor: 6,
    nomorDalamDimensi: 3,
    dimensi: 'Pemahaman substansi',
    dimensiKode: 'B',
    pertanyaan:
      'Saya memahami kompetensi atau kontribusi lulusan yang ingin diwujudkan melalui visi keilmuan tersebut.'
  },
  {
    id: 'svk-q7',
    nomor: 7,
    nomorDalamDimensi: 4,
    dimensi: 'Pemahaman substansi',
    dimensiKode: 'B',
    pertanyaan:
      'Saya memahami hubungan visi keilmuan dengan perkembangan dan kebutuhan Pendidikan Dasar.'
  },

  // C. Relevansi dan kekhasan (8–10)
  {
    id: 'svk-q8',
    nomor: 8,
    nomorDalamDimensi: 1,
    dimensi: 'Relevansi dan kekhasan',
    dimensiKode: 'C',
    pertanyaan:
      'Visi keilmuan Program Studi relevan dengan kebutuhan pengembangan Pendidikan Dasar.'
  },
  {
    id: 'svk-q9',
    nomor: 9,
    nomorDalamDimensi: 2,
    dimensi: 'Relevansi dan kekhasan',
    dimensiKode: 'C',
    pertanyaan:
      'Visi keilmuan Program Studi memiliki fokus/kekhasan yang dapat dibedakan dari program studi sejenis.'
  },
  {
    id: 'svk-q10',
    nomor: 10,
    nomorDalamDimensi: 3,
    dimensi: 'Relevansi dan kekhasan',
    dimensiKode: 'C',
    pertanyaan:
      'Visi keilmuan Program Studi responsif terhadap perkembangan ilmu pengetahuan, teknologi, dan tantangan pendidikan.'
  },

  // D. Internalisasi dan implementasi (11–14)
  {
    id: 'svk-q11',
    nomor: 11,
    nomorDalamDimensi: 1,
    dimensi: 'Internalisasi dan implementasi',
    dimensiKode: 'D',
    pertanyaan: 'Visi keilmuan tercermin dalam kurikulum dan kegiatan pembelajaran.'
  },
  {
    id: 'svk-q12',
    nomor: 12,
    nomorDalamDimensi: 2,
    dimensi: 'Internalisasi dan implementasi',
    dimensiKode: 'D',
    pertanyaan: 'Visi keilmuan menjadi pertimbangan dalam penelitian dan publikasi dosen/mahasiswa.'
  },
  {
    id: 'svk-q13',
    nomor: 13,
    nomorDalamDimensi: 3,
    dimensi: 'Internalisasi dan implementasi',
    dimensiKode: 'D',
    pertanyaan:
      'Visi keilmuan tercermin dalam kegiatan pengabdian kepada masyarakat dan kemitraan sekolah.'
  },
  {
    id: 'svk-q14',
    nomor: 14,
    nomorDalamDimensi: 4,
    dimensi: 'Internalisasi dan implementasi',
    dimensiKode: 'D',
    pertanyaan:
      'Saya dapat menghubungkan peran/tugas saya dengan pencapaian visi keilmuan Program Studi.'
  },

  // E. Komunikasi dan pelibatan stakeholder (15–17)
  {
    id: 'svk-q15',
    nomor: 15,
    nomorDalamDimensi: 1,
    dimensi: 'Komunikasi dan pelibatan stakeholder',
    dimensiKode: 'E',
    pertanyaan:
      'Program Studi mengomunikasikan visi keilmuan secara konsisten melalui media dan kegiatan yang relevan.'
  },
  {
    id: 'svk-q16',
    nomor: 16,
    nomorDalamDimensi: 2,
    dimensi: 'Komunikasi dan pelibatan stakeholder',
    dimensiKode: 'E',
    pertanyaan:
      'Program Studi melibatkan stakeholder dalam evaluasi atau pengembangan visi keilmuan.'
  },
  {
    id: 'svk-q17',
    nomor: 17,
    nomorDalamDimensi: 3,
    dimensi: 'Komunikasi dan pelibatan stakeholder',
    dimensiKode: 'E',
    pertanyaan: 'Masukan stakeholder mengenai relevansi visi keilmuan ditindaklanjuti secara jelas.'
  }
];

export const VISI_RUBRIK_PENGODEAN: Array<{
  level: VisiCodingLevel;
  label: string;
  kriteria: string;
  panduan: string;
}> = [
  {
    level: 0,
    label: '0 — Tidak menunjukkan pemahaman',
    kriteria: 'Kosong, tidak tahu, atau jawaban tidak relevan.',
    panduan: 'Tidak menyebut unsur inti visi.'
  },
  {
    level: 1,
    label: '1 — Menyebut sebagian',
    kriteria: 'Mengulang satu kata/frasa visi tanpa menjelaskan makna atau konteks.',
    panduan: 'Ada kata kunci, tetapi hubungan antarunsur belum tampak.'
  },
  {
    level: 2,
    label: '2 — Memahami substansi',
    kriteria: 'Menjelaskan inti visi dan setidaknya satu fokus/kekhasan dengan makna yang tepat.',
    panduan: 'Penjelasan relevan, namun contoh implementasi masih umum.'
  },
  {
    level: 3,
    label: '3 — Memahami dan mengaitkan',
    kriteria:
      'Menjelaskan inti visi, kekhasan, relevansi Pendidikan Dasar, serta contoh implementasi yang masuk akal.',
    panduan: 'Jawaban runtut, spesifik, dan konsisten dengan rumusan resmi.'
  }
];

export const suggestVisiCodingLevel = (open: VisiOpenResponses): VisiCodingLevel => {
  const combined = `${open.intiVisi} ${open.kekhasanKontribusi} ${open.contohImplementasi}`.toLowerCase();
  if (!open.intiVisi.trim() && !open.kekhasanKontribusi.trim()) return 0;
  if (combined.includes('tidak tahu') || combined.trim().length < 15) return 0;

  const keywords = [
    'inovasi',
    'riset',
    'penelitian',
    'inklusif',
    'adaptif',
    'kearifan lokal',
    'multidisipliner',
    'islam berkemajuan',
    'kemuhammadiyahan',
    'pendidikan dasar'
  ];
  const hitCount = keywords.filter((kw) => combined.includes(kw)).length;
  const hasExample = open.contohImplementasi.trim().length >= 35;

  if (hitCount >= 3 && hasExample && open.intiVisi.trim().length >= 40) return 3;
  if (hitCount >= 2 || open.intiVisi.trim().length >= 35) return 2;
  return 1;
};

const EMPTY_VISI_DIMENSI = (): Record<VisiDimensi, number> => ({
  'Pengetahuan dan akses informasi': 0,
  'Pemahaman substansi': 0,
  'Relevansi dan kekhasan': 0,
  'Internalisasi dan implementasi': 0,
  'Komunikasi dan pelibatan stakeholder': 0
});

export const calculateVisiScores = (ratings: Record<string, number>) => {
  const sums = EMPTY_VISI_DIMENSI();
  const counts = EMPTY_VISI_DIMENSI();
  let total = 0;
  let validCount = 0;

  SURVEI_VISI_QUESTIONS.forEach((q) => {
    const val = Number(ratings[q.id] ?? 4);
    const bounded = Math.min(5, Math.max(1, Number.isFinite(val) ? val : 4));
    sums[q.dimensi] += bounded;
    counts[q.dimensi] += 1;
    total += bounded;
    validCount += 1;
  });

  const skorPerDimensi = EMPTY_VISI_DIMENSI();
  VISI_DIMENSI_META.forEach((m) => {
    skorPerDimensi[m.dimensi] =
      counts[m.dimensi] > 0
        ? Math.round((sums[m.dimensi] / counts[m.dimensi]) * 100) / 100
        : 0;
  });

  const skorRataRata =
    validCount > 0 ? Math.round((total / validCount) * 100) / 100 : 0;
  const persentaseCapaian =
    validCount > 0 ? Math.round((total / (validCount * 5)) * 1000) / 10 : 0;

  return { skorPerDimensi, skorRataRata, persentaseCapaian };
};

export const INITIAL_VISI_PERIODS: SurveiVisiPeriod[] = [
  {
    id: 'vk-2026-1',
    nama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kodeSiklus: 'VK-2026-1',
    tahunAkademik: '2026/2027',
    status: 'Buka',
    tanggalMulai: '2026-10-15',
    tanggalSelesai: '2026-12-20',
    populasiTargetPerKelompok: {
      Mahasiswa: 48,
      Dosen: 16,
      'Tenaga Kependidikan': 5,
      Alumni: 18,
      'Pengguna Lulusan': 10,
      'Mitra Sekolah': 12
    }
  }
];

const buildSeedVisi = (params: {
  id: string;
  periodeId: string;
  periodeNama: string;
  kelompokStakeholder: KelompokStakeholderVisi;
  lamaKeterlibatan: LamaKeterlibatanProdi;
  respondenId: string;
  respondenNama: string;
  instansiAtauNim: string;
  tanggalPengisian: string;
  scores: number[];
  openResponses: VisiOpenResponses;
  codingLevel: VisiCodingLevel;
  codingStatus: 'Otomatis' | 'Diverifikasi Pengelola';
  catatanPengode?: string;
  isAnonim: boolean;
  tokenValidasi: string;
}): SurveiVisiSubmission => {
  const ratings: Record<string, number> = {};
  SURVEI_VISI_QUESTIONS.forEach((q, idx) => {
    ratings[q.id] = params.scores[idx] ?? 4;
  });
  const calc = calculateVisiScores(ratings);
  return {
    id: params.id,
    periodeId: params.periodeId,
    periodeNama: params.periodeNama,
    kelompokStakeholder: params.kelompokStakeholder,
    lamaKeterlibatan: params.lamaKeterlibatan,
    respondenId: params.respondenId,
    respondenNama: params.respondenNama,
    instansiAtauNim: params.instansiAtauNim,
    tanggalPengisian: params.tanggalPengisian,
    ratings,
    skorPerDimensi: calc.skorPerDimensi,
    skorRataRata: calc.skorRataRata,
    persentaseCapaian: calc.persentaseCapaian,
    openResponses: params.openResponses,
    codingLevel: params.codingLevel,
    codingStatus: params.codingStatus,
    catatanPengode: params.catatanPengode,
    isAnonim: params.isAnonim,
    tokenValidasi: params.tokenValidasi
  };
};

export const INITIAL_VISI_SUBMISSIONS: SurveiVisiSubmission[] = [
  buildSeedVisi({
    id: 'vk-sub-01',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Mahasiswa',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'mhs-25-02',
    respondenNama: 'Asri',
    instansiAtauNim: '732586122001',
    tanggalPengisian: '2026-10-28 10:15:00',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 4, 5],
    openResponses: {
      intiVisi:
        'Mengembangkan keilmuan, inovasi pembelajaran, dan riset pendidikan dasar yang inklusif, adaptif, berbasis kearifan lokal Massenrempulu, multidisipliner, dan berlandaskan nilai Islam berkemajuan.',
      kekhasanKontribusi:
        'Integrasi kearifan lokal Sulawesi Selatan dengan pembelajaran inklusif SD serta etika Kemuhammadiyahan.',
      contohImplementasi:
        'Tesis pengembangan bahan ajar literasi SD berbasis cerita rakyat Enrekang pada mata kuliah Pengembangan Kurikulum OBE.',
      saranSosialisasi:
        'Sediakan poster ringkasan visi keilmuan dan keterkaitannya dengan tema riset tesis di beranda SIMPRODI.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    catatanPengode: 'Menyebut seluruh unsur inti visi + contoh implementasi tesis spesifik.',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-1011'
  }),
  buildSeedVisi({
    id: 'vk-sub-02',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Mahasiswa',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'mhs-25-03',
    respondenNama: 'Sudarsi Surya Dharma',
    instansiAtauNim: '732586122017',
    tanggalPengisian: '2026-10-29 14:20:00',
    scores: [5, 4, 4, 4, 4, 5, 4, 5, 4, 5, 5, 4, 4, 4, 4, 4, 4],
    openResponses: {
      intiVisi:
        'Unggul dalam inovasi pembelajaran dan riset pendidikan dasar yang adaptif, inklusif, dan berlandaskan Islam berkemajuan.',
      kekhasanKontribusi:
        'Pendekatan riset pendidikan dasar yang sensitif terhadap kebutuhan belajar siswa SD di daerah.',
      contohImplementasi:
        'Penyusunan perangkat pembelajaran matematika SD berbasis pemecahan masalah konteks lokal.',
      saranSosialisasi:
        'Adakan forum refleksi keterkaitan topik tesis dengan roadmap keilmuan prodi di awal semester 3.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-1018'
  }),
  buildSeedVisi({
    id: 'vk-sub-03',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Mahasiswa',
    lamaKeterlibatan: '<1 tahun',
    respondenId: 'mhs-26-01',
    respondenNama: 'Angkatan II Mahasiswa 01',
    instansiAtauNim: '732686122001',
    tanggalPengisian: '2026-11-02 09:40:00',
    scores: [4, 4, 4, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 4, 3, 3],
    openResponses: {
      intiVisi:
        'Menjadi prodi S2 pendidikan dasar yang unggul di inovasi pembelajaran dan riset pendidikan.',
      kekhasanKontribusi: 'Membentuk guru SD profesional yang memahami kearifan lokal.',
      contohImplementasi: 'Diskusi inovasi pembelajaran di kelas semester 1.',
      saranSosialisasi: 'Perjelas makna multidisipliner saat matrikulasi mahasiswa baru.'
    },
    codingLevel: 2,
    codingStatus: 'Diverifikasi Pengelola',
    catatanPengode: 'Memahami substansi utama, contoh implementasi masih umum.',
    isAnonim: true,
    tokenValidasi: 'UNIMEN-VK-20261-1025'
  }),
  buildSeedVisi({
    id: 'vk-sub-04',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Dosen',
    lamaKeterlibatan: '>3 tahun',
    respondenId: 'dos-1',
    respondenNama: 'Dr. Masnur, S.Pd., M.Pd.',
    instansiAtauNim: '0912058501',
    tanggalPengisian: '2026-10-25 08:15:00',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    openResponses: {
      intiVisi:
        'Pengembangan keilmuan, inovasi pembelajaran, dan riset dikdas yang inklusif, adaptif, berbasis kearifan lokal, multidisipliner, berlandaskan nilai Islam berkemajuan dan Kemuhammadiyahan.',
      kekhasanKontribusi:
        'Memadukan riset pendidikan dasar berbasis kearifan lokal dan inklusivitas dengan karakter Islam berkemajuan.',
      contohImplementasi:
        'RPS seluruh mata kuliah memuat sub-CPMK inovasi pembelajaran adaptif dan proyek PkM di SD mitra Enrekang.',
      saranSosialisasi:
        'Integrasikan tag tema visi keilmuan pada persetujuan judul tesis dan instrumen monitoring roadmap riset.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-2001'
  }),
  buildSeedVisi({
    id: 'vk-sub-05',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Dosen',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'dos-15',
    respondenNama: 'Dr. Nurdin, M.Si.',
    instansiAtauNim: '0910077901',
    tanggalPengisian: '2026-10-26 11:00:00',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 4],
    openResponses: {
      intiVisi:
        'Unggul dalam inovasi pembelajaran dan riset dikdas multidisipliner yang inklusif, adaptif, dan berkarakter kearifan lokal serta nilai Kemuhammadiyahan.',
      kekhasanKontribusi:
        'Riset metodologi kuantitatif-kualitatif terapan pada isu literasi, numerasi, dan sekolah inklusif di kawasan pegunungan.',
      contohImplementasi:
        'Bimbingan analisis data penelitian mahasiswa pada SD inklusif dan sekolah dasar Muhammadiyah.',
      saranSosialisasi:
        'Sediakan bank tema riset payung prodi agar seluruh artikel Sinta/Scopus mahasiswa selaras dengan visi.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-2009'
  }),
  buildSeedVisi({
    id: 'vk-sub-06',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Tenaga Kependidikan',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'adm-1',
    respondenNama: 'Staf Tata Usaha Pascasarjana',
    instansiAtauNim: 'TENDIK-01',
    tanggalPengisian: '2026-11-01 09:30:00',
    scores: [5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 4, 4, 4],
    openResponses: {
      intiVisi:
        'Mengembangkan pembelajaran inovatif dan riset pendidikan dasar berbasis kearifan lokal dan nilai Kemuhammadiyahan.',
      kekhasanKontribusi:
        'Layanan administrasi akademik yang adaptif dan inklusif mendukung studi lanjut guru-guru SD.',
      contohImplementasi:
        'Pelayanan jadwal perkuliahan fleksibel dan digitalisasi repositori berkas bagi guru daerah terpencil.',
      saranSosialisasi:
        'Pasang standing banner dan infografis visi keilmuan terbaru di ruang pelayanan akademik Pascasarjana.'
    },
    codingLevel: 2,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-3004'
  }),
  buildSeedVisi({
    id: 'vk-sub-07',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Alumni',
    lamaKeterlibatan: '>3 tahun',
    respondenId: 'ext-alumni-01',
    respondenNama: 'Hasanuddin, M.Pd.',
    instansiAtauNim: 'SDN 1 Enrekang (Alumni)',
    tanggalPengisian: '2026-11-03 15:10:00',
    scores: [5, 4, 4, 4, 5, 4, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    openResponses: {
      intiVisi:
        'Melahirkan lulusan magister dikdas yang inovatif dalam riset dan pembelajaran berakar pada kearifan lokal dan Islam berkemajuan.',
      kekhasanKontribusi:
        'Lulusan mampu mengembangkan perangkat ajar kontekstual sekolah dasar yang ramah perbedaan kemampuan siswa.',
      contohImplementasi:
        'Penerapan model pembelajaran tematik integratif berbasis budaya lokal Enrekang di sekolah tempat mengajar.',
      saranSosialisasi:
        'Libatkan forum alumni dalam workshop peninjauan kurikulum dan sharing praktik baik riset.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-4002'
  }),
  buildSeedVisi({
    id: 'vk-sub-08',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Pengguna Lulusan',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'ext-pengguna-01',
    respondenNama: 'Kepala Bidang Pembinaan SD Disdikbud Enrekang',
    instansiAtauNim: 'Dinas Pendidikan Kab. Enrekang',
    tanggalPengisian: '2026-11-05 13:05:00',
    scores: [4, 4, 4, 4, 4, 5, 5, 5, 4, 5, 4, 4, 4, 4, 4, 4, 4],
    openResponses: {
      intiVisi:
        'Unggul dalam inovasi pembelajaran dan riset pendidikan dasar yang adaptif, inklusif, dan berbasis kearifan lokal.',
      kekhasanKontribusi:
        'Peningkatan kompetensi guru penggerak dan kepala sekolah dasar yang berwawasan multidisipliner.',
      contohImplementasi:
        'Keterlibatan mahasiswa/alumni S2 Dikdas dalam pendampingan implementasi Kurikulum Merdeka inklusif.',
      saranSosialisasi:
        'Kirimkan buletin ringkas hasil riset & PkM prodi ke Dinas Pendidikan dan K3S setiap semester.'
    },
    codingLevel: 2,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-5001'
  }),
  buildSeedVisi({
    id: 'vk-sub-09',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Mitra Sekolah',
    lamaKeterlibatan: '1–3 tahun',
    respondenId: 'ext-mitra-01',
    respondenNama: 'Kepala SD Muhammadiyah Enrekang',
    instansiAtauNim: 'SD Muhammadiyah Enrekang',
    tanggalPengisian: '2026-11-07 10:25:00',
    scores: [5, 4, 4, 4, 4, 4, 5, 5, 5, 4, 4, 4, 5, 4, 4, 4, 4],
    openResponses: {
      intiVisi:
        'Pengembangan pembelajaran inovatif dan riset pendidikan dasar yang inklusif serta berlandaskan Islam berkemajuan dan Kemuhammadiyahan.',
      kekhasanKontribusi:
        'Pendampingan sekolah dasar mitra dalam praktik kelas ramah anak dan integrasi nilai Al-Islam Kemuhammadiyahan.',
      contohImplementasi:
        'Program PkM pelatihan asesmen diagnostik literasi dan penguatan karakter Islami di SD mitra.',
      saranSosialisasi:
        'Lakukan sosialisasi visi keilmuan bersamaan dengan penandatanganan MoA/IA kemitraan sekolah.'
    },
    codingLevel: 3,
    codingStatus: 'Diverifikasi Pengelola',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-6003'
  }),
  buildSeedVisi({
    id: 'vk-sub-10',
    periodeId: 'vk-2026-1',
    periodeNama: 'Survei Pemahaman Visi Keilmuan Prodi TA 2026/2027',
    kelompokStakeholder: 'Mitra Sekolah',
    lamaKeterlibatan: '<1 tahun',
    respondenId: 'ext-mitra-02',
    respondenNama: 'Guru Pamong SDN 112 Enrekang',
    instansiAtauNim: 'SDN 112 Enrekang',
    tanggalPengisian: '2026-11-08 11:45:00',
    scores: [4, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 3, 4, 3, 3, 3, 3],
    openResponses: {
      intiVisi: 'Menjadi prodi magister pendidikan dasar yang unggul.',
      kekhasanKontribusi: 'Membantu sekolah meningkatkan kualitas guru SD.',
      contohImplementasi: 'Mahasiswa melakukan observasi di sekolah kami.',
      saranSosialisasi:
        'Bagikan lembar ringkas visi dan profil penelitian prodi kepada sekolah lokasi riset mahasiswa.'
    },
    codingLevel: 1,
    codingStatus: 'Diverifikasi Pengelola',
    catatanPengode: 'Mengulang frasa unggul tanpa menguraikan kekhasan inklusif/kearifan lokal/AIK.',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-VK-20261-6011'
  })
];

export const PPEPP_SOP_STAGES = [
  {
    tahap: 'Perencanaan',
    aktivitasMinimum:
      'Tetapkan tujuan, indikator, target, populasi, sampel, jadwal, PIC, kanal, dan persetujuan pengelola.',
    dokumenBukti:
      'SK/tugas tim; kisi-kisi; instrumen final; rencana survei; daftar populasi.'
  },
  {
    tahap: 'Pelaksanaan',
    aktivitasMinimum:
      'Distribusikan tautan/form; lakukan pengingat; jaga anonimitas; pantau response rate.',
    dokumenBukti:
      'Tautan/form; tangkapan layar; log distribusi; rekap responden agregat.'
  },
  {
    tahap: 'Evaluasi',
    aktivitasMinimum:
      'Bersihkan data; analisis skor, distribusi, komentar, response rate, perbandingan periode.',
    dokumenBukti:
      'Dataset anonim; tabulasi; grafik; laporan analisis; notulen pembahasan.'
  },
  {
    tahap: 'Pengendalian',
    aktivitasMinimum:
      'Bahas capaian terhadap target; identifikasi akar masalah; tetapkan RTL, PIC, tenggat, indikator keberhasilan.',
    dokumenBukti:
      'Berita acara rapat; analisis akar masalah; matriks RTL; bukti pelaksanaan.'
  },
  {
    tahap: 'Peningkatan',
    aktivitasMinimum:
      'Evaluasi efektivitas RTL; revisi layanan/instrumen; tetapkan target periode berikutnya.',
    dokumenBukti:
      'Laporan efektivitas; revisi SOP/instrumen; keputusan peningkatan; hasil survei ulang.'
  }
];

export const PAKET_BUKTI_AKREDITASI: string[] = [
  'SK/penugasan tim pengelola survei dan penetapan periode pelaksanaan.',
  'Kisi-kisi instrumen yang menunjukkan dimensi, indikator, dan butir pertanyaan.',
  'Instrumen final, tautan survei, bukti uji coba, dan catatan revisi.',
  'Data responden anonim, jumlah populasi, jumlah responden, response rate, dan metode sampling.',
  'Laporan hasil per dimensi dan kelompok responden; grafik tren minimal antarperiode jika tersedia.',
  'Notulen rapat pembahasan hasil survei yang mencatat keputusan dan penanggung jawab.',
  'Matriks RTL lengkap dengan PIC, tenggat, indikator keberhasilan, dan status.',
  'Bukti pelaksanaan RTL dan evaluasi efektivitasnya pada periode berikutnya.',
  'Bukti perubahan nyata: revisi RPS/metode pembelajaran untuk EDOM; penguatan komunikasi dan integrasi visi untuk survei visi; penyederhanaan SOP atau perbaikan sistem layanan untuk survei pelayanan.'
];

export const CATATAN_METODOLOGIS_SURVEI: string[] = [
  'Lakukan uji keterbacaan dan uji coba terbatas sebelum survei resmi. Tinjau validitas isi melalui pakar/kelompok mutu dan konsistensi internal setelah data memadai.',
  'Gunakan sensus bila populasi kecil dan memungkinkan. Jika sampling, dokumentasikan kerangka sampel, teknik, ukuran sampel, dan keterbatasan.',
  'Pisahkan EDOM per dosen/mata kuliah; jangan tampilkan hasil individual kepada publik atau menggunakan hasil tanpa konteks ukuran responden.',
  'Pada survei visi, bedakan pengetahuan, persepsi pemahaman, dan kemampuan menjelaskan dengan rubrik jawaban terbuka.',
  'Pada survei pelayanan, responden hanya menilai layanan yang pernah digunakan; gunakan opsi TB dan laporkan jumlah jawaban valid per butir.',
  'Pastikan target capaian ditetapkan oleh prodi melalui SPMI dan disahkan sesuai tata kelola. Jangan menyebut kategori internal sebagai ambang resmi LAMDIK.'
];

export const DOKUMEN_PENGESAHAN_SURVEI: DokumenPengesahanSurvei = {
  disusunOleh: 'Tim / Gugus Penjaminan Mutu (GPMF) Prodi',
  diperiksaOleh: 'Ketua Program Studi (Dr. Masnur, S.Pd., M.Pd.)',
  disahkanOleh: 'Direktur Pascasarjana / Ketua UPPS sesuai tata kelola',
  nomorDokumen: 'SPMI-UNIMEN/S2-DIKDAS/IV/2026',
  tanggalBerlaku: '2026-10-15',
  revisi: '00'
};

export const INITIAL_SURVEI_RTL_LIST: SurveiRtlItem[] = [
  {
    id: 'rtl-edom-01',
    instrumen: 'EDOM',
    periodeLabel: 'Semester Genap 2026/2027',
    temuanIndikator:
      'Ketersediaan modul ajar & template asesmen di LMS sebelum sesi presentasi kelompok (Dimensi A & C).',
    targetInternal: '>= 4.21 (Kategori Internal Sangat Baik)',
    hasilAktual: 'Rerata 4.55 · 92% komentar meminta unggah materi H-2 perkuliahan',
    analisisAkarMasalah:
      'Sebagian dosen pengampu mengunggah slide/template tepat di hari perkuliahan karena penyesuaian studi kasus mutakhir.',
    tindakanKorektif:
      'Penetapan SOP unggah materi & RPS minimal H-2 di SIMPRODI serta notifikasi otomatis kepada koordinator MK.',
    pic: 'Ketua Prodi & Koordinator RPS',
    tenggat: '2026-12-10',
    indikatorEfektivitas: '100% MK mengunggah materi H-2 dan skor butir C3 >= 4.70 pada siklus berikutnya',
    bukti: 'Log unggahan Dokumen Tugas & Materi LMS SIMPRODI, Berita Acara Telaah RPS',
    status: 'Dalam Pelaksanaan'
  },
  {
    id: 'rtl-visi-01',
    instrumen: 'Visi Keilmuan Prodi',
    periodeLabel: 'TA 2026/2027',
    temuanIndikator:
      'Pemahaman substansi & artikulasi kekhasan visi pada mitra sekolah/mahasiswa baru (Level 0–1 masih muncul pada responden eksternal baru).',
    targetInternal: '>= 85% responden mencapai Level 2–3 pada rubrik pemahaman',
    hasilAktual: '80.0% responden pada Level 2–3 · Mitra sekolah baru masih mengulang kata kunci umum',
    analisisAkarMasalah:
      'Sosialisasi visi keilmuan ke mitra sekolah/guru pamong baru dilakukan secara lisan saat pengantaran observasi tanpa lembar ringkas.',
    tindakanKorektif:
      'Penerbitan lembar pengantar resmi visi keilmuan pada setiap surat pengantar penelitian/PkM & pemutakhiran banner SIMPRODI.',
    pic: 'GPMF & Sekretaris/Admin Prodi',
    tenggat: '2026-12-20',
    indikatorEfektivitas: 'Proporsi Level 2–3 pada Mitra Sekolah & Mahasiswa Baru naik menjadi >= 90%',
    bukti: 'Template Surat Pengantar Riset memuat Visi Keilmuan, Tangkapan Layar Portal & Notulen Rapat',
    status: 'Direncanakan'
  },
  {
    id: 'rtl-skm-01',
    instrumen: 'Pelayanan Akademik',
    periodeLabel: 'Ganjil 2026/2027 (SKM-2026-1)',
    temuanIndikator:
      'Gap harapan–kinerja negatif pada Dimensi Daya Tanggap (tindak lanjut pengaduan & helpdesk digital akhir pekan) serta Sarana Ruang Baca.',
    targetInternal: 'Indeks >= 75% (>= 3.75) dan Gap Harapan–Kinerja >= -0.40',
    hasilAktual: 'Daya Tanggap 85.0% (Gap -0.68) · Sarana & Sistem 83.2% (Gap -0.75)',
    analisisAkarMasalah:
      'Kelas pascasarjana banyak berlangsung pada Jumat–Sabtu sementara layanan teknis admin terpusat pada hari kerja reguler.',
    tindakanKorektif:
      'Penjadwalan piket helpdesk LMS hari Sabtu, sistem pelacakan progres persuratan/pengaduan, & penambahan titik akses ruang diskusi.',
    pic: 'Admin Tata Usaha Pascasarjana & UPPS',
    tenggat: '2026-12-15',
    indikatorEfektivitas: 'SLA respon pengaduan <= 24 jam di akhir pekan dan penurunan gap kinerja < 0.30',
    bukti: 'Jadwal Piket Helpdesk Sabtu, Log Tiket Layanan SIMPRODI, Berita Acara RTM',
    status: 'Dalam Pelaksanaan'
  }
];

export const PPEPP_STAGES_META: Array<{
  tahap: PpeppTahap;
  kode: string;
  judulLengkap: string;
  ringkasan: string;
  keluaranWajib: string;
}> = [
  {
    tahap: 'Penetapan',
    kode: 'P1',
    judulLengkap: 'Penetapan Standar Pendidikan Tinggi & Perangkat Mutu',
    ringkasan:
      'Menetapkan visi keilmuan, standar kompetensi lulusan (CPL), pedoman kurikulum OBE, RPS 16 pertemuan, instrumen survei mutu, dan target SPMI.',
    keluaranWajib: 'SK Direktur, Kebijakan SPMI, Pedoman Kurikulum OBE, RPS MK, Kisi-kisi Survei.'
  },
  {
    tahap: 'Pelaksanaan',
    kode: 'P2',
    judulLengkap: 'Pelaksanaan Standar Pembelajaran, Bimbingan & Layanan',
    ringkasan:
      'Menjalankan perkuliahan 16 pertemuan berbasis RPS, presensi & BAP digital, pengumpulan tugas terstruktur, bimbingan tesis, dan distribusi survei.',
    keluaranWajib: 'BAP Perkuliahan Tervalidasi, Rekap Presensi >=75%, Logbook Bimbingan, Dataset Survei.'
  },
  {
    tahap: 'Evaluasi',
    kode: 'P3',
    judulLengkap: 'Evaluasi Pelaksanaan Standar (Asesmen CPL/CPMK, EDOM & Audit Mutu)',
    ringkasan:
      'Mengukur ketercapaian CPL/CPMK tiap mata kuliah sesuai RPS dosen, menganalisis skor EDOM, visi keilmuan, dan pelayanan akademik.',
    keluaranWajib: 'Portofolio Evaluasi CPL/CPMK, Laporan EDOM/Visi/Pelayanan, Laporan Audit Mutu Internal (AMI).'
  },
  {
    tahap: 'Pengendalian',
    kode: 'P4',
    judulLengkap: 'Pengendalian Pelaksanaan Standar (RTM & Matriks RTL)',
    ringkasan:
      'Membahas temuan ketidaksesuaian terhadap target SPMI dalam Rapat Tinjauan Manajemen (RTM), menganalisis akar masalah, dan menetapkan RTL beserta PIC.',
    keluaranWajib: 'Berita Acara RTM, Analisis Akar Masalah, Matriks RTL Lintas Instrumen, Surat Tindak Korektif.'
  },
  {
    tahap: 'Peningkatan',
    kode: 'P5',
    judulLengkap: 'Peningkatan Standar Berkelanjutan (CQI & Revisi Target Mutu)',
    ringkasan:
      'Mengevaluasi efektivitas RTL, melakukan benchmarking eksternal, merevisi SOP/RPS/target SPMI melampaui SN-Dikti, dan mengesahkan standar baru.',
    keluaranWajib: 'Laporan Efektivitas RTL, Revisi RPS/SOP, Dokumen Benchmarking, Penetapan Target Siklus Baru.'
  }
];

export const INITIAL_PPEPP_DOKUMEN_LIST: PpeppDokumenItem[] = [
  {
    id: 'ppepp-p1-01',
    tahap: 'Penetapan',
    kodeDokumen: 'SPMI-P1/01',
    namaDokumen: 'SK Direktur Penetapan Kurikulum OBE KKNI Level 8 & Peta CPL–CPMK Prodi S2 Dikdas',
    standarTerkait: 'Standar Kompetensi Lulusan & Isi Pembelajaran (SN-Dikti / LAMDIK)',
    indikatorMutu: '100% Mata Kuliah memiliki pemetaan CPL, CPMK, dan bobot asesmen RPS yang sah',
    targetCapaian: '16 MK Terpetakan & Disahkan',
    realisasiCapaian: '16/16 MK (100%) tervalidasi Direktur',
    pic: 'Direktur Pascasarjana & Kaprodi S2 Dikdas',
    periode: 'TA 2026/2027',
    tautanAtauLokasiBukti: 'Modul Kurikulum OBE · DOK-KUR-01 & DOK-KUR-03',
    status: 'Terpenuhi',
    catatanVerifikasi: 'Selaras Permendiktisaintek No. 39 Tahun 2025.',
    tanggalUpdate: '2026-10-15'
  },
  {
    id: 'ppepp-p1-02',
    tahap: 'Penetapan',
    kodeDokumen: 'SPMI-P1/02',
    namaDokumen: 'Penetapan RPS 16 Pertemuan & Indikator Pengukuran CPL/CPMK Dosen Pengampu',
    standarTerkait: 'Standar Proses Pembelajaran Pascasarjana',
    indikatorMutu: 'Kelengkapan RPS bermuatan indikator per pertemuan (P1–P16) & rubrik R1–R8',
    targetCapaian: '100% MK memiliki RPS & indikator P1–P16 sebelum kuliah dimulai',
    realisasiCapaian: 'Seluruh MK aktif terintegrasi indikator CPL/CPMK per pertemuan',
    pic: 'Koordinator Mata Kuliah & Kaprodi S2',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'SIMPRODI · Menu Penilaian & RPS AI Indikator',
    status: 'Terpenuhi',
    tanggalUpdate: '2026-10-20'
  },
  {
    id: 'ppepp-p1-03',
    tahap: 'Penetapan',
    kodeDokumen: 'SPMI-P1/03',
    namaDokumen: 'Instrumen Baku Survei Mutu LAMDIK (EDOM 21 Butir, Visi 17 Butir, Pelayanan 23 Butir)',
    standarTerkait: 'Standar Pengelolaan & Penjaminan Mutu Internal',
    indikatorMutu: 'Validitas isi & kisi-kisi dimensi instrumen disahkan GPMF sebelum distribusi',
    targetCapaian: '3 Paket Instrumen + SK Tim Pengelola Terbit',
    realisasiCapaian: '3/3 Instrumen disahkan (SPMI-UNIMEN/S2-DIKDAS/IV/2026)',
    pic: 'Ketua GPMF Pascasarjana',
    periode: 'TA 2026/2027',
    tautanAtauLokasiBukti: 'Modul Survei Mutu & PPEPP GPMF',
    status: 'Terpenuhi',
    tanggalUpdate: '2026-10-15'
  },
  {
    id: 'ppepp-p2-01',
    tahap: 'Pelaksanaan',
    kodeDokumen: 'SPMI-P2/01',
    namaDokumen: 'Pelaksanaan Perkuliahan 16 Pertemuan, Presensi Digital QR & Berita Acara (BAP)',
    standarTerkait: 'Standar Proses Pembelajaran & Kehadiran Minimal 75%',
    indikatorMutu: 'Rasio keterlaksanaan tatap muka & BAP bertandatangan digital Dosen–Kaprodi',
    targetCapaian: '>= 95% pertemuan tercatat lengkap dengan BAP tervalidasi',
    realisasiCapaian: '96.4% pertemuan terverifikasi BAP & presensi QR aktif',
    pic: 'Dosen Pengampu & Kaprodi S2',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Modul Presensi Digital & Validasi BAP Kaprodi',
    status: 'Berjalan',
    tanggalUpdate: '2026-11-12'
  },
  {
    id: 'ppepp-p2-02',
    tahap: 'Pelaksanaan',
    kodeDokumen: 'SPMI-P2/02',
    namaDokumen: 'Distribusi & Pemantauan Response Rate Survei EDOM, Visi Keilmuan & Pelayanan',
    standarTerkait: 'Standar Pelayanan Akademik & Kepuasan Pemangku Kepentingan',
    indikatorMutu: 'Tingkat partisipasi responden Mahasiswa, Dosen, Tendik, Alumni & Mitra',
    targetCapaian: 'Response rate >= 80% seluruh kelompok stakeholder',
    realisasiCapaian: 'Mahasiswa 88% · Dosen 94% · Tendik 100%',
    pic: 'GPMF & Admin Tata Usaha Pascasarjana',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Log Distribusi & Rekap Responden Agregat SIMPRODI',
    status: 'Terpenuhi',
    tanggalUpdate: '2026-11-18'
  },
  {
    id: 'ppepp-p2-03',
    tahap: 'Pelaksanaan',
    kodeDokumen: 'SPMI-P2/03',
    namaDokumen: 'Pelaksanaan Asistensi Bimbingan Tesis & Jalur Rekognisi Publikasi Jurnal',
    standarTerkait: 'Standar Penelitian & Tugas Akhir Magister (KKNI Level 8)',
    indikatorMutu: 'Minimal 8 kali asistensi logbook sebelum Seminar Proposal / Hasil / Tutup',
    targetCapaian: '100% mahasiswa bimbingan aktif minimal 8 sesi/semester',
    realisasiCapaian: 'Rata-rata 8.6 sesi asistensi tervalidasi pembimbing',
    pic: 'Dosen Pembimbing 1 & 2',
    periode: 'TA 2026/2027',
    tautanAtauLokasiBukti: 'Modul Logbook Bimbingan Tesis & Milestone',
    status: 'Berjalan',
    tanggalUpdate: '2026-11-20'
  },
  {
    id: 'ppepp-p3-01',
    tahap: 'Evaluasi',
    kodeDokumen: 'SPMI-P3/01',
    namaDokumen: 'Portofolio Evaluasi Ketercapaian CPL & CPMK Seluruh Mata Kuliah Sesuai RPS Dosen',
    standarTerkait: 'Standar Penilaian Pembelajaran (Ambang Kelulusan S2 >= B / 70.00)',
    indikatorMutu: 'Rata-rata kelas per CPMK dan CPL >= 75.00 serta 100% mahasiswa >= 70.00',
    targetCapaian: 'Rata-rata capaian CPMK >= 80.00 dan kelulusan >= 95%',
    realisasiCapaian: 'Rerata CPMK Prodi 87.8 · 100% mahasiswa lulus >= B',
    pic: 'Dosen Pengampu MK & Kaprodi',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Modul Penilaian Ketercapaian CPL/CPMK & Ekspor Portofolio RPS',
    status: 'Terpenuhi',
    tanggalUpdate: '2026-11-22'
  },
  {
    id: 'ppepp-p3-02',
    tahap: 'Evaluasi',
    kodeDokumen: 'SPMI-P3/02',
    namaDokumen: 'Laporan Hasil Evaluasi Terpadu EDOM, Pemahaman Visi Keilmuan & Pelayanan Akademik',
    standarTerkait: 'Standar Evaluasi Mutu Layanan & Kinerja Dosen',
    indikatorMutu: 'Skor rerata kepuasan >= 4.00 (80%) pada seluruh dimensi & analisis gap harapan-kinerja',
    targetCapaian: 'Skor EDOM >= 4.21 · Visi Lv.2-3 >= 85% · Pelayanan >= 4.00',
    realisasiCapaian: 'EDOM 4.62 · Visi Lv.2-3 80% (Gap perlu penguatan mitra baru) · Pelayanan 4.28',
    pic: 'Ketua GPMF Pascasarjana',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Dasbor GPMF · Ekspor Laporan Terpadu Survei (PDF/CSV)',
    status: 'Perlu Perbaikan',
    catatanVerifikasi: 'Perlu peningkatan sosialisasi visi ke mitra baru & SLA layanan akhir pekan.',
    tanggalUpdate: '2026-11-22'
  },
  {
    id: 'ppepp-p4-01',
    tahap: 'Pengendalian',
    kodeDokumen: 'SPMI-P4/01',
    namaDokumen: 'Berita Acara Rapat Tinjauan Manajemen (RTM) & Matriks Rencana Tindak Lanjut (RTL)',
    standarTerkait: 'Standar Pengendalian Mutu & Mekanisme RTM',
    indikatorMutu: '100% temuan di bawah target SPMI memiliki akar masalah, tindakan korektif, PIC & tenggat',
    targetCapaian: 'Seluruh temuan EDOM, Visi & Pelayanan masuk Matriks RTL & dipantau',
    realisasiCapaian: '3/3 RTL aktif ber-PIC & tenggat jelas (2 Dalam Pelaksanaan, 1 Direncanakan)',
    pic: 'Direktur Pascasarjana, Kaprodi & GPMF',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Matriks RTL Lintas Instrumen SIMPRODI & Notulen RTM',
    status: 'Berjalan',
    tanggalUpdate: '2026-11-23'
  },
  {
    id: 'ppepp-p4-02',
    tahap: 'Pengendalian',
    kodeDokumen: 'SPMI-P4/02',
    namaDokumen: 'Tindakan Korektif SLA Layanan Akademik Sabtu & SOP Unggah Materi RPS H-2',
    standarTerkait: 'Standar Pengelolaan Sarana, Tenaga Kependidikan & Proses Kelas',
    indikatorMutu: 'Waktu respon tiket layanan akhir pekan <= 24 jam & unggahan materi tepat H-2',
    targetCapaian: 'Gap kinerja daya tanggap turun < -0.30 & 100% materi H-2',
    realisasiCapaian: 'Jadwal piket Sabtu aktif & pengingat otomatis SIMPRODI berjalan',
    pic: 'Admin TU Pascasarjana & Koordinator RPS',
    periode: 'Ganjil 2026/2027',
    tautanAtauLokasiBukti: 'Log Tiket Layanan Akhir Pekan & Feed Aktivitas Tugas LMS',
    status: 'Berjalan',
    tanggalUpdate: '2026-11-23'
  },
  {
    id: 'ppepp-p5-01',
    tahap: 'Peningkatan',
    kodeDokumen: 'SPMI-P5/01',
    namaDokumen: 'Revisi SOP & Peningkatan Target Standar Pengukuran CPL/CPMK Berbasis AI RPS',
    standarTerkait: 'Standar Pelampauan SN-Dikti (Continuous Quality Improvement)',
    indikatorMutu: 'Peningkatan presisi indikator P1–P16 tiap dosen & kenaikan standar batas lulus CPMK 75 -> 80',
    targetCapaian: 'Integrasi AI pemetaan indikator RPS aktif di 100% mata kuliah & target CPMK naik ke 80.0',
    realisasiCapaian: 'Modul AI Analisis RPS diimplementasikan; target siklus 2027/2028 ditetapkan 80.0',
    pic: 'Kaprodi S2 Dikdas & Ketua GPMF',
    periode: 'Siklus 2026/2027 -> 2027/2028',
    tautanAtauLokasiBukti: 'Dokumen Revisi SOP Asesmen OBE & Pemutakhiran RPS SIMPRODI',
    status: 'Selesai & Ditingkatkan',
    tanggalUpdate: '2026-11-24'
  },
  {
    id: 'ppepp-p5-02',
    tahap: 'Peningkatan',
    kodeDokumen: 'SPMI-P5/02',
    namaDokumen: 'Laporan Efektivitas RTL & Benchmarking Kurikulum S2 Pendidikan Dasar PTMA',
    standarTerkait: 'Standar Luaran Pendidikan, Riset & Kemitraan Unggul LAMDIK',
    indikatorMutu: 'Peningkatan publikasi Sinta/Scopus mahasiswa & perluasan MoA mitra sekolah SD',
    targetCapaian: 'Min. 85% lulusan memiliki luaran publikasi terindeks & 12 MoA SD mitra aktif',
    realisasiCapaian: 'Benchmarking selesai dilakukan; 14 MoA SD mitra aktif & jalur rekognisi artikel meningkat',
    pic: 'Direktur Pascasarjana, Kaprodi & Tim Penelitian',
    periode: 'TA 2026/2027',
    tautanAtauLokasiBukti: 'Laporan Benchmarking & Rekapitulasi Luaran Akreditasi Buku 4',
    status: 'Selesai & Ditingkatkan',
    tanggalUpdate: '2026-11-24'
  }
];

