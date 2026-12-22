import {
  SurveiDimensiLayanan,
  SurveiDimensiMeta,
  SurveiKepuasanPeriod,
  SurveiKepuasanQuestion,
  SurveiKepuasanSubmission,
  KelompokRespondenPelayanan,
  FrekuensiPenggunaanLayanan
} from '../types/surveiKepuasan';

export const LAYANAN_AKADEMIK_OPTIONS: string[] = [
  'Informasi akademik',
  'Registrasi/KRS',
  'Jadwal/perkuliahan',
  'Bimbingan akademik/tesis',
  'Administrasi surat',
  'Nilai/KHS/transkrip',
  'LMS/teknologi',
  'Perpustakaan/sumber belajar',
  'Pengaduan'
];

export const KELOMPOK_RESPONDEN_PELAYANAN: KelompokRespondenPelayanan[] = [
  'Mahasiswa',
  'Dosen',
  'Tendik',
  'Alumni'
];

export const FREKUENSI_PENGGUNAAN_OPTIONS: FrekuensiPenggunaanLayanan[] = [
  'Sering',
  'Kadang-kadang',
  'Satu kali',
  'Tidak menggunakan'
];

export const SURVEI_DIMENSI_META: SurveiDimensiMeta[] = [
  {
    dimensi: 'Keandalan dan ketepatan',
    kode: 'KDL',
    shortLabel: 'Keandalan',
    deskripsi: 'Akurasi informasi akademik, ketepatan waktu penyelesaian layanan, konsistensi jadwal/prosedur, dan perbaikan kesalahan administrasi.',
    jumlahButir: 4,
    targetPersen: 75
  },
  {
    dimensi: 'Daya tanggap',
    kode: 'DTG',
    shortLabel: 'Daya Tanggap',
    deskripsi: 'Kecepatan respons petugas/dosen, kemudahan saluran komunikasi, tindak lanjut keluhan, dan informasi perkembangan permohonan.',
    jumlahButir: 4,
    targetPersen: 75
  },
  {
    dimensi: 'Kepastian dan kompetensi',
    kode: 'KPK',
    shortLabel: 'Kepastian',
    deskripsi: 'Pemahaman prosedur petugas, transparansi biaya/waktu/alur layanan, serta kecermatan dan tanggung jawab penanganan dokumen.',
    jumlahButir: 3,
    targetPersen: 75
  },
  {
    dimensi: 'Empati dan aksesibilitas',
    kode: 'EMP',
    shortLabel: 'Empati & Akses',
    deskripsi: 'Pelayanan sopan/adil/bebas diskriminasi, perhatian pada kebutuhan beragam, kesesuaian jam layanan, dan bantuan layanan digital.',
    jumlahButir: 4,
    targetPersen: 75
  },
  {
    dimensi: 'Sarana, sistem, dan informasi',
    kode: 'SSI',
    shortLabel: 'Sarana & Sistem',
    deskripsi: 'Keterjangkauan informasi layanan, dukungan sistem informasi/LMS, kelayakan sarana fisik/jaringan, dan kemudahan formulir layanan.',
    jumlahButir: 4,
    targetPersen: 75
  },
  {
    dimensi: 'Kepuasan dan kepercayaan',
    kode: 'KPKP',
    shortLabel: 'Kepuasan & Kepercayaan',
    deskripsi: 'Kepuasan menyeluruh, kepercayaan keamanan data/permohonan, kesediaan menggunakan kembali, dan kesediaan merekomendasikan.',
    jumlahButir: 4,
    targetPersen: 75
  }
];

export const SURVEI_KEPUASAN_QUESTIONS: SurveiKepuasanQuestion[] = [
  // A. Keandalan dan ketepatan (4 butir)
  {
    id: 'skm-q1',
    nomor: 1,
    nomorDalamDimensi: 1,
    dimensi: 'Keandalan dan ketepatan',
    dimensiKode: 'KDL',
    pertanyaan: 'Informasi akademik yang diberikan akurat dan konsisten.',
    indikator: 'Keandalan & ketepatan · Butir 1'
  },
  {
    id: 'skm-q2',
    nomor: 2,
    nomorDalamDimensi: 2,
    dimensi: 'Keandalan dan ketepatan',
    dimensiKode: 'KDL',
    pertanyaan: 'Proses layanan diselesaikan sesuai waktu yang diinformasikan.',
    indikator: 'Keandalan & ketepatan · Butir 2'
  },
  {
    id: 'skm-q3',
    nomor: 3,
    nomorDalamDimensi: 3,
    dimensi: 'Keandalan dan ketepatan',
    dimensiKode: 'KDL',
    pertanyaan: 'Jadwal, prosedur, dan persyaratan layanan diterapkan secara konsisten.',
    indikator: 'Keandalan & ketepatan · Butir 3'
  },
  {
    id: 'skm-q4',
    nomor: 4,
    nomorDalamDimensi: 4,
    dimensi: 'Keandalan dan ketepatan',
    dimensiKode: 'KDL',
    pertanyaan: 'Kesalahan administrasi ditangani dan diperbaiki dengan baik.',
    indikator: 'Keandalan & ketepatan · Butir 4'
  },

  // B. Daya tanggap (4 butir)
  {
    id: 'skm-q5',
    nomor: 5,
    nomorDalamDimensi: 1,
    dimensi: 'Daya tanggap',
    dimensiKode: 'DTG',
    pertanyaan: 'Petugas/dosen merespons pertanyaan atau permohonan layanan dalam waktu yang wajar.',
    indikator: 'Daya tanggap · Butir 1'
  },
  {
    id: 'skm-q6',
    nomor: 6,
    nomorDalamDimensi: 2,
    dimensi: 'Daya tanggap',
    dimensiKode: 'DTG',
    pertanyaan: 'Prodi menyediakan saluran komunikasi yang mudah diakses.',
    indikator: 'Daya tanggap · Butir 2'
  },
  {
    id: 'skm-q7',
    nomor: 7,
    nomorDalamDimensi: 3,
    dimensi: 'Daya tanggap',
    dimensiKode: 'DTG',
    pertanyaan: 'Keluhan atau kendala ditindaklanjuti dengan jelas.',
    indikator: 'Daya tanggap · Butir 3'
  },
  {
    id: 'skm-q8',
    nomor: 8,
    nomorDalamDimensi: 4,
    dimensi: 'Daya tanggap',
    dimensiKode: 'DTG',
    pertanyaan: 'Pengguna memperoleh informasi perkembangan permohonan layanan.',
    indikator: 'Daya tanggap · Butir 4'
  },

  // C. Kepastian dan kompetensi (3 butir)
  {
    id: 'skm-q9',
    nomor: 9,
    nomorDalamDimensi: 1,
    dimensi: 'Kepastian dan kompetensi',
    dimensiKode: 'KPK',
    pertanyaan: 'Petugas memahami prosedur dan mampu menjelaskan persyaratan layanan.',
    indikator: 'Kepastian & kompetensi · Butir 1'
  },
  {
    id: 'skm-q10',
    nomor: 10,
    nomorDalamDimensi: 2,
    dimensi: 'Kepastian dan kompetensi',
    dimensiKode: 'KPK',
    pertanyaan: 'Informasi mengenai biaya (jika ada), waktu, dan alur layanan disampaikan secara transparan.',
    indikator: 'Kepastian & kompetensi · Butir 2'
  },
  {
    id: 'skm-q11',
    nomor: 11,
    nomorDalamDimensi: 3,
    dimensi: 'Kepastian dan kompetensi',
    dimensiKode: 'KPK',
    pertanyaan: 'Data dan dokumen akademik ditangani secara cermat dan bertanggung jawab.',
    indikator: 'Kepastian & kompetensi · Butir 3'
  },

  // D. Empati dan aksesibilitas (4 butir)
  {
    id: 'skm-q12',
    nomor: 12,
    nomorDalamDimensi: 1,
    dimensi: 'Empati dan aksesibilitas',
    dimensiKode: 'EMP',
    pertanyaan: 'Pengguna dilayani dengan sopan, adil, dan tanpa diskriminasi.',
    indikator: 'Empati & aksesibilitas · Butir 1'
  },
  {
    id: 'skm-q13',
    nomor: 13,
    nomorDalamDimensi: 2,
    dimensi: 'Empati dan aksesibilitas',
    dimensiKode: 'EMP',
    pertanyaan: 'Prodi memperhatikan kebutuhan pengguna dengan kondisi atau kebutuhan layanan yang berbeda.',
    indikator: 'Empati & aksesibilitas · Butir 2'
  },
  {
    id: 'skm-q14',
    nomor: 14,
    nomorDalamDimensi: 3,
    dimensi: 'Empati dan aksesibilitas',
    dimensiKode: 'EMP',
    pertanyaan: 'Saluran dan jam layanan sesuai dengan kebutuhan pengguna.',
    indikator: 'Empati & aksesibilitas · Butir 3'
  },
  {
    id: 'skm-q15',
    nomor: 15,
    nomorDalamDimensi: 4,
    dimensi: 'Empati dan aksesibilitas',
    dimensiKode: 'EMP',
    pertanyaan: 'Pengguna memperoleh bantuan ketika mengalami kesulitan mengakses layanan digital.',
    indikator: 'Empati & aksesibilitas · Butir 4'
  },

  // E. Sarana, sistem, dan informasi (4 butir)
  {
    id: 'skm-q16',
    nomor: 16,
    nomorDalamDimensi: 1,
    dimensi: 'Sarana, sistem, dan informasi',
    dimensiKode: 'SSI',
    pertanyaan: 'Informasi layanan mudah ditemukan dan dipahami.',
    indikator: 'Sarana, sistem, & informasi · Butir 1'
  },
  {
    id: 'skm-q17',
    nomor: 17,
    nomorDalamDimensi: 2,
    dimensi: 'Sarana, sistem, dan informasi',
    dimensiKode: 'SSI',
    pertanyaan: 'Sistem informasi/LMS yang digunakan mendukung proses akademik.',
    indikator: 'Sarana, sistem, & informasi · Butir 2'
  },
  {
    id: 'skm-q18',
    nomor: 18,
    nomorDalamDimensi: 3,
    dimensi: 'Sarana, sistem, dan informasi',
    dimensiKode: 'SSI',
    pertanyaan: 'Sarana layanan (ruang, perangkat, jaringan, dan kanal digital) memadai.',
    indikator: 'Sarana, sistem, & informasi · Butir 3'
  },
  {
    id: 'skm-q19',
    nomor: 19,
    nomorDalamDimensi: 4,
    dimensi: 'Sarana, sistem, dan informasi',
    dimensiKode: 'SSI',
    pertanyaan: 'Dokumen atau formulir layanan tersedia dalam format yang mudah digunakan.',
    indikator: 'Sarana, sistem, & informasi · Butir 4'
  },

  // F. Kepuasan dan kepercayaan (4 butir)
  {
    id: 'skm-q20',
    nomor: 20,
    nomorDalamDimensi: 1,
    dimensi: 'Kepuasan dan kepercayaan',
    dimensiKode: 'KPKP',
    pertanyaan: 'Secara keseluruhan saya puas terhadap pelayanan akademik yang diterima.',
    indikator: 'Kepuasan & kepercayaan · Butir 1'
  },
  {
    id: 'skm-q21',
    nomor: 21,
    nomorDalamDimensi: 2,
    dimensi: 'Kepuasan dan kepercayaan',
    dimensiKode: 'KPKP',
    pertanyaan: 'Saya percaya bahwa permohonan dan data akademik ditangani secara aman.',
    indikator: 'Kepuasan & kepercayaan · Butir 2'
  },
  {
    id: 'skm-q22',
    nomor: 22,
    nomorDalamDimensi: 3,
    dimensi: 'Kepuasan dan kepercayaan',
    dimensiKode: 'KPKP',
    pertanyaan: 'Saya bersedia menggunakan kembali layanan akademik yang tersedia.',
    indikator: 'Kepuasan & kepercayaan · Butir 3'
  },
  {
    id: 'skm-q23',
    nomor: 23,
    nomorDalamDimensi: 4,
    dimensi: 'Kepuasan dan kepercayaan',
    dimensiKode: 'KPKP',
    pertanyaan: 'Saya bersedia merekomendasikan kualitas layanan akademik Program Studi kepada pihak lain.',
    indikator: 'Kepuasan & kepercayaan · Butir 4'
  }
];

export const getKategoriInterpretasiInternal = (
  skor: number
): 'Sangat Rendah' | 'Rendah' | 'Cukup' | 'Baik' | 'Sangat Baik' => {
  if (skor <= 1.8) return 'Sangat Rendah';
  if (skor <= 2.6) return 'Rendah';
  if (skor <= 3.4) return 'Cukup';
  if (skor <= 4.2) return 'Baik';
  return 'Sangat Baik';
};

const EMPTY_DIMENSI_RECORD = (): Record<SurveiDimensiLayanan, number> => ({
  'Keandalan dan ketepatan': 0,
  'Daya tanggap': 0,
  'Kepastian dan kompetensi': 0,
  'Empati dan aksesibilitas': 0,
  'Sarana, sistem, dan informasi': 0,
  'Kepuasan dan kepercayaan': 0
});

// Helper to normalize legacy saved records if localStorage had old 6-dimension keys
export const normalizeDimensiRecord = (
  raw?: Record<string, number>
): Record<SurveiDimensiLayanan, number> => {
  const out = EMPTY_DIMENSI_RECORD();
  if (!raw) return out;
  out['Keandalan dan ketepatan'] =
    raw['Keandalan dan ketepatan'] ?? raw['Keandalan (Reliability)'] ?? 0;
  out['Daya tanggap'] =
    raw['Daya tanggap'] ?? raw['Daya Tanggap (Responsiveness)'] ?? 0;
  out['Kepastian dan kompetensi'] =
    raw['Kepastian dan kompetensi'] ?? raw['Kepastian (Assurance)'] ?? 0;
  out['Empati dan aksesibilitas'] =
    raw['Empati dan aksesibilitas'] ?? raw['Empati (Empathy)'] ?? 0;
  out['Sarana, sistem, dan informasi'] =
    raw['Sarana, sistem, dan informasi'] ?? raw['Sarana & Digital (Tangible)'] ?? 0;
  out['Kepuasan dan kepercayaan'] =
    raw['Kepuasan dan kepercayaan'] ?? raw['Riset & Publikasi'] ?? 0;
  return out;
};

export const calculateSurveiScores = (
  ratings: Record<string, number | 'TB'>,
  harapanRatings?: Record<string, number>,
  includeHarapan = false
) => {
  const sumPerDimensi = EMPTY_DIMENSI_RECORD();
  const countPerDimensi = EMPTY_DIMENSI_RECORD();
  const sumHarapanPerDimensi = EMPTY_DIMENSI_RECORD();
  const countHarapanPerDimensi = EMPTY_DIMENSI_RECORD();

  let totalScore = 0;
  let validCountTotal = 0;
  let tbCountTotal = 0;

  SURVEI_KEPUASAN_QUESTIONS.forEach((q) => {
    const raw = ratings[q.id];
    if (raw === 'TB' || raw === 0) {
      tbCountTotal += 1;
      return;
    }
    const val = Number(raw ?? 4);
    if (!Number.isFinite(val) || val < 1 || val > 5) {
      tbCountTotal += 1;
      return;
    }
    const bounded = Math.min(5, Math.max(1, val));
    sumPerDimensi[q.dimensi] += bounded;
    countPerDimensi[q.dimensi] += 1;
    totalScore += bounded;
    validCountTotal += 1;

    if (includeHarapan && harapanRatings) {
      const hRaw = Number(harapanRatings[q.id] ?? 0);
      if (Number.isFinite(hRaw) && hRaw >= 1 && hRaw <= 5) {
        sumHarapanPerDimensi[q.dimensi] += hRaw;
        countHarapanPerDimensi[q.dimensi] += 1;
      }
    }
  });

  const skorPerDimensi = EMPTY_DIMENSI_RECORD();
  const harapanPerDimensi = EMPTY_DIMENSI_RECORD();
  const gapPerDimensi = EMPTY_DIMENSI_RECORD();

  SURVEI_DIMENSI_META.forEach((m) => {
    const cnt = countPerDimensi[m.dimensi];
    const avgKinerja =
      cnt > 0 ? Math.round((sumPerDimensi[m.dimensi] / cnt) * 100) / 100 : 0;
    skorPerDimensi[m.dimensi] = avgKinerja;

    if (includeHarapan) {
      const hCnt = countHarapanPerDimensi[m.dimensi];
      const avgHarapan =
        hCnt > 0 ? Math.round((sumHarapanPerDimensi[m.dimensi] / hCnt) * 100) / 100 : 0;
      harapanPerDimensi[m.dimensi] = avgHarapan;
      gapPerDimensi[m.dimensi] =
        cnt > 0 && hCnt > 0
          ? Math.round((avgKinerja - avgHarapan) * 100) / 100
          : 0;
    }
  });

  const skorRataRata =
    validCountTotal > 0 ? Math.round((totalScore / validCountTotal) * 100) / 100 : 0;
  // Indeks capaian = (total skor aktual / (jumlah jawaban valid * 5)) * 100%
  const indeksKepuasanPersen =
    validCountTotal > 0
      ? Math.round((totalScore / (validCountTotal * 5)) * 1000) / 10
      : 0;

  return {
    skorPerDimensi,
    harapanPerDimensi: includeHarapan ? harapanPerDimensi : undefined,
    gapPerDimensi: includeHarapan ? gapPerDimensi : undefined,
    validCountTotal,
    tbCountTotal,
    skorRataRata,
    indeksKepuasanPersen
  };
};

export const INITIAL_SURVEI_PERIODS: SurveiKepuasanPeriod[] = [
  {
    id: 'skm-2025-1',
    nama: 'Survei Layanan Semester Ganjil 2025/2026',
    kodeSiklus: 'SKM-2025-1',
    tahunAkademik: '2025/2026',
    semesterType: 'Ganjil',
    status: 'Ditutup',
    tanggalMulai: '2025-11-15',
    tanggalSelesai: '2025-12-20',
    targetResponden: 32,
    keterangan: 'Evaluasi layanan akademik awal angkatan Pioneer 2025/2025.'
  },
  {
    id: 'skm-2025-2',
    nama: 'Survei Layanan Semester Genap 2025/2026',
    kodeSiklus: 'SKM-2025-2',
    tahunAkademik: '2025/2026',
    semesterType: 'Genap',
    status: 'Ditutup',
    tanggalMulai: '2026-05-10',
    tanggalSelesai: '2026-06-25',
    targetResponden: 32,
    keterangan: 'Evaluasi layanan pembelajaran, seminar proposal, & akses referensi digital.'
  },
  {
    id: 'skm-2026-1',
    nama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kodeSiklus: 'SKM-2026-1',
    tahunAkademik: '2026/2027',
    semesterType: 'Ganjil',
    status: 'Buka',
    tanggalMulai: '2026-10-20',
    tanggalSelesai: '2026-12-15',
    targetResponden: 65,
    keterangan: 'Instrumen 23 butir (6 dimensi) + opsi TB & analisis gap harapan-kinerja untuk persiapan akreditasi LAMDIK.'
  }
];

const buildSeedSubmission = (params: {
  id: string;
  periodeId: string;
  periodeNama: string;
  kelompokResponden: KelompokRespondenPelayanan;
  layananDigunakan: string[];
  frekuensiPenggunaan: FrekuensiPenggunaanLayanan;
  mahasiswaId: string;
  mahasiswaNim: string;
  mahasiswaNama: string;
  angkatan: string;
  semester: number;
  konsentrasi: string;
  tanggalPengisian: string;
  scores: (number | 'TB')[]; // 23 items
  harapanScores?: number[]; // 23 items
  aspekPositif: string;
  saranPerbaikan: string;
  harapanPerubahan: string;
  saluranBelumTersedia: string;
  dimensiPrioritasPerbaikan: SurveiDimensiLayanan;
  isAnonim: boolean;
  tokenValidasi: string;
  statusTindakLanjut: SurveiKepuasanSubmission['statusTindakLanjut'];
  catatanTindakLanjutKaprodi?: string;
  tanggalTindakLanjut?: string;
}): SurveiKepuasanSubmission => {
  const ratings: Record<string, number | 'TB'> = {};
  const harapanRatings: Record<string, number> = {};
  const includeHarapan = Boolean(params.harapanScores && params.harapanScores.length === 23);

  SURVEI_KEPUASAN_QUESTIONS.forEach((q, idx) => {
    ratings[q.id] = params.scores[idx] ?? 4;
    if (includeHarapan && params.harapanScores) {
      harapanRatings[q.id] = params.harapanScores[idx] ?? 5;
    }
  });

  const calc = calculateSurveiScores(ratings, harapanRatings, includeHarapan);

  return {
    id: params.id,
    periodeId: params.periodeId,
    periodeNama: params.periodeNama,
    kelompokResponden: params.kelompokResponden,
    layananDigunakan: params.layananDigunakan,
    frekuensiPenggunaan: params.frekuensiPenggunaan,
    mahasiswaId: params.mahasiswaId,
    mahasiswaNim: params.mahasiswaNim,
    mahasiswaNama: params.mahasiswaNama,
    angkatan: params.angkatan,
    semester: params.semester,
    konsentrasi: params.konsentrasi,
    tanggalPengisian: params.tanggalPengisian,
    ratings,
    harapanRatings: includeHarapan ? harapanRatings : undefined,
    includeHarapan,
    skorPerDimensi: calc.skorPerDimensi,
    harapanPerDimensi: calc.harapanPerDimensi,
    gapPerDimensi: calc.gapPerDimensi,
    validCountTotal: calc.validCountTotal,
    tbCountTotal: calc.tbCountTotal,
    skorRataRata: calc.skorRataRata,
    indeksKepuasanPersen: calc.indeksKepuasanPersen,
    aspekPositif: params.aspekPositif,
    saranPerbaikan: params.saranPerbaikan,
    harapanPerubahan: params.harapanPerubahan,
    saluranBelumTersedia: params.saluranBelumTersedia,
    dimensiPrioritasPerbaikan: params.dimensiPrioritasPerbaikan,
    isAnonim: params.isAnonim,
    tokenValidasi: params.tokenValidasi,
    statusTindakLanjut: params.statusTindakLanjut,
    catatanTindakLanjutKaprodi: params.catatanTindakLanjutKaprodi,
    tanggalTindakLanjut: params.tanggalTindakLanjut
  };
};

export const INITIAL_SURVEI_SUBMISSIONS: SurveiKepuasanSubmission[] = [
  // Periode 1: Ganjil 2025/2026
  buildSeedSubmission({
    id: 'skm-sub-01',
    periodeId: 'skm-2025-1',
    periodeNama: 'Survei Layanan Semester Ganjil 2025/2026',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Informasi akademik', 'Registrasi/KRS', 'Jadwal/perkuliahan', 'LMS/teknologi'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-02',
    mahasiswaNim: '732586122001',
    mahasiswaNama: 'Asri',
    angkatan: '2025/2025',
    semester: 1,
    konsentrasi: 'Pembelajaran Bahasa Indonesia SD',
    tanggalPengisian: '2025-12-04 10:15:00',
    scores: [4, 4, 4, 'TB', 4, 4, 3, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 3, 4, 4, 4, 4, 4],
    harapanScores: [5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Informasi perkuliahan dan kontrak kuliah OBE disampaikan jelas sejak awal semester.',
    saranPerbaikan: 'Penelusuran perkembangan permohonan surat izin penelitian mohon dibuatkan notifikasi status.',
    harapanPerubahan: 'Pelacakan status pengajuan surat akademik secara real-time di dasbor mahasiswa.',
    saluranBelumTersedia: 'Kanal pelacakan progres persuratan dan pengaduan terintegrasi.',
    dimensiPrioritasPerbaikan: 'Daya tanggap',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20251-8201',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Notifikasi pemrosesan surat akademik dan SLA <= 2 hari kerja telah diaktifkan pada SIMPRODI.',
    tanggalTindakLanjut: '2026-01-12'
  }),
  buildSeedSubmission({
    id: 'skm-sub-02',
    periodeId: 'skm-2025-1',
    periodeNama: 'Survei Layanan Semester Ganjil 2025/2026',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Informasi akademik', 'Jadwal/perkuliahan', 'Perpustakaan/sumber belajar'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-03',
    mahasiswaNim: '732586122017',
    mahasiswaNama: 'Sudarsi Surya Dharma',
    angkatan: '2025/2025',
    semester: 1,
    konsentrasi: 'Pembelajaran Matematika SD',
    tanggalPengisian: '2025-12-08 14:40:00',
    scores: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 3, 4, 4, 5, 4, 4],
    harapanScores: [5, 5, 5, 4, 5, 5, 4, 4, 5, 5, 5, 5, 4, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5],
    aspekPositif: 'Dosen dan petugas sangat ramah serta adil dalam melayani konsultasi akademik.',
    saranPerbaikan: 'Kestabilan Wi-Fi dan ketersediaan titik daya listrik di ruang kuliah lantai 2 pascasarjana.',
    harapanPerubahan: 'Pemeliharaan berkala ruang belajar dan jaringan internet pascasarjana.',
    saluranBelumTersedia: 'Formulir pelaporan kendala fasilitas ruang kuliah.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20251-8204',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Access point tambahan dan instalasi jalur daya ruang pascasarjana telah diperbarui.',
    tanggalTindakLanjut: '2026-01-20'
  }),

  // Periode 2: Genap 2025/2026
  buildSeedSubmission({
    id: 'skm-sub-03',
    periodeId: 'skm-2025-2',
    periodeNama: 'Survei Layanan Semester Genap 2025/2026',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Bimbingan akademik/tesis', 'Nilai/KHS/transkrip', 'LMS/teknologi', 'Perpustakaan/sumber belajar'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-04',
    mahasiswaNim: '732586122006',
    mahasiswaNama: 'Azzizah Muliyawati',
    angkatan: '2025/2025',
    semester: 2,
    konsentrasi: 'Pembelajaran IPA SD',
    tanggalPengisian: '2026-06-02 09:20:00',
    scores: [5, 4, 5, 4, 4, 4, 4, 4, 5, 4, 5, 5, 5, 4, 4, 4, 5, 4, 4, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Keamanan data nilai/KHS dan transparansi alur bimbingan proposal sangat baik.',
    saranPerbaikan: 'Panduan format dokumen layanan dan template tesis agar lebih mudah ditemukan.',
    harapanPerubahan: 'Pusat unduhan templat resmi satu pintu di SIMPRODI.',
    saluranBelumTersedia: 'Layanan klinik Turnitin mandiri akhir pekan.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20252-4119',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Template pengajuan dan integrasi laporan skor Turnitin telah tersedia di Repositori & Jurnal Akademik.',
    tanggalTindakLanjut: '2026-07-05'
  }),
  buildSeedSubmission({
    id: 'skm-sub-04',
    periodeId: 'skm-2025-2',
    periodeNama: 'Survei Layanan Semester Genap 2025/2026',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Bimbingan akademik/tesis', 'Administrasi surat', 'Informasi akademik'],
    frekuensiPenggunaan: 'Kadang-kadang',
    mahasiswaId: 'mhs-25-05',
    mahasiswaNim: '732586122005',
    mahasiswaNama: 'Jusriana',
    angkatan: '2025/2025',
    semester: 2,
    konsentrasi: 'Pembelajaran PKn SD',
    tanggalPengisian: '2026-06-11 16:05:00',
    scores: [4, 5, 4, 'TB', 4, 4, 'TB', 4, 4, 4, 5, 5, 5, 4, 4, 4, 4, 4, 4, 5, 5, 5, 4],
    harapanScores: [5, 5, 5, 4, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Empati layanan bagi mahasiswa yang bertugas sebagai guru di daerah sangat membantu.',
    saranPerbaikan: 'Penjelasan alur biaya dan tahapan yudisium agar dirangkum dalam satu infografis SOP.',
    harapanPerubahan: 'Ringkasan SOP ujian seminar hasil hingga yudisium berbasis PDF.',
    saluranBelumTersedia: 'FAQ layanan administrasi tugas akhir.',
    dimensiPrioritasPerbaikan: 'Kepastian dan kompetensi',
    isAnonim: true,
    tokenValidasi: 'UNIMEN-SKM-20252-4132',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Infografis alur seminar, ujian tutup, dan syarat yudisium telah dipublikasikan pada dasbor mahasiswa.',
    tanggalTindakLanjut: '2026-07-18'
  }),

  // Periode 3 (Aktif): Ganjil 2026/2027 - Mahasiswa, Dosen, Tendik
  buildSeedSubmission({
    id: 'skm-sub-05',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Informasi akademik', 'Bimbingan akademik/tesis', 'Administrasi surat', 'LMS/teknologi'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-02',
    mahasiswaNim: '732586122001',
    mahasiswaNama: 'Asri',
    angkatan: '2025/2025',
    semester: 4,
    konsentrasi: 'Pembelajaran Bahasa Indonesia SD',
    tanggalPengisian: '2026-11-02 11:10:00',
    scores: [5, 5, 5, 4, 5, 5, 4, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Proses penjadwalan seminar hasil, sinkronisasi LoA Sinta 2, dan respons bimbingan tesis sangat cepat.',
    saranPerbaikan: 'Pertahankan SLA koreksi naskah tesis di bawah 3 hari kerja menjelang yudisium.',
    harapanPerubahan: 'Layanan pengesahan digital satu klik untuk berkas bebas pustaka dan ujian.',
    saluranBelumTersedia: 'Integrasi notifikasi WhatsApp otomatis saat status dokumen berubah.',
    dimensiPrioritasPerbaikan: 'Daya tanggap',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20261-9011',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'SLA audit bimbingan <= 48 jam dipantau rutin melalui dasbor Audit Bimbingan Tesis Kaprodi.',
    tanggalTindakLanjut: '2026-11-05'
  }),
  buildSeedSubmission({
    id: 'skm-sub-06',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Bimbingan akademik/tesis', 'LMS/teknologi', 'Perpustakaan/sumber belajar'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-03',
    mahasiswaNim: '732586122017',
    mahasiswaNama: 'Sudarsi Surya Dharma',
    angkatan: '2025/2025',
    semester: 4,
    konsentrasi: 'Pembelajaran Matematika SD',
    tanggalPengisian: '2026-11-04 15:25:00',
    scores: [5, 5, 4, 4, 4, 4, 4, 4, 5, 4, 5, 5, 5, 4, 4, 4, 5, 4, 4, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Modul Jurnal Akademik dengan kontrol versi mempermudah pelacakan revisi bersama dua pembimbing.',
    saranPerbaikan: 'Kejelasan jadwal bantuan teknis layanan digital di luar jam kerja reguler (Sabtu).',
    harapanPerubahan: 'Petugas piket helpdesk digital khusus kelas akhir pekan.',
    saluranBelumTersedia: 'Jadwal helpdesk LMS pada hari Sabtu.',
    dimensiPrioritasPerbaikan: 'Empati dan aksesibilitas',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20261-9024',
    statusTindakLanjut: 'Dalam Perbaikan',
    catatanTindakLanjutKaprodi: 'Penjadwalan piket admin layanan digital hari Sabtu sedang difinalkan bersama UPPS.',
    tanggalTindakLanjut: '2026-11-07'
  }),
  buildSeedSubmission({
    id: 'skm-sub-07',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Administrasi surat', 'Nilai/KHS/transkrip', 'Bimbingan akademik/tesis'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'mhs-25-06',
    mahasiswaNim: '732586122019',
    mahasiswaNama: 'Musriani',
    angkatan: '2025/2025',
    semester: 4,
    konsentrasi: 'Pembelajaran Bahasa Indonesia SD',
    tanggalPengisian: '2026-11-06 09:50:00',
    scores: [5, 4, 5, 'TB', 4, 5, 'TB', 4, 5, 5, 5, 5, 5, 4, 4, 4, 4, 3, 4, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 4, 5, 5, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Administrasi pengesahan lembar ujian dan repositori berkas digital tertata rapi.',
    saranPerbaikan: 'Penyediaan ruang baca tenang khusus mahasiswa semester akhir serta pendingin ruang diskusi.',
    harapanPerubahan: 'Penambahan meja diskusi & akses jurnal berlangganan di ruang baca pascasarjana.',
    saluranBelumTersedia: 'Pemesanan slot ruang diskusi tesis secara daring.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20261-9037',
    statusTindakLanjut: 'Belum Ditindaklanjuti'
  }),
  buildSeedSubmission({
    id: 'skm-sub-08',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Mahasiswa',
    layananDigunakan: ['Registrasi/KRS', 'Jadwal/perkuliahan', 'LMS/teknologi', 'Pengaduan'],
    frekuensiPenggunaan: 'Kadang-kadang',
    mahasiswaId: 'mhs-26-01',
    mahasiswaNim: '732686122001',
    mahasiswaNama: 'Angkatan II Mahasiswa 01',
    angkatan: '2026/2027',
    semester: 2,
    konsentrasi: 'Pembelajaran IPA SD',
    tanggalPengisian: '2026-11-08 13:15:00',
    scores: [4, 4, 4, 4, 4, 4, 3, 3, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Jadwal perkuliahan dan materi RPS tersedia rapi pada portal mahasiswa.',
    saranPerbaikan: 'Tindak lanjut atas pengaduan teknis akun atau keterlambatan informasi perubahan jadwal perlu lebih cepat.',
    harapanPerubahan: 'Pusat informasi tindak lanjut keluhan dengan nomor tiket otomatis.',
    saluranBelumTersedia: 'Pelacakan tiket pengaduan mahasiswa.',
    dimensiPrioritasPerbaikan: 'Daya tanggap',
    isAnonim: true,
    tokenValidasi: 'UNIMEN-SKM-20261-9051',
    statusTindakLanjut: 'Dalam Perbaikan',
    catatanTindakLanjutKaprodi: 'Kanal pengaduan dengan status tindak lanjut ditangani langsung oleh Admin & Kaprodi dalam <= 24 jam.',
    tanggalTindakLanjut: '2026-11-10'
  }),
  buildSeedSubmission({
    id: 'skm-sub-09',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Dosen',
    layananDigunakan: ['Jadwal/perkuliahan', 'LMS/teknologi', 'Nilai/KHS/transkrip', 'Administrasi surat'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'dos-15',
    mahasiswaNim: '0910077901',
    mahasiswaNama: 'Dr. Nurdin, M.Si.',
    angkatan: 'Dosen DTPS',
    semester: 0,
    konsentrasi: 'Metodologi & Statistika Pendidikan Dasar',
    tanggalPengisian: '2026-11-09 10:05:00',
    scores: [5, 4, 5, 4, 5, 4, 4, 4, 5, 5, 5, 5, 5, 4, 5, 5, 5, 4, 4, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Sinkronisasi presensi QR, BAP digital 16 pertemuan, dan rekap nilai CPMK sangat memudahkan dosen.',
    saranPerbaikan: 'Formulir surat tugas pengabdian dan luaran HKI dosen agar terintegrasi dengan template otomatis.',
    harapanPerubahan: 'Pembuatan SK Mengajar & surat tugas riset otomatis dengan QR verifikasi.',
    saluranBelumTersedia: 'Dasbor pengajuan surat tugas penelitian/PkM dosen.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20261-9066',
    statusTindakLanjut: 'Belum Ditindaklanjuti'
  }),
  buildSeedSubmission({
    id: 'skm-sub-10',
    periodeId: 'skm-2026-1',
    periodeNama: 'Survei Pelayanan Akademik Semester Ganjil 2026/2027 (LAMDIK)',
    kelompokResponden: 'Tendik',
    layananDigunakan: ['Informasi akademik', 'Registrasi/KRS', 'Administrasi surat', 'Nilai/KHS/transkrip'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'adm-1',
    mahasiswaNim: 'TENDIK-01',
    mahasiswaNama: 'Staf Tata Usaha Pascasarjana',
    angkatan: 'Tenaga Kependidikan',
    semester: 0,
    konsentrasi: 'Layanan Administrasi Pascasarjana',
    tanggalPengisian: '2026-11-11 08:45:00',
    scores: [5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 4, 5, 5, 5, 5, 5],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Alur registrasi, jadwal sidang, dan rekap data mahasiswa serta dosen terpusat dengan baik.',
    saranPerbaikan: 'Pengadaan scanner berkecepatan tinggi untuk arsip ijazah dan berkas yudisium fisik.',
    harapanPerubahan: 'Digitalisasi penuh arsip pendaftaran mahasiswa baru dan yudisium.',
    saluranBelumTersedia: 'Portal verifikasi alumni eksternal berbasis tautan publik.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20261-9082',
    statusTindakLanjut: 'Belum Ditindaklanjuti'
  }),

  // Tambahan Periode 1 (SKM-2025-1) untuk Dosen & Tendik agar tren antarperiode lengkap
  buildSeedSubmission({
    id: 'skm-sub-11',
    periodeId: 'skm-2025-1',
    periodeNama: 'Survei Layanan Semester Ganjil 2025/2026',
    kelompokResponden: 'Dosen',
    layananDigunakan: ['Jadwal/perkuliahan', 'LMS/teknologi', 'Nilai/KHS/transkrip'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'dos-1',
    mahasiswaNim: '0912058501',
    mahasiswaNama: 'Dr. Masnur, S.Pd., M.Pd.',
    angkatan: 'Dosen DTPS',
    semester: 0,
    konsentrasi: 'Kurikulum & Pembelajaran SD',
    tanggalPengisian: '2025-12-10 09:30:00',
    scores: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 3, 4, 4, 4, 4, 4],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Koordinasi jadwal perkuliahan dan kontrak RPS berjalan tertib sejak awal semester.',
    saranPerbaikan: 'Perlu otomatisasi berita acara perkuliahan dan rekap presensi agar tidak diinput manual.',
    harapanPerubahan: 'Integrasi QR presensi dengan BAP digital pada portal dosen.',
    saluranBelumTersedia: 'Modul BAP otomatis terhubung presensi.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20251-8215',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Fitur generate BAP otomatis dari presensi QR dan TTD digital telah dirilis.',
    tanggalTindakLanjut: '2026-01-18'
  }),
  buildSeedSubmission({
    id: 'skm-sub-12',
    periodeId: 'skm-2025-1',
    periodeNama: 'Survei Layanan Semester Ganjil 2025/2026',
    kelompokResponden: 'Tendik',
    layananDigunakan: ['Informasi akademik', 'Registrasi/KRS', 'Administrasi surat'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'adm-1',
    mahasiswaNim: 'TENDIK-01',
    mahasiswaNama: 'Staf Tata Usaha Pascasarjana',
    angkatan: 'Tenaga Kependidikan',
    semester: 0,
    konsentrasi: 'Layanan Administrasi Pascasarjana',
    tanggalPengisian: '2025-12-12 11:20:00',
    scores: [4, 4, 4, 4, 4, 4, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 4, 4, 4, 4, 4],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Alur registrasi mahasiswa baru dan verifikasi KRS terkoordinasi baik antarunit.',
    saranPerbaikan: 'Penyeragaman format templat surat tugas dosen dan daftar mahasiswa per angkatan.',
    harapanPerubahan: 'Sentralisasi master data mahasiswa dan dosen lintas peran.',
    saluranBelumTersedia: 'Ekspor rekap data dukung terpadu.',
    dimensiPrioritasPerbaikan: 'Sarana, sistem, dan informasi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20251-8222',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Master Data Terpadu dan sinkronisasi lintas role telah diaktifkan.',
    tanggalTindakLanjut: '2026-01-25'
  }),

  // Tambahan Periode 2 (SKM-2025-2) untuk Dosen & Tendik
  buildSeedSubmission({
    id: 'skm-sub-13',
    periodeId: 'skm-2025-2',
    periodeNama: 'Survei Layanan Semester Genap 2025/2026',
    kelompokResponden: 'Dosen',
    layananDigunakan: ['Jadwal/perkuliahan', 'Bimbingan akademik/tesis', 'LMS/teknologi', 'Nilai/KHS/transkrip'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'dos-15',
    mahasiswaNim: '0910077901',
    mahasiswaNama: 'Dr. Nurdin, M.Si.',
    angkatan: 'Dosen DTPS',
    semester: 0,
    konsentrasi: 'Metodologi & Statistika Pendidikan Dasar',
    tanggalPengisian: '2026-06-14 10:40:00',
    scores: [5, 4, 5, 4, 4, 4, 4, 4, 5, 4, 5, 5, 4, 4, 4, 4, 5, 4, 4, 5, 5, 4, 4],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Implementasi BAP digital dan penelaahan RPS OBE meningkatkan keteraturan proses mengajar.',
    saranPerbaikan: 'Sediakan dasbor ringkas beban bimbingan tesis per dosen.',
    harapanPerubahan: 'Monitoring logbook bimbingan tesis terintegrasi dengan notifikasi SLA.',
    saluranBelumTersedia: 'Pelacakan SLA tanggapan pembimbing.',
    dimensiPrioritasPerbaikan: 'Daya tanggap',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20252-4148',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Dasbor Distribusi Beban Bimbingan & Audit SLA bimbingan telah diterapkan.',
    tanggalTindakLanjut: '2026-07-22'
  }),
  buildSeedSubmission({
    id: 'skm-sub-14',
    periodeId: 'skm-2025-2',
    periodeNama: 'Survei Layanan Semester Genap 2025/2026',
    kelompokResponden: 'Tendik',
    layananDigunakan: ['Informasi akademik', 'Administrasi surat', 'Nilai/KHS/transkrip'],
    frekuensiPenggunaan: 'Sering',
    mahasiswaId: 'adm-1',
    mahasiswaNim: 'TENDIK-01',
    mahasiswaNama: 'Staf Tata Usaha Pascasarjana',
    angkatan: 'Tenaga Kependidikan',
    semester: 0,
    konsentrasi: 'Layanan Administrasi Pascasarjana',
    tanggalPengisian: '2026-06-16 14:15:00',
    scores: [5, 4, 4, 4, 5, 4, 4, 4, 4, 4, 5, 5, 4, 4, 4, 4, 4, 4, 4, 5, 5, 4, 4],
    harapanScores: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5],
    aspekPositif: 'Master data terintegrasi mempercepat penerbitan jadwal ujian seminar proposal dan transkrip.',
    saranPerbaikan: 'Optimalkan tampilan cetak PDF berita acara agar langsung siap arsip akreditasi.',
    harapanPerubahan: 'Ekspor paket eviden survei dan berita acara berbasis PDF satu klik.',
    saluranBelumTersedia: 'Pusat unduhan arsip terpadu prodi.',
    dimensiPrioritasPerbaikan: 'Kepastian dan kompetensi',
    isAnonim: false,
    tokenValidasi: 'UNIMEN-SKM-20252-4155',
    statusTindakLanjut: 'Selesai Ditindaklanjuti',
    catatanTindakLanjutKaprodi: 'Pusat Ekspor PDF/CSV terpadu & arsip repositori digital telah tersedia.',
    tanggalTindakLanjut: '2026-07-29'
  })
];
