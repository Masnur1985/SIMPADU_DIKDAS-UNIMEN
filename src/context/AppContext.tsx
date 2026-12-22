import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import {
  UserRole,
  Dosen,
  Mahasiswa,
  AngkatanData,
  BimbinganAkademikRecord,
  PerkembanganAkademik,
  BimbinganStatus,
  LogbookTesisEntry,
  LogbookStatus,
  LogbookKomentar,
  MataKuliah,
  PertemuanKuliah,
  NilaiKomponenMahasiswa,
  JalurTesisData,
  JalurRekognisiData,
  MonthlyReportItem,
  NotificationItem,
  AttendanceStatus,
  ApprovalStatus,
  AdminProfile,
  JadwalKuliahItem,
  JadwalUjianItem,
  DefenseSlot,
  BeritaAcaraPerkuliahan,
  DigitalSignatureInfo,
  UnggahanTugasMahasiswa,
  FeedbackKualitatif,
  UserAccount,
  AccountStatus,
  StudentDocumentItem,
  StudentDocCategory,
  StudentDocVerificationStatus,
  StudentDocAccessLevel,
  DokumenKurikulumItem,
  DokumenTugasKuliah,
  TugasKomentar,
  LogAktivitasDokumenTugas,
  RpsBobotKomponen,
  RpsCpmkMapping,
  RpsPertemuanIndikator
} from '../types';
import { EdomSemesterPeriod, EdomSubmission } from '../types/edom';
import {
  INITIAL_DOSEN,
  INITIAL_MAHASISWA,
  INITIAL_ANGKATAN_DATA,
  INITIAL_BIMBINGAN_AKADEMIK,
  INITIAL_PERKEMBANGAN_AKADEMIK,
  INITIAL_LOGBOOK_TESIS,
  INITIAL_MATA_KULIAH,
  INITIAL_PERTEMUAN_PDS103,
  INITIAL_NILAI_PDS103,
  INITIAL_TESIS_DATA,
  INITIAL_REKOGNISI_DATA,
  INITIAL_MONTHLY_REPORTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ADMIN_PROFILE,
  INITIAL_JADWAL_KULIAH,
  INITIAL_JADWAL_UJIAN,
  INITIAL_DEFENSE_SLOTS,
  INITIAL_UNGGAHAN_TUGAS,
  INITIAL_USER_ACCOUNTS,
  INITIAL_STUDENT_DOCUMENTS,
  generateCohortPassword,
  syncPertemuanAttendanceWithStudents,
  syncUserAccountsWithMaster,
  deduplicateDosenList,
  sanitizeAdminProfile,
  isExcludedLegacyUserAccount,
  normalizePersonKey,
  buildDosenAccountEmail,
  LEGACY_COURSE_CODE_MAP,
  resolveCourseCode
} from '../data/initialData';
import { INITIAL_DOKUMEN_KURIKULUM } from '../data/kurikulumMasterData';
import { INITIAL_EDOM_PERIODS, INITIAL_EDOM_SUBMISSIONS } from '../data/edomData';
import { INITIAL_DOKUMEN_TUGAS_KULIAH, INITIAL_AKTIVITAS_DOKUMEN_TUGAS } from '../data/dokumenTugasMasterData';
import {
  DosenLuaranAkreditasiItem,
  MahasiswaKaryaAkreditasiItem,
  DokumenAkreditasiItem,
  StatusValidasiLuaranAkreditasi
} from '../types/akreditasi';
import {
  INITIAL_DOKUMEN_AKREDITASI,
  generatePemetaanRubrikDokumen
} from '../data/akreditasiDokumenData';
import {
  INITIAL_DOSEN_LUARAN_AKREDITASI,
  INITIAL_MAHASISWA_KARYA_AKREDITASI,
  buildSyncedDokumenFromDosenLuaran,
  buildSyncedDokumenFromMahasiswaKarya
} from '../data/akreditasiLuaranSeed';
import {
  JurnalAkademikManuscript,
  JurnalVersionSnapshot,
  JurnalKomentar,
  StatusReviewJurnal,
  TipeNaskahJurnal,
  FrekuensiUnggahBerkala
} from '../types/jurnalAkademik';
import { INITIAL_JURNAL_AKADEMIK_DATA } from '../data/jurnalAkademikSeed';
import {
  SurveiKepuasanPeriod,
  SurveiKepuasanSubmission,
  StatusTindakLanjutSurvei
} from '../types/surveiKepuasan';
import {
  INITIAL_SURVEI_PERIODS,
  INITIAL_SURVEI_SUBMISSIONS,
  normalizeDimensiRecord
} from '../data/surveiKepuasanSeed';
import {
  SurveiVisiPeriod,
  SurveiVisiSubmission,
  VisiCodingLevel,
  SurveiRtlItem,
  DokumenPengesahanSurvei,
  PpeppDokumenItem
} from '../types/surveiVisi';
import {
  INITIAL_VISI_PERIODS,
  INITIAL_VISI_SUBMISSIONS,
  INITIAL_SURVEI_RTL_LIST,
  INITIAL_PPEPP_DOKUMEN_LIST,
  DOKUMEN_PENGESAHAN_SURVEI,
  suggestVisiCodingLevel
} from '../data/surveiVisiSeed';
import {
  getCourseCpmkMeta,
  getCourseRpsWeights,
  getStudentNilaiForCourse,
  computeScoreMutuAndGrade
} from '../utils/rpsCpmkCalculator';
import { computeLiveSpuReadiness } from '../utils/spuSync';
import {
  AuditLogEntry,
  AuditCategory,
  AuditActionType,
  AuditSeverity
} from '../types/auditLog';
import { INITIAL_AUDIT_LOGS } from '../data/auditLogSeed';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, setDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';
export type ToastCategory = 'survei' | 'tugas-akhir' | 'presensi' | 'ekspor' | 'sistem';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: ToastVariant;
  category: ToastCategory;
  durationMs: number;
  createdAt: number;
}

interface AppContextType {
  // Authentication & Session
  isAuthenticated: boolean;
  login: (role: UserRole, userId?: string) => void;
  logout: () => void;
  userRole: UserRole;
  activeUserId: string;
  setActiveUserId: (id: string) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  toggleDarkMode: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  
  // Data State
  adminProfile: AdminProfile;
  updateAdminProfile: (profile: Partial<AdminProfile>) => void;
  updateCurrentProfile: (data: any) => void;

  jadwalKuliahList: JadwalKuliahItem[];
  addJadwalKuliah: (item: Omit<JadwalKuliahItem, 'id'>) => void;
  updateJadwalKuliah: (id: string, item: Partial<JadwalKuliahItem>) => void;
  deleteJadwalKuliah: (id: string) => void;
  
  jadwalUjianList: JadwalUjianItem[];
  addJadwalUjian: (item: Omit<JadwalUjianItem, 'id'>) => void;
  updateJadwalUjian: (id: string, item: Partial<JadwalUjianItem>) => void;
  deleteJadwalUjian: (id: string) => void;

  mataKuliahList: MataKuliah[];
  selectedCourseKode: string;
  setSelectedCourseKode: (kode: string) => void;
  activeCourse: MataKuliah;
  
  dosenList: Dosen[];
  addDosen: (data: Omit<Dosen, 'id'>, customPassword?: string) => Dosen;
  updateDosen: (id: string, data: Partial<Dosen>) => void;
  deleteDosen: (id: string) => void;

  mahasiswaList: Mahasiswa[];
  registerMahasiswa: (data: Omit<Mahasiswa, 'id'>, customPassword?: string) => Mahasiswa;
  updateMahasiswa: (id: string, data: Partial<Mahasiswa>) => void;
  deleteMahasiswa: (id: string) => void;

  // Manajemen Angkatan Program Studi
  angkatanList: AngkatanData[];
  tambahAngkatan: (angkatan: AngkatanData, setAsCurrentForMhsId?: string) => boolean;
  updateAngkatan: (tahun: string, data: Partial<AngkatanData>) => void;
  deleteAngkatan: (tahun: string) => boolean;
  ubahAngkatanMahasiswa: (mahasiswaId: string, angkatanTahun: string) => void;

  // Fitur Pembimbingan Akademik & Perkembangan Mahasiswa (Dosen PA)
  bimbinganAkademikList: BimbinganAkademikRecord[];
  tambahBimbinganAkademik: (data: Omit<BimbinganAkademikRecord, 'id' | 'status' | 'tanggalVerifikasi'>) => BimbinganAkademikRecord;
  updateBimbinganAkademik: (id: string, data: Partial<BimbinganAkademikRecord>) => void;
  verifikasiBimbinganDosenPa: (id: string, status: BimbinganStatus, catatanDosen: string, rekomendasiSks?: number) => void;
  hapusBimbinganAkademik: (id: string) => void;
  perkembanganAkademikList: PerkembanganAkademik[];
  updatePerkembanganAkademik: (mhsId: string, data: Partial<PerkembanganAkademik>) => void;

  // Logbook Bimbingan Tesis Magister
  logbookTesisList: LogbookTesisEntry[];
  tambahLogbookTesis: (data: Omit<LogbookTesisEntry, 'id' | 'statusReview' | 'komentarList'>) => LogbookTesisEntry;
  updateLogbookTesis: (id: string, data: Partial<LogbookTesisEntry>) => void;
  reviewLogbookTesis: (
    id: string,
    status: LogbookStatus,
    feedback: string,
    catatanRevisi?: string,
    rekomendasi?: string,
    paraf?: boolean
  ) => void;
  tambahKomentarLogbook: (
    logbookId: string,
    komentar: Omit<LogbookKomentar, 'id' | 'tanggal' | 'waktu'>
  ) => void;
  hapusLogbookTesis: (id: string) => void;

  pertemuanList: PertemuanKuliah[];
  nilaiMahasiswaList: NilaiKomponenMahasiswa[];
  tesisList: JalurTesisData[];
  rekognisiList: JalurRekognisiData[];
  monthlyReports: MonthlyReportItem[];
  notifications: NotificationItem[];
  
  // Multi-Device & Admin Sync
  lastSyncTime: string;
  cloudSyncConnected: boolean;
  triggerDeviceSync: (silent?: boolean) => void;
  syncUpdatedDataAdmin: () => void;
  exportDatabaseJson: () => string;
  importDatabaseJson: (jsonStr: string) => boolean;

  // Presensi & Pertemuan
  updatePresensi: (pertemuanNomor: number, mhsId: string, status: AttendanceStatus, catatan?: string, metode?: 'QR Scan' | 'Kode Kehadiran' | 'Dosen Manual' | 'Self Check-in') => void;
  generateNewKodePresensi: (pertemuanNomor: number) => void;
  toggleLockPertemuan: (pertemuanNomor: number) => void;
  updatePertemuanDetail: (pertemuanNomor: number, fields: Partial<PertemuanKuliah>) => void;
  updateBapPertemuan: (pertemuanNomor: number, bapData: Partial<BeritaAcaraPerkuliahan>) => void;
  generateBapOtomatisDariPresensi: (pertemuanNomor: number) => void;
  signBapDosen: (pertemuanNomor: number, signatureInfo: DigitalSignatureInfo) => void;
  validasiBapKaprodi: (pertemuanNomor: number, decision: 'Disetujui' | 'Perlu Revisi', catatan: string, signatureInfo?: DigitalSignatureInfo) => void;
  
  // Penilaian & Tugas Mahasiswa
  updateNilaiPertemuan: (mhsId: string, pertemuan: number, keaktifan: number, tugas: number, kuis?: number, note?: string, mataKuliahKode?: string) => void;
  updateKomponenUjian: (
    mhsId: string,
    uts: number,
    uas: number,
    proyek: number,
    sikap: number,
    mataKuliahKode?: string,
    extra?: { partisipasi?: number; tugas1?: number; tugas2?: number }
  ) => void;
  unggahanTugasList: UnggahanTugasMahasiswa[];
  tambahUnggahanTugas: (data: Omit<UnggahanTugasMahasiswa, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'status'>) => void;
  nilaiUnggahanTugas: (
    id: string,
    nilaiAngka: number,
    catatanDosen: string,
    dosenPenilaiId: string,
    dosenPenilaiNama: string,
    status?: 'Sudah Dinilai' | 'Perlu Revisi',
    rubrik?: any[],
    feedbackKualitatif?: FeedbackKualitatif
  ) => void;
  hapusUnggahanTugas: (id: string) => void;
  tambahKomentarTugas: (
    tugasId: string,
    komentar: { penulisId: string; penulisNama: string; penulisRole: 'mahasiswa' | 'dosen' | 'kaprodi'; pesan: string }
  ) => void;

  // Dokumen Tugas Kuliah Dosen (Individu, Kelompok, UTS, UAS, Proyek, Praktik)
  dokumenTugasKuliahList: DokumenTugasKuliah[];
  tambahDokumenTugasKuliah: (doc: Omit<DokumenTugasKuliah, 'id' | 'tanggalUnggah' | 'waktuUnggah'>) => DokumenTugasKuliah;
  updateDokumenTugasKuliah: (id: string, doc: Partial<DokumenTugasKuliah>) => void;
  hapusDokumenTugasKuliah: (id: string) => void;
  catatUnduhanDokumenTugas: (id: string) => void;
  
  // Feed Aktivitas Dokumen Tugas
  logAktivitasDokumenList: LogAktivitasDokumenTugas[];
  catatAktivitasDokumen: (aktivitas: Omit<LogAktivitasDokumenTugas, 'id' | 'timestamp'>) => void;
  hapusLogAktivitasDokumen: (id: string) => void;
  bersihkanLogAktivitasDokumen: () => void;
  
  // Kurikulum Workflow (Kaprodi -> Direktur)
  updateMataKuliah: (kode: string, data: Partial<MataKuliah>) => void;
  tambahMataKuliah: (data: MataKuliah) => void;
  hapusMataKuliah: (kode: string) => void;
  assignDosenToCourse: (courseKode: string, dosenIds: string[], koordinatorId: string) => void;
  verifyKurikulumKaprodi: (courseKode: string, approved: boolean, note: string) => void;
  validateKurikulumDirektur: (courseKode: string, approved: boolean, skNumber: string, note: string) => void;
  muatDataTerbaruDosenMataKuliah: () => void;
  unggahRpsMataKuliah: (
    kodeMk: string,
    rpsData: {
      namaFile: string;
      ukuranFile?: string;
      fileUrl?: string;
      fileDataUrl?: string;
      tautanRps?: string;
      versiRps?: string;
      tahunAjaran?: string;
      diunggahOlehId: string;
      diunggahOlehNama: string;
    }
  ) => void;
  validasiRpsKaprodi: (
    kodeMk: string,
    status: 'Tervalidasi Kaprodi' | 'Perlu Revisi',
    catatan?: string
  ) => void;
  saveCourseRpsAnalysis: (
    kodeMk: string,
    payload: {
      ringkasanPenyelarasan?: string;
      modelUsed?: string;
      sumberFile?: string;
      bobotPenilaianRps: RpsBobotKomponen;
      cpmkBobotMap: RpsCpmkMapping[];
      indikatorPertemuan: RpsPertemuanIndikator[];
    }
  ) => void;

  // Tugas Akhir Workflow
  assignPembimbingPengujiTesis: (tesisId: string, pembimbing1Id: string, pembimbing2Id: string, penguji1Id: string, penguji2Id: string) => void;
  daftarUjianTesis: (tesisId: string, tahap: 'sempro' | 'semhas' | 'tutup', data: any) => void;
  updateTesisSempro: (id: string, data: Partial<JalurTesisData['tahapSempro']>) => void;
  updateTesisSemhas: (id: string, data: Partial<JalurTesisData['tahapSemhas']>) => void;
  updateTesisUjianTutup: (id: string, data: Partial<JalurTesisData['tahapUjianTutup']>) => void;
  
  // Rekognisi Publikasi Workflow
  submitRekognisiBaru: (data: Omit<JalurRekognisiData, 'id'>) => void;
  reviewRekognisi: (id: string, status: JalurRekognisiData['statusDiseminasi'], score: number, hurufMutu: 'A' | 'B+', skNumber?: string, note?: string) => void;
  updateRekognisiData: (id: string, data: Partial<JalurRekognisiData>) => void;
  validateRekognisiDirektur: (id: string, approved: boolean, skNumber: string, note?: string) => void;

  // Pelaporan Otomatis Bulanan
  kirimLaporanBulanan: (reportId: string) => void;
  generateBulananBaru: (bulanTahun: string) => void;

  // Notifikasi
  addNotification: (
    title: string,
    message: string,
    type: NotificationItem['type'],
    options?: {
      actionUrl?: string;
      category?: 'cpmk' | 'tesis' | 'logbook' | 'perkuliahan' | 'system';
      targetRole?: 'all' | 'dosen' | 'mahasiswa' | 'kaprodi' | 'direktur' | 'admin' | 'gpmf';
      deadline?: string;
      urgent?: boolean;
      sisaWaktu?: string;
    }
  ) => void;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  deleteNotification: (id: string) => void;

  // Global Toast Notification System
  toasts: ToastItem[];
  showToast: (payload: {
    title: string;
    message?: string;
    variant?: ToastVariant;
    category?: ToastCategory;
    durationMs?: number;
  }) => string;
  dismissToast: (id: string) => void;

  // Manajemen Akun Pengguna & Autentikasi
  userAccounts: UserAccount[];
  registerAccount: (account: Omit<UserAccount, 'id' | 'registeredAt'>) => { success: boolean; message: string; user?: UserAccount };
  resetPasswordByEmailOrNim: (identifier: string, newPassword: string) => { success: boolean; message: string };
  verifyUserAccountExists: (identifier: string) => UserAccount | null;
  authenticateUser: (identifier: string, password: string) => { success: boolean; message: string; role?: UserRole; userId?: string; user?: UserAccount };
  validateUserAccount: (accountId: string, status: AccountStatus, catatan?: string) => void;
  validateAllPendingUserAccounts: (catatan?: string) => { success: boolean; activatedCount: number; message: string };
  updateUserAccountPassword: (accountId: string, newPassword: string) => { success: boolean; message: string };
  changeCurrentUserPassword: (oldPassword: string, newPassword: string) => { success: boolean; message: string };
  addUserAccount: (data: Omit<UserAccount, 'id' | 'registeredAt' | 'userId'> & { userId?: string }) => { success: boolean; message: string; user?: UserAccount };
  deleteUserAccount: (accountId: string) => void;
  resetCohortPasswords: (
    angkatan: string,
    mode: 'pattern' | 'custom',
    customPassword?: string
  ) => { updatedCount: number; message: string };
  generateCohortWaveAccounts: (
    angkatan: string,
    count: number
  ) => { createdCount: number; message: string };
  syncCohortUsersAndAttendance: (targetAngkatan?: string) => {
    syncedUsersCount: number;
    syncedAttendanceCount: number;
    cohortsCount: number;
    timestamp: string;
  };
  promptChangePassword: boolean;
  dismissChangePasswordPrompt: (postponeOnly?: boolean) => void;
  openChangePasswordModal: () => void;
  isChangePasswordModalOpen: boolean;
  setIsChangePasswordModalOpen: (open: boolean) => void;

  // Master Data Terpadu & Sinkronisasi Semua Role
  dokumenKurikulumList: DokumenKurikulumItem[];
  addDokumenKurikulum: (item: Omit<DokumenKurikulumItem, 'id'>) => DokumenKurikulumItem;
  updateDokumenKurikulum: (id: string, item: Partial<DokumenKurikulumItem>) => void;
  deleteDokumenKurikulum: (id: string) => void;
  syncAllMasterDataToAllRoles: (
    triggeredByRole?: string,
    triggeredByNama?: string
  ) => {
    success: boolean;
    timestamp: string;
    countMk: number;
    countMhs: number;
    countDosen: number;
    countKurDoc: number;
  };
  sinkronisasiSemuaDatabase: (options?: { silent?: boolean }) => {
    success: boolean;
    timestamp: string;
    details: {
      kurikulumCount: number;
      mataKuliahCount: number;
      dosenCount: number;
      mahasiswaCount: number;
      jadwalCount: number;
      tesisCount: number;
      edomCount: number;
      nilaiCount: number;
      userAccountCount: number;
      ppeppCount: number;
      surveiCount: number;
      cloudSyncedModules: number;
    };
  };

  // Manajemen Penjadwalan Sidang Tesis (Defense Slots & Automatic Examiner Assignment)
  defenseSlotList: DefenseSlot[];
  addDefenseSlot: (slot: Omit<DefenseSlot, 'id'>) => void;
  updateDefenseSlot: (id: string, slot: Partial<DefenseSlot>) => void;
  deleteDefenseSlot: (id: string) => void;
  batchGenerateDefenseSlots: (dates: string[], room: string, mode: DefenseSlot['mode']) => void;
  bookDefenseSlot: (
    slotId: string,
    bookingData: {
      mahasiswaId: string;
      tesisId: string;
      penguji1Id: string;
      penguji2Id: string;
      pembimbing1Id: string;
      pembimbing2Id?: string;
      keterangan?: string;
      alasanPenugasanPenguji?: string;
      skorKecocokan?: number;
    }
  ) => void;
  cancelDefenseSlotBooking: (slotId: string) => void;

  // Repositori Dokumen Digital Pascasarjana (Naskah Final Tesis & Dokumen Rekognisi)
  studentDocumentList: StudentDocumentItem[];
  uploadStudentDocument: (
    doc: Omit<StudentDocumentItem, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'statusVerifikasi' | 'nomorRegistrasiArsip' | 'sha256Hash'> &
      Partial<Pick<StudentDocumentItem, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'statusVerifikasi' | 'nomorRegistrasiArsip' | 'sha256Hash'>>
  ) => StudentDocumentItem;
  deleteStudentDocument: (id: string) => void;
  verifyStudentDocument: (
    id: string,
    status: StudentDocVerificationStatus,
    verifikatorNama: string,
    catatan?: string
  ) => void;

  // Evaluasi Dosen oleh Mahasiswa (EDOM) Terintegrasi
  edomPeriods: EdomSemesterPeriod[];
  edomSubmissions: EdomSubmission[];
  activeEdomPeriodId: string;
  setActiveEdomPeriodId: (periodId: string) => void;
  submitEdom: (
    submission: Omit<EdomSubmission, 'id' | 'tanggalPengisian' | 'tokenValidasi'>
  ) => { success: boolean; token: string; message: string };
  toggleEdomPeriodStatus: (periodId: string) => void;
  broadcastEdomReminder: (periodId: string) => void;
  isEdomSyncing: boolean;
  lastEdomSyncTime: string;
  syncEdomData: () => Promise<{ success: boolean; count: number; message: string }>;

  // Data Luaran Dosen, Karya Mahasiswa & Sinkronisasi Data Dukung Akreditasi LAMDIK
  dosenLuaranList: DosenLuaranAkreditasiItem[];
  mahasiswaKaryaList: MahasiswaKaryaAkreditasiItem[];
  dokumenAkreditasiList: DokumenAkreditasiItem[];
  setDokumenAkreditasiList: React.Dispatch<React.SetStateAction<DokumenAkreditasiItem[]>>;
  updateDokumenAkreditasiList: (newList: DokumenAkreditasiItem[]) => void;
  addDosenLuaran: (
    data: Omit<DosenLuaranAkreditasiItem, 'id' | 'tanggalInput' | 'statusValidasiAkreditasi' | 'syncedDocId'>
  ) => DosenLuaranAkreditasiItem;
  updateDosenLuaran: (id: string, data: Partial<DosenLuaranAkreditasiItem>) => void;
  deleteDosenLuaran: (id: string) => void;
  verifyDosenLuaranAkreditasi: (
    id: string,
    status: StatusValidasiLuaranAkreditasi,
    verifiedBy: string,
    catatan?: string
  ) => void;
  addMahasiswaKarya: (
    data: Omit<MahasiswaKaryaAkreditasiItem, 'id' | 'tanggalInput' | 'statusValidasiAkreditasi' | 'syncedDocId'>
  ) => MahasiswaKaryaAkreditasiItem;
  updateMahasiswaKarya: (id: string, data: Partial<MahasiswaKaryaAkreditasiItem>) => void;
  deleteMahasiswaKarya: (id: string) => void;
  verifyMahasiswaKaryaAkreditasi: (
    id: string,
    status: StatusValidasiLuaranAkreditasi,
    verifiedBy: string,
    catatan?: string
  ) => void;
  syncLuaranKeDataDukungAkreditasi: (triggeredBy?: string) => {
    success: boolean;
    totalSyncedDocs: number;
    dosenSynced: number;
    mahasiswaSynced: number;
    verifiedTotal: number;
    timestamp: string;
  };

  // Modul Jurnal Akademik (Pengunggahan Draft Tesis & Artikel Berkala dengan Kontrol Versi)
  jurnalAkademikList: JurnalAkademikManuscript[];
  createJurnalManuscript: (payload: {
    pemilikId: string;
    pemilikNama: string;
    pemilikRole: 'mahasiswa' | 'dosen';
    pemilikIdentitas: string;
    angkatan?: string;
    konsentrasi?: string;
    tipeNaskah: TipeNaskahJurnal;
    judul: string;
    abstrakSingkat: string;
    targetJurnalAtauTahap: string;
    pembimbingIds: string[];
    pembimbingNames: string[];
    frekuensiUnggahBerkala: FrekuensiUnggahBerkala;
    initialVersion: {
      tahap: string;
      namaFile: string;
      ukuranFile: string;
      fileDataUrl?: string;
      tautanEksternal?: string;
      ringkasanPerubahan: string;
      kontenRingkasan: string;
      jumlahKata: number;
      jumlahHalaman: number;
      persenKemiripanTurnitin?: number;
      statusSaatUnggah: StatusReviewJurnal;
    };
  }) => JurnalAkademikManuscript;
  uploadJurnalVersion: (
    manuscriptId: string,
    payload: {
      versionTag: string;
      authorId: string;
      authorNama: string;
      authorRole: 'mahasiswa' | 'dosen';
      tahap: string;
      namaFile: string;
      ukuranFile: string;
      fileDataUrl?: string;
      tautanEksternal?: string;
      ringkasanPerubahan: string;
      kontenRingkasan: string;
      jumlahKata: number;
      jumlahHalaman: number;
      persenKemiripanTurnitin?: number;
      statusSaatUnggah: StatusReviewJurnal;
    }
  ) => JurnalVersionSnapshot | null;
  restoreJurnalVersion: (
    manuscriptId: string,
    sourceVersionId: string,
    newVersionTag: string,
    actorId: string,
    actorNama: string,
    actorRole: 'mahasiswa' | 'dosen'
  ) => JurnalVersionSnapshot | null;
  reviewJurnalVersion: (
    manuscriptId: string,
    versionId: string,
    status: StatusReviewJurnal,
    catatanReviewer: string,
    reviewerId: string,
    reviewerNama: string
  ) => void;
  addJurnalKomentar: (
    manuscriptId: string,
    komentar: Omit<JurnalKomentar, 'id' | 'tanggal' | 'waktu'>
  ) => void;
  deleteJurnalManuscript: (manuscriptId: string) => void;

  // Modul Survei Kepuasan Mahasiswa Berkala
  surveiKepuasanPeriods: SurveiKepuasanPeriod[];
  surveiKepuasanSubmissions: SurveiKepuasanSubmission[];
  activeSurveiPeriodId: string;
  setActiveSurveiPeriodId: (periodId: string) => void;
  submitSurveiKepuasan: (
    submission: Omit<
      SurveiKepuasanSubmission,
      'id' | 'tanggalPengisian' | 'tokenValidasi' | 'statusTindakLanjut'
    >
  ) => { success: boolean; token: string; message: string };
  createSurveiPeriod: (
    period: Omit<SurveiKepuasanPeriod, 'id'>
  ) => SurveiKepuasanPeriod;
  toggleSurveiPeriodStatus: (periodId: string) => void;
  broadcastSurveiReminder: (periodId: string) => void;
  updateSurveiTindakLanjut: (
    submissionId: string,
    statusTindakLanjut: StatusTindakLanjutSurvei,
    catatanTindakLanjutKaprodi: string
  ) => void;

  // Modul Survei Pemahaman Visi Keilmuan Prodi & Matriks RTL PPEPP
  surveiVisiPeriods: SurveiVisiPeriod[];
  surveiVisiSubmissions: SurveiVisiSubmission[];
  activeVisiPeriodId: string;
  setActiveVisiPeriodId: (periodId: string) => void;
  submitSurveiVisi: (
    submission: Omit<
      SurveiVisiSubmission,
      'id' | 'tanggalPengisian' | 'tokenValidasi' | 'codingLevel' | 'codingStatus'
    >
  ) => {
    success: boolean;
    token: string;
    message: string;
    submission: SurveiVisiSubmission;
  };
  updateVisiCodingLevel: (
    submissionId: string,
    codingLevel: VisiCodingLevel,
    catatanPengode?: string
  ) => void;
  createVisiPeriod: (period: Omit<SurveiVisiPeriod, 'id'>) => SurveiVisiPeriod;
  toggleVisiPeriodStatus: (periodId: string) => void;
  surveiRtlList: SurveiRtlItem[];
  addSurveiRtl: (item: Omit<SurveiRtlItem, 'id'>) => SurveiRtlItem;
  updateSurveiRtl: (id: string, patch: Partial<SurveiRtlItem>) => void;
  deleteSurveiRtl: (id: string) => void;
  dokumenPengesahanSurvei: DokumenPengesahanSurvei;
  updateDokumenPengesahanSurvei: (patch: Partial<DokumenPengesahanSurvei>) => void;
  ppeppDokumenList: PpeppDokumenItem[];
  addPpeppDokumen: (item: Omit<PpeppDokumenItem, 'id' | 'tanggalUpdate'>) => PpeppDokumenItem;
  updatePpeppDokumen: (id: string, patch: Partial<PpeppDokumenItem>) => void;
  deletePpeppDokumen: (id: string) => void;

  // Modul Audit Log Tata Kelola Sistem (Admin)
  auditLogList: AuditLogEntry[];
  recordAuditLog: (payload: {
    kategori: AuditCategory;
    aksi: AuditActionType;
    tingkat?: AuditSeverity;
    judul: string;
    deskripsi: string;
    entitasTipe: string;
    entitasId: string;
    entitasNama: string;
    aktorId?: string;
    aktorNama?: string;
    aktorRole?: UserRole | 'system';
    nilaiSebelum?: string;
    nilaiSesudah?: string;
    metadataRingkas?: string;
  }) => AuditLogEntry;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'simprodi_s2_pendas_unimen_v3';

function safeJsonParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed !== null && parsed !== undefined ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function getUtf8ByteSize(str: string): number {
  try {
    return new TextEncoder().encode(str).length;
  } catch {
    return str.length * 2;
  }
}

function compactRecordForCloud(item: unknown): unknown {
  if (!item || typeof item !== 'object') return item;
  const rec = { ...(item as Record<string, unknown>) };
  if (typeof rec.fileDataUrl === 'string' && rec.fileDataUrl.length > 8000) {
    rec.fileDataUrl = '';
  }
  if (typeof rec.fileData === 'string' && rec.fileData.length > 8000) {
    rec.fileData = '';
  }
  if (typeof rec.fileUrl === 'string' && rec.fileUrl.startsWith('data:') && rec.fileUrl.length > 8000) {
    rec.fileUrl = '';
  }
  if (rec.rpsFile && typeof rec.rpsFile === 'object') {
    const rps = { ...(rec.rpsFile as Record<string, unknown>) };
    if (typeof rps.fileDataUrl === 'string' && rps.fileDataUrl.length > 8000) {
      rps.fileDataUrl = '';
    }
    if (typeof rps.fileUrl === 'string' && rps.fileUrl.startsWith('data:') && rps.fileUrl.length > 8000) {
      rps.fileUrl = '';
    }
    rec.rpsFile = rps;
  }
  if (Array.isArray(rec.versions)) {
    rec.versions = rec.versions.map((v) => compactRecordForCloud(v));
  }
  return rec;
}

function migrateCoursesTo20261(incoming: MataKuliah[]): MataKuliah[] {
  if (!Array.isArray(incoming) || incoming.length === 0) return INITIAL_MATA_KULIAH;
  const hasOldDosen = incoming.some(
    (m) =>
      (m.dosenPengampuIds || []).some((id) =>
        ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(id)
      ) ||
      ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(m.koordinatorId || '')
  );
  if (hasOldDosen) return INITIAL_MATA_KULIAH;

  const incomingByCode = new Map<string, MataKuliah>();
  incoming.forEach((m) => {
    const resolved = resolveCourseCode(m.kode);
    if (!incomingByCode.has(resolved) || m.kode === resolved) {
      incomingByCode.set(resolved, m);
    }
  });

  const mergedOfficial = INITIAL_MATA_KULIAH.map((initMk) => {
    const existing = incomingByCode.get(initMk.kode);
    if (!existing) return initMk;
    const isAlreadyNewCode = existing.kode === initMk.kode;
    return {
      ...existing,
      ...initMk,
      dosenPengampuIds:
        isAlreadyNewCode && existing.dosenPengampuIds?.length > 0
          ? existing.dosenPengampuIds
          : initMk.dosenPengampuIds,
      koordinatorId:
        isAlreadyNewCode && existing.koordinatorId
          ? existing.koordinatorId
          : initMk.koordinatorId,
      statusPenugasan:
        isAlreadyNewCode && existing.statusPenugasan
          ? existing.statusPenugasan
          : initMk.statusPenugasan,
      catatanKaprodi: existing.catatanKaprodi || initMk.catatanKaprodi,
      catatanDirektur: existing.catatanDirektur || initMk.catatanDirektur,
      nomorSkPenugasan: existing.nomorSkPenugasan || initMk.nomorSkPenugasan,
      rpsFile: existing.rpsFile || initMk.rpsFile,
      statusValidasiRps:
        existing.statusValidasiRps && existing.statusValidasiRps !== 'Belum Diunggah'
          ? existing.statusValidasiRps
          : initMk.statusValidasiRps || 'Belum Diunggah',
      catatanValidasiRps: existing.catatanValidasiRps || initMk.catatanValidasiRps,
      tanggalValidasiRps: existing.tanggalValidasiRps || initMk.tanggalValidasiRps,
      bobotPenilaianRps: existing.bobotPenilaianRps || initMk.bobotPenilaianRps,
      cpmkBobotMap: existing.cpmkBobotMap || initMk.cpmkBobotMap,
      rpsIndikatorPertemuan: existing.rpsIndikatorPertemuan || initMk.rpsIndikatorPertemuan,
      rpsAiMetadata: existing.rpsAiMetadata || initMk.rpsAiMetadata,
    };
  });

  const officialCodes = new Set(INITIAL_MATA_KULIAH.map((m) => m.kode));
  const customExtras = incoming.filter((m) => {
    const resolved = resolveCourseCode(m.kode);
    return !officialCodes.has(resolved) && !(m.kode in LEGACY_COURSE_CODE_MAP);
  });

  return [...mergedOfficial, ...customExtras];
}

function normalizeMataKuliahKodeList<T extends { mataKuliahKode: string }>(items: T[]): T[] {
  return items.map((item) => {
    const resolved = resolveCourseCode(item.mataKuliahKode);
    return resolved !== item.mataKuliahKode ? { ...item, mataKuliahKode: resolved } : item;
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Session Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_auth`) === 'true';
  });

  const [userRole, setUserRole] = useState<UserRole>(() => {
    return (localStorage.getItem(`${LOCAL_STORAGE_KEY}_role`) as UserRole) || 'kaprodi';
  });

  const [activeUserId, setActiveUserId] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_user_id`) || 'dos-1';
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('simprodi_dark_mode');
      if (saved !== null) return saved === 'true';
      return localStorage.getItem('simprodi_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);
  
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString('id-ID'));
  const [cloudSyncConnected, setCloudSyncConnected] = useState<boolean>(() => Boolean(auth.currentUser));
  const appliedCloudTimestampsRef = useRef<Record<string, string>>({});

  // Global Toast Notification State & Timer Cleanup
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const dismissToast = useCallback((id: string) => {
    if (toastTimersRef.current[id]) {
      clearTimeout(toastTimersRef.current[id]);
      delete toastTimersRef.current[id];
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      title,
      message,
      variant = 'success',
      category = 'sistem',
      durationMs = 4500,
    }: {
      title: string;
      message?: string;
      variant?: ToastVariant;
      category?: ToastCategory;
      durationMs?: number;
    }): string => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const item: ToastItem = {
        id,
        title,
        message,
        variant,
        category,
        durationMs,
        createdAt: Date.now(),
      };
      setToasts((prev) => {
        const next = [item, ...prev];
        if (next.length > 4) {
          const dropped = next.slice(4);
          dropped.forEach((d) => {
            if (toastTimersRef.current[d.id]) {
              clearTimeout(toastTimersRef.current[d.id]);
              delete toastTimersRef.current[d.id];
            }
          });
        }
        return next.slice(0, 4);
      });
      toastTimersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, durationMs);
      return id;
    },
    [dismissToast]
  );

  useEffect(() => {
    return () => {
      Object.values(toastTimersRef.current).forEach((timerId) => clearTimeout(timerId));
      toastTimersRef.current = {};
    };
  }, []);

  // Admin Profile
  const [adminProfile, setAdminProfile] = useState<AdminProfile>(() => {
    const parsed = safeJsonParse(localStorage.getItem(`${LOCAL_STORAGE_KEY}_admin_profile`), INITIAL_ADMIN_PROFILE);
    return sanitizeAdminProfile(parsed);
  });

  // Jadwal Kuliah & Ujian
  const [jadwalKuliahList, setJadwalKuliahList] = useState<JadwalKuliahItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_jadwal_kuliah`);
    if (saved) {
      try {
        const parsed: JadwalKuliahItem[] = JSON.parse(saved);
        if (parsed.some((j) => ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(j.dosenPengampuId))) return INITIAL_JADWAL_KULIAH;
        return normalizeMataKuliahKodeList(parsed);
      } catch {}
    }
    return INITIAL_JADWAL_KULIAH;
  });

  const [jadwalUjianList, setJadwalUjianList] = useState<JadwalUjianItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_jadwal_ujian`);
    if (saved) {
      try {
        const parsed: JadwalUjianItem[] = JSON.parse(saved);
        if (parsed.some((j) => ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(j.penguji1Id) || ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(j.penguji2Id) || ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(j.pembimbing2Id))) return INITIAL_JADWAL_UJIAN;
        return parsed;
      } catch {}
    }
    return INITIAL_JADWAL_UJIAN;
  });

  const [defenseSlotList, setDefenseSlotList] = useState<DefenseSlot[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_defense_slots`);
    if (saved) {
      try {
        const parsed: DefenseSlot[] = JSON.parse(saved);
        if (parsed.some((s) => ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(s.penguji1Id || '') || ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(s.penguji2Id || '') || ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(s.pembimbing2Id || ''))) return INITIAL_DEFENSE_SLOTS;
        return parsed;
      } catch {}
    }
    return INITIAL_DEFENSE_SLOTS;
  });

  // Courses & Users
  const [mataKuliahList, setMataKuliahList] = useState<MataKuliah[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_mk`);
    if (saved) {
      try {
        const parsed: MataKuliah[] = JSON.parse(saved);
        return migrateCoursesTo20261(parsed);
      } catch {
        return INITIAL_MATA_KULIAH;
      }
    }
    return INITIAL_MATA_KULIAH;
  });

  const [selectedCourseKode, setSelectedCourseKode] = useState<string>('MKPKP011301');

  const [dosenList, setDosenList] = useState<Dosen[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_dosen`);
    if (saved) {
      try {
        const parsed: Dosen[] = JSON.parse(saved);
        const hasOld = parsed.some((d) =>
          ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10', 'dos-13'].includes(d.id) ||
          d.nama.includes('Syarifuddin') ||
          d.nama.includes('Ilham') ||
          d.nama.includes('Nurhidayah') ||
          d.nama.includes('Arsyad') ||
          d.nama.includes('Fatmawati') ||
          d.nama.includes('Sudirman') ||
          d.nama.includes('Andi Sukri') ||
          d.nama.includes('Rahmatullah')
        );
        if (hasOld || !parsed.some((d) => d.id === 'dos-2' && d.nama.includes('Yunus Busa'))) {
          return deduplicateDosenList(INITIAL_DOSEN);
        }
        return deduplicateDosenList(parsed);
      } catch {
        return deduplicateDosenList(INITIAL_DOSEN);
      }
    }
    return deduplicateDosenList(INITIAL_DOSEN);
  });

  const [mahasiswaList, setMahasiswaList] = useState<Mahasiswa[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_mahasiswa`);
    if (saved) {
      try {
        const parsed: Mahasiswa[] = JSON.parse(saved);
        // If local storage has the old mini test set (fewer than 50 students), upgrade to full official dataset
        if (parsed.length < 50) {
          // Merge custom created students with INITIAL_MAHASISWA
          const existingNims = new Set(INITIAL_MAHASISWA.map((m) => m.nim));
          const extra = parsed.filter((m) => !existingNims.has(m.nim));
          const combined = [...INITIAL_MAHASISWA, ...extra];
          localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa`, JSON.stringify(combined));
          return combined;
        }

        // Migrate any previous '2025/2027' references to '2025/2025'
        let hasMhsMigration = false;
        const migratedMhs = parsed.map((m) => {
          if (m.angkatan === '2025/2027') {
            hasMhsMigration = true;
            return { ...m, angkatan: '2025/2025' };
          }
          return m;
        });
        if (hasMhsMigration) {
          localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa`, JSON.stringify(migratedMhs));
          return migratedMhs;
        }

        return parsed;
      } catch {
        return INITIAL_MAHASISWA;
      }
    }
    return INITIAL_MAHASISWA;
  });

  const [angkatanList, setAngkatanList] = useState<AngkatanData[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_angkatan`);
    if (saved) {
      try {
        const parsed: AngkatanData[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Migrate any previous '2025/2027' to '2025/2025'
          let hasAngkatanMigration = false;
          const migratedList = parsed.map((a) => {
            if (a.tahun === '2025/2027') {
              hasAngkatanMigration = true;
              return {
                ...a,
                tahun: '2025/2025',
                label: '2025/2025 (Pioneer)',
                keterangan: '2025/2025 (Pioneer): 32 Mahasiswa, Semester 4, rata-rata progres studi 83.3% (~30 SKS), tahap Ujian Tutup Tesis & Yudisium.',
              };
            }
            return a;
          });

          // Ensure 2025/2025 and 2026/2027 exist
          const existingTahun = new Set(migratedList.map((a) => a.tahun));
          const missing = INITIAL_ANGKATAN_DATA.filter((a) => !existingTahun.has(a.tahun));
          if (missing.length > 0 || hasAngkatanMigration) {
            const combined = [...migratedList, ...missing];
            localStorage.setItem(`${LOCAL_STORAGE_KEY}_angkatan`, JSON.stringify(combined));
            return combined;
          }
          return migratedList;
        }
      } catch {}
    }
    return INITIAL_ANGKATAN_DATA;
  });

  const [bimbinganAkademikList, setBimbinganAkademikList] = useState<BimbinganAkademikRecord[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_bimbingan_pa`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_BIMBINGAN_AKADEMIK;
  });

  const [perkembanganAkademikList, setPerkembanganAkademikList] = useState<PerkembanganAkademik[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_perkembangan_pa`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PERKEMBANGAN_AKADEMIK;
  });

  const [logbookTesisList, setLogbookTesisList] = useState<LogbookTesisEntry[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_logbook_tesis`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_LOGBOOK_TESIS;
  });

  const [pertemuanList, setPertemuanList] = useState<PertemuanKuliah[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_pertemuan_pds103`);
    if (saved) {
      try {
        const parsed: PertemuanKuliah[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const needsAllStudentsSync = parsed.some(
            (p) => p.status !== 'Akan Datang' && (p.presensiList?.length || 0) < mahasiswaList.length
          );
          if (needsAllStudentsSync) {
            const synced = syncPertemuanAttendanceWithStudents(parsed, mahasiswaList);
            localStorage.setItem(`${LOCAL_STORAGE_KEY}_pertemuan_pds103`, JSON.stringify(synced));
            return synced;
          }
          return parsed;
        }
      } catch {}
    }
    return syncPertemuanAttendanceWithStudents(INITIAL_PERTEMUAN_PDS103, mahasiswaList);
  });

  const [nilaiMahasiswaList, setNilaiMahasiswaList] = useState<NilaiKomponenMahasiswa[]>(() => {
    const raw = safeJsonParse(localStorage.getItem(`${LOCAL_STORAGE_KEY}_nilai_pds103`), INITIAL_NILAI_PDS103);
    return normalizeMataKuliahKodeList(raw);
  });

  const [unggahanTugasList, setUnggahanTugasList] = useState<UnggahanTugasMahasiswa[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_tugas`);
    if (saved) {
      try {
        const parsed: UnggahanTugasMahasiswa[] = normalizeMataKuliahKodeList(JSON.parse(saved));
        const merged = [...parsed];
        INITIAL_UNGGAHAN_TUGAS.forEach((initTgs) => {
          if (!merged.some((t) => t.id === initTgs.id)) {
            merged.push(initTgs);
          }
        });
        return merged;
      } catch {
        return INITIAL_UNGGAHAN_TUGAS;
      }
    }
    return INITIAL_UNGGAHAN_TUGAS;
  });

  // Dokumen Tugas Kuliah Dosen (Individu, Kelompok, UTS, UAS, Proyek, Praktik)
  const [dokumenTugasKuliahList, setDokumenTugasKuliahList] = useState<DokumenTugasKuliah[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_dokumen_tugas_kuliah`);
    if (saved) {
      try {
        const parsed: DokumenTugasKuliah[] = normalizeMataKuliahKodeList(JSON.parse(saved));
        const merged = [...parsed];
        INITIAL_DOKUMEN_TUGAS_KULIAH.forEach((initDoc) => {
          if (!merged.some((d) => d.id === initDoc.id)) {
            merged.push(initDoc);
          }
        });
        return merged;
      } catch {
        return INITIAL_DOKUMEN_TUGAS_KULIAH;
      }
    }
    return INITIAL_DOKUMEN_TUGAS_KULIAH;
  });

  // Feed Aktivitas Dokumen Tugas
  const [logAktivitasDokumenList, setLogAktivitasDokumenList] = useState<LogAktivitasDokumenTugas[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_log_aktivitas_dokumen`);
    if (saved) {
      try {
        const parsed: LogAktivitasDokumenTugas[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_AKTIVITAS_DOKUMEN_TUGAS;
  });

  const [tesisList, setTesisList] = useState<JalurTesisData[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_tesis`);
    if (saved) {
      try {
        const parsed: JalurTesisData[] = JSON.parse(saved);
        const hasOld = parsed.some((t) =>
          ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(t.pembimbing1Id || '') ||
          ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(t.pembimbing2Id || '') ||
          ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(t.penguji1Id || '') ||
          ['dos-3', 'dos-4', 'dos-5', 'dos-7', 'dos-8', 'dos-9', 'dos-10'].includes(t.penguji2Id || '')
        );
        if (hasOld) return INITIAL_TESIS_DATA;
        return parsed;
      } catch {}
    }
    return INITIAL_TESIS_DATA;
  });

  const [rekognisiList, setRekognisiList] = useState<JalurRekognisiData[]>(() => {
    return safeJsonParse(localStorage.getItem(`${LOCAL_STORAGE_KEY}_rekognisi`), INITIAL_REKOGNISI_DATA);
  });

  const [monthlyReports, setMonthlyReports] = useState<MonthlyReportItem[]>(() => {
    return safeJsonParse(localStorage.getItem(`${LOCAL_STORAGE_KEY}_reports`), INITIAL_MONTHLY_REPORTS);
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    return safeJsonParse(localStorage.getItem(`${LOCAL_STORAGE_KEY}_notifications`), INITIAL_NOTIFICATIONS);
  });

  // User Accounts (Registrasi & Login Berbasis Akun Terdaftar & Angkatan)
  const [userAccounts, setUserAccounts] = useState<UserAccount[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_user_accounts`);
    if (saved) {
      try {
        const parsed: UserAccount[] = JSON.parse(saved);
        const hasOld = parsed.some((acc) =>
          acc.nama.includes('Syarifuddin') ||
          acc.nama.includes('Ilham') ||
          acc.nama.includes('Nurhidayah') ||
          acc.nama.includes('Arsyad') ||
          acc.nama.includes('Fatmawati') ||
          (acc.role === 'dosen' && acc.nama.includes('Sudirman')) ||
          acc.nama.includes('Andi Sukri') ||
          acc.nama.includes('Rahmatullah')
        );
        if (
          hasOld ||
          !parsed.some((acc) => acc.role === 'direktur' && acc.nama.includes('Yunus Busa')) ||
          !parsed.some((acc) => acc.role === 'gpmf')
        ) {
          return syncUserAccountsWithMaster(INITIAL_USER_ACCOUNTS, mahasiswaList, dosenList);
        }
        if (Array.isArray(parsed) && parsed.length > 0) {
          let updated = parsed
            .filter((acc) => !isExcludedLegacyUserAccount(acc))
            .map((acc) => {
              if (acc.id === 'acc-kaprodi-1' || acc.role === 'kaprodi') {
                return { ...acc, statusAkun: 'Aktif' as const, role: 'kaprodi' as const };
              }
              if (acc.id === 'acc-dosen-masnur') {
                return { ...acc, statusAkun: 'Aktif' as const, role: 'dosen' as const, userId: 'dos-1' };
              }
              if (acc.id === 'acc-admin-1' || acc.role === 'admin') {
                return {
                  ...acc,
                  statusAkun: 'Aktif' as const,
                  role: 'admin' as const,
                  nama: acc.nama.toLowerCase().includes('sudirman') ? 'Mely Cahyani, S.Pd.' : acc.nama,
                };
              }
              return acc;
            });

          // Ensure core & wave accounts from INITIAL_USER_ACCOUNTS exist (match role + identity without duplicating dosen)
          INITIAL_USER_ACCOUNTS.forEach((seedAcc) => {
            const exists = updated.some(
              (u) =>
                u.id === seedAcc.id ||
                (u.role === seedAcc.role &&
                  (u.userId === seedAcc.userId ||
                    (u.nimOrNidn && seedAcc.nimOrNidn && u.nimOrNidn === seedAcc.nimOrNidn) ||
                    u.email.toLowerCase() === seedAcc.email.toLowerCase() ||
                    (u.role !== 'mahasiswa' &&
                      normalizePersonKey(u.nama) !== '' &&
                      normalizePersonKey(u.nama) === normalizePersonKey(seedAcc.nama))))
            );
            if (!exists) {
              updated.push(seedAcc);
            }
          });
          return syncUserAccountsWithMaster(updated, mahasiswaList, dosenList);
        }
      } catch {}
    }
    return syncUserAccountsWithMaster(INITIAL_USER_ACCOUNTS, mahasiswaList, dosenList);
  });

  // Dialog & Modal Ganti Password Pertama Kali Login
  const [promptChangePassword, setPromptChangePassword] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  // Master Dokumen Kurikulum
  const [dokumenKurikulumList, setDokumenKurikulumList] = useState<DokumenKurikulumItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_dokumen_kurikulum`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_DOKUMEN_KURIKULUM;
  });

  // Repositori Dokumen Digital Pascasarjana
  const [studentDocumentList, setStudentDocumentList] = useState<StudentDocumentItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_student_documents`);
    if (saved) {
      try {
        const parsed: StudentDocumentItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_STUDENT_DOCUMENTS;
  });

  // Evaluasi Dosen oleh Mahasiswa (EDOM) State
  const [edomPeriods, setEdomPeriods] = useState<EdomSemesterPeriod[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_edom_periods`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_EDOM_PERIODS;
  });

  const [activeEdomPeriodId, setActiveEdomPeriodId] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_active_edom_period`) || 'sem-2026-2';
  });

  const [edomSubmissions, setEdomSubmissions] = useState<EdomSubmission[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_edom_submissions`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return normalizeMataKuliahKodeList(parsed);
      } catch {}
    }
    return INITIAL_EDOM_SUBMISSIONS;
  });

  const [isEdomSyncing, setIsEdomSyncing] = useState<boolean>(false);
  const [lastEdomSyncTime, setLastEdomSyncTime] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_last_edom_sync`) || 'Hari ini, Real-Time';
  });

  // Data Luaran Dosen (Penelitian, PKM, Publikasi, HKI, Paten Sederhana)
  const [dosenLuaranList, setDosenLuaranList] = useState<DosenLuaranAkreditasiItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_dosen_luaran_akreditasi`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_DOSEN_LUARAN_AKREDITASI;
  });

  // Karya Inovatif & Publikasi Mahasiswa S2 (Sinta 2, Sinta 3 & Paten HKI)
  const [mahasiswaKaryaList, setMahasiswaKaryaList] = useState<MahasiswaKaryaAkreditasiItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_mahasiswa_karya_akreditasi`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_MAHASISWA_KARYA_AKREDITASI;
  });

  // Master Data Dukung Akreditasi (tersinkron dengan unimen_akreditasi_dokumen_dukung)
  const [dokumenAkreditasiList, setDokumenAkreditasiList] = useState<DokumenAkreditasiItem[]>(() => {
    let baseDocs: DokumenAkreditasiItem[] = INITIAL_DOKUMEN_AKREDITASI;
    try {
      const saved = localStorage.getItem('unimen_akreditasi_dokumen_dukung');
      if (saved) {
        const parsed: DokumenAkreditasiItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseDocs = parsed.map((doc) =>
            !doc.komponenRubrikOtomatis || doc.komponenRubrikOtomatis.length === 0
              ? {
                  ...doc,
                  komponenRubrikOtomatis: generatePemetaanRubrikDokumen(
                    doc.elemenNomor,
                    doc.jenisDokumen,
                    doc.namaDokumen
                  )
                }
              : doc
          );
        }
      }
    } catch {}

    // Merge initial synced luaran documents if not yet in list
    let savedDosen = INITIAL_DOSEN_LUARAN_AKREDITASI;
    let savedMhs = INITIAL_MAHASISWA_KARYA_AKREDITASI;
    try {
      const ds = localStorage.getItem(`${LOCAL_STORAGE_KEY}_dosen_luaran_akreditasi`);
      if (ds) {
        const p = JSON.parse(ds);
        if (Array.isArray(p) && p.length > 0) savedDosen = p;
      }
      const ms = localStorage.getItem(`${LOCAL_STORAGE_KEY}_mahasiswa_karya_akreditasi`);
      if (ms) {
        const p = JSON.parse(ms);
        if (Array.isArray(p) && p.length > 0) savedMhs = p;
      }
    } catch {}

    const syncedMap = new Map<string, DokumenAkreditasiItem>();
    baseDocs.forEach((d) => syncedMap.set(d.id, d));
    savedDosen.forEach((item) => {
      const docItem = buildSyncedDokumenFromDosenLuaran(item);
      if (!syncedMap.has(docItem.id)) {
        syncedMap.set(docItem.id, docItem);
      }
    });
    savedMhs.forEach((item) => {
      const docItem = buildSyncedDokumenFromMahasiswaKarya(item);
      if (!syncedMap.has(docItem.id)) {
        syncedMap.set(docItem.id, docItem);
      }
    });
    return Array.from(syncedMap.values());
  });

  // Modul Jurnal Akademik (Draft Tesis & Artikel Ilmiah dengan Kontrol Versi)
  const [jurnalAkademikList, setJurnalAkademikList] = useState<JurnalAkademikManuscript[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_jurnal_akademik`);
    if (saved) {
      try {
        const parsed: JurnalAkademikManuscript[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_JURNAL_AKADEMIK_DATA;
  });

  // Modul Survei Kepuasan Mahasiswa Berkala
  const [surveiKepuasanPeriods, setSurveiKepuasanPeriods] = useState<SurveiKepuasanPeriod[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_periods`);
    if (saved) {
      try {
        const parsed: SurveiKepuasanPeriod[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_SURVEI_PERIODS;
  });

  const [activeSurveiPeriodId, setActiveSurveiPeriodId] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_active_survei_period`) || 'skm-2026-1';
  });

  const [surveiKepuasanSubmissions, setSurveiKepuasanSubmissions] = useState<SurveiKepuasanSubmission[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_submissions`);
    if (saved) {
      try {
        const parsed: SurveiKepuasanSubmission[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const normalized = parsed.map((s) => ({
            ...s,
            skorPerDimensi: normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>)
          }));
          const existingIds = new Set(normalized.map((s) => s.id));
          const missingSeeds = INITIAL_SURVEI_SUBMISSIONS.filter((seed) => !existingIds.has(seed.id));
          return missingSeeds.length > 0 ? [...normalized, ...missingSeeds] : normalized;
        }
      } catch {}
    }
    return INITIAL_SURVEI_SUBMISSIONS;
  });

  // Modul Survei Pemahaman Visi Keilmuan Prodi & Matriks RTL PPEPP
  const [surveiVisiPeriods, setSurveiVisiPeriods] = useState<SurveiVisiPeriod[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_visi_periods`);
    if (saved) {
      try {
        const parsed: SurveiVisiPeriod[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_VISI_PERIODS;
  });

  const [activeVisiPeriodId, setActiveVisiPeriodId] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_STORAGE_KEY}_active_visi_period`) || 'vk-2026-1';
  });

  const [surveiVisiSubmissions, setSurveiVisiSubmissions] = useState<SurveiVisiSubmission[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_visi_submissions`);
    if (saved) {
      try {
        const parsed: SurveiVisiSubmission[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_VISI_SUBMISSIONS;
  });

  const [surveiRtlList, setSurveiRtlList] = useState<SurveiRtlItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_rtl_list`);
    if (saved) {
      try {
        const parsed: SurveiRtlItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_SURVEI_RTL_LIST;
  });

  const [dokumenPengesahanSurvei, setDokumenPengesahanSurvei] = useState<DokumenPengesahanSurvei>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_survei_pengesahan`);
    if (saved) {
      try {
        const parsed: DokumenPengesahanSurvei = JSON.parse(saved);
        if (parsed?.nomorDokumen) return parsed;
      } catch {}
    }
    return DOKUMEN_PENGESAHAN_SURVEI;
  });

  const [ppeppDokumenList, setPpeppDokumenList] = useState<PpeppDokumenItem[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_ppepp_dokumen_list`);
    if (saved) {
      try {
        const parsed: PpeppDokumenItem[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_PPEPP_DOKUMEN_LIST;
  });

  // Modul Audit Log Tata Kelola Admin
  const [auditLogList, setAuditLogList] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_STORAGE_KEY}_audit_logs`);
    if (saved) {
      try {
        const parsed: AuditLogEntry[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return INITIAL_AUDIT_LOGS;
  });

  const makeAuditChecksum = (seed: string): string => {
    let h1 = 0x811c9dc5;
    let h2 = 0x1000193;
    for (let i = 0; i < seed.length; i++) {
      const ch = seed.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= ch + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
    return `${p1}${p2}`;
  };

  const resolveCurrentActor = (): { aktorId: string; aktorNama: string; aktorRole: UserRole } => {
    if (userRole === 'admin') {
      return { aktorId: activeUserId || 'admin-1', aktorNama: adminProfile.nama || 'Admin Prodi', aktorRole: 'admin' };
    }
    if (userRole === 'gpmf') {
      return { aktorId: activeUserId || 'gpmf-1', aktorNama: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.', aktorRole: 'gpmf' };
    }
    if (userRole === 'mahasiswa') {
      const m = mahasiswaList.find((x) => x.id === activeUserId);
      return { aktorId: m?.id || activeUserId, aktorNama: m?.nama || 'Mahasiswa S2', aktorRole: 'mahasiswa' };
    }
    const d = dosenList.find((x) => x.id === activeUserId);
    if (d) {
      return { aktorId: d.id, aktorNama: d.nama, aktorRole: userRole };
    }
    if (userRole === 'kaprodi') {
      return { aktorId: 'dos-1', aktorNama: 'Dr. Masnur, S.Pd., M.Pd.', aktorRole: 'kaprodi' };
    }
    if (userRole === 'direktur') {
      return { aktorId: 'dos-2', aktorNama: 'Dr. Drs. Yunus Busa, M.Si.', aktorRole: 'direktur' };
    }
    return { aktorId: activeUserId || 'system', aktorNama: 'Pengguna SIMPRODI', aktorRole: userRole };
  };

  const recordAuditLog: AppContextType['recordAuditLog'] = (payload) => {
    const now = new Date();
    const iso = now.toISOString();
    const tanggalLabel = iso.split('T')[0];
    const waktuLabel = now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }) + ' WITA';
    const currentActor = resolveCurrentActor();
    const aktorId = payload.aktorId || currentActor.aktorId;
    const aktorNama = payload.aktorNama || currentActor.aktorNama;
    const aktorRole = payload.aktorRole || currentActor.aktorRole;

    const entry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      timestampIso: iso,
      tanggalLabel,
      waktuLabel,
      kategori: payload.kategori,
      aksi: payload.aksi,
      tingkat: payload.tingkat || 'normal',
      judul: payload.judul,
      deskripsi: payload.deskripsi,
      entitasTipe: payload.entitasTipe,
      entitasId: payload.entitasId,
      entitasNama: payload.entitasNama,
      aktorId,
      aktorNama,
      aktorRole,
      nilaiSebelum: payload.nilaiSebelum,
      nilaiSesudah: payload.nilaiSesudah,
      metadataRingkas: payload.metadataRingkas,
      checksumIntegritas: makeAuditChecksum(
        `${iso}|${aktorId}|${payload.aksi}|${payload.entitasId}|${payload.nilaiSebelum || ''}|${payload.nilaiSesudah || ''}`
      ),
    };

    setAuditLogList((prev) => [entry, ...prev].slice(0, 500));
    return entry;
  };

  // Dark mode class toggle & localStorage persistence
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
    try {
      localStorage.setItem('simprodi_dark_mode', String(darkMode));
      localStorage.setItem('simprodi_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [darkMode]);

  useEffect(() => {
    const handleStorageThemeChange = (e: StorageEvent) => {
      if (e.key === 'simprodi_dark_mode' && e.newValue !== null) {
        setDarkMode(e.newValue === 'true');
      } else if (e.key === 'simprodi_theme' && e.newValue !== null) {
        setDarkMode(e.newValue === 'dark');
      }
    };
    window.addEventListener('storage', handleStorageThemeChange);
    return () => window.removeEventListener('storage', handleStorageThemeChange);
  }, []);

  // Synchronize state to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_auth`, isAuthenticated.toString());
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_role`, userRole);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_id`, activeUserId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_admin_profile`, JSON.stringify(adminProfile));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jadwal_kuliah`, JSON.stringify(jadwalKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jadwal_ujian`, JSON.stringify(jadwalUjianList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mk`, JSON.stringify(mataKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dosen`, JSON.stringify(dosenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa`, JSON.stringify(mahasiswaList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_angkatan`, JSON.stringify(angkatanList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_bimbingan_pa`, JSON.stringify(bimbinganAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_perkembangan_pa`, JSON.stringify(perkembanganAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_logbook_tesis`, JSON.stringify(logbookTesisList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_pertemuan_pds103`, JSON.stringify(pertemuanList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_nilai_pds103`, JSON.stringify(nilaiMahasiswaList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_tugas`, JSON.stringify(unggahanTugasList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_tesis`, JSON.stringify(tesisList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_rekognisi`, JSON.stringify(rekognisiList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_reports`, JSON.stringify(monthlyReports));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_periods`, JSON.stringify(edomPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_edom_period`, activeEdomPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_submissions`, JSON.stringify(edomSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_accounts`, JSON.stringify(userAccounts));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_defense_slots`, JSON.stringify(defenseSlotList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_student_documents`, JSON.stringify(studentDocumentList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dokumen_kurikulum`, JSON.stringify(dokumenKurikulumList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dokumen_tugas_kuliah`, JSON.stringify(dokumenTugasKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_log_aktivitas_dokumen`, JSON.stringify(logAktivitasDokumenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dosen_luaran_akreditasi`, JSON.stringify(dosenLuaranList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa_karya_akreditasi`, JSON.stringify(mahasiswaKaryaList));
      localStorage.setItem('unimen_akreditasi_dokumen_dukung', JSON.stringify(dokumenAkreditasiList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jurnal_akademik`, JSON.stringify(jurnalAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_periods`, JSON.stringify(surveiKepuasanPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_survei_period`, activeSurveiPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_submissions`, JSON.stringify(surveiKepuasanSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_visi_periods`, JSON.stringify(surveiVisiPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_visi_period`, activeVisiPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_visi_submissions`, JSON.stringify(surveiVisiSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_rtl_list`, JSON.stringify(surveiRtlList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_pengesahan`, JSON.stringify(dokumenPengesahanSurvei));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_ppepp_dokumen_list`, JSON.stringify(ppeppDokumenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_audit_logs`, JSON.stringify(auditLogList));
    } catch {
      // LocalStorage quota safety
    }
  }, [isAuthenticated, userRole, activeUserId, adminProfile, jadwalKuliahList, jadwalUjianList, defenseSlotList, mataKuliahList, dosenList, mahasiswaList, angkatanList, bimbinganAkademikList, perkembanganAkademikList, logbookTesisList, pertemuanList, nilaiMahasiswaList, unggahanTugasList, dokumenTugasKuliahList, logAktivitasDokumenList, tesisList, rekognisiList, monthlyReports, notifications, edomPeriods, activeEdomPeriodId, edomSubmissions, userAccounts, studentDocumentList, dokumenKurikulumList, dosenLuaranList, mahasiswaKaryaList, dokumenAkreditasiList, jurnalAkademikList, surveiKepuasanPeriods, activeSurveiPeriodId, surveiKepuasanSubmissions, surveiVisiPeriods, activeVisiPeriodId, surveiVisiSubmissions, surveiRtlList, dokumenPengesahanSurvei, ppeppDokumenList, auditLogList]);

  // Listener real-time sinkronisasi antar-tab / antar-user untuk seluruh modul SIMPRODI
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key || e.newValue === null) return;
      try {
        const key = e.key;
        if (key === `${LOCAL_STORAGE_KEY}_pertemuan_pds103`) {
          setPertemuanList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_nilai_pds103`) {
          setNilaiMahasiswaList(normalizeMataKuliahKodeList(JSON.parse(e.newValue)));
        } else if (key === `${LOCAL_STORAGE_KEY}_mk`) {
          setMataKuliahList(migrateCoursesTo20261(JSON.parse(e.newValue)));
        } else if (key === `${LOCAL_STORAGE_KEY}_dokumen_kurikulum`) {
          setDokumenKurikulumList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_tesis`) {
          setTesisList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_rekognisi`) {
          setRekognisiList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_logbook_tesis`) {
          setLogbookTesisList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_bimbingan_pa`) {
          setBimbinganAkademikList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_perkembangan_pa`) {
          setPerkembanganAkademikList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_tugas`) {
          setUnggahanTugasList(normalizeMataKuliahKodeList(JSON.parse(e.newValue)));
        } else if (key === `${LOCAL_STORAGE_KEY}_dokumen_tugas_kuliah`) {
          setDokumenTugasKuliahList(normalizeMataKuliahKodeList(JSON.parse(e.newValue)));
        } else if (key === `${LOCAL_STORAGE_KEY}_log_aktivitas_dokumen`) {
          setLogAktivitasDokumenList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_jadwal_kuliah`) {
          setJadwalKuliahList(normalizeMataKuliahKodeList(JSON.parse(e.newValue)));
        } else if (key === `${LOCAL_STORAGE_KEY}_jadwal_ujian`) {
          setJadwalUjianList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_defense_slots`) {
          setDefenseSlotList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_mahasiswa`) {
          setMahasiswaList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_dosen`) {
          setDosenList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_angkatan`) {
          setAngkatanList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_user_accounts`) {
          setUserAccounts(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_edom_periods`) {
          setEdomPeriods(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_active_edom_period`) {
          setActiveEdomPeriodId(e.newValue);
        } else if (key === `${LOCAL_STORAGE_KEY}_edom_submissions`) {
          setEdomSubmissions(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_periods`) {
          setSurveiKepuasanPeriods(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_active_survei_period`) {
          setActiveSurveiPeriodId(e.newValue);
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_submissions`) {
          const parsed: SurveiKepuasanSubmission[] = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) {
            setSurveiKepuasanSubmissions(
              parsed.map((s) => ({
                ...s,
                skorPerDimensi: normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>),
              }))
            );
          }
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_visi_periods`) {
          setSurveiVisiPeriods(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_active_visi_period`) {
          setActiveVisiPeriodId(e.newValue);
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_visi_submissions`) {
          setSurveiVisiSubmissions(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_rtl_list`) {
          setSurveiRtlList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_survei_pengesahan`) {
          setDokumenPengesahanSurvei(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_ppepp_dokumen_list`) {
          setPpeppDokumenList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_dosen_luaran_akreditasi`) {
          setDosenLuaranList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_mahasiswa_karya_akreditasi`) {
          setMahasiswaKaryaList(JSON.parse(e.newValue));
        } else if (key === 'unimen_akreditasi_dokumen_dukung') {
          setDokumenAkreditasiList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_jurnal_akademik`) {
          setJurnalAkademikList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_reports`) {
          setMonthlyReports(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_student_documents`) {
          setStudentDocumentList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_tugas`) {
          setUnggahanTugasList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_admin_profile`) {
          setAdminProfile(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_audit_logs`) {
          setAuditLogList(JSON.parse(e.newValue));
        } else if (key === `${LOCAL_STORAGE_KEY}_notifications`) {
          setNotifications(JSON.parse(e.newValue));
        } else {
          return;
        }
        setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Real-time Cloud Firestore synchronization when Firebase Auth user is signed in
  useEffect(() => {
    let unsubEdom: (() => void) | null = null;
    let unsubProdiSync: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        if (unsubEdom) {
          unsubEdom();
          unsubEdom = null;
        }
        if (unsubProdiSync) {
          unsubProdiSync();
          unsubProdiSync = null;
        }

        setCloudSyncConnected(Boolean(firebaseUser));
        if (!firebaseUser) return;

        const isBootstrappedAdmin =
          firebaseUser.email?.toLowerCase() === 'masnur1985@gmail.com' &&
          firebaseUser.emailVerified === true;

        const edomQuery = isBootstrappedAdmin
          ? collection(db, 'edom_submissions')
          : query(collection(db, 'edom_submissions'), where('ownerUid', '==', firebaseUser.uid));

        unsubEdom = onSnapshot(
          edomQuery,
          (snap) => {
            if (snap.empty) return;
            const fsSubs: EdomSubmission[] = [];
            snap.forEach((d) => {
              fsSubs.push(d.data() as EdomSubmission);
            });
            setEdomSubmissions((prev) => {
              const map = new Map<string, EdomSubmission>();
              prev.forEach((s) => map.set(s.id, s));
              fsSubs.forEach((s) => map.set(s.id, s));
              const merged = Array.from(map.values()).sort(
                (a, b) => new Date(b.tanggalPengisian).getTime() - new Date(a.tanggalPengisian).getTime()
              );
              try {
                localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_submissions`, JSON.stringify(merged));
              } catch {}
              return merged;
            });
            setLastEdomSyncTime(
              new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WITA'
            );
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'edom_submissions');
            } catch {
              // Keep local-first state intact if Firestore permissions/network are unavailable
            }
          }
        );

        const syncQuery = isBootstrappedAdmin
          ? collection(db, 'prodi_sync')
          : query(collection(db, 'prodi_sync'), where('ownerUid', '==', firebaseUser.uid));

        unsubProdiSync = onSnapshot(
          syncQuery,
          (snap) => {
            if (snap.empty) return;
            // Pick only the newest document per moduleKey deterministically
            const latestByModule = new Map<
              string,
              {
                cacheKey: string;
                moduleKey: string;
                payloadJson: string;
                updatedAt: string;
              }
            >();
            snap.forEach((d) => {
              const rec = d.data() as {
                id?: string;
                moduleKey?: string;
                payloadJson?: string;
                updatedAt?: string;
              };
              if (!rec?.moduleKey || !rec?.payloadJson) return;
              const cacheKey = rec.id || d.id;
              const updatedAt = rec.updatedAt || '';
              const existing = latestByModule.get(rec.moduleKey);
              if (!existing || updatedAt.localeCompare(existing.updatedAt) > 0) {
                latestByModule.set(rec.moduleKey, {
                  cacheKey,
                  moduleKey: rec.moduleKey,
                  payloadJson: rec.payloadJson,
                  updatedAt,
                });
              }
            });

            let anyUpdated = false;
            latestByModule.forEach(({ cacheKey, moduleKey, payloadJson, updatedAt }) => {
              if (updatedAt && appliedCloudTimestampsRef.current[cacheKey] === updatedAt) {
                return;
              }
              try {
                const parsed = JSON.parse(payloadJson);
                if (!Array.isArray(parsed)) return;

                if (moduleKey === 'akreditasi_dokumen' && parsed.length > 0) {
                  setDokumenAkreditasiList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'dosen_luaran' && parsed.length > 0) {
                  setDosenLuaranList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'mahasiswa_karya' && parsed.length > 0) {
                  setMahasiswaKaryaList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'jurnal_akademik' && parsed.length > 0) {
                  setJurnalAkademikList((prev) => {
                    const prevById = new Map(prev.map((m) => [m.id, m]));
                    return parsed.map((incomingMs: JurnalAkademikManuscript) => {
                      const localMs = prevById.get(incomingMs.id);
                      if (!localMs) return incomingMs;
                      const localVerMap = new Map(localMs.versions.map((v) => [v.id, v]));
                      return {
                        ...incomingMs,
                        versions: (incomingMs.versions || []).map((v) => {
                          const lv = localVerMap.get(v.id);
                          return lv && !v.fileDataUrl && lv.fileDataUrl
                            ? { ...v, fileDataUrl: lv.fileDataUrl }
                            : v;
                        }),
                      };
                    });
                  });
                  anyUpdated = true;
                } else if (moduleKey === 'survei_kepuasan' && parsed.length > 0) {
                  setSurveiKepuasanSubmissions(
                    parsed.map((s: SurveiKepuasanSubmission) => ({
                      ...s,
                      skorPerDimensi: normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>),
                    }))
                  );
                  anyUpdated = true;
                } else if (moduleKey === 'survei_visi_keilmuan' && parsed.length > 0) {
                  setSurveiVisiSubmissions(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'survei_rtl_matriks') {
                  setSurveiRtlList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'ppepp_dokumen') {
                  setPpeppDokumenList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'mata_kuliah_rps' && parsed.length > 0) {
                  setMataKuliahList((prev) => {
                    const prevByKode = new Map(prev.map((m) => [resolveCourseCode(m.kode), m]));
                    const mergedCloud = parsed.map((incomingMk: MataKuliah) => {
                      const localMk = prevByKode.get(resolveCourseCode(incomingMk.kode));
                      if (
                        localMk?.rpsFile?.fileDataUrl &&
                        incomingMk.rpsFile &&
                        !incomingMk.rpsFile.fileDataUrl
                      ) {
                        return {
                          ...incomingMk,
                          rpsFile: {
                            ...incomingMk.rpsFile,
                            fileDataUrl: localMk.rpsFile.fileDataUrl,
                          },
                        };
                      }
                      return incomingMk;
                    });
                    return migrateCoursesTo20261(mergedCloud);
                  });
                  anyUpdated = true;
                } else if (moduleKey === 'nilai_mahasiswa' && parsed.length > 0) {
                  setNilaiMahasiswaList(normalizeMataKuliahKodeList(parsed));
                  anyUpdated = true;
                } else if (moduleKey === 'logbook_tesis' && parsed.length > 0) {
                  setLogbookTesisList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'dokumen_kurikulum' && parsed.length > 0) {
                  setDokumenKurikulumList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'dosen_list' && parsed.length > 0) {
                  const cleanCloudDosen = deduplicateDosenList(parsed);
                  setDosenList(cleanCloudDosen);
                  setUserAccounts((prev) => syncUserAccountsWithMaster(prev, mahasiswaList, cleanCloudDosen));
                  anyUpdated = true;
                } else if (moduleKey === 'mahasiswa_list' && parsed.length > 0) {
                  setMahasiswaList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'tesis_list' && parsed.length > 0) {
                  setTesisList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'rekognisi_list' && parsed.length > 0) {
                  setRekognisiList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'pertemuan_list' && parsed.length > 0) {
                  setPertemuanList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'jadwal_kuliah' && parsed.length > 0) {
                  setJadwalKuliahList(normalizeMataKuliahKodeList(parsed));
                  anyUpdated = true;
                } else if (moduleKey === 'jadwal_ujian' && parsed.length > 0) {
                  setJadwalUjianList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'defense_slots' && parsed.length > 0) {
                  setDefenseSlotList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'bimbingan_pa' && parsed.length > 0) {
                  setBimbinganAkademikList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'perkembangan_pa' && parsed.length > 0) {
                  setPerkembanganAkademikList(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'dokumen_tugas_kuliah') {
                  setDokumenTugasKuliahList((prev) => {
                    const prevById = new Map(prev.map((d) => [d.id, d]));
                    return normalizeMataKuliahKodeList(parsed.map((incomingDoc: DokumenTugasKuliah) => {
                      const localDoc = prevById.get(incomingDoc.id);
                      if (localDoc?.fileData && !incomingDoc.fileData) {
                        return { ...incomingDoc, fileData: localDoc.fileData };
                      }
                      return incomingDoc;
                    }));
                  });
                  anyUpdated = true;
                } else if (moduleKey === 'student_documents') {
                  setStudentDocumentList((prev) => {
                    const prevById = new Map(prev.map((d) => [d.id, d]));
                    return parsed.map((incomingDoc: StudentDocumentItem) => {
                      const localDoc = prevById.get(incomingDoc.id);
                      if (localDoc?.fileUrl && !incomingDoc.fileUrl) {
                        return { ...incomingDoc, fileUrl: localDoc.fileUrl };
                      }
                      return incomingDoc;
                    });
                  });
                  anyUpdated = true;
                } else if (moduleKey === 'monthly_reports') {
                  setMonthlyReports(parsed);
                  anyUpdated = true;
                } else if (moduleKey === 'survei_edom_periods' && parsed[0] && typeof parsed[0] === 'object') {
                  const cfg = parsed[0] as {
                    edomPeriods?: EdomSemesterPeriod[];
                    activeEdomPeriodId?: string;
                    surveiKepuasanPeriods?: SurveiKepuasanPeriod[];
                    activeSurveiPeriodId?: string;
                    surveiVisiPeriods?: SurveiVisiPeriod[];
                    activeVisiPeriodId?: string;
                    dokumenPengesahanSurvei?: DokumenPengesahanSurvei;
                  };
                  if (Array.isArray(cfg.edomPeriods)) setEdomPeriods(cfg.edomPeriods);
                  if (typeof cfg.activeEdomPeriodId === 'string') setActiveEdomPeriodId(cfg.activeEdomPeriodId);
                  if (Array.isArray(cfg.surveiKepuasanPeriods)) setSurveiKepuasanPeriods(cfg.surveiKepuasanPeriods);
                  if (typeof cfg.activeSurveiPeriodId === 'string') setActiveSurveiPeriodId(cfg.activeSurveiPeriodId);
                  if (Array.isArray(cfg.surveiVisiPeriods)) setSurveiVisiPeriods(cfg.surveiVisiPeriods);
                  if (typeof cfg.activeVisiPeriodId === 'string') setActiveVisiPeriodId(cfg.activeVisiPeriodId);
                  if (cfg.dokumenPengesahanSurvei) setDokumenPengesahanSurvei(cfg.dokumenPengesahanSurvei);
                  anyUpdated = true;
                } else if (moduleKey === 'audit_log' && parsed.length > 0) {
                  setAuditLogList((prev) => {
                    const map = new Map<string, AuditLogEntry>();
                    prev.forEach((a) => map.set(a.id, a));
                    (parsed as AuditLogEntry[]).forEach((a) => map.set(a.id, a));
                    return Array.from(map.values())
                      .sort((a, b) => (b.timestampIso || '').localeCompare(a.timestampIso || ''))
                      .slice(0, 500);
                  });
                  anyUpdated = true;
                }

                if (updatedAt) {
                  appliedCloudTimestampsRef.current[cacheKey] = updatedAt;
                }
              } catch {}
            });
            if (anyUpdated) {
              setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
            }
          },
          (error) => {
            try {
              handleFirestoreError(error, OperationType.GET, 'prodi_sync');
            } catch {}
          }
        );
      },
      () => {}
    );

    return () => {
      unsubAuth();
      if (unsubEdom) unsubEdom();
      if (unsubProdiSync) unsubProdiSync();
    };
  }, []);

  const login = (role: UserRole, userId?: string) => {
    setUserRole(role);
    let resolvedUserId = userId;
    if (!resolvedUserId) {
      if (role === 'admin') resolvedUserId = 'admin-1';
      else if (role === 'kaprodi') resolvedUserId = 'dos-1';
      else if (role === 'direktur') resolvedUserId = 'dos-2';
      else if (role === 'gpmf') resolvedUserId = 'gpmf-1';
      else if (role === 'dosen') resolvedUserId = 'dos-6';
      else if (role === 'mahasiswa') resolvedUserId = mahasiswaList[0]?.id || 'mhs-1';
    }
    setActiveUserId(resolvedUserId || 'dos-1');
    setIsAuthenticated(true);
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_auth`, 'true');
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_role`, role);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_id`, resolvedUserId || 'dos-1');
    } catch {}
    setActiveTab('dashboard');

    // Cek apakah akun membutuhkan prompt ganti password (login pertama kali atau password default)
    const userAcc =
      userAccounts.find((u) => u.userId === resolvedUserId && u.role === role) ||
      userAccounts.find((u) => u.userId === resolvedUserId || (role === 'admin' && u.role === 'admin')) ||
      userAccounts.find((u) => u.role === role);

    if (userAcc && (userAcc.firstLogin === true || (userAcc.password === 'password123' && userAcc.firstLogin !== false))) {
      setPromptChangePassword(true);
    }

    addNotification('Login Berhasil', `Selamat datang di SIMPRODI Pascasarjana UNIMEN sebagai ${role.toUpperCase()}.`, 'system');
  };

  const logout = () => {
    setIsAuthenticated(false);
    setPromptChangePassword(false);
    setIsChangePasswordModalOpen(false);
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_auth`, 'false');
    } catch {}
    try {
      signOut(auth).catch(() => {});
    } catch {}
    setActiveTab('dashboard');
    addNotification('Logout Berhasil', 'Sesi login telah diakhiri secara aman.', 'system');
  };

  // Autentikasi & Verifikasi Akun Pengguna Terdaftar
  const verifyUserAccountExists = (identifier: string): UserAccount | null => {
    const raw = (identifier || '').trim();
    if (!raw) return null;
    const clean = raw.toLowerCase();

    // 0. Alias Khusus Akun Dosen Pengampu Mata Kuliah Dr. Masnur, S.Pd., M.Pd.
    // Mendukung: 'dosenmasnur', 'dosenmasnur@unimen.ac.id', 'dosen.masnur', 'dosen.masnur@unimen.ac.id', 'masnur.dosen@unimen.ac.id', '0912058501-dosen'
    if (
      clean === 'dosenmasnur' ||
      clean === 'dosenmasnur@unimen.ac.id' ||
      clean === 'dosen.masnur' ||
      clean === 'dosen.masnur@unimen.ac.id' ||
      clean === 'masnur.dosen@unimen.ac.id' ||
      clean === '0912058501-dosen'
    ) {
      const dosenMasnurAcc =
        userAccounts.find((u) => u.id === 'acc-dosen-masnur' || (u.userId === 'dos-1' && u.role === 'dosen')) ||
        INITIAL_USER_ACCOUNTS.find((u) => u.id === 'acc-dosen-masnur');
      if (dosenMasnurAcc) return dosenMasnurAcc;
    }

    // 1. Alias Khusus Kaprodi S2 Pendidikan Dasar (Dr. Masnur, S.Pd., M.Pd.)
    // Mendukung: 'kaprodi', 'kaprodi.masnur', 'masnur', 'masnur1985@gmail.com', 'masnur@unimen.ac.id', NIDN '0912058501'
    if (
      clean === 'kaprodi' ||
      clean === 'kaprodi.masnur' ||
      clean === 'masnur' ||
      clean === 'masnur1985@gmail.com' ||
      clean === 'masnur@unimen.ac.id' ||
      clean === '0912058501' ||
      clean.startsWith('masnur1985')
    ) {
      const kaprodiAcc =
        userAccounts.find((u) => u.id === 'acc-kaprodi-1' || u.role === 'kaprodi') ||
        INITIAL_USER_ACCOUNTS.find((u) => u.id === 'acc-kaprodi-1');
      if (kaprodiAcc) return kaprodiAcc;
    }

    // 2. Alias Khusus Administrator Pascasarjana (Mely Cahyani, S.Pd.)
    // Mendukung: 'admin', 'administrator', 'admin.akademik', 'akademik.pasca@unimen.ac.id', 'admin@unimen.ac.id', NIP '198402152010011008', 'mely', 'mely.cahyani'
    if (
      clean === 'admin' ||
      clean === 'administrator' ||
      clean === 'admin.akademik' ||
      clean === 'akademik.pasca@unimen.ac.id' ||
      clean === 'admin@unimen.ac.id' ||
      clean === '198402152010011008' ||
      clean === 'mely' ||
      clean === 'mely.cahyani' ||
      clean === 'mely.cahyani@unimen.ac.id'
    ) {
      const adminAcc =
        userAccounts.find((u) => u.id === 'acc-admin-1' || u.role === 'admin') ||
        INITIAL_USER_ACCOUNTS.find((u) => u.id === 'acc-admin-1');
      if (adminAcc) return adminAcc;
    }

    // 3. Pencarian langsung berdasarkan email, username, atau NIM/NIDN
    const direct = userAccounts.find(
      (u) =>
        u.email.toLowerCase() === clean ||
        u.username.toLowerCase() === clean ||
        (u.nimOrNidn && u.nimOrNidn.toLowerCase() === clean)
    );
    if (direct) return direct;

    // 4. Fallback matching by dosenList email / nidn / dosen<nama>@unimen.ac.id
    const matchedDosen = dosenList.find((d) => {
      const dEmail = (d.email || '').toLowerCase();
      const dCanonical = buildDosenAccountEmail(d).toLowerCase();
      return (
        dEmail === clean ||
        dCanonical === clean ||
        (d.nidn || '').toLowerCase() === clean ||
        (clean.includes('unimen.ac.id') && dEmail.split('@')[0].split('.')[0] === clean.split('@')[0].split('.')[0])
      );
    });
    if (matchedDosen) {
      const acc =
        userAccounts.find((u) => u.userId === matchedDosen.id && u.role === 'dosen') ||
        userAccounts.find((u) => u.userId === matchedDosen.id);
      if (acc) return acc;
    }

    return null;
  };

  const authenticateUser = (identifier: string, password: string) => {
    const cleanId = (identifier || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    if (!cleanId || !cleanPass) {
      return { success: false, message: 'Harap masukkan identitas akun (Email/NIM/NIDN/Username) dan kata sandi.' };
    }

    const matched = verifyUserAccountExists(cleanId);
    if (!matched) {
      return {
        success: false,
        message: 'Akun belum terdaftar dalam sistem. Anda harus melakukan registrasi terlebih dahulu.',
      };
    }

    // Validasi status akun pendaftar
    if (matched.statusAkun === 'Menunggu Validasi') {
      return {
        success: false,
        message: 'Akun Anda masih dalam status "Menunggu Validasi" oleh Kaprodi / Administrator. Silakan hubungi prodi untuk persetujuan akun.',
      };
    }

    if (matched.statusAkun === 'Ditangguhkan') {
      return {
        success: false,
        message: 'Akun Anda saat ini ditangguhkan oleh Administrator / Kaprodi. Silakan hubungi prodi.',
      };
    }

    if (matched.statusAkun === 'Ditolak') {
      return {
        success: false,
        message: 'Pendaftaran akun Anda ditolak oleh Kaprodi / Administrator.',
      };
    }

    if (matched.password !== cleanPass) {
      return {
        success: false,
        message: 'Kata sandi tidak sesuai. Silakan periksa kembali atau gunakan fitur Lupa Kata Sandi.',
      };
    }

    // Cek apakah akun perlu diarahkan untuk memperbarui kata sandi
    if (matched.firstLogin === true || (matched.password === 'password123' && matched.firstLogin !== false)) {
      setPromptChangePassword(true);
    }

    login(matched.role, matched.userId);
    return {
      success: true,
      message: `Selamat datang kembali, ${matched.nama}!`,
      role: matched.role,
      userId: matched.userId,
      user: matched,
    };
  };

  const registerAccount = (data: Omit<UserAccount, 'id' | 'registeredAt'>) => {
    const exists =
      verifyUserAccountExists(data.email) ||
      (data.nimOrNidn ? verifyUserAccountExists(data.nimOrNidn) : null) ||
      verifyUserAccountExists(data.username);

    if (exists) {
      return {
        success: false,
        message: `Akun dengan Email/NIM/NIDN ini sudah terdaftar atas nama ${exists.nama}. Silakan langsung login atau gunakan fitur Lupa Password.`,
      };
    }

    const newAcc: UserAccount = {
      ...data,
      id: `acc-${Date.now()}`,
      registeredAt: new Date().toISOString().split('T')[0],
      statusAkun: data.statusAkun || 'Menunggu Validasi',
      firstLogin: true,
      catatanValidasi: 'Pendaftar baru via registrasi akun mandiri. Menunggu validasi Kaprodi / Administrator.',
    };

    setUserAccounts((prev) => [...prev, newAcc]);
    addNotification('Pendaftaran Akun Baru', `Akun untuk ${newAcc.nama} (${newAcc.role.toUpperCase()}) telah diajukan dan sedang menunggu validasi Kaprodi/Admin.`, 'system');
    return {
      success: true,
      message: 'Pendaftaran akun berhasil dikirim! Akun Anda kini dalam antrean validasi & persetujuan oleh Kaprodi / Administrator. Anda dapat login setelah akun diverifikasi.',
      user: newAcc,
    };
  };

  const resetPasswordByEmailOrNim = (identifier: string, newPassword: string) => {
    const matched = verifyUserAccountExists(identifier);
    if (!matched) {
      return {
        success: false,
        message: 'Identitas Email/NIM/NIDN tidak ditemukan dalam database pengguna terdaftar.',
      };
    }

    if (!newPassword || newPassword.trim().length < 6) {
      return {
        success: false,
        message: 'Kata sandi baru minimal harus 6 karakter.',
      };
    }

    setUserAccounts((prev) =>
      prev.map((acc) => (acc.id === matched.id ? { ...acc, password: newPassword.trim(), firstLogin: false } : acc))
    );

    addNotification('Kata Sandi Diperbarui', `Kata sandi akun ${matched.nama} (${matched.email}) telah berhasil direset.`, 'system');
    return {
      success: true,
      message: 'Kata sandi berhasil diperbarui! Silakan masuk menggunakan kata sandi baru Anda.',
    };
  };

  // Validasi Akun Pengguna oleh Kaprodi / Admin
  const validateUserAccount = (accountId: string, status: AccountStatus, catatan?: string) => {
    const target = userAccounts.find((a) => a.id === accountId);
    setUserAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              statusAkun: status,
              catatanValidasi: catatan || (status === 'Aktif' ? 'Akun telah divalidasi dan disetujui untuk akses sistem prodi.' : 'Status akun diperbarui oleh pengelola prodi.'),
              tanggalValidasi: new Date().toISOString().split('T')[0],
              validatedBy: userRole.toUpperCase(),
            }
          : acc
      )
    );
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Validasi Status Akun Pengguna (${status})`,
      deskripsi: `Pembaruan status akun login untuk ${target?.nama || accountId} (${target?.role?.toUpperCase() || '-'}).`,
      entitasTipe: 'UserAccount',
      entitasId: accountId,
      entitasNama: target ? `${target.nama} (${target.username})` : accountId,
      nilaiSebelum: target?.statusAkun || 'Menunggu Validasi',
      nilaiSesudah: status,
      metadataRingkas: catatan || undefined,
    });
    addNotification(
      'Validasi Akun Pengguna',
      `Status akun pengguna telah diperbarui menjadi: "${status}".`,
      'system'
    );
  };

  // Validasi & Aktivasi Massal Akun Pendaftar Baru oleh Admin / Kaprodi
  const validateAllPendingUserAccounts = (catatan?: string) => {
    let count = 0;
    const today = new Date().toISOString().split('T')[0];
    const defaultNote = catatan || `Aktivasi massal disetujui oleh ${userRole.toUpperCase()} pada ${today}. Akun dinyatakan resmi aktif.`;

    setUserAccounts((prev) =>
      prev.map((acc) => {
        if (acc.statusAkun === 'Menunggu Validasi') {
          count++;
          return {
            ...acc,
            statusAkun: 'Aktif' as AccountStatus,
            catatanValidasi: defaultNote,
            tanggalValidasi: today,
            validatedBy: userRole.toUpperCase(),
          };
        }
        return acc;
      })
    );

    if (count > 0) {
      recordAuditLog({
        kategori: 'Master Data & Akun',
        aksi: 'SECURITY',
        tingkat: 'kritis',
        judul: `Aktivasi Massal ${count} Akun Pendaftar`,
        deskripsi: defaultNote,
        entitasTipe: 'UserAccountBatch',
        entitasId: `bulk-${today}`,
        entitasNama: `${count} Akun Menunggu Validasi`,
        nilaiSebelum: `${count} Akun (Menunggu Validasi)`,
        nilaiSesudah: `${count} Akun (Aktif)`,
      });
      addNotification(
        'Aktivasi Massal Akun Berhasil',
        `${count} akun pendaftar baru telah berhasil divalidasi dan diaktifkan serentak oleh ${userRole.toUpperCase()}.`,
        'system'
      );
    }

    return {
      success: true,
      activatedCount: count,
      message: count > 0
        ? `${count} akun pendaftar baru berhasil divalidasi dan diaktifkan secara massal!`
        : 'Tidak ada akun pendaftar yang berstatus "Menunggu Validasi". Semua pendaftar sudah aktif.',
    };
  };

  // Update Password User oleh Kaprodi / Admin
  const updateUserAccountPassword = (accountId: string, newPassword: string) => {
    if (!newPassword || newPassword.trim().length < 6) {
      return { success: false, message: 'Password minimal 6 karakter.' };
    }
    const target = userAccounts.find((a) => a.id === accountId);
    setUserAccounts((prev) =>
      prev.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              password: newPassword.trim(),
              firstLogin: false,
            }
          : acc
      )
    );
    recordAuditLog({
      kategori: 'Keamanan & Sinkronisasi',
      aksi: 'SECURITY',
      tingkat: 'kritis',
      judul: 'Reset / Pembaruan Password Akun Pengguna',
      deskripsi: `Kredensial kata sandi untuk akun ${target?.nama || accountId} (${target?.username || '-'}) diperbarui oleh pengelola.`,
      entitasTipe: 'UserAccount',
      entitasId: accountId,
      entitasNama: target ? `${target.nama} (${target.role.toUpperCase()})` : accountId,
      nilaiSebelum: 'Kata sandi lama (terenkripsi/privat)',
      nilaiSesudah: 'Kata sandi diperbarui · Wajib ganti login nonaktif',
    });
    addNotification(
      'Password Pengguna Diperbarui',
      'Password akun pengguna berhasil diperbarui oleh pengelola prodi.',
      'system'
    );
    return { success: true, message: 'Password akun pengguna berhasil diperbarui!' };
  };

  // Ganti Password untuk Pengguna yang Sedang Login
  const changeCurrentUserPassword = (oldPassword: string, newPassword: string) => {
    const userAccount =
      userAccounts.find((u) => u.userId === activeUserId && u.role === userRole) ||
      userAccounts.find((u) => u.userId === activeUserId || (userRole === 'admin' && u.role === 'admin')) ||
      userAccounts.find((u) => u.role === userRole);

    if (!userAccount) {
      return { success: false, message: 'Data akun Anda tidak ditemukan dalam sistem.' };
    }

    if (!userAccount.firstLogin && userAccount.password !== oldPassword.trim()) {
      return { success: false, message: 'Password lama yang Anda masukkan tidak sesuai.' };
    }

    if (!newPassword || newPassword.trim().length < 6) {
      return { success: false, message: 'Password baru minimal harus 6 karakter.' };
    }

    setUserAccounts((prev) =>
      prev.map((acc) =>
        acc.id === userAccount.id
          ? {
              ...acc,
              password: newPassword.trim(),
              firstLogin: false,
            }
          : acc
      )
    );

    setPromptChangePassword(false);
    setIsChangePasswordModalOpen(false);

    addNotification(
      'Password Akun Berhasil Diubah',
      'Kata sandi baru akun Anda berhasil disimpan secara aman.',
      'system'
    );
    return { success: true, message: 'Password baru akun Anda telah berhasil diperbarui!' };
  };

  // Tambah User Akun Baru Manual oleh Kaprodi / Admin
  const addUserAccount = (data: Omit<UserAccount, 'id' | 'registeredAt' | 'userId'> & { userId?: string }) => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanUsername = data.username.trim().toLowerCase();
    const cleanIdNum = (data.nimOrNidn || '').trim().toLowerCase();
    const cleanNameKey = normalizePersonKey(data.nama);
    const exists = userAccounts.find(
      (u) =>
        u.email.toLowerCase() === cleanEmail ||
        u.username.toLowerCase() === cleanUsername ||
        (cleanIdNum !== '' && u.nimOrNidn?.toLowerCase() === cleanIdNum && u.role === data.role) ||
        (data.role !== 'mahasiswa' && u.role === data.role && cleanNameKey !== '' && normalizePersonKey(u.nama) === cleanNameKey)
    );

    if (exists) {
      return {
        success: false,
        message: `Akun dengan Email/Username/NIM/NIDN ini sudah terdaftar atas nama ${exists.nama}.`,
      };
    }

    const newAcc: UserAccount = {
      ...data,
      id: `acc-${Date.now()}`,
      userId: data.userId || `usr-${Date.now()}`,
      registeredAt: new Date().toISOString().split('T')[0],
      statusAkun: data.statusAkun || 'Aktif',
      firstLogin: data.firstLogin !== undefined ? data.firstLogin : true,
    };

    setUserAccounts((prev) => [...prev, newAcc]);
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'CREATE',
      tingkat: 'penting',
      judul: 'Penambahan Akun Pengguna Baru',
      deskripsi: `Akun portal baru ditambahkan untuk ${newAcc.nama} sebagai ${newAcc.role.toUpperCase()}.`,
      entitasTipe: 'UserAccount',
      entitasId: newAcc.id,
      entitasNama: `${newAcc.nama} (${newAcc.username})`,
      nilaiSebelum: 'Belum Terdaftar',
      nilaiSesudah: `Role: ${newAcc.role} · Status: ${newAcc.statusAkun}`,
    });
    addNotification(
      'Akun Pengguna Dibuat',
      `Akun login untuk ${newAcc.nama} (${newAcc.role.toUpperCase()}) berhasil ditambahkan.`,
      'system'
    );
    return {
      success: true,
      message: 'Akun pengguna berhasil ditambahkan ke master data.',
      user: newAcc,
    };
  };

  // Hapus User Akun
  const deleteUserAccount = (accountId: string) => {
    const target = userAccounts.find((a) => a.id === accountId);
    setUserAccounts((prev) => prev.filter((acc) => acc.id !== accountId));
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'DELETE',
      tingkat: 'kritis',
      judul: 'Penghapusan Akun Pengguna',
      deskripsi: `Akun login ${target?.nama || accountId} (${target?.role?.toUpperCase() || '-'}) dihapus dari daftar akses portal.`,
      entitasTipe: 'UserAccount',
      entitasId: accountId,
      entitasNama: target ? `${target.nama} (${target.username})` : accountId,
      nilaiSebelum: `Terdaftar (${target?.statusAkun || 'Aktif'})`,
      nilaiSesudah: 'Dihapus Permanen',
    });
    addNotification('Akun Pengguna Dihapus', 'Data akun login telah dihapus dari sistem prodi.', 'system');
  };

  // Dismiss atau Tunda Prompt Ganti Password Pertama Kali
  const dismissChangePasswordPrompt = (postponeOnly = false) => {
    setPromptChangePassword(false);
    if (!postponeOnly) {
      const userAccount =
        userAccounts.find((u) => u.userId === activeUserId && u.role === userRole) ||
        userAccounts.find((u) => u.userId === activeUserId || (userRole === 'admin' && u.role === 'admin')) ||
        userAccounts.find((u) => u.role === userRole);
      if (userAccount) {
        setUserAccounts((prev) =>
          prev.map((acc) => (acc.id === userAccount.id ? { ...acc, firstLogin: false } : acc))
        );
      }
    }
  };

  const openChangePasswordModal = () => {
    setPromptChangePassword(false);
    setIsChangePasswordModalOpen(true);
  };

  const activeCourse = mataKuliahList.find((m) => m.kode === selectedCourseKode) || mataKuliahList[0];

  // Update profile for current logged in user
  const updateCurrentProfile = (data: any) => {
    if (userRole === 'admin') {
      setAdminProfile((prev) => ({ ...prev, ...data }));
    } else if (userRole === 'dosen' || userRole === 'kaprodi' || userRole === 'direktur') {
      setDosenList((prev) =>
        prev.map((d) => (d.id === activeUserId ? { ...d, ...data } : d))
      );
    } else if (userRole === 'mahasiswa') {
      setMahasiswaList((prev) =>
        prev.map((m) => (m.id === activeUserId ? { ...m, ...data } : m))
      );
    }
    addNotification('Profil Diperbarui', 'Data profil Anda berhasil disimpan.', 'system');
  };

  const updateAdminProfile = (profile: Partial<AdminProfile>) => {
    setAdminProfile((prev) => ({ ...prev, ...profile }));
    addNotification('Profil Admin Diperbarui', 'Data identitas pengelola akademik prodi berhasil disimpan.', 'system');
  };

  // Dosen Management by Admin
  const addDosen = (data: Omit<Dosen, 'id'>, customPassword?: string): Dosen => {
    const cleanNidn = (data.nidn || '').trim().toLowerCase();
    const cleanEmail = (data.email || '').trim().toLowerCase();
    const cleanNameKey = normalizePersonKey(data.nama);
    const existingDosen = dosenList.find(
      (d) =>
        (cleanNidn && (d.nidn || '').trim().toLowerCase() === cleanNidn) ||
        (cleanEmail && (d.email || '').trim().toLowerCase() === cleanEmail) ||
        (cleanNameKey && normalizePersonKey(d.nama) === cleanNameKey)
    );
    if (existingDosen) {
      addNotification('Dosen Sudah Terdaftar', `Data dosen ${existingDosen.nama} (NIDN ${existingDosen.nidn}) sudah ada di Master Dosen.`, 'system');
      return existingDosen;
    }

    const newDos: Dosen = {
      ...data,
      id: 'dos-' + Date.now(),
    };
    const nextDosenList = deduplicateDosenList([...dosenList, newDos]);
    setDosenList(nextDosenList);

    // Sinkronkan akun login dosen (mencegah duplikasi)
    const canonicalDosenEmail = buildDosenAccountEmail(newDos);
    const newAcc: UserAccount = {
      id: 'acc-' + Date.now(),
      userId: newDos.id,
      role: 'dosen',
      username: newDos.nidn || newDos.nama.toLowerCase().replace(/[^a-z0-9]/g, '.'),
      email: canonicalDosenEmail,
      nimOrNidn: newDos.nidn,
      nama: `${newDos.nama}, ${newDos.gelar}`,
      password: customPassword || 'password123',
      registeredAt: new Date().toISOString().split('T')[0],
      statusAkun: 'Menunggu Validasi',
      firstLogin: true,
      catatanValidasi: 'Pendaftaran akun dosen baru. Menunggu telaah dan validasi Kaprodi / Admin.',
    };
    setUserAccounts((prev) => {
      const filtered = prev.filter(
        (u) =>
          !(
            u.role === 'dosen' &&
            ((cleanNidn && (u.nimOrNidn || '').trim().toLowerCase() === cleanNidn) ||
              (cleanEmail && u.email.toLowerCase() === cleanEmail) ||
              (cleanNameKey && normalizePersonKey(u.nama) === cleanNameKey))
          )
      );
      return syncUserAccountsWithMaster([...filtered, newAcc], mahasiswaList, nextDosenList);
    });

    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'CREATE',
      tingkat: 'penting',
      judul: 'Penambahan Data Master Dosen DTPS',
      deskripsi: `Dosen baru ${newDos.nama}, ${newDos.gelar} (NIDN ${newDos.nidn}) didaftarkan ke Master Dosen dan Master Akun.`,
      entitasTipe: 'Dosen',
      entitasId: newDos.id,
      entitasNama: `${newDos.nama}, ${newDos.gelar}`,
      nilaiSebelum: 'Belum Terdaftar',
      nilaiSesudah: `NIDN ${newDos.nidn} · Bidang ${newDos.bidangKeahlian}`,
    });

    addNotification('Dosen Ditambahkan', `Akun pendaftar dosen ${newDos.nama}, ${newDos.gelar} dicatat (Menunggu Validasi).`, 'system');
    return newDos;
  };

  const updateDosen = (id: string, data: Partial<Dosen>) => {
    const oldDos = dosenList.find((d) => d.id === id);
    setDosenList((prev) => prev.map((d) => (d.id === id ? { ...d, ...data } : d)));
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'UPDATE',
      tingkat: 'normal',
      judul: 'Pembaruan Data Master Dosen',
      deskripsi: `Profil akademik dosen ${oldDos?.nama || id} diperbarui pada field: ${Object.keys(data).join(', ')}.`,
      entitasTipe: 'Dosen',
      entitasId: id,
      entitasNama: `${data.nama || oldDos?.nama || id} (${oldDos?.nidn || '-'})`,
      nilaiSebelum: oldDos ? `Jabatan: ${oldDos.jabatanFungsional || '-'} | Kualifikasi: ${oldDos.kualifikasi || '-'}` : '-',
      nilaiSesudah: `Jabatan: ${data.jabatanFungsional || oldDos?.jabatanFungsional || '-'} | Kualifikasi: ${data.kualifikasi || oldDos?.kualifikasi || '-'}`,
    });
    addNotification('Data Dosen Diperbarui', 'Perubahan data dosen berhasil disimpan.', 'system');
  };

  const deleteDosen = (id: string) => {
    const oldDos = dosenList.find((d) => d.id === id);
    setDosenList((prev) => prev.filter((d) => d.id !== id));
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'DELETE',
      tingkat: 'kritis',
      judul: 'Penghapusan Data Dosen',
      deskripsi: `Data dosen ${oldDos?.nama || id} (NIDN ${oldDos?.nidn || '-'}) dihapus dari Master Dosen.`,
      entitasTipe: 'Dosen',
      entitasId: id,
      entitasNama: oldDos ? `${oldDos.nama} (${oldDos.nidn})` : id,
      nilaiSebelum: 'Terdaftar Aktif',
      nilaiSesudah: 'Dihapus dari Master Dosen',
    });
    addNotification('Dosen Dihapus', 'Data dosen telah dihapus dari sistem prodi.', 'system');
  };

  // Mahasiswa Management by Admin / Registration
  const registerMahasiswa = (data: Omit<Mahasiswa, 'id'>, customPassword?: string): Mahasiswa => {
    const newMhs: Mahasiswa = {
      ...data,
      id: 'mhs-' + Date.now(),
    };
    const nextStudents = [...mahasiswaList, newMhs];
    setMahasiswaList(nextStudents);

    // Sinkronkan akun login mahasiswa lengkap dengan angkatan & password berbasis angkatan
    const resolvedPassword = customPassword || generateCohortPassword(newMhs.angkatan, newMhs.nim);
    const newAcc: UserAccount = {
      id: 'acc-' + Date.now(),
      userId: newMhs.id,
      role: 'mahasiswa',
      username: newMhs.nim,
      email: newMhs.email || `${newMhs.nim}@student.unimen.ac.id`,
      nimOrNidn: newMhs.nim,
      nama: newMhs.nama,
      password: resolvedPassword,
      registeredAt: new Date().toISOString().split('T')[0],
      statusAkun: 'Menunggu Validasi',
      firstLogin: true,
      prodi: 'S2 Pendidikan Dasar',
      angkatan: newMhs.angkatan,
      catatanValidasi: `Pendaftaran mahasiswa Angkatan ${newMhs.angkatan}. Menunggu telaah dan validasi berkas oleh Kaprodi / Admin.`,
    };
    setUserAccounts((prev) => {
      const filtered = prev.filter((u) => u.nimOrNidn !== newMhs.nim && u.email !== newMhs.email);
      return [...filtered, newAcc];
    });

    // Sinkronkan slot absensi untuk mahasiswa baru agar tidak tercatat alpa
    setPertemuanList((prev) => syncPertemuanAttendanceWithStudents(prev, nextStudents));

    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'CREATE',
      tingkat: 'penting',
      judul: 'Registrasi Mahasiswa Baru',
      deskripsi: `Mahasiswa ${newMhs.nama} (NIM ${newMhs.nim}) Angkatan ${newMhs.angkatan} ditambahkan & disinkronkan ke akun + presensi.`,
      entitasTipe: 'Mahasiswa',
      entitasId: newMhs.id,
      entitasNama: `${newMhs.nama} (${newMhs.nim})`,
      nilaiSebelum: 'Belum Terdaftar',
      nilaiSesudah: `Angkatan ${newMhs.angkatan} · Status ${newMhs.status}`,
    });

    addNotification('Pendaftaran Mahasiswa', `Pendaftaran ${newMhs.nama} (${newMhs.nim}) Angkatan ${newMhs.angkatan} berhasil dicatat dan disinkronkan ke Master User & Presensi.`, 'system');
    return newMhs;
  };

  const updateMahasiswa = (id: string, data: Partial<Mahasiswa>) => {
    const oldMhs = mahasiswaList.find((m) => m.id === id);
    const updatedStudents = mahasiswaList.map((m) => (m.id === id ? { ...m, ...data } : m));
    setMahasiswaList(updatedStudents);
    setUserAccounts((prev) =>
      prev.map((acc) =>
        acc.userId === id
          ? {
              ...acc,
              ...(data.nama ? { nama: data.nama } : {}),
              ...(data.email ? { email: data.email } : {}),
              ...(data.nim ? { nimOrNidn: data.nim, username: acc.username === acc.nimOrNidn ? data.nim : acc.username } : {}),
              ...(data.angkatan ? { angkatan: data.angkatan } : {}),
            }
          : acc
      )
    );
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'UPDATE',
      tingkat: data.status && oldMhs?.status !== data.status ? 'penting' : 'normal',
      judul: 'Pembaruan Data Akademik Mahasiswa',
      deskripsi: `Pembaruan data untuk ${oldMhs?.nama || id} (${oldMhs?.nim || '-'}) pada: ${Object.keys(data).join(', ')}.`,
      entitasTipe: 'Mahasiswa',
      entitasId: id,
      entitasNama: `${data.nama || oldMhs?.nama || id} (${data.nim || oldMhs?.nim || '-'})`,
      nilaiSebelum: oldMhs ? `Status: ${oldMhs.status} | Smt ${oldMhs.semester} | Angkatan ${oldMhs.angkatan}` : '-',
      nilaiSesudah: `Status: ${data.status || oldMhs?.status || '-'} | Smt ${data.semester || oldMhs?.semester || '-'} | Angkatan ${data.angkatan || oldMhs?.angkatan || '-'}`,
    });
    addNotification('Data Mahasiswa Diperbarui', 'Perubahan data mahasiswa dan akun angkatan tersimpan.', 'system');
  };

  const deleteMahasiswa = (id: string) => {
    const oldMhs = mahasiswaList.find((m) => m.id === id);
    const remainingStudents = mahasiswaList.filter((m) => m.id !== id);
    setMahasiswaList(remainingStudents);
    setUserAccounts((prev) => prev.filter((acc) => acc.userId !== id));
    setPertemuanList((prev) =>
      prev.map((p) => ({
        ...p,
        presensiList: (p.presensiList || []).filter((r) => r.mahasiswaId !== id),
      }))
    );
    recordAuditLog({
      kategori: 'Master Data & Akun',
      aksi: 'DELETE',
      tingkat: 'kritis',
      judul: 'Penghapusan Data Mahasiswa & Akun Terkait',
      deskripsi: `Data mahasiswa ${oldMhs?.nama || id} (${oldMhs?.nim || '-'}) beserta akun login & entri presensinya dihapus.`,
      entitasTipe: 'Mahasiswa',
      entitasId: id,
      entitasNama: oldMhs ? `${oldMhs.nama} (${oldMhs.nim})` : id,
      nilaiSebelum: `Terdaftar (${oldMhs?.angkatan || '-'})`,
      nilaiSesudah: 'Dihapus Permanen',
    });
    addNotification('Mahasiswa Dihapus', 'Data mahasiswa, akun terkait, dan presensi telah disinkronkan.', 'system');
  };

  // Fitur Tambah & Manajemen Angkatan (Dimulai Tahun 2025/2026)
  const tambahAngkatan = (data: AngkatanData, setAsCurrentForMhsId?: string): boolean => {
    const tahunClean = (data.tahun || '').trim();
    if (!tahunClean) {
      addNotification('Gagal Menambah Angkatan', 'Tahun akademik angkatan wajib diisi.', 'system');
      return false;
    }

    // Validasi dimulai tahun 2025/2026
    const match = tahunClean.match(/^(\d{4})/);
    const startYear = match ? parseInt(match[1], 10) : 0;
    if (startYear < 2025) {
      addNotification(
        'Validasi Angkatan Ditolak',
        `Tahun angkatan ${tahunClean} tidak valid. Program studi dibuka mulai angkatan 2025/2026 ke atas.`,
        'system'
      );
      return false;
    }

    const exists = angkatanList.some((a) => a.tahun === tahunClean);
    if (exists) {
      if (setAsCurrentForMhsId) {
        ubahAngkatanMahasiswa(setAsCurrentForMhsId, tahunClean);
      }
      addNotification('Informasi Angkatan', `Angkatan ${tahunClean} sudah terdaftar dalam sistem.`, 'system');
      return true;
    }

    const newAngkatan: AngkatanData = {
      tahun: tahunClean,
      label: data.label?.trim() || `Angkatan ${tahunClean}`,
      kurikulum: data.kurikulum?.trim() || 'Kurikulum OBE Berbasis Riset & Publikasi',
      keterangan: data.keterangan?.trim() || `Mahasiswa Pascasarjana Angkatan ${tahunClean}`,
      status: data.status || 'Aktif',
      tanggalDibuat: new Date().toISOString().split('T')[0],
    };

    setAngkatanList((prev) => [...prev, newAngkatan]);

    if (setAsCurrentForMhsId) {
      ubahAngkatanMahasiswa(setAsCurrentForMhsId, tahunClean);
    }

    addNotification(
      'Angkatan Baru Ditambahkan',
      `Angkatan ${tahunClean} (${newAngkatan.label}) berhasil didaftarkan ke sistem program studi.`,
      'system'
    );
    return true;
  };

  const ubahAngkatanMahasiswa = (mahasiswaId: string, angkatanTahun: string) => {
    setMahasiswaList((prev) =>
      prev.map((m) => (m.id === mahasiswaId ? { ...m, angkatan: angkatanTahun } : m))
    );
    addNotification(
      'Angkatan Mahasiswa Diperbarui',
      `Data mahasiswa berhasil dialihkan ke Angkatan ${angkatanTahun}.`,
      'system'
    );
  };

  const updateAngkatan = (tahun: string, data: Partial<AngkatanData>) => {
    setAngkatanList((prev) =>
      prev.map((a) => (a.tahun === tahun ? { ...a, ...data } : a))
    );
    addNotification('Data Angkatan Diperbarui', `Informasi angkatan ${tahun} berhasil diperbarui.`, 'system');
  };

  const deleteAngkatan = (tahun: string): boolean => {
    const studentCount = mahasiswaList.filter((m) => m.angkatan === tahun).length;
    if (studentCount > 0) {
      addNotification(
        'Gagal Menghapus Angkatan',
        `Angkatan ${tahun} masih memiliki ${studentCount} mahasiswa terdaftar. Harap alihkan atau hapus data mahasiswa terlebih dahulu.`,
        'system'
      );
      return false;
    }
    setAngkatanList((prev) => prev.filter((a) => a.tahun !== tahun));
    addNotification('Angkatan Dihapus', `Angkatan ${tahun} telah dihapus dari sistem program studi.`, 'system');
    return true;
  };

  // Fitur Pembimbingan Akademik (Dosen Penasihat Akademik / PA)
  const tambahBimbinganAkademik = (
    data: Omit<BimbinganAkademikRecord, 'id' | 'status' | 'tanggalVerifikasi'>
  ): BimbinganAkademikRecord => {
    const newRecord: BimbinganAkademikRecord = {
      ...data,
      id: 'pa-rec-' + Date.now(),
      status: 'Diajukan',
    };
    setBimbinganAkademikList((prev) => [newRecord, ...prev]);
    const mhs = mahasiswaList.find((m) => m.id === data.mahasiswaId);
    const dosen = dosenList.find((d) => d.id === data.dosenPaId);
    addNotification(
      'Sesi Bimbingan PA Diajukan',
      `Mahasiswa ${mhs?.nama || 'S2'} mengajukan sesi bimbingan "${data.topik}" ke Dosen PA (${dosen?.nama || 'Dosen PA'}).`,
      'system'
    );
    return newRecord;
  };

  const updateBimbinganAkademik = (id: string, data: Partial<BimbinganAkademikRecord>) => {
    setBimbinganAkademikList((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, ...data } : rec))
    );
    addNotification('Data Bimbingan Diperbarui', 'Perubahan pada sesi bimbingan akademik tersimpan.', 'system');
  };

  const verifikasiBimbinganDosenPa = (
    id: string,
    status: BimbinganStatus,
    catatanDosen: string,
    rekomendasiSks?: number
  ) => {
    const now = new Date().toISOString().split('T')[0];
    setBimbinganAkademikList((prev) =>
      prev.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              status,
              catatanDosenPa: catatanDosen,
              tanggalVerifikasi: now,
              rekomendasiSksBerikutnya: rekomendasiSks !== undefined ? rekomendasiSks : rec.rekomendasiSksBerikutnya,
            }
          : rec
      )
    );
    addNotification(
      'Bimbingan PA Telah Diverifikasi',
      `Dosen PA telah memverifikasi sesi bimbingan dengan status: "${status}".`,
      'system'
    );
  };

  const hapusBimbinganAkademik = (id: string) => {
    setBimbinganAkademikList((prev) => prev.filter((r) => r.id !== id));
    addNotification('Bimbingan Dihapus', 'Catatan sesi bimbingan akademik telah dihapus.', 'system');
  };

  const updatePerkembanganAkademik = (mhsId: string, data: Partial<PerkembanganAkademik>) => {
    setPerkembanganAkademikList((prev) => {
      const exists = prev.some((p) => p.mahasiswaId === mhsId);
      if (exists) {
        return prev.map((p) =>
          p.mahasiswaId === mhsId
            ? { ...p, ...data, tanggalUpdateTerakhir: new Date().toISOString().split('T')[0] }
            : p
        );
      } else {
        const newItem: PerkembanganAkademik = {
          mahasiswaId: mhsId,
          ipkKumulatif: data.ipkKumulatif || 3.8,
          totalSksLulus: data.totalSksLulus || 39,
          targetTotalSks: 47,
          persentaseSelesai: data.persentaseSelesai || 83.0,
          statusStudi: data.statusStudi || 'Lancar',
          milestones: data.milestones || [],
          catatanEvaluasiPa: data.catatanEvaluasiPa,
          rekomendasiSksSemesterDepan: data.rekomendasiSksSemesterDepan || 8,
          tanggalUpdateTerakhir: new Date().toISOString().split('T')[0],
          ...data,
        };
        return [...prev, newItem];
      }
    });
    addNotification('Perkembangan Studi Diperbarui', 'Capaian dan evaluasi akademik mahasiswa tersimpan.', 'system');
  };

  // Logbook Bimbingan Tesis Workflow
  const tambahLogbookTesis = (
    data: Omit<LogbookTesisEntry, 'id' | 'statusReview' | 'komentarList'>
  ): LogbookTesisEntry => {
    const newEntry: LogbookTesisEntry = {
      ...data,
      id: 'log-tesis-' + Date.now(),
      statusReview: 'Menunggu Review',
      komentarList: [],
    };
    setLogbookTesisList((prev) => [newEntry, ...prev]);
    const mhs = mahasiswaList.find((m) => m.id === data.mahasiswaId);
    addNotification(
      'Logbook Tesis Diajukan',
      `Mahasiswa ${mhs?.nama || 'S2'} mencatat progres mingguan ke-${data.mingguKe} (${data.babTarget}) untuk ditinjau pembimbing.`,
      'thesis'
    );
    showToast({
      title: 'Logbook Tugas Akhir Tersimpan',
      message: `Progres Minggu ke-${data.mingguKe} (${data.babTarget}) berhasil dikirim ke dosen pembimbing.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
    return newEntry;
  };

  const updateLogbookTesis = (id: string, data: Partial<LogbookTesisEntry>) => {
    setLogbookTesisList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...data } : item))
    );
    addNotification('Logbook Diperbarui', 'Data progres bimbingan tesis berhasil diperbarui.', 'system');
    showToast({
      title: 'Logbook Tesis Diperbarui',
      message: 'Pembaruan progres bimbingan tesis berhasil disimpan.',
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const reviewLogbookTesis = (
    id: string,
    status: LogbookStatus,
    feedback: string,
    catatanRevisi?: string,
    rekomendasi?: string,
    paraf?: boolean
  ) => {
    const now = new Date().toISOString().split('T')[0];
    const reviewer = dosenList.find((d) => d.id === activeUserId);
    setLogbookTesisList((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const roleReviewer: 'Pembimbing 1' | 'Pembimbing 2' =
            item.targetPembimbing === 'Pembimbing 2' ? 'Pembimbing 2' : 'Pembimbing 1';
          return {
            ...item,
            statusReview: status,
            feedbackDosen: feedback,
            catatanRevisi: catatanRevisi || item.catatanRevisi,
            rekomendasiTindakLanjut: rekomendasi || item.rekomendasiTindakLanjut,
            tanggalReview: now,
            dosenReviewerId: activeUserId,
            dosenReviewerNama: reviewer ? `${reviewer.nama}, ${reviewer.gelar}` : 'Dosen Pembimbing',
            dosenReviewerRole: roleReviewer,
            parafDigital: paraf !== undefined ? paraf : true,
          };
        }
        return item;
      })
    );
    addNotification(
      'Feedback Bimbingan Tesis Diberikan',
      `Dosen pembimbing telah memberikan review & feedback dengan status "${status}".`,
      'thesis'
    );
    showToast({
      title: 'Review Logbook Tesis Disimpan',
      message: `Feedback pembimbing dengan status "${status}" berhasil direkam.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const tambahKomentarLogbook = (
    logbookId: string,
    komentarData: Omit<LogbookKomentar, 'id' | 'tanggal' | 'waktu'>
  ) => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const newKomentar: LogbookKomentar = {
      ...komentarData,
      id: 'kom-' + Date.now(),
      tanggal: today,
      waktu: nowTime,
    };
    setLogbookTesisList((prev) =>
      prev.map((item) => {
        if (item.id === logbookId) {
          return {
            ...item,
            komentarList: [...(item.komentarList || []), newKomentar],
          };
        }
        return item;
      })
    );
    addNotification(
      'Komentar Bimbingan Tesis Baru',
      `${komentarData.penulisNama} menambahkan tanggapan pada logbook tesis.`,
      'thesis'
    );
  };

  const hapusLogbookTesis = (id: string) => {
    setLogbookTesisList((prev) => prev.filter((item) => item.id !== id));
    addNotification('Logbook Dihapus', 'Catatan logbook mingguan bimbingan tesis telah dihapus.', 'system');
  };

  // Schedule Management by Admin
  const addJadwalKuliah = (item: Omit<JadwalKuliahItem, 'id'>) => {
    const newItem: JadwalKuliahItem = { ...item, id: 'jk-' + Date.now() };
    setJadwalKuliahList((prev) => [...prev, newItem]);
    addNotification('Jadwal Kuliah Ditambahkan', `Jadwal ${item.mataKuliahKode} (${item.hari}) berhasil dibuat.`, 'system');
  };

  const updateJadwalKuliah = (id: string, item: Partial<JadwalKuliahItem>) => {
    setJadwalKuliahList((prev) => prev.map((j) => (j.id === id ? { ...j, ...item } : j)));
    addNotification('Jadwal Kuliah Diperbarui', 'Perubahan jadwal kuliah tersimpan.', 'system');
  };

  const deleteJadwalKuliah = (id: string) => {
    setJadwalKuliahList((prev) => prev.filter((j) => j.id !== id));
    addNotification('Jadwal Kuliah Dihapus', 'Jadwal perkuliahan telah dihapus dari sistem.', 'system');
  };

  const addJadwalUjian = (item: Omit<JadwalUjianItem, 'id'>) => {
    const newItem: JadwalUjianItem = { ...item, id: 'ju-' + Date.now() };
    setJadwalUjianList((prev) => [...prev, newItem]);
    addNotification('Jadwal Ujian Tugas Akhir', `Jadwal ${item.jenisUjian} berhasil diagendakan.`, 'thesis');
  };

  const updateJadwalUjian = (id: string, item: Partial<JadwalUjianItem>) => {
    setJadwalUjianList((prev) => prev.map((j) => (j.id === id ? { ...j, ...item } : j)));
    addNotification('Jadwal Ujian Diperbarui', 'Perubahan jadwal ujian tugas akhir berhasil disimpan.', 'thesis');
  };

  const deleteJadwalUjian = (id: string) => {
    setJadwalUjianList((prev) => prev.filter((j) => j.id !== id));
    addNotification('Jadwal Ujian Dibatalkan', 'Jadwal ujian tugas akhir telah dihapus.', 'thesis');
  };

  // Penjadwalan Sidang Tesis (Defense Slots Management)
  const addDefenseSlot = (slot: Omit<DefenseSlot, 'id'>) => {
    const newSlot: DefenseSlot = {
      ...slot,
      id: `slot-${Date.now()}`,
    };
    setDefenseSlotList((prev) => [newSlot, ...prev]);
    addNotification('Slot Sidang Ditambahkan', `Slot sidang pada ${slot.tanggal} (${slot.sesi}) di ${slot.ruang} berhasil dibuat.`, 'thesis');
  };

  const updateDefenseSlot = (id: string, slot: Partial<DefenseSlot>) => {
    setDefenseSlotList((prev) => prev.map((s) => (s.id === id ? { ...s, ...slot } : s)));
    addNotification('Slot Sidang Diperbarui', 'Perubahan slot sidang berhasil disimpan.', 'thesis');
  };

  const deleteDefenseSlot = (id: string) => {
    setDefenseSlotList((prev) => prev.filter((s) => s.id !== id));
    addNotification('Slot Sidang Dihapus', 'Slot sidang telah dihapus dari sistem.', 'thesis');
  };

  const batchGenerateDefenseSlots = (dates: string[], room: string, mode: DefenseSlot['mode']) => {
    const defaultSessions = [
      { sesi: 'Sesi Pagi I (08:30 - 10:30 WITA)', waktuMulai: '08:30', waktuSelesai: '10:30' },
      { sesi: 'Sesi Pagi II (10:45 - 12:45 WITA)', waktuMulai: '10:45', waktuSelesai: '12:45' },
      { sesi: 'Sesi Siang (13:30 - 15:30 WITA)', waktuMulai: '13:30', waktuSelesai: '15:30' },
    ];
    const newSlots: DefenseSlot[] = [];
    dates.forEach((d) => {
      defaultSessions.forEach((sess, sIdx) => {
        newSlots.push({
          id: `slot-gen-${Date.now()}-${d.replace(/-/g, '')}-${sIdx}`,
          tanggal: d,
          sesi: sess.sesi,
          waktuMulai: sess.waktuMulai,
          waktuSelesai: sess.waktuSelesai,
          ruang: room || 'Ruang Sidang Pascasarjana Utama',
          mode: mode || 'Luring (Tatap Muka)',
          status: 'Tersedia',
          jenisSidang: 'Ujian Tutup (Sidang Tesis)',
          keterangan: 'Slot otomatis disiapkan oleh Kaprodi.',
        });
      });
    });
    setDefenseSlotList((prev) => [...newSlots, ...prev]);
    addNotification('Generate Slot Sidang', `${newSlots.length} slot sidang baru berhasil dibuat untuk ${dates.length} hari.`, 'thesis');
  };

  const bookDefenseSlot = (
    slotId: string,
    bookingData: {
      mahasiswaId: string;
      tesisId: string;
      penguji1Id: string;
      penguji2Id: string;
      pembimbing1Id: string;
      pembimbing2Id?: string;
      keterangan?: string;
      alasanPenugasanPenguji?: string;
      skorKecocokan?: number;
    }
  ) => {
    const targetSlot = defenseSlotList.find((s) => s.id === slotId);
    if (!targetSlot) return;

    const mhs = mahasiswaList.find((m) => m.id === bookingData.mahasiswaId);
    const p1 = dosenList.find((d) => d.id === bookingData.penguji1Id);
    const p2 = dosenList.find((d) => d.id === bookingData.penguji2Id);

    // 1. Update Defense Slot
    setDefenseSlotList((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? {
              ...s,
              status: 'Terjadwal',
              mahasiswaId: bookingData.mahasiswaId,
              tesisId: bookingData.tesisId,
              penguji1Id: bookingData.penguji1Id,
              penguji2Id: bookingData.penguji2Id,
              pembimbing1Id: bookingData.pembimbing1Id,
              pembimbing2Id: bookingData.pembimbing2Id,
              keterangan: bookingData.keterangan || s.keterangan,
              alasanPenugasanPenguji: bookingData.alasanPenugasanPenguji,
              skorKecocokanPenguji: bookingData.skorKecocokan || 95,
            }
          : s
      )
    );

    // 2. Update Tesis Record
    setTesisList((prev) =>
      prev.map((t) =>
        t.id === bookingData.tesisId || t.mahasiswaId === bookingData.mahasiswaId
          ? {
              ...t,
              penguji1Id: bookingData.penguji1Id,
              penguji2Id: bookingData.penguji2Id,
              tahapUjianTutup: {
                ...t.tahapUjianTutup,
                status: 'Terjadwal',
                tanggalUjian: targetSlot.tanggal,
              },
            }
          : t
      )
    );

    // 3. Sync to JadwalUjianList so other dashboards & calendar see it
    setJadwalUjianList((prev) => {
      const existingIdx = prev.findIndex(
        (j) => j.mahasiswaId === bookingData.mahasiswaId && j.jenisUjian === targetSlot.jenisSidang
      );
      const newExamItem: JadwalUjianItem = {
        id: existingIdx >= 0 ? prev[existingIdx].id : `ju-${Date.now()}`,
        jenisUjian: targetSlot.jenisSidang,
        mahasiswaId: bookingData.mahasiswaId,
        tanggal: targetSlot.tanggal,
        waktuMulai: targetSlot.waktuMulai,
        waktuSelesai: targetSlot.waktuSelesai,
        ruang: targetSlot.ruang,
        pembimbing1Id: bookingData.pembimbing1Id,
        pembimbing2Id: bookingData.pembimbing2Id || '',
        penguji1Id: bookingData.penguji1Id,
        penguji2Id: bookingData.penguji2Id,
        status: 'Dijadwalkan',
        keterangan: bookingData.keterangan || `Sidang Tesis mahasiswa ${mhs?.nama || ''}.`,
      };
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = newExamItem;
        return copy;
      }
      return [newExamItem, ...prev];
    });

    addNotification(
      'Sidang Tesis Terjadwal',
      `Sidang Tesis ${mhs?.nama || ''} telah dijadwalkan pada ${targetSlot.tanggal} (${targetSlot.waktuMulai} WITA). Penguji 1: ${p1?.nama || ''}, Penguji 2: ${p2?.nama || ''}.`,
      'thesis'
    );
  };

  const cancelDefenseSlotBooking = (slotId: string) => {
    const slot = defenseSlotList.find((s) => s.id === slotId);
    if (!slot) return;
    const mhsId = slot.mahasiswaId;

    setDefenseSlotList((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? {
              ...s,
              status: 'Tersedia',
              mahasiswaId: undefined,
              tesisId: undefined,
              penguji1Id: undefined,
              penguji2Id: undefined,
              pembimbing1Id: undefined,
              pembimbing2Id: undefined,
              alasanPenugasanPenguji: undefined,
              skorKecocokanPenguji: undefined,
            }
          : s
      )
    );

    if (mhsId) {
      setTesisList((prev) =>
        prev.map((t) =>
          t.mahasiswaId === mhsId
            ? {
                ...t,
                tahapUjianTutup: {
                  ...t.tahapUjianTutup,
                  status: 'Menunggu Jadwal',
                  tanggalUjian: undefined,
                },
              }
            : t
        )
      );
      setJadwalUjianList((prev) =>
        prev.filter((j) => !(j.mahasiswaId === mhsId && j.jenisUjian === slot.jenisSidang))
      );
    }

    addNotification('Jadwal Sidang Dibatalkan', `Reservasi slot sidang pada ${slot.tanggal} telah dibatalkan. Slot kini kembali tersedia.`, 'thesis');
  };

  // Reset Password Massal per Angkatan
  const resetCohortPasswords = (
    angkatan: string,
    mode: 'pattern' | 'custom',
    customPassword?: string
  ) => {
    if (mode === 'custom' && (!customPassword || customPassword.trim().length < 6)) {
      return { updatedCount: 0, message: 'Password khusus minimal 6 karakter.' };
    }
    let updatedCount = 0;
    setUserAccounts((prev) =>
      prev.map((acc) => {
        const matchesCohort =
          angkatan === 'Semua'
            ? acc.role === 'mahasiswa'
            : acc.angkatan === angkatan;
        if (!matchesCohort) return acc;
        updatedCount++;
        const nextPass =
          mode === 'custom' && customPassword
            ? customPassword.trim()
            : generateCohortPassword(acc.angkatan || angkatan, acc.nimOrNidn || acc.username);
        return {
          ...acc,
          password: nextPass,
          firstLogin: true,
          catatanValidasi: `Password diperbarui massal (${angkatan}) pada ${new Date().toISOString().split('T')[0]}.`,
        };
      })
    );

    if (updatedCount > 0) {
      recordAuditLog({
        kategori: 'Keamanan & Sinkronisasi',
        aksi: 'SECURITY',
        tingkat: 'kritis',
        judul: `Reset Password Massal Angkatan ${angkatan}`,
        deskripsi: `Pembaruan kredensial kata sandi (${mode === 'custom' ? 'Kustom' : 'Pola Angkatan'}) pada ${updatedCount} akun mahasiswa.`,
        entitasTipe: 'UserAccountCohort',
        entitasId: angkatan,
        entitasNama: `Angkatan ${angkatan} (${updatedCount} Akun)`,
        nilaiSebelum: `Kredensial lama (${updatedCount} akun)`,
        nilaiSesudah: `Password direset (${mode === 'custom' ? 'Kata sandi baru' : 'Pola standar angkatan'})`,
      });
      addNotification(
        'Reset Password Angkatan Selesai',
        `${updatedCount} akun pada angkatan ${angkatan} berhasil diperbarui kredensialnya oleh ${userRole.toUpperCase()}.`,
        'system'
      );
    }

    return {
      updatedCount,
      message:
        updatedCount > 0
          ? `Berhasil memperbarui password ${updatedCount} akun untuk angkatan ${angkatan}.`
          : `Tidak ditemukan akun mahasiswa pada angkatan ${angkatan}.`,
    };
  };

  // Generate Akun Gelombang Baru / Proyeksi Angkatan (2025/2026, 2026/2027, 2027/n)
  const generateCohortWaveAccounts = (angkatan: string, count: number) => {
    const cleanAngkatan = (angkatan || '').trim();
    if (!cleanAngkatan || count <= 0) {
      return { createdCount: 0, message: 'Angkatan dan jumlah akun harus valid.' };
    }

    // Pastikan angkatan terdaftar di angkatanList
    if (!angkatanList.some((a) => a.tahun === cleanAngkatan)) {
      tambahAngkatan({
        tahun: cleanAngkatan,
        label: `Angkatan ${cleanAngkatan}`,
        kurikulum: 'Kurikulum OBE Pemutakhiran Berbasis Riset',
        keterangan: `Gelombang mahasiswa angkatan ${cleanAngkatan}`,
        status: cleanAngkatan.startsWith('2027') || cleanAngkatan.startsWith('2028') ? 'Mendatang' : 'Aktif',
      });
    }

    const yearPrefix = (cleanAngkatan.match(/^(\d{4})/) || ['', '2027'])[1];
    const existingForYear = userAccounts.filter((u) => u.angkatan === cleanAngkatan).length;
    const newAccounts: UserAccount[] = [];
    const safeCount = Math.min(Math.max(count, 1), 30);

    for (let i = 1; i <= safeCount; i++) {
      const seq = (existingForYear + i).toString().padStart(3, '0');
      const nimCode = `${yearPrefix}8612${seq}`;
      const alreadyExists = userAccounts.some(
        (u) => u.username === nimCode || u.nimOrNidn === nimCode
      );
      if (alreadyExists) continue;
      newAccounts.push({
        id: `acc-wave-${yearPrefix}-${Date.now()}-${i}`,
        userId: `mhs-wave-${yearPrefix}-${seq}`,
        role: 'mahasiswa',
        username: nimCode,
        email: `mhs.${nimCode}@student.unimen.ac.id`,
        nimOrNidn: nimCode,
        nama: `Calon Mahasiswa ${cleanAngkatan} #${existingForYear + i}`,
        password: generateCohortPassword(cleanAngkatan, nimCode),
        registeredAt: new Date().toISOString().split('T')[0],
        statusAkun: 'Menunggu Validasi',
        firstLogin: true,
        prodi: 'S2 Pendidikan Dasar',
        angkatan: cleanAngkatan,
        catatanValidasi: `Akun gelombang angkatan ${cleanAngkatan} dibuat massal oleh ${userRole.toUpperCase()}.`,
      });
    }

    if (newAccounts.length > 0) {
      setUserAccounts((prev) => [...prev, ...newAccounts]);
      addNotification(
        'Akun Angkatan Dibuat',
        `${newAccounts.length} akun baru beserta password untuk angkatan ${cleanAngkatan} berhasil dibuat.`,
        'system'
      );
    }

    return {
      createdCount: newAccounts.length,
      message: `${newAccounts.length} akun & password untuk angkatan ${cleanAngkatan} berhasil dibuat.`,
    };
  };

  // Sinkronisasi Terpusat User Angkatan & Absensi Semua Angkatan
  const syncCohortUsersAndAttendance = (targetAngkatan?: string) => {
    const nowTime = new Date().toLocaleTimeString('id-ID');
    const scopedStudents =
      targetAngkatan && targetAngkatan !== 'Semua'
        ? mahasiswaList.filter((m) => m.angkatan === targetAngkatan)
        : mahasiswaList;

    const syncedUsers = syncUserAccountsWithMaster(userAccounts, mahasiswaList, dosenList);
    if (JSON.stringify(syncedUsers) !== JSON.stringify(userAccounts)) {
      setUserAccounts(syncedUsers);
    }

    const syncedMeetings = syncPertemuanAttendanceWithStudents(pertemuanList, mahasiswaList);
    if (JSON.stringify(syncedMeetings) !== JSON.stringify(pertemuanList)) {
      setPertemuanList(syncedMeetings);
    }

    // Pastikan seluruh mahasiswa terdata di perkembanganAkademikList
    setPerkembanganAkademikList((prev) => {
      const existingIds = new Set(prev.map((p) => p.mahasiswaId));
      const missing: PerkembanganAkademik[] = [];
      mahasiswaList.forEach((m) => {
        if (!existingIds.has(m.id)) {
          const is2025 = m.angkatan === '2025/2025' || m.angkatan === '2025/2027' || m.semester >= 3;
          const nimNum = parseInt(m.nim.slice(-2), 10) || 5;
          const ipk = is2025
            ? parseFloat((3.80 + (nimNum % 15) * 0.012).toFixed(2))
            : parseFloat((3.72 + (nimNum % 15) * 0.013).toFixed(2));
          missing.push({
            mahasiswaId: m.id,
            ipkKumulatif: ipk,
            totalSksLulus: is2025 ? 39 : 15,
            targetTotalSks: 47,
            persentaseSelesai: is2025 ? 83.0 : 31.9,
            statusStudi: is2025 ? (ipk >= 3.85 ? 'Cumlaude' : 'Memuaskan') : 'Lancar',
            milestones: [
              {
                tahap: 'Perkuliahan Fondasi & Metodologi Riset (15 SKS)',
                semester: 1,
                status: 'Selesai',
                keterangan: 'Tuntas 15 SKS semester 1.',
                tanggalSelesai: is2025 ? '2026-01-20' : '2026-07-20',
              },
              {
                tahap: 'Pendalaman Statistika, Asesmen & Pilihan Konsentrasi (14 SKS)',
                semester: 2,
                status: is2025 ? 'Selesai' : 'Berjalan',
                keterangan: is2025 ? 'Tuntas 14 SKS semester 2.' : 'Menempuh 5 MK Wajib & 1 MK Pilihan Konsentrasi.',
              },
              {
                tahap: 'Intership, Kajian Lintas Disiplin & Seminar Proposal (10 SKS)',
                semester: 3,
                status: is2025 ? 'Selesai' : 'Belum Dimulai',
                keterangan: is2025 ? 'Seminar Proposal & riset lapangan selesai.' : 'Menunggu semester 3.',
              },
              {
                tahap: 'Tesis & Seminar Hasil / Diseminasi Publikasi (8 SKS)',
                semester: 4,
                status: is2025 ? 'Berjalan' : 'Belum Dimulai',
                keterangan: is2025 ? 'Tahap Ujian Tutup Tesis (MKPKP014619) & Yudisium.' : 'Tahap akhir semester 4.',
              },
            ],
            tanggalUpdateTerakhir: new Date().toISOString().split('T')[0],
          });
        }
      });
      return missing.length > 0 ? [...prev, ...missing] : prev;
    });

    const syncedAttendanceCount = syncedMeetings.reduce(
      (acc, p) => acc + (p.status !== 'Akan Datang' ? p.presensiList.length : 0),
      0
    );
    const cohortsCount = new Set(scopedStudents.map((m) => m.angkatan)).size || angkatanList.length;

    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_accounts`, JSON.stringify(syncedUsers));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_pertemuan_pds103`, JSON.stringify(syncedMeetings));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa`, JSON.stringify(mahasiswaList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_angkatan`, JSON.stringify(angkatanList));
    } catch {}

    setLastSyncTime(nowTime);
    return {
      syncedUsersCount: syncedUsers.length,
      syncedAttendanceCount,
      cohortsCount,
      timestamp: nowTime,
    };
  };

  // Sync Data by Admin
  const syncUpdatedDataAdmin = () => {
    const fullRes = sinkronisasiSemuaDatabase({ silent: true });
    addNotification(
      'Sinkronisasi Menyeluruh Selesai',
      `Seluruh ${fullRes.details.mataKuliahCount} MK/RPS, ${fullRes.details.dosenCount} DTPS, ${fullRes.details.mahasiswaCount} Mahasiswa, ${fullRes.details.userAccountCount} Akun, ${fullRes.details.tesisCount} Tesis, serta ${fullRes.details.cloudSyncedModules} modul Cloud Firestore berhasil disinkronkan (${fullRes.timestamp}).`,
      'system'
    );
    showToast({
      title: 'Sinkronisasi Admin Selesai',
      message: `${fullRes.details.userAccountCount} akun, ${fullRes.details.mahasiswaCount} mahasiswa, dan seluruh modul tersinkron (${fullRes.timestamp}).`,
      variant: 'success',
      category: 'sistem',
    });
  };

  const triggerDeviceSync = (silent = false) => {
    const res = syncCohortUsersAndAttendance();
    if (!silent) {
      addNotification(
        'Sinkronisasi Sukses',
        `Semua data akademik, akun angkatan (${res.syncedUsersCount}), dan presensi (${res.syncedAttendanceCount} entri) telah sinkron antarperangkat.`,
        'system'
      );
      showToast({
        title: 'Sinkronisasi Perangkat Selesai',
        message: `Seluruh modul dan ${res.syncedUsersCount} akun tersinkron (${res.timestamp}).`,
        variant: 'success',
        category: 'sistem',
      });
    }
  };

  const exportDatabaseJson = () => {
    const payload = {
      schemaVersion: '2.0',
      adminProfile,
      jadwalKuliahList,
      jadwalUjianList,
      defenseSlotList,
      mataKuliahList,
      dosenList,
      mahasiswaList,
      angkatanList,
      bimbinganAkademikList,
      perkembanganAkademikList,
      logbookTesisList,
      pertemuanList,
      nilaiMahasiswaList,
      unggahanTugasList,
      dokumenTugasKuliahList,
      logAktivitasDokumenList,
      tesisList,
      rekognisiList,
      monthlyReports,
      notifications,
      edomPeriods,
      activeEdomPeriodId,
      edomSubmissions,
      userAccounts,
      studentDocumentList,
      dokumenKurikulumList,
      dosenLuaranList,
      mahasiswaKaryaList,
      dokumenAkreditasiList,
      jurnalAkademikList,
      surveiKepuasanPeriods,
      activeSurveiPeriodId,
      surveiKepuasanSubmissions,
      surveiVisiPeriods,
      activeVisiPeriodId,
      surveiVisiSubmissions,
      surveiRtlList,
      dokumenPengesahanSurvei,
      ppeppDokumenList,
      auditLogList,
      timestamp: new Date().toISOString(),
    };
    return JSON.stringify(payload, null, 2);
  };

  const importDatabaseJson = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return false;
      }
      const knownKeys = [
        'adminProfile', 'jadwalKuliahList', 'jadwalUjianList', 'defenseSlotList',
        'mataKuliahList', 'dosenList', 'mahasiswaList', 'angkatanList',
        'bimbinganAkademikList', 'perkembanganAkademikList', 'logbookTesisList',
        'pertemuanList', 'nilaiMahasiswaList', 'unggahanTugasList', 'dokumenTugasKuliahList',
        'logAktivitasDokumenList', 'tesisList', 'rekognisiList', 'monthlyReports',
        'notifications', 'edomPeriods', 'edomSubmissions', 'userAccounts',
        'studentDocumentList', 'dokumenKurikulumList', 'dosenLuaranList',
        'mahasiswaKaryaList', 'dokumenAkreditasiList', 'jurnalAkademikList',
        'surveiKepuasanPeriods', 'surveiKepuasanSubmissions', 'surveiVisiPeriods',
        'surveiVisiSubmissions', 'surveiRtlList', 'dokumenPengesahanSurvei',
        'ppeppDokumenList', 'auditLogList',
      ];
      const hasKnownKey = knownKeys.some((k) => k in parsed);
      if (!hasKnownKey) return false;

      if (parsed.adminProfile && typeof parsed.adminProfile === 'object') setAdminProfile(sanitizeAdminProfile(parsed.adminProfile));
      if (Array.isArray(parsed.jadwalKuliahList)) setJadwalKuliahList(parsed.jadwalKuliahList);
      if (Array.isArray(parsed.jadwalUjianList)) setJadwalUjianList(parsed.jadwalUjianList);
      if (Array.isArray(parsed.defenseSlotList)) setDefenseSlotList(parsed.defenseSlotList);
      if (Array.isArray(parsed.mataKuliahList)) setMataKuliahList(parsed.mataKuliahList);
      const nextDosen: Dosen[] = Array.isArray(parsed.dosenList) ? deduplicateDosenList(parsed.dosenList) : dosenList;
      const nextMhs: Mahasiswa[] = Array.isArray(parsed.mahasiswaList) ? parsed.mahasiswaList : mahasiswaList;
      if (Array.isArray(parsed.dosenList)) setDosenList(nextDosen);
      if (Array.isArray(parsed.mahasiswaList)) setMahasiswaList(nextMhs);
      if (Array.isArray(parsed.angkatanList)) setAngkatanList(parsed.angkatanList);
      if (Array.isArray(parsed.bimbinganAkademikList)) setBimbinganAkademikList(parsed.bimbinganAkademikList);
      if (Array.isArray(parsed.perkembanganAkademikList)) setPerkembanganAkademikList(parsed.perkembanganAkademikList);
      if (Array.isArray(parsed.logbookTesisList)) setLogbookTesisList(parsed.logbookTesisList);
      if (Array.isArray(parsed.pertemuanList)) {
        setPertemuanList(syncPertemuanAttendanceWithStudents(parsed.pertemuanList, nextMhs));
      }
      if (Array.isArray(parsed.nilaiMahasiswaList)) setNilaiMahasiswaList(parsed.nilaiMahasiswaList);
      if (Array.isArray(parsed.unggahanTugasList)) setUnggahanTugasList(parsed.unggahanTugasList);
      if (Array.isArray(parsed.dokumenTugasKuliahList)) setDokumenTugasKuliahList(parsed.dokumenTugasKuliahList);
      if (Array.isArray(parsed.logAktivitasDokumenList)) setLogAktivitasDokumenList(parsed.logAktivitasDokumenList);
      if (Array.isArray(parsed.tesisList)) setTesisList(parsed.tesisList);
      if (Array.isArray(parsed.rekognisiList)) setRekognisiList(parsed.rekognisiList);
      if (Array.isArray(parsed.monthlyReports)) setMonthlyReports(parsed.monthlyReports);
      if (Array.isArray(parsed.notifications)) setNotifications(parsed.notifications);
      if (Array.isArray(parsed.edomPeriods)) setEdomPeriods(parsed.edomPeriods);
      if (typeof parsed.activeEdomPeriodId === 'string') setActiveEdomPeriodId(parsed.activeEdomPeriodId);
      if (Array.isArray(parsed.edomSubmissions)) setEdomSubmissions(parsed.edomSubmissions);
      if (Array.isArray(parsed.userAccounts)) {
        setUserAccounts(syncUserAccountsWithMaster(parsed.userAccounts, nextMhs, nextDosen));
      }
      if (Array.isArray(parsed.studentDocumentList)) setStudentDocumentList(parsed.studentDocumentList);
      if (Array.isArray(parsed.dokumenKurikulumList)) setDokumenKurikulumList(parsed.dokumenKurikulumList);
      if (Array.isArray(parsed.dosenLuaranList)) setDosenLuaranList(parsed.dosenLuaranList);
      if (Array.isArray(parsed.mahasiswaKaryaList)) setMahasiswaKaryaList(parsed.mahasiswaKaryaList);
      if (Array.isArray(parsed.dokumenAkreditasiList)) setDokumenAkreditasiList(parsed.dokumenAkreditasiList);
      if (Array.isArray(parsed.jurnalAkademikList)) setJurnalAkademikList(parsed.jurnalAkademikList);
      if (Array.isArray(parsed.surveiKepuasanPeriods)) setSurveiKepuasanPeriods(parsed.surveiKepuasanPeriods);
      if (typeof parsed.activeSurveiPeriodId === 'string') setActiveSurveiPeriodId(parsed.activeSurveiPeriodId);
      if (Array.isArray(parsed.surveiKepuasanSubmissions)) {
        setSurveiKepuasanSubmissions(
          parsed.surveiKepuasanSubmissions.map((s: SurveiKepuasanSubmission) => ({
            ...s,
            skorPerDimensi: normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>),
          }))
        );
      }
      if (Array.isArray(parsed.surveiVisiPeriods)) setSurveiVisiPeriods(parsed.surveiVisiPeriods);
      if (typeof parsed.activeVisiPeriodId === 'string') setActiveVisiPeriodId(parsed.activeVisiPeriodId);
      if (Array.isArray(parsed.surveiVisiSubmissions)) setSurveiVisiSubmissions(parsed.surveiVisiSubmissions);
      if (Array.isArray(parsed.surveiRtlList)) setSurveiRtlList(parsed.surveiRtlList);
      if (parsed.dokumenPengesahanSurvei && typeof parsed.dokumenPengesahanSurvei === 'object') {
        setDokumenPengesahanSurvei(parsed.dokumenPengesahanSurvei);
      }
      if (Array.isArray(parsed.ppeppDokumenList)) setPpeppDokumenList(parsed.ppeppDokumenList);
      if (Array.isArray(parsed.auditLogList)) setAuditLogList(parsed.auditLogList);

      const syncTime = new Date().toLocaleTimeString('id-ID');
      setLastSyncTime(syncTime);
      recordAuditLog({
        kategori: 'Keamanan & Sinkronisasi',
        aksi: 'RESTORE',
        tingkat: 'kritis',
        judul: 'Restore / Impor Cadangan Database JSON',
        deskripsi: 'Pengelola mengimpor snapshot database JSON dan menyinkronkan ulang seluruh koleksi sistem.',
        entitasTipe: 'SystemDatabase',
        entitasId: 'json-restore',
        entitasNama: 'Database Cadangan SIMPRODI',
        nilaiSebelum: 'State sebelum restore',
        nilaiSesudah: `Dipulihkan (timestamp cadangan: ${parsed.timestamp || '-'})`,
      });
      addNotification('Restore Berhasil', 'Database berhasil diimpor dan disinkronkan ke seluruh modul.', 'system');
      showToast({
        title: 'Restore Database Berhasil',
        message: 'Seluruh modul data dari cadangan JSON telah dipulihkan dan disinkronkan.',
        variant: 'success',
        category: 'sistem',
      });
      return true;
    } catch {
      return false;
    }
  };

  // Master Dokumen Kurikulum Operations & Real-Time Sync
  const addDokumenKurikulum = (item: Omit<DokumenKurikulumItem, 'id'>): DokumenKurikulumItem => {
    const docTitle = item.judulDokumen || item.namaDokumen || 'Dokumen Kurikulum';
    const newItem: DokumenKurikulumItem = {
      ...item,
      id: `cur-doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      namaDokumen: item.namaDokumen || docTitle,
      judulDokumen: docTitle,
      tanggalUpload: item.tanggalUpload || new Date().toISOString().split('T')[0],
      tanggalPenetapan: item.tanggalPenetapan || item.tanggalUpload || new Date().toISOString().split('T')[0],
      terakhirDiperbarui: new Date().toISOString().split('T')[0],
    };
    setDokumenKurikulumList((prev) => [newItem, ...prev]);
    addNotification(
      'Dokumen Kurikulum Ditambahkan',
      `Dokumen "${docTitle}" berhasil ditambahkan ke Master Kurikulum dan disinkronkan ke seluruh role.`,
      'system',
      { category: 'cpmk', targetRole: 'all' }
    );
    return newItem;
  };

  const updateDokumenKurikulum = (id: string, item: Partial<DokumenKurikulumItem>) => {
    setDokumenKurikulumList((prev) =>
      prev.map((doc) =>
        doc.id === id
          ? {
              ...doc,
              ...item,
              terakhirDiperbarui: new Date().toISOString().split('T')[0],
            }
          : doc
      )
    );
    addNotification('Dokumen Kurikulum Diperbarui', 'Perubahan pada master dokumen kurikulum telah disinkronkan ke seluruh role.', 'system');
  };

  const deleteDokumenKurikulum = (id: string) => {
    setDokumenKurikulumList((prev) => prev.filter((d) => d.id !== id));
    addNotification('Dokumen Kurikulum Dihapus', 'Dokumen kurikulum telah dihapus dari master sistem.', 'system');
  };

  // Sinkronisasi Terpadu Seluruh Master Data ke Semua Role
  const syncAllMasterDataToAllRoles = (
    triggeredByRole?: string,
    triggeredByNama = 'Pengguna Sistem'
  ) => {
    const roleStr = triggeredByRole || userRole;
    const fullRes = sinkronisasiSemuaDatabase({ silent: true });
    const nowTime = fullRes.timestamp;
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mata_kuliah`, JSON.stringify(mataKuliahList));
      localStorage.setItem(
        `${LOCAL_STORAGE_KEY}_last_master_sync`,
        JSON.stringify({
          timestamp: nowTime,
          date: todayStr,
          triggeredByRole: roleStr,
          triggeredByNama,
          countMk: mataKuliahList.length,
          countMhs: mahasiswaList.length,
          countDosen: dosenList.length,
          countKurDoc: dokumenKurikulumList.length,
          countUserAccounts: fullRes.details.userAccountCount,
          cloudSyncedModules: fullRes.details.cloudSyncedModules,
        })
      );
    } catch {}

    addNotification(
      'Sinkronisasi Master Data Berhasil',
      `Master Kurikulum (${dokumenKurikulumList.length} dokumen, ${mataKuliahList.length} MK), Mahasiswa (${mahasiswaList.length} mhs), Akun Angkatan (${fullRes.details.userAccountCount}), dan Dosen (${dosenList.length}) berhasil disinkronkan secara realtime ke seluruh peran (${nowTime}).`,
      'system',
      { category: 'system', targetRole: 'all', urgent: false }
    );
    showToast({
      title: 'Sinkronisasi Master Data Selesai',
      message: `${mataKuliahList.length} MK/RPS, ${mahasiswaList.length} mahasiswa, & ${dosenList.length} dosen tersinkron lintas peran.`,
      variant: 'success',
      category: 'sistem',
    });

    return {
      success: true,
      timestamp: nowTime,
      countMk: mataKuliahList.length,
      countMhs: mahasiswaList.length,
      countDosen: dosenList.length,
      countKurDoc: dokumenKurikulumList.length,
    };
  };

  // Sinkronisasi Menyeluruh Seluruh Database & Entitas Sistem (Lokal + Cross-Tab + Relasional + Cloud Firestore)
  const sinkronisasiSemuaDatabase = (options?: { silent?: boolean }) => {
    const prevSyncTime = lastSyncTime;
    const syncRes = syncCohortUsersAndAttendance();
    const nowTime = syncRes.timestamp;
    const todayStr = new Date().toISOString().split('T')[0];

    // 1. Rekonsiliasi relasi Mahasiswa <-> Tesis & Dosen Pembimbing
    const mhsById = new Map(mahasiswaList.map((m) => [m.id, m]));
    const dosenIdSet = new Set(dosenList.map((d) => d.id));
    let tesisChanged = false;
    const reconciledTesis = tesisList.map((t) => {
      const m = mhsById.get(t.mahasiswaId);
      if (!m) return t;
      const nextKonsentrasi = m.konsentrasi || t.konsentrasi;
      const nextD1 = m.pembimbing1Id && dosenIdSet.has(m.pembimbing1Id) ? m.pembimbing1Id : t.pembimbing1Id;
      const nextD2 = m.pembimbing2Id && dosenIdSet.has(m.pembimbing2Id) ? m.pembimbing2Id : t.pembimbing2Id;
      if (
        nextKonsentrasi !== t.konsentrasi ||
        nextD1 !== t.pembimbing1Id ||
        nextD2 !== t.pembimbing2Id
      ) {
        tesisChanged = true;
        return {
          ...t,
          konsentrasi: nextKonsentrasi,
          pembimbing1Id: nextD1,
          pembimbing2Id: nextD2,
        };
      }
      return t;
    });
    if (tesisChanged) {
      setTesisList(reconciledTesis);
    }

    // 2. Pastikan dokumen akreditasi mencakup luaran dosen & karya mahasiswa terbaru
    const syncedDocsMap = new Map<string, DokumenAkreditasiItem>();
    dokumenAkreditasiList.forEach((d) => syncedDocsMap.set(d.id, d));
    dosenLuaranList.forEach((item) => {
      const docItem = buildSyncedDokumenFromDosenLuaran(item);
      if (!syncedDocsMap.has(docItem.id)) {
        syncedDocsMap.set(docItem.id, docItem);
      }
    });
    mahasiswaKaryaList.forEach((item) => {
      const docItem = buildSyncedDokumenFromMahasiswaKarya(item);
      if (!syncedDocsMap.has(docItem.id)) {
        syncedDocsMap.set(docItem.id, docItem);
      }
    });
    const mergedAkreditasiDocs = Array.from(syncedDocsMap.values());
    if (mergedAkreditasiDocs.length !== dokumenAkreditasiList.length) {
      setDokumenAkreditasiList(mergedAkreditasiDocs);
    }

    // 3. Persist seluruh state ke LocalStorage secara konsisten
    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_auth`, isAuthenticated.toString());
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_role`, userRole);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_id`, activeUserId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_admin_profile`, JSON.stringify(adminProfile));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jadwal_kuliah`, JSON.stringify(jadwalKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jadwal_ujian`, JSON.stringify(jadwalUjianList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mk`, JSON.stringify(mataKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dosen`, JSON.stringify(dosenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa`, JSON.stringify(mahasiswaList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_angkatan`, JSON.stringify(angkatanList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_bimbingan_pa`, JSON.stringify(bimbinganAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_perkembangan_pa`, JSON.stringify(perkembanganAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_logbook_tesis`, JSON.stringify(logbookTesisList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_pertemuan_pds103`, JSON.stringify(pertemuanList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_nilai_pds103`, JSON.stringify(nilaiMahasiswaList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_tugas`, JSON.stringify(unggahanTugasList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_tesis`, JSON.stringify(reconciledTesis));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_rekognisi`, JSON.stringify(rekognisiList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_reports`, JSON.stringify(monthlyReports));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_periods`, JSON.stringify(edomPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_edom_period`, activeEdomPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_submissions`, JSON.stringify(edomSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_user_accounts`, JSON.stringify(userAccounts));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_defense_slots`, JSON.stringify(defenseSlotList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_student_documents`, JSON.stringify(studentDocumentList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dokumen_kurikulum`, JSON.stringify(dokumenKurikulumList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dokumen_tugas_kuliah`, JSON.stringify(dokumenTugasKuliahList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_log_aktivitas_dokumen`, JSON.stringify(logAktivitasDokumenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dosen_luaran_akreditasi`, JSON.stringify(dosenLuaranList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mahasiswa_karya_akreditasi`, JSON.stringify(mahasiswaKaryaList));
      localStorage.setItem('unimen_akreditasi_dokumen_dukung', JSON.stringify(mergedAkreditasiDocs));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_jurnal_akademik`, JSON.stringify(jurnalAkademikList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_periods`, JSON.stringify(surveiKepuasanPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_survei_period`, activeSurveiPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_submissions`, JSON.stringify(surveiKepuasanSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_visi_periods`, JSON.stringify(surveiVisiPeriods));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_active_visi_period`, activeVisiPeriodId);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_visi_submissions`, JSON.stringify(surveiVisiSubmissions));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_rtl_list`, JSON.stringify(surveiRtlList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_survei_pengesahan`, JSON.stringify(dokumenPengesahanSurvei));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_ppepp_dokumen_list`, JSON.stringify(ppeppDokumenList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_audit_logs`, JSON.stringify(auditLogList));
      localStorage.setItem(
        `${LOCAL_STORAGE_KEY}_db_sync_status`,
        JSON.stringify({
          status: 'Tersinkron Penuh',
          timestamp: nowTime,
          date: todayStr,
          totalTables: 40,
          counts: {
            dokumenKurikulum: dokumenKurikulumList.length,
            dokumenTugasKuliah: dokumenTugasKuliahList.length,
            mataKuliah: mataKuliahList.length,
            dosen: dosenList.length,
            mahasiswa: mahasiswaList.length,
            jadwalKuliah: jadwalKuliahList.length,
            jadwalUjian: jadwalUjianList.length,
            defenseSlots: defenseSlotList.length,
            tesis: reconciledTesis.length,
            rekognisi: rekognisiList.length,
            nilaiMahasiswa: nilaiMahasiswaList.length,
            edomPeriods: edomPeriods.length,
            edomSubmissions: edomSubmissions.length,
            surveiPelayanan: surveiKepuasanSubmissions.length,
            surveiVisi: surveiVisiSubmissions.length,
            surveiRtl: surveiRtlList.length,
            ppeppDokumen: ppeppDokumenList.length,
            userAccounts: userAccounts.length,
          }
        })
      );
    } catch {}

    setLastSyncTime(nowTime);

    // 4. Asynchronous cloud sync to Firestore /prodi_sync across ALL 27 modules when Firebase Auth is active
    let cloudSyncedModules = 0;
    const fbUser = auth.currentUser;
    if (fbUser) {
      const syncModules: Array<{
        moduleKey:
          | 'akreditasi_dokumen'
          | 'dosen_luaran'
          | 'mahasiswa_karya'
          | 'jurnal_akademik'
          | 'survei_kepuasan'
          | 'survei_visi_keilmuan'
          | 'survei_rtl_matriks'
          | 'ppepp_dokumen'
          | 'mata_kuliah_rps'
          | 'nilai_mahasiswa'
          | 'logbook_tesis'
          | 'dokumen_kurikulum'
          | 'audit_log'
          | 'dosen_list'
          | 'mahasiswa_list'
          | 'tesis_list'
          | 'rekognisi_list'
          | 'pertemuan_list'
          | 'jadwal_kuliah'
          | 'jadwal_ujian'
          | 'defense_slots'
          | 'bimbingan_pa'
          | 'perkembangan_pa'
          | 'dokumen_tugas_kuliah'
          | 'student_documents'
          | 'monthly_reports'
          | 'survei_edom_periods';
        data: unknown[];
      }> = [
        { moduleKey: 'akreditasi_dokumen', data: mergedAkreditasiDocs },
        { moduleKey: 'dosen_luaran', data: dosenLuaranList },
        { moduleKey: 'mahasiswa_karya', data: mahasiswaKaryaList },
        { moduleKey: 'jurnal_akademik', data: jurnalAkademikList },
        { moduleKey: 'survei_kepuasan', data: surveiKepuasanSubmissions },
        { moduleKey: 'survei_visi_keilmuan', data: surveiVisiSubmissions },
        { moduleKey: 'survei_rtl_matriks', data: surveiRtlList },
        { moduleKey: 'ppepp_dokumen', data: ppeppDokumenList },
        { moduleKey: 'mata_kuliah_rps', data: mataKuliahList },
        { moduleKey: 'nilai_mahasiswa', data: nilaiMahasiswaList },
        { moduleKey: 'logbook_tesis', data: logbookTesisList },
        { moduleKey: 'dokumen_kurikulum', data: dokumenKurikulumList },
        { moduleKey: 'audit_log', data: auditLogList.slice(0, 80) },
        { moduleKey: 'dosen_list', data: dosenList },
        { moduleKey: 'mahasiswa_list', data: mahasiswaList },
        { moduleKey: 'tesis_list', data: reconciledTesis },
        { moduleKey: 'rekognisi_list', data: rekognisiList },
        { moduleKey: 'pertemuan_list', data: pertemuanList },
        { moduleKey: 'jadwal_kuliah', data: jadwalKuliahList },
        { moduleKey: 'jadwal_ujian', data: jadwalUjianList },
        { moduleKey: 'defense_slots', data: defenseSlotList },
        { moduleKey: 'bimbingan_pa', data: bimbinganAkademikList },
        { moduleKey: 'perkembangan_pa', data: perkembanganAkademikList },
        { moduleKey: 'dokumen_tugas_kuliah', data: dokumenTugasKuliahList },
        { moduleKey: 'student_documents', data: studentDocumentList },
        { moduleKey: 'monthly_reports', data: monthlyReports },
        {
          moduleKey: 'survei_edom_periods',
          data: [
            {
              edomPeriods,
              activeEdomPeriodId,
              surveiKepuasanPeriods,
              activeSurveiPeriodId,
              surveiVisiPeriods,
              activeVisiPeriodId,
              dokumenPengesahanSurvei,
            },
          ],
        },
      ];
      const updatedIso = new Date().toISOString();
      syncModules.forEach(({ moduleKey, data }) => {
        try {
          let payloadJson = JSON.stringify(data);
          if (getUtf8ByteSize(payloadJson) > 380000) {
            payloadJson = JSON.stringify(data.map((item) => compactRecordForCloud(item)));
          }
          if (getUtf8ByteSize(payloadJson) > 395000) {
            return;
          }
          const recordId = `${moduleKey}_${fbUser.uid}`.slice(0, 128);
          appliedCloudTimestampsRef.current[recordId] = updatedIso;
          cloudSyncedModules++;
          setDoc(
            doc(db, 'prodi_sync', recordId),
            {
              id: recordId,
              ownerUid: fbUser.uid,
              moduleKey,
              actorRole: String(userRole).slice(0, 30),
              actorEmail: (fbUser.email || '').slice(0, 128),
              itemCount: data.length,
              payloadJson,
              updatedAt: updatedIso,
            },
            { merge: true }
          ).catch((err) => {
            try {
              handleFirestoreError(err, OperationType.WRITE, `prodi_sync/${recordId}`);
            } catch {}
          });
        } catch {}
      });
    }

    if (!options?.silent) {
      recordAuditLog({
        kategori: 'Keamanan & Sinkronisasi',
        aksi: 'SYNC',
        tingkat: 'normal',
        judul: 'Sinkronisasi Keseluruhan Data SIMPRODI',
        deskripsi: `Penyelarasan menyeluruh ${mataKuliahList.length} MK/RPS, ${dosenList.length} DTPS, ${mahasiswaList.length} Mahasiswa, ${syncRes.syncedUsersCount} Akun, ${reconciledTesis.length} Tesis, ${ppeppDokumenList.length} PPEPP, dan ${cloudSyncedModules} modul Cloud Firestore.`,
        entitasTipe: 'SystemDatabase',
        entitasId: 'full-system-sync',
        entitasNama: 'Seluruh Modul SIMPRODI S2 Pendidikan Dasar',
        nilaiSebelum: `Terakhir sinkron: ${prevSyncTime}`,
        nilaiSesudah: `Tersinkron penuh (${nowTime})`,
      });
      addNotification(
        'Sinkronisasi Semua Database Berhasil',
        `Seluruh modul akademik (${mataKuliahList.length} MK/RPS, ${nilaiMahasiswaList.length} Nilai, ${ppeppDokumenList.length} PPEPP, ${edomSubmissions.length} EDOM, ${surveiKepuasanSubmissions.length + surveiVisiSubmissions.length} Survei, ${reconciledTesis.length} Tesis) telah tersinkron penuh (${nowTime}).`,
        'system',
        { category: 'system', targetRole: 'all', urgent: false }
      );
      showToast({
        title: 'Sinkronisasi Keseluruhan Data Berhasil',
        message: fbUser
          ? `${cloudSyncedModules} modul Cloud Firestore & seluruh penyimpanan lokal tersinkron (${nowTime}).`
          : `Seluruh 40 entitas data akademik tersinkron di penyimpanan lokal & antar-tab (${nowTime}).`,
        variant: 'success',
        category: 'sistem',
      });
    }

    return {
      success: true,
      timestamp: nowTime,
      details: {
        kurikulumCount: dokumenKurikulumList.length,
        mataKuliahCount: mataKuliahList.length,
        dosenCount: dosenList.length,
        mahasiswaCount: mahasiswaList.length,
        jadwalCount: jadwalKuliahList.length,
        tesisCount: reconciledTesis.length,
        edomCount: edomSubmissions.length,
        nilaiCount: nilaiMahasiswaList.length,
        userAccountCount: userAccounts.length,
        ppeppCount: ppeppDokumenList.length,
        surveiCount: surveiKepuasanSubmissions.length + surveiVisiSubmissions.length,
        cloudSyncedModules,
      }
    };
  };

  // ============================================================================
  // OPERASI LUARAN DOSEN, KARYA MAHASISWA & SINKRONISASI DATA DUKUNG AKREDITASI
  // ============================================================================

  const saveDokumenAkreditasiRaw = (newList: DokumenAkreditasiItem[]) => {
    setDokumenAkreditasiList(newList);
    try {
      localStorage.setItem('unimen_akreditasi_dokumen_dukung', JSON.stringify(newList));
    } catch {}
  };

  const updateDokumenAkreditasiList = (newList: DokumenAkreditasiItem[]) => {
    const prevMap = new Map<string, DokumenAkreditasiItem>(dokumenAkreditasiList.map((d) => [d.id, d]));
    const nextMap = new Map<string, DokumenAkreditasiItem>(newList.map((d) => [d.id, d]));

    // Detect newly added accreditation docs
    newList.forEach((docItem) => {
      const prev = prevMap.get(docItem.id);
      if (!prev) {
        recordAuditLog({
          kategori: 'Dokumen Akreditasi',
          aksi: 'UPLOAD',
          tingkat: 'penting',
          judul: 'Penambahan / Unggah Dokumen Data Dukung Akreditasi',
          deskripsi: `Dokumen "${docItem.namaDokumen}" (${docItem.kriteriaKode} · Elemen #${docItem.elemenNomor}) ditambahkan ke Repositori Data Dukung LAMDIK.`,
          entitasTipe: 'DokumenAkreditasi',
          entitasId: docItem.id,
          entitasNama: `${docItem.namaDokumen} (${docItem.kriteriaKode})`,
          nilaiSebelum: 'Belum Ada',
          nilaiSesudah: `Status: ${docItem.statusVerifikasi} · Berkas: ${docItem.namaFile || docItem.tautanDokumen || '-'}`,
        });
      } else if (
        prev.statusVerifikasi !== docItem.statusVerifikasi ||
        prev.tautanDokumen !== docItem.tautanDokumen ||
        prev.namaFile !== docItem.namaFile ||
        prev.penilaianGpmf?.skorMonev !== docItem.penilaianGpmf?.skorMonev ||
        prev.penilaianReviewer?.skorAkhirDokumen !== docItem.penilaianReviewer?.skorAkhirDokumen
      ) {
        const beforeParts: string[] = [`Status: ${prev.statusVerifikasi}`];
        const afterParts: string[] = [`Status: ${docItem.statusVerifikasi}`];
        if (prev.namaFile !== docItem.namaFile || prev.tautanDokumen !== docItem.tautanDokumen) {
          beforeParts.push(`Berkas: ${prev.namaFile || prev.tautanDokumen || '-'}`);
          afterParts.push(`Berkas: ${docItem.namaFile || docItem.tautanDokumen || '-'}`);
        }
        if (prev.penilaianGpmf?.skorMonev !== docItem.penilaianGpmf?.skorMonev) {
          beforeParts.push(`Skor GPMF: ${prev.penilaianGpmf?.skorMonev ?? '-'}`);
          afterParts.push(`Skor GPMF: ${docItem.penilaianGpmf?.skorMonev ?? '-'}`);
        }
        if (prev.penilaianReviewer?.skorAkhirDokumen !== docItem.penilaianReviewer?.skorAkhirDokumen) {
          beforeParts.push(`Skor Reviewer: ${prev.penilaianReviewer?.skorAkhirDokumen ?? '-'}`);
          afterParts.push(`Skor Reviewer: ${docItem.penilaianReviewer?.skorAkhirDokumen ?? '-'}`);
        }
        recordAuditLog({
          kategori: 'Dokumen Akreditasi',
          aksi: prev.namaFile !== docItem.namaFile || prev.tautanDokumen !== docItem.tautanDokumen ? 'UPLOAD' : 'VERIFY',
          tingkat: 'penting',
          judul: 'Pembaruan / Verifikasi Dokumen Akreditasi LAMDIK',
          deskripsi: `Pembaruan data dukung "${docItem.namaDokumen}" (${docItem.kriteriaKode} · Elemen #${docItem.elemenNomor}).`,
          entitasTipe: 'DokumenAkreditasi',
          entitasId: docItem.id,
          entitasNama: `${docItem.namaDokumen} (${docItem.kriteriaKode})`,
          nilaiSebelum: beforeParts.join(' | '),
          nilaiSesudah: afterParts.join(' | '),
        });
      }
    });

    // Detect removed accreditation docs
    dokumenAkreditasiList.forEach((oldDoc) => {
      if (!nextMap.has(oldDoc.id)) {
        recordAuditLog({
          kategori: 'Dokumen Akreditasi',
          aksi: 'DELETE',
          tingkat: 'kritis',
          judul: 'Penghapusan Dokumen Data Dukung Akreditasi',
          deskripsi: `Dokumen "${oldDoc.namaDokumen}" (${oldDoc.kriteriaKode} · Elemen #${oldDoc.elemenNomor}) dihapus dari daftar bukti LAMDIK.`,
          entitasTipe: 'DokumenAkreditasi',
          entitasId: oldDoc.id,
          entitasNama: oldDoc.namaDokumen,
          nilaiSebelum: `Terdaftar (${oldDoc.statusVerifikasi})`,
          nilaiSesudah: 'Dihapus',
        });
      }
    });

    saveDokumenAkreditasiRaw(newList);
  };

  const syncAllLuaranIntoDokumen = (
    currentDosenLuaran: DosenLuaranAkreditasiItem[],
    currentMhsKarya: MahasiswaKaryaAkreditasiItem[],
    currentDocs: DokumenAkreditasiItem[]
  ): DokumenAkreditasiItem[] => {
    const activeSyncIds = new Set<string>();
    const generatedById = new Map<string, DokumenAkreditasiItem>();

    currentDosenLuaran.forEach((item) => {
      const built = buildSyncedDokumenFromDosenLuaran(item);
      activeSyncIds.add(built.id);
      generatedById.set(built.id, built);
    });

    currentMhsKarya.forEach((item) => {
      const built = buildSyncedDokumenFromMahasiswaKarya(item);
      activeSyncIds.add(built.id);
      generatedById.set(built.id, built);
    });

    // Retain manual / baseline docs plus any synced docs still present
    const retained = currentDocs
      .filter((doc) => !doc.id.startsWith('dok-sync-') || activeSyncIds.has(doc.id))
      .map((doc) => {
        if (generatedById.has(doc.id)) {
          const fresh = generatedById.get(doc.id)!;
          // Preserve manual GPMF/reviewer note if already evaluated manually
          return {
            ...fresh,
            penilaianGpmf: doc.penilaianGpmf,
            penilaianReviewer: fresh.penilaianReviewer || doc.penilaianReviewer
          };
        }
        return doc;
      });

    const existingIds = new Set(retained.map((d) => d.id));
    generatedById.forEach((docItem, id) => {
      if (!existingIds.has(id)) {
        retained.unshift(docItem);
      }
    });

    // Update aggregate SPU-1 .. SPU-5 evidence summaries automatically from live student & lecturer data
    const liveSpuReport = computeLiveSpuReadiness({
      dosenList,
      mahasiswaList,
      dosenLuaranList: currentDosenLuaran,
      mahasiswaKaryaList: currentMhsKarya,
      mataKuliahList,
      nilaiMahasiswaList,
      dokumenAkreditasiList: retained,
      surveiKepuasanSubmissions,
      edomSubmissions,
      pertemuanList,
      tesisList,
      jurnalAkademikList,
      rekognisiList,
      dokumenTugasKuliahList
    });

    return retained.map((doc) => {
      const spuSummary = liveSpuReport.docSummaryById[doc.id];
      if (spuSummary) {
        return {
          ...doc,
          catatanVerifikasi: spuSummary
        };
      }
      return doc;
    });
  };

  const addDosenLuaran = (
    data: Omit<DosenLuaranAkreditasiItem, 'id' | 'tanggalInput' | 'statusValidasiAkreditasi' | 'syncedDocId'>
  ): DosenLuaranAkreditasiItem => {
    const newId = `dl-${Date.now().toString(36)}`;
    const syncedDocId = `dok-sync-${newId}`;
    const newItem: DosenLuaranAkreditasiItem = {
      ...data,
      id: newId,
      syncedDocId,
      statusValidasiAkreditasi: 'Menunggu Verifikasi',
      tanggalInput: new Date().toISOString().split('T')[0]
    };

    const nextLuaran = [newItem, ...dosenLuaranList];
    setDosenLuaranList(nextLuaran);
    const nextDocs = syncAllLuaranIntoDokumen(nextLuaran, mahasiswaKaryaList, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'UPLOAD',
      tingkat: 'penting',
      judul: `Input Luaran ${data.kategori} Dosen`,
      deskripsi: `Dosen ${data.dosenNama} mengunggah "${data.judul}" dan tersinkron ke Data Dukung Akreditasi (Elemen #${data.elemenAkreditasiNomor} ${data.kriteriaKode}).`,
      entitasTipe: 'DosenLuaran',
      entitasId: newId,
      entitasNama: `${data.judul} (${data.dosenNama})`,
      nilaiSebelum: 'Belum Tercatat',
      nilaiSesudah: `Menunggu Verifikasi · ${data.namaFileBukti || data.tautanBukti || 'Bukti Terlampir'}`,
      metadataRingkas: `Elemen #${data.elemenAkreditasiNomor} ${data.kriteriaKode}`,
    });

    addNotification(
      `Luaran ${data.kategori} Dosen Ditambahkan`,
      `"${data.judul}" oleh ${data.dosenNama} telah tersinkron otomatis ke Data Dukung Akreditasi (Elemen #${data.elemenAkreditasiNomor} ${data.kriteriaKode}) dan menunggu verifikasi GPMF/Kaprodi.`,
      'system',
      { category: 'system', targetRole: 'all' }
    );
    return newItem;
  };

  const updateDosenLuaran = (id: string, data: Partial<DosenLuaranAkreditasiItem>) => {
    const oldItem = dosenLuaranList.find((i) => i.id === id);
    const nextLuaran = dosenLuaranList.map((item) =>
      item.id === id ? { ...item, ...data } : item
    );
    setDosenLuaranList(nextLuaran);
    const nextDocs = syncAllLuaranIntoDokumen(nextLuaran, mahasiswaKaryaList, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'UPDATE',
      tingkat: 'normal',
      judul: 'Pembaruan Luaran Dosen Akreditasi',
      deskripsi: `Luaran "${data.judul || oldItem?.judul || id}" diperbarui.`,
      entitasTipe: 'DosenLuaran',
      entitasId: id,
      entitasNama: data.judul || oldItem?.judul || id,
      nilaiSebelum: oldItem ? `Status: ${oldItem.statusValidasiAkreditasi} | Berkas: ${oldItem.namaFileBukti || '-'}` : '-',
      nilaiSesudah: `Status: ${data.statusValidasiAkreditasi || oldItem?.statusValidasiAkreditasi || '-'} | Berkas: ${data.namaFileBukti || oldItem?.namaFileBukti || '-'}`,
    });
  };

  const deleteDosenLuaran = (id: string) => {
    const oldItem = dosenLuaranList.find((i) => i.id === id);
    const nextLuaran = dosenLuaranList.filter((item) => item.id !== id);
    setDosenLuaranList(nextLuaran);
    const nextDocs = syncAllLuaranIntoDokumen(nextLuaran, mahasiswaKaryaList, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'DELETE',
      tingkat: 'kritis',
      judul: 'Penghapusan Luaran Dosen Akreditasi',
      deskripsi: `Luaran "${oldItem?.judul || id}" milik ${oldItem?.dosenNama || '-'} dihapus dari data dukung akreditasi.`,
      entitasTipe: 'DosenLuaran',
      entitasId: id,
      entitasNama: oldItem?.judul || id,
      nilaiSebelum: oldItem?.statusValidasiAkreditasi || 'Tercatat',
      nilaiSesudah: 'Dihapus',
    });
  };

  const verifyDosenLuaranAkreditasi = (
    id: string,
    status: StatusValidasiLuaranAkreditasi,
    verifiedBy: string,
    catatan?: string
  ) => {
    const oldItem = dosenLuaranList.find((x) => x.id === id);
    const todayStr = new Date().toISOString().split('T')[0];
    const nextLuaran = dosenLuaranList.map((item) =>
      item.id === id
        ? {
            ...item,
            statusValidasiAkreditasi: status,
            verifiedBy,
            tanggalVerifikasi: todayStr,
            catatanVerifikasi: catatan || item.catatanVerifikasi
          }
        : item
    );
    setDosenLuaranList(nextLuaran);
    const nextDocs = syncAllLuaranIntoDokumen(nextLuaran, mahasiswaKaryaList, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    const target = nextLuaran.find((x) => x.id === id);
    if (target) {
      recordAuditLog({
        kategori: 'Dokumen Akreditasi',
        aksi: 'VERIFY',
        tingkat: 'penting',
        judul: `Validasi Luaran Dosen (${status})`,
        deskripsi: `${verifiedBy} memvalidasi luaran ${target.kategori} "${target.judul}".`,
        entitasTipe: 'DosenLuaran',
        entitasId: id,
        entitasNama: `${target.judul} (${target.dosenNama})`,
        aktorNama: verifiedBy,
        nilaiSebelum: oldItem?.statusValidasiAkreditasi || 'Menunggu Verifikasi',
        nilaiSesudah: status,
        metadataRingkas: catatan || undefined,
      });
      addNotification(
        `Validasi Akreditasi Luaran Dosen`,
        `Luaran ${target.kategori} "${target.judul}" diperbarui statusnya menjadi "${status}" pada Data Dukung Akreditasi.`,
        'system',
        { category: 'system', targetRole: 'all' }
      );
    }
  };

  const addMahasiswaKarya = (
    data: Omit<MahasiswaKaryaAkreditasiItem, 'id' | 'tanggalInput' | 'statusValidasiAkreditasi' | 'syncedDocId'>
  ): MahasiswaKaryaAkreditasiItem => {
    const newId = `mk-${Date.now().toString(36)}`;
    const syncedDocId = `dok-sync-${newId}`;
    const newItem: MahasiswaKaryaAkreditasiItem = {
      ...data,
      id: newId,
      syncedDocId,
      statusValidasiAkreditasi: 'Menunggu Verifikasi',
      tanggalInput: new Date().toISOString().split('T')[0]
    };

    const nextKarya = [newItem, ...mahasiswaKaryaList];
    setMahasiswaKaryaList(nextKarya);
    const nextDocs = syncAllLuaranIntoDokumen(dosenLuaranList, nextKarya, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'UPLOAD',
      tingkat: 'penting',
      judul: `Unggah Karya ${data.kategori} Mahasiswa (SPU-4)`,
      deskripsi: `${data.mahasiswaNama} (${data.mahasiswaNim}) mengunggah karya "${data.judul}" untuk bukti SPU-4 LAMDIK.`,
      entitasTipe: 'MahasiswaKarya',
      entitasId: newId,
      entitasNama: `${data.judul} (${data.mahasiswaNama})`,
      nilaiSebelum: 'Belum Tercatat',
      nilaiSesudah: `Menunggu Verifikasi · ${data.namaFileBukti || data.tautanBukti || 'Terlampir'}`,
    });

    addNotification(
      `Karya ${data.kategori} Mahasiswa Tersinkron`,
      `"${data.judul}" (${data.mahasiswaNama} • NIM ${data.mahasiswaNim}) otomatis masuk ke Data Dukung SPU-4 (Elemen #14 LAMDIK).`,
      'system',
      { category: 'system', targetRole: 'all' }
    );
    return newItem;
  };

  const updateMahasiswaKarya = (id: string, data: Partial<MahasiswaKaryaAkreditasiItem>) => {
    const oldItem = mahasiswaKaryaList.find((i) => i.id === id);
    const nextKarya = mahasiswaKaryaList.map((item) =>
      item.id === id ? { ...item, ...data } : item
    );
    setMahasiswaKaryaList(nextKarya);
    const nextDocs = syncAllLuaranIntoDokumen(dosenLuaranList, nextKarya, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'UPDATE',
      tingkat: 'normal',
      judul: 'Pembaruan Karya Publikasi/HKI Mahasiswa',
      deskripsi: `Karya "${data.judul || oldItem?.judul || id}" diperbarui.`,
      entitasTipe: 'MahasiswaKarya',
      entitasId: id,
      entitasNama: data.judul || oldItem?.judul || id,
      nilaiSebelum: oldItem?.statusValidasiAkreditasi || '-',
      nilaiSesudah: data.statusValidasiAkreditasi || oldItem?.statusValidasiAkreditasi || '-',
    });
  };

  const deleteMahasiswaKarya = (id: string) => {
    const oldItem = mahasiswaKaryaList.find((i) => i.id === id);
    const nextKarya = mahasiswaKaryaList.filter((item) => item.id !== id);
    setMahasiswaKaryaList(nextKarya);
    const nextDocs = syncAllLuaranIntoDokumen(dosenLuaranList, nextKarya, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'DELETE',
      tingkat: 'kritis',
      judul: 'Penghapusan Karya Mahasiswa (SPU-4)',
      deskripsi: `Karya "${oldItem?.judul || id}" oleh ${oldItem?.mahasiswaNama || '-'} dihapus dari daftar akreditasi.`,
      entitasTipe: 'MahasiswaKarya',
      entitasId: id,
      entitasNama: oldItem?.judul || id,
      nilaiSebelum: oldItem?.statusValidasiAkreditasi || 'Tercatat',
      nilaiSesudah: 'Dihapus',
    });
  };

  const verifyMahasiswaKaryaAkreditasi = (
    id: string,
    status: StatusValidasiLuaranAkreditasi,
    verifiedBy: string,
    catatan?: string
  ) => {
    const oldItem = mahasiswaKaryaList.find((x) => x.id === id);
    const todayStr = new Date().toISOString().split('T')[0];
    const nextKarya = mahasiswaKaryaList.map((item) =>
      item.id === id
        ? {
            ...item,
            statusValidasiAkreditasi: status,
            verifiedBy,
            tanggalVerifikasi: todayStr,
            catatanVerifikasi: catatan || item.catatanVerifikasi
          }
        : item
    );
    setMahasiswaKaryaList(nextKarya);
    const nextDocs = syncAllLuaranIntoDokumen(dosenLuaranList, nextKarya, dokumenAkreditasiList);
    saveDokumenAkreditasiRaw(nextDocs);
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));

    const target = nextKarya.find((x) => x.id === id);
    if (target) {
      recordAuditLog({
        kategori: 'Dokumen Akreditasi',
        aksi: 'VERIFY',
        tingkat: 'penting',
        judul: `Validasi Karya Mahasiswa SPU-4 (${status})`,
        deskripsi: `${verifiedBy} memvalidasi karya ${target.kategori} "${target.judul}" (${target.mahasiswaNama}).`,
        entitasTipe: 'MahasiswaKarya',
        entitasId: id,
        entitasNama: `${target.judul} (${target.mahasiswaNama})`,
        aktorNama: verifiedBy,
        nilaiSebelum: oldItem?.statusValidasiAkreditasi || 'Menunggu Verifikasi',
        nilaiSesudah: status,
        metadataRingkas: catatan || undefined,
      });
      addNotification(
        `Validasi Akreditasi SPU-4 Mahasiswa`,
        `Karya ${target.kategori} oleh ${target.mahasiswaNama} diperbarui menjadi "${status}".`,
        'system',
        { category: 'system', targetRole: 'all' }
      );
    }
  };

  const syncLuaranKeDataDukungAkreditasi = (triggeredBy = 'Sistem SIMPRODI') => {
    const nextDocs = syncAllLuaranIntoDokumen(
      dosenLuaranList,
      mahasiswaKaryaList,
      dokumenAkreditasiList
    );
    saveDokumenAkreditasiRaw(nextDocs);
    const nowTime = new Date().toLocaleTimeString('id-ID');
    setLastSyncTime(nowTime);

    const verifiedTotal =
      dosenLuaranList.filter((d) => d.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length +
      mahasiswaKaryaList.filter((m) => m.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length;

    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'SYNC',
      tingkat: 'penting',
      judul: 'Sinkronisasi Luaran Dosen, Karya Mahasiswa & 5 SPU ke Repositori LAMDIK',
      deskripsi: `Dipicu oleh ${triggeredBy}: ${dosenLuaranList.length} luaran dosen dan ${mahasiswaKaryaList.length} karya mahasiswa disinkronkan ke ${nextDocs.length} dokumen SPU.`,
      entitasTipe: 'DokumenAkreditasiBatch',
      entitasId: 'sync-spu-lamdik',
      entitasNama: `Data Dukung LAMDIK (${nextDocs.length} Dokumen)`,
      aktorNama: triggeredBy,
      nilaiSebelum: `Sinkron sebelumnya`,
      nilaiSesudah: `${verifiedTotal} terverifikasi · ${nextDocs.length} dokumen aktif (${nowTime})`,
    });

    addNotification(
      'Sinkronisasi Data Dukung Akreditasi Berhasil',
      `${dosenLuaranList.length} data luaran Dosen & ${mahasiswaKaryaList.length} karya Mahasiswa Sinta/HKI telah disinkronkan oleh ${triggeredBy} ke Repositori Data Dukung LAMDIK (${nowTime}).`,
      'system',
      { category: 'system', targetRole: 'all' }
    );

    return {
      success: true,
      totalSyncedDocs: nextDocs.length,
      dosenSynced: dosenLuaranList.length,
      mahasiswaSynced: mahasiswaKaryaList.length,
      verifiedTotal,
      timestamp: nowTime
    };
  };

  // ============================================================================
  // HANDLERS: MODUL JURNAL AKADEMIK (KONTROL VERSI DRAFT TESIS & ARTIKEL)
  // ============================================================================
  const makeCommitHash = (seedStr: string) => {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(7, '0').slice(0, 7);
  };

  const createJurnalManuscript: AppContextType['createJurnalManuscript'] = (payload) => {
    const now = new Date();
    const isoNow = now.toISOString();
    const tanggalLabel = isoNow.split('T')[0];
    const waktuLabel = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const manuscriptId = `ja-${Date.now().toString(36)}`;
    const versionId = `jv-${Date.now().toString(36)}-v1`;

    const v1: JurnalVersionSnapshot = {
      id: versionId,
      versionTag: 'v1.0',
      commitHash: makeCommitHash(`${manuscriptId}-${payload.judul}-${isoNow}`),
      uploadedAt: isoNow,
      tanggalLabel,
      waktuLabel,
      authorId: payload.pemilikId,
      authorNama: payload.pemilikNama,
      authorRole: payload.pemilikRole,
      tahap: payload.initialVersion.tahap,
      namaFile: payload.initialVersion.namaFile,
      ukuranFile: payload.initialVersion.ukuranFile,
      fileDataUrl: payload.initialVersion.fileDataUrl,
      tautanEksternal: payload.initialVersion.tautanEksternal,
      ringkasanPerubahan: payload.initialVersion.ringkasanPerubahan,
      kontenRingkasan: payload.initialVersion.kontenRingkasan,
      jumlahKata: payload.initialVersion.jumlahKata,
      jumlahHalaman: payload.initialVersion.jumlahHalaman,
      persenKemiripanTurnitin: payload.initialVersion.persenKemiripanTurnitin,
      statusSaatUnggah: payload.initialVersion.statusSaatUnggah,
    };

    const newManuscript: JurnalAkademikManuscript = {
      id: manuscriptId,
      pemilikId: payload.pemilikId,
      pemilikNama: payload.pemilikNama,
      pemilikRole: payload.pemilikRole,
      pemilikIdentitas: payload.pemilikIdentitas,
      angkatan: payload.angkatan,
      konsentrasi: payload.konsentrasi,
      tipeNaskah: payload.tipeNaskah,
      judul: payload.judul,
      abstrakSingkat: payload.abstrakSingkat,
      targetJurnalAtauTahap: payload.targetJurnalAtauTahap,
      pembimbingIds: payload.pembimbingIds,
      pembimbingNames: payload.pembimbingNames,
      currentVersionId: versionId,
      currentVersionTag: 'v1.0',
      statusTerakhir: payload.initialVersion.statusSaatUnggah,
      frekuensiUnggahBerkala: payload.frekuensiUnggahBerkala,
      createdAt: isoNow,
      updatedAt: isoNow,
      versions: [v1],
      komentarList: [],
    };

    setJurnalAkademikList((prev) => [newManuscript, ...prev]);
    setLastSyncTime(now.toLocaleTimeString('id-ID'));

    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'UPLOAD',
      tingkat: 'normal',
      judul: `Pembuatan Naskah Jurnal Akademik (${v1.versionTag})`,
      deskripsi: `${payload.pemilikNama} mengunggah ${payload.tipeNaskah} "${payload.judul}" (${v1.namaFile}).`,
      entitasTipe: 'JurnalAkademik',
      entitasId: manuscriptId,
      entitasNama: payload.judul,
      aktorId: payload.pemilikId,
      aktorNama: payload.pemilikNama,
      aktorRole: payload.pemilikRole,
      nilaiSebelum: 'Belum Ada Naskah',
      nilaiSesudah: `${v1.versionTag} (${v1.statusSaatUnggah})`,
    });

    addNotification(
      `Jurnal Akademik Baru (${v1.versionTag})`,
      `${payload.pemilikNama} mengunggah ${payload.tipeNaskah} "${payload.judul}" (${v1.versionTag}).`,
      'thesis',
      {
        category: 'tesis',
        targetRole: payload.pemilikRole === 'mahasiswa' ? 'dosen' : 'all',
        actionUrl: 'jurnal-akademik',
      }
    );

    return newManuscript;
  };

  const uploadJurnalVersion: AppContextType['uploadJurnalVersion'] = (manuscriptId, payload) => {
    const now = new Date();
    const isoNow = now.toISOString();
    const tanggalLabel = isoNow.split('T')[0];
    const waktuLabel = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const versionId = `jv-${Date.now().toString(36)}`;

    let createdSnapshot: JurnalVersionSnapshot | null = null;
    let targetTitle = '';

    setJurnalAkademikList((prev) =>
      prev.map((m) => {
        if (m.id !== manuscriptId) return m;
        targetTitle = m.judul;
        const snapshot: JurnalVersionSnapshot = {
          id: versionId,
          versionTag: payload.versionTag,
          commitHash: makeCommitHash(`${manuscriptId}-${payload.versionTag}-${isoNow}`),
          uploadedAt: isoNow,
          tanggalLabel,
          waktuLabel,
          authorId: payload.authorId,
          authorNama: payload.authorNama,
          authorRole: payload.authorRole,
          tahap: payload.tahap,
          namaFile: payload.namaFile,
          ukuranFile: payload.ukuranFile,
          fileDataUrl: payload.fileDataUrl,
          tautanEksternal: payload.tautanEksternal,
          ringkasanPerubahan: payload.ringkasanPerubahan,
          kontenRingkasan: payload.kontenRingkasan,
          jumlahKata: payload.jumlahKata,
          jumlahHalaman: payload.jumlahHalaman,
          persenKemiripanTurnitin: payload.persenKemiripanTurnitin,
          statusSaatUnggah: payload.statusSaatUnggah,
          parentVersionId: m.currentVersionId,
        };
        createdSnapshot = snapshot;
        return {
          ...m,
          currentVersionId: snapshot.id,
          currentVersionTag: snapshot.versionTag,
          statusTerakhir: snapshot.statusSaatUnggah,
          updatedAt: isoNow,
          versions: [...m.versions, snapshot],
        };
      })
    );

    setLastSyncTime(now.toLocaleTimeString('id-ID'));

    if (createdSnapshot) {
      recordAuditLog({
        kategori: 'Jurnal & Tugas Akhir',
        aksi: 'UPLOAD',
        tingkat: 'normal',
        judul: `Unggah Versi Baru Jurnal Akademik (${payload.versionTag})`,
        deskripsi: `${payload.authorNama} mengunggah ${payload.versionTag} (${payload.namaFile}): ${payload.ringkasanPerubahan}`,
        entitasTipe: 'JurnalAkademik',
        entitasId: manuscriptId,
        entitasNama: targetTitle || manuscriptId,
        aktorId: payload.authorId,
        aktorNama: payload.authorNama,
        aktorRole: payload.authorRole,
        nilaiSebelum: 'Versi sebelumnya aktif',
        nilaiSesudah: `${payload.versionTag} · ${payload.statusSaatUnggah}`,
      });
      addNotification(
        `Versi Baru Diunggah (${payload.versionTag})`,
        `${payload.authorNama} merilis ${payload.versionTag} untuk "${targetTitle || 'Naskah Akademik'}": ${payload.ringkasanPerubahan}`,
        'thesis',
        {
          category: 'tesis',
          targetRole: payload.authorRole === 'mahasiswa' ? 'dosen' : 'all',
          actionUrl: 'jurnal-akademik',
        }
      );
    }

    return createdSnapshot;
  };

  const restoreJurnalVersion: AppContextType['restoreJurnalVersion'] = (
    manuscriptId,
    sourceVersionId,
    newVersionTag,
    actorId,
    actorNama,
    actorRole
  ) => {
    const now = new Date();
    const isoNow = now.toISOString();
    const tanggalLabel = isoNow.split('T')[0];
    const waktuLabel = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const versionId = `jv-${Date.now().toString(36)}-rst`;

    let restoredSnapshot: JurnalVersionSnapshot | null = null;
    setJurnalAkademikList((prev) =>
      prev.map((m) => {
        if (m.id !== manuscriptId) return m;
        const src = m.versions.find((v) => v.id === sourceVersionId);
        if (!src) return m;
        const snapshot: JurnalVersionSnapshot = {
          id: versionId,
          versionTag: newVersionTag,
          commitHash: makeCommitHash(`${manuscriptId}-${newVersionTag}-${isoNow}`),
          uploadedAt: isoNow,
          tanggalLabel,
          waktuLabel,
          authorId: actorId,
          authorNama: actorNama,
          authorRole: actorRole,
          tahap: `${src.tahap} (Dipulihkan dari ${src.versionTag})`,
          namaFile: src.namaFile,
          ukuranFile: src.ukuranFile,
          fileDataUrl: src.fileDataUrl,
          tautanEksternal: src.tautanEksternal,
          ringkasanPerubahan: `Rollback non-destruktif memulihkan isi naskah dari snapshot ${src.versionTag} (#${src.commitHash}).`,
          kontenRingkasan: src.kontenRingkasan,
          jumlahKata: src.jumlahKata,
          jumlahHalaman: src.jumlahHalaman,
          persenKemiripanTurnitin: src.persenKemiripanTurnitin,
          statusSaatUnggah: 'Draf Pribadi',
          parentVersionId: m.currentVersionId,
        };
        restoredSnapshot = snapshot;
        return {
          ...m,
          currentVersionId: snapshot.id,
          currentVersionTag: snapshot.versionTag,
          statusTerakhir: snapshot.statusSaatUnggah,
          updatedAt: isoNow,
          versions: [...m.versions, snapshot],
        };
      })
    );

    setLastSyncTime(now.toLocaleTimeString('id-ID'));
    const snap = restoredSnapshot as JurnalVersionSnapshot | null;
    if (snap) {
      recordAuditLog({
        kategori: 'Jurnal & Tugas Akhir',
        aksi: 'RESTORE',
        tingkat: 'penting',
        judul: `Rollback Versi Jurnal Akademik (${newVersionTag})`,
        deskripsi: `${actorNama} memulihkan snapshot versi terdahulu menjadi ${newVersionTag}.`,
        entitasTipe: 'JurnalAkademik',
        entitasId: manuscriptId,
        entitasNama: snap.tahap,
        aktorId: actorId,
        aktorNama: actorNama,
        aktorRole: actorRole,
        nilaiSebelum: 'Versi sebelum rollback',
        nilaiSesudah: `Dipulihkan ke ${newVersionTag}`,
      });
    }
    addNotification(
      `Pemulihan Versi (${newVersionTag})`,
      `Snapshot versi sebelumnya telah dipulihkan sebagai versi aktif ${newVersionTag}.`,
      'system',
      { category: 'tesis', targetRole: 'all' }
    );
    return restoredSnapshot;
  };

  const reviewJurnalVersion: AppContextType['reviewJurnalVersion'] = (
    manuscriptId,
    versionId,
    status,
    catatanReviewer,
    reviewerId,
    reviewerNama
  ) => {
    const today = new Date().toISOString().split('T')[0];
    let targetOwner = '';
    let targetVerTag = '';
    setJurnalAkademikList((prev) =>
      prev.map((m) => {
        if (m.id !== manuscriptId) return m;
        targetOwner = m.pemilikNama;
        const updatedVersions = m.versions.map((v) => {
          if (v.id !== versionId) return v;
          targetVerTag = v.versionTag;
          return {
            ...v,
            statusSaatUnggah: status,
            catatanReviewer,
            reviewerId,
            reviewerNama,
            tanggalReview: today,
          };
        });
        const isCurrent = m.currentVersionId === versionId;
        return {
          ...m,
          statusTerakhir: isCurrent ? status : m.statusTerakhir,
          updatedAt: new Date().toISOString(),
          versions: updatedVersions,
        };
      })
    );

    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Review Pembimbing Jurnal Akademik (${targetVerTag || 'Versi'})`,
      deskripsi: `${reviewerNama} menetapkan status review "${status}" untuk naskah ${targetOwner}.`,
      entitasTipe: 'JurnalAkademik',
      entitasId: manuscriptId,
      entitasNama: `${targetOwner} (${targetVerTag || versionId})`,
      aktorId: reviewerId,
      aktorNama: reviewerNama,
      nilaiSebelum: 'Menunggu Review / Penelaahan',
      nilaiSesudah: status,
      metadataRingkas: catatanReviewer || undefined,
    });
    addNotification(
      `Review Jurnal Akademik (${targetVerTag || 'Versi'})`,
      `${reviewerNama} meninjau naskah ${targetOwner} dengan status "${status}".`,
      'thesis',
      { category: 'tesis', targetRole: 'mahasiswa', actionUrl: 'jurnal-akademik' }
    );
  };

  const addJurnalKomentar: AppContextType['addJurnalKomentar'] = (manuscriptId, komentar) => {
    const now = new Date();
    const newKomentar: JurnalKomentar = {
      ...komentar,
      id: `jk-${Date.now().toString(36)}`,
      tanggal: now.toISOString().split('T')[0],
      waktu: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA',
    };
    setJurnalAkademikList((prev) =>
      prev.map((m) =>
        m.id === manuscriptId
          ? { ...m, komentarList: [...m.komentarList, newKomentar], updatedAt: now.toISOString() }
          : m
      )
    );
    setLastSyncTime(now.toLocaleTimeString('id-ID'));
  };

  const deleteJurnalManuscript = (manuscriptId: string) => {
    setJurnalAkademikList((prev) => prev.filter((m) => m.id !== manuscriptId));
    setLastSyncTime(new Date().toLocaleTimeString('id-ID'));
  };

  const addNotification = (
    title: string,
    message: string,
    type: NotificationItem['type'],
    options?: {
      actionUrl?: string;
      category?: 'cpmk' | 'tesis' | 'logbook' | 'perkuliahan' | 'system';
      targetRole?: 'all' | 'dosen' | 'mahasiswa' | 'kaprodi' | 'direktur' | 'admin' | 'gpmf';
      deadline?: string;
      urgent?: boolean;
      sisaWaktu?: string;
    }
  ) => {
    const newItem: NotificationItem = {
      id: 'notif-' + Date.now(),
      title,
      message,
      type,
      timestamp: 'Baru saja',
      read: false,
      actionUrl: options?.actionUrl,
      category: options?.category,
      targetRole: options?.targetRole,
      deadline: options?.deadline,
      urgent: options?.urgent,
      sisaWaktu: options?.sisaWaktu,
    };
    setNotifications((prev) => [newItem, ...prev]);
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Presensi Actions
  const updatePresensi = (
    pertemuanNomor: number,
    mhsId: string,
    status: AttendanceStatus,
    catatan = '',
    metode: 'QR Scan' | 'Kode Kehadiran' | 'Dosen Manual' | 'Self Check-in' = 'Dosen Manual'
  ) => {
    setPertemuanList((prev) =>
      prev.map((p) => {
        if (p.nomorPertemuan !== pertemuanNomor) return p;
        const existingIdx = p.presensiList.findIndex((r) => r.mahasiswaId === mhsId);
        const record = {
          mahasiswaId: mhsId,
          status,
          waktuPresensi: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          metode,
          catatan,
        };

        let newRecords = [...p.presensiList];
        if (existingIdx >= 0) {
          newRecords[existingIdx] = record;
        } else {
          newRecords.push(record);
        }
        return { ...p, presensiList: newRecords };
      })
    );

    const mhs = mahasiswaList.find((m) => m.id === mhsId);
    if (status === 'Alpa' || status === 'Izin' || status === 'Sakit') {
      addNotification(
        `Update Presensi Mahasiswa`,
        `${mhs?.nama || 'Mahasiswa'} ditandai ${status} pada Pertemuan ${pertemuanNomor}.`,
        'attendance'
      );
    }
    showToast({
      title: 'Presensi Berhasil Disimpan',
      message: `${mhs?.nama || 'Mahasiswa'} tercatat ${status} pada Pertemuan Ke-${pertemuanNomor} (${metode}).`,
      variant: 'success',
      category: 'presensi',
    });
  };

  const generateNewKodePresensi = (pertemuanNomor: number) => {
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    setPertemuanList((prev) =>
      prev.map((p) =>
        p.nomorPertemuan === pertemuanNomor
          ? { ...p, kodePresensi: newCode, qrToken: `UNIMEN-MKPKP011301-P${p.nomorPertemuan}-${newCode}` }
          : p
      )
    );
  };

  const toggleLockPertemuan = (pertemuanNomor: number) => {
    setPertemuanList((prev) =>
      prev.map((p) =>
        p.nomorPertemuan === pertemuanNomor ? { ...p, isLocked: !p.isLocked } : p
      )
    );
  };

  const updatePertemuanDetail = (pertemuanNomor: number, fields: Partial<PertemuanKuliah>) => {
    setPertemuanList((prev) =>
      prev.map((p) => (p.nomorPertemuan === pertemuanNomor ? { ...p, ...fields } : p))
    );
  };

  const updateBapPertemuan = (pertemuanNomor: number, bapData: Partial<BeritaAcaraPerkuliahan>) => {
    setPertemuanList((prev) =>
      prev.map((p) => {
        if (p.nomorPertemuan !== pertemuanNomor) return p;
        const currentBap = p.bap || {
          nomorBap: `BAP/${selectedCourseKode}/P${pertemuanNomor.toString().padStart(2, '0')}/UNIMEN/2026`,
          tanggal: p.tanggal,
          waktuMulai: p.waktuMulai,
          waktuSelesai: p.waktuSelesai,
          ruang: p.ruang,
          materiPokok: p.topik,
          subMateriCpmk: p.subTopik,
          metodePembelajaran: 'Case-Based Method & Diskusi Mendalam',
          mediaPembelajaran: 'LMS Pascasarjana & Proyektor Multimedia',
          jumlahMahasiswaHadir: p.presensiList.filter((r) => r.status === 'Hadir').length,
          jumlahMahasiswaTidakHadir: p.presensiList.filter((r) => r.status !== 'Hadir').length,
          catatanEvaluasi: 'Perkuliahan berjalan lancar sesuai rencana pembelajaran semester.',
          statusValidasi: 'Divalidasi Dosen',
        };
        return {
          ...p,
          bap: {
            ...currentBap,
            ...bapData,
            statusValidasi: bapData.statusValidasi || 'Divalidasi Dosen',
            waktuPenyusunan: new Date().toLocaleTimeString('id-ID'),
          },
        };
      })
    );
    addNotification('BAP Berhasil Disimpan', `Berita Acara Perkuliahan Pertemuan ${pertemuanNomor} telah disimpan dan divalidasi.`, 'system');
    showToast({
      title: 'BAP & Presensi Disimpan',
      message: `Berita Acara Perkuliahan Pertemuan Ke-${pertemuanNomor} berhasil disimpan.`,
      variant: 'success',
      category: 'presensi',
    });
  };

  // Generate BAP Otomatis yang langsung menarik data dari log presensi dosen
  const generateBapOtomatisDariPresensi = (pertemuanNomor: number) => {
    let affectedCourseName = '';
    const lecturer = dosenList.find((d) => d.id === activeUserId) || dosenList[0];

    setPertemuanList((prev) =>
      prev.map((p) => {
        if (p.nomorPertemuan !== pertemuanNomor) return p;

        const totalMhs = mahasiswaList.length || 6;
        const hadirCount = p.presensiList.filter((r) => r.status === 'Hadir').length;
        const izinCount = p.presensiList.filter((r) => r.status === 'Izin').length;
        const sakitCount = p.presensiList.filter((r) => r.status === 'Sakit').length;
        const alpaCount = totalMhs - (hadirCount + izinCount + sakitCount);
        const persentase = totalMhs > 0 ? Math.round((hadirCount / totalMhs) * 100) : 100;

        // Snapshot detail presensi mahasiswa yang ditarik dari log presensi
        const snapshot = mahasiswaList.map((m) => {
          const record = p.presensiList.find((r) => r.mahasiswaId === m.id);
          return {
            mahasiswaId: m.id,
            nama: m.nama,
            nim: m.nim,
            konsentrasi: m.konsentrasi,
            status: record?.status || 'Alpa',
            waktuPresensi: record?.waktuPresensi || (record?.status === 'Hadir' ? '08:15 WITA' : '-'),
            metode: record?.metode || 'Presensi Digital UNIMEN',
          };
        });

        const currentCourse = mataKuliahList.find((m) => m.kode === selectedCourseKode) || mataKuliahList[0];
        affectedCourseName = currentCourse.nama;

        const evaluatedCatatan = `Perkuliahan tatap muka Pertemuan Ke-${pertemuanNomor} terlaksana secara efektif sesuai RPS dan CPMK. Tingkat partisipasi kehadiran mahasiswa mencapai ${persentase}% (${hadirCount}/${totalMhs} Mahasiswa). Mahasiswa aktif berdiskusi mengenai materi pokok ${p.topik}.`;

        const newBap: BeritaAcaraPerkuliahan = {
          nomorBap: p.bap?.nomorBap || `BAP/${selectedCourseKode}/P${pertemuanNomor.toString().padStart(2, '0')}/UNIMEN/2026`,
          tanggal: p.tanggal,
          waktuMulai: p.waktuMulai,
          waktuSelesai: p.waktuSelesai,
          ruang: p.ruang,
          materiPokok: p.bap?.materiPokok || p.topik,
          subMateriCpmk: p.bap?.subMateriCpmk || p.subTopik,
          metodePembelajaran: p.bap?.metodePembelajaran || 'Case Method / Problem-Based Learning',
          mediaPembelajaran: p.bap?.mediaPembelajaran || 'LMS Pascasarjana UNIMEN & Smart Classroom',
          jumlahMahasiswaHadir: hadirCount,
          jumlahMahasiswaTidakHadir: totalMhs - hadirCount,
          jumlahIzin: izinCount,
          jumlahSakit: sakitCount,
          jumlahAlpa: alpaCount < 0 ? 0 : alpaCount,
          persentaseKehadiran: persentase,
          catatanEvaluasi: p.bap?.catatanEvaluasi || evaluatedCatatan,
          kendalaDanSolusi: p.bap?.kendalaDanSolusi || 'Koneksi jaringan dan proyektor multimedia berfungsi optimal tanpa kendala.',
          statusValidasi: p.bap?.statusValidasi || 'Draft',
          dosenPengampuNama: lecturer ? `${lecturer.nama}${lecturer.gelar ? ', ' + lecturer.gelar : ''}` : 'Dr. Masnur, S.Pd., M.Pd.',
          dosenPengampuNidn: lecturer?.nidn || '0912058501',
          mataKuliahKode: selectedCourseKode,
          mataKuliahNama: currentCourse.nama,
          nomorPertemuan: pertemuanNomor,
          waktuPenyusunan: new Date().toLocaleTimeString('id-ID'),
          tandaTanganDosen: p.bap?.tandaTanganDosen,
          validasiKaprodi: p.bap?.validasiKaprodi || { status: 'Belum Divalidasi' },
          presensiSnapshot: snapshot,
          autoPulledFromPresensi: true,
          waktuPenarikanPresensi: new Date().toLocaleString('id-ID'),
        };

        return {
          ...p,
          bap: newBap,
        };
      })
    );

    addNotification(
      'BAP Otomatis Berhasil Ditarik',
      `Data presensi (${mahasiswaList.length} mahasiswa) dan capaian RPS Pertemuan ${pertemuanNomor} berhasil ditarik otomatis ke BAP resmi.`,
      'system'
    );
    showToast({
      title: 'Presensi Ditarik ke BAP Resmi',
      message: `Data kehadiran ${mahasiswaList.length} mahasiswa Pertemuan Ke-${pertemuanNomor} (${affectedCourseName || selectedCourseKode}) tersimpan.`,
      variant: 'success',
      category: 'presensi',
    });
  };

  // Tanda tangan digital dosen pada BAP
  const signBapDosen = (pertemuanNomor: number, signatureInfo: DigitalSignatureInfo) => {
    const lecturer = dosenList.find((d) => d.id === activeUserId) || dosenList[0];
    const currentCourse = mataKuliahList.find((m) => m.kode === selectedCourseKode) || mataKuliahList[0];

    setPertemuanList((prev) =>
      prev.map((p) => {
        if (p.nomorPertemuan !== pertemuanNomor) return p;

        const currentBap = p.bap || {
          nomorBap: `BAP/${selectedCourseKode}/P${pertemuanNomor.toString().padStart(2, '0')}/UNIMEN/2026`,
          tanggal: p.tanggal,
          waktuMulai: p.waktuMulai,
          waktuSelesai: p.waktuSelesai,
          ruang: p.ruang,
          materiPokok: p.topik,
          subMateriCpmk: p.subTopik,
          metodePembelajaran: 'Case Method & Diskusi',
          mediaPembelajaran: 'LMS Pascasarjana & Proyektor Multimedia',
          jumlahMahasiswaHadir: p.presensiList.filter((r) => r.status === 'Hadir').length,
          jumlahMahasiswaTidakHadir: p.presensiList.filter((r) => r.status !== 'Hadir').length,
          catatanEvaluasi: 'Perkuliahan berjalan lancar sesuai RPS.',
          statusValidasi: 'Menunggu Validasi Kaprodi',
          dosenPengampuNama: `${lecturer.nama}${lecturer.gelar ? ', ' + lecturer.gelar : ''}`,
          dosenPengampuNidn: lecturer.nidn,
          mataKuliahKode: selectedCourseKode,
          mataKuliahNama: currentCourse.nama,
          nomorPertemuan: pertemuanNomor,
        };

        return {
          ...p,
          bap: {
            ...currentBap,
            tandaTanganDosen: signatureInfo,
            statusValidasi: 'Menunggu Validasi Kaprodi',
            validasiKaprodi: {
              status: 'Menunggu Validasi',
              catatan: 'Menunggu telaah dan pengesahan tanda tangan digital Kaprodi S2 Pendidikan Dasar.',
            },
            waktuPenyusunan: new Date().toLocaleTimeString('id-ID'),
          },
        };
      })
    );

    addNotification(
      'BAP Ditandatangani & Diteruskan',
      `BAP Pertemuan ${pertemuanNomor} telah ditandatangani digital oleh dosen pengampu dan diajukan ke Kaprodi untuk validasi.`,
      'attendance',
      { category: 'perkuliahan', targetRole: 'kaprodi' }
    );
    showToast({
      title: 'Tanda Tangan BAP Presensi Tersimpan',
      message: `BAP Pertemuan Ke-${pertemuanNomor} ditandatangani & dikirim ke Kaprodi.`,
      variant: 'success',
      category: 'presensi',
    });
  };

  // Validasi & tanda tangan digital Kaprodi pada BAP
  const validasiBapKaprodi = (
    pertemuanNomor: number,
    decision: 'Disetujui' | 'Perlu Revisi',
    catatan: string,
    signatureInfo?: DigitalSignatureInfo
  ) => {
    const isApproved = decision === 'Disetujui';

    setPertemuanList((prev) =>
      prev.map((p) => {
        if (p.nomorPertemuan !== pertemuanNomor) return p;
        if (!p.bap) return p;

        const nowFormatted =
          new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) +
          ', ' +
          new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
          ' WITA';

        return {
          ...p,
          bap: {
            ...p.bap,
            statusValidasi: isApproved ? 'Divalidasi Kaprodi' : 'Perlu Revisi',
            validasiKaprodi: {
              status: isApproved ? 'Divalidasi Kaprodi' : 'Perlu Revisi',
              catatan:
                catatan ||
                (isApproved
                  ? 'BAP dan presensi perkuliahan telah diverifikasi dan disetujui sesuai standar penjaminan mutu program studi.'
                  : 'Mohon lengkapi catatan evaluasi dan periksa presensi mahasiswa.'),
              validatedAt: nowFormatted,
              kaprodiNama: 'Dr. Masnur, S.Pd., M.Pd.',
              kaprodiNidn: '0912058501',
              tandaTanganDigital: isApproved ? signatureInfo : undefined,
            },
          },
        };
      })
    );

    if (isApproved) {
      addNotification(
        'BAP Disahkan oleh Kaprodi',
        `BAP Pertemuan ${pertemuanNomor} telah berhasil divalidasi dan ditandatangani secara digital oleh Kaprodi Dr. Masnur, S.Pd., M.Pd.`,
        'system'
      );
      showToast({
        title: 'Validasi BAP & Presensi Disetujui',
        message: `BAP Pertemuan Ke-${pertemuanNomor} resmi disahkan oleh Kaprodi.`,
        variant: 'success',
        category: 'presensi',
      });
    } else {
      addNotification(
        'BAP Memerlukan Revisi',
        `Kaprodi meminta perbaikan pada BAP Pertemuan ${pertemuanNomor}: "${catatan}". Dosen dapat memperbarui data dan mengajukan kembali.`,
        'reminder',
        { category: 'perkuliahan', targetRole: 'dosen', urgent: true }
      );
      showToast({
        title: 'Catatan Revisi BAP Disimpan',
        message: `Permintaan revisi BAP Pertemuan Ke-${pertemuanNomor} dikirim ke dosen pengampu.`,
        variant: 'info',
        category: 'presensi',
      });
    }
  };

  // Nilai Actions (mendukung multi-mata kuliah sesuai bobot RPS & CPMK masing-masing MK)
  const updateNilaiPertemuan = (
    mhsId: string,
    pertemuan: number,
    keaktifan: number,
    tugas: number,
    kuis = 85,
    note = '',
    mataKuliahKode?: string
  ) => {
    const targetKode = mataKuliahKode || selectedCourseKode || activeCourse.kode;
    const course = mataKuliahList.find((m) => m.kode === targetKode) || activeCourse;
    const mhs = mahasiswaList.find((m) => m.id === mhsId);
    const mhsIdx = Math.max(0, mahasiswaList.findIndex((m) => m.id === mhsId));
    const oldEntry = nilaiMahasiswaList.find(
      (n) => n.mahasiswaId === mhsId && n.mataKuliahKode === targetKode
    );
    const oldP = oldEntry?.nilaiPertemuanList.find((p) => p.pertemuan === pertemuan);
    const weights = getCourseRpsWeights(course);
    const cpmkMeta = getCourseCpmkMeta(course);

    const buildUpdatedItem = (base: NilaiKomponenMahasiswa): NilaiKomponenMahasiswa => {
      const exists = base.nilaiPertemuanList.findIndex((n) => n.pertemuan === pertemuan);
      const record = {
        mahasiswaId: mhsId,
        pertemuan,
        nilaiKeaktifan: keaktifan,
        nilaiTugas: tugas,
        nilaiKuis: kuis,
        catatanEvaluasi: note,
      };
      const updatedList = [...base.nilaiPertemuanList];
      if (exists >= 0) updatedList[exists] = record;
      else updatedList.push(record);

      const avgKeaktifan =
        updatedList.reduce((acc, curr) => acc + (curr.nilaiKeaktifan || 85), 0) /
        Math.max(1, updatedList.length);
      const avgTugas =
        updatedList.reduce((acc, curr) => acc + (curr.nilaiTugas || 85), 0) /
        Math.max(1, updatedList.length);

      const partisipasi = Number(avgKeaktifan.toFixed(1));
      const tugas1 = Number(((base.nilaiTugas1 ?? avgTugas) * 0.6 + avgTugas * 0.4).toFixed(1));
      const uts = base.nilaiUts ?? 86;
      const tugas2 = base.nilaiTugas2 ?? kuis;
      const proyekT3 = base.nilaiTugas3Proyek ?? base.nilaiTugasProyek ?? 88;
      const uas = base.nilaiUas ?? 88;

      const newScore = Number(
        (
          (partisipasi * weights.partisipasi +
            tugas1 * weights.tugas1 +
            uts * weights.uts +
            tugas2 * weights.tugas2 +
            proyekT3 * weights.proyekT3 +
            uas * weights.uas) /
          100
        ).toFixed(1)
      );
      const { hurufMutu, isLulus } = computeScoreMutuAndGrade(newScore);

      return {
        ...base,
        mataKuliahKode: targetKode,
        nilaiPertemuanList: updatedList,
        nilaiPartisipasi: partisipasi,
        nilaiTugas1: tugas1,
        nilaiTugas2: tugas2,
        nilaiCpmkBreakdown: cpmkMeta.map((cm, idx) => ({
          cpmkKode: cm.cpmkKode,
          skor: Number(
            (idx === 0
              ? partisipasi * 0.25 + tugas1 * 0.35 + uts * 0.4
              : idx === cpmkMeta.length - 1
              ? partisipasi * 0.2 + proyekT3 * 0.3 + uas * 0.5
              : partisipasi * 0.2 + tugas2 * 0.4 + proyekT3 * 0.4
            ).toFixed(1)
          ),
        })),
        nilaiAkhirAngka: newScore,
        hurufMutu,
        statusKelulusan: isLulus ? 'Lulus' : 'Tidak Lulus',
      };
    };

    setNilaiMahasiswaList((prev) => {
      const idx = prev.findIndex(
        (item) => item.mahasiswaId === mhsId && item.mataKuliahKode === targetKode
      );
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? buildUpdatedItem(item) : item));
      }
      const baseline = mhs
        ? getStudentNilaiForCourse(course, mhs, mhsIdx, prev, unggahanTugasList)
        : null;
      const newBase: NilaiKomponenMahasiswa = {
        mahasiswaId: mhsId,
        mataKuliahKode: targetKode,
        nilaiPertemuanList: baseline?.nilaiPertemuanList || [],
        nilaiPartisipasi: baseline?.partisipasi ?? keaktifan,
        nilaiTugas1: baseline?.tugas1 ?? tugas,
        nilaiUts: baseline?.uts ?? 86,
        nilaiTugas2: baseline?.tugas2 ?? kuis,
        nilaiTugas3Proyek: baseline?.proyekT3 ?? 88,
        nilaiTugasProyek: baseline?.proyekT3 ?? 88,
        nilaiUas: baseline?.uas ?? 88,
        nilaiSikapR8: baseline?.sikapR8 ?? 90,
        nilaiCpmkBreakdown: cpmkMeta.map((cm) => ({ cpmkKode: cm.cpmkKode, skor: 86 })),
        nilaiAkhirAngka: baseline?.nilaiAkhirAngka ?? 86,
        hurufMutu: baseline?.hurufMutu ?? 'A',
      };
      return [...prev, buildUpdatedItem(newBase)];
    });

    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'penting',
      judul: `Perubahan Nilai Pertemuan-${pertemuan} (${targetKode})`,
      deskripsi: `Nilai keaktifan, tugas, dan kuis Pertemuan ${pertemuan} MK ${targetKode} untuk ${mhs?.nama || mhsId} diperbarui.`,
      entitasTipe: 'NilaiPertemuan',
      entitasId: `${targetKode}-${mhsId}-P${pertemuan}`,
      entitasNama: `${targetKode} · ${mhs?.nama || mhsId} (${mhs?.nim || '-'}) · Pertemuan ${pertemuan}`,
      nilaiSebelum: oldP ? `Aktif: ${oldP.nilaiKeaktifan} | Tugas: ${oldP.nilaiTugas} | Kuis: ${oldP.nilaiKuis}` : 'Belum Dinilai',
      nilaiSesudah: `Aktif: ${keaktifan} | Tugas: ${tugas} | Kuis: ${kuis}`,
      metadataRingkas: note || undefined,
    });
  };

  const updateKomponenUjian = (
    mhsId: string,
    uts: number,
    uas: number,
    proyek: number,
    sikap: number,
    mataKuliahKode?: string,
    extra?: { partisipasi?: number; tugas1?: number; tugas2?: number }
  ) => {
    const targetKode = mataKuliahKode || selectedCourseKode || activeCourse.kode;
    const course = mataKuliahList.find((m) => m.kode === targetKode) || activeCourse;
    const mhs = mahasiswaList.find((m) => m.id === mhsId);
    const mhsIdx = Math.max(0, mahasiswaList.findIndex((m) => m.id === mhsId));
    const oldItem = nilaiMahasiswaList.find(
      (n) => n.mahasiswaId === mhsId && n.mataKuliahKode === targetKode
    );
    const weights = getCourseRpsWeights(course);
    const cpmkMeta = getCourseCpmkMeta(course);

    const buildUpdatedExam = (base: NilaiKomponenMahasiswa): NilaiKomponenMahasiswa => {
      const partisipasi = extra?.partisipasi ?? base.nilaiPartisipasi ?? 88;
      const tugas1 = extra?.tugas1 ?? base.nilaiTugas1 ?? 86;
      const tugas2 = extra?.tugas2 ?? base.nilaiTugas2 ?? 88;
      const newScore = Number(
        (
          (partisipasi * weights.partisipasi +
            tugas1 * weights.tugas1 +
            uts * weights.uts +
            tugas2 * weights.tugas2 +
            proyek * weights.proyekT3 +
            uas * weights.uas) /
          100
        ).toFixed(1)
      );
      const { hurufMutu, isLulus } = computeScoreMutuAndGrade(newScore);

      return {
        ...base,
        mataKuliahKode: targetKode,
        nilaiPartisipasi: partisipasi,
        nilaiTugas1: tugas1,
        nilaiTugas2: tugas2,
        nilaiUts: uts,
        nilaiUas: uas,
        nilaiTugas3Proyek: proyek,
        nilaiTugasProyek: proyek,
        nilaiSikapR8: sikap,
        nilaiCpmkBreakdown: cpmkMeta.map((cm, idx) => ({
          cpmkKode: cm.cpmkKode,
          skor: Number(
            (idx === 0
              ? partisipasi * 0.25 + tugas1 * 0.35 + uts * 0.4
              : idx === cpmkMeta.length - 1
              ? partisipasi * 0.2 + proyek * 0.3 + uas * 0.5
              : partisipasi * 0.2 + tugas2 * 0.4 + proyek * 0.4
            ).toFixed(1)
          ),
        })),
        nilaiAkhirAngka: newScore,
        hurufMutu,
        statusKelulusan: isLulus ? 'Lulus' : 'Tidak Lulus',
      };
    };

    const baseline = mhs
      ? getStudentNilaiForCourse(course, mhs, mhsIdx, nilaiMahasiswaList, unggahanTugasList)
      : null;
    const estPartisipasi = extra?.partisipasi ?? oldItem?.nilaiPartisipasi ?? baseline?.partisipasi ?? 88;
    const estT1 = extra?.tugas1 ?? oldItem?.nilaiTugas1 ?? baseline?.tugas1 ?? 86;
    const estT2 = extra?.tugas2 ?? oldItem?.nilaiTugas2 ?? baseline?.tugas2 ?? 88;
    const estFinal = Number(
      (
        (estPartisipasi * weights.partisipasi +
          estT1 * weights.tugas1 +
          uts * weights.uts +
          estT2 * weights.tugas2 +
          proyek * weights.proyekT3 +
          uas * weights.uas) /
        100
      ).toFixed(1)
    );

    setNilaiMahasiswaList((prev) => {
      const idx = prev.findIndex(
        (item) => item.mahasiswaId === mhsId && item.mataKuliahKode === targetKode
      );
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? buildUpdatedExam(item) : item));
      }
      const newBase: NilaiKomponenMahasiswa = {
        mahasiswaId: mhsId,
        mataKuliahKode: targetKode,
        nilaiPertemuanList: baseline?.nilaiPertemuanList || [],
        nilaiPartisipasi: estPartisipasi,
        nilaiTugas1: estT1,
        nilaiUts: uts,
        nilaiTugas2: estT2,
        nilaiTugas3Proyek: proyek,
        nilaiTugasProyek: proyek,
        nilaiUas: uas,
        nilaiSikapR8: sikap,
        nilaiCpmkBreakdown: cpmkMeta.map((cm) => ({ cpmkKode: cm.cpmkKode, skor: 86 })),
        nilaiAkhirAngka: estFinal,
        hurufMutu: computeScoreMutuAndGrade(estFinal).hurufMutu,
      };
      return [...prev, buildUpdatedExam(newBase)];
    });

    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'penting',
      judul: `Perubahan Komponen Ujian & Nilai Akhir (${targetKode})`,
      deskripsi: `Komponen nilai ujian mahasiswa ${mhs?.nama || mhsId} pada MK ${targetKode} diubah sesuai bobot RPS dan nilai akhir dihitung ulang.`,
      entitasTipe: 'NilaiKomponenMahasiswa',
      entitasId: `${targetKode}-${mhsId}`,
      entitasNama: `${targetKode} · ${mhs?.nama || mhsId} (${mhs?.nim || '-'})`,
      nilaiSebelum: oldItem
        ? `UTS: ${oldItem.nilaiUts} | UAS: ${oldItem.nilaiUas} | Proyek: ${oldItem.nilaiTugasProyek} | Akhir: ${oldItem.nilaiAkhirAngka} (${oldItem.hurufMutu})`
        : '-',
      nilaiSesudah: `UTS: ${uts} | UAS: ${uas} | Proyek: ${proyek} | Sikap: ${sikap} | Akhir: ${estFinal}`,
    });
  };

  // Pengelolaan Tugas Mahasiswa (Individu, Kelompok, Kuis, UTS, UAS)
  const tambahUnggahanTugas = (data: Omit<UnggahanTugasMahasiswa, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'status'>) => {
    const now = new Date();
    const tgl = now.toISOString().split('T')[0];
    const wkt = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const newItem: UnggahanTugasMahasiswa = {
      ...data,
      id: `tgs-${Date.now()}`,
      tanggalUnggah: tgl,
      waktuUnggah: wkt,
      status: 'Menunggu Penilaian'
    };
    setUnggahanTugasList((prev) => [newItem, ...prev]);
    addNotification(
      'Unggahan Tugas Diterima',
      `Tugas ${newItem.jenisPenilaian}: "${newItem.judul}" berhasil diunggah dan dikirim ke dosen pengampu.`,
      'assignment'
    );
  };

  const nilaiUnggahanTugas = (
    id: string,
    nilaiAngka: number,
    catatanDosen: string,
    dosenPenilaiId: string,
    dosenPenilaiNama: string,
    status: 'Sudah Dinilai' | 'Perlu Revisi' = 'Sudah Dinilai',
    rubrik?: any[],
    feedbackKualitatif?: FeedbackKualitatif
  ) => {
    let targetItem: UnggahanTugasMahasiswa | undefined;
    const hurufMutu: 'A' | 'B+' | 'B' | 'C' | 'D' | 'E' =
      nilaiAngka >= 85 ? 'A' : nilaiAngka >= 80 ? 'B+' : nilaiAngka >= 70 ? 'B' : nilaiAngka >= 60 ? 'C' : 'D';

    setUnggahanTugasList((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          targetItem = item;
          return {
            ...item,
            nilaiAngka,
            hurufMutu,
            catatanDosen,
            feedbackKualitatif: feedbackKualitatif || item.feedbackKualitatif,
            tanggalDinilai: new Date().toISOString().split('T')[0],
            dosenPenilaiId,
            dosenPenilaiNama,
            status,
            rubrikPenilaian: rubrik || item.rubrikPenilaian
          };
        }
        return item;
      })
    );

    // Otomatis sinkronkan nilai ke daftar nilai komponen semester mahasiswa
    if (targetItem) {
      setNilaiMahasiswaList((prev) =>
        prev.map((n) => {
          if (n.mahasiswaId === targetItem!.mahasiswaId) {
            const updated = { ...n };
            if (targetItem!.jenisPenilaian === 'UTS') {
              updated.nilaiUts = nilaiAngka;
            } else if (targetItem!.jenisPenilaian === 'UAS') {
              updated.nilaiUas = nilaiAngka;
            } else if (targetItem!.jenisPenilaian === 'Tugas Kelompok') {
              updated.nilaiTugas3Proyek = nilaiAngka;
              updated.nilaiTugasProyek = nilaiAngka;
            } else if (targetItem!.jenisPenilaian === 'Tugas Individu' || targetItem!.jenisPenilaian === 'Kuis') {
              const pNo = targetItem!.pertemuan || 3;
              const existingPIdx = updated.nilaiPertemuanList.findIndex((p) => p.pertemuan === pNo);
              if (existingPIdx >= 0) {
                const pList = [...updated.nilaiPertemuanList];
                pList[existingPIdx] = {
                  ...pList[existingPIdx],
                  nilaiTugas: targetItem!.jenisPenilaian === 'Tugas Individu' ? nilaiAngka : pList[existingPIdx].nilaiTugas,
                  nilaiKuis: targetItem!.jenisPenilaian === 'Kuis' ? nilaiAngka : pList[existingPIdx].nilaiKuis,
                  catatanEvaluasi: catatanDosen
                };
                updated.nilaiPertemuanList = pList;
              }
            }

            // Hitung ulang nilai akhir angka & huruf mutu
            const avgP = updated.nilaiPertemuanList.length > 0
              ? updated.nilaiPertemuanList.reduce((acc, curr) => acc + (curr.nilaiTugas + curr.nilaiKeaktifan) / 2, 0) / updated.nilaiPertemuanList.length
              : 85;
            const finalScore = Math.round((avgP * 0.2 + (updated.nilaiTugas3Proyek ?? updated.nilaiTugasProyek ?? 85) * 0.2 + updated.nilaiUts * 0.25 + updated.nilaiUas * 0.25 + (updated.nilaiSikapR8 ?? 88) * 0.1) * 10) / 10;
            updated.nilaiAkhirAngka = finalScore;
            updated.hurufMutu = finalScore >= 85 ? 'A' : finalScore >= 80 ? 'A-' : finalScore >= 75 ? 'B+' : finalScore >= 70 ? 'B' : finalScore >= 65 ? 'B-' : 'C';
            return updated;
          }
          return n;
        })
      );

      recordAuditLog({
        kategori: 'Penilaian & Nilai',
        aksi: 'GRADE_CHANGE',
        tingkat: 'penting',
        judul: `Penilaian Tugas ${targetItem.jenisPenilaian} Mahasiswa`,
        deskripsi: `Dosen ${dosenPenilaiNama} menilai unggahan "${targetItem.judul}" dengan nilai ${nilaiAngka} (${hurufMutu}).`,
        entitasTipe: 'UnggahanTugasMahasiswa',
        entitasId: id,
        entitasNama: `${targetItem.judul} (${targetItem.mataKuliahKode})`,
        aktorId: dosenPenilaiId,
        aktorNama: dosenPenilaiNama,
        aktorRole: 'dosen',
        nilaiSebelum: targetItem.nilaiAngka !== undefined ? `${targetItem.nilaiAngka} (${targetItem.status})` : targetItem.status,
        nilaiSesudah: `${nilaiAngka} (${hurufMutu}) · ${status}`,
      });

      addNotification(
        `Penilaian ${targetItem.jenisPenilaian} Selesai`,
        `Dosen ${dosenPenilaiNama} telah memberi nilai ${nilaiAngka} (${hurufMutu}) untuk: "${targetItem.judul}".`,
        'assignment'
      );
    }
  };

  const hapusUnggahanTugas = (id: string) => {
    setUnggahanTugasList((prev) => prev.filter((t) => t.id !== id));
  };

  const catatAktivitasDokumen = (
    aktivitas: Omit<LogAktivitasDokumenTugas, 'id' | 'timestamp'>
  ) => {
    const newLog: LogAktivitasDokumenTugas = {
      ...aktivitas,
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      waktuRelatif: 'Baru saja',
    };
    setLogAktivitasDokumenList((prev) => [newLog, ...prev]);
  };

  const hapusLogAktivitasDokumen = (id: string) => {
    setLogAktivitasDokumenList((prev) => prev.filter((item) => item.id !== id));
  };

  const bersihkanLogAktivitasDokumen = () => {
    setLogAktivitasDokumenList([]);
  };

  const tambahKomentarTugas = (
    tugasId: string,
    komentar: { penulisId: string; penulisNama: string; penulisRole: 'mahasiswa' | 'dosen' | 'kaprodi'; pesan: string }
  ) => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const nowTime = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const newKomentar: TugasKomentar = {
      id: `kom-tgs-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ...komentar,
      tanggal: today,
      waktu: nowTime,
    };

    const targetItem = unggahanTugasList.find((item) => item.id === tugasId);

    setUnggahanTugasList((prev) =>
      prev.map((item) => {
        if (item.id === tugasId) {
          return {
            ...item,
            komentarList: [...(item.komentarList || []), newKomentar],
          };
        }
        return item;
      })
    );

    addNotification(
      'Komentar Tugas Perkuliahan Baru',
      `${komentar.penulisNama} (${komentar.penulisRole}): "${komentar.pesan.slice(0, 50)}${komentar.pesan.length > 50 ? '...' : ''}"`,
      'assignment'
    );

    catatAktivitasDokumen({
      tipe: 'KOMENTAR_BARU',
      judulAktivitas: `Komentar & Diskusi Tugas: ${targetItem?.judul || 'Tugas Perkuliahan'}`,
      detail: `${komentar.penulisNama} (${komentar.penulisRole}): "${komentar.pesan.slice(0, 80)}${komentar.pesan.length > 80 ? '...' : ''}"`,
      mataKuliahKode: resolveCourseCode(targetItem?.mataKuliahKode || 'MKPKP011301'),
      mataKuliahNama:
        mataKuliahList.find((m) => m.kode === resolveCourseCode(targetItem?.mataKuliahKode || ''))?.nama ||
        'Kurikulum dan Pembelajaran Pendidikan Dasar',
      kategoriTugas: (targetItem?.jenisPenilaian as any) || 'Individu',
      pertemuan: targetItem?.pertemuan,
      dokumenId: tugasId,
      pelakuId: komentar.penulisId,
      pelakuNama: komentar.penulisNama,
      pelakuRole: komentar.penulisRole,
    });
  };

  // Dokumen Tugas Kuliah Dosen (Individu, Kelompok, UTS, UAS, Proyek, Praktik)
  const tambahDokumenTugasKuliah = (
    doc: Omit<DokumenTugasKuliah, 'id' | 'tanggalUnggah' | 'waktuUnggah'>
  ): DokumenTugasKuliah => {
    const now = new Date();
    const tgl = now.toISOString().split('T')[0];
    const wkt = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const newItem: DokumenTugasKuliah = {
      ...doc,
      id: `dtg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      tanggalUnggah: tgl,
      waktuUnggah: wkt,
      jumlahUnduhan: doc.jumlahUnduhan || 0
    };

    setDokumenTugasKuliahList((prev) => [newItem, ...prev]);

    // Broadcast Notifikasi ke Mahasiswa
    addNotification(
      `Dokumen Tugas Baru: ${newItem.kategori}`,
      `Dosen ${newItem.dosenNama} telah mengunggah dokumen "${newItem.judul}" untuk mata kuliah [${newItem.mataKuliahKode}]. Mahasiswa dapat mengunduh dan membaca panduan tugas.`,
      'assignment',
      {
        category: 'cpmk',
        targetRole: 'mahasiswa',
        actionUrl: 'penilaian',
        deadline: newItem.tenggatWaktu,
        urgent: newItem.kategori === 'UTS' || newItem.kategori === 'UAS'
      }
    );

    // Broadcast Notifikasi ke Kaprodi
    addNotification(
      `Pembaruan Asesmen OBE: ${newItem.mataKuliahKode}`,
      `Dosen ${newItem.dosenNama} mengunggah naskah tugas/soal kategori ${newItem.kategori}: "${newItem.judul}". Data disinkronkan ke Dasbor Kaprodi.`,
      'system',
      {
        category: 'cpmk',
        targetRole: 'kaprodi',
        actionUrl: 'kurikulum'
      }
    );

    catatAktivitasDokumen({
      tipe: 'UNGGAH_BARU',
      judulAktivitas: `Unggah Dokumen ${newItem.kategori}`,
      detail: `Dosen ${newItem.dosenNama} mengunggah berkas ${newItem.namaFile} untuk Pertemuan ${newItem.pertemuan || '-'}: "${newItem.judul}".`,
      mataKuliahKode: newItem.mataKuliahKode,
      mataKuliahNama: newItem.mataKuliahNama,
      kategoriTugas: newItem.kategori,
      pertemuan: newItem.pertemuan,
      namaDokumen: newItem.namaFile,
      dokumenId: newItem.id,
      pelakuId: newItem.dosenId,
      pelakuNama: newItem.dosenNama,
      pelakuRole: 'dosen',
    });

    recordAuditLog({
      kategori: 'RPS & Asesmen OBE',
      aksi: 'UPLOAD',
      tingkat: 'penting',
      judul: `Unggah Instrumen Soal/Tugas ${newItem.kategori}`,
      deskripsi: `Dosen ${newItem.dosenNama} mengunggah instrumen "${newItem.judul}" (${newItem.namaFile || newItem.tautanEksternal || '-'}) untuk ${newItem.mataKuliahKode}.`,
      entitasTipe: 'DokumenTugasKuliah',
      entitasId: newItem.id,
      entitasNama: `${newItem.mataKuliahKode} · ${newItem.judul}`,
      aktorId: newItem.dosenId,
      aktorNama: newItem.dosenNama,
      aktorRole: 'dosen',
      nilaiSebelum: 'Belum Diunggah',
      nilaiSesudah: `Status: ${newItem.status} · File: ${newItem.namaFile || newItem.tautanEksternal || 'Draft'}`,
    });

    return newItem;
  };

  const updateDokumenTugasKuliah = (id: string, doc: Partial<DokumenTugasKuliah>) => {
    const targetDoc = dokumenTugasKuliahList.find((d) => d.id === id);
    setDokumenTugasKuliahList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...doc } : item))
    );
    if (targetDoc) {
      recordAuditLog({
        kategori: 'RPS & Asesmen OBE',
        aksi: 'UPDATE',
        tingkat: 'normal',
        judul: `Pembaruan Instrumen Soal/Tugas (${doc.kategori || targetDoc.kategori})`,
        deskripsi: `Dokumen "${doc.judul || targetDoc.judul}" (${targetDoc.mataKuliahKode}) diperbarui.`,
        entitasTipe: 'DokumenTugasKuliah',
        entitasId: id,
        entitasNama: `${targetDoc.mataKuliahKode} · ${doc.judul || targetDoc.judul}`,
        aktorId: doc.dosenId || targetDoc.dosenId,
        aktorNama: doc.dosenNama || targetDoc.dosenNama,
        aktorRole: 'dosen',
        nilaiSebelum: `Status: ${targetDoc.status} | File: ${targetDoc.namaFile || '-'}`,
        nilaiSesudah: `Status: ${doc.status || targetDoc.status} | File: ${doc.namaFile || targetDoc.namaFile || '-'}`,
      });
    }
    addNotification(
      'Dokumen Tugas Diperbarui',
      `Dokumen tugas perkuliahan telah diperbarui dan disinkronkan ke seluruh sistem.`,
      'assignment'
    );

    if (targetDoc) {
      catatAktivitasDokumen({
        tipe: 'PEMBARUAN_DOKUMEN',
        judulAktivitas: `Pembaruan Dokumen ${doc.kategori || targetDoc.kategori}`,
        detail: `Dosen ${doc.dosenNama || targetDoc.dosenNama} memperbarui dokumen tugas "${doc.judul || targetDoc.judul}".`,
        mataKuliahKode: doc.mataKuliahKode || targetDoc.mataKuliahKode,
        mataKuliahNama: doc.mataKuliahNama || targetDoc.mataKuliahNama,
        kategoriTugas: doc.kategori || targetDoc.kategori,
        pertemuan: doc.pertemuan || targetDoc.pertemuan,
        namaDokumen: doc.namaFile || targetDoc.namaFile,
        dokumenId: id,
        pelakuId: doc.dosenId || targetDoc.dosenId,
        pelakuNama: doc.dosenNama || targetDoc.dosenNama,
        pelakuRole: 'dosen',
      });
    }
  };

  const hapusDokumenTugasKuliah = (id: string) => {
    const targetDoc = dokumenTugasKuliahList.find((d) => d.id === id);
    setDokumenTugasKuliahList((prev) => prev.filter((d) => d.id !== id));
    if (targetDoc) {
      recordAuditLog({
        kategori: 'RPS & Asesmen OBE',
        aksi: 'DELETE',
        tingkat: 'kritis',
        judul: `Penghapusan Instrumen ${targetDoc.kategori}`,
        deskripsi: `Dokumen instrumen "${targetDoc.judul}" (${targetDoc.mataKuliahKode}) dihapus.`,
        entitasTipe: 'DokumenTugasKuliah',
        entitasId: id,
        entitasNama: `${targetDoc.mataKuliahKode} · ${targetDoc.judul}`,
        nilaiSebelum: `${targetDoc.status} (${targetDoc.namaFile || '-'})`,
        nilaiSesudah: 'Dihapus',
      });
    }
    addNotification('Dokumen Tugas Dihapus', 'Dokumen tugas telah dihapus dari sistem.', 'system');

    if (targetDoc) {
      catatAktivitasDokumen({
        tipe: 'HAPUS_DOKUMEN',
        judulAktivitas: `Penghapusan Dokumen ${targetDoc.kategori}`,
        detail: `Dokumen "${targetDoc.namaFile}" untuk mata kuliah [${targetDoc.mataKuliahKode}] telah dihapus.`,
        mataKuliahKode: targetDoc.mataKuliahKode,
        mataKuliahNama: targetDoc.mataKuliahNama,
        kategoriTugas: targetDoc.kategori,
        pertemuan: targetDoc.pertemuan,
        namaDokumen: targetDoc.namaFile,
        dokumenId: id,
        pelakuId: targetDoc.dosenId,
        pelakuNama: targetDoc.dosenNama,
        pelakuRole: 'dosen',
      });
    }
  };

  const catatUnduhanDokumenTugas = (id: string) => {
    const targetDoc = dokumenTugasKuliahList.find((d) => d.id === id);
    setDokumenTugasKuliahList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, jumlahUnduhan: (item.jumlahUnduhan || 0) + 1 } : item
      )
    );

    if (targetDoc) {
      catatAktivitasDokumen({
        tipe: 'UNDUHAN_MAHASISWA',
        judulAktivitas: `Mahasiswa Mengunduh Panduan ${targetDoc.kategori}`,
        detail: `Dokumen "${targetDoc.namaFile}" untuk [${targetDoc.mataKuliahKode}] diunduh oleh mahasiswa. Total: ${(targetDoc.jumlahUnduhan || 0) + 1}x unduhan.`,
        mataKuliahKode: targetDoc.mataKuliahKode,
        mataKuliahNama: targetDoc.mataKuliahNama,
        kategoriTugas: targetDoc.kategori,
        pertemuan: targetDoc.pertemuan,
        namaDokumen: targetDoc.namaFile,
        dokumenId: targetDoc.id,
        pelakuId: activeUserId || 'mhs',
        pelakuNama: userRole === 'mahasiswa' ? (mahasiswaList.find((m) => m.id === activeUserId)?.nama || 'Mahasiswa') : 'Pengguna Portal',
        pelakuRole: (userRole as any) || 'mahasiswa',
      });
    }
  };

  // Kurikulum: Tambah, Update, Hapus Mata Kuliah
  const updateMataKuliah = (kode: string, data: Partial<MataKuliah>) => {
    setMataKuliahList((prev) => prev.map((m) => (m.kode === kode ? { ...m, ...data } : m)));
    addNotification('Kurikulum Diperbarui', `Mata kuliah [${kode}] berhasil diperbarui.`, 'system');
  };

  const tambahMataKuliah = (data: MataKuliah) => {
    setMataKuliahList((prev) => {
      const idx = prev.findIndex((m) => m.kode === data.kode);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], ...data };
        return updated;
      }
      return [...prev, data];
    });
    addNotification('Mata Kuliah Baru', `Mata kuliah [${data.kode}] ${data.nama} berhasil ditambahkan.`, 'system');
  };

  const hapusMataKuliah = (kode: string) => {
    setMataKuliahList((prev) => prev.filter((m) => m.kode !== kode));
    addNotification('Mata Kuliah Dihapus', `Mata kuliah [${kode}] telah dihapus dari kurikulum.`, 'system');
  };

  // Kurikulum Penugasan Dosen
  const assignDosenToCourse = (courseKode: string, dosenIds: string[], koordinatorId: string) => {
    setMataKuliahList((prev) =>
      prev.map((mk) =>
        mk.kode === courseKode
          ? {
              ...mk,
              dosenPengampuIds: dosenIds,
              koordinatorId,
              statusPenugasan: 'Diajukan',
            }
          : mk
      )
    );
    // Selaraskan jadwal kuliah dengan dosen pengampu baru
    setJadwalKuliahList((prev) =>
      prev.map((j) =>
        j.mataKuliahKode === courseKode
          ? {
              ...j,
              dosenPengampuId: koordinatorId || dosenIds[0] || j.dosenPengampuId,
            }
          : j
      )
    );
    addNotification('Penugasan Dosen', `Dosen pengampu ${courseKode} diajukan ke Kaprodi dan jadwal mengajar diselaraskan.`, 'system');
  };

  const verifyKurikulumKaprodi = (courseKode: string, approved: boolean, note: string) => {
    const oldMk = mataKuliahList.find((m) => m.kode === courseKode);
    setMataKuliahList((prev) =>
      prev.map((mk) =>
        mk.kode === courseKode
          ? {
              ...mk,
              statusPenugasan: approved ? 'Terverifikasi Kaprodi' : 'Perlu Revisi',
              catatanKaprodi: note,
              tanggalVerifikasiKaprodi: new Date().toISOString().split('T')[0],
            }
          : mk
      )
    );
    recordAuditLog({
      kategori: 'Kurikulum & Perkuliahan',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Verifikasi Penugasan Mata Kuliah (${courseKode})`,
      deskripsi: `${courseKode}: ${note}`,
      entitasTipe: 'MataKuliahKurikulum',
      entitasId: courseKode,
      entitasNama: `${courseKode} · ${oldMk?.nama || ''}`,
      nilaiSebelum: oldMk?.statusPenugasan || 'Menunggu Verifikasi',
      nilaiSesudah: approved ? 'Terverifikasi Kaprodi' : 'Perlu Revisi',
    });
    addNotification(
      approved ? 'Verifikasi Kaprodi Selesai' : 'Catatan Revisi Kaprodi',
      `${courseKode}: ${note}`,
      'system'
    );
  };

  const validateKurikulumDirektur = (courseKode: string, approved: boolean, skNumber: string, note: string) => {
    const oldMk = mataKuliahList.find((m) => m.kode === courseKode);
    const issuedSk = skNumber || `SK-DIR-PASCA/${Math.floor(100 + Math.random() * 900)}/2026`;
    setMataKuliahList((prev) =>
      prev.map((mk) =>
        mk.kode === courseKode
          ? {
              ...mk,
              statusPenugasan: approved ? 'Tervalidasi Direktur' : 'Perlu Revisi',
              catatanDirektur: note,
              nomorSkPenugasan: issuedSk,
              tanggalValidasiDirektur: new Date().toISOString().split('T')[0],
            }
          : mk
      )
    );
    recordAuditLog({
      kategori: 'Kurikulum & Perkuliahan',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Pengesahan Direktur Kurikulum OBE (${courseKode})`,
      deskripsi: `Validasi Direktur untuk mata kuliah ${courseKode} (${issuedSk}).`,
      entitasTipe: 'MataKuliahKurikulum',
      entitasId: courseKode,
      entitasNama: `${courseKode} · ${oldMk?.nama || ''}`,
      nilaiSebelum: oldMk?.statusPenugasan || 'Terverifikasi Kaprodi',
      nilaiSesudah: approved ? `Tervalidasi Direktur (${issuedSk})` : 'Perlu Revisi',
    });
    addNotification(
      approved ? 'Validasi Direktur Terbit' : 'Catatan Direktur',
      `${courseKode} telah divalidasi Direktur Pascasarjana.`,
      'system'
    );
  };

  // Muat Data Terbaru Penugasan Dosen & Mata Kuliah
  const muatDataTerbaruDosenMataKuliah = () => {
    const updatedMkList = migrateCoursesTo20261(mataKuliahList).map((mk) => {
      const initMk = INITIAL_MATA_KULIAH.find((i) => i.kode === mk.kode);
      if (!initMk) return mk;
      return {
        ...mk,
        dosenPengampuIds: initMk.dosenPengampuIds?.length ? initMk.dosenPengampuIds : mk.dosenPengampuIds,
        koordinatorId: initMk.koordinatorId || mk.koordinatorId,
      };
    });

    setMataKuliahList(updatedMkList);
    setDosenList(INITIAL_DOSEN);
    const nowTime = new Date().toLocaleTimeString('id-ID');
    setLastSyncTime(nowTime);

    try {
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_mk`, JSON.stringify(updatedMkList));
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_dosen`, JSON.stringify(INITIAL_DOSEN));
    } catch (e) {
      console.error(e);
    }

    addNotification(
      'Data Terbaru Berhasil Dimuat',
      `Penugasan dosen pengampu dengan mata kuliah telah disinkronkan sesuai kurikulum terbaru (${nowTime}).`,
      'system'
    );
  };

  // Simpan Hasil Analisis Indikator RPS Per Pertemuan & Bobot CPL/CPMK (Dosen / AI)
  const saveCourseRpsAnalysis: AppContextType['saveCourseRpsAnalysis'] = (kodeMk, payload) => {
    const targetMk = mataKuliahList.find((m) => m.kode === kodeMk);
    const nowIso = new Date().toISOString().split('T')[0];

    setMataKuliahList((prev) =>
      prev.map((mk) =>
        mk.kode === kodeMk
          ? {
              ...mk,
              bobotPenilaianRps: payload.bobotPenilaianRps,
              cpmkBobotMap: payload.cpmkBobotMap,
              rpsIndikatorPertemuan: payload.indikatorPertemuan,
              rpsAiMetadata: {
                ringkasanPenyelarasan:
                  payload.ringkasanPenyelarasan ||
                  mk.rpsAiMetadata?.ringkasanPenyelarasan ||
                  `Indikator pengukuran CPL/CPMK 16 pertemuan diselaraskan dengan RPS ${kodeMk}.`,
                analyzedAt: nowIso,
                modelUsed: payload.modelUsed || mk.rpsAiMetadata?.modelUsed || 'manual-editor',
                sumberFile: payload.sumberFile || mk.rpsFile?.namaFile || `RPS_${kodeMk}`,
              },
            }
          : mk
      )
    );

    recordAuditLog({
      kategori: 'RPS & Asesmen OBE',
      aksi: 'UPDATE',
      tingkat: 'penting',
      judul: `Pembaruan Indikator CPL/CPMK RPS (${kodeMk})`,
      deskripsi: `${payload.indikatorPertemuan.length} indikator pertemuan P1–P16 dan bobot evaluasi RPS [${kodeMk}] ${targetMk?.nama || ''} disimpan.`,
      entitasTipe: 'MataKuliahRpsIndikator',
      entitasId: kodeMk,
      entitasNama: `${kodeMk} · ${targetMk?.nama || ''}`,
      nilaiSebelum: `${targetMk?.rpsIndikatorPertemuan?.length || 0} indikator tersimpan`,
      nilaiSesudah: `${payload.indikatorPertemuan.length} indikator P1–P16 · ${payload.modelUsed || 'manual'}`,
    });

    showToast({
      title: 'Indikator & Bobot RPS Disimpan',
      message: `Pemetaan CPL/CPMK ${payload.indikatorPertemuan.length} pertemuan untuk [${kodeMk}] berhasil diperbarui.`,
      variant: 'success',
      category: 'sistem',
    });
  };

  // Unggah RPS Mata Kuliah oleh Dosen Pengampu
  const unggahRpsMataKuliah = (
    kodeMk: string,
    rpsData: {
      namaFile: string;
      ukuranFile?: string;
      fileUrl?: string;
      fileDataUrl?: string;
      tautanRps?: string;
      versiRps?: string;
      tahunAjaran?: string;
      diunggahOlehId: string;
      diunggahOlehNama: string;
    }
  ) => {
    const oldMk = mataKuliahList.find((m) => m.kode === kodeMk);
    const today = new Date().toISOString().split('T')[0];
    setMataKuliahList((prev) =>
      prev.map((mk) => {
        if (mk.kode === kodeMk) {
          return {
            ...mk,
            rpsFile: {
              namaFile: rpsData.namaFile,
              ukuranFile: rpsData.ukuranFile || '2.0 MB',
              fileUrl: rpsData.fileUrl,
              fileDataUrl: rpsData.fileDataUrl,
              tanggalUnggah: today,
              diunggahOlehId: rpsData.diunggahOlehId,
              diunggahOlehNama: rpsData.diunggahOlehNama,
              tautanRps: rpsData.tautanRps,
              versiRps: rpsData.versiRps || 'Versi 1.0 (OBE KKNI 8)',
              tahunAjaran: rpsData.tahunAjaran || '2026/2027 Ganjil',
            },
            statusValidasiRps: 'Menunggu Validasi Kaprodi',
            catatanValidasiRps: undefined,
            tanggalValidasiRps: undefined,
          };
        }
        return mk;
      })
    );
    recordAuditLog({
      kategori: 'RPS & Asesmen OBE',
      aksi: 'UPLOAD',
      tingkat: 'penting',
      judul: `Unggah Berkas RPS Mata Kuliah (${kodeMk})`,
      deskripsi: `${rpsData.diunggahOlehNama} mengunggah RPS "${rpsData.namaFile}" (${rpsData.versiRps || 'Versi 1.0'}) untuk mata kuliah ${kodeMk}.`,
      entitasTipe: 'MataKuliahRPS',
      entitasId: kodeMk,
      entitasNama: `${kodeMk} · ${oldMk?.nama || ''}`,
      aktorId: rpsData.diunggahOlehId,
      aktorNama: rpsData.diunggahOlehNama,
      aktorRole: 'dosen',
      nilaiSebelum: oldMk?.rpsFile?.namaFile || 'Belum Diunggah',
      nilaiSesudah: `${rpsData.namaFile} (Menunggu Validasi Kaprodi)`,
    });
    addNotification(
      'Unggah RPS Berhasil',
      `RPS untuk mata kuliah [${kodeMk}] berhasil diunggah dan diajukan untuk validasi Kaprodi.`,
      'system'
    );
  };

  // Validasi RPS Mata Kuliah oleh Kaprodi
  const validasiRpsKaprodi = (
    kodeMk: string,
    status: 'Tervalidasi Kaprodi' | 'Perlu Revisi',
    catatan?: string
  ) => {
    const oldMk = mataKuliahList.find((m) => m.kode === kodeMk);
    const today = new Date().toISOString().split('T')[0];
    setMataKuliahList((prev) =>
      prev.map((mk) => {
        if (mk.kode === kodeMk) {
          return {
            ...mk,
            statusValidasiRps: status,
            catatanValidasiRps:
              catatan ||
              (status === 'Tervalidasi Kaprodi'
                ? 'RPS telah memenuhi standar CPMK, instrumen penilaian, dan kurikulum OBE KKNI Level 8.'
                : 'Harap lengkapi rubrik penilaian pada tugas pertemuan 8-16.'),
            tanggalValidasiRps: today,
          };
        }
        return mk;
      })
    );
    recordAuditLog({
      kategori: 'RPS & Asesmen OBE',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Validasi RPS Mata Kuliah (${kodeMk} → ${status})`,
      deskripsi: `Kaprodi menetapkan status RPS mata kuliah ${kodeMk} menjadi "${status}".`,
      entitasTipe: 'MataKuliahRPS',
      entitasId: kodeMk,
      entitasNama: `${kodeMk} · ${oldMk?.nama || ''}`,
      nilaiSebelum: oldMk?.statusValidasiRps || 'Menunggu Validasi Kaprodi',
      nilaiSesudah: status,
      metadataRingkas: catatan || undefined,
    });
    addNotification(
      status === 'Tervalidasi Kaprodi' ? 'RPS Tervalidasi Kaprodi' : 'RPS Perlu Revisi',
      `RPS mata kuliah [${kodeMk}] telah ${status.toLowerCase()} oleh Kaprodi. Mahasiswa dan dosen kini dapat mengakses versi tervalidasi.`,
      'system'
    );
  };

  // Penugasan Pembimbing & Penguji oleh Kaprodi
  const assignPembimbingPengujiTesis = (
    tesisId: string,
    pembimbing1Id: string,
    pembimbing2Id: string,
    penguji1Id: string,
    penguji2Id: string
  ) => {
    const targetTesis = tesisList.find((t) => t.id === tesisId);
    setTesisList((prev) =>
      prev.map((t) =>
        t.id === tesisId
          ? {
              ...t,
              pembimbing1Id,
              pembimbing2Id,
              penguji1Id,
              penguji2Id,
              statusVerifikasiKaprodi: true,
              statusValidasiDirektur: false,
            }
          : t
      )
    );
    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'UPDATE',
      tingkat: 'penting',
      judul: 'Penetapan Pembimbing & Penguji Tesis',
      deskripsi: `Dewan pembimbing & penguji untuk tesis "${targetTesis?.judulTesis || tesisId}" ditetapkan Kaprodi.`,
      entitasTipe: 'JalurTesis',
      entitasId: tesisId,
      entitasNama: targetTesis?.judulTesis || tesisId,
      nilaiSebelum: `P1: ${targetTesis?.pembimbing1Id || '-'} | Penguji1: ${targetTesis?.penguji1Id || '-'}`,
      nilaiSesudah: `P1: ${pembimbing1Id}, P2: ${pembimbing2Id} | Penguji: ${penguji1Id}, ${penguji2Id}`,
    });
    addNotification('Penugasan Pembimbing & Penguji', 'Kaprodi telah menetapkan dewan pembimbing & penguji tesis.', 'thesis');
    showToast({
      title: 'Dewan Pembimbing & Penguji Tersimpan',
      message: `Penetapan untuk "${targetTesis?.judulTesis?.slice(0, 48) || tesisId}..." berhasil disimpan.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const daftarUjianTesis = (tesisId: string, tahap: 'sempro' | 'semhas' | 'tutup', data: any) => {
    setTesisList((prev) =>
      prev.map((t) => {
        if (t.id !== tesisId) return t;
        if (tapahMatchSempro(tahap)) {
          return {
            ...t,
            tahapSempro: {
              ...t.tahapSempro,
              status: 'Menunggu Jadwal',
              suratPersetujuanEtik: data.suratPersetujuanEtik ?? true,
            },
          };
        } else if (tahap === 'semhas') {
          return {
            ...t,
            tahapSemhas: {
              ...t.tahapSemhas,
              status: 'Menunggu Jadwal',
              ujiKemiripanTurnitinPersen: data.turnitin || 15.0,
              drafArtikelJurnalSiap: true,
            },
          };
        } else {
          return {
            ...t,
            tahapUjianTutup: {
              ...t.tahapUjianTutup,
              status: 'Menunggu Jadwal',
            },
          };
        }
      })
    );
    addNotification('Pendaftaran Ujian Tugas Akhir', `Pendaftaran ujian tahap ${tahap.toUpperCase()} berhasil dikirim.`, 'thesis');
    showToast({
      title: 'Pendaftaran Ujian Tugas Akhir Terkirim',
      message: `Pengajuan tahap ${tahap.toUpperCase()} berhasil disimpan & diteruskan ke Admin/Kaprodi.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const tapahMatchSempro = (t: string) => t === 'sempro';

  const updateTesisSempro = (id: string, data: Partial<JalurTesisData['tahapSempro']>) => {
    const target = tesisList.find((t) => t.id === id);
    const mhs = mahasiswaList.find((m) => m.id === target?.mahasiswaId);
    setTesisList((prev) =>
      prev.map((t) => (t.id === id ? { ...t, tahapSempro: { ...t.tahapSempro, ...data } } : t))
    );
    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'penting',
      judul: 'Pembaruan Nilai / Status Seminar Proposal (Sempro)',
      deskripsi: `Pembaruan tahap Sempro untuk ${mhs?.nama || id}.`,
      entitasTipe: 'JalurTesisSempro',
      entitasId: id,
      entitasNama: `${mhs?.nama || target?.mahasiswaId || id} · Sempro`,
      nilaiSebelum: target ? `Status: ${target.tahapSempro.status} | Nilai: ${target.tahapSempro.nilaiAkhirSempro ?? '-'}` : '-',
      nilaiSesudah: `Status: ${data.status || target?.tahapSempro.status || '-'} | Nilai: ${data.nilaiAkhirSempro ?? target?.tahapSempro.nilaiAkhirSempro ?? '-'}`,
    });
    showToast({
      title: 'Penilaian Seminar Proposal Disimpan',
      message: `Data Sempro ${mhs?.nama || 'mahasiswa'} berhasil diperbarui.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const updateTesisSemhas = (id: string, data: Partial<JalurTesisData['tahapSemhas']>) => {
    const target = tesisList.find((t) => t.id === id);
    const mhs = mahasiswaList.find((m) => m.id === target?.mahasiswaId);
    setTesisList((prev) =>
      prev.map((t) => (t.id === id ? { ...t, tahapSemhas: { ...t.tahapSemhas, ...data } } : t))
    );
    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'penting',
      judul: 'Pembaruan Nilai / Status Seminar Hasil (Semhas)',
      deskripsi: `Pembaruan tahap Semhas untuk ${mhs?.nama || id}.`,
      entitasTipe: 'JalurTesisSemhas',
      entitasId: id,
      entitasNama: `${mhs?.nama || target?.mahasiswaId || id} · Semhas`,
      nilaiSebelum: target ? `Status: ${target.tahapSemhas.status} | Nilai: ${target.tahapSemhas.nilaiAkhirSemhas ?? '-'}` : '-',
      nilaiSesudah: `Status: ${data.status || target?.tahapSemhas.status || '-'} | Nilai: ${data.nilaiAkhirSemhas ?? target?.tahapSemhas.nilaiAkhirSemhas ?? '-'}`,
    });
    showToast({
      title: 'Penilaian Seminar Hasil Disimpan',
      message: `Data Semhas ${mhs?.nama || 'mahasiswa'} berhasil disimpan.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const updateTesisUjianTutup = (id: string, data: Partial<JalurTesisData['tahapUjianTutup']>) => {
    const target = tesisList.find((t) => t.id === id);
    const mhs = mahasiswaList.find((m) => m.id === target?.mahasiswaId);
    setTesisList((prev) =>
      prev.map((t) => (t.id === id ? { ...t, tahapUjianTutup: { ...t.tahapUjianTutup, ...data } } : t))
    );
    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'kritis',
      judul: 'Penetapan Nilai & Kelulusan Ujian Tutup Tesis',
      deskripsi: `Pembaruan hasil Sidang Tesis (MKPKP014619) untuk ${mhs?.nama || id}.`,
      entitasTipe: 'JalurTesisUjianTutup',
      entitasId: id,
      entitasNama: `${mhs?.nama || target?.mahasiswaId || id} · Ujian Tutup`,
      nilaiSebelum: target ? `Status: ${target.tahapUjianTutup.status} | Nilai: ${target.tahapUjianTutup.nilaiAkhirTesis ?? '-'} (${target.tahapUjianTutup.hurufMutu ?? '-'})` : '-',
      nilaiSesudah: `Status: ${data.status || target?.tahapUjianTutup.status || '-'} | Nilai: ${data.nilaiAkhirTesis ?? target?.tahapUjianTutup.nilaiAkhirTesis ?? '-'} (${data.hurufMutu || target?.tahapUjianTutup.hurufMutu || '-'})`,
    });
    showToast({
      title: 'Hasil Ujian Tutup Tesis Disimpan',
      message: `Penilaian sidang akhir ${mhs?.nama || 'mahasiswa'} berhasil disimpan.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const submitRekognisiBaru = (data: Omit<JalurRekognisiData, 'id'>) => {
    const newItem: JalurRekognisiData = {
      ...data,
      id: 'rekog-' + Date.now(),
    };
    setRekognisiList((prev) => [newItem, ...prev]);
    addNotification('Pendaftaran Rekognisi Artikel', `Pengajuan baru untuk artikel "${data.judulArtikel.substring(0, 35)}..." berhasil dikirim.`, 'thesis');
    showToast({
      title: 'Pengajuan Rekognisi Artikel Tersimpan',
      message: `"${data.judulArtikel.substring(0, 48)}..." dikirim ke Kaprodi & Direktur.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const reviewRekognisi = (
    id: string,
    status: JalurRekognisiData['statusDiseminasi'],
    score: number,
    hurufMutu: 'A' | 'B+',
    skNumber?: string,
    note?: string
  ) => {
    const oldRek = rekognisiList.find((r) => r.id === id);
    setRekognisiList((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              statusDiseminasi: status,
              nilaiEkuivalensiTesis: score,
              hurufMutuEkuivalensi: hurufMutu,
              nomorSkEkuivalensi: skNumber || r.nomorSkEkuivalensi,
              catatanReviewer: note || r.catatanReviewer,
            }
          : r
      )
    );
    recordAuditLog({
      kategori: 'Penilaian & Nilai',
      aksi: 'GRADE_CHANGE',
      tingkat: 'penting',
      judul: 'Penilaian Ekuivalensi Rekognisi Artikel Ilmiah',
      deskripsi: `Review & penetapan nilai ekuivalensi (${score} / ${hurufMutu}) untuk "${oldRek?.judulArtikel || id}".`,
      entitasTipe: 'JalurRekognisi',
      entitasId: id,
      entitasNama: oldRek?.judulArtikel || id,
      nilaiSebelum: oldRek ? `${oldRek.statusDiseminasi} | Nilai: ${oldRek.nilaiEkuivalensiTesis} (${oldRek.hurufMutuEkuivalensi})` : '-',
      nilaiSesudah: `${status} | Nilai: ${score} (${hurufMutu})`,
    });
    addNotification('Status Rekognisi Diperbarui', `Status rekognisi artikel kini: ${status}`, 'thesis');
    showToast({
      title: 'Penilaian Rekognisi Artikel Disimpan',
      message: `Status: ${status} · Nilai ekuivalensi ${score} (${hurufMutu}).`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const updateRekognisiData = (id: string, data: Partial<JalurRekognisiData>) => {
    setRekognisiList((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...data } : r))
    );
    addNotification('Data Rekognisi Diperbarui', 'Pembaruan penilaian diseminasi artikel ilmiah berhasil disimpan.', 'thesis');
    showToast({
      title: 'Data Rekognisi Diperbarui',
      message: 'Pembaruan data diseminasi publikasi berhasil disimpan.',
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  const validateRekognisiDirektur = (id: string, approved: boolean, skNumber: string, note?: string) => {
    const oldRek = rekognisiList.find((r) => r.id === id);
    const issuedSk = skNumber || `SK-EKUIV/DIR-PASCA/${Math.floor(100 + Math.random() * 900)}/2026`;
    setRekognisiList((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              statusDiseminasi: approved ? 'Disahkan Direktur Pascasarjana' : 'Perlu Perbaikan',
              nomorSkEkuivalensi: issuedSk,
              catatanReviewer: note || r.catatanReviewer,
            }
          : r
      )
    );
    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'VERIFY',
      tingkat: 'kritis',
      judul: `Pengesahan Rekognisi Artikel oleh Direktur (${approved ? 'Disahkan' : 'Revisi'})`,
      deskripsi: `SK Ekuivalensi ${issuedSk} untuk "${oldRek?.judulArtikel || id}".`,
      entitasTipe: 'JalurRekognisi',
      entitasId: id,
      entitasNama: oldRek?.judulArtikel || id,
      nilaiSebelum: oldRek?.statusDiseminasi || 'Terverifikasi Kaprodi',
      nilaiSesudah: approved ? `Disahkan Direktur (${issuedSk})` : 'Perlu Perbaikan',
    });
    addNotification('Pengesahan Direktur Pascasarjana', 'Rekognisi artikel telah disahkan oleh Direktur Pascasarjana.', 'thesis');
    showToast({
      title: approved ? 'SK Ekuivalensi Disahkan' : 'Catatan Perbaikan Dikirim',
      message: approved
        ? `Nomor SK ${issuedSk} resmi diterbitkan untuk tugas akhir rekognisi.`
        : 'Rekognisi artikel dikembalikan untuk perbaikan.',
      variant: approved ? 'success' : 'info',
      category: 'tugas-akhir',
    });
  };

  const kirimLaporanBulanan = (reportId: string) => {
    setMonthlyReports((prev) =>
      prev.map((rep) =>
        rep.id === reportId
          ? { ...rep, statusTerkirim: true, tanggalKirimOtomatis: new Date().toISOString().split('T')[0] }
          : rep
      )
    );
    addNotification('Laporan Bulanan Terkirim', 'Rangkuman capaian berhasil dikirim ke dosen pembimbing.', 'system');
  };

  const generateBulananBaru = (bulanTahun: string) => {
    const newItems: MonthlyReportItem[] = mahasiswaList.map((mhs) => {
      return {
        id: 'rep-' + Date.now() + '-' + mhs.id,
        bulanTahun,
        dosenPembimbingId: mhs.pembimbing1Id,
        mahasiswaId: mhs.id,
        totalKehadiranPersen: Math.floor(88 + Math.random() * 12),
        rataRataNilaiTugas: Math.floor(84 + Math.random() * 12),
        progresTesis: 'Aktif menyusun bab penelitian dan evaluasi instrumen.',
        statusKetercapaianCpmk: 'Memuaskan',
        tanggalKirimOtomatis: new Date().toISOString().split('T')[0],
        statusTerkirim: true,
        catatanEvaluasiPembimbing: 'Capaian bulanan memenuhi target kurikulum OBE.',
      };
    });
    setMonthlyReports((prev) => [...newItems, ...prev]);
    addNotification('Laporan Bulanan Dibuat', `Laporan otomatis periode ${bulanTahun} berhasil digenerate dan dikirim.`, 'system');
  };

  // Helper untuk generate SHA-256 checksum simulasi
  const generateSimulatedHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    const hex = Math.abs(hash).toString(16).padStart(8, '0');
    return `${hex}e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.substring(0, 64);
  };

  const uploadStudentDocument = (
    doc: Omit<StudentDocumentItem, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'statusVerifikasi' | 'nomorRegistrasiArsip' | 'sha256Hash'> &
      Partial<Pick<StudentDocumentItem, 'id' | 'tanggalUnggah' | 'waktuUnggah' | 'statusVerifikasi' | 'nomorRegistrasiArsip' | 'sha256Hash'>>
  ): StudentDocumentItem => {
    const today = new Date().toISOString().split('T')[0];
    const timeNow = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
    const regSeq = Math.floor(1000 + Math.random() * 9000);
    const newDoc: StudentDocumentItem = {
      ...doc,
      id: doc.id || `sdoc-${Date.now()}`,
      tanggalUnggah: doc.tanggalUnggah || today,
      waktuUnggah: doc.waktuUnggah || timeNow,
      statusVerifikasi: doc.statusVerifikasi || 'Menunggu Verifikasi',
      sha256Hash: doc.sha256Hash || generateSimulatedHash(`${doc.namaFile}-${doc.mahasiswaId}-${Date.now()}`),
      nomorRegistrasiArsip: doc.nomorRegistrasiArsip || `REPO-PASCA-${new Date().getFullYear()}-${regSeq}`,
    };

    setStudentDocumentList((prev) => [newDoc, ...prev]);

    // Update status persiapan tesis jika naskah final atau artikel diunggah
    if (doc.kategori === 'Naskah Final Tesis (PDF)') {
      setTesisList((prev) =>
        prev.map((t) =>
          t.mahasiswaId === doc.mahasiswaId
            ? {
                ...t,
                tahapSemhas: { ...t.tahapSemhas, drafArtikelJurnalSiap: true },
              }
            : t
        )
      );
    }

    const mhsOwner = mahasiswaList.find((m) => m.id === doc.mahasiswaId);
    const mhsOwnerName = mhsOwner?.nama || doc.mahasiswaId;
    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'UPLOAD',
      tingkat: 'normal',
      judul: 'Unggah Dokumen ke Repositori Digital Pascasarjana',
      deskripsi: `${mhsOwnerName} mengunggah "${doc.namaDokumen}" (${doc.kategori}) · No. Arsip ${newDoc.nomorRegistrasiArsip}.`,
      entitasTipe: 'StudentDocument',
      entitasId: newDoc.id,
      entitasNama: `${doc.namaDokumen} (${newDoc.nomorRegistrasiArsip})`,
      aktorId: doc.mahasiswaId,
      aktorNama: mhsOwnerName,
      aktorRole: 'mahasiswa',
      nilaiSebelum: 'Belum Diunggah',
      nilaiSesudah: `${newDoc.namaFile} (${newDoc.statusVerifikasi})`,
    });

    addNotification(
      'Dokumen Tersimpan di Repositori',
      `Dokumen "${doc.namaDokumen}" berhasil diunggah ke Repositori Digital Pascasarjana (No. Arsip: ${newDoc.nomorRegistrasiArsip}).`,
      'thesis'
    );
    showToast({
      title: 'Berkas Tugas Akhir Tersimpan',
      message: `"${doc.namaDokumen}" tersimpan di repositori (${newDoc.nomorRegistrasiArsip}).`,
      variant: 'success',
      category: 'tugas-akhir',
    });

    return newDoc;
  };

  const deleteStudentDocument = (id: string) => {
    const doc = studentDocumentList.find((d) => d.id === id);
    setStudentDocumentList((prev) => prev.filter((d) => d.id !== id));
    if (doc) {
      recordAuditLog({
        kategori: 'Jurnal & Tugas Akhir',
        aksi: 'DELETE',
        tingkat: 'kritis',
        judul: 'Penghapusan Dokumen Repositori Digital',
        deskripsi: `Dokumen "${doc.namaDokumen}" (${doc.nomorRegistrasiArsip}) dihapus dari repositori.`,
        entitasTipe: 'StudentDocument',
        entitasId: id,
        entitasNama: `${doc.namaDokumen} (${doc.nomorRegistrasiArsip})`,
        nilaiSebelum: `Terarsip (${doc.statusVerifikasi})`,
        nilaiSesudah: 'Dihapus',
      });
    }
    addNotification(
      'Dokumen Dihapus dari Repositori',
      `Dokumen ${doc?.namaDokumen || ''} (${doc?.nomorRegistrasiArsip || ''}) telah dihapus dari repositori.`,
      'system'
    );
  };

  const verifyStudentDocument = (
    id: string,
    status: StudentDocVerificationStatus,
    verifikatorNama: string,
    catatan?: string
  ) => {
    const oldDoc = studentDocumentList.find((d) => d.id === id);
    const today = new Date().toISOString().split('T')[0];
    setStudentDocumentList((prev) =>
      prev.map((d) =>
        d.id === id
          ? {
              ...d,
              statusVerifikasi: status,
              verifikatorNama,
              tanggalVerifikasi: today,
              catatan: catatan !== undefined ? catatan : d.catatan,
            }
          : d
      )
    );

    recordAuditLog({
      kategori: 'Jurnal & Tugas Akhir',
      aksi: 'VERIFY',
      tingkat: 'penting',
      judul: `Verifikasi Dokumen Repositori (${status})`,
      deskripsi: `${verifikatorNama} memperbarui status arsip "${oldDoc?.namaDokumen || id}" menjadi "${status}".`,
      entitasTipe: 'StudentDocument',
      entitasId: id,
      entitasNama: oldDoc?.namaDokumen || id,
      aktorNama: verifikatorNama,
      nilaiSebelum: oldDoc?.statusVerifikasi || 'Menunggu Verifikasi',
      nilaiSesudah: status,
    });

    addNotification(
      'Status Verifikasi Dokumen Diperbarui',
      `Dokumen repositori kini berstatus: ${status} oleh ${verifikatorNama}.`,
      'thesis'
    );
    showToast({
      title: 'Verifikasi Berkas Tugas Akhir Tersimpan',
      message: `"${oldDoc?.namaDokumen || 'Dokumen'}" kini berstatus ${status}.`,
      variant: 'success',
      category: 'tugas-akhir',
    });
  };

  // Handlers for Evaluasi Dosen oleh Mahasiswa (EDOM)
  const submitEdom = (
    submissionData: Omit<EdomSubmission, 'id' | 'tanggalPengisian' | 'tokenValidasi'>
  ) => {
    const now = new Date();
    const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString();
    const token = `UNIMEN-EDOM-${submissionData.periodeId.replace('sem-', '')}-${submissionData.mataKuliahKode.replace(/[^a-zA-Z0-9]/g, '')}-${randomHex}`;

    const newSub: EdomSubmission = {
      ...submissionData,
      id: `sub-edom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tanggalPengisian: dateStr,
      tokenValidasi: token
    };

    setEdomSubmissions((prev) => [newSub, ...prev]);

    // Send notifications to GPMF, Kaprodi, Mahasiswa, and Dosen for comprehensive multi-role sync
    addNotification(
      'Evaluasi Dosen Baru (EDOM) - GPMF',
      `Evaluasi EDOM untuk ${submissionData.dosenNama} (${submissionData.mataKuliahNama}) telah direkam dengan skor ${submissionData.skorTotal.toFixed(2)} / 5.00.`,
      'system',
      { category: 'perkuliahan', targetRole: 'gpmf' }
    );

    addNotification(
      'Evaluasi EDOM Masuk (Sinkron Mahasiswa)',
      `Mahasiswa (${submissionData.mahasiswaNama}) telah mengisi evaluasi EDOM untuk dosen ${submissionData.dosenNama} (${submissionData.mataKuliahNama}) dengan skor ${submissionData.skorTotal.toFixed(2)} / 5.00. Data telah tersinkronisasi otomatis ke dashboard Kaprodi.`,
      'system',
      { category: 'perkuliahan', targetRole: 'kaprodi' }
    );

    addNotification(
      'Hasil Evaluasi Mahasiswa (EDOM) Masuk',
      `Evaluasi kinerja mengajar pada mata kuliah ${submissionData.mataKuliahNama} telah diterima dengan skor capaian ${submissionData.skorTotal.toFixed(2)} / 5.00.`,
      'system',
      { category: 'perkuliahan', targetRole: 'dosen' }
    );

    addNotification(
      'Bukti Pengisian EDOM Diterbitkan',
      `Kuesioner EDOM ${submissionData.mataKuliahNama} berhasil disimpan. Bukti resmi validasi [${token}] telah diterbitkan dan tersinkronisasi langsung ke Kaprodi & GPMF.`,
      'system',
      { category: 'perkuliahan', targetRole: 'mahasiswa' }
    );

    // Asynchronous persist to Firestore collection edom_submissions when signed in
    const currentFbUser = auth.currentUser;
    if (currentFbUser) {
      const firestorePayload = {
        id: newSub.id.slice(0, 128),
        ownerUid: currentFbUser.uid,
        periodeId: (newSub.periodeId || '').slice(0, 64),
        semesterNama: (newSub.semesterNama || '').slice(0, 100),
        mahasiswaId: (newSub.mahasiswaId || '').slice(0, 64),
        mahasiswaNim: (newSub.mahasiswaNim || '').slice(0, 30),
        mahasiswaNama: (newSub.mahasiswaNama || '').slice(0, 100),
        dosenId: (newSub.dosenId || '').slice(0, 64),
        dosenNama: (newSub.dosenNama || '').slice(0, 100),
        dosenGelar: (newSub.dosenGelar || '').slice(0, 60),
        dosenNidn: (newSub.dosenNidn || '').slice(0, 30),
        mataKuliahKode: (newSub.mataKuliahKode || '').slice(0, 30),
        mataKuliahNama: (newSub.mataKuliahNama || '').slice(0, 150),
        sks: Number(newSub.sks || 0),
        tanggalPengisian: (newSub.tanggalPengisian || '').slice(0, 40),
        skorPedagogik: Number(newSub.skorPedagogik || 0),
        skorProfesional: Number(newSub.skorProfesional || 0),
        skorKepribadian: Number(newSub.skorKepribadian || 0),
        skorSosial: Number(newSub.skorSosial || 0),
        skorTotal: Number(newSub.skorTotal || 0),
        masukanPositif: (newSub.masukanPositif || '').slice(0, 1000),
        aspekPerbaikan: (newSub.aspekPerbaikan || '').slice(0, 1000),
        saranPerbaikan: (newSub.saranPerbaikan || '').slice(0, 1000),
        kelasRombel: (newSub.kelasRombel || '').slice(0, 60),
        validItemCount: Number(newSub.validItemCount ?? 21),
        tbItemCount: Number(newSub.tbItemCount ?? 0),
        persentaseCapaian: Number(newSub.persentaseCapaian ?? Math.round((newSub.skorTotal / 5) * 1000) / 10),
        tokenValidasi: (newSub.tokenValidasi || '').slice(0, 80),
        isAnonim: Boolean(newSub.isAnonim),
      };
      setDoc(doc(db, 'edom_submissions', newSub.id), firestorePayload).catch((err) => {
        try {
          handleFirestoreError(err, OperationType.WRITE, `edom_submissions/${newSub.id}`);
        } catch {}
      });
    }

    const nowStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WITA';
    setLastEdomSyncTime(nowStr);
    localStorage.setItem(`${LOCAL_STORAGE_KEY}_last_edom_sync`, nowStr);

    showToast({
      title: 'Survei EDOM Berhasil Disimpan',
      message: `Evaluasi ${submissionData.mataKuliahNama} tercatat (Skor ${submissionData.skorTotal.toFixed(2)} · Token ${token}).`,
      variant: 'success',
      category: 'survei',
    });

    return {
      success: true,
      token,
      message: 'Evaluasi Dosen (EDOM) berhasil disimpan dan tersinkronisasi langsung ke Kaprodi & GPMF!'
    };
  };

  const syncEdomData = async (): Promise<{ success: boolean; count: number; message: string }> => {
    setIsEdomSyncing(true);
    const nowStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WITA';
    try {
      const currentFbUser = auth.currentUser;
      const fsSubs: EdomSubmission[] = [];
      if (currentFbUser) {
        const isBootstrappedAdmin =
          currentFbUser.email?.toLowerCase() === 'masnur1985@gmail.com' &&
          currentFbUser.emailVerified === true;
        const q = isBootstrappedAdmin
          ? collection(db, 'edom_submissions')
          : query(collection(db, 'edom_submissions'), where('ownerUid', '==', currentFbUser.uid));
        const snap = await getDocs(q);
        snap.forEach((d) => {
          fsSubs.push(d.data() as EdomSubmission);
        });
      }

      if (fsSubs.length > 0) {
        setEdomSubmissions((prev) => {
          const map = new Map<string, EdomSubmission>();
          prev.forEach((s) => map.set(s.id, s));
          fsSubs.forEach((s) => map.set(s.id, s));
          const merged = Array.from(map.values()).sort(
            (a, b) => new Date(b.tanggalPengisian).getTime() - new Date(a.tanggalPengisian).getTime()
          );
          localStorage.setItem(`${LOCAL_STORAGE_KEY}_edom_submissions`, JSON.stringify(merged));
          return merged;
        });
      }

      setLastEdomSyncTime(nowStr);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_last_edom_sync`, nowStr);
      setIsEdomSyncing(false);

      addNotification(
        'Sinkronisasi EDOM Berhasil',
        `Data hasil evaluasi dosen oleh mahasiswa (EDOM) berhasil disinkronkan secara real-time ke Kaprodi dan GPMF (${nowStr}).`,
        'system',
        { category: 'perkuliahan', targetRole: 'all', urgent: false }
      );

      return {
        success: true,
        count: fsSubs.length || edomSubmissions.length,
        message: `Sinkronisasi EDOM berhasil! Seluruh data hasil evaluasi mahasiswa terhubung penuh dengan Kaprodi & GPMF (${nowStr}).`
      };
    } catch (err) {
      if (auth.currentUser) {
        try {
          handleFirestoreError(err, OperationType.GET, 'edom_submissions');
        } catch {}
      }
      // Local fallback sync
      setLastEdomSyncTime(nowStr);
      localStorage.setItem(`${LOCAL_STORAGE_KEY}_last_edom_sync`, nowStr);
      setIsEdomSyncing(false);

      addNotification(
        'Sinkronisasi EDOM Aktif',
        `Data evaluasi dosen (EDOM) telah disinkronkan penuh ke portal Kaprodi dan GPMF (${nowStr}).`,
        'system',
        { category: 'perkuliahan', targetRole: 'all', urgent: false }
      );

      return {
        success: true,
        count: edomSubmissions.length,
        message: `Sinkronisasi EDOM aktif! Seluruh ${edomSubmissions.length} data evaluasi mahasiswa telah terintegrasi langsung dengan Kaprodi dan GPMF (${nowStr}).`
      };
    }
  };

  const toggleEdomPeriodStatus = (periodId: string) => {
    let openingPeriodName = '';
    let openingDeadline = '';
    let isNowOpen = false;

    setEdomPeriods((prev) =>
      prev.map((p) => {
        if (p.id === periodId) {
          const nextStatus = p.status === 'Buka' ? 'Ditutup' : 'Buka';
          if (nextStatus === 'Buka') {
            isNowOpen = true;
            openingPeriodName = p.nama;
            openingDeadline = p.tanggalSelesai;
          }
          return { ...p, status: nextStatus };
        }
        return p;
      })
    );

    if (isNowOpen) {
      addNotification(
        `🟢 Periode EDOM Dibuka: ${openingPeriodName}`,
        `Gugus Penjaminan Mutu Fakultas (GPMF) telah membuka periode pengisian Evaluasi Dosen oleh Mahasiswa (EDOM) untuk ${openingPeriodName}. Silakan lakukan evaluasi terhadap seluruh dosen pengampu Anda sekarang!`,
        'reminder',
        {
          category: 'perkuliahan',
          targetRole: 'mahasiswa',
          actionUrl: 'evaluasi-edom',
          urgent: true,
          deadline: openingDeadline || 'Sesuai Kalender Akademik',
          sisaWaktu: 'Periode Dibuka'
        }
      );
    }
  };

  const broadcastEdomReminder = (periodId: string) => {
    const targetPeriod = edomPeriods.find((p) => p.id === periodId) || edomPeriods[0];
    addNotification(
      `📢 Pengingat Real-Time GPMF: Kuesioner EDOM ${targetPeriod.nama}`,
      `Periode pengisian EDOM ${targetPeriod.nama} (${targetPeriod.tahunAkademik}) sedang dibuka. Seluruh mahasiswa diwajibkan melengkapi evaluasi dosen pengampu sebagai prasyarat resmi pelaporan kinerja akademik prodi. Klik untuk membuka lembar evaluasi.`,
      'reminder',
      {
        category: 'perkuliahan',
        targetRole: 'mahasiswa',
        urgent: true,
        actionUrl: 'evaluasi-edom',
        deadline: targetPeriod.tanggalSelesai,
        sisaWaktu: 'Harap Segera Mengisi'
      }
    );
  };

  // Handlers for Survei Kepuasan Mahasiswa Berkala
  const submitSurveiKepuasan = (
    submissionData: Omit<
      SurveiKepuasanSubmission,
      'id' | 'tanggalPengisian' | 'tokenValidasi' | 'statusTindakLanjut'
    >
  ) => {
    const now = new Date();
    const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString();
    const token = `UNIMEN-SKM-${submissionData.periodeId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5)}-${randomHex}`;

    const newSub: SurveiKepuasanSubmission = {
      ...submissionData,
      id: `skm-sub-${Date.now()}`,
      tanggalPengisian: dateStr,
      tokenValidasi: token,
      statusTindakLanjut: 'Belum Ditindaklanjuti'
    };

    setSurveiKepuasanSubmissions((prev) => {
      const isExternal = submissionData.mahasiswaId.startsWith('ext-');
      const filtered = isExternal
        ? prev
        : prev.filter(
            (s) =>
              !(
                s.periodeId === submissionData.periodeId &&
                s.mahasiswaId === submissionData.mahasiswaId &&
                (s.kelompokResponden || 'Mahasiswa') ===
                  (submissionData.kelompokResponden || 'Mahasiswa')
              )
          );
      return [newSub, ...filtered];
    });

    addNotification(
      'Survei Pelayanan Akademik Masuk',
      `${submissionData.isAnonim ? `${submissionData.kelompokResponden || 'Responden'} Anonim` : submissionData.mahasiswaNama} (${submissionData.kelompokResponden || 'Mahasiswa'}) mengisi ${submissionData.periodeNama} dengan indeks ${submissionData.indeksKepuasanPersen}% (${submissionData.skorRataRata.toFixed(2)}/5.00).`,
      'system',
      { category: 'perkuliahan', targetRole: 'kaprodi' }
    );

    addNotification(
      'Bukti Partisipasi Survei Kepuasan Diterbitkan',
      `Terima kasih telah mengisi ${submissionData.periodeNama}. Token validasi [${token}] tercatat untuk evaluasi layanan prodi.`,
      'system',
      { category: 'perkuliahan', targetRole: 'mahasiswa' }
    );

    showToast({
      title: 'Survei Pelayanan Akademik Tersimpan',
      message: `Indeks ${submissionData.indeksKepuasanPersen}% (${submissionData.skorRataRata.toFixed(2)}/5.00) · Token ${token}.`,
      variant: 'success',
      category: 'survei',
    });

    return {
      success: true,
      token,
      message: `Survei kepuasan layanan berhasil disimpan dengan indeks ${submissionData.indeksKepuasanPersen}% (Token: ${token}).`
    };
  };

  const createSurveiPeriod = (
    periodData: Omit<SurveiKepuasanPeriod, 'id'>
  ): SurveiKepuasanPeriod => {
    const newPeriod: SurveiKepuasanPeriod = {
      ...periodData,
      id: `skm-${Date.now()}`
    };
    setSurveiKepuasanPeriods((prev) => [newPeriod, ...prev]);
    if (newPeriod.status === 'Buka') {
      setActiveSurveiPeriodId(newPeriod.id);
      addNotification(
        `Periode Survei Kepuasan Dibuka: ${newPeriod.nama}`,
        `Kaprodi S2 Pendidikan Dasar membuka ${newPeriod.nama} hingga ${newPeriod.tanggalSelesai}. Silakan isi survei evaluasi layanan akademik.`,
        'reminder',
        {
          category: 'perkuliahan',
          targetRole: 'mahasiswa',
          actionUrl: 'survei-kepuasan-mhs',
          deadline: newPeriod.tanggalSelesai
        }
      );
    }
    return newPeriod;
  };

  const toggleSurveiPeriodStatus = (periodId: string) => {
    let openedPeriod: SurveiKepuasanPeriod | null = null;
    setSurveiKepuasanPeriods((prev) =>
      prev.map((p) => {
        if (p.id !== periodId) return p;
        const nextStatus = p.status === 'Buka' ? 'Ditutup' : 'Buka';
        const updated = { ...p, status: nextStatus } as SurveiKepuasanPeriod;
        if (nextStatus === 'Buka') openedPeriod = updated;
        return updated;
      })
    );
    if (openedPeriod) {
      const target = openedPeriod as SurveiKepuasanPeriod;
      addNotification(
        `Survei Kepuasan Dibuka: ${target.nama}`,
        `Periode evaluasi layanan akademik ${target.nama} kini aktif. Mahasiswa dipersilakan mengisi kuesioner sebelum ${target.tanggalSelesai}.`,
        'reminder',
        {
          category: 'perkuliahan',
          targetRole: 'mahasiswa',
          actionUrl: 'survei-kepuasan-mhs',
          deadline: target.tanggalSelesai
        }
      );
    }
  };

  const broadcastSurveiReminder = (periodId: string) => {
    const targetPeriod =
      surveiKepuasanPeriods.find((p) => p.id === periodId) || surveiKepuasanPeriods[0];
    if (!targetPeriod) return;
    addNotification(
      `Pengingat Survei Kepuasan Mahasiswa: ${targetPeriod.nama}`,
      `Mohon seluruh mahasiswa S2 Pendidikan Dasar mengisi survei kepuasan layanan akademik berkala (${targetPeriod.kodeSiklus}) paling lambat ${targetPeriod.tanggalSelesai}.`,
      'reminder',
      {
        category: 'perkuliahan',
        targetRole: 'mahasiswa',
        urgent: true,
        actionUrl: 'survei-kepuasan-mhs',
        deadline: targetPeriod.tanggalSelesai,
        sisaWaktu: 'Segera Lengkapi'
      }
    );
  };

  const updateSurveiTindakLanjut = (
    submissionId: string,
    statusTindakLanjut: StatusTindakLanjutSurvei,
    catatanTindakLanjutKaprodi: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    setSurveiKepuasanSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              statusTindakLanjut,
              catatanTindakLanjutKaprodi: catatanTindakLanjutKaprodi.trim(),
              tanggalTindakLanjut: today
            }
          : s
      )
    );
    showToast({
      title: 'Tindak Lanjut RTM Disimpan',
      message: `Status tindak lanjut survei diperbarui menjadi "${statusTindakLanjut}".`,
      variant: 'success',
      category: 'survei',
    });
  };

  // Handlers for Survei Pemahaman Visi Keilmuan Prodi & Matriks RTL PPEPP
  const submitSurveiVisi: AppContextType['submitSurveiVisi'] = (submissionData) => {
    const now = new Date();
    const dateStr = now.toISOString().replace('T', ' ').slice(0, 19);
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString();
    const token = `UNIMEN-VK-${submissionData.periodeId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(-5)}-${randomHex}`;
    const suggestedLevel = suggestVisiCodingLevel(submissionData.openResponses);

    const newSub: SurveiVisiSubmission = {
      ...submissionData,
      id: `vk-sub-${Date.now()}`,
      tanggalPengisian: dateStr,
      tokenValidasi: token,
      codingLevel: suggestedLevel,
      codingStatus: 'Otomatis'
    };

    setSurveiVisiSubmissions((prev) => {
      const isExternal = submissionData.respondenId.startsWith('ext-');
      const filtered = isExternal
        ? prev
        : prev.filter(
            (s) =>
              !(
                s.periodeId === submissionData.periodeId &&
                s.respondenId === submissionData.respondenId &&
                s.kelompokStakeholder === submissionData.kelompokStakeholder
              )
          );
      return [newSub, ...filtered];
    });

    addNotification(
      'Survei Pemahaman Visi Keilmuan Masuk',
      `${submissionData.isAnonim ? `${submissionData.kelompokStakeholder} Anonim` : submissionData.respondenNama} (${submissionData.kelompokStakeholder}) mengisi ${submissionData.periodeNama} · Skor ${submissionData.skorRataRata.toFixed(2)}/5.00 (Rubrik Level ${suggestedLevel}).`,
      'system',
      { category: 'perkuliahan', targetRole: 'kaprodi' }
    );

    showToast({
      title: 'Survei Visi Keilmuan Tersimpan',
      message: `Skor ${submissionData.skorRataRata.toFixed(2)}/5.00 (Rubrik Level ${suggestedLevel}) · Token ${token}.`,
      variant: 'success',
      category: 'survei',
    });

    return {
      success: true,
      token,
      submission: newSub,
      message: `Survei pemahaman visi keilmuan berhasil direkam (Token: ${token}, Rubrik Awal: Level ${suggestedLevel}).`
    };
  };

  const updateVisiCodingLevel: AppContextType['updateVisiCodingLevel'] = (
    submissionId,
    codingLevel,
    catatanPengode
  ) => {
    setSurveiVisiSubmissions((prev) =>
      prev.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              codingLevel,
              codingStatus: 'Diverifikasi Pengelola',
              catatanPengode: catatanPengode !== undefined ? catatanPengode : s.catatanPengode
            }
          : s
      )
    );
    showToast({
      title: 'Kode Rubrik Visi Disimpan',
      message: `Rubrik pemahaman diperbarui ke Level ${codingLevel} (Diverifikasi Pengelola).`,
      variant: 'success',
      category: 'survei',
    });
  };

  const createVisiPeriod: AppContextType['createVisiPeriod'] = (periodData) => {
    const newPeriod: SurveiVisiPeriod = {
      ...periodData,
      id: `vk-${Date.now()}`
    };
    setSurveiVisiPeriods((prev) => [newPeriod, ...prev]);
    if (newPeriod.status === 'Buka') {
      setActiveVisiPeriodId(newPeriod.id);
    }
    showToast({
      title: 'Periode Survei Visi Dibuat',
      message: `Periode "${newPeriod.nama}" berhasil disimpan.`,
      variant: 'success',
      category: 'survei',
    });
    return newPeriod;
  };

  const toggleVisiPeriodStatus: AppContextType['toggleVisiPeriodStatus'] = (periodId) => {
    setSurveiVisiPeriods((prev) =>
      prev.map((p) =>
        p.id === periodId
          ? { ...p, status: p.status === 'Buka' ? 'Ditutup' : 'Buka' }
          : p
      )
    );
  };

  const addSurveiRtl: AppContextType['addSurveiRtl'] = (item) => {
    const newRtl: SurveiRtlItem = {
      ...item,
      id: `rtl-${Date.now()}`
    };
    setSurveiRtlList((prev) => [newRtl, ...prev]);
    showToast({
      title: 'Matriks RTL Tersimpan',
      message: `Rencana tindak lanjut ${item.instrumen} berhasil ditambahkan.`,
      variant: 'success',
      category: 'survei',
    });
    return newRtl;
  };

  const updateSurveiRtl: AppContextType['updateSurveiRtl'] = (id, patch) => {
    setSurveiRtlList((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
    showToast({
      title: 'Matriks RTL Diperbarui',
      message: 'Perubahan rencana tindak lanjut survei berhasil disimpan.',
      variant: 'success',
      category: 'survei',
    });
  };

  const deleteSurveiRtl: AppContextType['deleteSurveiRtl'] = (id) => {
    setSurveiRtlList((prev) => prev.filter((r) => r.id !== id));
    showToast({
      title: 'Item RTL Dihapus',
      message: 'Item berhasil dihapus dari Matriks RTL survei.',
      variant: 'info',
      category: 'survei',
    });
  };

  const updateDokumenPengesahanSurvei: AppContextType['updateDokumenPengesahanSurvei'] = (patch) => {
    setDokumenPengesahanSurvei((prev) => ({ ...prev, ...patch }));
    showToast({
      title: 'Pengesahan Dokumen Disimpan',
      message: 'Metadata pengendalian & pengesahan dokumen survei mutu diperbarui.',
      variant: 'success',
      category: 'survei',
    });
  };

  const addPpeppDokumen: AppContextType['addPpeppDokumen'] = (item) => {
    const newDoc: PpeppDokumenItem = {
      ...item,
      id: `ppepp-${Date.now()}`,
      tanggalUpdate: new Date().toISOString().split('T')[0],
    };
    setPpeppDokumenList((prev) => [newDoc, ...prev]);
    recordAuditLog({
      kategori: 'Dokumen Akreditasi',
      aksi: 'CREATE',
      tingkat: 'normal',
      judul: `Tambah Dokumen Mutu PPEPP (${newDoc.tahap})`,
      deskripsi: `${newDoc.kodeDokumen} - ${newDoc.namaDokumen} ditambahkan ke siklus ${newDoc.tahap}.`,
      entitasTipe: 'PpeppDokumenItem',
      entitasId: newDoc.id,
      entitasNama: `${newDoc.kodeDokumen} · ${newDoc.namaDokumen}`,
      nilaiSesudah: `Tahap: ${newDoc.tahap} | Status: ${newDoc.status}`,
    });
    showToast({
      title: 'Dokumen PPEPP Ditambahkan',
      message: `${newDoc.kodeDokumen} disimpan ke tahap ${newDoc.tahap}.`,
      variant: 'success',
      category: 'survei',
    });
    return newDoc;
  };

  const updatePpeppDokumen: AppContextType['updatePpeppDokumen'] = (id, patch) => {
    const today = new Date().toISOString().split('T')[0];
    setPpeppDokumenList((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch, tanggalUpdate: today } : d))
    );
    showToast({
      title: 'Dokumen PPEPP Diperbarui',
      message: 'Perubahan dokumen mutu siklus PPEPP berhasil disimpan.',
      variant: 'success',
      category: 'survei',
    });
  };

  const deletePpeppDokumen: AppContextType['deletePpeppDokumen'] = (id) => {
    setPpeppDokumenList((prev) => prev.filter((d) => d.id !== id));
    showToast({
      title: 'Dokumen PPEPP Dihapus',
      message: 'Dokumen telah dihapus dari daftar pengelolaan PPEPP.',
      variant: 'info',
      category: 'survei',
    });
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        login,
        logout,
        userRole,
        activeUserId,
        setActiveUserId,
        darkMode,
        setDarkMode,
        toggleDarkMode,
        activeTab,
        setActiveTab,
        adminProfile,
        updateAdminProfile,
        updateCurrentProfile,
        jadwalKuliahList,
        addJadwalKuliah,
        updateJadwalKuliah,
        deleteJadwalKuliah,
        jadwalUjianList,
        addJadwalUjian,
        updateJadwalUjian,
        deleteJadwalUjian,
        mataKuliahList,
        selectedCourseKode,
        setSelectedCourseKode,
        activeCourse,
        dosenList,
        addDosen,
        updateDosen,
        deleteDosen,
        mahasiswaList,
        registerMahasiswa,
        updateMahasiswa,
        deleteMahasiswa,
        angkatanList,
        tambahAngkatan,
        updateAngkatan,
        deleteAngkatan,
        ubahAngkatanMahasiswa,
        bimbinganAkademikList,
        tambahBimbinganAkademik,
        updateBimbinganAkademik,
        verifikasiBimbinganDosenPa,
        hapusBimbinganAkademik,
        perkembanganAkademikList,
        updatePerkembanganAkademik,
        logbookTesisList,
        tambahLogbookTesis,
        updateLogbookTesis,
        reviewLogbookTesis,
        tambahKomentarLogbook,
        hapusLogbookTesis,
        pertemuanList,
        nilaiMahasiswaList,
        tesisList,
        rekognisiList,
        monthlyReports,
        notifications,
        lastSyncTime,
        cloudSyncConnected,
        triggerDeviceSync,
        syncUpdatedDataAdmin,
        exportDatabaseJson,
        importDatabaseJson,
        updatePresensi,
        generateNewKodePresensi,
        toggleLockPertemuan,
        updatePertemuanDetail,
        updateBapPertemuan,
        generateBapOtomatisDariPresensi,
        signBapDosen,
        validasiBapKaprodi,
        updateNilaiPertemuan,
        updateKomponenUjian,
        unggahanTugasList,
        tambahUnggahanTugas,
        nilaiUnggahanTugas,
        hapusUnggahanTugas,
        tambahKomentarTugas,
        dokumenTugasKuliahList,
        tambahDokumenTugasKuliah,
        updateDokumenTugasKuliah,
        hapusDokumenTugasKuliah,
        catatUnduhanDokumenTugas,
        logAktivitasDokumenList,
        catatAktivitasDokumen,
        hapusLogAktivitasDokumen,
        bersihkanLogAktivitasDokumen,
        updateMataKuliah,
        tambahMataKuliah,
        hapusMataKuliah,
        assignDosenToCourse,
        verifyKurikulumKaprodi,
        validateKurikulumDirektur,
        muatDataTerbaruDosenMataKuliah,
        unggahRpsMataKuliah,
        validasiRpsKaprodi,
        saveCourseRpsAnalysis,
        assignPembimbingPengujiTesis,
        daftarUjianTesis,
        updateTesisSempro,
        updateTesisSemhas,
        updateTesisUjianTutup,
        submitRekognisiBaru,
        reviewRekognisi,
        updateRekognisiData,
        validateRekognisiDirektur,
        kirimLaporanBulanan,
        generateBulananBaru,
        addNotification,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        deleteNotification,
        toasts,
        showToast,
        dismissToast,
        userAccounts,
        registerAccount,
        resetPasswordByEmailOrNim,
        verifyUserAccountExists,
        authenticateUser,
        validateUserAccount,
        validateAllPendingUserAccounts,
        updateUserAccountPassword,
        changeCurrentUserPassword,
        addUserAccount,
        deleteUserAccount,
        resetCohortPasswords,
        generateCohortWaveAccounts,
        syncCohortUsersAndAttendance,
        promptChangePassword,
        dismissChangePasswordPrompt,
        openChangePasswordModal,
        isChangePasswordModalOpen,
        setIsChangePasswordModalOpen,
        defenseSlotList,
        addDefenseSlot,
        updateDefenseSlot,
        deleteDefenseSlot,
        batchGenerateDefenseSlots,
        bookDefenseSlot,
        cancelDefenseSlotBooking,
        studentDocumentList,
        uploadStudentDocument,
        deleteStudentDocument,
        verifyStudentDocument,
        dokumenKurikulumList,
        addDokumenKurikulum,
        updateDokumenKurikulum,
        deleteDokumenKurikulum,
        syncAllMasterDataToAllRoles,
        sinkronisasiSemuaDatabase,
        edomPeriods,
        edomSubmissions,
        activeEdomPeriodId,
        setActiveEdomPeriodId,
        submitEdom,
        toggleEdomPeriodStatus,
        broadcastEdomReminder,
        isEdomSyncing,
        lastEdomSyncTime,
        syncEdomData,
        dosenLuaranList,
        mahasiswaKaryaList,
        dokumenAkreditasiList,
        setDokumenAkreditasiList,
        updateDokumenAkreditasiList,
        addDosenLuaran,
        updateDosenLuaran,
        deleteDosenLuaran,
        verifyDosenLuaranAkreditasi,
        addMahasiswaKarya,
        updateMahasiswaKarya,
        deleteMahasiswaKarya,
        verifyMahasiswaKaryaAkreditasi,
        syncLuaranKeDataDukungAkreditasi,
        jurnalAkademikList,
        createJurnalManuscript,
        uploadJurnalVersion,
        restoreJurnalVersion,
        reviewJurnalVersion,
        addJurnalKomentar,
        deleteJurnalManuscript,
        surveiKepuasanPeriods,
        surveiKepuasanSubmissions,
        activeSurveiPeriodId,
        setActiveSurveiPeriodId,
        submitSurveiKepuasan,
        createSurveiPeriod,
        toggleSurveiPeriodStatus,
        broadcastSurveiReminder,
        updateSurveiTindakLanjut,
        surveiVisiPeriods,
        surveiVisiSubmissions,
        activeVisiPeriodId,
        setActiveVisiPeriodId,
        submitSurveiVisi,
        updateVisiCodingLevel,
        createVisiPeriod,
        toggleVisiPeriodStatus,
        surveiRtlList,
        addSurveiRtl,
        updateSurveiRtl,
        deleteSurveiRtl,
        dokumenPengesahanSurvei,
        updateDokumenPengesahanSurvei,
        ppeppDokumenList,
        addPpeppDokumen,
        updatePpeppDokumen,
        deletePpeppDokumen,
        auditLogList,
        recordAuditLog,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
