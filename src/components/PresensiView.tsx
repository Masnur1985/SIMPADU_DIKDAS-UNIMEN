import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PertemuanKuliah, AttendanceStatus } from '../types';
import { QRCodeSVG } from 'qrcode.react';
import {
  CalendarCheck,
  QrCode,
  KeyRound,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Download,
  Calendar,
  RefreshCw,
  Clock,
  Printer,
  FileSpreadsheet,
  Send,
  UserCheck,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  FileText,
  Sparkles,
  PenTool,
  Search,
  Layers
} from 'lucide-react';
import {
  exportPresensiToCsv,
  printFormatAbsen16PertemuanOfficial,
  printFormatBap16PertemuanOfficial,
  printRekapPresensiFiltered,
} from '../utils/export';
import {
  JENIS_MK_OPTIONS,
  KELAS_OPTIONS,
  KONSENTRASI_OPTIONS,
  PrintPresensiFilterMeta,
  filterMahasiswaPresensi,
  filterMataKuliahOptions,
  resolveCourseJadwalLabel,
  resolveCourseLecturersTeam,
  resolveCourseTahunAkademik,
  resolveMahasiswaKelas,
} from '../utils/presensiHelpers';
import { downloadIcsFile, generateIcsSchedule, getGoogleCalendarLink } from '../utils/calendar';
import { BapDetailModal } from './bap/BapDetailModal';

export const PresensiView: React.FC = () => {
  const {
    activeCourse,
    mataKuliahList,
    jadwalKuliahList,
    selectedCourseKode,
    setSelectedCourseKode,
    pertemuanList,
    mahasiswaList,
    userRole,
    activeUserId,
    updatePresensi,
    generateNewKodePresensi,
    toggleLockPertemuan,
    addNotification,
    dosenList,
    angkatanList,
    generateBapOtomatisDariPresensi,
    signBapDosen,
    validasiBapKaprodi,
    syncCohortUsersAndAttendance,
    showToast,
  } = useApp();

  const currentDosen =
    dosenList?.find((d) => activeCourse.dosenPengampuIds?.includes(d.id) || d.id === activeCourse.koordinatorId) ||
    dosenList?.[0];

  const [selectedPertemuanNo, setSelectedPertemuanNo] = useState<number>(6); // Active ongoing
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');
  const [selectedAngkatan, setSelectedAngkatan] = useState<string>('Semua');
  const [selectedKonsentrasi, setSelectedKonsentrasi] = useState<string>('Semua');
  const [selectedJenisMk, setSelectedJenisMk] = useState<string>('Semua');
  const [searchMhs, setSearchMhs] = useState<string>('');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [isBapModalOpen, setIsBapModalOpen] = useState(false);
  const [studentInputCode, setStudentInputCode] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [selectedStatusSelf, setSelectedStatusSelf] = useState<AttendanceStatus>('Hadir');

  const cohortOptions = Array.from(
    new Set([
      ...angkatanList.map((a) => a.tahun),
      ...mahasiswaList.map((m) => m.angkatan).filter(Boolean),
    ])
  ).sort();

  const filteredMataKuliah = filterMataKuliahOptions(
    mataKuliahList,
    selectedJenisMk,
    selectedKonsentrasi
  );

  const handleJenisMkChange = (jenis: string) => {
    setSelectedJenisMk(jenis);
    const nextCourses = filterMataKuliahOptions(mataKuliahList, jenis, selectedKonsentrasi);
    if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === selectedCourseKode)) {
      setSelectedCourseKode(nextCourses[0].kode);
    }
  };

  const handleKonsentrasiChange = (kons: string) => {
    setSelectedKonsentrasi(kons);
    const nextCourses = filterMataKuliahOptions(mataKuliahList, selectedJenisMk, kons);
    if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === selectedCourseKode)) {
      setSelectedCourseKode(nextCourses[0].kode);
    }
  };

  const scopedMahasiswa = filterMahasiswaPresensi(mahasiswaList, {
    kelas: selectedKelas,
    angkatan: selectedAngkatan,
    konsentrasi: selectedKonsentrasi,
    activeCourse,
    search: searchMhs,
  });

  const timDosenActive = resolveCourseLecturersTeam(activeCourse, dosenList, currentDosen);
  const currentPertemuan =
    pertemuanList.find((p) => p.nomorPertemuan === selectedPertemuanNo) || pertemuanList[0];

  const activeFilterMeta: PrintPresensiFilterMeta = {
    kelas: selectedKelas,
    angkatan: selectedAngkatan,
    konsentrasi:
      selectedKonsentrasi === 'Semua' && activeCourse.jenis === 'Pilihan Konsentrasi' && activeCourse.konsentrasi
        ? `${activeCourse.konsentrasi} (Pilihan MK)`
        : selectedKonsentrasi,
    jenisMkFilter: selectedJenisMk,
    jadwalLabel: resolveCourseJadwalLabel(activeCourse, jadwalKuliahList, currentPertemuan),
    timDosenList: timDosenActive,
    tahunAkademik: resolveCourseTahunAkademik(activeCourse, selectedAngkatan),
  };

  // Calculate statistics
  const completedMeetings = pertemuanList.filter((p) => p.status === 'Selesai');
  const meetingCount = completedMeetings.length || 1;

  // Student cumulative attendance percentage (scoped by selected Angkatan & search)
  const studentStats = scopedMahasiswa.map((mhs) => {
    let hadir = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;

    pertemuanList.forEach((p) => {
      const rec = p.presensiList.find((r) => r.mahasiswaId === mhs.id);
      if (rec) {
        if (rec.status === 'Hadir') hadir++;
        else if (rec.status === 'Sakit') sakit++;
        else if (rec.status === 'Izin') izin++;
        else if (rec.status === 'Alpa') alpa++;
      } else if (p.status === 'Selesai') {
        alpa++;
      }
    });

    const persen = Math.round((hadir / meetingCount) * 100);
    return {
      ...mhs,
      hadir,
      sakit,
      izin,
      alpa,
      persen,
      isDanger: persen < 75,
    };
  });

  // Current meeting present count for scoped cohort
  const scopedIds = new Set(scopedMahasiswa.map((m) => m.id));
  const currentPresentCount = currentPertemuan.presensiList.filter(
    (r) => scopedIds.has(r.mahasiswaId) && r.status === 'Hadir'
  ).length;
  const currentAttendancePct =
    scopedMahasiswa.length > 0
      ? Math.round((currentPresentCount / scopedMahasiswa.length) * 100)
      : 0;

  const handleSyncAllAttendance = () => {
    const res = syncCohortUsersAndAttendance(selectedAngkatan);
    const msg = `Absensi tersinkronisasi (${res.timestamp}): ${res.syncedAttendanceCount} entri kehadiran lintas ${res.cohortsCount} angkatan.`;
    setSyncNotice(msg);
    showToast({
      title: 'Sinkronisasi Presensi Berhasil',
      message: msg,
      variant: 'success',
      category: 'presensi',
    });
    setTimeout(() => setSyncNotice(null), 5000);
  };

  // Student self-attendance submit
  const handleStudentSelfCheckIn = () => {
    if (currentPertemuan.isLocked) {
      showToast({
        title: 'Presensi Pertemuan Dikunci',
        message: 'Presensi pada pertemuan ini telah dikunci oleh dosen pengampu.',
        variant: 'warning',
        category: 'presensi',
      });
      return;
    }

    if (selectedStatusSelf === 'Hadir') {
      if (studentInputCode.trim() !== currentPertemuan.kodePresensi) {
        showToast({
          title: 'Kode Presensi Tidak Sesuai',
          message: 'Silakan masukkan 6 digit kode yang diberikan oleh dosen pengampu.',
          variant: 'error',
          category: 'presensi',
        });
        return;
      }
    }

    updatePresensi(
      currentPertemuan.nomorPertemuan,
      activeUserId,
      selectedStatusSelf,
      studentNote,
      selectedStatusSelf === 'Hadir' ? 'Kode Kehadiran' : 'Self Check-in'
    );
    setStudentInputCode('');
    setStudentNote('');
  };

  const handleSendReminderNotif = () => {
    addNotification(
      `Pengingat Perkuliahan [${activeCourse.kode}]`,
      `Pengingat resmi telah disiarkan ke seluruh mahasiswa S2 untuk Pertemuan ${currentPertemuan.nomorPertemuan}: ${currentPertemuan.topik}`,
      'reminder'
    );
    showToast({
      title: 'Pengingat Perkuliahan Terkirim',
      message: `Notifikasi pengingat Pertemuan ${currentPertemuan.nomorPertemuan} (${activeCourse.kode}) telah dikirim ke mahasiswa.`,
      variant: 'info',
      category: 'presensi',
    });
  };

  const handleExportIcsAll = () => {
    const icsData = generateIcsSchedule(activeCourse.nama, activeCourse.kode, pertemuanList);
    downloadIcsFile(`Jadwal_Kuliah_${activeCourse.kode}_UNIMEN.ics`, icsData);
  };

  const handlePrintPdfPresensi = () => {
    printRekapPresensiFiltered(
      activeCourse,
      scopedMahasiswa,
      pertemuanList,
      currentDosen,
      activeFilterMeta
    );
  };

  return (
    <div className="space-y-6">
      {/* Header and Course Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarCheck className="w-6 h-6 text-emerald-600" />
            Presensi Digital & Pemantauan Kehadiran Terintegrasi
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Absensi digital QR & Kode PIN • Dasbor Pemantauan Otomatis • Pengingat Notifikasi & Kalender Pribadi
          </p>
        </div>

        {/* Course, Class, Cohort, Concentration & Elective Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">Kelas</span>
            <select
              aria-label="Filter Kelas"
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              {KELAS_OPTIONS.map((kls) => (
                <option key={kls} value={kls}>
                  {kls === 'Semua' ? 'Semua Kelas' : kls}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
            <Layers className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <select
              aria-label="Filter Angkatan"
              value={selectedAngkatan}
              onChange={(e) => setSelectedAngkatan(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="Semua">Semua Angkatan ({mahasiswaList.length})</option>
              {cohortOptions.map((c) => {
                const count = mahasiswaList.filter((m) => m.angkatan === c).length;
                return (
                  <option key={c} value={c}>
                    Angkatan {c} ({count})
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">Kons.</span>
            <select
              aria-label="Filter Konsentrasi"
              value={selectedKonsentrasi}
              onChange={(e) => handleKonsentrasiChange(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              <option value="Semua">Semua Konsentrasi</option>
              {activeCourse.jenis === 'Pilihan Konsentrasi' && activeCourse.konsentrasi && (
                <option value="Sesuai MK">Sesuai MK ({activeCourse.konsentrasi})</option>
              )}
              {KONSENTRASI_OPTIONS.map((kons) => (
                <option key={kons} value={kons}>
                  {kons}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 shrink-0">Jenis</span>
            <select
              aria-label="Filter Jenis Mata Kuliah"
              value={selectedJenisMk}
              onChange={(e) => handleJenisMkChange(e.target.value)}
              className="w-full bg-transparent text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none"
            >
              {JENIS_MK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <select
            aria-label="Pilih Mata Kuliah"
            value={selectedCourseKode}
            onChange={(e) => setSelectedCourseKode(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500"
          >
            {(filteredMataKuliah.length > 0 ? filteredMataKuliah : mataKuliahList).map((m) => (
              <option key={m.kode} value={m.kode}>
                [{m.kode}] {m.nama} ({m.sks} SKS · {m.jenis === 'Pilihan Konsentrasi' ? 'Pilihan' : m.jenis})
              </option>
            ))}
          </select>
        </div>
      </div>

      {syncNotice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {/* Action Toolbar: Official UNIMEN Prints (3 Penandatangan QR), Sync, Export Excel/PDF, Add to Calendar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Cakupan Cetak PDF:
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold whitespace-nowrap">
              Kelas: {selectedKelas === 'Semua' ? 'Semua' : selectedKelas}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold whitespace-nowrap">
              Angkatan: {selectedAngkatan}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold whitespace-nowrap">
              Konsentrasi: {activeFilterMeta.konsentrasi}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums whitespace-nowrap">
              {scopedMahasiswa.length} Mahasiswa Terfilter
            </span>
          </div>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Pengesahan PDF: Dosen Pengampu ({timDosenActive.length} QR) &bull; Kaprodi &bull; Direktur
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Format Absen Resmi 16 Pertemuan */}
            <button
              onClick={() =>
                printFormatAbsen16PertemuanOfficial(
                  activeCourse,
                  scopedMahasiswa,
                  pertemuanList,
                  currentDosen,
                  activeFilterMeta
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
              title="Cetak Format Absen 16 Pertemuan Resmi Pascasarjana UNIMEN (3 Penandatangan QR)"
            >
              <Printer className="w-4 h-4" />
              Format Absen 16 Pertemuan (Resmi)
            </button>

            {/* Format BAP Resmi 16 Pertemuan */}
            <button
              onClick={() =>
                printFormatBap16PertemuanOfficial(
                  activeCourse,
                  pertemuanList,
                  currentDosen,
                  scopedMahasiswa,
                  activeFilterMeta
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
              title="Cetak Format Berita Acara Perkuliahan (BAP) 16 Pertemuan Resmi UNIMEN (3 Penandatangan QR)"
            >
              <Printer className="w-4 h-4" />
              BAP 16 Pertemuan (Resmi)
            </button>

            {/* Buka Lembar BAP Pertemuan Aktif & TTD Digital */}
            <button
              onClick={() => setIsBapModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
              title="Buka Lembar BAP & Tanda Tangan Digital Pertemuan Ini"
            >
              <FileText className="w-4 h-4" />
              BAP P{currentPertemuan.nomorPertemuan} (TTD Digital)
              {currentPertemuan.bap?.validasiKaprodi?.status === 'Divalidasi Kaprodi' ? (
                <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
              ) : currentPertemuan.bap?.statusValidasi === 'Menunggu Validasi Kaprodi' ? (
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping"></span>
              ) : null}
            </button>

            <button
              onClick={() =>
                exportPresensiToCsv(activeCourse, scopedMahasiswa, pertemuanList, activeFilterMeta)
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs font-bold transition whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Ekspor Excel (CSV)
            </button>

            <button
              onClick={handlePrintPdfPresensi}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 text-xs font-bold transition whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              Rekap Singkat (PDF)
            </button>

            <button
              onClick={handleExportIcsAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-xs font-bold transition whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 text-blue-600" />
              Kalender (.ics)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSyncAllAttendance}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
              title="Sinkronkan daftar kehadiran seluruh mahasiswa lintas angkatan"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkronkan Absensi Angkatan
            </button>
            <button
              onClick={handleSendReminderNotif}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition shadow-sm whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              Kirim Pengingat Mahasiswa
            </button>
          </div>
        </div>
      </div>

      {/* 16 Pertemuan Strip Navigator */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Daftar 16 Pertemuan Semester (P1 s/d P16)
          </span>
          <span className="text-xs text-emerald-600 font-bold">
            Pertemuan Terpilih: P{selectedPertemuanNo}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-16 gap-1.5">
          {pertemuanList.map((p) => {
            const isSelected = p.nomorPertemuan === selectedPertemuanNo;
            const isCompleted = p.status === 'Selesai';
            const isOngoing = p.status === 'Sedang Berlangsung';

            return (
              <button
                key={p.nomorPertemuan}
                onClick={() => setSelectedPertemuanNo(p.nomorPertemuan)}
                className={`py-2 px-1 rounded-xl text-center transition flex flex-col items-center justify-center border ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-md'
                    : isOngoing
                    ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 animate-pulse'
                    : isCompleted
                    ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-slate-500'
                }`}
              >
                <span className="text-[10px] font-bold block leading-none">P{p.nomorPertemuan}</span>
                <span className="text-[9px] mt-1 opacity-80 leading-none">
                  {p.nomorPertemuan === 8 ? 'UTS' : p.nomorPertemuan === 16 ? 'UAS' : p.status.substring(0, 3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Live Meeting Attendance Room & Cumulative Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Pertemuan Details & Absensi Mahasiswa */}
        <div className="lg:col-span-2 space-y-4">
          {/* Card Detail Pertemuan Terpilih */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-black">
                    Pertemuan {currentPertemuan.nomorPertemuan}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                    {currentPertemuan.tanggal} • {currentPertemuan.waktuMulai} - {currentPertemuan.waktuSelesai} WITA
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      currentPertemuan.status === 'Selesai'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : currentPertemuan.status === 'Sedang Berlangsung'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {currentPertemuan.status}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                  {currentPertemuan.topik}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Sub-topik: {currentPertemuan.subTopik} • Ruang: <strong>{currentPertemuan.ruang}</strong> ({currentPertemuan.metode})
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setIsBapModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/60 dark:hover:bg-purple-900 text-purple-700 dark:text-purple-300 text-xs font-bold transition"
                  title="Buka Berita Acara Perkuliahan (BAP) Sesi Kuliah Ini"
                >
                  <FileText className="w-3.5 h-3.5" />
                  BAP Sesi Kuliah
                </button>
                {/* Sync single event to Google Calendar Link */}
                <a
                  href={getGoogleCalendarLink(currentPertemuan, activeCourse.nama, activeCourse.kode)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs font-bold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  + Google Calendar
                </a>
              </div>
            </div>

            {/* Attendance QR & PIN Token Controls (for Lecturer/Admin) */}
            <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-blue-500/10 border border-emerald-200 dark:border-emerald-800/60 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  onClick={() => setShowQrModal(true)}
                  className="w-16 h-16 bg-white dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition"
                  title="Klik untuk perbesar QR Code di layar proyektor kelas"
                >
                  <QrCode className="w-10 h-10 text-slate-800 dark:text-white" />
                  <span className="text-[9px] font-bold text-emerald-600">Scan QR</span>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                    Kode Kehadiran 6-Digit:
                  </span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-xl font-black tracking-widest text-emerald-700 dark:text-emerald-300 bg-white dark:bg-slate-800 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
                      {currentPertemuan.kodePresensi}
                    </span>
                    <button
                      onClick={() => generateNewKodePresensi(currentPertemuan.nomorPertemuan)}
                      title="Generate Kode Baru"
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 text-slate-600 hover:text-emerald-600 border border-slate-200 dark:border-slate-700 transition"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Lock/Unlock Toggle */}
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => toggleLockPertemuan(currentPertemuan.nomorPertemuan)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition ${
                    currentPertemuan.isLocked
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow'
                  }`}
                >
                  {currentPertemuan.isLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Presensi Terkunci
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" /> Buka Presensi
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Self Attendance Box for Student Role */}
            <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                Formulir Presensi Mandiri Mahasiswa (Self Check-in)
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Mahasiswa dapat memasukkan 6-digit kode kehadiran dari dosen atau melampirkan keterangan izin/sakit.
              </p>

              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 block mb-1">Status Kehadiran:</label>
                  <select
                    value={selectedStatusSelf}
                    onChange={(e) => setSelectedStatusSelf(e.target.value as AttendanceStatus)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 font-bold"
                  >
                    <option value="Hadir">Hadir (Isi Kode PIN)</option>
                    <option value="Izin">Izin (Sertakan Keterangan)</option>
                    <option value="Sakit">Sakit (Sertakan Keterangan)</option>
                  </select>
                </div>

                {selectedStatusSelf === 'Hadir' ? (
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Kode 6-Digit:</label>
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 582910"
                      value={studentInputCode}
                      onChange={(e) => setStudentInputCode(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold tracking-widest text-slate-800 dark:text-slate-200"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Alasan / Catatan:</label>
                    <input
                      type="text"
                      placeholder="e.g. Surat tugas / sakit"
                      value={studentNote}
                      onChange={(e) => setStudentNote(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                    />
                  </div>
                )}

                <div className="flex items-end">
                  <button
                    onClick={handleStudentSelfCheckIn}
                    disabled={currentPertemuan.isLocked}
                    className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold transition shadow"
                  >
                    Kirim Presensi Sekarang
                  </button>
                </div>
              </div>
            </div>

            {/* Attendance List for Current Meeting */}
            <div className="mt-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Daftar Presensi Pertemuan {currentPertemuan.nomorPertemuan} ({currentPresentCount} / {scopedMahasiswa.length} Hadir)
                  </span>
                  <span className="ml-2 text-xs font-bold text-emerald-600 tabular-nums">
                    {currentAttendancePct}% Kehadiran
                  </span>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchMhs}
                    onChange={(e) => setSearchMhs(e.target.value)}
                    placeholder="Cari nama / NIM mahasiswa..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2 max-h-[560px] overflow-y-auto pr-1">
                {scopedMahasiswa.map((mhs, mIdx) => {
                  const record = currentPertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
                  const status = record?.status || (currentPertemuan.status === 'Selesai' ? 'Alpa' : '-');
                  const kelasMhs = resolveMahasiswaKelas(mhs, mIdx);

                  return (
                    <div
                      key={mhs.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {mhs.nama}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">({mhs.nim})</span>
                          <span className="text-[10px] font-semibold text-teal-600 dark:text-teal-400">
                            &middot; {kelasMhs}
                          </span>
                          <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                            &middot; Angkatan {mhs.angkatan}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{mhs.konsentrasi}</span>
                          {record?.waktuPresensi && (
                            <span className="text-[10px] text-emerald-600 font-medium">
                              • Jam {record.waktuPresensi} ({record.metode})
                            </span>
                          )}
                          {record?.catatan && (
                            <span className="text-[10px] text-amber-600 italic">
                              • "{record.catatan}"
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Status Badges & Quick Action */}
                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as AttendanceStatus[]).map((st) => (
                          <button
                            key={st}
                            onClick={() =>
                              updatePresensi(currentPertemuan.nomorPertemuan, mhs.id, st, undefined, 'Dosen Manual')
                            }
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                              status === st
                                ? st === 'Hadir'
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : st === 'Izin'
                                  ? 'bg-blue-600 text-white shadow-sm'
                                  : st === 'Sakit'
                                  ? 'bg-amber-600 text-white shadow-sm'
                                  : 'bg-rose-600 text-white shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Pemantauan Kehadiran Akumulatif & Warning Indicator */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm sticky top-24">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Pemantauan Kehadiran Otomatis
              </span>
              <span className="text-xs font-bold text-emerald-600">
                Syarat Ujian: ≥ 75%
              </span>
            </div>

            <div className="mt-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                Sistem secara otomatis menghitung persentase kehadiran dan menandai mahasiswa yang berada di bawah batas minimal 75%.
              </p>
            </div>

            {/* List of Student Attendance Pct */}
            <div className="mt-4 space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {studentStats.map((s) => (
                <div
                  key={s.id}
                  className={`p-3 rounded-xl border transition ${
                    s.isDanger
                      ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {s.nama}
                    </span>
                    <span
                      className={`text-xs font-black tabular-nums ${
                        s.isDanger ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {s.persen}%
                    </span>
                  </div>

                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        s.isDanger ? 'bg-rose-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${s.persen}%` }}
                    ></div>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      {s.hadir} Hadir • {s.izin} Izin • {s.sakit} Sakit • {s.alpa} Alpa
                    </span>
                    {s.isDanger ? (
                      <span className="font-bold text-rose-600 flex items-center gap-0.5">
                        <AlertTriangle className="w-3 h-3" /> Peringatan
                      </span>
                    ) : (
                      <span className="font-bold text-emerald-600 flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Memenuhi Syarat
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Rekap Kehadiran Stats */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1.5 text-slate-600 dark:text-slate-400 tabular-nums">
              <div className="flex justify-between">
                <span>Total Pertemuan Terlaksana:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{meetingCount} dari 16</span>
              </div>
              <div className="flex justify-between">
                <span>Rata-rata Kehadiran Kelas:</span>
                <span className="font-bold text-emerald-600">
                  {studentStats.length > 0
                    ? Math.round(studentStats.reduce((acc, c) => acc + c.persen, 0) / studentStats.length)
                    : 0}%
                </span>
              </div>
              <div className="flex justify-between">
                <span>Mahasiswa Kategori Waspada:</span>
                <span className="font-bold text-rose-600">
                  {studentStats.filter((s) => s.isDanger).length} orang
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Presentation Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-8 border border-slate-200 dark:border-slate-700 shadow-2xl text-center">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Scan QR Presensi Digital
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              [P{currentPertemuan.nomorPertemuan}] {currentPertemuan.topik}
            </p>

            <div className="my-6 p-6 bg-white rounded-2xl border-4 border-emerald-500 shadow-inner flex flex-col items-center justify-center">
              {/* Dynamic QR Display */}
              <div className="p-3 bg-white rounded-xl shadow-sm flex items-center justify-center border-2 border-dashed border-emerald-300">
                <QRCodeSVG
                  value={JSON.stringify({
                    pertemuan: currentPertemuan.nomorPertemuan,
                    pin: currentPertemuan.kodePresensi,
                    token: currentPertemuan.qrToken
                  })}
                  size={200}
                  level="H"
                  fgColor="#0f172a"
                  bgColor="#ffffff"
                />
              </div>
              <span className="mt-3 text-xs font-mono font-bold text-slate-600 break-all">
                {currentPertemuan.qrToken}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 mb-6">
              <span className="text-xs text-slate-500 block">Kode 6-Digit Alternatif:</span>
              <span className="font-mono text-3xl font-black tracking-widest text-emerald-600 dark:text-emerald-400">
                {currentPertemuan.kodePresensi}
              </span>
            </div>

            <button
              onClick={() => setShowQrModal(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow"
            >
              Tutup Tampilan Proyektor
            </button>
          </div>
        </div>
      )}

      {/* BAP Detail Modal with Auto Presensi Pull and Tri-Partite QR Signature */}
      <BapDetailModal
        isOpen={isBapModalOpen}
        onClose={() => setIsBapModalOpen(false)}
        pertemuan={currentPertemuan}
        course={activeCourse}
        dosen={currentDosen}
        dosenList={dosenList}
        mahasiswaList={scopedMahasiswa}
        userRole={userRole}
        filterMeta={activeFilterMeta}
        onAutoPullPresensi={generateBapOtomatisDariPresensi}
        onSignDosen={signBapDosen}
        onValidasiKaprodi={validasiBapKaprodi}
      />
    </div>
  );
};
