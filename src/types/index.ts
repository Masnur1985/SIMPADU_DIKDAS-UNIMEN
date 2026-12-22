export type UserRole = 'admin' | 'kaprodi' | 'dosen' | 'mahasiswa' | 'direktur' | 'gpmf';

export type Konsentrasi = 
  | 'Pembelajaran IPA SD'
  | 'Pembelajaran IPS SD'
  | 'Pembelajaran Matematika SD'
  | 'Pembelajaran PKn SD'
  | 'Pembelajaran Bahasa Indonesia SD';

export type AccountStatus = 'Aktif' | 'Menunggu Validasi' | 'Ditangguhkan' | 'Ditolak';

export interface UserAccount {
  id: string;
  userId: string;
  role: UserRole;
  username: string;
  email: string;
  nimOrNidn?: string;
  nama: string;
  password: string;
  registeredAt: string;
  statusAkun?: AccountStatus;
  firstLogin?: boolean;
  catatanValidasi?: string;
  tanggalValidasi?: string;
  validatedBy?: string;
  prodi?: string;
  angkatan?: string;
}

export interface DokumenKurikulumItem {
  id: string;
  kodeDokumen?: string;
  namaDokumen?: string;
  judulDokumen?: string;
  kategori:
    | 'SK & Kebijakan'
    | 'Pedoman Kurikulum OBE'
    | 'RPS Mata Kuliah'
    | 'Peta CPL-CPMK'
    | 'Pedoman Capstone & Tesis'
    | 'Pedoman & Panduan'
    | 'Matriks CPL-CPMK'
    | 'RPS & Perangkat'
    | 'Tesis & Capstone'
    | 'Rekognisi & Publikasi';
  versi?: string;
  tahunBerlaku: string;
  tanggalPenetapan?: string;
  tanggalUpload?: string;
  terakhirDiperbarui?: string;
  nomorSk?: string;
  statusValidasi:
    | 'Tervalidasi Direktur'
    | 'Menunggu Validasi'
    | 'Draf Revisi'
    | 'Disahkan Direktur'
    | 'Disetujui Kaprodi'
    | 'Draf Pengembangan'
    | 'Review GPMF';
  pejabatPengesah?: string;
  penanggungJawab?: string;
  tautanBerkas?: string;
  tautanFile?: string;
  ukuranBerkas?: string;
  ukuranFile?: string;
  namaFile?: string;
  deskripsi: string;
  mataKuliahTerkait?: string;
}

export interface AdminProfile {
  nama: string;
  nip: string;
  jabatan: string;
  email: string;
  telepon: string;
  institusi: string;
  fakultas: string;
  prodi: string;
}

export interface JadwalKuliahItem {
  id: string;
  mataKuliahKode: string;
  hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
  waktuMulai: string;
  waktuSelesai: string;
  ruang: string;
  semester: 1 | 2 | 3 | 4;
  dosenPengampuId: string;
  kapasitas: number;
}

export interface JadwalUjianItem {
  id: string;
  jenisUjian: 'Seminar Proposal Tesis' | 'Seminar Hasil Penelitian' | 'Ujian Tutup (Sidang Tesis)' | 'Diseminasi Rekognisi Publikasi';
  mahasiswaId: string;
  tanggal: string;
  waktuMulai: string;
  waktuSelesai: string;
  ruang: string;
  penguji1Id: string;
  penguji2Id: string;
  pembimbing1Id: string;
  pembimbing2Id: string;
  status: 'Dijadwalkan' | 'Berlangsung' | 'Selesai' | 'Dibatalkan';
  keterangan?: string;
}

export interface DefenseSlot {
  id: string;
  tanggal: string; // YYYY-MM-DD
  sesi: string; // e.g., 'Sesi 1 (08:30 - 10:30 WITA)'
  waktuMulai: string; // HH:mm
  waktuSelesai: string; // HH:mm
  ruang: string;
  mode: 'Luring (Tatap Muka)' | 'Hybrid (Tatap Muka & Zoom)' | 'Daring Penuh';
  zoomLink?: string;
  status: 'Tersedia' | 'Terjadwal' | 'Berlangsung' | 'Selesai' | 'Dibatalkan';
  jenisSidang: 'Ujian Tutup (Sidang Tesis)' | 'Seminar Hasil Penelitian' | 'Seminar Proposal Tesis';
  mahasiswaId?: string;
  tesisId?: string;
  penguji1Id?: string;
  penguji2Id?: string;
  pembimbing1Id?: string;
  pembimbing2Id?: string;
  keterangan?: string;
  alasanPenugasanPenguji?: string;
  skorKecocokanPenguji?: number;
}

export interface Dosen {
  id: string;
  nama: string;
  gelar: string;
  nidn: string;
  keahlian: string;
  email: string;
  telepon?: string;
  // Extended master fields
  statusDtps?: boolean;
  jabatanFungsional?: string;
  kualifikasi?: string;
  bidangKeahlian?: string;
  kuotaBimbinganMaks?: number;
  jumlahBimbinganAktif?: number;
  mataKuliahDiampu?: string[];
  sintaScore?: number;
  scopusHIndex?: number;
}

export interface Mahasiswa {
  id: string;
  nim: string;
  nama: string;
  angkatan: string;
  semester: 1 | 2 | 3 | 4;
  konsentrasi: Konsentrasi;
  pembimbing1Id: string;
  pembimbing2Id: string;
  dosenPaId?: string;
  email: string;
  status: 'Aktif' | 'Cuti' | 'Lulus';
  // Extended master fields
  ipk?: number;
  sksLulus?: number;
  statusAkademik?: 'Aktif' | 'Cuti' | 'Lulus';
  jalurPenyelesaian?: string;
  judulTesis?: string;
  dosenPaNama?: string;
  dosenPembimbing1Nama?: string;
  dosenPembimbing2Nama?: string;
  noHp?: string;
  kelas?: string;
}

export type BimbinganCategory =
  | 'Perencanaan KRS & SKS'
  | 'Evaluasi Hasil Studi & IPK'
  | 'Pemilihan Konsentrasi S2'
  | 'Kendala Perkuliahan & Solusi'
  | 'Persiapan Proposal & Riset Tesis'
  | 'Diseminasi & Publikasi Rekognisi'
  | 'Kesiapan Ujian & Kelulusan';

export type BimbinganStatus = 'Diajukan' | 'Disetujui Dosen PA' | 'Perlu Bimbingan Lanjutan' | 'Selesai';

export interface BimbinganAkademikRecord {
  id: string;
  mahasiswaId: string;
  dosenPaId: string;
  semester: 1 | 2 | 3 | 4;
  tanggalKonsultasi: string;
  waktuKonsultasi?: string;
  kategori: BimbinganCategory;
  topik: string;
  catatanMahasiswa: string;
  targetTindakLanjut?: string;
  metode: 'Tatap Muka' | 'Daring (Online)' | 'Hybrid';
  dokumenLampiran?: string;
  
  // Verifikasi & Masukan Dosen PA
  catatanDosenPa?: string;
  status: BimbinganStatus;
  tanggalVerifikasi?: string;
  rekomendasiSksBerikutnya?: number;
}

export interface PerkembanganAkademik {
  mahasiswaId: string;
  ipkKumulatif: number;
  totalSksLulus: number;
  targetTotalSks: number;
  persentaseSelesai: number;
  statusStudi: 'Lancar' | 'Perhatian Khusus' | 'Memuaskan' | 'Cumlaude';
  milestones: {
    tahap: string;
    semester: number;
    status: 'Selesai' | 'Berjalan' | 'Belum Dimulai';
    keterangan: string;
    tanggalSelesai?: string;
  }[];
  catatanEvaluasiPa?: string;
  rekomendasiSksSemesterDepan?: number;
  tanggalUpdateTerakhir?: string;
}

export interface AngkatanData {
  tahun: string; // contoh: "2025/2026", "2026/2027"
  label?: string; // contoh: "Angkatan Perdana Riset"
  kurikulum?: string;
  keterangan?: string;
  status?: 'Aktif' | 'Mendatang' | 'Lulus';
  tanggalDibuat?: string;
}

export type ApprovalStatus = 'Draft' | 'Diajukan' | 'Terverifikasi Kaprodi' | 'Tervalidasi Direktur' | 'Perlu Revisi';

export interface RpsBobotKomponen {
  partisipasi: number;
  tugas1: number;
  uts: number;
  tugas2: number;
  proyekT3: number;
  uas: number;
}

export interface RpsCpmkMapping {
  cpmkKode: string;
  cplKode: string;
  bobotPersen: number;
  komponenSumber: string;
}

export interface RpsPertemuanIndikator {
  pertemuanKe: number;
  topikMateri: string;
  subCpmk: string;
  cpmkKode: string;
  cplKode: string;
  taksonomiBloom: string;
  indikatorPengukuran: string;
  metodePenilaian: string;
  bobotPersen: number;
  kriteriaRubrik: string;
  isAiGenerated?: boolean;
}

export interface MataKuliah {
  idMatkul?: number;
  kode: string;
  kodeLama?: string;
  nama: string;
  sks: number;
  sksTatapMuka?: number;
  sksPraktek?: number;
  sksPraktekLapangan?: number;
  sksSimulasi?: number;
  semester: 1 | 2 | 3 | 4;
  jenis: 'Wajib' | 'Penciri' | 'Pilihan Konsentrasi';
  jenisMk?: 'A' | 'D' | 'S';
  wajib?: boolean;
  kelompokMatakuliah?: 'A' | 'B' | 'C' | 'D' | 'E' | 'G';
  tahunKurikulum?: string;
  kodeProdi?: string;
  metodePembelajaran?: string;
  konsentrasi?: Konsentrasi;
  bentukPembelajaran: string;
  alasanBobot: string;
  deskripsi: string;
  cplTerkait: string[]; // e.g., ['CPL 1', 'CPL 2']
  cpmkList: {
    id: string;
    kode: string;
    deskripsi: string;
    ikCpl: string;
    level: string; // C4, C6, A4, etc.
  }[];
  // Penugasan Dosen & Validasi Kurikulum
  dosenPengampuIds: string[];
  koordinatorId: string;
  statusPenugasan: ApprovalStatus;
  catatanKaprodi?: string;
  catatanDirektur?: string;
  tanggalVerifikasiKaprodi?: string;
  tanggalValidasiDirektur?: string;
  nomorSkPenugasan?: string;

  // Fitur Unggah & Validasi RPS (Rencana Pembelajaran Semester)
  rpsFile?: {
    namaFile: string;
    fileUrl?: string;
    fileDataUrl?: string;
    ukuranFile?: string;
    tanggalUnggah: string;
    diunggahOlehId: string;
    diunggahOlehNama: string;
    tautanRps?: string;
    versiRps?: string;
    tahunAjaran?: string;
  };
  statusValidasiRps?: 'Belum Diunggah' | 'Menunggu Validasi Kaprodi' | 'Tervalidasi Kaprodi' | 'Perlu Revisi';
  catatanValidasiRps?: string;
  tanggalValidasiRps?: string;

  // Pengukuran CPL/CPMK & Indikator RPS Per Pertemuan (Dosen & AI)
  bobotPenilaianRps?: RpsBobotKomponen;
  cpmkBobotMap?: RpsCpmkMapping[];
  rpsIndikatorPertemuan?: RpsPertemuanIndikator[];
  rpsAiMetadata?: {
    ringkasanPenyelarasan: string;
    analyzedAt: string;
    modelUsed: string;
    sumberFile: string;
  };
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export interface PresensiRecord {
  mahasiswaId: string;
  status: AttendanceStatus;
  waktuPresensi?: string;
  metode: 'QR Scan' | 'Kode Kehadiran' | 'Dosen Manual' | 'Self Check-in';
  catatan?: string;
}

export interface DigitalSignatureInfo {
  nama: string;
  identitas: string; // NIDN or NIP
  jabatan: string; // 'Dosen Pengampu Mata Kuliah' | 'Ketua Program Studi S2 Pendidikan Dasar'
  signedAt: string; // Timestamp string e.g. "04 Nov 2026, 09:30 WITA"
  signatureData?: string; // Base64 dataURL from Canvas Pad
  signatureType: 'canvas' | 'digital_cert';
  certificateHash?: string; // e.g. "UNIMEN-BAP-DIGISIGN-4F9A-2026"
  qrVerificationUrl?: string;
}

export interface BeritaAcaraPerkuliahan {
  nomorBap: string;
  tanggal: string;
  waktuMulai: string;
  waktuSelesai: string;
  ruang: string;
  materiPokok: string;
  subMateriCpmk: string;
  metodePembelajaran: string;
  mediaPembelajaran: string;
  jumlahMahasiswaHadir: number;
  jumlahMahasiswaTidakHadir: number;
  jumlahIzin?: number;
  jumlahSakit?: number;
  jumlahAlpa?: number;
  persentaseKehadiran?: number;
  catatanEvaluasi: string;
  kendalaDanSolusi?: string;
  statusValidasi: 'Draft' | 'Divalidasi Dosen' | 'Menunggu Validasi Kaprodi' | 'Divalidasi Kaprodi' | 'Terverifikasi Prodi' | 'Perlu Revisi';
  dosenPengampuNama?: string;
  dosenPengampuNidn?: string;
  waktuPenyusunan?: string;
  mataKuliahKode?: string;
  mataKuliahNama?: string;
  nomorPertemuan?: number;

  // Tanda Tangan Digital Dosen Pengampu
  tandaTanganDosen?: DigitalSignatureInfo;

  // Tanda Tangan & Validasi Digital Kaprodi
  validasiKaprodi?: {
    status: 'Belum Divalidasi' | 'Menunggu Validasi' | 'Divalidasi Kaprodi' | 'Perlu Revisi';
    catatan?: string;
    validatedAt?: string;
    kaprodiNama?: string;
    kaprodiNidn?: string;
    tandaTanganDigital?: DigitalSignatureInfo;
  };

  // Tanda Tangan & Validasi Digital Direktur Pascasarjana
  tandaTanganDirektur?: DigitalSignatureInfo;

  // Snapshot data presensi mahasiswa yang ditarik otomatis
  presensiSnapshot?: {
    mahasiswaId: string;
    nama: string;
    nim: string;
    konsentrasi: string;
    status: AttendanceStatus;
    waktuPresensi?: string;
    metode: string;
  }[];
  autoPulledFromPresensi?: boolean;
  waktuPenarikanPresensi?: string;
}

export interface PertemuanKuliah {
  nomorPertemuan: number; // 1 - 16
  tanggal: string;
  waktuMulai: string;
  waktuSelesai: string;
  ruang: string;
  topik: string;
  subTopik: string;
  metode: 'Tatap Muka' | 'Daring Hibrid' | 'Praktikum / Observasi';
  status: 'Akan Datang' | 'Sedang Berlangsung' | 'Selesai';
  kodePresensi: string; // 6 digits, e.g. "582910"
  qrToken: string;
  presensiList: PresensiRecord[];
  isLocked: boolean;
  bap?: BeritaAcaraPerkuliahan;
}

export interface NilaiMahasiswaPertemuan {
  mahasiswaId: string;
  pertemuan: number;
  nilaiKeaktifan: number; // 0-100
  nilaiTugas: number; // 0-100
  nilaiKuis?: number; // 0-100
  catatanEvaluasi?: string;
}

export interface NilaiKomponenMahasiswa {
  mahasiswaId: string;
  mataKuliahKode: string;
  nilaiPertemuanList: NilaiMahasiswaPertemuan[]; // 1 - 16
  // Komponen Resmi RPS Kurikulum dan Pembelajaran Pendidikan Dasar (Total 100%)
  nilaiPartisipasi?: number;     // 10% (P1-15, Rubrik 1)
  nilaiTugas1?: number;           // 10% (P7 T1, Rubrik 2)
  nilaiUts: number;               // 20% (P8 UTS, Rubrik 2)
  nilaiTugas2?: number;           // 14% (P11 T2, Rubrik 3)
  nilaiTugas3Proyek: number;      // 21% (P14 T3/Proyek, Rubrik 3)
  nilaiTugasProyek?: number;      // Alias for backward compatibility
  nilaiUas: number;               // 25% (P16 UAS, Rubrik 4)
  nilaiSikapR8?: number;          // Sikap & Etika Riset
  
  // Capaian CPMK (CPMK-1: 33%, CPMK-2: 39%, CPMK-3: 28%)
  cpmk1Score?: number;
  cpmk2Score?: number;
  cpmk3Score?: number;
  
  // Capaian CPL (CPL-1: 39%, CPL-2: 61%)
  cpl1Score?: number;
  cpl2Score?: number;
  
  nilaiCpmkBreakdown: {
    cpmkKode: string;
    skor: number; // 0 - 100
  }[];
  nilaiAkhirAngka: number;
  hurufMutu: 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'E';
  statusKelulusan?: 'Lulus' | 'Tidak Lulus';
  
  // Legacy optional properties for backward compatibility
  uts?: number;
  uas?: number;
  kuis?: number;
  tugas?: number;
  proyek?: number;
  sikap?: number;
  keaktifan?: number;
}

// Penilaian Perkuliahan & Tugas Mahasiswa
export type KategoriTugasKuliah =
  | 'Individu'
  | 'Kelompok'
  | 'UTS'
  | 'UAS'
  | 'Proyek'
  | 'Praktik';

export type JenisPenilaian =
  | 'Tugas Individu'
  | 'Tugas Kelompok'
  | 'Kuis'
  | 'UTS'
  | 'UAS'
  | 'Proyek'
  | 'Praktik';

export interface DokumenTugasKuliah {
  id: string;
  mataKuliahKode: string;
  mataKuliahNama: string;
  dosenId: string;
  dosenNama: string;
  dosenNidn?: string;
  kategori: KategoriTugasKuliah;
  judul: string;
  deskripsi: string;
  pertemuan?: number; // 1 - 16
  namaFile: string;
  ukuranFile: string;
  fileUrl?: string;
  fileData?: string;
  fileType?: string;
  tautanEksternal?: string;
  tenggatWaktu: string;
  bobotPersen?: number;
  cpmkTarget?: string[];
  rubrikPenilaian?: string;
  tanggalUnggah: string;
  waktuUnggah: string;
  status: 'Aktif' | 'Draft' | 'Ditutup';
  jumlahUnduhan?: number;
}

export interface RubrikItem {
  aspek: string;
  bobotPersen: number;
  skor: number; // 0 - 100
  deskripsi?: string;
}

export interface FeedbackKualitatif {
  kelebihan?: string; // Aspek positif & kekuatan tugas
  kelemahan?: string; // Hal yang perlu ditingkatkan / catatan kelemahan
  rekomendasiTindakLanjut?: string; // Saran perbaikan konkret untuk mahasiswa
  aspekOrisinalitas?: string; // Evaluasi Turnitin / orisinalitas ide
  aspekMetodologi?: string; // Evaluasi logika, metodologi & literatur
}

export interface UnggahanTugasMahasiswa {
  id: string;
  mataKuliahKode: string;
  mahasiswaId: string;
  jenisPenilaian: JenisPenilaian;
  judul: string;
  deskripsi?: string;
  pertemuan?: number; // 1 - 16
  namaFile?: string;
  ukuranFile?: string;
  fileUrl?: string;
  tautanEksternal?: string;
  tanggalUnggah: string;
  waktuUnggah: string;
  status: 'Menunggu Penilaian' | 'Sudah Dinilai' | 'Perlu Revisi';
  
  // Penilaian Dosen
  nilaiAngka?: number; // 0 - 100
  hurufMutu?: 'A' | 'B+' | 'B' | 'C' | 'D' | 'E';
  catatanDosen?: string; // Ringkasan umum evaluasi
  feedbackKualitatif?: FeedbackKualitatif; // Umpan balik kualitatif terstruktur
  tanggalDinilai?: string;
  dosenPenilaiId?: string;
  dosenPenilaiNama?: string;
  rubrikPenilaian?: RubrikItem[];
  komentarList?: TugasKomentar[];
}

export interface TugasKomentar {
  id: string;
  penulisId: string;
  penulisNama: string;
  penulisRole: 'mahasiswa' | 'dosen' | 'kaprodi';
  pesan: string;
  tanggal: string;
  waktu: string;
}

// Feed Aktivitas Dokumen Tugas Perkuliahan
export type TipeAktivitasDokumen =
  | 'UNGGAH_BARU'
  | 'PEMBARUAN_DOKUMEN'
  | 'HAPUS_DOKUMEN'
  | 'UNDUHAN_MAHASISWA'
  | 'KOMENTAR_BARU';

export interface LogAktivitasDokumenTugas {
  id: string;
  tipe: TipeAktivitasDokumen;
  judulAktivitas: string;
  detail: string;
  mataKuliahKode: string;
  mataKuliahNama: string;
  kategoriTugas?: KategoriTugasKuliah;
  pertemuan?: number;
  namaDokumen?: string;
  dokumenId?: string;
  pelakuId: string;
  pelakuNama: string;
  pelakuRole: 'dosen' | 'mahasiswa' | 'kaprodi' | 'sistem';
  timestamp: string; // ISO format e.g. 2026-10-31T06:20:00.000Z
  waktuRelatif?: string;
}

// Jalur Tugas Akhir
export type JalurTugasAkhir = 'Jalur Tesis' | 'Jalur Rekognisi Artikel';

export interface JalurTesisData {
  id: string;
  mahasiswaId: string;
  judulTesis: string;
  konsentrasi: Konsentrasi;
  pembimbing1Id: string;
  pembimbing2Id: string;
  penguji1Id?: string;
  penguji2Id?: string;
  statusTahap?: string; // e.g. "Proposal", "Penelitian", "Seminar Hasil", "Ujian Tutup"
  turnitinSimilarity?: number;
  
  // Tahap 1: Seminar Proposal (MKPKP013218)
  tahapSempro: {
    status: 'Belum Daftar' | 'Menunggu Jadwal' | 'Terjadwal' | 'Lulus' | 'Revisi' | 'Mengulang';
    tanggalSeminar?: string;
    skorProposalR2?: number; // Skala 0-100 atau 1-4
    skorPresentasiR6?: number;
    skorSikapR8?: number;
    nilaiAkhirSempro?: number;
    suratPersetujuanEtik: boolean;
    beritaAcaraUrl?: string;
    catatanRevisi?: string;
  };

  // Tahap 2: Seminar Hasil Penelitian
  tahapSemhas: {
    status: 'Belum Daftar' | 'Menunggu Jadwal' | 'Terjadwal' | 'Lulus' | 'Revisi';
    tanggalSeminar?: string;
    skorSubstansiR6?: number;
    skorNaskahR7?: number;
    skorSikapR8?: number;
    nilaiAkhirSemhas?: number;
    ujiKemiripanTurnitinPersen?: number; // Must be < 20%
    drafArtikelJurnalSiap: boolean;
    catatanRevisi?: string;
  };

  // Tahap 3: Ujian Tutup / Sidang Tesis (MKPKP014619)
  tahapUjianTutup: {
    status: 'Belum Daftar' | 'Menunggu Jadwal' | 'Terjadwal' | 'Lulus' | 'Revisi';
    tanggalUjian?: string;
    skorPelaksanaanRiset?: number; // 20%
    skorNaskahTesis?: number; // 50%
    skorUjianTesis?: number; // 30%
    nilaiAkhirTesis?: number;
    hurufMutu?: 'A' | 'B+' | 'B';
    nomorSkKelulusan?: string;
    catatanTimPenguji?: string;
  };

  statusVerifikasiKaprodi: boolean;
  statusValidasiDirektur: boolean;
}

export interface JalurRekognisiData {
  id: string;
  mahasiswaId: string;
  judulArtikel: string;
  namaJurnal: string;
  indeksJurnal: 'Sinta 1' | 'Sinta 2' | 'Scopus Q1' | 'Scopus Q2' | 'Scopus Q3' | 'Scopus Q4' | 'WoS / ESCI' | 'Prosiding Internasional Terindeks';
  pembimbing1Id: string;
  pembimbing2Id: string;
  tanggalSubmit: string;
  tanggalAccepted: string;
  tanggalPublished?: string;
  nomorDoi?: string;
  urlArtikel?: string;
  nomorLoA: string;
  buktiLoaFileUrl?: string;
  buktiKorespondensiUrl?: string;
  naskahArtikelUrl?: string;
  
  // Penilaian Diseminasi & Ekuivalensi Tesis
  skorSubstansiDiseminasi: number; // Rubrik R6 / R7
  skorKontribusiKebaruan: number;
  skorKesesuaianKonsentrasi: number;
  nilaiEkuivalensiTesis: number; // 0 - 100
  hurufMutuEkuivalensi: 'A' | 'B+';
  
  statusDiseminasi: 'Diajukan' | 'Review Penguji' | 'Terverifikasi Kaprodi' | 'Disahkan Direktur Pascasarjana' | 'Perlu Perbaikan';
  statusValidasi?: string;
  catatanReviewer?: string;
  nomorSkEkuivalensi?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'attendance' | 'assignment' | 'thesis' | 'system' | 'reminder';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
  category?: 'cpmk' | 'tesis' | 'logbook' | 'perkuliahan' | 'system';
  targetRole?: 'all' | 'dosen' | 'mahasiswa' | 'kaprodi' | 'direktur' | 'admin' | 'gpmf';
  deadline?: string;
  urgent?: boolean;
  sisaWaktu?: string;
}

export interface MonthlyReportItem {
  id: string;
  bulanTahun: string; // e.g., "Oktober 2026"
  dosenPembimbingId: string;
  mahasiswaId: string;
  totalKehadiranPersen: number;
  rataRataNilaiTugas: number;
  progresTesis: string;
  statusKetercapaianCpmk: 'Memuaskan' | 'Cukup' | 'Perlu Bimbingan Intensif';
  tanggalKirimOtomatis: string;
  statusTerkirim: boolean;
  catatanEvaluasiPembimbing?: string;
}

// Logbook Bimbingan Tesis Magister
export type BabTesis =
  | 'Bab I: Pendahuluan & Latar Belakang'
  | 'Bab II: Kajian Pustaka & Kerangka Teori'
  | 'Bab III: Metodologi Penelitian & Instrumen'
  | 'Bab IV: Hasil Penelitian & Pembahasan'
  | 'Bab V: Kesimpulan, Implikasi & Saran'
  | 'Naskah Lengkap Tesis (Bab I - V)'
  | 'Draf Artikel Ilmiah / Rekognisi Jurnal';

export type LogbookStatus =
  | 'Menunggu Review'
  | 'Revisi Diperlukan'
  | 'Disetujui Pembimbing'
  | 'Selesai & Lanjut Bab Berikutnya'
  | 'Sedang Direview';

export interface LogbookKomentar {
  id: string;
  penulisId: string;
  penulisNama: string;
  penulisRole: 'mahasiswa' | 'dosen';
  dosenRole?: 'Pembimbing 1' | 'Pembimbing 2';
  pesan: string;
  tanggal: string;
  waktu: string;
}

export interface LogbookTesisEntry {
  id: string;
  mahasiswaId: string;
  tesisId?: string;
  mingguKe: number;
  semester: 1 | 2 | 3 | 4;
  tanggal: string;
  babTarget: BabTesis;
  progresPersen: number; // 0 - 100%
  kegiatanDilakukan: string; // Detail pencatatan progres mingguan
  kendalaDihadapi?: string; // Kendala / pertanyaan riset ke pembimbing
  rencanaMingguDepan: string; // Target progres minggu berikutnya
  
  // Unggahan Draft Bab
  namaDraftFile?: string;
  ukuranFile?: string;
  urlDraftFile?: string; // Tautan file / Google Drive / berkas
  versiDraft?: string; // misal: "v1.0", "v2.1"
  
  // Feedback Dosen Pembimbing
  targetPembimbing: 'Pembimbing 1' | 'Pembimbing 2' | 'Kedua Pembimbing';
  statusReview: LogbookStatus;
  feedbackDosen?: string;
  catatanRevisi?: string;
  rekomendasiTindakLanjut?: string;
  tanggalReview?: string;
  dosenReviewerId?: string;
  dosenReviewerNama?: string;
  dosenReviewerRole?: 'Pembimbing 1' | 'Pembimbing 2';
  parafDigital?: boolean; // Tanda tangan / paraf digital pembimbing
  
  // Kolom komentar interaktif / thread diskusi mahasiswa & pembimbing
  komentarList: LogbookKomentar[];
}

// Repositori Dokumen Digital Pascasarjana (Naskah Final Tesis & Dokumen Rekognisi)
export type StudentDocCategory =
  | 'Naskah Final Tesis (PDF)'
  | 'Artikel Rekognisi Jurnal (PDF)'
  | 'Surat Penerimaan / LoA (PDF)'
  | 'Sertifikat Uji Turnitin / Plagiarisme'
  | 'Surat Persetujuan Etik Penelitian'
  | 'Bukti Korespondensi & Diseminasi'
  | 'Lembar Pengesahan Tesis';

export type StudentDocVerificationStatus = 'Terverifikasi' | 'Menunggu Verifikasi' | 'Revisi Diperlukan';

export type StudentDocAccessLevel = 'Publik Pascasarjana' | 'Akses Terbatas Sivitas' | 'Embargo Riset';

export interface StudentDocumentItem {
  id: string;
  mahasiswaId: string;
  kategori: StudentDocCategory;
  namaDokumen: string;
  namaFile: string;
  ukuranFile: string;
  tanggalUnggah: string;
  waktuUnggah?: string;
  statusVerifikasi: StudentDocVerificationStatus;
  verifikatorNama?: string;
  tanggalVerifikasi?: string;
  fileUrl: string;
  catatan?: string;
  sha256Hash: string;
  nomorRegistrasiArsip: string; // e.g. "REPO-PASCA-2026-0041"
  tingkatAkses: StudentDocAccessLevel;
  metadataTambahan?: {
    judulTesisAtauArtikel?: string;
    indeksJurnal?: string;
    persentaseTurnitin?: number;
    tahunKelulusan?: string;
    pembimbingIds?: string[];
  };
}

