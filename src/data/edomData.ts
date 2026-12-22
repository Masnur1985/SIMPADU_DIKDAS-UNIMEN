import {
  EdomCompetency,
  EdomDimensiLamdik,
  EdomDimensiLamdikMeta,
  EdomQuestionItem,
  EdomSemesterPeriod,
  EdomSubmission,
  DosenEdomSummary
} from '../types/edom';
import { Dosen, MataKuliah } from '../types';

export const EDOM_DIMENSI_LAMDIK_META: EdomDimensiLamdikMeta[] = [
  {
    kode: 'A',
    dimensi: 'Perencanaan dan kesiapan pembelajaran',
    shortLabel: 'Perencanaan & Kesiapan',
    jumlahButir: 3,
    kompetensiUtama: 'Pedagogik'
  },
  {
    kode: 'B',
    dimensi: 'Penguasaan materi dan relevansi keilmuan',
    shortLabel: 'Penguasaan & Relevansi',
    jumlahButir: 3,
    kompetensiUtama: 'Profesional'
  },
  {
    kode: 'C',
    dimensi: 'Strategi dan pelaksanaan pembelajaran',
    shortLabel: 'Strategi Pembelajaran',
    jumlahButir: 4,
    kompetensiUtama: 'Pedagogik'
  },
  {
    kode: 'D',
    dimensi: 'Interaksi, komunikasi, dan etika',
    shortLabel: 'Interaksi & Etika',
    jumlahButir: 4,
    kompetensiUtama: 'Sosial'
  },
  {
    kode: 'E',
    dimensi: 'Penilaian dan umpan balik',
    shortLabel: 'Penilaian & Umpan Balik',
    jumlahButir: 4,
    kompetensiUtama: 'Pedagogik'
  },
  {
    kode: 'F',
    dimensi: 'Penguatan kompetensi magister dan integritas akademik',
    shortLabel: 'Kompetensi Magister & Integritas',
    jumlahButir: 3,
    kompetensiUtama: 'Profesional'
  }
];

export const EDOM_QUESTIONS: EdomQuestionItem[] = [
  // A. Perencanaan dan kesiapan pembelajaran (3 butir)
  {
    id: 'edom-q1',
    legacyId: 'edom-p1',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Perencanaan dan kesiapan pembelajaran',
    dimensiKode: 'A',
    nomor: 1,
    nomorDalamDimensi: 1,
    pertanyaan:
      'Dosen menjelaskan tujuan, capaian pembelajaran, dan ruang lingkup mata kuliah pada awal perkuliahan.',
    indikator: 'A. Perencanaan dan kesiapan pembelajaran · Butir 1'
  },
  {
    id: 'edom-q2',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Perencanaan dan kesiapan pembelajaran',
    dimensiKode: 'A',
    nomor: 2,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Dosen menyampaikan RPS/kontrak perkuliahan dan menjelaskan keterkaitannya dengan tugas serta asesmen.',
    indikator: 'A. Perencanaan dan kesiapan pembelajaran · Butir 2'
  },
  {
    id: 'edom-q3',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Perencanaan dan kesiapan pembelajaran',
    dimensiKode: 'A',
    nomor: 3,
    nomorDalamDimensi: 3,
    pertanyaan: 'Materi dan aktivitas perkuliahan disiapkan secara terstruktur sesuai jadwal.',
    indikator: 'A. Perencanaan dan kesiapan pembelajaran · Butir 3'
  },

  // B. Penguasaan materi dan relevansi keilmuan (3 butir)
  {
    id: 'edom-q4',
    legacyId: 'edom-pr1',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguasaan materi dan relevansi keilmuan',
    dimensiKode: 'B',
    nomor: 4,
    nomorDalamDimensi: 1,
    pertanyaan:
      'Dosen menunjukkan penguasaan konsep dan perkembangan mutakhir dalam bidang Pendidikan Dasar.',
    indikator: 'B. Penguasaan materi dan relevansi keilmuan · Butir 1'
  },
  {
    id: 'edom-q5',
    legacyId: 'edom-pr2',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguasaan materi dan relevansi keilmuan',
    dimensiKode: 'B',
    nomor: 5,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Dosen mengaitkan teori dengan masalah autentik pendidikan dasar, praktik sekolah, atau hasil penelitian.',
    indikator: 'B. Penguasaan materi dan relevansi keilmuan · Butir 2'
  },
  {
    id: 'edom-q6',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguasaan materi dan relevansi keilmuan',
    dimensiKode: 'B',
    nomor: 6,
    nomorDalamDimensi: 3,
    pertanyaan: 'Materi yang disampaikan relevan dengan capaian pembelajaran mata kuliah.',
    indikator: 'B. Penguasaan materi dan relevansi keilmuan · Butir 3'
  },

  // C. Strategi dan pelaksanaan pembelajaran (4 butir)
  {
    id: 'edom-q7',
    legacyId: 'edom-p2',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Strategi dan pelaksanaan pembelajaran',
    dimensiKode: 'C',
    nomor: 7,
    nomorDalamDimensi: 1,
    pertanyaan:
      'Dosen menggunakan strategi pembelajaran yang mendorong berpikir kritis, reflektif, kreatif, dan kolaboratif.',
    indikator: 'C. Strategi dan pelaksanaan pembelajaran · Butir 1'
  },
  {
    id: 'edom-q8',
    legacyId: 'edom-k3',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Strategi dan pelaksanaan pembelajaran',
    dimensiKode: 'C',
    nomor: 8,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Dosen memberi kesempatan yang memadai untuk diskusi, bertanya, presentasi, dan argumentasi ilmiah.',
    indikator: 'C. Strategi dan pelaksanaan pembelajaran · Butir 2'
  },
  {
    id: 'edom-q9',
    legacyId: 'edom-p3',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Strategi dan pelaksanaan pembelajaran',
    dimensiKode: 'C',
    nomor: 9,
    nomorDalamDimensi: 3,
    pertanyaan:
      'Dosen memanfaatkan sumber belajar, teknologi, atau media yang sesuai dengan tujuan pembelajaran.',
    indikator: 'C. Strategi dan pelaksanaan pembelajaran · Butir 3'
  },
  {
    id: 'edom-q10',
    legacyId: 'edom-s2',
    kompetensi: 'Sosial',
    dimensiLamdik: 'Strategi dan pelaksanaan pembelajaran',
    dimensiKode: 'C',
    nomor: 10,
    nomorDalamDimensi: 4,
    pertanyaan:
      'Dosen menciptakan suasana belajar yang inklusif, menghargai perbedaan, dan bebas diskriminasi.',
    indikator: 'C. Strategi dan pelaksanaan pembelajaran · Butir 4'
  },

  // D. Interaksi, komunikasi, dan etika (4 butir)
  {
    id: 'edom-q11',
    kompetensi: 'Sosial',
    dimensiLamdik: 'Interaksi, komunikasi, dan etika',
    dimensiKode: 'D',
    nomor: 11,
    nomorDalamDimensi: 1,
    pertanyaan: 'Dosen menyampaikan materi dan instruksi tugas dengan jelas.',
    indikator: 'D. Interaksi, komunikasi, dan etika · Butir 1'
  },
  {
    id: 'edom-q12',
    legacyId: 'edom-s1',
    kompetensi: 'Sosial',
    dimensiLamdik: 'Interaksi, komunikasi, dan etika',
    dimensiKode: 'D',
    nomor: 12,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Dosen merespons pertanyaan atau konsultasi mahasiswa secara santun dan konstruktif.',
    indikator: 'D. Interaksi, komunikasi, dan etika · Butir 2'
  },
  {
    id: 'edom-q13',
    legacyId: 'edom-k1',
    kompetensi: 'Kepribadian',
    dimensiLamdik: 'Interaksi, komunikasi, dan etika',
    dimensiKode: 'D',
    nomor: 13,
    nomorDalamDimensi: 3,
    pertanyaan:
      'Dosen hadir dan melaksanakan perkuliahan sesuai jadwal atau menyampaikan perubahan secara bertanggung jawab.',
    indikator: 'D. Interaksi, komunikasi, dan etika · Butir 3'
  },
  {
    id: 'edom-q14',
    legacyId: 'edom-k2',
    kompetensi: 'Kepribadian',
    dimensiLamdik: 'Interaksi, komunikasi, dan etika',
    dimensiKode: 'D',
    nomor: 14,
    nomorDalamDimensi: 4,
    pertanyaan: 'Dosen menunjukkan sikap profesional, adil, dan menghormati mahasiswa.',
    indikator: 'D. Interaksi, komunikasi, dan etika · Butir 4'
  },

  // E. Penilaian dan umpan balik (4 butir)
  {
    id: 'edom-q15',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Penilaian dan umpan balik',
    dimensiKode: 'E',
    nomor: 15,
    nomorDalamDimensi: 1,
    pertanyaan:
      'Dosen menjelaskan kriteria, bobot, dan jadwal penilaian sebelum asesmen dilaksanakan.',
    indikator: 'E. Penilaian dan umpan balik · Butir 1'
  },
  {
    id: 'edom-q16',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Penilaian dan umpan balik',
    dimensiKode: 'E',
    nomor: 16,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Penilaian yang diberikan sesuai dengan capaian pembelajaran dan kriteria yang telah disampaikan.',
    indikator: 'E. Penilaian dan umpan balik · Butir 2'
  },
  {
    id: 'edom-q17',
    legacyId: 'edom-p4',
    kompetensi: 'Pedagogik',
    dimensiLamdik: 'Penilaian dan umpan balik',
    dimensiKode: 'E',
    nomor: 17,
    nomorDalamDimensi: 3,
    pertanyaan:
      'Dosen memberikan umpan balik yang membantu mahasiswa memperbaiki kualitas pekerjaan akademik.',
    indikator: 'E. Penilaian dan umpan balik · Butir 3'
  },
  {
    id: 'edom-q18',
    kompetensi: 'Kepribadian',
    dimensiLamdik: 'Penilaian dan umpan balik',
    dimensiKode: 'E',
    nomor: 18,
    nomorDalamDimensi: 4,
    pertanyaan: 'Hasil penilaian disampaikan secara transparan dan dalam waktu yang wajar.',
    indikator: 'E. Penilaian dan umpan balik · Butir 4'
  },

  // F. Penguatan kompetensi magister dan integritas akademik (3 butir)
  {
    id: 'edom-q19',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguatan kompetensi magister dan integritas akademik',
    dimensiKode: 'F',
    nomor: 19,
    nomorDalamDimensi: 1,
    pertanyaan:
      'Perkuliahan mendorong mahasiswa menggunakan literatur ilmiah yang kredibel dan mutakhir.',
    indikator: 'F. Penguatan kompetensi magister & integritas akademik · Butir 1'
  },
  {
    id: 'edom-q20',
    legacyId: 'edom-pr3',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguatan kompetensi magister dan integritas akademik',
    dimensiKode: 'F',
    nomor: 20,
    nomorDalamDimensi: 2,
    pertanyaan:
      'Dosen membimbing mahasiswa menyusun argumentasi berbasis bukti dan menggunakan sitasi secara benar.',
    indikator: 'F. Penguatan kompetensi magister & integritas akademik · Butir 2'
  },
  {
    id: 'edom-q21',
    kompetensi: 'Profesional',
    dimensiLamdik: 'Penguatan kompetensi magister dan integritas akademik',
    dimensiKode: 'F',
    nomor: 21,
    nomorDalamDimensi: 3,
    pertanyaan:
      'Perkuliahan menghubungkan pembelajaran, penelitian, dan/atau pengabdian kepada masyarakat dalam konteks Pendidikan Dasar.',
    indikator: 'F. Penguatan kompetensi magister & integritas akademik · Butir 3'
  }
];

export const INITIAL_EDOM_PERIODS: EdomSemesterPeriod[] = [
  {
    id: 'sem-2026-2',
    nama: 'Semester Genap 2026/2027',
    tahunAkademik: '2026/2027',
    semesterType: 'Genap',
    status: 'Buka',
    tanggalMulai: '2026-09-01',
    tanggalSelesai: '2026-11-30',
    totalTargetResponden: 48
  },
  {
    id: 'sem-2026-1',
    nama: 'Semester Ganjil 2026/2027',
    tahunAkademik: '2026/2027',
    semesterType: 'Ganjil',
    status: 'Ditutup',
    tanggalMulai: '2026-02-01',
    tanggalSelesai: '2026-06-30',
    totalTargetResponden: 45
  },
  {
    id: 'sem-2025-2',
    nama: 'Semester Genap 2025/2026',
    tahunAkademik: '2025/2026',
    semesterType: 'Genap',
    status: 'Ditutup',
    tanggalMulai: '2025-09-01',
    tanggalSelesai: '2025-12-20',
    totalTargetResponden: 40
  }
];

export const getEdomKategoriInternal = (
  skor: number
): 'Sangat Rendah' | 'Rendah' | 'Cukup' | 'Baik' | 'Sangat Baik' => {
  if (skor <= 1.8) return 'Sangat Rendah';
  if (skor <= 2.6) return 'Rendah';
  if (skor <= 3.4) return 'Cukup';
  if (skor <= 4.2) return 'Baik';
  return 'Sangat Baik';
};

const EMPTY_DIMENSI_LAMDIK = (): Record<EdomDimensiLamdik, number> => ({
  'Perencanaan dan kesiapan pembelajaran': 0,
  'Penguasaan materi dan relevansi keilmuan': 0,
  'Strategi dan pelaksanaan pembelajaran': 0,
  'Interaksi, komunikasi, dan etika': 0,
  'Penilaian dan umpan balik': 0,
  'Penguatan kompetensi magister dan integritas akademik': 0
});

export const calculateEdomScoreBreakdown = (
  ratings: Record<string, number | 'TB'>
) => {
  const dimSums = EMPTY_DIMENSI_LAMDIK();
  const dimCounts = EMPTY_DIMENSI_LAMDIK();

  const compSums: Record<EdomCompetency, number> = {
    Pedagogik: 0,
    Profesional: 0,
    Kepribadian: 0,
    Sosial: 0
  };
  const compCounts: Record<EdomCompetency, number> = {
    Pedagogik: 0,
    Profesional: 0,
    Kepribadian: 0,
    Sosial: 0
  };

  let totalScore = 0;
  let validItemCount = 0;
  let tbItemCount = 0;

  // Detect whether submission uses legacy 12-item keys (`edom-p1`..) or 21-item keys (`edom-q1`..)
  const hasNewKeys = EDOM_QUESTIONS.some((q) => ratings[q.id] !== undefined);

  EDOM_QUESTIONS.forEach((q) => {
    const raw = hasNewKeys ? ratings[q.id] : q.legacyId ? ratings[q.legacyId] : undefined;
    if (raw === 'TB' || raw === 0) {
      tbItemCount += 1;
      return;
    }
    if (raw === undefined) {
      return;
    }
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 1 || val > 5) {
      tbItemCount += 1;
      return;
    }
    const bounded = Math.min(5, Math.max(1, val));
    dimSums[q.dimensiLamdik] += bounded;
    dimCounts[q.dimensiLamdik] += 1;
    compSums[q.kompetensi] += bounded;
    compCounts[q.kompetensi] += 1;
    totalScore += bounded;
    validItemCount += 1;
  });

  const skorPerDimensiLamdik = EMPTY_DIMENSI_LAMDIK();
  EDOM_DIMENSI_LAMDIK_META.forEach((m) => {
    const c = dimCounts[m.dimensi];
    skorPerDimensiLamdik[m.dimensi] =
      c > 0 ? Math.round((dimSums[m.dimensi] / c) * 100) / 100 : 0;
  });

  const safeCompAvg = (k: EdomCompetency) =>
    compCounts[k] > 0 ? Math.round((compSums[k] / compCounts[k]) * 100) / 100 : 4.5;

  const skorPedagogik = safeCompAvg('Pedagogik');
  const skorProfesional = safeCompAvg('Profesional');
  const skorKepribadian = safeCompAvg('Kepribadian');
  const skorSosial = safeCompAvg('Sosial');

  const skorTotal =
    validItemCount > 0
      ? Math.round((totalScore / validItemCount) * 100) / 100
      : Math.round(
          (skorPedagogik * 0.3 +
            skorProfesional * 0.3 +
            skorKepribadian * 0.2 +
            skorSosial * 0.2) *
            100
        ) / 100;

  const persentaseCapaian =
    validItemCount > 0
      ? Math.round((totalScore / (validItemCount * 5)) * 1000) / 10
      : Math.round((skorTotal / 5) * 1000) / 10;

  return {
    skorPerDimensiLamdik,
    skorPedagogik,
    skorProfesional,
    skorKepribadian,
    skorSosial,
    skorTotal,
    validItemCount,
    tbItemCount,
    persentaseCapaian
  };
};

const buildSeedEdom = (params: {
  id: string;
  periodeId: string;
  semesterNama: string;
  mahasiswaId: string;
  mahasiswaNim: string;
  mahasiswaNama: string;
  dosenId: string;
  dosenNama: string;
  dosenGelar: string;
  dosenNidn: string;
  mataKuliahKode: string;
  mataKuliahNama: string;
  kelasRombel: string;
  sks: number;
  tanggalPengisian: string;
  scores: (number | 'TB')[]; // 21 items
  masukanPositif: string;
  aspekPerbaikan: string;
  saranPerbaikan: string;
  tokenValidasi: string;
  isAnonim: boolean;
}): EdomSubmission => {
  const ratings: Record<string, number | 'TB'> = {};
  EDOM_QUESTIONS.forEach((q, idx) => {
    ratings[q.id] = params.scores[idx] ?? 5;
  });
  const calc = calculateEdomScoreBreakdown(ratings);
  return {
    id: params.id,
    periodeId: params.periodeId,
    semesterNama: params.semesterNama,
    mahasiswaId: params.mahasiswaId,
    mahasiswaNim: params.mahasiswaNim,
    mahasiswaNama: params.mahasiswaNama,
    dosenId: params.dosenId,
    dosenNama: params.dosenNama,
    dosenGelar: params.dosenGelar,
    dosenNidn: params.dosenNidn,
    mataKuliahKode: params.mataKuliahKode,
    mataKuliahNama: params.mataKuliahNama,
    kelasRombel: params.kelasRombel,
    sks: params.sks,
    tanggalPengisian: params.tanggalPengisian,
    ratings,
    skorPerDimensiLamdik: calc.skorPerDimensiLamdik,
    skorPedagogik: calc.skorPedagogik,
    skorProfesional: calc.skorProfesional,
    skorKepribadian: calc.skorKepribadian,
    skorSosial: calc.skorSosial,
    skorTotal: calc.skorTotal,
    validItemCount: calc.validItemCount,
    tbItemCount: calc.tbItemCount,
    persentaseCapaian: calc.persentaseCapaian,
    masukanPositif: params.masukanPositif,
    aspekPerbaikan: params.aspekPerbaikan,
    saranPerbaikan: params.saranPerbaikan,
    tokenValidasi: params.tokenValidasi,
    isAnonim: params.isAnonim
  };
};

export const INITIAL_EDOM_SUBMISSIONS: EdomSubmission[] = [
  buildSeedEdom({
    id: 'sub-edom-001',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-2',
    mahasiswaNim: '2025092002',
    mahasiswaNama: 'Ahmad Faisal',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur',
    dosenGelar: 'S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    mataKuliahKode: 'MKPKP011301',
    mataKuliahNama: 'Kurikulum dan Pembelajaran Pendidikan Dasar',
    kelasRombel: 'Reguler A (2025)',
    sks: 3,
    tanggalPengisian: '2026-10-18 14:22:10',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5],
    masukanPositif:
      'Penyampaian materi OBE sangat mendalam dan sistematis. Diskusi studi kasus kurikulum SD sangat kontekstual dengan implementasi di lapangan.',
    aspekPerbaikan:
      'Unggahan template dokumen modul ajar pada LMS terkadang mendekati jam perkuliahan.',
    saranPerbaikan:
      'Mohon pembagian file template modul ajar di LMS dapat diunggah lebih awal sebelum sesi presentasi kelompok.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP011301-7412',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-002',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-3',
    mahasiswaNim: '2025092003',
    mahasiswaNama: 'Nurwahidah',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur',
    dosenGelar: 'S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    mataKuliahKode: 'MKPKP011301',
    mataKuliahNama: 'Kurikulum dan Pembelajaran Pendidikan Dasar',
    kelasRombel: 'Reguler A (2025)',
    sks: 3,
    tanggalPengisian: '2026-10-19 09:15:45',
    scores: [5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5, 4, 5, 5, 5, 5, 4, 4, 5, 4, 5],
    masukanPositif:
      'Dosen sangat disiplin waktu dan memberikan apresiasi tinggi pada inovasi mahasiswa. Rubrik penilaian sangat jelas.',
    aspekPerbaikan: 'Durasi praktik langsung penyusunan RPS berbasis Capstone dapat diperluas.',
    saranPerbaikan: 'Perbanyak workshop langsung penyusunan RPS berbasis Capstone Design.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP011301-8821',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-003',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-4',
    mahasiswaNim: '2025092004',
    mahasiswaNama: 'Rian Hidayat',
    dosenId: 'dos-1',
    dosenNama: 'Dr. Masnur',
    dosenGelar: 'S.Pd., M.Pd.',
    dosenNidn: '0912058501',
    mataKuliahKode: 'MKPKP011301',
    mataKuliahNama: 'Kurikulum dan Pembelajaran Pendidikan Dasar',
    kelasRombel: 'Reguler A (2025)',
    sks: 3,
    tanggalPengisian: '2026-10-21 16:40:12',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    masukanPositif:
      'Dosen luar biasa menginspirasi, sangat membimbing kami dalam persiapan publikasi artikel tugas akhir.',
    aspekPerbaikan: 'Tidak ada kendala berarti dalam perkuliahan.',
    saranPerbaikan: 'Pertahankan metode pembelajaran interaktif seperti saat ini.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP011301-9932',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-004',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-1',
    mahasiswaNim: '2025092001',
    mahasiswaNama: 'Siti Nur Aisyah',
    dosenId: 'dos-2',
    dosenNama: 'Dr. Drs. Yunus Busa',
    dosenGelar: 'M.Si.',
    dosenNidn: '0915116701',
    mataKuliahKode: 'MKU011202',
    mataKuliahNama: 'Filsafat Ilmu dan Filsafat Pendidikan Dasar',
    kelasRombel: 'Reguler A (2025)',
    sks: 2,
    tanggalPengisian: '2026-10-20 11:05:30',
    scores: [5, 5, 4, 5, 5, 5, 4, 4, 4, 5, 4, 4, 5, 5, 4, 4, 4, 'TB', 5, 5, 5],
    masukanPositif:
      'Wawasan filsafat keilmuan sangat mendalam dan membuka cara berpikir kritis sebagai akademisi magister.',
    aspekPerbaikan: 'Alokasi tanya jawab pasca presentasi kelompok bisa lebih longgar.',
    saranPerbaikan: 'Mohon waktu presentasi kelompok diberikan ruang tanya jawab lebih lama.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKU011202-1049',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-005',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-2',
    mahasiswaNim: '2025092002',
    mahasiswaNama: 'Ahmad Faisal',
    dosenId: 'dos-2',
    dosenNama: 'Dr. Drs. Yunus Busa',
    dosenGelar: 'M.Si.',
    dosenNidn: '0915116701',
    mataKuliahKode: 'MKU011202',
    mataKuliahNama: 'Filsafat Ilmu dan Filsafat Pendidikan Dasar',
    kelasRombel: 'Reguler A (2025)',
    sks: 2,
    tanggalPengisian: '2026-10-22 13:40:00',
    scores: [4, 4, 4, 5, 5, 5, 4, 5, 4, 5, 5, 5, 5, 5, 5, 4, 5, 4, 5, 4, 5],
    masukanPositif:
      'Kewibawaan dan keteladanan Direktur Pascasarjana sangat dirasakan dalam setiap sesi perkuliahan.',
    aspekPerbaikan: 'Ketersediaan ringkasan materi PDF pasca sesi diskusi.',
    saranPerbaikan: 'Materi presentasi slide PowerPoint dapat dibagikan dalam format PDF.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKU011202-2098',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-006',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-2',
    mahasiswaNim: '2025092002',
    mahasiswaNama: 'Ahmad Faisal',
    dosenId: 'dos-15',
    dosenNama: 'Dr. Nurdin',
    dosenGelar: 'M.Si.',
    dosenNidn: '0910077901',
    mataKuliahKode: 'MKPKP012206',
    mataKuliahNama: 'Statistika Pendidikan Dasar Lanjut',
    kelasRombel: 'Reguler A (2025)',
    sks: 3,
    tanggalPengisian: '2026-10-23 10:11:00',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    masukanPositif:
      'Praktikum olah data statistik dengan software SPSS dan R sangat membantu penulisan bab 4 tesis.',
    aspekPerbaikan: 'Durasi sesi laboratorium olah data statistik dapat diperpanjang.',
    saranPerbaikan: 'Alokasi waktu hands-on laboratorium komputer dapat ditambah.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP012206-3341',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-007',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-3',
    mahasiswaNim: '2025092003',
    mahasiswaNama: 'Nurwahidah',
    dosenId: 'dos-15',
    dosenNama: 'Dr. Nurdin',
    dosenGelar: 'M.Si.',
    dosenNidn: '0910077901',
    mataKuliahKode: 'MKPKP012206',
    mataKuliahNama: 'Statistika Pendidikan Dasar Lanjut',
    kelasRombel: 'Reguler A (2025)',
    sks: 3,
    tanggalPengisian: '2026-10-24 15:20:00',
    scores: [5, 5, 4, 5, 5, 5, 4, 4, 5, 5, 5, 5, 5, 5, 4, 5, 4, 4, 5, 4, 5],
    masukanPositif: 'Penjelasan uji asumsi klasik dan regresi ganda sangat aplikatif.',
    aspekPerbaikan: 'Video rekaman tutorial praktik SPSS/R untuk belajar mandiri.',
    saranPerbaikan: 'Diberikan video tutorial rekaman olah data mandiri.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP012206-4412',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-008',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-1',
    mahasiswaNim: '2025092001',
    mahasiswaNama: 'Siti Nur Aisyah',
    dosenId: 'dos-6',
    dosenNama: 'Dr. H. Baharuddin',
    dosenGelar: 'S.Pd., M.Pd.',
    dosenNidn: '0915077201',
    mataKuliahKode: 'MKPKP011203',
    mataKuliahNama: 'Kebijakan dan Kepemimpinan Pendidikan Dasar',
    kelasRombel: 'Reguler B (2025)',
    sks: 2,
    tanggalPengisian: '2026-10-24 08:30:15',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    masukanPositif:
      'Dosen sangat berwibawa, materi kepemimpinan transformasional di sekolah dasar sangat membuka wawasan manajerial.',
    aspekPerbaikan: 'Konfirmasi jadwal perkuliahan pengganti bila ada agenda dinas luar.',
    saranPerbaikan:
      'Waktu kuliah daring jika ada agenda dinas luar agar dikonfirmasi 1 hari sebelumnya.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP011203-5581',
    isAnonim: true
  }),
  buildSeedEdom({
    id: 'sub-edom-009',
    periodeId: 'sem-2026-2',
    semesterNama: 'Semester Genap 2026/2027',
    mahasiswaId: 'mhs-1',
    mahasiswaNim: '2025092001',
    mahasiswaNama: 'Siti Nur Aisyah',
    dosenId: 'dos-11',
    dosenNama: 'Dr. Elihami',
    dosenGelar: 'S.Pd., M.Pd.I., Ph.D.',
    dosenNidn: '0918048201',
    mataKuliahKode: 'MKPKP012209',
    mataKuliahNama: 'Penulisan Karya Tulis Ilmiah dan Etika Akademik',
    kelasRombel: 'Reguler B (2025)',
    sks: 2,
    tanggalPengisian: '2026-10-25 11:15:00',
    scores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    masukanPositif:
      'Bimbingan bedah artikel jurnal internasional bereputasi sangat detail, mahasiswa langsung dibimbing submit ke OJS.',
    aspekPerbaikan: 'Sudah sangat baik.',
    saranPerbaikan: 'Sangat baik, pertahankan standar tinggi penulisan ilmiah.',
    tokenValidasi: 'UNIMEN-EDOM-20262-MKPKP012209-6692',
    isAnonim: true
  })
];

export const getEdomPredikat = (
  skor: number
): 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang' => {
  if (skor >= 4.5) return 'Sangat Baik';
  if (skor >= 4.0) return 'Baik';
  if (skor >= 3.5) return 'Cukup';
  return 'Kurang';
};

export interface EdomDimensiRecapRow {
  kode: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  dimensi: EdomDimensiLamdik;
  jumlahButir: number;
  rerata: number;
  persentaseCapaian: number;
  validCount: number;
  tbCount: number;
  temuanUtama: string;
}

export const computeEdomDimensiRecap = (
  submissions: EdomSubmission[]
): EdomDimensiRecapRow[] => {
  return EDOM_DIMENSI_LAMDIK_META.map((meta) => {
    const qs = EDOM_QUESTIONS.filter((q) => q.dimensiLamdik === meta.dimensi);
    let sum = 0;
    let validCount = 0;
    let tbCount = 0;

    submissions.forEach((sub) => {
      const hasNew = EDOM_QUESTIONS.some((q) => sub.ratings?.[q.id] !== undefined);
      qs.forEach((q) => {
        const raw = hasNew
          ? sub.ratings?.[q.id]
          : q.legacyId
            ? sub.ratings?.[q.legacyId]
            : undefined;
        if (raw === 'TB' || raw === 0) {
          tbCount += 1;
          return;
        }
        if (raw === undefined) return;
        const val = Number(raw);
        if (Number.isFinite(val) && val >= 1 && val <= 5) {
          sum += val;
          validCount += 1;
        } else {
          tbCount += 1;
        }
      });
    });

    const rerata = validCount > 0 ? Math.round((sum / validCount) * 100) / 100 : 0;
    const persentaseCapaian =
      validCount > 0 ? Math.round((sum / (validCount * 5)) * 1000) / 10 : 0;

    let temuanUtama = 'Belum ada data responden.';
    if (validCount > 0) {
      if (rerata >= 4.21) {
        temuanUtama = `Kategori Internal Sangat Baik (${persentaseCapaian}%) · Pertahankan praktik baik pada RPS/asesmen.`;
      } else if (rerata >= 3.41) {
        temuanUtama = `Kategori Internal Baik (${persentaseCapaian}%) · Tingkatkan konsistensi pelaksanaan & umpan balik.`;
      } else {
        temuanUtama = `Di bawah target internal (${rerata.toFixed(2)}) · Prioritaskan pembinaan dosen & revisi RPS.`;
      }
    }

    return {
      kode: meta.kode,
      dimensi: meta.dimensi,
      jumlahButir: meta.jumlahButir,
      rerata,
      persentaseCapaian,
      validCount,
      tbCount,
      temuanUtama
    };
  });
};

export const generateDosenEdomSummaries = (
  dosenList: Dosen[],
  mataKuliahList: MataKuliah[],
  submissions: EdomSubmission[],
  periodeId: string
): DosenEdomSummary[] => {
  const filteredSubs = submissions.filter((s) => s.periodeId === periodeId);

  return dosenList.map((dosen) => {
    const dosenSubs = filteredSubs.filter((s) => s.dosenId === dosen.id);
    const mkDiampu = mataKuliahList.filter(
      (m) => m.dosenPengampuIds?.includes(dosen.id) || m.koordinatorId === dosen.id
    );

    const targetResponden = Math.max(12 * (mkDiampu.length || 1), 12);
    const totalResponden = dosenSubs.length;
    const persentaseResponden =
      Math.min(100, Math.round((totalResponden / targetResponden) * 100 * 10) / 10);

    let avgPedagogik = 4.2;
    let avgProfesional = 4.3;
    let avgKepribadian = 4.4;
    let avgSosial = 4.3;
    let avgTotal = 4.3;

    if (dosenSubs.length > 0) {
      const sumPed = dosenSubs.reduce((acc, cur) => acc + cur.skorPedagogik, 0);
      const sumProf = dosenSubs.reduce((acc, cur) => acc + cur.skorProfesional, 0);
      const sumKep = dosenSubs.reduce((acc, cur) => acc + cur.skorKepribadian, 0);
      const sumSos = dosenSubs.reduce((acc, cur) => acc + cur.skorSosial, 0);
      const sumTot = dosenSubs.reduce((acc, cur) => acc + cur.skorTotal, 0);

      avgPedagogik = Math.round((sumPed / dosenSubs.length) * 100) / 100;
      avgProfesional = Math.round((sumProf / dosenSubs.length) * 100) / 100;
      avgKepribadian = Math.round((sumKep / dosenSubs.length) * 100) / 100;
      avgSosial = Math.round((sumSos / dosenSubs.length) * 100) / 100;
      avgTotal = Math.round((sumTot / dosenSubs.length) * 100) / 100;
    }

    const persentaseCapaian = Math.round((avgTotal / 5) * 1000) / 10;

    const feedbackList = dosenSubs
      .filter((s) => s.masukanPositif || s.aspekPerbaikan || s.saranPerbaikan)
      .map((s) => ({
        id: s.id,
        mataKuliahNama: s.mataKuliahNama,
        kelasRombel: s.kelasRombel,
        masukanPositif: s.masukanPositif,
        aspekPerbaikan: s.aspekPerbaikan,
        saranPerbaikan: s.saranPerbaikan,
        tanggal: s.tanggalPengisian,
        skorTotal: s.skorTotal
      }));

    return {
      dosenId: dosen.id,
      dosenNama: dosen.nama,
      dosenGelar: dosen.gelar,
      nidn: dosen.nidn,
      keahlian: dosen.keahlian,
      mataKuliahList: mkDiampu.map((m) => ({
        kode: m.kode,
        nama: m.nama,
        sks: m.sks,
        semester: m.semester
      })),
      totalResponden,
      totalTargetResponden: targetResponden,
      persentaseResponden,
      skorPedagogik: avgPedagogik,
      skorProfesional: avgProfesional,
      skorKepribadian: avgKepribadian,
      skorSosial: avgSosial,
      skorAkhir: avgTotal,
      persentaseCapaian,
      predikat: getEdomPredikat(avgTotal),
      kategoriInternal: getEdomKategoriInternal(avgTotal),
      feedbackList
    };
  });
};
