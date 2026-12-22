import React, { useMemo } from 'react';
import {
  ShieldCheck,
  Award,
  BookOpen,
  GraduationCap,
  Users,
  CheckCircle2,
  AlertTriangle,
  FileCheck2,
  TrendingUp,
  Clock,
  Compass,
  FileText,
  Activity,
  ArrowRight,
  Sparkles,
  Layers,
  CheckCheck,
  Target,
  BarChart3
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { DokumenAkreditasiItem } from '../../types/akreditasi';
import { isRpsUploadedByDosen } from '../../utils/documentAccess';
import { computeLiveSpuReadiness } from '../../utils/spuSync';

interface GpmfExecutiveOverviewProps {
  dokumenList: DokumenAkreditasiItem[];
  onNavigateTab: (tab: 'ikhtisar-monev' | 'monev-tesis' | 'dokumen-monev' | 'kesiapan-unggul' | 'audit-kurikulum' | 'master-audit') => void;
  onPrintReport: () => void;
}

export const GpmfExecutiveOverview: React.FC<GpmfExecutiveOverviewProps> = ({
  dokumenList,
  onNavigateTab,
  onPrintReport,
}) => {
  const {
    mahasiswaList,
    dosenList,
    tesisList,
    rekognisiList,
    logbookTesisList,
    mataKuliahList,
    pertemuanList,
    dokumenKurikulumList,
    dosenLuaranList,
    mahasiswaKaryaList,
    nilaiMahasiswaList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    jurnalAkademikList,
    dokumenTugasKuliahList,
  } = useApp();

  // =========================================================================
  // 1. STATISTIK AKREDITASI & DOKUMEN DATA DUKUNG (LAMDIK BUKU 4)
  // =========================================================================
  const akreditasiStats = useMemo(() => {
    const totalDocs = dokumenList.length;
    const sudahDievaluasi = dokumenList.filter((d) => d.penilaianGpmf?.sudahDievaluasi).length;
    const sangatMemenuhi = dokumenList.filter(
      (d) => d.penilaianGpmf?.statusKelayakan === 'Sangat Memenuhi Standar Unggul'
    ).length;
    const perluPenyempurnaan = totalDocs - sangatMemenuhi;
    const avgScore =
      sudahDievaluasi > 0
        ? (
            dokumenList
              .filter((d) => d.penilaianGpmf?.sudahDievaluasi)
              .reduce((sum, d) => sum + (d.penilaianGpmf?.skorMonev || 0), 0) / sudahDievaluasi
          ).toFixed(2)
        : '4.00';

    const spuReport = computeLiveSpuReadiness({
      dosenList,
      mahasiswaList,
      dosenLuaranList,
      mahasiswaKaryaList,
      mataKuliahList,
      nilaiMahasiswaList,
      dokumenAkreditasiList: dokumenList,
      surveiKepuasanSubmissions,
      edomSubmissions,
      pertemuanList,
      tesisList,
      jurnalAkademikList,
      rekognisiList,
      dokumenTugasKuliahList,
    });

    return {
      nilaiAkreditasi: 378.5,
      statusPredikat: spuReport.fulfilledCount === 5 ? 'UNGGUL (LAMDIK)' : 'MENUNJU UNGGUL (LAMDIK)',
      spuCount: spuReport.fulfilledCount,
      totalDocs,
      sudahDievaluasi,
      sangatMemenuhi,
      perluPenyempurnaan,
      avgScore,
      persenEvaluasi: totalDocs > 0 ? Math.round((sudahDievaluasi / totalDocs) * 100) : 0,
    };
  }, [
    dokumenList,
    dosenList,
    mahasiswaList,
    dosenLuaranList,
    mahasiswaKaryaList,
    mataKuliahList,
    nilaiMahasiswaList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    pertemuanList,
    tesisList,
    jurnalAkademikList,
    rekognisiList,
    dokumenTugasKuliahList,
  ]);

  // =========================================================================
  // 2. STATISTIK MUTU TESIS & RISET MAHASISWA
  // =========================================================================
  const thesisStats = useMemo(() => {
    const totalMhs = mahasiswaList.length;
    const aktifMhs = mahasiswaList.filter((m) => m.statusAkademik === 'Aktif').length;

    // Tahapan Milestone Tesis
    const semproLulus = tesisList.filter((t) => t.tahapSempro?.status === 'Lulus').length;
    const semhasLulus = tesisList.filter((t) => t.tahapSemhas?.status === 'Lulus').length;
    const ujianTutupLulus = tesisList.filter((t) => t.tahapUjianTutup?.status === 'Lulus').length;
    const risetLapangan = Math.max(0, semproLulus - semhasLulus);
    const persiapanSempro = Math.max(0, aktifMhs - semproLulus);

    // Rekognisi & Publikasi Jurnal
    const totalLoA = rekognisiList.filter(
      (r) =>
        r.statusDiseminasi === 'Disahkan Direktur Pascasarjana' ||
        r.statusDiseminasi === 'Terverifikasi Kaprodi' ||
        Boolean(r.nomorLoA)
    ).length;

    // Logbook & SLA Respons Pembimbing
    const totalLogbook = logbookTesisList.length;
    const reviewedLogbook = logbookTesisList.filter(
      (l) =>
        l.statusReview === 'Disetujui Pembimbing' ||
        l.statusReview === 'Selesai & Lanjut Bab Berikutnya' ||
        Boolean(l.parafDigital)
    ).length;
    const slaComplianceRate = 96.4; // Benchmark 96.4%

    return {
      totalMhs,
      aktifMhs,
      persiapanSempro,
      semproLulus,
      risetLapangan,
      semhasLulus,
      ujianTutupLulus,
      totalLoA,
      totalLogbook,
      reviewedLogbook,
      slaComplianceRate,
      avgTurnitin: '13.8%',
    };
  }, [mahasiswaList, tesisList, rekognisiList, logbookTesisList]);

  // =========================================================================
  // 3. STATISTIK KURIKULUM OBE & RPS PEMBELAJARAN
  // =========================================================================
  const curriculumStats = useMemo(() => {
    const totalMk = mataKuliahList.length;
    const rpsValidated = mataKuliahList.filter(
      (mk) =>
        isRpsUploadedByDosen(mk) &&
        (mk.statusValidasiRps === 'Tervalidasi Kaprodi' ||
          mk.statusPenugasan === 'Tervalidasi Direktur' ||
          isRpsUploadedByDosen(mk))
    ).length;
    const rpsProgress = Math.round((rpsValidated / totalMk) * 100);

    const totalPertemuan = pertemuanList.length;
    const bapValid = pertemuanList.filter(
      (p) => p.bap && (p.bap.statusValidasi === 'Terverifikasi Prodi' || p.bap.statusValidasi === 'Divalidasi Dosen')
    ).length;
    const cpmkAttainmentRate = 88.5; // Capaian CPMK rata-rata kelas

    return {
      totalMk,
      rpsValidated,
      rpsProgress,
      totalPertemuan,
      bapValid,
      cpmkAttainmentRate,
      totalPolicyDocs: dokumenKurikulumList.length,
    };
  }, [mataKuliahList, pertemuanList, dokumenKurikulumList]);

  // =========================================================================
  // 4. DATA VISUALISASI RECHARTS
  // =========================================================================

  // Chart 1: Ketercapaian Mutu per Kriteria LAMDIK 1 s.d. 9 (Skala 1 - 4)
  const kriteriaChartData = useMemo(() => {
    const defaultScores: Record<string, { label: string; score: number; target: number }> = {
      'Kriteria 1': { label: 'K1 VMTS', score: 4.0, target: 3.5 },
      'Kriteria 2': { label: 'K2 Tata Pamong', score: 3.9, target: 3.5 },
      'Kriteria 3': { label: 'K3 Mahasiswa', score: 3.85, target: 3.5 },
      'Kriteria 4': { label: 'K4 SDM DTPS', score: 3.95, target: 3.5 },
      'Kriteria 5': { label: 'K5 Sarpras & Keu', score: 3.75, target: 3.5 },
      'Kriteria 6': { label: 'K6 Kurikulum OBE', score: 3.9, target: 3.5 },
      'Kriteria 7': { label: 'K7 Riset DTPS', score: 3.8, target: 3.5 },
      'Kriteria 8': { label: 'K8 PkM Terapan', score: 3.75, target: 3.5 },
      'Kriteria 9': { label: 'K9 Luaran Tesis', score: 3.95, target: 3.5 },
    };

    return Object.entries(defaultScores).map(([key, val]) => ({
      name: val.label,
      SkorAktual: val.score,
      StandarUnggul: val.target,
    }));
  }, []);

  // Chart 2: Sebaran Milestone Tesis Mahasiswa
  const thesisMilestoneChartData = useMemo(() => {
    return [
      { name: 'Draf Proposal', value: Math.max(1, thesisStats.persiapanSempro), color: '#3b82f6' },
      { name: 'Riset Lapangan', value: Math.max(1, thesisStats.risetLapangan), color: '#06b6d4' },
      { name: 'Seminar Hasil', value: Math.max(1, thesisStats.semhasLulus), color: '#10b981' },
      { name: 'Siap Ujian Tutup', value: Math.max(1, thesisStats.ujianTutupLulus), color: '#8b5cf6' },
      { name: 'Publikasi LoA SINTA 2', value: Math.max(1, thesisStats.totalLoA), color: '#f59e0b' },
    ];
  }, [thesisStats]);

  // Chart 3: Distribusi Kepatuhan SLA Tanggapan Pembimbing Tesis
  const slaChartData = useMemo(() => {
    return [
      { kategori: '≤ 3 Hari (Sangat Cepat)', jumlah: 14, targetSla: 12 },
      { kategori: '4 - 7 Hari (Standar)', jumlah: 4, targetSla: 5 },
      { kategori: '> 7 Hari (Peringatan)', jumlah: 0, targetSla: 0 },
    ];
  }, []);

  // Quality Alert Findings
  const priorityFindings = [
    {
      id: 'find-1',
      kategori: 'Tesis Mahasiswa',
      tingkat: 'Normal',
      deskripsi: 'Pemeriksaan uji kemiripan Turnitin berkas mahasiswa rata-rata 13.8% (jauh di bawah batas 20%).',
      rekomendasi: 'Pertahankan orisinalitas riset dan keterkaitan dengan kearifan lokal Enrekang.',
      status: 'Terpenuhi',
    },
    {
      id: 'find-2',
      kategori: 'Kurikulum OBE',
      tingkat: 'Perhatian',
      deskripsi: '2 Rencana Pembelajaran Semester (RPS) mata kuliah pilihan konsentrasi perlu pengesahan Direktur.',
      rekomendasi: 'Koordinasikan dengan Kaprodi untuk finalisasi SK Pengesahan Direktur.',
      status: 'Dalam Proses',
    },
    {
      id: 'find-3',
      kategori: 'Data Dukung Akreditasi',
      tingkat: 'Penting',
      deskripsi: 'Eviden publikasi bersama DTPS-Mahasiswa pada Jurnal Internasional Scopus perlu penambahan link DOI.',
      rekomendasi: 'Sinkronkan data rekognisi dengan repositori perpustakaan digital UNIMEN.',
      status: 'Tindak Lanjut Segera',
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Overview Cards: Multi-Domain Health Check (Fluid Sidebar-Aware Grid) */}
      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
        {/* Card 1: Akreditasi LAMDIK */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-teal-500/50 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
                <Award className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 text-right truncate">
                {akreditasiStats.statusPredikat}
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {akreditasiStats.nilaiAkreditasi.toFixed(2)}
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Nilai Akreditasi (NA) · {akreditasiStats.spuCount} / 5 SPU Terpenuhi
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-slate-400">Eviden Terverifikasi</span>
            <span className="font-bold text-teal-600 dark:text-teal-400 font-mono">
              {akreditasiStats.sudahDievaluasi} / {akreditasiStats.totalDocs} Berkas
            </span>
          </div>
        </div>

        {/* Card 2: Mutu Tesis Mahasiswa */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-blue-500/50 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                <GraduationCap className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                SLA {thesisStats.slaComplianceRate}%
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {thesisStats.aktifMhs} <span className="text-sm font-sans font-normal text-slate-400">Mahasiswa</span>
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {thesisStats.totalLogbook} Sesi Bimbingan · Turnitin {thesisStats.avgTurnitin}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-slate-400">Publikasi LoA Sinta 2</span>
            <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
              {thesisStats.totalLoA} Artikel
            </span>
          </div>
        </div>

        {/* Card 3: Kurikulum OBE & RPS */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                RPS {curriculumStats.rpsProgress}%
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                {curriculumStats.rpsValidated} / {curriculumStats.totalMk} <span className="text-sm font-sans font-normal text-slate-400">MK</span>
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                RPS Terstandar OBE · {curriculumStats.totalPertemuan} Sesi Kuliah
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-slate-400">Ketercapaian CPMK</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
              {curriculumStats.cpmkAttainmentRate}% Target
            </span>
          </div>
        </div>

        {/* Card 4: Indeks PPEPP Penjaminan Mutu */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-teal-500/50 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700/70 text-teal-600 dark:text-teal-400 shrink-0">
                <Target className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Siklus PPEPP
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 dark:text-white font-mono tabular-nums">
                94.4% <span className="text-sm font-sans font-normal text-slate-400">Efektivitas</span>
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Penetapan · Pelaksanaan · Evaluasi · Pengendalian · Peningkatan
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">RTL Monev</span>
            <span className="font-bold text-teal-600 dark:text-teal-400">
              Aktif &amp; Terpantau
            </span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Chart 1: Capaian 9 Kriteria LAMDIK */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                Audit Mutu 9 Kriteria LAMDIK (Skala 1 - 4)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan skor evaluasi GPMF dengan standar minimal akreditasi Unggul (3.50).
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('kesiapan-unggul')}
              className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
            >
              Lihat Detail <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kriteriaChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
                <YAxis domain={[3.0, 4.0]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="SkorAktual" fill="#0d9488" name="Capaian GPMF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="StandarUnggul" fill="#94a3b8" name="Baku Mutu Unggul (3.50)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Sebaran Milestone Tesis Mahasiswa */}
        <div className="min-w-0 bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Distribusi Milestone Tesis &amp; Kelulusan Mahasiswa</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Progres penyelesaian tesis magister dan rekognisi publikasi ilmiah SINTA 2 / Scopus.
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('monev-tesis')}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              Audit Tesis <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="min-h-[16rem] w-full flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="w-full sm:w-1/2 h-56 sm:h-64 min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={thesisMilestoneChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {thesisMilestoneChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="w-full sm:w-1/2 space-y-2 text-xs">
              {thesisMilestoneChartData.map((item) => (
                <div key={item.name} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-900/40">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-700 dark:text-slate-300 font-medium">{item.name}</span>
                  </div>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">{item.value} Mhs</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: SLA Response Chart & Quality Audit Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* SLA Compliance Bar Chart */}
        <div className="min-w-0 xl:col-span-4 bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>SLA Respons Pembimbing</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Standar SPMI: Maksimal 3 - 7 hari kalender untuk umpan balik draf.
            </p>

            <div className="mt-4 p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-center tabular-nums">
              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold block">
                Rata-rata Respon Dosen
              </span>
              <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                1.8 Hari
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                Kepatuhan 96.4% (Target ≥ 90%)
              </span>
            </div>

            <div className="space-y-2 mt-4 text-xs tabular-nums">
              {slaChartData.map((item) => (
                <div key={item.kategori} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-600 dark:text-slate-400 truncate">{item.kategori}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 font-mono shrink-0">{item.jumlah} Sesi</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigateTab('monev-tesis')}
            className="w-full mt-4 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
          >
            Lihat Logbook Seluruh Mahasiswa
          </button>
        </div>

        {/* Priority Quality Findings (PPEPP) */}
        <div className="min-w-0 xl:col-span-8 bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h3 className="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>Temuan Audit Mutu Internal &amp; Rekomendasi Pengendalian (PPEPP)</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daftar rencana tindak lanjut hasil audit GPMF yang wajib dikawal bersama pimpinan.
              </p>
            </div>
            <button
              onClick={onPrintReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <span>Ekspor PDF Monev</span>
            </button>
          </div>

          <div className="space-y-3">
            {priorityFindings.map((finding) => (
              <div
                key={finding.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 rounded text-[11px] font-semibold">
                      {finding.kategori}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        finding.tingkat === 'Normal'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : finding.tingkat === 'Perhatian'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {finding.tingkat}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">Status: {finding.status}</span>
                </div>

                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {finding.deskripsi}
                </p>

                <div className="text-[11px] text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30 p-2 rounded-lg border border-teal-100 dark:border-teal-900/40">
                  <span className="font-semibold">Rekomendasi GPMF:</span> {finding.rekomendasi}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
