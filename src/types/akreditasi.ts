export type KategoriElemen = 'Input' | 'Proses' | 'Output';

export type StatusCapaian = 'Melampaui Standar' | 'Memenuhi Standar' | 'Perlu Peningkatan';

export interface HarkatPenskoran {
  skor4: string;
  skor3: string;
  skor2: string;
  skor1: string;
}

export interface ElemenMatriksBuku4 {
  nomor: number; // 1 s.d 61
  kriteriaId: number; // 1 s.d 9
  kriteriaNama: string;
  namaElemen: string;
  kategori: KategoriElemen;
  bobot: number;
  skor: number; // 1.0 s.d 4.0
  indikator: string;
  harkat: HarkatPenskoran;
  isSyaratUnggul?: boolean;
  syaratUnggulTarget?: string;
  statusCapaian: StatusCapaian;
  buktiDokumen: string[];
  analisisAudit: string;
  rekomendasiTindakLanjut: string;
  penanggungJawab: string;
}

export interface SyaratPerluUnggulItem {
  id: string;
  nomorElemen: number;
  nama: string;
  indikator: string;
  kategori: string;
  syarat3Tahun: string;
  syarat5Tahun: string;
  nilaiAktualText: string;
  nilaiAktualAngka: number;
  target5TahunAngka: number;
  satuan: string;
  status3Tahun: boolean;
  status5Tahun: boolean;
  catatanAudit: string;
  rekomendasiPercepatan: string;
}

export interface KriteriaSummary {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
  jumlahElemen: number;
  totalBobot: number;
  skorRataRata: number;
  skorTerbobot: number; // sum(skor * bobot)
  persenCapaian: number; // (skorRataRata / 4) * 100
  statusUnggul: boolean;
  warna: string;
}

export interface SiklusPPEPPItem {
  tahap: 'Penetapan' | 'Pelaksanaan' | 'Evaluasi' | 'Pengendalian' | 'Peningkatan';
  singkatan: 'P1' | 'P2' | 'E' | 'P3' | 'P4';
  deskripsi: string;
  standarAcuan: string[];
  kegiatanUtama: string[];
  instrumenSIMPRODI: string[];
  status: 'Tuntas' | 'Berjalan' | 'Terjadwal';
  jadwalPelaksanaan: string;
  penanggungJawab: string;
  temuanAuditTerakhir?: string;
  tindakLanjutRTM?: string;
}

// Data Dokumen Bukti Fisik / Data Dukung Akreditasi (Buku 4 LAMDIK)
export type JenisDokumenAkreditasi =
  | 'SK & Kebijakan Resmi'
  | 'Pedoman & Standar Mutu'
  | 'Bukti Implementasi & Laporan Kinerja'
  | 'Hasil Asesmen, Evaluasi & Audit'
  | 'Dokumen RTM & Bukti Peningkatan Mutu';

export type StatusVerifikasiDokumenAkreditasi =
  | 'Terverifikasi Tim Mutu'
  | 'Menunggu Verifikasi'
  | 'Perlu Dilengkapi';

export interface KomponenRubrikDokumen {
  id: string;
  namaKomponen: string;
  deskripsi: string;
  bobotKomponen: number; // e.g. 25 (%)
  skor: number; // 1 | 2 | 3 | 4
  rubrikPanduan: {
    skor4: string;
    skor3: string;
    skor2: string;
    skor1: string;
  };
  catatanReviewer?: string;
  statusKesesuaian: 'Sangat Memenuhi' | 'Memenuhi' | 'Cukup' | 'Belum Memenuhi';
}

export interface PenilaianReviewerDokumen {
  reviewerNama: string;
  reviewerRole: string; // e.g. 'Asesor Internal LAMDIK' | 'Auditor Mutu Pascasarjana' | 'Kaprodi'
  tanggalPenilaian: string;
  komponenPenilaian: KomponenRubrikDokumen[];
  skorAkhirDokumen: number; // 1.0 s.d 4.0
  predikatDokumen: 'Unggul (Skor 4)' | 'Baik Sekali (Skor 3)' | 'Baik (Skor 2)' | 'Perlu Perbaikan (Skor 1)';
  catatanKeseluruhan: string;
  rekomendasiRevisi?: string;
  sudahDinilai: boolean;
}

export interface PenilaianGpmfMonevItem {
  auditorNama: string;
  auditorRole: string; // e.g. 'Ketua GPMF Pascasarjana' | 'Auditor Mutu Internal'
  tanggalMonev: string;
  skorMonev: number; // 1.0 s.d 4.0
  statusKelayakan: 'Sangat Memenuhi Standar Unggul' | 'Memenuhi Standar' | 'Perlu Dilengkapi Eviden' | 'Belum Memenuhi';
  catatanMonev: string;
  rekomendasiTindakLanjut: string;
  sudahDievaluasi: boolean;
}

export interface DokumenAkreditasiItem {
  id: string;
  elemenNomor: number; // 1 s.d 61
  kriteriaId: number; // 1 s.d 9
  kriteriaKode: string; // e.g. "C.1", "C.4"
  namaDokumen: string;
  namaFile: string;
  ukuranFile: string;
  tanggalUnggah: string;
  jenisDokumen: JenisDokumenAkreditasi;
  nomorSurat?: string;
  tautanDokumen: string;
  pengunggahNama: string;
  pengunggahRole: string;
  statusVerifikasi: StatusVerifikasiDokumenAkreditasi;
  verifikatorNama?: string;
  tanggalVerifikasi?: string;
  catatanVerifikasi?: string;
  kontribusiSkor: 'Mendukung Skor 4 (Unggul)' | 'Mendukung Skor 3 (Baik Sekali)' | 'Syarat Perlu Unggul';
  sha256Hash: string;
  nomorRegistrasiArsip: string;
  komponenRubrikOtomatis?: KomponenRubrikDokumen[];
  penilaianReviewer?: PenilaianReviewerDokumen;
  penilaianGpmf?: PenilaianGpmfMonevItem;
}

export interface RubrikPenilaianItem {
  elemenNomor: number;
  skorTertarget: 4 | 3 | 2 | 1;
  indikatorKesesuaian: {
    id: string;
    deskripsi: string;
    terpenuhi: boolean;
    buktiDokumenTerkait?: string;
  }[];
  catatanAsesor?: string;
  rekomendasiUntukSkor4: string;
  kesimpulanHarkat: string;
}

// ============================================================================
// DATA LUARAN DOSEN (K7 Penelitian, K8 PkM, Publikasi, HKI, Paten Sederhana)
// & KARYA INOVATIF MAHASISWA S2 (K3 SPU-4: Sinta 2, Sinta 3, Paten HKI)
// ============================================================================

export type KategoriLuaranDosen =
  | 'Penelitian'
  | 'PKM'
  | 'Publikasi Ilmiah'
  | 'HKI'
  | 'Paten Sederhana';

export type StatusValidasiLuaranAkreditasi =
  | 'Menunggu Verifikasi'
  | 'Terverifikasi Akreditasi'
  | 'Perlu Dilengkapi';

export interface DosenLuaranAkreditasiItem {
  id: string;
  dosenId: string;
  dosenNama: string;
  dosenNidn: string;
  kategori: KategoriLuaranDosen;
  judul: string;
  skemaAtauPenerbit: string;
  indeksasiAtauJenis: string;
  tahun: string;
  peranPenulis:
    | 'Ketua / Penulis Pertama'
    | 'Corresponding Author'
    | 'Anggota'
    | 'Inventor Utama';
  pelibatanMahasiswa: boolean;
  jumlahMahasiswaTerlibat: number;
  namaMahasiswaTerlibat?: string[];
  sumberDana:
    | 'Luar Negeri'
    | 'Dalam Negeri / Kemendikbudristek'
    | 'Internal PT'
    | 'Mandiri';
  nominalDanaRp?: number;
  nomorKontrakAtauSertifikat: string;
  tautanBukti: string;
  namaFileBukti: string;
  ukuranFileBukti?: string;
  elemenAkreditasiNomor: number; // e.g., 49, 50, 51 (SPU-5), 55, 56
  kriteriaKode: 'K7' | 'K8';
  statusValidasiAkreditasi: StatusValidasiLuaranAkreditasi;
  syncedDocId?: string;
  verifiedBy?: string;
  tanggalVerifikasi?: string;
  catatanVerifikasi?: string;
  tanggalInput: string;
}

export type KategoriKaryaMahasiswa =
  | 'Jurnal Sinta 2'
  | 'Jurnal Sinta 3'
  | 'Paten HKI'
  | 'Hak Cipta Modul'
  | 'Jurnal Internasional';

export interface MahasiswaKaryaAkreditasiItem {
  id: string;
  mahasiswaId: string;
  mahasiswaNim: string;
  mahasiswaNama: string;
  angkatan: string;
  konsentrasi: string;
  kategori: KategoriKaryaMahasiswa;
  judul: string;
  namaJurnalAtauNomorPaten: string;
  indeksAtauJenisHki: string;
  peranPenulis: 'Penulis Pertama' | 'Co-Author' | 'Inventor Utama';
  dosenPembimbingPendampingId?: string;
  dosenPembimbingPendampingNama?: string;
  tahunTerbit: string;
  statusPublikasi:
    | 'Submitted'
    | 'Accepted / LoA'
    | 'Published'
    | 'Granted / Terdaftar DJKI';
  nomorDoiAtauSertifikatHki: string;
  tautanBukti: string;
  namaFileBukti: string;
  ukuranFileBukti?: string;
  elemenAkreditasiNomor: number; // default 14 (SPU-4)
  kriteriaKode: 'K3';
  statusValidasiAkreditasi: StatusValidasiLuaranAkreditasi;
  syncedDocId?: string;
  verifiedBy?: string;
  tanggalVerifikasi?: string;
  catatanVerifikasi?: string;
  tanggalInput: string;
}
