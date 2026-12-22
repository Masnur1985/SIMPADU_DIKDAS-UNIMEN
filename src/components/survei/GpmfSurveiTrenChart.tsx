import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { TrendingUp, ArrowRight, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SURVEI_DIMENSI_META,
  getKategoriInterpretasiInternal,
  normalizeDimensiRecord
} from '../../data/surveiKepuasanSeed';
import { SurveiDimensiLayanan, SurveiKepuasanSubmission } from '../../types/surveiKepuasan';

export interface GpmfSurveiTrenChartProps {
  onOpenDetailSurvei?: () => void;
}

type TrendChartType = 'line' | 'area';
type MetricScale = 'skor' | 'persen';
type SeriesKey = 'Mahasiswa' | 'Dosen' | 'Tendik' | 'Prodi';

interface GroupTrendCell {
  skor: number | null;
  persen: number | null;
  n: number;
  deltaSkor: number | null;
  deltaPersen: number | null;
}

interface TrendPeriodPoint {
  periodeId: string;
  kodeSiklus: string;
  nama: string;
  tahunAkademik: string;
  semesterLabel: string;
  status: string;
  tanggalRange: string;
  Mahasiswa: number | null;
  Dosen: number | null;
  Tendik: number | null;
  Prodi: number | null;
  meta: {
    Mahasiswa: GroupTrendCell;
    Dosen: GroupTrendCell;
    Tendik: GroupTrendCell;
    Prodi: GroupTrendCell;
  };
}

const SERIES_CONFIG: Array<{
  key: SeriesKey;
  label: string;
  color: string;
  fillId: string;
  dashed?: boolean;
}> = [
  { key: 'Mahasiswa', label: 'Mahasiswa', color: '#059669', fillId: 'gradMhs' },
  { key: 'Dosen', label: 'Dosen', color: '#0284c7', fillId: 'gradDosen' },
  { key: 'Tendik', label: 'Tendik', color: '#d97706', fillId: 'gradTendik' },
  { key: 'Prodi', label: 'Rata-rata Prodi', color: '#64748b', fillId: 'gradProdi', dashed: true }
];

const formatDelta = (delta: number | null, scale: MetricScale): string => {
  if (delta === null || Number.isNaN(delta)) return '—';
  const rounded = scale === 'persen' ? delta.toFixed(1) : delta.toFixed(2);
  const unit = scale === 'persen' ? '%' : '';
  if (delta > 0) return `+${rounded}${unit}`;
  if (delta < 0) return `${rounded}${unit}`;
  return `0${unit}`;
};

const formatValue = (val: number | null, scale: MetricScale): string => {
  if (val === null || val <= 0) return '—';
  return scale === 'persen' ? `${val.toFixed(1)}%` : val.toFixed(2);
};

const TrenCustomTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: TrendPeriodPoint }>;
  metricScale: MetricScale;
  visibleSeries: Record<SeriesKey, boolean>;
}> = ({ active, payload, metricScale, visibleSeries }) => {
  if (!active || !payload || !payload[0]?.payload) return null;
  const d = payload[0].payload;

  const renderRow = (key: SeriesKey, label: string, accentClass: string) => {
    if (!visibleSeries[key]) return null;
    const cell = d.meta[key];
    const mainVal = metricScale === 'persen' ? cell.persen : cell.skor;
    const deltaVal = metricScale === 'persen' ? cell.deltaPersen : cell.deltaSkor;

    return (
      <div key={key} className="flex items-center justify-between gap-5">
        <span className={`font-medium ${accentClass}`}>
          {label} <span className="text-slate-400 font-normal">(N={cell.n})</span>
        </span>
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span className="font-bold text-white">
            {mainVal !== null
              ? metricScale === 'persen'
                ? `${mainVal.toFixed(1)}%`
                : `${mainVal.toFixed(2)} / 5`
              : 'Belum ada'}
          </span>
          {deltaVal !== null && (
            <span
              className={`text-[10px] font-semibold ${
                deltaVal > 0
                  ? 'text-emerald-400'
                  : deltaVal < 0
                  ? 'text-rose-400'
                  : 'text-slate-400'
              }`}
            >
              ({formatDelta(deltaVal, metricScale)})
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl shadow-xl p-3.5 text-xs space-y-2 min-w-[260px]">
      <div className="border-b border-slate-700 pb-1.5">
        <div className="font-bold text-white">{d.kodeSiklus} · {d.semesterLabel}</div>
        <div className="text-[11px] text-slate-400 mt-0.5">{d.nama}</div>
      </div>
      <div className="space-y-1.5">
        {renderRow('Mahasiswa', 'Mahasiswa', 'text-emerald-300')}
        {renderRow('Dosen', 'Dosen', 'text-sky-300')}
        {renderRow('Tendik', 'Tendik', 'text-amber-300')}
        {renderRow('Prodi', 'Rata-rata Prodi', 'text-slate-300')}
      </div>
    </div>
  );
};

export const GpmfSurveiTrenChart: React.FC<GpmfSurveiTrenChartProps> = ({
  onOpenDetailSurvei
}) => {
  const { surveiKepuasanPeriods, surveiKepuasanSubmissions } = useApp();

  const [chartType, setChartType] = useState<TrendChartType>('line');
  const [metricScale, setMetricScale] = useState<MetricScale>('skor');
  const [selectedDimensi, setSelectedDimensi] = useState<'semua' | SurveiDimensiLayanan>('semua');
  const [visibleSeries, setVisibleSeries] = useState<Record<SeriesKey, boolean>>({
    Mahasiswa: true,
    Dosen: true,
    Tendik: true,
    Prodi: true
  });

  const toggleSeries = (key: SeriesKey) => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const anyActive = Object.values(next).some(Boolean);
      return anyActive ? next : prev;
    });
  };

  const extractScore = (s: SurveiKepuasanSubmission): number => {
    if (selectedDimensi === 'semua') {
      return s.skorRataRata > 0 ? s.skorRataRata : 0;
    }
    const normalized = normalizeDimensiRecord(s.skorPerDimensi as unknown as Record<string, number>);
    const dimScore = normalized[selectedDimensi];
    return typeof dimScore === 'number' && dimScore > 0 ? dimScore : 0;
  };

  const trendData = useMemo<TrendPeriodPoint[]>(() => {
    const sortedPeriods = [...surveiKepuasanPeriods].sort((a, b) =>
      (a.tanggalMulai || '').localeCompare(b.tanggalMulai || '')
    );

    const calcAvg = (subs: SurveiKepuasanSubmission[]): { skor: number | null; persen: number | null; n: number } => {
      const valid = subs.map(extractScore).filter((v) => v > 0);
      if (valid.length === 0) return { skor: null, persen: null, n: subs.length };
      const skor = Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 100) / 100;
      const persen = Math.round((skor / 5) * 1000) / 10;
      return { skor, persen, n: subs.length };
    };

    const points: TrendPeriodPoint[] = [];

    sortedPeriods.forEach((period, idx) => {
      const periodSubs = surveiKepuasanSubmissions.filter((s) => s.periodeId === period.id);
      const mhsSubs = periodSubs.filter((s) => (s.kelompokResponden || 'Mahasiswa') === 'Mahasiswa');
      const dosenSubs = periodSubs.filter((s) => s.kelompokResponden === 'Dosen');
      const tendikSubs = periodSubs.filter((s) => s.kelompokResponden === 'Tendik');

      const mhsStat = calcAvg(mhsSubs);
      const dosenStat = calcAvg(dosenSubs);
      const tendikStat = calcAvg(tendikSubs);
      const prodiStat = calcAvg(periodSubs);

      const prevPoint = idx > 0 ? points[idx - 1] : null;
      const calcDelta = (
        curr: { skor: number | null; persen: number | null },
        prevCell?: GroupTrendCell
      ) => {
        if (curr.skor === null || !prevCell || prevCell.skor === null) {
          return { deltaSkor: null, deltaPersen: null };
        }
        return {
          deltaSkor: Math.round((curr.skor - prevCell.skor) * 100) / 100,
          deltaPersen:
            curr.persen !== null && prevCell.persen !== null
              ? Math.round((curr.persen - prevCell.persen) * 10) / 10
              : null
        };
      };

      const mhsDelta = calcDelta(mhsStat, prevPoint?.meta.Mahasiswa);
      const dosenDelta = calcDelta(dosenStat, prevPoint?.meta.Dosen);
      const tendikDelta = calcDelta(tendikStat, prevPoint?.meta.Tendik);
      const prodiDelta = calcDelta(prodiStat, prevPoint?.meta.Prodi);

      const pickVal = (stat: { skor: number | null; persen: number | null }) =>
        metricScale === 'persen' ? stat.persen : stat.skor;

      points.push({
        periodeId: period.id,
        kodeSiklus: period.kodeSiklus,
        nama: period.nama,
        tahunAkademik: period.tahunAkademik,
        semesterLabel: `${period.semesterType} ${period.tahunAkademik}`,
        status: period.status,
        tanggalRange: `${period.tanggalMulai} s.d. ${period.tanggalSelesai}`,
        Mahasiswa: pickVal(mhsStat),
        Dosen: pickVal(dosenStat),
        Tendik: pickVal(tendikStat),
        Prodi: pickVal(prodiStat),
        meta: {
          Mahasiswa: { ...mhsStat, ...mhsDelta },
          Dosen: { ...dosenStat, ...dosenDelta },
          Tendik: { ...tendikStat, ...tendikDelta },
          Prodi: { ...prodiStat, ...prodiDelta }
        }
      });
    });

    return points;
  }, [surveiKepuasanPeriods, surveiKepuasanSubmissions, selectedDimensi, metricScale]);

  const seriesSummaries = useMemo(() => {
    return SERIES_CONFIG.map((cfg) => {
      const populated = trendData.filter((pt) => pt.meta[cfg.key].skor !== null);
      const latest = populated[populated.length - 1] || null;
      const first = populated[0] || null;
      const latestCell = latest ? latest.meta[cfg.key] : null;
      const firstCell = first ? first.meta[cfg.key] : null;
      const totalN = trendData.reduce((acc, pt) => acc + pt.meta[cfg.key].n, 0);

      let netDelta: number | null = null;
      if (latestCell && firstCell && populated.length >= 2) {
        if (metricScale === 'persen' && latestCell.persen !== null && firstCell.persen !== null) {
          netDelta = Math.round((latestCell.persen - firstCell.persen) * 10) / 10;
        } else if (latestCell.skor !== null && firstCell.skor !== null) {
          netDelta = Math.round((latestCell.skor - firstCell.skor) * 100) / 100;
        }
      }

      const latestVal = latestCell
        ? metricScale === 'persen'
          ? latestCell.persen
          : latestCell.skor
        : null;

      return {
        ...cfg,
        latestVal,
        latestSkor: latestCell?.skor ?? null,
        latestPeriodCode: latest?.kodeSiklus ?? '—',
        netDelta,
        totalN,
        kategori:
          latestCell?.skor && latestCell.skor > 0
            ? getKategoriInterpretasiInternal(latestCell.skor)
            : 'Belum ada data'
      };
    });
  }, [trendData, metricScale]);

  const hasAnyTrendData = trendData.some(
    (pt) => pt.Mahasiswa !== null || pt.Dosen !== null || pt.Tendik !== null
  );

  return (
    <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
      {/* Header & Interactive Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Analisis Tren Longitudinal Mutu Pelayanan</span>
            <span aria-hidden="true">·</span>
            <span>{surveiKepuasanPeriods.length} Periode Evaluasi</span>
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            Tren Hasil Survei Kepuasan Mahasiswa, Dosen, &amp; Tenaga Kependidikan
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Perkembangan indeks kepuasan layanan akademik antarperiode untuk pengendalian mutu PPEPP dan evaluasi efektivitas RTL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={selectedDimensi}
            onChange={(e) =>
              setSelectedDimensi(e.target.value as 'semua' | SurveiDimensiLayanan)
            }
            aria-label="Filter dimensi survei untuk tren"
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            <option value="semua">Semua Dimensi (Keseluruhan)</option>
            {SURVEI_DIMENSI_META.map((dim) => (
              <option key={dim.kode} value={dim.dimensi}>
                {dim.kode} · {dim.shortLabel}
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setChartType('line')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                chartType === 'line'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Grafik Garis
            </button>
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                chartType === 'area'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Grafik Area
            </button>
          </div>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setMetricScale('skor')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                metricScale === 'skor'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Skor 1–5
            </button>
            <button
              type="button"
              onClick={() => setMetricScale('persen')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                metricScale === 'persen'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Indeks %
            </button>
          </div>

          {onOpenDetailSurvei && (
            <button
              type="button"
              onClick={onOpenDetailSurvei}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Kelola Survei &amp; RTL</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Series KPI Strip (Fluid Auto-Fit Hairline Grid, Clickable to Toggle Series) */}
      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr))] gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {seriesSummaries.map((item) => {
          const isActive = visibleSeries[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => toggleSeries(item.key)}
              aria-pressed={isActive}
              className={`min-w-0 p-3.5 text-left transition cursor-pointer bg-slate-50/90 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800/90 ${
                !isActive ? 'opacity-45' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 min-w-0 truncate">
                  <span
                    className="w-3.5 h-0.5 inline-block shrink-0"
                    style={{
                      backgroundColor: item.color,
                      borderBottom: item.dashed ? '2px dashed #64748b' : undefined
                    }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                  N={item.totalN}
                </span>
              </div>

              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {formatValue(item.latestVal, metricScale)}
                </span>
                {item.netDelta !== null && (
                  <span
                    className={`text-[11px] font-mono font-semibold tabular-nums truncate ${
                      item.netDelta > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : item.netDelta < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500'
                    }`}
                  >
                    {formatDelta(item.netDelta, metricScale)} ({item.latestPeriodCode})
                  </span>
                )}
              </div>

              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {item.kategori} · {isActive ? 'Tampil di grafik' : 'Disembunyikan'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Recharts Trend Chart */}
      {!hasAnyTrendData ? (
        <div className="py-12 px-6 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 space-y-2">
          <TrendingUp className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Belum Ada Data Tren Survei Kepuasan
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Data tren antarperiode akan tampil otomatis setelah responden Mahasiswa, Dosen, atau Tendik mengisi survei pelayanan akademik.
          </p>
        </div>
      ) : (
        <div className="h-72 sm:h-80 min-w-0 pt-1">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart
                data={trendData}
                margin={{ top: 18, right: 20, left: -8, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="gradMhs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradDosen" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="gradTendik" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d97706" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#d97706" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="kodeSiklus"
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                  padding={{ left: 16, right: 16 }}
                />
                <YAxis
                  domain={metricScale === 'persen' ? [50, 100] : [2.5, 5]}
                  ticks={
                    metricScale === 'persen'
                      ? [50, 62.5, 75, 87.5, 100]
                      : [2.5, 3.0, 3.5, 3.75, 4.0, 4.5, 5.0]
                  }
                  tickFormatter={(v) => (metricScale === 'persen' ? `${v}%` : `${Number(v).toFixed(2)}`)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <ReferenceLine
                  y={metricScale === 'persen' ? 75 : 3.75}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value:
                      metricScale === 'persen'
                        ? 'Target SPMI (75%)'
                        : 'Target SPMI (3.75)',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                />
                <Tooltip
                  content={
                    <TrenCustomTooltip
                      metricScale={metricScale}
                      visibleSeries={visibleSeries}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />

                {visibleSeries.Mahasiswa && (
                  <Area
                    type="monotone"
                    dataKey="Mahasiswa"
                    name="Mahasiswa"
                    stroke="#059669"
                    strokeWidth={2.5}
                    fill="url(#gradMhs)"
                    connectNulls
                    dot={{ r: 4, fill: '#059669', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6 }}
                  />
                )}
                {visibleSeries.Dosen && (
                  <Area
                    type="monotone"
                    dataKey="Dosen"
                    name="Dosen"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    fill="url(#gradDosen)"
                    connectNulls
                    dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6 }}
                  />
                )}
                {visibleSeries.Tendik && (
                  <Area
                    type="monotone"
                    dataKey="Tendik"
                    name="Tendik"
                    stroke="#d97706"
                    strokeWidth={2.5}
                    fill="url(#gradTendik)"
                    connectNulls
                    dot={{ r: 4, fill: '#d97706', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6 }}
                  />
                )}
                {visibleSeries.Prodi && (
                  <Area
                    type="monotone"
                    dataKey="Prodi"
                    name="Rata-rata Prodi"
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    fill="transparent"
                    connectNulls
                    dot={{ r: 3, fill: '#64748b' }}
                    activeDot={{ r: 5 }}
                  />
                )}
              </AreaChart>
            ) : (
              <LineChart
                data={trendData}
                margin={{ top: 18, right: 20, left: -8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="kodeSiklus"
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                  padding={{ left: 16, right: 16 }}
                />
                <YAxis
                  domain={metricScale === 'persen' ? [50, 100] : [2.5, 5]}
                  ticks={
                    metricScale === 'persen'
                      ? [50, 62.5, 75, 87.5, 100]
                      : [2.5, 3.0, 3.5, 3.75, 4.0, 4.5, 5.0]
                  }
                  tickFormatter={(v) => (metricScale === 'persen' ? `${v}%` : `${Number(v).toFixed(2)}`)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <ReferenceLine
                  y={metricScale === 'persen' ? 75 : 3.75}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value:
                      metricScale === 'persen'
                        ? 'Target SPMI (75%)'
                        : 'Target SPMI (3.75)',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                />
                <Tooltip
                  content={
                    <TrenCustomTooltip
                      metricScale={metricScale}
                      visibleSeries={visibleSeries}
                    />
                  }
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />

                {visibleSeries.Mahasiswa && (
                  <Line
                    type="monotone"
                    dataKey="Mahasiswa"
                    name="Mahasiswa"
                    stroke="#059669"
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 4.5, fill: '#059669', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6.5 }}
                  />
                )}
                {visibleSeries.Dosen && (
                  <Line
                    type="monotone"
                    dataKey="Dosen"
                    name="Dosen"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 4.5, fill: '#0284c7', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6.5 }}
                  />
                )}
                {visibleSeries.Tendik && (
                  <Line
                    type="monotone"
                    dataKey="Tendik"
                    name="Tendik"
                    stroke="#d97706"
                    strokeWidth={2.5}
                    connectNulls
                    dot={{ r: 4.5, fill: '#d97706', strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6.5 }}
                  />
                )}
                {visibleSeries.Prodi && (
                  <Line
                    type="monotone"
                    dataKey="Prodi"
                    name="Rata-rata Prodi"
                    stroke="#64748b"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    connectNulls
                    dot={{ r: 3.5, fill: '#64748b' }}
                    activeDot={{ r: 5.5 }}
                  />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Chronological Trend Matrix Table */}
      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              <th className="py-2.5 px-3.5">Periode Survei</th>
              <th className="py-2.5 px-3 text-right">Mahasiswa</th>
              <th className="py-2.5 px-3 text-right">Dosen</th>
              <th className="py-2.5 px-3 text-right">Tendik</th>
              <th className="py-2.5 px-3 text-right">Rata-rata Prodi</th>
              <th className="py-2.5 px-3.5 text-right">Δ Periode</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {trendData.map((row) => {
              const deltaProdi =
                metricScale === 'persen'
                  ? row.meta.Prodi.deltaPersen
                  : row.meta.Prodi.deltaSkor;

              return (
                <tr
                  key={row.periodeId}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2.5 px-3.5">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {row.kodeSiklus} · {row.semesterLabel}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.status} · {row.tanggalRange}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-100">
                    <span className="font-semibold">{formatValue(row.Mahasiswa, metricScale)}</span>
                    <span className="text-[11px] text-slate-400 ml-1">(N={row.meta.Mahasiswa.n})</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-100">
                    <span className="font-semibold">{formatValue(row.Dosen, metricScale)}</span>
                    <span className="text-[11px] text-slate-400 ml-1">(N={row.meta.Dosen.n})</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-100">
                    <span className="font-semibold">{formatValue(row.Tendik, metricScale)}</span>
                    <span className="text-[11px] text-slate-400 ml-1">(N={row.meta.Tendik.n})</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    {formatValue(row.Prodi, metricScale)}
                  </td>
                  <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold">
                    <span
                      className={
                        deltaProdi === null
                          ? 'text-slate-400'
                          : deltaProdi > 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : deltaProdi < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-500'
                      }
                    >
                      {formatDelta(deltaProdi, metricScale)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Methodological Footnote */}
      <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong>Catatan Pembacaan Tren:</strong> Klik kartu kelompok responden di atas untuk menampilkan atau menyembunyikan garis seri pada grafik. Opsi <strong>TB</strong> tidak diikutkan ke dalam pembagi rata-rata, dan garis target <span className="font-mono">3.75 (75%)</span> merupakan ambang internal SPMI Program Studi.
        </div>
      </div>
    </section>
  );
};
