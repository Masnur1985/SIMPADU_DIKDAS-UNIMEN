export type KelompokStakeholderVisi =
  | 'Mahasiswa'
  | 'Dosen'
  | 'Tenaga Kependidikan'
  | 'Alumni'
  | 'Pengguna Lulusan'
  | 'Mitra Sekolah'
  | 'Lainnya';

export type LamaKeterlibatanProdi =
  | '<1 tahun'
  | '1–3 tahun'
  | '>3 tahun'
  | 'Tidak relevan';

export type VisiDimensi =
  | 'Pengetahuan dan akses informasi'
  | 'Pemahaman substansi'
  | 'Relevansi dan kekhasan'
  | 'Internalisasi dan implementasi'
  | 'Komunikasi dan pelibatan stakeholder';

export type VisiCodingLevel = 0 | 1 | 2 | 3;

export interface VisiDimensiMeta {
  kode: 'A' | 'B' | 'C' | 'D' | 'E';
  dimensi: VisiDimensi;
  shortLabel: string;
  butirRange: string;
  jumlahButir: number;
  caraAnalisis: string;
}

export interface SurveiVisiQuestion {
  id: string;
  nomor: number;
  nomorDalamDimensi: number;
  dimensi: VisiDimensi;
  dimensiKode: 'A' | 'B' | 'C' | 'D' | 'E';
  pertanyaan: string;
}

export interface VisiOpenResponses {
  intiVisi: string; // Dengan kata-kata Anda sendiri, apa inti visi keilmuan Program Studi?
  kekhasanKontribusi: string; // Menurut Anda, apa kekhasan/kontribusi utama Program Studi bagi pengembangan Pendidikan Dasar?
  contohImplementasi: string; // Berikan satu contoh bagaimana visi keilmuan tampak dalam pembelajaran, penelitian, PkM, atau layanan prodi.
  saranSosialisasi: string; // Apa yang perlu dilakukan Program Studi agar visi keilmuan lebih dipahami dan diimplementasikan stakeholder?
}

export interface SurveiVisiPeriod {
  id: string;
  nama: string;
  kodeSiklus: string;
  tahunAkademik: string;
  status: 'Buka' | 'Ditutup';
  tanggalMulai: string;
  tanggalSelesai: string;
  populasiTargetPerKelompok: Record<Exclude<KelompokStakeholderVisi, 'Lainnya'>, number>;
}

export interface SurveiVisiSubmission {
  id: string;
  periodeId: string;
  periodeNama: string;
  kelompokStakeholder: KelompokStakeholderVisi;
  lamaKeterlibatan: LamaKeterlibatanProdi;
  respondenId: string;
  respondenNama: string;
  instansiAtauNim?: string;
  tanggalPengisian: string;
  ratings: Record<string, number>; // svk-q1 .. svk-q17 (1..5)
  skorPerDimensi: Record<VisiDimensi, number>;
  skorRataRata: number; // 1.00 - 5.00
  persentaseCapaian: number; // 0 - 100
  openResponses: VisiOpenResponses;
  codingLevel: VisiCodingLevel; // 0..3 rubrik jawaban terbuka
  codingStatus: 'Otomatis' | 'Diverifikasi Pengelola';
  catatanPengode?: string;
  isAnonim: boolean;
  tokenValidasi: string;
}

export type SurveiRtlInstrumen =
  | 'EDOM'
  | 'Visi Keilmuan Prodi'
  | 'Pelayanan Akademik';

export type SurveiRtlStatus =
  | 'Direncanakan'
  | 'Dalam Pelaksanaan'
  | 'Selesai & Dievaluasi';

export interface SurveiRtlItem {
  id: string;
  instrumen: SurveiRtlInstrumen;
  periodeLabel: string;
  temuanIndikator: string;
  targetInternal: string;
  hasilAktual: string;
  analisisAkarMasalah: string;
  tindakanKorektif: string;
  pic: string;
  tenggat: string;
  indikatorEfektivitas: string;
  bukti: string;
  status: SurveiRtlStatus;
}

export interface DokumenPengesahanSurvei {
  disusunOleh: string;
  diperiksaOleh: string;
  disahkanOleh: string;
  nomorDokumen: string;
  tanggalBerlaku: string;
  revisi: string;
}

export type PpeppTahap =
  | 'Penetapan'
  | 'Pelaksanaan'
  | 'Evaluasi'
  | 'Pengendalian'
  | 'Peningkatan';

export type PpeppDokumenStatus =
  | 'Direncanakan'
  | 'Berjalan'
  | 'Terpenuhi'
  | 'Perlu Perbaikan'
  | 'Selesai & Ditingkatkan';

export interface PpeppDokumenItem {
  id: string;
  tahap: PpeppTahap;
  kodeDokumen: string;
  namaDokumen: string;
  standarTerkait: string;
  indikatorMutu: string;
  targetCapaian: string;
  realisasiCapaian: string;
  pic: string;
  periode: string;
  tautanAtauLokasiBukti: string;
  status: PpeppDokumenStatus;
  catatanVerifikasi?: string;
  tanggalUpdate: string;
}

