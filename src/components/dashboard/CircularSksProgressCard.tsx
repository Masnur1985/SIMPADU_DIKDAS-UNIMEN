import React, { useState } from 'react';
import {
  GraduationCap,
  BookOpen,
  Award,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  Sparkles,
  Info,
  Layers,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  FileText,
  Printer
} from 'lucide-react';
import { Mahasiswa, PerkembanganAkademik, MataKuliah } from '../../types';

interface CircularSksProgressCardProps {
  currentMhs: Mahasiswa;
  perkembangan: PerkembanganAkademik;
  mataKuliahList: MataKuliah[];
  onOpenTab?: (tab: any) => void;
  onCetakTranskrip?: () => void;
}

export const CircularSksProgressCard: React.FC<CircularSksProgressCardProps> = ({
  currentMhs,
  perkembangan,
  mataKuliahList,
  onOpenTab,
  onCetakTranskrip,
}) => {
  const [showCurriculumModal, setShowCurriculumModal] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  // SKS Calculations
  const targetTotalSks = perkembangan.targetTotalSks || 36;
  const totalSksLulus = perkembangan.totalSksLulus || (currentMhs.semester >= 4 ? 30 : currentMhs.semester === 3 ? 24 : currentMhs.semester === 2 ? 13 : 0);
  const persentase = Math.min(
    100,
    Math.max(0, Number(((totalSksLulus / targetTotalSks) * 100).toFixed(1)))
  );
  const sisaSks = Math.max(0, targetTotalSks - totalSksLulus);

  // Current semester courses SKS
  const currentSemesterCourses = mataKuliahList.filter(
    (m) => m.semester === currentMhs.semester || (currentMhs.semester >= 3 && m.konsentrasi === currentMhs.konsentrasi)
  );
  const currentSemesterSks = currentSemesterCourses.reduce((sum, c) => sum + (c.sks || 0), 0);

  // SVG circular progress parameters
  const size = 160;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2; // (160 - 14) / 2 = 73
  const circumference = 2 * Math.PI * radius; // ~458.67
  const strokeDashoffset = circumference - (persentase / 100) * circumference;

  // Semester breakdowns
  const semesterBreakdown = [
    {
      semester: 1,
      targetSks: 13,
      label: 'Teori & Pedagogik Dasar OBE',
      status: currentMhs.semester > 1 ? 'Lulus' : 'Sedang Berjalan',
      sksLulus: currentMhs.semester > 1 ? 13 : Math.min(13, totalSksLulus),
    },
    {
      semester: 2,
      targetSks: 11,
      label: 'Desain Riset & Seminar Proposal (Sempro)',
      status: currentMhs.semester > 2 ? 'Lulus' : currentMhs.semester === 2 ? 'Sedang Berjalan' : 'Belum Dimulai',
      sksLulus: currentMhs.semester > 2 ? 11 : currentMhs.semester === 2 ? Math.max(0, totalSksLulus - 13) : 0,
    },
    {
      semester: 3,
      targetSks: 8,
      label: 'Penelitian Lapangan & Rekognisi Jurnal',
      status: currentMhs.semester > 3 ? 'Lulus' : currentMhs.semester === 3 ? 'Sedang Berjalan' : 'Belum Dimulai',
      sksLulus: currentMhs.semester > 3 ? 8 : currentMhs.semester === 3 ? Math.max(0, totalSksLulus - 24) : 0,
    },
    {
      semester: 4,
      targetSks: 4,
      label: 'Tesis Akhir & Ujian Tutup Magister',
      status: currentMhs.semester >= 4 ? (totalSksLulus >= 36 ? 'Lulus' : 'Sedang Berjalan') : 'Belum Dimulai',
      sksLulus: currentMhs.semester >= 4 ? Math.max(0, totalSksLulus - 32) : 0,
    },
  ];

  // Stage description based on percentage
  const getStageDescription = () => {
    if (persentase >= 100) return 'Seluruh SKS Kurikulum Magister Selesai (Siap Yudisium)';
    if (persentase >= 80) return 'Tahap Akhir Tesis & Ujian Tutup Magister';
    if (persentase >= 60) return 'Tahap Diseminasi Artikel & Pengambilan Data Lapangan';
    if (persentase >= 35) return 'Tahap Penyusunan Proposal & Konsentrasi Keilmuan';
    return 'Tahap Fondasi Teori & Metodologi Riset Pendidikan Dasar';
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden transition-all duration-300">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-teal-950 to-emerald-950 text-white border-b border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-black shadow-lg shadow-emerald-500/20 shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider">
                  Progress Bar Melingkar (Circular Progress)
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold">
                  Kurikulum OBE KKNI 8
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 tracking-tight flex items-center gap-2">
                Visualisasi Penyelesaian SKS Total
                <span className="text-emerald-400 text-sm font-bold font-mono">
                  ({totalSksLulus}/{targetTotalSks} SKS)
                </span>
              </h2>
              <p className="text-xs text-slate-300 leading-snug">
                {getStageDescription()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onCetakTranskrip && (
              <button
                type="button"
                onClick={onCetakTranskrip}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md"
                title="Cetak Transkrip Akademik & Capaian MK (PDF) untuk Administrasi"
              >
                <Printer className="w-3.5 h-3.5 text-slate-950" />
                <span>Cetak Transkrip (PDF)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCurriculumModal(true)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Lihat Rincian Kurikulum & Distribusi SKS"
            >
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Rincian Mata Kuliah</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition cursor-pointer"
              title={isExpanded ? 'Sembunyikan Rincian' : 'Tampilkan Rincian'}
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isExpanded && (
        <div className="p-5 sm:p-7 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            {/* Left: The Circular Progress Bar Gauge */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 sm:p-6 rounded-2xl bg-gradient-to-b from-slate-50 to-white dark:from-slate-900/60 dark:to-slate-800/40 border border-slate-200/80 dark:border-slate-800/80 relative">
              <div className="relative flex items-center justify-center">
                {/* SVG Gauge */}
                <svg
                  width={size}
                  height={size}
                  className="transform -rotate-90 filter drop-shadow-md"
                >
                  <defs>
                    <linearGradient id="sksCircularGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="60%" stopColor="#0d9488" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>

                  {/* Background Track Circle */}
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="currentColor"
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    className="text-slate-200 dark:text-slate-800"
                  />

                  {/* Foreground Animated Progress Circle */}
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    stroke="url(#sksCircularGradient)"
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    fill="transparent"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>

                {/* Inner Center Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
                  <span className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-none">
                    {persentase}%
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mt-1">
                    SKS Tuntas
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-0.5">
                    {totalSksLulus} / {targetTotalSks} SKS
                  </span>
                </div>
              </div>

              {/* Status Badge below circular bar */}
              <div className="mt-4 text-center space-y-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-black border border-emerald-300 dark:border-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Status: {perkembangan.statusStudi || 'Sangat Memuaskan'}
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  IPK Kumulatif Saat Ini: <strong className="text-slate-800 dark:text-slate-200">{perkembangan.ipkKumulatif.toFixed(2)}</strong> (Skala 4.00)
                </p>
              </div>
            </div>

            {/* Right: Detailed Metric Cards & Progress Breakdown */}
            <div className="lg:col-span-7 space-y-4">
              {/* 3 Metric Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                    SKS Tuntas
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {totalSksLulus} <span className="text-xs font-normal text-emerald-600">SKS</span>
                  </div>
                  <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 block mt-0.5">
                    Tervalidasi KHS
                  </span>
                </div>

                <div className="p-3.5 sm:p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-900/40">
                  <span className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 uppercase tracking-wider block">
                    Sedang Ditempuh
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-cyan-700 dark:text-cyan-300 mt-0.5">
                    {currentSemesterSks} <span className="text-xs font-normal text-cyan-600">SKS</span>
                  </div>
                  <span className="text-[10px] text-cyan-600/80 dark:text-cyan-400/80 block mt-0.5">
                    Semester {currentMhs.semester} Aktif
                  </span>
                </div>

                <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40">
                  <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                    Sisa Menuju Lulus
                  </span>
                  <div className="text-xl sm:text-2xl font-black text-amber-700 dark:text-amber-300 mt-0.5">
                    {sisaSks} <span className="text-xs font-normal text-amber-600">SKS</span>
                  </div>
                  <span className="text-[10px] text-amber-600/80 dark:text-amber-400/80 block mt-0.5">
                    Target {targetTotalSks} SKS
                  </span>
                </div>
              </div>

              {/* Semester Milestones Step Strip */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                    Penyelesaian Beban SKS Berdasarkan Semester
                  </h4>
                  <span className="text-[10px] font-bold text-slate-500">
                    4 Semester Terstruktur
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {semesterBreakdown.map((item) => {
                    const isDone = item.status === 'Lulus';
                    const isRunning = item.status === 'Sedang Berjalan';

                    return (
                      <div
                        key={item.semester}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          isDone
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200'
                            : isRunning
                            ? 'bg-cyan-500/10 border-cyan-500/40 ring-1 ring-cyan-500/30 text-cyan-950 dark:text-cyan-200'
                            : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/60 opacity-60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-black uppercase">
                            Semester {item.semester}
                          </span>
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                          ) : isRunning ? (
                            <Clock className="w-3.5 h-3.5 text-cyan-500 animate-pulse" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                          )}
                        </div>
                        <div className="text-xs font-extrabold mt-1">
                          {item.targetSks} SKS
                        </div>
                        <span className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 line-clamp-1 block mt-0.5">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Quick Action CTAs */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Selaras dengan standar Permendiktisaintek No. 39 Tahun 2025.
                </span>

                <div className="flex items-center gap-2">
                  {onOpenTab && (
                    <button
                      type="button"
                      onClick={() => onOpenTab('bimbingan-pa')}
                      className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      Buka Evaluasi Dosen PA <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Curriculum Modal: Full course list with SKS breakdown */}
      {showCurriculumModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-600/10 text-emerald-600 dark:text-emerald-400">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Struktur Kurikulum OBE & Distribusi SKS
                  </h3>
                  <p className="text-xs text-slate-500">
                    Program Studi Magister (S2) Pendidikan Dasar • Konsentrasi: {currentMhs.konsentrasi}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCurriculumModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                ✕
              </button>
            </div>

            {/* Total Recap Row */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-cyan-500/10 border border-emerald-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Penyelesaian SKS
                </span>
                <span className="text-base font-black text-slate-900 dark:text-white">
                  {totalSksLulus} dari {targetTotalSks} SKS ({persentase}%)
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Konsentrasi Pilihan
                </span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {currentMhs.konsentrasi}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-bold block">
                  Status Kelulusan
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {perkembangan.statusStudi}
                </span>
              </div>
            </div>

            {/* Courses grouped by Semester */}
            <div className="space-y-4">
              {[1, 2, 3, 4].map((sem) => {
                const semCourses = mataKuliahList.filter(
                  (m) => m.semester === sem && (!m.konsentrasi || m.konsentrasi === currentMhs.konsentrasi)
                );
                const totalSemSks = semCourses.reduce((sum, c) => sum + (c.sks || 0), 0);
                const isSemPassed = currentMhs.semester > sem;
                const isCurrent = currentMhs.semester === sem;

                return (
                  <div
                    key={sem}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-black">
                          Semester {sem}
                        </span>
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Total {totalSemSks} SKS
                        </span>
                      </div>

                      <span
                        className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                          isSemPassed
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : isCurrent
                            ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 animate-pulse'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {isSemPassed ? '✓ Tuntas Diselesaikan' : isCurrent ? '⏳ Sedang Berjalan' : 'Belum Diambil'}
                      </span>
                    </div>

                    <div className="divide-y divide-slate-200/60 dark:divide-slate-700/60 text-xs">
                      {semCourses.map((c) => (
                        <div
                          key={c.kode}
                          className="py-2 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-500 text-[11px]">
                                {c.kode}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {c.nama}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500">
                              {c.jenis} • {c.bentukPembelajaran || 'Kuliah Teori & Praktikum Riset'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-black text-xs shrink-0">
                            {c.sks} SKS
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              {onCetakTranskrip ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowCurriculumModal(false);
                    onCetakTranskrip();
                  }}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-emerald-500 to-teal-600 hover:from-amber-300 hover:to-teal-500 text-slate-950 font-black text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <Printer className="w-4 h-4 text-slate-950" />
                  <span>Cetak Transkrip Akademik Resmi (PDF)</span>
                </button>
              ) : <div />}

              <button
                type="button"
                onClick={() => setShowCurriculumModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition"
              >
                Tutup Rincian Kurikulum
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
