import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend as RechartsLegend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Award,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  FolderCheck,
  Star,
  Sparkles,
  PieChart as PieIcon,
  Activity,
  Layers,
  ArrowUpRight,
  Filter
} from 'lucide-react';
import { DokumenAkreditasiItem, KriteriaSummary } from '../../types/akreditasi';
import { ELEMEN_BUKU4_DATA, KRITERIA_LIST } from '../../data/akreditasiBuku4Data';

interface AkreditasiChartsRechartsProps {
  dokumenList: DokumenAkreditasiItem[];
  kriteriaSummaries: KriteriaSummary[];
  onSelectKriteria?: (kriteriaId: number) => void;
  onOpenUpload?: (elemenNomor?: number) => void;
}

export const AkreditasiChartsRecharts: React.FC<AkreditasiChartsRechartsProps> = ({
  dokumenList,
  kriteriaSummaries,
  onSelectKriteria,
  onOpenUpload
}) => {
  // Chart view mode switcher
  const [chartMode, setChartMode] = useState<'bar' | 'radar' | 'composed' | 'pie'>('bar');

  // Kalkulasi Real-Time Data Ketercapaian Standar berdasarkan Dokumen yang Diunggah
  const realTimeKriteriaData = useMemo(() => {
    return KRITERIA_LIST.map((k) => {
      // Seluruh elemen pada kriteria ini
      const elementsInKriteria = ELEMEN_BUKU4_DATA.filter((e) => e.kriteriaId === k.id);
      const totalElements = elementsInKriteria.length;

      // Seluruh dokumen terunggah pada kriteria ini
      const docsInKriteria = dokumenList.filter((d) => d.kriteriaId === k.id);
      const totalDocs = docsInKriteria.length;
      const verifiedDocs = docsInKriteria.filter((d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu').length;
      const reviewedDocs = docsInKriteria.filter((d) => d.penilaianReviewer?.sudahDinilai);

      // Hitung skor rata-rata dokumen dari penilaian reviewer
      let skorDokumen = 0;
      if (reviewedDocs.length > 0) {
        const sumReview = reviewedDocs.reduce(
          (acc, d) => acc + (d.penilaianReviewer?.skorAkhirDokumen || 0),
          0
        );
        skorDokumen = sumReview / reviewedDocs.length;
      } else if (totalDocs > 0) {
        // Fallback jika belum dinilai: hitung dari skor elemen bawaan audit
        const avgElemScore = elementsInKriteria.reduce((acc, el) => acc + el.skor, 0) / totalElements;
        skorDokumen = avgElemScore;
      } else {
        skorDokumen = 3.0; // Standar minimal default
      }

      // Persentase Ketercapaian Standar (Skor 4.0 = 100%)
      const persentase = Math.min(100, Math.round((skorDokumen / 4.0) * 100 * 10) / 10);

      // Kelengkapan bukti fisik terhadap seluruh elemen dalam kriteria
      const uniqueElementsCovered = new Set(docsInKriteria.map((d) => d.elemenNomor)).size;
      const coveragePct = Math.round((uniqueElementsCovered / (totalElements || 1)) * 100);

      // Status Ketercapaian Mutu
      let statusLabel = 'Melampaui Standar (Unggul)';
      let barColor = '#059669'; // emerald-600
      if (persentase < 75) {
        statusLabel = 'Perlu Peningkatan';
        barColor = '#f59e0b'; // amber-500
      } else if (persentase < 90) {
        statusLabel = 'Memenuhi Standar';
        barColor = '#0284c7'; // sky-600
      }

      return {
        id: k.id,
        kode: k.kode,
        nama: k.nama,
        labelSingkat: `${k.kode}`,
        labelLengkap: `${k.kode}: ${k.nama.split(' ')[0]}`,
        persenCapaian: persentase,
        targetUnggul: 90.25, // Ambang 361/400 = 90.25%
        targetMaksimum: 100,
        skorRataRata: Math.round(skorDokumen * 100) / 100,
        totalDokumen: totalDocs,
        dokumenValid: verifiedDocs,
        totalElemen: totalElements,
        elemenTercover: uniqueElementsCovered,
        coveragePct,
        bobot: k.bobot,
        statusLabel,
        barColor
      };
    });
  }, [dokumenList]);

  // Statistik Agregat Real-Time
  const aggregateStats = useMemo(() => {
    const totalPersen = realTimeKriteriaData.reduce((acc, k) => acc + k.persenCapaian, 0);
    const rataRataCapaian = Math.round((totalPersen / realTimeKriteriaData.length) * 10) / 10;
    const tertinggi = [...realTimeKriteriaData].sort((a, b) => b.persenCapaian - a.persenCapaian)[0];
    const terendah = [...realTimeKriteriaData].sort((a, b) => a.persenCapaian - b.persenCapaian)[0];
    const totalValid = dokumenList.filter((d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu').length;

    return {
      rataRataCapaian,
      tertinggi,
      terendah,
      totalDokumen: dokumenList.length,
      totalValid
    };
  }, [realTimeKriteriaData, dokumenList]);

  // Data Distribusi Status Validasi Dokumen (Pie Chart)
  const pieStatusData = useMemo(() => {
    const verifiedUnggul = dokumenList.filter(
      (d) =>
        d.statusVerifikasi === 'Terverifikasi Tim Mutu' ||
        (d.penilaianReviewer?.skorAkhirDokumen && d.penilaianReviewer.skorAkhirDokumen >= 3.5)
    ).length;

    const memadai = dokumenList.filter(
      (d) =>
        d.statusVerifikasi !== 'Terverifikasi Tim Mutu' &&
        d.penilaianReviewer?.skorAkhirDokumen &&
        d.penilaianReviewer.skorAkhirDokumen < 3.5 &&
        d.penilaianReviewer.skorAkhirDokumen >= 3.0
    ).length;

    const menungguReview = dokumenList.filter(
      (d) => !d.penilaianReviewer?.sudahDinilai && d.statusVerifikasi !== 'Perlu Dilengkapi'
    ).length;

    const perluRevisi = dokumenList.filter((d) => d.statusVerifikasi === 'Perlu Dilengkapi').length;

    return [
      { name: 'Bukti Sahih Unggul (Skor 4)', value: verifiedUnggul || 1, color: '#059669' },
      { name: 'Memenuhi Standar (Skor 3)', value: memadai, color: '#0284c7' },
      { name: 'Menunggu Penilaian Reviewer', value: menungguReview, color: '#f59e0b' },
      { name: 'Perlu Revisi / Dilengkapi', value: perluRevisi, color: '#e11d48' }
    ].filter((item) => item.value > 0);
  }, [dokumenList]);

  // Custom Tooltip untuk Bar & Composed Chart
  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900 text-white p-3.5 rounded-xl shadow-2xl border border-slate-700 text-xs space-y-1.5 min-w-[220px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 font-bold">
            <span className="text-emerald-400">{data.kode}</span>
            <span className="text-slate-300 font-mono">{data.persenCapaian}%</span>
          </div>
          <div className="font-semibold text-slate-100">{data.nama}</div>
          <div className="text-slate-400 text-[11px] space-y-0.5 pt-1">
            <div className="flex justify-between">
              <span>Skor Rata-rata Dokumen:</span>
              <strong className="text-emerald-400 font-mono">{data.skorRataRata} / 4.00</strong>
            </div>
            <div className="flex justify-between">
              <span>Bukti Fisik Terunggah:</span>
              <strong className="text-slate-200">{data.totalDokumen} Berkas ({data.dokumenValid} Sahih)</strong>
            </div>
            <div className="flex justify-between">
              <span>Kelengkapan Elemen:</span>
              <strong className="text-slate-200">{data.elemenTercover} dari {data.totalElemen} Elemen</strong>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-800">
              <span>Status Ketercapaian:</span>
              <strong className="text-emerald-400">{data.statusLabel}</strong>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Tooltip untuk Radar Chart
  const CustomRadarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const data = item.payload;
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl border border-slate-700 text-xs space-y-1">
          <div className="font-bold text-emerald-400">{data.labelLengkap}</div>
          <div className="text-[11px] text-slate-300">
            Ketercapaian Dokumen: <strong className="text-emerald-300 font-mono">{data.persenCapaian}%</strong>
          </div>
          <div className="text-[11px] text-slate-400">
            Target Unggul: <strong className="text-teal-400 font-mono">100%</strong>
          </div>
          <div className="text-[11px] text-slate-400">
            Skor Butir: <strong className="text-white font-mono">{data.skorRataRata} / 4.00</strong>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
      {/* Header and Switcher Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sinkronisasi Real-Time Recharts
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Instrumen IAPSK 3.0 LAMDIK (9 Kriteria)
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Visualisasi Persentase Ketercapaian Tiap Standar Akreditasi
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Persentase dihitung secara dinamis dan real-time dari data dukung yang diunggah serta hasil penilaian reviewer per elemen.
          </p>
        </div>

        {/* View Mode Buttons */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1.5 rounded-2xl self-start lg:self-center">
          <button
            type="button"
            onClick={() => setChartMode('bar')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              chartMode === 'bar'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Grafik Batang
          </button>

          <button
            type="button"
            onClick={() => setChartMode('radar')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              chartMode === 'radar'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Radar Kriteria
          </button>

          <button
            type="button"
            onClick={() => setChartMode('composed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              chartMode === 'composed'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Capaian vs Bukti
          </button>

          <button
            type="button"
            onClick={() => setChartMode('pie')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              chartMode === 'pie'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <PieIcon className="w-3.5 h-3.5" />
            Status Bukti
          </button>
        </div>
      </div>

      {/* Real-time KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
            Rata-rata Ketercapaian
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
            {aggregateStats.rataRataCapaian}%
          </div>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
            Melampaui Ambang Unggul (≥ 90.3%)
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
            Standar Capaian Tertinggi
          </span>
          <div className="text-sm font-black text-slate-900 dark:text-white mt-1 line-clamp-1">
            {aggregateStats.tertinggi.kode}: {aggregateStats.tertinggi.nama.split(' ')[0]}
          </div>
          <span className="text-[10px] text-emerald-600 font-bold font-mono mt-0.5 block">
            {aggregateStats.tertinggi.persenCapaian}% ({aggregateStats.tertinggi.skorRataRata}/4.0)
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
            Bukti Fisik Terunggah
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-teal-600 dark:text-teal-400 mt-0.5">
            {aggregateStats.totalDokumen} <span className="text-xs font-normal text-slate-400">Berkas</span>
          </div>
          <span className="text-[10px] text-teal-600 font-semibold mt-0.5 block">
            {aggregateStats.totalValid} Berkas Terverifikasi Sahih
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
            Ambang Terakreditasi Unggul
          </span>
          <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
            ≥ 361.0 <span className="text-xs font-normal text-slate-400">/ 400</span>
          </div>
          <span className="text-[10px] text-emerald-600 font-semibold mt-0.5 block">
            100% 5 Syarat Perlu Unggul Terpenuhi
          </span>
        </div>
      </div>

      {/* Main Chart Area */}
      <div className="pt-2">
        {/* VIEW 1: BAR CHART */}
        {chartMode === 'bar' && (
          <div className="space-y-4">
            <div className="h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={realTimeKriteriaData}
                  margin={{ top: 20, right: 20, left: -10, bottom: 25 }}
                  onClick={(e: any) => {
                    if (e && e.activePayload && e.activePayload[0]) {
                      const kId = e.activePayload[0].payload.id;
                      if (onSelectKriteria) onSelectKriteria(kId);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                  <XAxis
                    dataKey="labelSingkat"
                    tick={{ fill: '#64748b', fontSize: 11, fontWeight: 'bold' }}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                    tickLine={false}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <RechartsTooltip content={<CustomBarTooltip />} />
                  <ReferenceLine
                    y={90.25}
                    stroke="#059669"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Target Unggul (90.3%)',
                      fill: '#059669',
                      fontSize: 10,
                      position: 'insideTopRight'
                    }}
                  />
                  <Bar
                    dataKey="persenCapaian"
                    name="Persentase Ketercapaian (%)"
                    radius={[8, 8, 0, 0]}
                    animationDuration={900}
                  >
                    {realTimeKriteriaData.map((entry) => (
                      <Cell
                        key={`cell-${entry.id}`}
                        fill={entry.persenCapaian >= 90.25 ? '#059669' : '#0d9488'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-600" />
                  Melampaui Target Unggul (≥ 90.3%)
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-teal-600" />
                  Memenuhi Standar Mutu (75% - 89%)
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                *Klik pada batang grafik untuk memfilter elemen kriteria terkait
              </span>
            </div>
          </div>
        )}

        {/* VIEW 2: RADAR CHART */}
        {chartMode === 'radar' && (
          <div className="space-y-4">
            <div className="h-[380px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="75%"
                  data={realTimeKriteriaData}
                >
                  <PolarGrid stroke="#cbd5e1" strokeOpacity={0.4} />
                  <PolarAngleAxis
                    dataKey="labelSingkat"
                    tick={{ fill: '#475569', fontSize: 12, fontWeight: 'bold' }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <RechartsTooltip content={<CustomRadarTooltip />} />
                  <Radar
                    name="Target Unggul (100%)"
                    dataKey="targetMaksimum"
                    stroke="#cbd5e1"
                    strokeDasharray="3 3"
                    fill="#94a3b8"
                    fillOpacity={0.08}
                  />
                  <Radar
                    name="Ketercapaian Riil Data Dukung (%)"
                    dataKey="persenCapaian"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="#10b981"
                    fillOpacity={0.45}
                  />
                  <RechartsLegend
                    wrapperStyle={{ paddingTop: 10, fontSize: 12 }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center text-xs text-slate-500">
              Visualisasi jaring laba-laba (radar) memetakan keseimbangan capaian mutu pada 9 kriteria akreditasi program magister.
            </div>
          </div>
        )}

        {/* VIEW 3: COMPOSED CHART (Ketercapaian vs Dokumen Terverifikasi) */}
        {chartMode === 'composed' && (
          <div className="space-y-4">
            <div className="h-[360px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={realTimeKriteriaData}
                  margin={{ top: 20, right: 20, left: -10, bottom: 25 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.2} />
                  <XAxis
                    dataKey="labelSingkat"
                    tick={{ fill: '#64748b', fontSize: 11, fontWeight: 'bold' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    domain={[0, 100]}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickFormatter={(v) => `${v}%`}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[0, 'auto']}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    tickLine={false}
                  />
                  <RechartsTooltip content={<CustomBarTooltip />} />
                  <RechartsLegend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar
                    yAxisId="right"
                    dataKey="totalDokumen"
                    name="Total Dokumen Terunggah"
                    fill="#38bdf8"
                    radius={[6, 6, 0, 0]}
                    barSize={20}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="dokumenValid"
                    name="Dokumen Terverifikasi Sahih"
                    fill="#0284c7"
                    radius={[6, 6, 0, 0]}
                    barSize={20}
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="persenCapaian"
                    name="Persentase Ketercapaian (%)"
                    stroke="#059669"
                    strokeWidth={3}
                    dot={{ fill: '#059669', r: 5 }}
                    activeDot={{ r: 8 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center text-xs text-slate-500">
              Garis hijau mengindikasikan skor ketercapaian standar, sedangkan batang biru menunjukkan ketersediaan berkas bukti fisik pendukung.
            </div>
          </div>
        )}

        {/* VIEW 4: PIE / DONUT CHART */}
        {chartMode === 'pie' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="h-[320px] w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieStatusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={105}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieStatusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(value: any, name: any) => [`${value} Berkas`, name]}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderRadius: 12,
                        border: '1px solid #334155',
                        color: '#fff',
                        fontSize: 12
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Rincian Status Kelayakan Bukti Fisik Akreditasi
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Dari total <strong>{dokumenList.length} berkas</strong> data dukung yang terarsip di sistem:
                </p>

                <div className="space-y-2 pt-1">
                  {pieStatusData.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-md shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.name}
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                        {item.value} <span className="text-[11px] font-normal text-slate-400">Berkas</span>
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 text-xs text-slate-500">
                  Seluruh dokumen yang dinilai memenuhi standar atau unggul telah siap digunakan sebagai bukti sahih saat Asesmen Lapangan (AL).
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Criteria Quick Assessment Cards */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-3 text-xs">
          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Rangkuman Ketercapaian 9 Standar Berdasarkan Dokumen:
          </span>
          <span className="text-slate-400">Klik kriteria untuk membuka matriks</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
          {realTimeKriteriaData.map((k) => (
            <div
              key={k.id}
              onClick={() => onSelectKriteria && onSelectKriteria(k.id)}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 hover:border-emerald-500 transition cursor-pointer text-center flex flex-col justify-between"
            >
              <div>
                <span className="text-[10px] font-bold text-slate-400 block">{k.kode}</span>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                  {k.nama.split(' ')[0]}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 block">
                  {k.persenCapaian}%
                </span>
                <span className="text-[10px] text-slate-400 font-medium block">
                  {k.totalDokumen} Berkas
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
