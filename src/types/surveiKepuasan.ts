export type SurveiDimensiLayanan =
  | 'Keandalan dan ketepatan'
  | 'Daya tanggap'
  | 'Kepastian dan kompetensi'
  | 'Empati dan aksesibilitas'
  | 'Sarana, sistem, dan informasi'
  | 'Kepuasan dan kepercayaan';

export type SurveiDimensiKode = 'KDL' | 'DTG' | 'KPK' | 'EMP' | 'SSI' | 'KPKP';

export type SurveiPelayananRatingValue = 1 | 2 | 3 | 4 | 5 | 'TB';

export type KelompokRespondenPelayanan = 'Mahasiswa' | 'Dosen' | 'Tendik' | 'Alumni';

export type FrekuensiPenggunaanLayanan =
  | 'Sering'
  | 'Kadang-kadang'
  | 'Satu kali'
  | 'Tidak menggunakan';

export interface SurveiDimensiMeta {
  dimensi: SurveiDimensiLayanan;
  kode: SurveiDimensiKode;
  shortLabel: string;
  deskripsi: string;
  jumlahButir: number;
  targetPersen: number;
}

export interface SurveiKepuasanQuestion {
  id: string;
  nomor: number;
  nomorDalamDimensi: number;
  dimensi: SurveiDimensiLayanan;
  dimensiKode: SurveiDimensiKode;
  pertanyaan: string;
  indikator: string;
}

export interface SurveiKepuasanPeriod {
  id: string;
  nama: string;
  kodeSiklus: string;
  tahunAkademik: string;
  semesterType: 'Ganjil' | 'Genap' | 'Tengah Semester';
  status: 'Buka' | 'Ditutup';
  tanggalMulai: string;
  tanggalSelesai: string;
  targetResponden: number;
  keterangan?: string;
}

export type StatusTindakLanjutSurvei =
  | 'Belum Ditindaklanjuti'
  | 'Dalam Perbaikan'
  | 'Selesai Ditindaklanjuti';

export interface SurveiKepuasanSubmission {
  id: string;
  periodeId: string;
  periodeNama: string;
  kelompokResponden?: KelompokRespondenPelayanan;
  layananDigunakan?: string[];
  frekuensiPenggunaan?: FrekuensiPenggunaanLayanan;
  mahasiswaId: string;
  mahasiswaNim: string;
  mahasiswaNama: string;
  angkatan: string;
  semester: number;
  konsentrasi: string;
  tanggalPengisian: string;
  ratings: Record<string, number | 'TB'>;
  harapanRatings?: Record<string, number>;
  includeHarapan?: boolean;
  skorPerDimensi: Record<SurveiDimensiLayanan, number>;
  harapanPerDimensi?: Record<SurveiDimensiLayanan, number>;
  gapPerDimensi?: Record<SurveiDimensiLayanan, number>;
  validCountTotal?: number;
  tbCountTotal?: number;
  skorRataRata: number; // 1.00 - 5.00 (hanya dari jawaban valid, TB dikecualikan)
  indeksKepuasanPersen: number; // 0 - 100
  aspekPositif: string; // Layanan yang paling memuaskan
  saranPerbaikan: string; // Layanan yang paling perlu diperbaiki & kendala
  harapanPerubahan?: string; // Perubahan konkret yang diharapkan
  saluranBelumTersedia?: string; // Saluran layanan/informasi yang belum tersedia
  dimensiPrioritasPerbaikan: SurveiDimensiLayanan;
  isAnonim: boolean;
  tokenValidasi: string;
  statusTindakLanjut: StatusTindakLanjutSurvei;
  catatanTindakLanjutKaprodi?: string;
  tanggalTindakLanjut?: string;
}
