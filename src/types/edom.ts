export type EdomCompetency = 'Pedagogik' | 'Profesional' | 'Kepribadian' | 'Sosial';

export type EdomDimensiLamdik =
  | 'Perencanaan dan kesiapan pembelajaran'
  | 'Penguasaan materi dan relevansi keilmuan'
  | 'Strategi dan pelaksanaan pembelajaran'
  | 'Interaksi, komunikasi, dan etika'
  | 'Penilaian dan umpan balik'
  | 'Penguatan kompetensi magister dan integritas akademik';

export type EdomRatingValue = 1 | 2 | 3 | 4 | 5 | 'TB';

export interface EdomDimensiLamdikMeta {
  kode: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  dimensi: EdomDimensiLamdik;
  shortLabel: string;
  jumlahButir: number;
  kompetensiUtama: EdomCompetency;
}

export interface EdomQuestionItem {
  id: string;
  legacyId?: string;
  kompetensi: EdomCompetency;
  dimensiLamdik: EdomDimensiLamdik;
  dimensiKode: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  nomor: number;
  nomorDalamDimensi: number;
  pertanyaan: string;
  indikator: string;
}

export interface EdomSemesterPeriod {
  id: string;
  nama: string; // e.g. "Semester Genap 2026/2027"
  tahunAkademik: string; // "2026/2027"
  semesterType: 'Ganjil' | 'Genap';
  status: 'Buka' | 'Ditutup';
  tanggalMulai: string;
  tanggalSelesai: string;
  totalTargetResponden: number;
}

export interface EdomSubmission {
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
  kelasRombel?: string;
  sks: number;
  tanggalPengisian: string;
  ratings: Record<string, number | 'TB'>; // questionId -> 1..5 or 'TB' (excluded from denominator)
  skorPerDimensiLamdik?: Record<EdomDimensiLamdik, number>;
  skorPedagogik: number; // 1.00 - 5.00
  skorProfesional: number; // 1.00 - 5.00
  skorKepribadian: number; // 1.00 - 5.00
  skorSosial: number; // 1.00 - 5.00
  skorTotal: number; // 1.00 - 5.00
  validItemCount?: number;
  tbItemCount?: number;
  persentaseCapaian?: number; // (totalSkorAktual / (validItemCount * 5)) * 100
  masukanPositif: string; // Hal paling membantu mencapai CPMK
  aspekPerbaikan?: string; // Aspek paling perlu diperbaiki dosen
  saranPerbaikan: string; // Saran konkret meningkatkan kualitas pembelajaran
  tokenValidasi: string; // e.g. "UNIMEN-EDOM-20262-PDS103-9481"
  isAnonim: boolean;
}

export interface DosenEdomSummary {
  dosenId: string;
  dosenNama: string;
  dosenGelar: string;
  nidn: string;
  keahlian: string;
  mataKuliahList: {
    kode: string;
    nama: string;
    sks: number;
    semester: number;
  }[];
  totalResponden: number;
  totalTargetResponden: number;
  persentaseResponden: number;
  skorPedagogik: number;
  skorProfesional: number;
  skorKepribadian: number;
  skorSosial: number;
  skorAkhir: number;
  persentaseCapaian?: number;
  predikat: 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang';
  kategoriInternal?: 'Sangat Rendah' | 'Rendah' | 'Cukup' | 'Baik' | 'Sangat Baik';
  feedbackList: {
    id: string;
    mataKuliahNama: string;
    kelasRombel?: string;
    masukanPositif: string;
    aspekPerbaikan?: string;
    saranPerbaikan: string;
    tanggal: string;
    skorTotal: number;
  }[];
}
