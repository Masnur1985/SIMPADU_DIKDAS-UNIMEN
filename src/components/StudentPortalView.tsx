import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  CalendarCheck,
  LineChart,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  QrCode,
  ExternalLink,
  BookOpen,
  TrendingUp,
  FileCheck,
  Star,
  ArrowRight
} from 'lucide-react';
import { getGoogleCalendarLink } from '../utils/calendar';

export const StudentPortalView: React.FC = () => {
  const {
    activeUserId,
    mahasiswaList,
    activeCourse,
    pertemuanList,
    nilaiMahasiswaList,
    tesisList,
    rekognisiList,
    updatePresensi,
    setActiveTab,
    edomPeriods,
    showToast,
  } = useApp();

  const currentMhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];
  const mhsNilai = nilaiMahasiswaList.find((n) => n.mahasiswaId === currentMhs.id);
  const mhsTesis = tesisList.find((t) => t.mahasiswaId === currentMhs.id);
  const mhsRekog = rekognisiList.find((r) => r.mahasiswaId === currentMhs.id);

  const [pinCode, setPinCode] = useState('');
  const [presensiSuccess, setPresensiSuccess] = useState(false);

  // Today's ongoing or upcoming meeting
  const upcomingMeeting = pertemuanList.find((p) => p.status === 'Sedang Berlangsung') || pertemuanList[5];
  const myPresensiRecord = upcomingMeeting.presensiList.find((r) => r.mahasiswaId === currentMhs.id);

  const handleSelfCheckIn = () => {
    if (upcomingMeeting.isLocked) {
      showToast({
        title: 'Presensi Sudah Ditutup',
        message: 'Presensi pada pertemuan ini telah dikunci oleh dosen pengampu.',
        variant: 'warning',
        category: 'presensi',
      });
      return;
    }
    if (pinCode.trim() !== upcomingMeeting.kodePresensi) {
      showToast({
        title: 'Kode PIN Tidak Sesuai',
        message: 'Pastikan kode PIN sama dengan yang diinstruksikan dosen.',
        variant: 'error',
        category: 'presensi',
      });
      return;
    }
    updatePresensi(upcomingMeeting.nomorPertemuan, currentMhs.id, 'Hadir', 'Presensi Mandiri Mahasiswa', 'Kode Kehadiran');
    setPresensiSuccess(true);
    setPinCode('');
  };

  // Calculate my attendance percentage
  const completedMeetings = pertemuanList.filter((p) => p.status === 'Selesai');
  const myPresentCount = completedMeetings.reduce((acc, p) => {
    const r = p.presensiList.find((x) => x.mahasiswaId === currentMhs.id);
    return r && r.status === 'Hadir' ? acc + 1 : acc;
  }, 0);
  const myAttendancePct = completedMeetings.length > 0 ? Math.round((myPresentCount / completedMeetings.length) * 100) : 100;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Student Identity Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-xs font-bold border border-emerald-500/30">
              Portal Mahasiswa S2 • {currentMhs.konsentrasi}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
              {currentMhs.nama}
            </h1>
            <p className="text-xs text-emerald-200/80 font-mono mt-1">
              NIM: {currentMhs.nim} • Angkatan {currentMhs.angkatan} • Status: {currentMhs.status}
            </p>
          </div>

          <div className="flex items-center gap-3 bg-white/10 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/15">
            <div>
              <span className="text-[10px] text-emerald-200 uppercase font-bold block">Indeks Capaian:</span>
              <span className="text-2xl font-black text-white">
                {mhsNilai?.hurufMutu || 'A'}
              </span>
              <span className="text-xs text-emerald-200 ml-1">({mhsNilai?.nilaiAkhirAngka || 91.5})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Notification Banner: Periode Pengisian EDOM Dibuka */}
      {edomPeriods.some((p) => p.status === 'Buka') && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-teal-500/15 border-2 border-amber-400/60 dark:border-amber-500/50 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 text-[10px] font-black tracking-wider uppercase border border-emerald-500/30">
                Notifikasi Real-Time EDOM
              </span>
            </div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500 animate-bounce" />
              Periode Pengisian Evaluasi Dosen (EDOM) Sedang Dibuka!
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Evaluasi kinerja dosen pengampu semester ini secara daring, aman, dan anonim untuk peningkatan mutu pembelajaran.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('edom-mahasiswa')}
            className="flex-shrink-0 px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 dark:text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
          >
            <span>Buka Evaluasi EDOM</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Quick Action Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Quick Attendance Check-in Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4 text-emerald-600" /> Presensi Hari Ini
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                P{upcomingMeeting.nomorPertemuan}
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
              [{activeCourse.kode}] {upcomingMeeting.topik}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {upcomingMeeting.tanggal} • {upcomingMeeting.waktuMulai} WITA • {upcomingMeeting.ruang}
            </p>

            <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              {myPresensiRecord ? (
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4" />
                  Presensi Terverifikasi ({myPresensiRecord.status}) jam {myPresensiRecord.waktuPresensi}
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    Masukkan 6-Digit Kode Presensi Dosen:
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={6}
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="e.g. 612984"
                      className="p-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono text-center text-sm font-bold tracking-widest text-slate-800 dark:text-slate-200 flex-1"
                    />
                    <button
                      onClick={handleSelfCheckIn}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition"
                    >
                      Kirim Presensi
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500">Akumulasi Kehadiran:</span>
            <span className="font-bold text-emerald-600">{myAttendancePct}% (Memenuhi Syarat Ujian)</span>
          </div>
        </div>

        {/* Final Project Status Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-purple-600" /> Progres Tugas Akhir
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                {mhsRekog ? 'Jalur Rekognisi Artikel' : 'Jalur Tesis'}
              </span>
            </div>

            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3 line-clamp-2">
              {mhsRekog ? mhsRekog.judulArtikel : (mhsTesis ? mhsTesis.judulTesis : 'Pengajuan Topik Tesis')}
            </h3>

            <div className="mt-4 space-y-2 text-xs">
              {mhsRekog ? (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Jurnal:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{mhsRekog.namaJurnal}</span>
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-slate-500">Status Ekuivalensi:</span>
                    <span className="font-bold text-emerald-600">{mhsRekog.statusDiseminasi}</span>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Seminar Proposal:</span>
                    <span className="font-bold text-emerald-600">{mhsTesis?.tahapSempro.status || 'Lulus'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Seminar Hasil:</span>
                    <span className="font-bold text-emerald-600">{mhsTesis?.tahapSemhas.status || 'Lulus'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Ujian Tutup:</span>
                    <span className="font-bold text-purple-600">{mhsTesis?.tahapUjianTutup.status || 'Terjadwal'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              onClick={() => setActiveTab('tugas-akhir')}
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
            >
              Lihat Detail Tugas Akhir &rarr;
            </button>
          </div>
        </div>
      </div>

      {/* Mini Schedule & Quick Calendar Sync */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Jadwal Kuliah Mendatang & Sinkronisasi
            </h3>
            <p className="text-xs text-slate-500">
              Sinkronkan otomatis ke kalender ponsel Anda
            </p>
          </div>

          <button
            onClick={() => setActiveTab('jadwal')}
            className="text-xs font-bold text-emerald-600 hover:underline"
          >
            Lihat Semua Jadwal
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {pertemuanList.slice(5, 8).map((p) => (
            <div key={p.nomorPertemuan} className="py-3 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Pertemuan {p.nomorPertemuan}: {p.topik}
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {p.tanggal} • {p.waktuMulai} - {p.waktuSelesai} WITA • {p.ruang}
                </p>
              </div>

              <a
                href={getGoogleCalendarLink(p, activeCourse.nama, activeCourse.kode)}
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px] shrink-0 hover:bg-blue-100 transition"
              >
                + Google Cal
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
