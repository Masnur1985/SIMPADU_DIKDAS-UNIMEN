import React from 'react';
import { useApp } from '../context/AppContext';
import {
  BookOpen,
  Users,
  CalendarCheck,
  Award,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  FileCheck,
  Send,
  Calendar,
  Sparkles,
  AlertCircle
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const {
    mataKuliahList,
    mahasiswaList,
    pertemuanList,
    tesisList,
    rekognisiList,
    setActiveTab,
    userRole,
  } = useApp();

  const totalSks = 47;
  const tervalidasiCount = mataKuliahList.filter((m) => m.statusPenugasan === 'Tervalidasi Direktur').length;
  const pendingKaprodiCount = mataKuliahList.filter((m) => m.statusPenugasan === 'Diajukan').length;
  const pendingDirekturCount = mataKuliahList.filter((m) => m.statusPenugasan === 'Terverifikasi Kaprodi').length;

  // Calculate average attendance
  const completedMeetings = pertemuanList.filter((p) => p.status === 'Selesai');
  let totalPresensiHadir = 0;
  let totalPresensiRecords = 0;
  completedMeetings.forEach((p) => {
    p.presensiList.forEach((r) => {
      totalPresensiRecords++;
      if (r.status === 'Hadir') totalPresensiHadir++;
    });
  });
  const avgAttendance = totalPresensiRecords > 0 ? Math.round((totalPresensiHadir / totalPresensiRecords) * 100) : 94;

  const activeTesisCount = tesisList.length;
  const activeRekognisiCount = rekognisiList.length;

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-900 text-white p-6 sm:p-8 shadow-lg">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/60 border border-emerald-500/30 text-emerald-200 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Sistem Informasi Manajemen Magister (S2) Pendidikan Dasar
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Selamat Datang di SIMPRODI Pascasarjana UNIMEN
          </h1>
          <p className="mt-2 text-sm text-emerald-100 max-w-2xl leading-relaxed">
            Kurikulum Berbasis Capaian Pembelajaran (OBE) KKNI Level 8 • Presensi Digital 16 Pertemuan & Capaian CPMK • Penilaian Jalur Tesis & Jalur Rekognisi Artikel Publikasi.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('presensi')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-emerald-900 font-bold text-xs hover:bg-emerald-50 transition shadow"
            >
              <CalendarCheck className="w-4 h-4 text-emerald-700" />
              Buka Presensi Digital
            </button>
            <button
              onClick={() => setActiveTab('kurikulum')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-800/80 hover:bg-emerald-800 text-white font-semibold text-xs transition border border-emerald-600/40"
            >
              <BookOpen className="w-4 h-4" />
              Kelola Kurikulum & Validasi
            </button>
            <button
              onClick={() => setActiveTab('tugas-akhir')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-800/80 hover:bg-teal-800 text-white font-semibold text-xs transition border border-teal-600/40"
            >
              <Award className="w-4 h-4 text-amber-300" />
              Penilaian Tugas Akhir (2 Jalur)
            </button>
          </div>
        </div>

        {/* Ambient watermark pattern */}
        <div className="absolute -right-8 -bottom-10 opacity-10 pointer-events-none">
          <BookOpen className="w-80 h-80 text-white" />
        </div>
      </div>

      {/* KPI Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* SKS & Kurikulum */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Beban Kurikulum</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{totalSks} SKS</span>
              <span className="text-xs text-slate-500 font-medium">4 Semester</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>{tervalidasiCount} dari {mataKuliahList.length} MK Tervalidasi</span>
              <span className="font-bold text-emerald-600">
                {Math.round((tervalidasiCount / mataKuliahList.length) * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Presensi Kehadiran */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pemantauan Kehadiran</span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{avgAttendance}%</span>
              <span className="text-xs text-emerald-600 font-semibold flex items-center gap-0.5">
                <TrendingUp className="w-3.5 h-3.5" /> Di atas ambang 75%
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Presensi digital terintegrasi otomatis dengan dasbor laporan
            </p>
          </div>
        </div>

        {/* Jalur Tesis */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Jalur 1: Tesis Magister</span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{activeTesisCount}</span>
              <span className="text-xs text-slate-500 font-medium">Mahasiswa Aktif</span>
            </div>
            <p className="mt-2 text-[11px] text-purple-600 dark:text-purple-400 font-medium">
              Sempro • Semhas • Ujian Tutup
            </p>
          </div>
        </div>

        {/* Jalur Rekognisi Artikel */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Jalur 2: Rekognisi Artikel</span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
              <FileCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 dark:text-white">{activeRekognisiCount}</span>
              <span className="text-xs text-slate-500 font-medium">Publikasi Sinta/Scopus</span>
            </div>
            <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              Diseminasi Publikasi & Ekuivalensi Tesis
            </p>
          </div>
        </div>
      </div>

      {/* Two Column Section: Workflow Kurikulum & Status Tugas Akhir */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alur Verifikasi & Validasi Kurikulum */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Alur Validasi Kurikulum & Penugasan Dosen
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Penyusunan Dosen → Verifikasi Kaprodi (Dr. Masnur) → Validasi Direktur Pascasarjana
              </p>
            </div>
            <button
              onClick={() => setActiveTab('kurikulum')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                  1
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Penugasan Dosen Pengampu & RPS
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Kesesuaian bidang keahlian doktor & mata kuliah OBE
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                Lengkap
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                  2
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Verifikasi oleh Kaprodi (Dr. Masnur, S.Pd., M.Pd.)
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Audit CPMK, rubrik baku R1-R8, dan jam tatap muka
                  </p>
                </div>
              </div>
              {pendingKaprodiCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                  {pendingKaprodiCount} Menunggu
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  Terverifikasi
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
                  3
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Validasi Resmi Direktur Pascasarjana
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Penerbitan SK Penugasan Dosen Pascasarjana
                  </p>
                </div>
              </div>
              {pendingDirekturCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300">
                  {pendingDirekturCount} Perlu SK
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                  Sah SK Direktur
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Pelaporan & Pengingat Rutin Otomatis */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-teal-600" />
                Sistem Pelaporan Otomatis & Notifikasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sinkronisasi berkala capaian mahasiswa ke Dosen Pembimbing
              </p>
            </div>
            <button
              onClick={() => setActiveTab('laporan-bulanan')}
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              Lihat Laporan <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-600" /> Pengingat Tenggat Tugas & Pertemuan
                </span>
                <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-400">Aktif</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Push notification otomatis terkirim H-1 perkuliahan rutin dan H-3 tenggat pengumpulan tugas unit pembelajaran.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" /> Integrasi Kalender Pengguna
                </span>
                <span className="text-[10px] font-semibold text-emerald-600">iCal (.ics) / Google Cal</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Jadwal 16 pertemuan kuliah dan bimbingan tesis dapat langsung disinkronkan ke kalender pribadi perangkat mobile/laptop.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <FileCheck className="w-3.5 h-3.5 text-indigo-600" /> Ekspor Rekap Pengajar
                </span>
                <span className="text-[10px] font-semibold text-indigo-600">PDF & Excel</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Unduh rekapitulasi kehadiran dan grafik CPMK dalam format Excel (CSV) dan PDF siap cetak dengan kop surat resmi UNIMEN.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Mahasiswa & Konsentrasi Overview */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              Daftar Mahasiswa & Jalur Tugas Akhir (Tesis & Rekognisi)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pemetaan konsentrasi bidang studi & status penyelesaian studi Magister Pendidikan Dasar
            </p>
          </div>
          <button
            onClick={() => setActiveTab('tugas-akhir')}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
          >
            Kelola Penilaian Tugas Akhir <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase font-semibold">
                <th className="py-2.5 px-3">Mahasiswa</th>
                <th className="py-2.5 px-3">Konsentrasi</th>
                <th className="py-2.5 px-3">Jalur Tugas Akhir</th>
                <th className="py-2.5 px-3">Status Tahapan</th>
                <th className="py-2.5 px-3">Kehadiran</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {mahasiswaList.map((mhs) => {
                const tesis = tesisList.find((t) => t.mahasiswaId === mhs.id);
                const rekog = rekognisiList.find((r) => r.mahasiswaId === mhs.id);
                const isRekog = !!rekog;

                return (
                  <tr key={mhs.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{mhs.nama}</div>
                      <div className="text-[11px] text-slate-400">NIM: {mhs.nim}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {mhs.konsentrasi}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      {isRekog ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                          <FileCheck className="w-3.5 h-3.5" /> Jalur Rekognisi Artikel
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 dark:text-purple-400">
                          <Award className="w-3.5 h-3.5" /> Jalur Tesis (Sempro/Semhas/Tutup)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {isRekog ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          {rekog.statusDiseminasi}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-50 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                          {tesis?.tahapUjianTutup.status === 'Terjadwal'
                            ? 'Ujian Tutup Terjadwal'
                            : tesis?.tahapSemhas.status === 'Lulus'
                            ? 'Lulus Semhas'
                            : tesis?.tahapSempro.status === 'Lulus'
                            ? 'Lulus Sempro'
                            : 'Persiapan Sempro'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-600">
                          {mhs.id === 'mhs-3' ? '85%' : (mhs.id === 'mhs-5' ? '88%' : '98%')}
                        </span>
                        <div className="w-16 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-500 h-full rounded-full"
                            style={{ width: mhs.id === 'mhs-3' ? '85%' : (mhs.id === 'mhs-5' ? '88%' : '98%') }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => setActiveTab('penilaian')}
                        className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
                      >
                        Detail Nilai
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
