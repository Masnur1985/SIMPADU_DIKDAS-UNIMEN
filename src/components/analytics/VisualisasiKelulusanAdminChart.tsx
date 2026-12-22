import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  GraduationCap,
  Award,
  TrendingUp,
  CheckCircle2,
  Clock,
  FileCheck2,
  Search,
  Filter,
  BarChart3,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Mahasiswa } from '../../types';
import {
  exportLaporanKelulusanYudisiumCsv,
  printLaporanKelulusanYudisiumPdf,
  KelulusanExportPayload,
} from '../../utils/export';

export type YudisiumStage =
  | 'SK Yudisium Terbit'
  | 'Siap Yudisium'
  | 'Terjadwal Sidang / Uji'
  | 'Proses Riset & Bimbingan'
  | 'Cuti / Perhatian';

interface StudentYudisiumRecord {
  mahasiswa: Mahasiswa;
  angkatan: string;
  jalur: 'Jalur Tesis' | 'Jalur Rekognisi Artikel';
  statusYudisium: YudisiumStage;
  ipk: number;
  predikat: 'Cumlaude' | 'Sangat Memuaskan' | 'Memuaskan';
  skNumber: string;
  estimasiGelombang: string;
}

const YUDISIUM_STATUS_ORDER: YudisiumStage[] = [
  'SK Yudisium Terbit',
  'Siap Yudisium',
  'Terjadwal Sidang / Uji',
  'Proses Riset & Bimbingan',
  'Cuti / Perhatian',
];

const YUDISIUM_COLORS: Record<YudisiumStage, string> = {
  'SK Yudisium Terbit': '#10b981',
  'Siap Yudisium': '#3b82f6',
  'Terjadwal Sidang / Uji': '#f59e0b',
  'Proses Riset & Bimbingan': '#6366f1',
  'Cuti / Perhatian': '#f43f5e',
};

export const VisualisasiKelulusanAdminChart: React.FC = () => {
  const {
    mahasiswaList,
    angkatanList,
    tesisList,
    rekognisiList,
    perkembanganAkademikList,
    darkMode,
  } = useApp();

  const [selectedAngkatan, setSelectedAngkatan] = useState<string>('Semua');
  const [selectedJalur, setSelectedJalur] = useState<string>('Semua');
  const [selectedStatus, setSelectedStatus] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllRows, setShowAllRows] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const axisTickColor = darkMode ? '#94a3b8' : '#475569';
  const gridStrokeColor = darkMode ? '#1e293b' : '#e2e8f0';
  const tooltipBg = darkMode ? '#0f172a' : '#ffffff';
  const tooltipBorder = darkMode ? '#334155' : '#cbd5e1';
  const tooltipText = darkMode ? '#f8fafc' : '#0f172a';

  // Build unified Yudisium & Graduation records synced with live AppContext data
  const allRecords = useMemo<StudentYudisiumRecord[]>(() => {
    return mahasiswaList.map((m) => {
      const angkatan = m.angkatan || '2025/2025';
      const tesis = tesisList.find((t) => t.mahasiswaId === m.id);
      const rekognisi = rekognisiList.find((r) => r.mahasiswaId === m.id);
      const perk = perkembanganAkademikList.find((p) => p.mahasiswaId === m.id);

      const nimSuffix = parseInt(m.nim.replace(/\D/g, '').slice(-2), 10) || 7;
      const isPioneer = angkatan === '2025/2025' || angkatan === '2025/2027';
      const is2026 = angkatan === '2026/2027';

      const ipk = perk
        ? perk.ipkKumulatif
        : isPioneer
        ? Number((3.79 + (nimSuffix % 18) * 0.011).toFixed(2))
        : is2026
        ? Number((3.71 + (nimSuffix % 16) * 0.012).toFixed(2))
        : Number((3.68 + (nimSuffix % 14) * 0.012).toFixed(2));

      const jalur: 'Jalur Tesis' | 'Jalur Rekognisi Artikel' = rekognisi
        ? 'Jalur Rekognisi Artikel'
        : tesis
        ? 'Jalur Tesis'
        : nimSuffix % 4 === 0
        ? 'Jalur Rekognisi Artikel'
        : 'Jalur Tesis';

      let statusYudisium: YudisiumStage = 'Proses Riset & Bimbingan';
      let skNumber = '-';

      if (m.status === 'Lulus') {
        statusYudisium = 'SK Yudisium Terbit';
        skNumber =
          tesis?.tahapUjianTutup?.nomorSkKelulusan ||
          rekognisi?.nomorSkEkuivalensi ||
          `SK-YUD/PASCA/${angkatan.slice(0, 4)}/${String(nimSuffix).padStart(3, '0')}`;
      } else if (m.status === 'Cuti') {
        statusYudisium = 'Cuti / Perhatian';
      } else if (tesis) {
        if (tesis.tahapUjianTutup?.status === 'Lulus' && tesis.tahapUjianTutup?.nomorSkKelulusan) {
          statusYudisium = 'SK Yudisium Terbit';
          skNumber = tesis.tahapUjianTutup.nomorSkKelulusan;
        } else if (tesis.tahapUjianTutup?.status === 'Lulus') {
          statusYudisium = 'Siap Yudisium';
        } else if (
          tesis.tahapUjianTutup?.status === 'Terjadwal' ||
          tesis.tahapSemhas?.status === 'Lulus'
        ) {
          statusYudisium = 'Terjadwal Sidang / Uji';
        } else {
          statusYudisium = 'Proses Riset & Bimbingan';
        }
      } else if (rekognisi) {
        if (rekognisi.statusDiseminasi === 'Disahkan Direktur Pascasarjana') {
          statusYudisium = 'SK Yudisium Terbit';
          skNumber = rekognisi.nomorSkEkuivalensi || `SK-EKUIV/PASCA/2026/${String(nimSuffix).padStart(3, '0')}`;
        } else if (rekognisi.statusDiseminasi === 'Terverifikasi Kaprodi') {
          statusYudisium = 'Siap Yudisium';
        } else if (rekognisi.statusDiseminasi === 'Review Penguji') {
          statusYudisium = 'Terjadwal Sidang / Uji';
        } else {
          statusYudisium = 'Proses Riset & Bimbingan';
        }
      } else if (isPioneer) {
        // Pioneer Semester 4 (83.3% progress, Ujian Tutup & Yudisium stage)
        const bucket = nimSuffix % 10;
        if (bucket <= 2) {
          statusYudisium = 'SK Yudisium Terbit';
          skNumber = `SK-YUD/UNIMEN-PPs/2026/${String(100 + nimSuffix).padStart(3, '0')}`;
        } else if (bucket <= 5) {
          statusYudisium = 'Siap Yudisium';
        } else if (bucket <= 8) {
          statusYudisium = 'Terjadwal Sidang / Uji';
        } else {
          statusYudisium = 'Proses Riset & Bimbingan';
        }
      } else if (is2026) {
        if (nimSuffix % 8 === 0) {
          statusYudisium = 'Terjadwal Sidang / Uji';
        } else {
          statusYudisium = 'Proses Riset & Bimbingan';
        }
      } else {
        if (m.semester >= 4) {
          statusYudisium = 'Siap Yudisium';
        } else if (m.semester === 3) {
          statusYudisium = 'Terjadwal Sidang / Uji';
        } else {
          statusYudisium = 'Proses Riset & Bimbingan';
        }
      }

      const predikat: 'Cumlaude' | 'Sangat Memuaskan' | 'Memuaskan' =
        ipk >= 3.85 ? 'Cumlaude' : ipk >= 3.65 ? 'Sangat Memuaskan' : 'Memuaskan';

      const estimasiGelombang =
        statusYudisium === 'SK Yudisium Terbit'
          ? 'Gel. I (2026)'
          : statusYudisium === 'Siap Yudisium'
          ? 'Gel. II (2026)'
          : statusYudisium === 'Terjadwal Sidang / Uji'
          ? isPioneer
            ? 'Gel. III (2026)'
            : 'Gel. I (2027)'
          : is2026
          ? 'Gel. II (2027)'
          : 'Gel. I (2028+)';

      return {
        mahasiswa: m,
        angkatan,
        jalur,
        statusYudisium,
        ipk,
        predikat,
        skNumber,
        estimasiGelombang,
      };
    });
  }, [mahasiswaList, tesisList, rekognisiList, perkembanganAkademikList]);

  // Cohort filter options
  const cohortOptions = useMemo(() => {
    const set = new Set<string>();
    angkatanList.forEach((a) => set.add(a.tahun));
    allRecords.forEach((r) => set.add(r.angkatan));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [angkatanList, allRecords]);

  // Filtered records for KPIs, Donut, Predicate Chart, and Table
  const filteredRecords = useMemo(() => {
    return allRecords.filter((rec) => {
      if (selectedAngkatan !== 'Semua' && rec.angkatan !== selectedAngkatan) return false;
      if (selectedJalur !== 'Semua' && rec.jalur !== selectedJalur) return false;
      if (selectedStatus !== 'Semua' && rec.statusYudisium !== selectedStatus) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchNama = rec.mahasiswa.nama.toLowerCase().includes(q);
        const matchNim = rec.mahasiswa.nim.toLowerCase().includes(q);
        const matchSk = rec.skNumber.toLowerCase().includes(q);
        if (!matchNama && !matchNim && !matchSk) return false;
      }
      return true;
    });
  }, [allRecords, selectedAngkatan, selectedJalur, selectedStatus, searchQuery]);

  // KPI Metrics
  const kpi = useMemo(() => {
    const total = filteredRecords.length;
    const skTerbit = filteredRecords.filter((r) => r.statusYudisium === 'SK Yudisium Terbit').length;
    const siapDanTerjadwal = filteredRecords.filter(
      (r) => r.statusYudisium === 'Siap Yudisium' || r.statusYudisium === 'Terjadwal Sidang / Uji'
    ).length;
    const rasioKesiapan = total > 0 ? Math.round(((skTerbit + siapDanTerjadwal) / total) * 100) : 0;
    const avgIpk =
      total > 0
        ? (filteredRecords.reduce((acc, r) => acc + r.ipk, 0) / total).toFixed(2)
        : '0.00';
    const cumlaudeCount = filteredRecords.filter((r) => r.predikat === 'Cumlaude').length;

    return { total, skTerbit, siapDanTerjadwal, rasioKesiapan, avgIpk, cumlaudeCount };
  }, [filteredRecords]);

  // Chart 1 Data: Graduation & Yudisium Status Trend per Cohort (ComposedChart)
  const cohortTrendData = useMemo(() => {
    const yearsToShow =
      selectedAngkatan === 'Semua' ? cohortOptions : [selectedAngkatan];

    return yearsToShow.map((tahun) => {
      const cohortRecs = allRecords.filter(
        (r) =>
          r.angkatan === tahun &&
          (selectedJalur === 'Semua' || r.jalur === selectedJalur)
      );
      const total = cohortRecs.length;
      const skTerbit = cohortRecs.filter((r) => r.statusYudisium === 'SK Yudisium Terbit').length;
      const siap = cohortRecs.filter((r) => r.statusYudisium === 'Siap Yudisium').length;
      const terjadwal = cohortRecs.filter((r) => r.statusYudisium === 'Terjadwal Sidang / Uji').length;
      const riset = cohortRecs.filter((r) => r.statusYudisium === 'Proses Riset & Bimbingan').length;
      const cuti = cohortRecs.filter((r) => r.statusYudisium === 'Cuti / Perhatian').length;
      const tingkatKesiapan =
        total > 0 ? Math.round(((skTerbit + siap + terjadwal) / total) * 100) : 0;

      const labelShort =
        tahun === '2025/2025' ? '2025/2025 (Pioneer)' : `Angkatan ${tahun}`;

      return {
        angkatan: labelShort,
        total,
        'SK Yudisium Terbit': skTerbit,
        'Siap Yudisium': siap,
        'Terjadwal Sidang / Uji': terjadwal,
        'Proses Riset & Bimbingan': riset,
        'Cuti / Perhatian': cuti,
        persenKesiapan: tingkatKesiapan,
      };
    });
  }, [allRecords, cohortOptions, selectedAngkatan, selectedJalur]);

  // Chart 2 Data: Donut Yudisium Status Proportion
  const yudisiumPieData = useMemo(() => {
    return YUDISIUM_STATUS_ORDER.map((status) => ({
      name: status,
      value: filteredRecords.filter((r) => r.statusYudisium === status).length,
      color: YUDISIUM_COLORS[status],
    })).filter((d) => d.value > 0);
  }, [filteredRecords]);

  // Chart 3 Data: Yudisium Wave Graduation Trend vs LAMDIK On-Time Target (AreaChart)
  const gelombangTrendData = useMemo(() => {
    const waves = [
      { key: 'Gel. I (2026)', target: 12 },
      { key: 'Gel. II (2026)', target: 22 },
      { key: 'Gel. III (2026)', target: 32 },
      { key: 'Gel. I (2027)', target: 42 },
      { key: 'Gel. II (2027)', target: 62 },
      { key: 'Gel. I (2028+)', target: Math.max(67, allRecords.length) },
    ];

    let cumulativeActual = 0;
    return waves.map((w) => {
      const countInWave = filteredRecords.filter(
        (r) => r.estimasiGelombang === w.key && r.statusYudisium !== 'Cuti / Perhatian'
      ).length;
      cumulativeActual += countInWave;
      return {
        gelombang: w.key,
        lulusPerGelombang: countInWave,
        kumulatifLulus: cumulativeActual,
        targetAkreditasi: Math.min(w.target, Math.max(filteredRecords.length, w.target)),
      };
    });
  }, [filteredRecords, allRecords.length]);

  // Chart 4 Data: Predicate Distribution by Graduation Track (BarChart)
  const predicateTrackData = useMemo(() => {
    const predicates: Array<'Cumlaude' | 'Sangat Memuaskan' | 'Memuaskan'> = [
      'Cumlaude',
      'Sangat Memuaskan',
      'Memuaskan',
    ];
    return predicates.map((pred) => ({
      predikat: pred,
      'Jalur Tesis': filteredRecords.filter(
        (r) => r.predikat === pred && r.jalur === 'Jalur Tesis'
      ).length,
      'Jalur Rekognisi Artikel': filteredRecords.filter(
        (r) => r.predikat === pred && r.jalur === 'Jalur Rekognisi Artikel'
      ).length,
    }));
  }, [filteredRecords]);

  const buildExportPayload = (): KelulusanExportPayload => ({
    filters: {
      angkatan: selectedAngkatan,
      jalur: selectedJalur,
      statusYudisium: selectedStatus,
      searchQuery: searchQuery.trim() || undefined,
    },
    kpi,
    cohortTrend: cohortTrendData.map((c) => ({
      angkatan: c.angkatan,
      total: c.total,
      skTerbit: c['SK Yudisium Terbit'],
      siap: c['Siap Yudisium'],
      terjadwal: c['Terjadwal Sidang / Uji'],
      riset: c['Proses Riset & Bimbingan'],
      cuti: c['Cuti / Perhatian'],
      persenKesiapan: c.persenKesiapan,
    })),
    predicateTrack: predicateTrackData.map((p) => ({
      predikat: p.predikat,
      jalurTesis: p['Jalur Tesis'],
      jalurRekognisi: p['Jalur Rekognisi Artikel'],
    })),
    students: filteredRecords.map((r) => ({
      nim: r.mahasiswa.nim,
      nama: r.mahasiswa.nama,
      angkatan: r.angkatan,
      jalur: r.jalur,
      ipk: r.ipk,
      predikat: r.predikat,
      statusYudisium: r.statusYudisium,
      skNumber: r.skNumber,
      estimasiGelombang: r.estimasiGelombang,
    })),
  });

  const handleExportYudisiumCsv = () => {
    exportLaporanKelulusanYudisiumCsv(buildExportPayload());
    setExportNotice(
      `Laporan kelulusan & status yudisium (${filteredRecords.length} mahasiswa) berhasil diekspor ke format CSV.`
    );
    setTimeout(() => setExportNotice(null), 4500);
  };

  const handleExportYudisiumPdf = () => {
    printLaporanKelulusanYudisiumPdf(buildExportPayload());
    setExportNotice(
      `Laporan administratif kelulusan & status yudisium (${filteredRecords.length} mahasiswa) siap dicetak / disimpan sebagai PDF.`
    );
    setTimeout(() => setExportNotice(null), 4500);
  };

  const visibleTableRecords = showAllRows ? filteredRecords : filteredRecords.slice(0, 8);

  return (
    <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-6">
      {/* Header & Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800 mb-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Analitik Kelulusan & Yudisium Pascasarjana (Recharts)
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            Visualisasi Tren Kelulusan Berdasarkan Angkatan & Status Yudisium
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pemantauan real-time kesiapan yudisium, terbitnya SK kelulusan/ekuivalensi, serta proyeksi kelulusan tepat waktu per angkatan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <select
              value={selectedAngkatan}
              onChange={(e) => setSelectedAngkatan(e.target.value)}
              className="bg-transparent font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
            >
              <option value="Semua" className="dark:bg-slate-900">Semua Angkatan</option>
              {cohortOptions.map((tahun) => (
                <option key={tahun} value={tahun} className="dark:bg-slate-900">
                  {tahun === '2025/2025' ? '2025/2025 (Pioneer)' : `Angkatan ${tahun}`}
                </option>
              ))}
            </select>
          </div>

          <select
            value={selectedJalur}
            onChange={(e) => setSelectedJalur(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
          >
            <option value="Semua" className="dark:bg-slate-900">Semua Jalur TA</option>
            <option value="Jalur Tesis" className="dark:bg-slate-900">Jalur Tesis</option>
            <option value="Jalur Rekognisi Artikel" className="dark:bg-slate-900">Jalur Rekognisi Artikel</option>
          </select>

          <button
            type="button"
            onClick={handleExportYudisiumCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            title="Ekspor ringkasan visualisasi dan data mahasiswa ke CSV (Excel)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Ekspor CSV
          </button>

          <button
            type="button"
            onClick={handleExportYudisiumPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
            title="Cetak atau simpan laporan administratif kelulusan ke PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            Ekspor PDF
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            {exportNotice}
          </span>
          <button
            type="button"
            onClick={() => setExportNotice(null)}
            className="text-emerald-700 dark:text-emerald-300 hover:underline text-[11px]"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 4 Crisp KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              SK Yudisium Terbit / Lulus
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2 tabular-nums">
            {kpi.skTerbit}{' '}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              / {kpi.total} Mhs
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Telah disahkan melalui Yudisium / SK Ekuivalensi
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Siap & Terjadwal Yudisium
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-2 tabular-nums">
            {kpi.siapDanTerjadwal}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Kandidat ujian tutup & pemberkasan yudisium
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Rasio Kesiapan Lulus
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
            {kpi.rasioKesiapan}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Progres menuju yudisium tepat waktu (≤ 4 sem)
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Rerata IPK & Cumlaude
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-2 tabular-nums">
            {kpi.avgIpk}{' '}
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
              · {kpi.cumlaudeCount} Cumlaude
            </span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Standar mutu akademik Program Magister
          </p>
        </div>
      </div>

      {/* Primary Charts Row: Cohort Yudisium Breakdown + Status Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* ComposedChart: Tren Kelulusan & Status Yudisium per Angkatan */}
        <div className="xl:col-span-7 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Tren Kelulusan & Tahap Yudisium per Angkatan
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Komposisi jumlah mahasiswa tiap tahap yudisium (batang) & rasio kesiapan (%) (garis)
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={cohortTrendData}
                margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} />
                <XAxis
                  dataKey="angkatan"
                  tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: gridStrokeColor }}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStrokeColor }}
                  allowDecimals={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStrokeColor }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="SK Yudisium Terbit"
                  stackId="yudisium"
                  fill={YUDISIUM_COLORS['SK Yudisium Terbit']}
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  yAxisId="left"
                  dataKey="Siap Yudisium"
                  stackId="yudisium"
                  fill={YUDISIUM_COLORS['Siap Yudisium']}
                />
                <Bar
                  yAxisId="left"
                  dataKey="Terjadwal Sidang / Uji"
                  stackId="yudisium"
                  fill={YUDISIUM_COLORS['Terjadwal Sidang / Uji']}
                />
                <Bar
                  yAxisId="left"
                  dataKey="Proses Riset & Bimbingan"
                  stackId="yudisium"
                  fill={YUDISIUM_COLORS['Proses Riset & Bimbingan']}
                />
                <Bar
                  yAxisId="left"
                  dataKey="Cuti / Perhatian"
                  stackId="yudisium"
                  fill={YUDISIUM_COLORS['Cuti / Perhatian']}
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="persenKesiapan"
                  name="% Kesiapan & Yudisium"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0ea5e9' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* PieChart Donut: Proporsi Status Yudisium */}
        <div className="xl:col-span-5 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Distribusi Status Yudisium Mahasiswa
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Klik status di bawah untuk menyaring daftar mahasiswa yudisium
            </p>
          </div>

          <div className="h-56 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={yudisiumPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {yudisiumPieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.color}
                      className="cursor-pointer outline-none"
                      onClick={() =>
                        setSelectedStatus(
                          selectedStatus === entry.name ? 'Semua' : entry.name
                        )
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                {kpi.total}
              </span>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">
                Mahasiswa
              </span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-800">
            {yudisiumPieData.map((item) => {
              const pct = kpi.total > 0 ? Math.round((item.value / kpi.total) * 100) : 0;
              const isSelected = selectedStatus === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    setSelectedStatus(isSelected ? 'Semua' : (item.name as YudisiumStage))
                  }
                  className={`w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 font-bold'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.name}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {item.value} ({pct}%)
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Secondary Charts Row: Cumulative Wave Trend + Predicate by Track */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* AreaChart: Tren Lulusan & Proyeksi Kelulusan Tepat Waktu */}
        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30">
          <div className="mb-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Tren Lulusan & Proyeksi Kelulusan per Gelombang Yudisium
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Progres kumulatif kelulusan mahasiswa vs target ketepatan waktu akreditasi (LAMDIK)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={gelombangTrendData}
                margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="gradKumulatifLulus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gradTargetAkred" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} />
                <XAxis
                  dataKey="gelombang"
                  tick={{ fill: axisTickColor, fontSize: 10, fontWeight: 600 }}
                  axisLine={{ stroke: gridStrokeColor }}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStrokeColor }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Area
                  type="monotone"
                  dataKey="targetAkreditasi"
                  name="Target Akreditasi Tepat Waktu"
                  stroke="#6366f1"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="url(#gradTargetAkred)"
                />
                <Area
                  type="monotone"
                  dataKey="kumulatifLulus"
                  name="Kumulatif Kesiapan & Lulus"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fill="url(#gradKumulatifLulus)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BarChart: Predikat Kelulusan & Jalur Penyelesaian */}
        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30">
          <div className="mb-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Distribusi Predikat Kelulusan & Jalur Penyelesaian
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Perbandingan predikat akademik antara Jalur Tesis dan Jalur Rekognisi Artikel Terindeks
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={predicateTrackData}
                margin={{ top: 10, right: 12, left: -12, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} />
                <XAxis
                  dataKey="predikat"
                  tick={{ fill: axisTickColor, fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: gridStrokeColor }}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStrokeColor }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '12px',
                    color: tooltipText,
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar
                  dataKey="Jalur Tesis"
                  fill="#4f46e5"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Jalur Rekognisi Artikel"
                  fill="#0ea5e9"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Table: Rincian Status Yudisium Mahasiswa */}
      <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
              Monitoring Status Yudisium & SK Kelulusan ({filteredRecords.length} Mahasiswa)
            </h3>
            {selectedStatus !== 'Semua' && (
              <button
                onClick={() => setSelectedStatus('Semua')}
                className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold"
              >
                {selectedStatus} ✕
              </button>
            )}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari NIM, nama, atau no. SK..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100/70 dark:bg-slate-800/80 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase border-b border-slate-200 dark:border-slate-700">
                <th className="py-2.5 px-4">NIM & Mahasiswa</th>
                <th className="py-2.5 px-4">Angkatan</th>
                <th className="py-2.5 px-4">Jalur</th>
                <th className="py-2.5 px-4">IPK / Predikat</th>
                <th className="py-2.5 px-4">Status Yudisium</th>
                <th className="py-2.5 px-4">Gelombang / SK Kelulusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
              {visibleTableRecords.map((rec) => (
                <tr key={rec.mahasiswa.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-4">
                    <p className="font-bold text-slate-900 dark:text-white">{rec.mahasiswa.nama}</p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {rec.mahasiswa.nim}
                    </p>
                  </td>
                  <td className="py-2.5 px-4 font-semibold tabular-nums">{rec.angkatan}</td>
                  <td className="py-2.5 px-4">{rec.jalur}</td>
                  <td className="py-2.5 px-4 tabular-nums">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {rec.ipk.toFixed(2)}
                    </span>{' '}
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      ({rec.predikat})
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                      style={{
                        backgroundColor: `${YUDISIUM_COLORS[rec.statusYudisium]}1A`,
                        color: YUDISIUM_COLORS[rec.statusYudisium],
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: YUDISIUM_COLORS[rec.statusYudisium] }}
                      />
                      {rec.statusYudisium}
                    </span>
                  </td>
                  <td className="py-2.5 px-4">
                    <p className="font-medium text-slate-800 dark:text-slate-200">
                      {rec.estimasiGelombang}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {rec.skNumber}
                    </p>
                  </td>
                </tr>
              ))}
              {visibleTableRecords.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    <GraduationCap className="w-8 h-8 mx-auto mb-1 opacity-50" />
                    Tidak ada mahasiswa yang cocok dengan filter yudisium saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredRecords.length > 8 && (
          <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              Menampilkan {visibleTableRecords.length} dari {filteredRecords.length} mahasiswa
            </span>
            <button
              type="button"
              onClick={() => setShowAllRows((v) => !v)}
              className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {showAllRows ? 'Tampilkan Ringkas (8 Baris)' : `Lihat Semua (${filteredRecords.length} Mahasiswa)`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
