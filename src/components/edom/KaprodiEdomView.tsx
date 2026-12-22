import React, { useState, useMemo } from 'react';
import {
  Star,
  Users,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  Filter,
  Eye,
  RefreshCw,
  MessageSquare,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  FileSpreadsheet,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  GraduationCap,
  Building2,
  CheckCircle,
  X
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Cell
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  EDOM_QUESTIONS,
  EDOM_DIMENSI_LAMDIK_META,
  computeEdomDimensiRecap,
  generateDosenEdomSummaries
} from '../../data/edomData';
import { DosenEdomSummary } from '../../types/edom';
import {
  printLaporanRingkasanEdomPdf,
  exportLaporanRingkasanEdomExcel
} from '../../utils/export';

export const KaprodiEdomView: React.FC = () => {
  const {
    dosenList,
    mataKuliahList,
    edomPeriods,
    edomSubmissions,
    activeEdomPeriodId,
    setActiveEdomPeriodId,
    isEdomSyncing,
    lastEdomSyncTime,
    syncEdomData
  } = useApp();

  // Active period object
  const currentPeriod = useMemo(() => {
    return (
      edomPeriods.find((p) => p.id === activeEdomPeriodId) ||
      edomPeriods[0] || {
        id: 'sem-2026-2',
        nama: 'Semester Genap 2026/2027',
        tahunAkademik: '2026/2027',
        semesterType: 'Genap',
        status: 'Buka',
        tanggalMulai: '2026-09-01',
        tanggalSelesai: '2026-11-30',
        totalTargetResponden: 48
      }
    );
  }, [edomPeriods, activeEdomPeriodId]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPredikat, setFilterPredikat] = useState<'Semua' | 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang'>('Semua');

  // Selected Dosen for Detail Modal
  const [selectedDosenDetail, setSelectedDosenDetail] = useState<DosenEdomSummary | null>(null);
  const [showAll21Items, setShowAll21Items] = useState(false);

  // Sync feedback toast
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  const handleManualSync = async () => {
    const res = await syncEdomData();
    setSyncToastMessage(res.message);
    setTimeout(() => setSyncToastMessage(null), 5000);
  };

  // Compute Dosen Summaries for active period
  const dosenSummaries = useMemo(() => {
    return generateDosenEdomSummaries(
      dosenList,
      mataKuliahList,
      edomSubmissions,
      currentPeriod.id
    );
  }, [dosenList, mataKuliahList, edomSubmissions, currentPeriod.id]);

  const subsInPeriod = useMemo(
    () => edomSubmissions.filter((s) => s.periodeId === currentPeriod.id),
    [edomSubmissions, currentPeriod.id]
  );

  const dimRecap = useMemo(() => computeEdomDimensiRecap(subsInPeriod), [subsInPeriod]);

  const item21Stats = useMemo(() => {
    return EDOM_QUESTIONS.map((q) => {
      let sum = 0;
      let valid = 0;
      let tb = 0;
      subsInPeriod.forEach((sub) => {
        const hasNew = EDOM_QUESTIONS.some((item) => sub.ratings?.[item.id] !== undefined);
        const raw = hasNew
          ? sub.ratings?.[q.id]
          : q.legacyId
            ? sub.ratings?.[q.legacyId]
            : undefined;
        if (raw === 'TB' || raw === 0) {
          tb += 1;
          return;
        }
        if (raw === undefined) return;
        const val = Number(raw);
        if (Number.isFinite(val) && val >= 1 && val <= 5) {
          sum += val;
          valid += 1;
        } else {
          tb += 1;
        }
      });
      const avg = valid > 0 ? Math.round((sum / valid) * 100) / 100 : 0;
      const pct = valid > 0 ? Math.round((sum / (valid * 5)) * 1000) / 10 : 0;
      return { ...q, avg, pct, valid, tb };
    });
  }, [subsInPeriod]);

  // Overall Statistics for this Period
  const periodStats = useMemo(() => {
    const totalSubs = subsInPeriod.length;

    let avgOverall = 4.62;
    let avgPedagogik = 4.58;
    let avgProfesional = 4.64;
    let avgKepribadian = 4.71;
    let avgSosial = 4.65;

    if (subsInPeriod.length > 0) {
      const sumTot = subsInPeriod.reduce((acc, c) => acc + c.skorTotal, 0);
      const sumPed = subsInPeriod.reduce((acc, c) => acc + c.skorPedagogik, 0);
      const sumProf = subsInPeriod.reduce((acc, c) => acc + c.skorProfesional, 0);
      const sumKep = subsInPeriod.reduce((acc, c) => acc + c.skorKepribadian, 0);
      const sumSos = subsInPeriod.reduce((acc, c) => acc + c.skorSosial, 0);

      avgOverall = Math.round((sumTot / subsInPeriod.length) * 100) / 100;
      avgPedagogik = Math.round((sumPed / subsInPeriod.length) * 100) / 100;
      avgProfesional = Math.round((sumProf / subsInPeriod.length) * 100) / 100;
      avgKepribadian = Math.round((sumKep / subsInPeriod.length) * 100) / 100;
      avgSosial = Math.round((sumSos / subsInPeriod.length) * 100) / 100;
    }

    const targetTotal = currentPeriod.totalTargetResponden || 48;
    const participationRate = Math.min(100, Math.round((totalSubs / targetTotal) * 100 * 10) / 10);

    const sangatBaikCount = dosenSummaries.filter((d) => d.predikat === 'Sangat Baik').length;
    const baikCount = dosenSummaries.filter((d) => d.predikat === 'Baik').length;
    const cukupCount = dosenSummaries.filter((d) => d.predikat === 'Cukup').length;
    const kurangCount = dosenSummaries.filter((d) => d.predikat === 'Kurang').length;

    return {
      totalSubs,
      targetTotal,
      avgOverall,
      avgPedagogik,
      avgProfesional,
      avgKepribadian,
      avgSosial,
      participationRate,
      sangatBaikCount,
      baikCount,
      cukupCount,
      kurangCount
    };
  }, [subsInPeriod, currentPeriod, dosenSummaries]);

  // Radar Data: 4 Pillars of Competency
  const radarData = useMemo(() => {
    return [
      {
        subject: 'Pedagogik (30%)',
        Skor: periodStats.avgPedagogik,
        Standar: 4.0,
        fullMark: 5.0
      },
      {
        subject: 'Profesional (30%)',
        Skor: periodStats.avgProfesional,
        Standar: 4.0,
        fullMark: 5.0
      },
      {
        subject: 'Kepribadian (20%)',
        Skor: periodStats.avgKepribadian,
        Standar: 4.0,
        fullMark: 5.0
      },
      {
        subject: 'Sosial (20%)',
        Skor: periodStats.avgSosial,
        Standar: 4.0,
        fullMark: 5.0
      }
    ];
  }, [periodStats]);

  // Bar Chart Data (Top Lecturers)
  const chartData = useMemo(() => {
    return dosenSummaries
      .slice()
      .sort((a, b) => b.skorAkhir - a.skorAkhir)
      .map((d) => ({
        name: d.dosenNama.split(' ')[0] + ' ' + (d.dosenNama.split(' ')[1] || ''),
        fullName: `${d.dosenNama}, ${d.dosenGelar}`,
        skor: d.skorAkhir,
        pedagogik: d.skorPedagogik,
        profesional: d.skorProfesional,
        responden: d.totalResponden
      }));
  }, [dosenSummaries]);

  // Filtered Lecturers List
  const filteredDosen = useMemo(() => {
    return dosenSummaries.filter((d) => {
      const matchSearch =
        d.dosenNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.nidn.includes(searchQuery) ||
        d.keahlian.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.mataKuliahList.some((m) => m.nama.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchPredikat =
        filterPredikat === 'Semua' || d.predikat === filterPredikat;

      return matchSearch && matchPredikat;
    });
  }, [dosenSummaries, searchQuery, filterPredikat]);

  // PDF Export
  const handlePrintPdf = () => {
    printLaporanRingkasanEdomPdf(currentPeriod, dosenSummaries, periodStats, subsInPeriod);
  };

  // Excel Export
  const handleExportExcel = () => {
    exportLaporanRingkasanEdomExcel(currentPeriod, dosenSummaries, periodStats, subsInPeriod);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Toast Notification for Sync Feedback */}
      {syncToastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-600 text-white text-xs sm:text-sm font-bold flex items-center justify-between shadow-xl animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
            <span>{syncToastMessage}</span>
          </div>
          <button
            onClick={() => setSyncToastMessage(null)}
            className="p-1 rounded-lg hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Real-time Multi-Role Sync Status Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-black border border-emerald-400/40 flex items-center gap-1.5 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                Sinkronisasi Real-Time Mahasiswa ➔ Kaprodi ➔ GPMF
              </span>
              <span className="px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-200 text-xs font-bold border border-cyan-400/30 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" /> Standar Mutu LAMDIK Unggul
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Monev Evaluasi Dosen oleh Mahasiswa (EDOM) S2 Dikdas
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-3xl leading-relaxed">
              Hasil kuesioner evaluasi yang diisi oleh mahasiswa disinkronkan secara langsung ke portal Ketua Program Studi dan Gugus Penjaminan Mutu Fakultas (GPMF) untuk pembinaan dosen, validasi capaian pembelajaran OBE, dan akreditasi prodi.
            </p>
          </div>

          {/* Quick Actions: Manual Sync, PDF Export, Excel Export */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={isEdomSyncing}
              className={`px-4 py-2.5 rounded-2xl font-bold text-xs transition flex items-center gap-2 cursor-pointer shadow-lg ${
                isEdomSyncing
                  ? 'bg-slate-700 text-slate-300 cursor-not-allowed'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black'
              }`}
              title="Sinkronkan pembaruan pengisian kuesioner mahasiswa dari database secara real-time"
            >
              <RefreshCw className={`w-4 h-4 ${isEdomSyncing ? 'animate-spin' : ''}`} />
              <span>{isEdomSyncing ? 'Menyinkronkan...' : 'Sinkronkan Data Mahasiswa'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center gap-2 cursor-pointer"
              title="Cetak Dokumen Resmi Laporan Hasil EDOM Lengkap dengan Kop Surat & Lembar Pengesahan Kaprodi"
            >
              <Printer className="w-4 h-4 text-amber-300" />
              <span>Cetak Laporan (PDF)</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center gap-2 cursor-pointer"
              title="Unduh seluruh rekapitulasi data evaluasi dosen format Spreadsheet (.CSV)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Ekspor Excel (.CSV)</span>
            </button>
          </div>
        </div>

        {/* Sync Metadata strip */}
        <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between text-[11px] text-emerald-200/80 gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            <span>Status Sinkronisasi: <strong>Tersambung Penuh</strong> (Terakhir: {lastEdomSyncTime})</span>
          </div>
          <div>
            <span>Total Respons Terhimpun: <strong>{periodStats.totalSubs} Evaluasi Mahasiswa</strong></span>
          </div>
        </div>
      </div>

      {/* Semester Period Selector & Information Bar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Pilih Periode Semester Evaluasi:
            </label>
            <select
              value={activeEdomPeriodId}
              onChange={(e) => setActiveEdomPeriodId(e.target.value)}
              className="mt-0.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {edomPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama} ({p.status === 'Buka' ? '🟢 Periode Aktif' : '🔴 Ditutup'})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            Jadwal: <span className="font-bold">{currentPeriod.tanggalMulai} s.d. {currentPeriod.tanggalSelesai}</span>
          </div>
          <div className={`px-3 py-1.5 rounded-xl font-bold ${
            currentPeriod.status === 'Buka'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}>
            Status: {currentPeriod.status === 'Buka' ? 'Pengisian Dibuka' : 'Periode Ditutup'}
          </div>
        </div>
      </div>

      {/* 5 Executive KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Rerata Skor Kinerja Dosen
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
              {periodStats.avgOverall.toFixed(2)}
            </span>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              / 5.00
            </span>
          </div>
          <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 block">
            Predikat: <strong className="text-emerald-600 font-black">Sangat Baik</strong>
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Responden Mahasiswa
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {periodStats.totalSubs}
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              Target: {periodStats.targetTotal}
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${periodStats.participationRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Partisipasi Responden
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400">
              {periodStats.participationRate}%
            </span>
            <span className="text-[10px] font-bold text-teal-600">
              Valid SPMI
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
            {periodStats.participationRate >= 70 ? 'Representatif Unggul' : 'Perlu Pengingat'}
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Dosen Predikat Sangat Baik
          </span>
          <div className="flex items-baseline justify-between">
            <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400">
              {periodStats.sangatBaikCount}
            </span>
            <span className="text-[10px] font-bold text-purple-600">
              dari {dosenSummaries.length} Dosen
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            Skor &ge; 4.50 (Layak Reward)
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Butuh Pembinaan Khusus
          </span>
          <div className="flex items-baseline justify-between">
            <span className={`text-2xl sm:text-3xl font-black ${
              periodStats.kurangCount + periodStats.cukupCount > 0 ? 'text-amber-500' : 'text-emerald-500'
            }`}>
              {periodStats.kurangCount + periodStats.cukupCount}
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              Dosen
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block truncate">
            {periodStats.kurangCount + periodStats.cukupCount === 0
              ? 'Seluruh Dosen Standar Baik'
              : 'Perlu Penguatan RPS'}
          </span>
        </div>
      </div>

      {/* Visual Charts: Radar Chart (4 Pillars) & Bar Chart (Dosen Comparison) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Radar Chart: 4 Kompetensi OBE */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                4 Pilar Kompetensi Dosen (OBE)
              </h3>
              <p className="text-[11px] text-slate-500">
                Pemetaan rerata penilaian mahasiswa per aspek kompetensi
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Skala 5.00
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} domain={[0, 5]} />
                <Radar name="Skor Riil Mahasiswa" dataKey="Skor" stroke="#059669" fill="#10b981" fillOpacity={0.4} />
                <Radar name="Standar Minimum SPMI" dataKey="Standar" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <span className="text-slate-500 block">Pedagogik (30%):</span>
              <strong className="text-slate-800 dark:text-slate-100 font-mono text-xs">{periodStats.avgPedagogik.toFixed(2)}</strong>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <span className="text-slate-500 block">Profesional (30%):</span>
              <strong className="text-slate-800 dark:text-slate-100 font-mono text-xs">{periodStats.avgProfesional.toFixed(2)}</strong>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <span className="text-slate-500 block">Kepribadian (20%):</span>
              <strong className="text-slate-800 dark:text-slate-100 font-mono text-xs">{periodStats.avgKepribadian.toFixed(2)}</strong>
            </div>
            <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <span className="text-slate-500 block">Sosial (20%):</span>
              <strong className="text-slate-800 dark:text-slate-100 font-mono text-xs">{periodStats.avgSosial.toFixed(2)}</strong>
            </div>
          </div>
        </div>

        {/* Bar Chart: Peringkat Evaluasi Dosen */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Peringkat Capaian Kinerja Dosen Pengampu S2
              </h3>
              <p className="text-[11px] text-slate-500">
                Skor gabungan berdasarkan hasil evaluasi langsung mahasiswa
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              Total {dosenSummaries.length} Dosen
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" />
                <YAxis domain={[3.5, 5.0]} tick={{ fontSize: 10 }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-2.5 rounded-xl bg-slate-900 text-white text-xs shadow-lg space-y-1">
                          <p className="font-bold">{data.fullName}</p>
                          <p className="text-emerald-400 font-mono font-bold">Skor Akhir: {data.skor.toFixed(2)} / 5.00</p>
                          <p className="text-slate-300 text-[10px]">Pedagogik: {data.pedagogik.toFixed(2)} • Profesional: {data.profesional.toFixed(2)}</p>
                          <p className="text-slate-400 text-[10px]">{data.responden} Responden Mahasiswa</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="skor" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.skor >= 4.5 ? '#059669' : entry.skor >= 4.0 ? '#0284c7' : '#f59e0b'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Sangat Baik (&ge; 4.50)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-600 inline-block" /> Baik (4.00 - 4.49)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Cukup (&lt; 4.00)
              </span>
            </div>
            <span>Target Internal SPMI: &ge; 4.00 (Bukan Ambang Resmi LAMDIK)</span>
          </div>
        </div>
      </div>

      {/* BAGIAN H: Rekapitulasi 6 Dimensi EDOM LAMDIK (21 Butir) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Bagian H — Rekapitulasi 6 Dimensi EDOM (21 Butir · Instrumen LAMDIK)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Opsi <strong>TB (Tidak Berkenaan)</strong> dikecualikan dari pembagi. Kategori skor (1,00–1,80 Sangat Rendah s.d. 4,21–5,00 Sangat Baik) merupakan kategori internal SPMI, bukan ambang resmi LAMDIK.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAll21Items((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition shrink-0 cursor-pointer"
          >
            {showAll21Items ? 'Sembunyikan Rincian 21 Butir' : 'Lihat Rincian 21 Butir'}
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-[11px] font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="py-2.5 px-3 text-center w-12">Kode</th>
                <th className="py-2.5 px-3">Dimensi EDOM</th>
                <th className="py-2.5 px-3 text-center w-20">Jml Butir</th>
                <th className="py-2.5 px-3 text-center w-24">Rerata (1–5)</th>
                <th className="py-2.5 px-3 text-center w-24">% Capaian</th>
                <th className="py-2.5 px-3 text-center w-28">Valid / TB</th>
                <th className="py-2.5 px-3">Temuan Utama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dimRecap.map((row) => {
                const meta = EDOM_DIMENSI_LAMDIK_META.find((m) => m.kode === row.kode);
                return (
                  <tr key={row.kode} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 text-center font-mono font-black text-emerald-700 dark:text-emerald-400">
                      {row.kode}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{row.dimensi}</div>
                      {meta && (
                        <div className="text-[10px] text-slate-500">Pemetaan Pilar: {meta.kompetensiUtama}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">{row.jumlahButir}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-black text-slate-900 dark:text-white">
                      {row.rerata.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {row.persentaseCapaian}%
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {row.validCount} valid / {row.tbCount} TB
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 leading-snug">
                      {row.temuanUtama}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {showAll21Items && (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl mt-3">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 px-3 w-12 text-center">No</th>
                  <th className="py-2 px-3 w-48">Dimensi</th>
                  <th className="py-2 px-3">Butir Pernyataan EDOM</th>
                  <th className="py-2 px-3 w-24 text-center">Valid / TB</th>
                  <th className="py-2 px-3 w-20 text-right">Rerata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {item21Stats.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 text-center font-mono font-bold text-slate-500">{it.nomor}</td>
                    <td className="py-2 px-3 font-semibold text-teal-700 dark:text-teal-300">
                      {it.dimensiKode}. {it.dimensiLamdik}
                    </td>
                    <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{it.pertanyaan}</td>
                    <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-500">
                      {it.valid} / {it.tb}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {it.valid > 0 ? it.avg.toFixed(2) : 'TB'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table Section: Search, Filter, and Lecturer Scorecards */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600" />
              Tabel Rekapitulasi Kinerja Evaluasi Dosen S2 Dikdas
            </h3>
            <p className="text-xs text-slate-500">
              Rincian skor per dosen berdasarkan evaluasi mahasiswa aktif yang terhubung dengan GPMF
            </p>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari dosen, NIDN, atau MK..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 w-48 sm:w-60"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            </div>

            <div className="flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={filterPredikat}
                onChange={(e) => setFilterPredikat(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none"
              >
                <option value="Semua">Semua Predikat</option>
                <option value="Sangat Baik">Sangat Baik (&ge; 4.5)</option>
                <option value="Baik">Baik (4.0 - 4.49)</option>
                <option value="Cukup">Cukup (&lt; 4.0)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <th className="py-3 px-3 text-center">No</th>
                <th className="py-3 px-4">Dosen & NIDN</th>
                <th className="py-3 px-4">Mata Kuliah Diampu</th>
                <th className="py-3 px-3 text-center">Pedagogik (30%)</th>
                <th className="py-3 px-3 text-center">Profesional (30%)</th>
                <th className="py-3 px-3 text-center">Kepribadian (20%)</th>
                <th className="py-3 px-3 text-center">Sosial (20%)</th>
                <th className="py-3 px-3 text-center">Skor Akhir</th>
                <th className="py-3 px-3 text-center">Predikat</th>
                <th className="py-3 px-3 text-center">Responden</th>
                <th className="py-3 px-3 text-center">Aksi Kaprodi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDosen.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    Tidak ditemukan data dosen yang sesuai dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredDosen.map((dosen, index) => {
                  return (
                    <tr
                      key={dosen.dosenId}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3.5 px-3 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {dosen.dosenNama}, {dosen.dosenGelar}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          NIDN: {dosen.nidn} • {dosen.keahlian}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="space-y-0.5">
                          {dosen.mataKuliahList.map((m) => (
                            <span
                              key={m.kode}
                              className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-700 dark:text-slate-300 mr-1 mb-1"
                            >
                              {m.nama} ({m.sks} SKS)
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {dosen.skorPedagogik.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {dosen.skorProfesional.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {dosen.skorKepribadian.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                        {dosen.skorSosial.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-center font-mono font-black text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20">
                        {dosen.skorAkhir.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-black ${
                            dosen.predikat === 'Sangat Baik'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                              : dosen.predikat === 'Baik'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                          }`}
                        >
                          {dosen.predikat}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {dosen.totalResponden} Mhs
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          ({dosen.persentaseResponden}%)
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedDosenDetail(dosen)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-[11px] transition flex items-center justify-center gap-1 mx-auto cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Feedback & Rincian</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL: Qualitative Feedback & Competency Drilldown */}
      {selectedDosenDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  Rincian Evaluasi EDOM Dosen
                </span>
                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                  {selectedDosenDetail.dosenNama}, {selectedDosenDetail.dosenGelar}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  NIDN: {selectedDosenDetail.nidn} • Keahlian: {selectedDosenDetail.keahlian}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDosenDetail(null)}
                className="p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score Summary in Modal */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                <span className="text-[10px] text-slate-500 font-bold block">Pedagogik (30%)</span>
                <span className="text-lg font-black text-slate-800 dark:text-slate-100 font-mono">
                  {selectedDosenDetail.skorPedagogik.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                <span className="text-[10px] text-slate-500 font-bold block">Profesional (30%)</span>
                <span className="text-lg font-black text-slate-800 dark:text-slate-100 font-mono">
                  {selectedDosenDetail.skorProfesional.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                <span className="text-[10px] text-slate-500 font-bold block">Kepribadian (20%)</span>
                <span className="text-lg font-black text-slate-800 dark:text-slate-100 font-mono">
                  {selectedDosenDetail.skorKepribadian.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold block">Skor Akhir Total</span>
                <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  {selectedDosenDetail.skorAkhir.toFixed(2)}
                </span>
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 block">
                  {selectedDosenDetail.predikat}
                </span>
              </div>
            </div>

            {/* Qualitative Feedback from Students */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Umpan Balik Kualitatif Anonim dari Mahasiswa
              </h4>

              {selectedDosenDetail.feedbackList.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-center text-xs text-slate-400">
                  Belum ada catatan masukan kualitatif khusus yang diisi oleh responden untuk dosen ini.
                </div>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {selectedDosenDetail.feedbackList.map((fb, idx) => (
                    <div
                      key={fb.id || idx}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono border-b border-slate-200/60 dark:border-slate-700 pb-1.5">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          {fb.mataKuliahNama}{fb.kelasRombel ? ` · ${fb.kelasRombel}` : ''}
                        </span>
                        <span>{fb.tanggal || 'Periode Aktif'}</span>
                      </div>
                      {fb.masukanPositif && (
                        <div>
                          <strong className="text-emerald-600 dark:text-emerald-400 block text-[11px]">
                            Hal Paling Membantu Mencapai CPMK:
                          </strong>
                          <p className="text-slate-700 dark:text-slate-300 italic">
                            &ldquo;{fb.masukanPositif}&rdquo;
                          </p>
                        </div>
                      )}
                      {fb.aspekPerbaikan && (
                        <div>
                          <strong className="text-rose-600 dark:text-rose-400 block text-[11px]">
                            Aspek Paling Perlu Diperbaiki:
                          </strong>
                          <p className="text-slate-700 dark:text-slate-300 italic">
                            &ldquo;{fb.aspekPerbaikan}&rdquo;
                          </p>
                        </div>
                      )}
                      {fb.saranPerbaikan && (
                        <div>
                          <strong className="text-amber-600 dark:text-amber-400 block text-[11px]">
                            Saran Konkret Pembelajaran:
                          </strong>
                          <p className="text-slate-700 dark:text-slate-300 italic">
                            &ldquo;{fb.saranPerbaikan}&rdquo;
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Kaprodi Academic Recommendation */}
            <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/90 text-xs space-y-1">
              <strong className="text-slate-800 dark:text-slate-200 block text-[11px]">
                Rekomendasi Tindak Lanjut Program Studi (Kaprodi):
              </strong>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {selectedDosenDetail.skorAkhir >= 4.5
                  ? 'Pertahankan standar kualitas perkuliahan OBE. Direkomendasikan oleh Kaprodi untuk diusulkan sebagai penerima Dosen Berkinerja Unggul Tingkat Pascasarjana.'
                  : selectedDosenDetail.skorAkhir >= 4.0
                  ? 'Kinerja perkuliahan berjalan dengan baik. Disarankan meningkatkan variasi studi kasus (Case-Based) dan integrasi luaran artikel jurnal pada LMS.'
                  : 'Perlu diskusi akademik terarah dengan Kaprodi untuk perbaikan modul ajar dan peningkatan kedisiplinan jadwal tatap muka perkuliahan.'}
              </p>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedDosenDetail(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
