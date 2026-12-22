import { PinnedTaskDefinition, PinnedTaskWithBadge, TaskCategory } from '../types/dashboard';
import { UserRole } from '../types';

export const PINNED_TASKS_CATALOG: PinnedTaskDefinition[] = [
  // --- DOSEN TASKS ---
  {
    id: 'dosen_bap_presensi',
    title: 'Verifikasi BAP & Presensi 16 Pertemuan',
    shortTitle: 'BAP & Presensi 16 Sesi',
    description: 'Validasi daftar hadir mahasiswa, kunci sesi, dan cetak format resmi Berita Acara Kuliah.',
    category: 'approval',
    roles: ['dosen'],
    iconName: 'CalendarCheck',
    targetTab: 'presensi',
    subTabDetail: 'presensi',
    isUrgent: true,
    defaultPinnedRoles: ['dosen']
  },
  {
    id: 'dosen_nilai_cpmk',
    title: 'Input Nilai CPMK & Evaluasi OBE',
    shortTitle: 'Nilai CPMK & OBE',
    description: 'Pengisian komponen Tugas, Kuis, UTS, UAS, dan Rubrik Kualitatif berbasis Capaian CPMK.',
    category: 'input',
    roles: ['dosen'],
    iconName: 'Award',
    targetTab: 'penilaian',
    subTabDetail: 'penilaian-mk',
    defaultPinnedRoles: ['dosen']
  },
  {
    id: 'dosen_review_logbook',
    title: 'Persetujuan Logbook Bimbingan Tesis',
    shortTitle: 'Persetujuan Logbook Tesis',
    description: 'Verifikasi catatan progres riset Bab I - V, berikan feedback, dan paraf bimbingan berkala.',
    category: 'approval',
    roles: ['dosen'],
    iconName: 'CheckCircle2',
    targetTab: 'logbook-tesis',
    subTabDetail: 'logbook-tesis',
    isUrgent: true,
    defaultPinnedRoles: ['dosen']
  },
  {
    id: 'dosen_penilaian_ta',
    title: 'Penilaian Ujian Tesis (Sempro/Semhas/Tutup)',
    shortTitle: 'Penilaian Ujian Tesis',
    description: 'Input skor rubrik penguji dan pengesahan berita acara ujian sidang mahasiswa magister.',
    category: 'approval',
    roles: ['dosen'],
    iconName: 'FileCheck',
    targetTab: 'tugas-akhir',
    subTabDetail: 'penilaian-ta',
    defaultPinnedRoles: ['dosen']
  },
  {
    id: 'dosen_bimbingan_pa',
    title: 'Konsultasi Penasihat Akademik (PA)',
    shortTitle: 'Bimbingan PA',
    description: 'Persetujuan KRS mahasiswa bimbingan akademik dan pemantauan capaian IPS/IPK semester.',
    category: 'approval',
    roles: ['dosen'],
    iconName: 'UserCheck',
    targetTab: 'penasihat-akademik',
    subTabDetail: 'penasihat-akademik'
  },
  {
    id: 'dosen_surat_tugas',
    title: 'Cetak Surat Tugas Dosen (PDF)',
    shortTitle: 'Surat Tugas Mengajar',
    description: 'Unduh dokumen resmi penugasan mengajar semester berjalan ber-kop surat Pascasarjana.',
    category: 'report',
    roles: ['dosen'],
    iconName: 'Printer',
    targetTab: 'dashboard',
    actionType: 'print_surat_tugas'
  },
  {
    id: 'dosen_ekspor_csv',
    title: 'Ekspor Beban Mengajar (.CSV)',
    shortTitle: 'Ekspor Beban Mengajar',
    description: 'Unduh tabel beban SKS dan jadwal mengajar ke format spreadsheet Microsoft Excel.',
    category: 'report',
    roles: ['dosen'],
    iconName: 'FileSpreadsheet',
    targetTab: 'dashboard',
    actionType: 'export_csv'
  },
  {
    id: 'dosen_tren_cpmk',
    title: 'Analisis Tren Capaian CPMK (Recharts)',
    shortTitle: 'Tren Capaian CPMK',
    description: 'Visualisasi grafik capaian luaran pembelajaran mata kuliah lintas angkatan.',
    category: 'report',
    roles: ['dosen'],
    iconName: 'TrendingUp',
    targetTab: 'penilaian',
    subTabDetail: 'grafik-cpmk'
  },

  // --- KAPRODI TASKS ---
  {
    id: 'kaprodi_penugasan_ta',
    title: 'Penetapan Pembimbing & Penguji Tesis',
    shortTitle: 'Penetapan Pembimbing Tesis',
    description: 'Tugaskan dosen Pembimbing Utama, Pendamping, serta Dewan Penguji Sidang Tesis mahasiswa.',
    category: 'approval',
    roles: ['kaprodi'],
    iconName: 'UserCheck',
    targetTab: 'tugas-akhir',
    subTabDetail: 'penugasan-ta',
    isUrgent: true,
    defaultPinnedRoles: ['kaprodi']
  },
  {
    id: 'kaprodi_verifikasi_rekognisi',
    title: 'Verifikasi Usulan Rekognisi 8 SKS',
    shortTitle: 'Verifikasi Rekognisi 8 SKS',
    description: 'Tinjau bukti publikasi jurnal Sinta 1-2 atau prosiding Scopus untuk ekuivalensi tesis.',
    category: 'approval',
    roles: ['kaprodi'],
    iconName: 'Award',
    targetTab: 'tugas-akhir',
    subTabDetail: 'penugasan-ta',
    defaultPinnedRoles: ['kaprodi']
  },
  {
    id: 'kaprodi_laporan_kemajuan',
    title: 'Laporan Kemajuan Tesis ke Rektorat',
    shortTitle: 'Laporan Kemajuan Tesis',
    description: 'Cetak dan ekspor rekapitulasi progres riset tesis berkala per angkatan dan konsentrasi.',
    category: 'report',
    roles: ['kaprodi'],
    iconName: 'Printer',
    targetTab: 'tugas-akhir',
    subTabDetail: 'laporan-kemajuan',
    defaultPinnedRoles: ['kaprodi']
  },
  {
    id: 'kaprodi_audit_sla',
    title: 'Audit Responsivitas SLA Bimbingan Dosen',
    shortTitle: 'Audit SLA Bimbingan',
    description: 'Pantau kecepatan dosen dalam meninjau draft logbook tesis mahasiswa (<7 hari target mutu).',
    category: 'monev',
    roles: ['kaprodi'],
    iconName: 'Clock',
    targetTab: 'dashboard',
    subTabDetail: 'audit-bimbingan',
    defaultPinnedRoles: ['kaprodi']
  },
  {
    id: 'kaprodi_jadwal_sidang',
    title: 'Penjadwalan Sidang Tesis (AI Matching)',
    shortTitle: 'Jadwal Sidang Tesis AI',
    description: 'Alokasi slot waktu dan ruang ujian sidang bebas bentrok jadwal dosen penguji.',
    category: 'approval',
    roles: ['kaprodi'],
    iconName: 'Calendar',
    targetTab: 'sidang-tesis',
    subTabDetail: 'jadwal-sidang'
  },
  {
    id: 'kaprodi_validasi_rps',
    title: 'Validasi Dokumen RPS Berbasis OBE',
    shortTitle: 'Validasi RPS OBE',
    description: 'Pemeriksaan keselarasan CPL dan CPMK pada Rencana Pembelajaran Semester pengampu.',
    category: 'approval',
    roles: ['kaprodi'],
    iconName: 'FileCheck',
    targetTab: 'kurikulum',
    subTabDetail: 'validasi-rps'
  },
  {
    id: 'kaprodi_beban_bimbingan',
    title: 'Distribusi Beban Bimbingan Dosen',
    shortTitle: 'Distribusi Beban Dosen',
    description: 'Grafik keseimbangan kuota bimbingan tesis dosen agar tidak melampaui batas SN-Dikti.',
    category: 'report',
    roles: ['kaprodi'],
    iconName: 'TrendingUp',
    targetTab: 'dashboard',
    subTabDetail: 'distribusi-beban'
  },
  {
    id: 'kaprodi_akreditasi',
    title: 'Instrumen Akreditasi Unggul Buku 4',
    shortTitle: 'Akreditasi Unggul Buku 4',
    description: 'Evaluasi skor capaian 9 Kriteria LAMDIK dan pemenuhan syarat perlu akreditasi unggul.',
    category: 'report',
    roles: ['kaprodi'],
    iconName: 'ShieldCheck',
    targetTab: 'akreditasi-mutu'
  },

  // --- MAHASISWA TASKS ---
  {
    id: 'mhs_logbook_tesis',
    title: 'Catat Logbook Bimbingan Tesis',
    shortTitle: 'Logbook Bimbingan Tesis',
    description: 'Dokumentasikan catatan konsultasi bab tesis dan ajukan verifikasi ke dosen pembimbing.',
    category: 'input',
    roles: ['mahasiswa'],
    iconName: 'BookOpen',
    targetTab: 'logbook-tesis',
    subTabDetail: 'logbook-tesis',
    isUrgent: true,
    defaultPinnedRoles: ['mahasiswa']
  },
  {
    id: 'mhs_daftar_ujian',
    title: 'Pendaftaran Ujian (Sempro/Semhas/Tutup)',
    shortTitle: 'Daftar Sidang Tesis',
    description: 'Ajukan berkas pendaftaran seminar proposal, seminar hasil, atau sidang magister.',
    category: 'approval',
    roles: ['mahasiswa'],
    iconName: 'GraduationCap',
    targetTab: 'milestone-tesis',
    subTabDetail: 'daftar-ujian',
    isUrgent: true,
    defaultPinnedRoles: ['mahasiswa']
  },
  {
    id: 'mhs_unggah_tugas',
    title: 'Unggah Portofolio Tugas OBE',
    shortTitle: 'Unggah Tugas Kuliah',
    description: 'Kirimkan berkas tugas studi kasus, makalah, dan proyek pembelajaran tepat waktu.',
    category: 'input',
    roles: ['mahasiswa'],
    iconName: 'Upload',
    targetTab: 'dashboard',
    subTabDetail: 'unggah-tugas',
    defaultPinnedRoles: ['mahasiswa']
  },
  {
    id: 'mhs_presensi',
    title: 'Presensi Kuliah & Scan QR Code',
    shortTitle: 'Presensi Kelas (QR)',
    description: 'Konfirmasi kehadiran perkuliahan dengan kode unik atau pemindaian QR dosen.',
    category: 'input',
    roles: ['mahasiswa'],
    iconName: 'CalendarCheck',
    targetTab: 'presensi',
    subTabDetail: 'presensi-saya',
    defaultPinnedRoles: ['mahasiswa']
  },
  {
    id: 'mhs_evaluasi_edom',
    title: 'Isi Kuisioner Evaluasi Dosen (EDOM)',
    shortTitle: 'Kuisioner EDOM Dosen',
    description: 'Berikan evaluasi konstruktif terhadap kinerja dosen pengampu mata kuliah semester ini.',
    category: 'input',
    roles: ['mahasiswa'],
    iconName: 'Award',
    targetTab: 'edom-mahasiswa',
    subTabDetail: 'evaluasi-edom'
  },
  {
    id: 'mhs_bimbingan_pa',
    title: 'Konsultasi Penasihat Akademik (PA)',
    shortTitle: 'Konsultasi Dosen PA',
    description: 'Jadwalkan konsultasi KRS dan rencana studi bersama dosen pembimbing akademik.',
    category: 'input',
    roles: ['mahasiswa'],
    iconName: 'UserCheck',
    targetTab: 'dashboard',
    subTabDetail: 'bimbingan-pa'
  },
  {
    id: 'mhs_repositori',
    title: 'Repositori Dokumen Akademik',
    shortTitle: 'Repositori Dokumen',
    description: 'Akses template naskah tesis, panduan sitasi APA 7th, dan dokumen panduan program studi.',
    category: 'report',
    roles: ['mahasiswa'],
    iconName: 'FileText',
    targetTab: 'repositori-dokumen',
    subTabDetail: 'repositori-dokumen'
  },
  {
    id: 'mhs_kalender',
    title: 'Jadwal Kuliah & Sync Kalender (.ICS)',
    shortTitle: 'Jadwal & Kalender',
    description: 'Lihat jadwal tatap muka dan ekspor ke Google Calendar / Apple Calendar.',
    category: 'report',
    roles: ['mahasiswa'],
    iconName: 'Calendar',
    targetTab: 'jadwal',
    subTabDetail: 'jadwal-kalender'
  },

  // --- DIREKTUR TASKS ---
  {
    id: 'direktur_validasi_sk_dosen',
    title: 'Pengesahan SK Mengajar Dosen',
    shortTitle: 'SK Mengajar Dosen',
    description: 'Verifikasi dan tandatangani Surat Keputusan penugasan mengajar dosen semester gasal.',
    category: 'approval',
    roles: ['direktur'],
    iconName: 'ShieldCheck',
    targetTab: 'dashboard',
    subTabDetail: 'validasi',
    isUrgent: true,
    defaultPinnedRoles: ['direktur']
  },
  {
    id: 'direktur_validasi_sk_tesis',
    title: 'Pengesahan SK Pembimbing & Penguji Tesis',
    shortTitle: 'SK Pembimbing Tesis',
    description: 'Otorisasi resmi penugasan pembimbing tesis magister dan dewan penguji sidang.',
    category: 'approval',
    roles: ['direktur'],
    iconName: 'FileCheck',
    targetTab: 'dashboard',
    subTabDetail: 'validasi',
    isUrgent: true,
    defaultPinnedRoles: ['direktur']
  },
  {
    id: 'direktur_validasi_sk_rekognisi',
    title: 'Pengesahan SK Ekuivalensi Rekognisi',
    shortTitle: 'SK Ekuivalensi Rekognisi',
    description: 'Persetujuan konversi publikasi jurnal bereputasi 8 SKS jalur rekognisi tesis.',
    category: 'approval',
    roles: ['direktur'],
    iconName: 'Award',
    targetTab: 'dashboard',
    subTabDetail: 'validasi',
    defaultPinnedRoles: ['direktur']
  },
  {
    id: 'direktur_laporan_cpmk',
    title: 'Laporan Capaian CPMK & CPL Pascasarjana',
    shortTitle: 'Capaian Mutu CPL/CPMK',
    description: 'Ikhtisar ketercapaian profil lulusan Magister Pendidikan Dasar untuk laporan SPMI.',
    category: 'report',
    roles: ['direktur'],
    iconName: 'TrendingUp',
    targetTab: 'dashboard',
    subTabDetail: 'cpmk-grafik',
    defaultPinnedRoles: ['direktur']
  },
  {
    id: 'direktur_kurikulum',
    title: 'Tinjauan Kurikulum & Dokumen OBE',
    shortTitle: 'Review Kurikulum OBE',
    description: 'Audit dokumen kurikulum magister dan struktur mata kuliah berbasis Capaian Pembelajaran.',
    category: 'report',
    roles: ['direktur'],
    iconName: 'BookOpen',
    targetTab: 'kurikulum'
  },
  {
    id: 'direktur_kalender',
    title: 'Monitoring Kalender Akademik Pascasarjana',
    shortTitle: 'Kalender Akademik',
    description: 'Pantau ketepatan waktu pelaksanaan perkuliahan, UTS, UAS, dan yudisium magister.',
    category: 'monev',
    roles: ['direktur'],
    iconName: 'Calendar',
    targetTab: 'jadwal',
    subTabDetail: 'jadwal'
  },

  // --- ADMIN TASKS ---
  {
    id: 'admin_jadwal_kuliah',
    title: 'Pengaturan Jadwal Kuliah & Ruangan',
    shortTitle: 'Jadwal Kuliah & Ruang',
    description: 'Input dan sesuaikan jadwal hari, jam, ruang kuliah, dan dosen penanggung jawab.',
    category: 'input',
    roles: ['admin'],
    iconName: 'Calendar',
    targetTab: 'jadwal',
    subTabDetail: 'jadwal-kuliah',
    defaultPinnedRoles: ['admin']
  },
  {
    id: 'admin_jadwal_ujian',
    title: 'Jadwal Ujian Tesis & Tim Penguji',
    shortTitle: 'Jadwal Ujian Tesis',
    description: 'Entri tanggal dan alokasi ruang seminar proposal, seminar hasil, dan ujian tutup.',
    category: 'input',
    roles: ['admin'],
    iconName: 'Clock',
    targetTab: 'jadwal',
    subTabDetail: 'jadwal-ujian',
    defaultPinnedRoles: ['admin']
  },
  {
    id: 'admin_kelola_mahasiswa',
    title: 'Master Data Mahasiswa & Registrasi',
    shortTitle: 'Master Mahasiswa',
    description: 'Kelola basis data identitas NIM, konsentrasi, angkatan, dan status keaktifan.',
    category: 'input',
    roles: ['admin'],
    iconName: 'GraduationCap',
    targetTab: 'kelola-data',
    subTabDetail: 'kelola-mahasiswa',
    defaultPinnedRoles: ['admin']
  },
  {
    id: 'admin_kelola_dosen',
    title: 'Master Data Dosen & NIDN',
    shortTitle: 'Master Dosen & NIDN',
    description: 'Pengkinian biodata tenaga pengajar, keahlian riset, dan nomor induk dosen.',
    category: 'input',
    roles: ['admin'],
    iconName: 'UserCheck',
    targetTab: 'kelola-data',
    subTabDetail: 'kelola-dosen',
    defaultPinnedRoles: ['admin']
  },
  {
    id: 'admin_rekap_nilai',
    title: 'Cetak Rekapitulasi Nilai Tugas Akhir',
    shortTitle: 'Rekap Nilai Tugas Akhir',
    description: 'Cetak lembar rekapitulasi penilaian ujian sidang tesis untuk arsip akademik.',
    category: 'report',
    roles: ['admin'],
    iconName: 'Printer',
    targetTab: 'hasil-penilaian',
    subTabDetail: 'hasil-penilaian'
  },

  // --- GPMF TASKS ---
  {
    id: 'gpmf_ikhtisar',
    title: 'Ikhtisar Monev Penjaminan Mutu Internal',
    shortTitle: 'Ikhtisar Monev GPMF',
    description: 'Ringkasan eksekutif capaian siklus PPEPP dan audit mutu akademik berkala.',
    category: 'monev',
    roles: ['gpmf'],
    iconName: 'ShieldCheck',
    targetTab: 'gpmf-monev',
    subTabDetail: 'ikhtisar-monev',
    defaultPinnedRoles: ['gpmf']
  },
  {
    id: 'gpmf_monev_tesis',
    title: 'Monev Bimbingan & Kemajuan Tesis',
    shortTitle: 'Monev Kemajuan Tesis',
    description: 'Pemantauan masa studi dan kepatuhan frekuensi bimbingan tesis mahasiswa magister.',
    category: 'monev',
    roles: ['gpmf'],
    iconName: 'TrendingUp',
    targetTab: 'gpmf-monev',
    subTabDetail: 'monev-tesis',
    isUrgent: true,
    defaultPinnedRoles: ['gpmf']
  },
  {
    id: 'gpmf_evaluasi_edom',
    title: 'Laporan Hasil Evaluasi EDOM Dosen',
    shortTitle: 'Laporan EDOM Dosen',
    description: 'Analisis kepuasan mahasiswa terhadap kinerja pedagogik dan keandalan dosen.',
    category: 'report',
    roles: ['gpmf'],
    iconName: 'Award',
    targetTab: 'edom-monev',
    subTabDetail: 'evaluasi-edom',
    defaultPinnedRoles: ['gpmf']
  },
  {
    id: 'gpmf_kesiapan_unggul',
    title: 'Evaluasi Kesiapan Akreditasi Unggul Buku 4',
    shortTitle: 'Kesiapan Akreditasi Unggul',
    description: 'Audit kelengkapan dokumen pendukung dan pemenuhan 9 kriteria akreditasi LAMDIK.',
    category: 'report',
    roles: ['gpmf'],
    iconName: 'FileCheck',
    targetTab: 'gpmf-monev',
    subTabDetail: 'kesiapan-unggul',
    defaultPinnedRoles: ['gpmf']
  },
  {
    id: 'gpmf_audit_kurikulum',
    title: 'Audit Ketercapaian CPL & Matriks Kurikulum',
    shortTitle: 'Audit CPL Kurikulum',
    description: 'Evaluasi kesesuaian capaian pembelajaran lulusan dengan standar asosiasi Pendas.',
    category: 'monev',
    roles: ['gpmf'],
    iconName: 'BookOpen',
    targetTab: 'gpmf-monev',
    subTabDetail: 'audit-kurikulum'
  }
];

export function getTasksForRole(role: UserRole): PinnedTaskDefinition[] {
  return PINNED_TASKS_CATALOG.filter((t) => t.roles.includes(role));
}

export function getDefaultPinnedTaskIds(role: UserRole): string[] {
  return PINNED_TASKS_CATALOG.filter(
    (t) => t.roles.includes(role) && t.defaultPinnedRoles?.includes(role)
  ).map((t) => t.id);
}

export function resolveTaskBadge(
  task: PinnedTaskDefinition,
  appState: {
    userRole: UserRole;
    activeUserId: string;
    mahasiswaList: any[];
    dosenList: any[];
    mataKuliahList: any[];
    jadwalKuliahList: any[];
    pertemuanList: any[];
    tesisList: any[];
    rekognisiList: any[];
    logbookTesisList: any[];
    bimbinganAkademikList: any[];
    monthlyReports: any[];
    edomSubmissions: any[];
  }
): { badgeText: string; badgeCount?: number; badgeVariant: 'warning' | 'info' | 'success' | 'danger' | 'neutral' } {
  const {
    userRole,
    activeUserId,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    jadwalKuliahList,
    pertemuanList,
    tesisList,
    rekognisiList,
    logbookTesisList,
    bimbinganAkademikList
  } = appState;

  // DOSEN BADGES
  if (task.id === 'dosen_bap_presensi') {
    const totalSelesai = pertemuanList.filter((p) => p.status === 'Selesai').length;
    return {
      badgeText: `${totalSelesai}/16 Terverifikasi`,
      badgeCount: totalSelesai,
      badgeVariant: totalSelesai > 0 ? 'info' : 'neutral'
    };
  }

  if (task.id === 'dosen_nilai_cpmk') {
    const currentDosenCourses = mataKuliahList.filter(
      (m) => (m.dosenPengampuIds || []).includes(activeUserId) || m.koordinatorId === activeUserId
    );
    return {
      badgeText: `${currentDosenCourses.length || 3} MK Diampu`,
      badgeCount: currentDosenCourses.length || 3,
      badgeVariant: 'info'
    };
  }

  if (task.id === 'dosen_review_logbook') {
    const pendingLogbooks = (logbookTesisList || []).filter(
      (l) => l.statusReview === 'Menunggu Review' || l.statusReview === 'Sedang Direview'
    );
    return {
      badgeText: pendingLogbooks.length > 0 ? `${pendingLogbooks.length} Perlu Review` : 'Semua Terverifikasi',
      badgeCount: pendingLogbooks.length,
      badgeVariant: pendingLogbooks.length > 0 ? 'warning' : 'success'
    };
  }

  if (task.id === 'dosen_penilaian_ta') {
    const pendingUjian = tesisList.filter(
      (t) =>
        t.statusTahap === 'Sempro Selesai' ||
        t.statusTahap === 'Semhas Selesai' ||
        t.statusTahap === 'Ujian Tutup Selesai'
    );
    return {
      badgeText: `${pendingUjian.length || 4} Ujian Tesis`,
      badgeCount: pendingUjian.length || 4,
      badgeVariant: 'info'
    };
  }

  if (task.id === 'dosen_bimbingan_pa') {
    const pendingBimbingan = (bimbinganAkademikList || []).filter((b) => b.status === 'Diajukan');
    return {
      badgeText: pendingBimbingan.length > 0 ? `${pendingBimbingan.length} Konsultasi Baru` : 'Terkini',
      badgeCount: pendingBimbingan.length,
      badgeVariant: pendingBimbingan.length > 0 ? 'warning' : 'neutral'
    };
  }

  // KAPRODI BADGES
  if (task.id === 'kaprodi_penugasan_ta') {
    const unassigned = tesisList.filter((t) => !t.pembimbing1Id || !t.pembimbing2Id);
    return {
      badgeText: unassigned.length > 0 ? `${unassigned.length} Belum Ditetapkan` : 'Semua Terplot',
      badgeCount: unassigned.length,
      badgeVariant: unassigned.length > 0 ? 'warning' : 'success'
    };
  }

  if (task.id === 'kaprodi_verifikasi_rekognisi') {
    const pendingRekog = (rekognisiList || []).filter((r) => r.statusDiseminasi === 'Diajukan Mahasiswa');
    return {
      badgeText: pendingRekog.length > 0 ? `${pendingRekog.length} Usulan Baru` : 'Tinjauan Selesai',
      badgeCount: pendingRekog.length,
      badgeVariant: pendingRekog.length > 0 ? 'warning' : 'neutral'
    };
  }

  if (task.id === 'kaprodi_validasi_rps') {
    const pendingRps = mataKuliahList.filter((m) => m.statusValidasiRps === 'Menunggu Validasi Kaprodi');
    return {
      badgeText: pendingRps.length > 0 ? `${pendingRps.length} Menunggu Validasi` : '100% Sah',
      badgeCount: pendingRps.length,
      badgeVariant: pendingRps.length > 0 ? 'warning' : 'success'
    };
  }

  // MAHASISWA BADGES
  if (task.id === 'mhs_logbook_tesis') {
    const myLogs = (logbookTesisList || []).filter((l) => l.mahasiswaId === activeUserId);
    const approvedLogs = myLogs.filter((l) => l.statusReview === 'Disetujui');
    return {
      badgeText: `${approvedLogs.length} Bimbingan Sah`,
      badgeCount: approvedLogs.length,
      badgeVariant: approvedLogs.length >= 8 ? 'success' : 'info'
    };
  }

  if (task.id === 'mhs_daftar_ujian') {
    return {
      badgeText: 'Pendaftaran Dibuka',
      badgeVariant: 'info'
    };
  }

  // DIREKTUR BADGES
  if (task.id === 'direktur_validasi_sk_dosen') {
    const pendingCourseList = mataKuliahList.filter((m) => m.statusPenugasan === 'Terverifikasi Kaprodi');
    return {
      badgeText: pendingCourseList.length > 0 ? `${pendingCourseList.length} Menunggu SK` : 'Sudah Valid',
      badgeCount: pendingCourseList.length,
      badgeVariant: pendingCourseList.length > 0 ? 'warning' : 'success'
    };
  }

  if (task.id === 'direktur_validasi_sk_tesis') {
    const pendingTesisList = tesisList.filter((t) => t.statusVerifikasiKaprodi && !t.statusValidasiDirektur);
    return {
      badgeText: pendingTesisList.length > 0 ? `${pendingTesisList.length} Menunggu SK` : 'Lengkap',
      badgeCount: pendingTesisList.length,
      badgeVariant: pendingTesisList.length > 0 ? 'warning' : 'success'
    };
  }

  if (task.id === 'direktur_validasi_sk_rekognisi') {
    const pendingRekogList = rekognisiList.filter((r) => r.statusDiseminasi === 'Terverifikasi Kaprodi');
    return {
      badgeText: pendingRekogList.length > 0 ? `${pendingRekogList.length} Siap Disahkan` : 'Tersahkan',
      badgeCount: pendingRekogList.length,
      badgeVariant: pendingRekogList.length > 0 ? 'warning' : 'success'
    };
  }

  // ADMIN BADGES
  if (task.id === 'admin_kelola_mahasiswa') {
    return {
      badgeText: `${mahasiswaList.length} Terdaftar`,
      badgeCount: mahasiswaList.length,
      badgeVariant: 'info'
    };
  }

  if (task.id === 'admin_kelola_dosen') {
    return {
      badgeText: `${dosenList.length} Dosen Aktif`,
      badgeCount: dosenList.length,
      badgeVariant: 'info'
    };
  }

  // GPMF BADGES
  if (task.id === 'gpmf_monev_tesis') {
    return {
      badgeText: `${tesisList.length} Tesis Terpantau`,
      badgeCount: tesisList.length,
      badgeVariant: 'info'
    };
  }

  // Default fallback
  return {
    badgeText: 'Pintasan Langsung',
    badgeVariant: 'neutral'
  };
}
