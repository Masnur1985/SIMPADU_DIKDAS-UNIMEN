import React from 'react';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard,
  BookOpen,
  CalendarCheck,
  LineChart,
  Award,
  Send,
  Calendar,
  Layers,
  ShieldCheck,
  User,
  Sparkles,
  UserCheck,
  Users,
  LogOut,
  Upload,
  HeartHandshake,
  FileSignature,
  Compass,
  Archive,
  Database,
  Star,
  GraduationCap,
  FileCheck2,
  GitBranch,
  ClipboardList,
  History,
  RefreshCw,
  PlayCircle
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    userRole,
    mataKuliahList,
    tesisList,
    rekognisiList,
    adminProfile,
    dosenList,
    mahasiswaList,
    dokumenKurikulumList,
    activeUserId,
    defenseSlotList,
    edomSubmissions,
    activeEdomPeriodId,
    userAccounts,
    dosenLuaranList,
    mahasiswaKaryaList,
    jurnalAkademikList,
    surveiKepuasanPeriods,
    surveiKepuasanSubmissions,
    activeSurveiPeriodId,
    auditLogList,
    login,
    logout
  } = useApp();

  const pendingUserValidation = userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length;
  const pendingKurikulum = mataKuliahList.filter((m) => m.statusPenugasan === 'Terverifikasi Kaprodi').length;
  const pendingTesisAssign = tesisList.filter((t) => !t.penguji1Id || !t.penguji2Id).length;
  const availableSlotsCount = defenseSlotList.filter((s) => s.status === 'Tersedia').length;
  const pendingValidasiAkreditasi =
    dosenLuaranList.filter((d) => d.statusValidasiAkreditasi === 'Menunggu Verifikasi').length +
    mahasiswaKaryaList.filter((m) => m.statusValidasiAkreditasi === 'Menunggu Verifikasi').length;

  const currentMhs = mahasiswaList.find((x) => x.id === activeUserId) || mahasiswaList[0];
  const currentSem = currentMhs?.semester || 2;
  const studentMks = mataKuliahList.filter((m) => m.semester === currentSem);
  const studentDoneEdom = edomSubmissions.filter(
    (s) => s.mahasiswaId === currentMhs?.id && s.periodeId === activeEdomPeriodId
  ).length;
  const pendingEdomCount = Math.max(0, studentMks.length - studentDoneEdom);
  const myStudentJurnalCount = jurnalAkademikList.filter(
    (j) => j.pemilikRole === 'mahasiswa' && j.pemilikId === currentMhs?.id
  ).length;
  const dosenPendingJurnalCount = jurnalAkademikList.filter(
    (j) =>
      j.pemilikRole === 'mahasiswa' &&
      j.pembimbingIds.includes(activeUserId) &&
      (j.statusTerakhir === 'Diajukan Review Pembimbing' || j.statusTerakhir === 'Dalam Penelaahan')
  ).length;
  const openSurveiPeriod =
    surveiKepuasanPeriods.find((p) => p.id === activeSurveiPeriodId && p.status === 'Buka') ||
    surveiKepuasanPeriods.find((p) => p.status === 'Buka');
  const studentDoneSurvei = openSurveiPeriod
    ? surveiKepuasanSubmissions.some(
        (s) => s.mahasiswaId === currentMhs?.id && s.periodeId === openSurveiPeriod.id
      )
    : true;
  const pendingRtmSurveiCount = surveiKepuasanSubmissions.filter(
    (s) => s.statusTindakLanjut !== 'Selesai Ditindaklanjuti'
  ).length;

  const getRoleBadge = () => {
    switch (userRole) {
      case 'admin':
        return { label: 'Admin / Staf', name: adminProfile.nama, tag: 'ADM' };
      case 'kaprodi':
        return { label: 'Ketua Prodi S2', name: 'Dr. Masnur, M.Pd.', tag: 'KP' };
      case 'gpmf':
        return { label: 'Ketua GPMF Pascasarjana', name: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.', tag: 'GPMF' };
      case 'dosen': {
        const d = dosenList.find((x) => x.id === activeUserId) || dosenList[0];
        const fullName = d ? (d.gelar ? `${d.nama}, ${d.gelar}` : d.nama) : 'Dosen S2';
        return { label: 'Dosen Pengampu MK', name: fullName, tag: 'DOS' };
      }
      case 'mahasiswa': {
        const m = mahasiswaList.find((x) => x.id === activeUserId) || mahasiswaList[0];
        return { label: `Mahasiswa Smt ${m?.semester || 1}`, name: m?.nama || 'Mahasiswa', tag: 'MHS' };
      }
      case 'direktur':
        return { label: 'Direktur Program Pascasarjana', name: 'Dr. Drs. Yunus Busa', tag: 'DIR' };
      default:
        return { label: 'Pengguna', name: 'User', tag: 'USR' };
    }
  };

  const roleInfo = getRoleBadge();

  // Role-specific navigation menus
  const getMenuItems = () => {
    switch (userRole) {
      case 'admin':
        return [
          { id: 'dashboard', label: 'Dasbor Admin & Jadwal', icon: LayoutDashboard },
          { id: 'master-data', label: 'Master Kurikulum & User', icon: Database, badge: pendingUserValidation > 0 ? `${pendingUserValidation} Validasi` : 'Kelola' },
          { id: 'akreditasi-mutu', label: 'Akreditasi Unggul (Buku 4)', icon: ShieldCheck, badge: 'LAMDIK' },
          { id: 'jadwal', label: 'Pengaturan Jadwal Kuliah & Ujian', icon: Calendar },
          { id: 'hasil-penilaian', label: 'Hasil Penilaian TA & Diseminasi', icon: Award },
          { id: 'laporan-bulanan', label: 'Rekapitulasi Laporan Bulanan', icon: Send },
          { id: 'kelola-data', label: 'Kelola Mahasiswa & Dosen', icon: Users },
          { id: 'survei-mutu-tendik', label: 'Survei Mutu (Tendik)', icon: ClipboardList },
          { id: 'audit-log', label: 'Audit Log Tata Kelola', icon: History, badge: `${auditLogList.length}` },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Admin', icon: User },
        ];

      case 'gpmf':
        return [
          { id: 'dashboard', label: 'Dasbor Monev GPMF', icon: LayoutDashboard },
          { id: 'edom-monev', label: 'Evaluasi Dosen (EDOM)', icon: Star, badge: '4.62' },
          {
            id: 'survei-kepuasan',
            label: 'Survei Pelayanan, Visi & RTL',
            icon: ClipboardList,
            badge: pendingRtmSurveiCount > 0 ? `${pendingRtmSurveiCount} RTM` : `${surveiKepuasanSubmissions.length}`
          },
          { id: 'akreditasi-mutu', label: 'Penilaian Data Dukung Akreditasi', icon: ShieldCheck, badge: 'LAMDIK' },
          { id: 'master-data', label: 'Master Kurikulum, Mhs & Dosen', icon: Database, badge: 'Lihat' },
          { id: 'kurikulum', label: 'Monitoring RPS & BAP OBE', icon: BookOpen },
          { id: 'laporan-bulanan', label: 'Rekapitulasi Laporan Bulanan', icon: Send },
          { id: 'jadwal', label: 'Jadwal Kuliah & Ujian', icon: Calendar },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Ketua GPMF', icon: User },
        ];

      case 'kaprodi':
        return [
          { id: 'dashboard', label: 'Dasbor Kaprodi', icon: LayoutDashboard },
          { id: 'kelola-data', label: 'Mahasiswa & Angkatan', icon: GraduationCap, badge: `${mahasiswaList.length} Mhs` },
          { id: 'master-data', label: 'Master Kurikulum & User', icon: Database, badge: pendingUserValidation > 0 ? `${pendingUserValidation} Validasi` : 'Kelola' },
          { id: 'akreditasi-mutu', label: 'Akreditasi Unggul (Buku 4)', icon: ShieldCheck, badge: 'NA: 374.8' },
          {
            id: 'validasi-akreditasi',
            label: 'Validasi Data Akreditasi',
            icon: FileCheck2,
            badge: pendingValidasiAkreditasi > 0 ? `${pendingValidasiAkreditasi} Pending` : `${dosenLuaranList.length + mahasiswaKaryaList.length}`
          },
          {
            id: 'survei-kepuasan',
            label: 'Survei Mutu, Visi & RTL',
            icon: ClipboardList,
            badge: pendingRtmSurveiCount > 0 ? `${pendingRtmSurveiCount} RTM` : `${surveiKepuasanSubmissions.length}`
          },
          { id: 'kurikulum', label: 'Penugasan Dosen Pengampu', icon: BookOpen },
          { id: 'sidang-tesis', label: 'Penjadwalan Sidang Tesis', icon: CalendarCheck, badge: availableSlotsCount > 0 ? `${availableSlotsCount} slot` : null },
          { id: 'tugas-akhir', label: 'Penugasan Pembimbing & Penguji', icon: Award, badge: pendingTesisAssign > 0 ? pendingTesisAssign : null },
          { id: 'penilaian', label: 'Ketercapaian CPMK & Grafik Nilai', icon: LineChart },
          { id: 'laporan-bulanan', label: 'Pelaporan Otomatis Bulanan', icon: Send },
          { id: 'jadwal', label: 'Jadwal & Integrasi Kalender', icon: Calendar },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Kaprodi', icon: User },
        ];

      case 'dosen':
        return [
          { id: 'dashboard', label: 'Dasbor Dosen Pengampu', icon: LayoutDashboard },
          {
            id: 'jurnal-akademik',
            label: 'Jurnal Akademik',
            icon: GitBranch,
            badge: dosenPendingJurnalCount > 0 ? `${dosenPendingJurnalCount} Review` : null
          },
          { id: 'penelitian-pkm-hki', label: 'Penelitian, PKM & HKI/Paten', icon: ShieldCheck, badge: `${dosenLuaranList.length}` },
          { id: 'master-data', label: 'Dokumen Kurikulum & Data', icon: Database, badge: 'Lihat' },
          { id: 'jadwal', label: 'Jadwal Mata Kuliah Diampu', icon: Calendar },
          { id: 'presensi', label: 'Presensi Kelas & BAP', icon: CalendarCheck },
          { id: 'penilaian', label: 'Penilaian Tugas & Ujian MK', icon: LineChart },
          { id: 'tugas-akhir', label: 'Penilaian TA & Penguji', icon: Award },
          { id: 'logbook-tesis', label: 'Bimbingan & Logbook Tesis', icon: FileSignature },
          { id: 'penasihat-akademik', label: 'Penasihat Akademik (PA)', icon: HeartHandshake },
          { id: 'survei-mutu-dosen', label: 'Survei Visi & Pelayanan', icon: ClipboardList },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Dosen', icon: User },
        ];

      case 'mahasiswa':
        return [
          { id: 'dashboard', label: 'Dasbor Mahasiswa', icon: LayoutDashboard },
          {
            id: 'jurnal-akademik',
            label: 'Jurnal Akademik',
            icon: GitBranch,
            badge: myStudentJurnalCount > 0 ? `${myStudentJurnalCount} Naskah` : null
          },
          { id: 'karya-publikasi-hki', label: 'Publikasi Sinta & Paten HKI', icon: Award, badge: `${mahasiswaKaryaList.length}` },
          { id: 'edom-mahasiswa', label: 'Kuesioner EDOM Dosen', icon: Star, badge: pendingEdomCount > 0 ? `${pendingEdomCount} Belum` : 'Selesai' },
          {
            id: 'survei-kepuasan-mhs',
            label: 'Survei Pelayanan & Visi',
            icon: ClipboardList,
            badge: openSurveiPeriod ? (studentDoneSurvei ? 'Selesai' : 'Isi Survei') : null
          },
          { id: 'master-data', label: 'Dokumen Kurikulum OBE', icon: Database, badge: 'Lihat' },
          { id: 'milestone-tesis', label: 'Tracking Milestone Tesis', icon: Compass, badge: 'Sidang 24 Okt' },
          { id: 'repositori-dokumen', label: 'Repositori Berkas Tesis & LoA', icon: Archive },
          { id: 'logbook-tesis', label: 'Logbook Bimbingan Tesis', icon: FileSignature },
          { id: 'tugas-akhir', label: 'Pendaftaran Ujian Tugas Akhir', icon: Award },
          { id: 'penilaian', label: 'Penyerahan & Penilaian Tugas', icon: Upload },
          { id: 'jadwal', label: 'Jadwal & Integrasi Kalender', icon: Calendar },
          { id: 'presensi', label: 'Presensi Mata Kuliah Saya', icon: CalendarCheck },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Mahasiswa', icon: User },
        ];

      case 'direktur':
        return [
          { id: 'dashboard', label: 'Dasbor Direktur Pascasarjana', icon: LayoutDashboard },
          { id: 'master-data', label: 'Master Data & Sinkronisasi', icon: Database, badge: 'Lihat' },
          { id: 'akreditasi-mutu', label: 'Akreditasi Unggul (Buku 4)', icon: ShieldCheck, badge: 'Unggul 5 Thn' },
          { id: 'kurikulum', label: 'Validasi Penugasan & SK Resmi', icon: ShieldCheck, badge: pendingKurikulum > 0 ? pendingKurikulum : null },
          { id: 'penilaian', label: 'Ketercapaian CPMK & Grafik Nilai', icon: LineChart },
          { id: 'laporan-bulanan', label: 'Rekapitulasi Laporan Bulanan', icon: Send },
          { id: 'jadwal', label: 'Jadwal & Kalender Pascasarjana', icon: Calendar },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Direktur', icon: User },
        ];

      default:
        return [
          { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
          { id: 'panduan-penggunaan', label: 'Panduan & Video Tutorial', icon: PlayCircle },
          { id: 'profil', label: 'Profil Saya', icon: User },
        ];
    }
  };

  const menuItems = getMenuItems();

  return (
    <aside className="w-full lg:w-64 shrink-0">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        {/* Profile Card Snippet */}
        <div className="p-3 mb-4 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800 dark:to-slate-800/60 border border-emerald-100 dark:border-slate-700 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow shrink-0">
              {roleInfo.tag}
            </div>
            <div className="overflow-hidden">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block truncate">
                {roleInfo.label}
              </span>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                {roleInfo.name}
              </p>
            </div>
          </div>

          {activeUserId === 'dos-1' && (userRole === 'kaprodi' || userRole === 'dosen') && (
            <button
              type="button"
              onClick={() => login(userRole === 'kaprodi' ? 'dosen' : 'kaprodi', 'dos-1')}
              className="w-full py-1.5 px-2.5 rounded-lg bg-white/90 dark:bg-slate-900/90 hover:bg-emerald-600 hover:text-white dark:hover:bg-emerald-600 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700 text-[11px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              title="Beralih antara akun jabatan Kaprodi dan akun Dosen Pengampu Mata Kuliah"
            >
              <RefreshCw className="w-3 h-3 shrink-0" />
              <span>
                {userRole === 'kaprodi' ? 'Beralih ke Dosen Pengampu' : 'Kembali ke Mode Kaprodi'}
              </span>
            </button>
          )}
        </div>

        {/* Navigation List */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20 dark:bg-emerald-600'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                  <span className="text-left truncate">{item.label}</span>
                </div>
                {item.badge !== null && item.badge !== undefined && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] rounded-full text-white font-bold bg-amber-500 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Kurikulum Highlights / Info Box */}
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-2">
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium">
                <Layers className="w-3.5 h-3.5 text-emerald-500" /> Beban Kurikulum:
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-200">47 SKS (4 Smt)</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> Jenjang & Level:
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-200">S2, KKNI 8</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="flex items-center gap-1 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Penciri:
              </span>
              <span className="font-bold text-slate-700 dark:text-slate-200 truncate max-w-[100px]" title="AIK Islam Berkemajuan">
                AIK Berkemajuan
              </span>
            </div>
          </div>
        </div>

        {/* Explicit Logout Button in Sidebar */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50/70 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/60 border border-rose-200/60 dark:border-rose-900/40 transition shadow-sm"
            title="Keluar dari sesi dan kembali ke Dashboard Login"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
