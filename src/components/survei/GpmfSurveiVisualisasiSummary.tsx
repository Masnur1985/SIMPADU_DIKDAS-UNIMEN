import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import { BarChart3, ArrowRight, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SURVEI_DIMENSI_META,
  getKategoriInterpretasiInternal,
  normalizeDimensiRecord
} from '../../data/surveiKepuasanSeed';
import { SurveiExportCenterBar } from './SurveiExportCenterBar';

export interface GpmfSurveiVisualisasiSummaryProps {
  onOpenDetailSurvei?: () => void;
}

type ChartViewMode = 'dimensi-kelompok' | 'lintas-instrumen';
type MetricScale = 'skor' | 'persen';

interface DimensiKelompokDatum {
  kode: string;
  shortLabel: string;
  dimensi: string;
  Mahasiswa: number;
  Dosen: number;
  Tendik: number;
  nMahasiswa: number;
  nDosen: number;
  nTendik: number;
}

interface LintasInstrumenDatum {
  kelompok: 'Mahasiswa' | 'Dosen' | 'Tendik';
  Pelayanan: number;
  Visi: number;
  EDOM: number;
  nPelayanan: number;
  nVisi: number;
  nEdom: number;
}

const DimensiTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: DimensiKelompokDatum }>;
  metricScale: MetricScale;
}> = ({ active, payload, metricScale }) => {
  if (!active || !payload || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  const fmt = (val: number) =>
    val <= 0 ? '—' : metricScale === 'persen' ? `${val.toFixed(1)}%` : `${val.toFixed(2)} / 5.00`;

  return (
    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl shadow-xl p-3 text-xs space-y-1.5 min-w-[210px]">
      <div className="font-bold text-white border-b border-slate-700 pb-1">
        {d.kode} · {d.dimensi}
      </div>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-300 font-medium">Mahasiswa (N={d.nMahasiswa})</span>
          <span className="font-mono font-bold text-white">{fmt(d.Mahasiswa)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-300 font-medium">Dosen (N={d.nDosen})</span>
          <span className="font-mono font-bold text-white">{fmt(d.Dosen)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-teal-300 font-medium">Tendik (N={d.nTendik})</span>
          <span className="font-mono font-bold text-white">{fmt(d.Tendik)}</span>
        </div>
      </div>
    </div>
  );
};

const LintasTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: LintasInstrumenDatum }>;
  metricScale: MetricScale;
}> = ({ active, payload, metricScale }) => {
  if (!active || !payload || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  const fmt = (val: number) =>
    val <= 0 ? '—' : metricScale === 'persen' ? `${val.toFixed(1)}%` : `${val.toFixed(2)} / 5.00`;

  return (
    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl shadow-xl p-3 text-xs space-y-1.5 min-w-[215px]">
      <div className="font-bold text-white border-b border-slate-700 pb-1">
        Kelompok Responden: {d.kelompok}
      </div>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-emerald-300 font-medium">Pelayanan (N={d.nPelayanan})</span>
          <span className="font-mono font-bold text-white">{fmt(d.Pelayanan)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-teal-300 font-medium">Visi Keilmuan (N={d.nVisi})</span>
          <span className="font-mono font-bold text-white">{fmt(d.Visi)}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sky-300 font-medium">
            EDOM {d.kelompok === 'Mahasiswa' ? `(N=${d.nEdom})` : '(Khusus Mhs)'}
          </span>
          <span className="font-mono font-bold text-white">{fmt(d.EDOM)}</span>
        </div>
      </div>
    </div>
  );
};

export const GpmfSurveiVisualisasiSummary: React.FC<GpmfSurveiVisualisasiSummaryProps> = ({
  onOpenDetailSurvei
}) => {
  const {
    surveiKepuasanPeriods,
    surveiKepuasanSubmissions,
    surveiVisiSubmissions,
    edomSubmissions
  } = useApp();

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('semua');
  const [chartView, setChartView] = useState<ChartViewMode>('dimensi-kelompok');
  const [metricScale, setMetricScale] = useState<MetricScale>('skor');

  const scopedPelayananSubs = useMemo(() => {
    if (selectedPeriodId === 'semua') return surveiKepuasanSubmissions;
    return surveiKepuasanSubmissions.filter((s) => s.periodeId === selectedPeriodId);
  }, [surveiKepuasanSubmissions, selectedPeriodId]);

  const groupCards = useMemo(() => {
    const groups: Array<{
      key: 'Mahasiswa' | 'Dosen' | 'Tendik';
      label: string;
      visiKey: 'Mahasiswa' | 'Dosen' | 'Tenaga Kependidikan';
    }> = [
      { key: 'Mahasiswa', label: 'Mahasiswa S2', visiKey: 'Mahasiswa' },
      { key: 'Dosen', label: 'Dosen DTPS', visiKey: 'Dosen' },
      { key: 'Tendik', label: 'Tenaga Kependidikan', visiKey: 'Tenaga Kependidikan' }
    ];

    const edomValid = edomSubmissions.filter((s) => s.skorTotal > 0);
    const edomAvg =
      edomValid.length > 0
        ? Math.round((edomValid.reduce((a, b) => a + b.skorTotal, 0) / edomValid.length) * 100) /
          100
        : 0;

    return groups.map((g) => {
      const pelSubs = scopedPelayananSubs.filter(
        (s) => (s.kelompokResponden || 'Mahasiswa') === g.key
      );
      const pelValid = pelSubs.filter((s) => s.skorRataRata > 0);
      const pelAvg =
        pelValid.length > 0
          ? Math.round(
              (pelValid.reduce((a, b) => a + b.skorRataRata, 0) / pelValid.length) * 100
            ) / 100
          : 0;
      const pelPersen = Math.round((pelAvg / 5) * 1000) / 10;
      const pelTbTotal = pelSubs.reduce((acc, s) => acc + (s.tbCountTotal ?? 0), 0);

      const visiSubs = surveiVisiSubmissions.filter((s) => s.kelompokStakeholder === g.visiKey);
      const visiValid = visiSubs.filter((s) => s.skorRataRata > 0);
      const visiAvg =
        visiValid.length > 0
          ? Math.round(
              (visiValid.reduce((a, b) => a + b.skorRataRata, 0) / visiValid.length) * 100
            ) / 100
          : 0;
      const visiLvl23Count = visiSubs.filter((s) => s.codingLevel >= 2).length;
      const visiLvl23Pct =
        visiSubs.length > 0 ? Math.round((visiLvl23Count / visiSubs.length) * 1000) / 10 : 0;

      return {
        key: g.key,
        label: g.label,
        pelCount: pelSubs.length,
        pelAvg,
        pelPersen,
        pelTbTotal,
        pelKategori: pelAvg > 0 ? getKategoriInterpretasiInternal(pelAvg) : 'Belum Ada Data',
        visiCount: visiSubs.length,
        visiAvg,
        visiLvl23Pct,
        edomCount: g.key === 'Mahasiswa' ? edomSubmissions.length : 0,
        edomAvg: g.key === 'Mahasiswa' ? edomAvg : 0
      };
    });
  }, [scopedPelayananSubs, surveiVisiSubmissions, edomSubmissions]);

  const dimensiKelompokChartData = useMemo<DimensiKelompokDatum[]>(() => {
    const calcGroupDim = (
      kel: 'Mahasiswa' | 'Dosen' | 'Tendik',
      dimensi: string
    ): { skor: number; persen: number; n: number } => {
      const vals = scopedPelayananSubs
        .filter((s) => (s.kelompokResponden || 'Mahasiswa') === kel)
        .map((s) => normalizeDimensiRecord(s.skorPerDimensi as unknown as Record<string, number>)[dimensi as keyof ReturnType<typeof normalizeDimensiRecord>])
        .filter((v) => typeof v === 'number' && v > 0);
      if (vals.length === 0) return { skor: 0, persen: 0, n: 0 };
      const skor = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) / 100;
      const persen = Math.round((skor / 5) * 1000) / 10;
      return { skor, persen, n: vals.length };
    };

    return SURVEI_DIMENSI_META.map((m) => {
      const mhs = calcGroupDim('Mahasiswa', m.dimensi);
      const dos = calcGroupDim('Dosen', m.dimensi);
      const tdk = calcGroupDim('Tendik', m.dimensi);

      return {
        kode: m.kode,
        shortLabel: m.shortLabel,
        dimensi: m.dimensi,
        Mahasiswa: metricScale === 'persen' ? mhs.persen : mhs.skor,
        Dosen: metricScale === 'persen' ? dos.persen : dos.skor,
        Tendik: metricScale === 'persen' ? tdk.persen : tdk.skor,
        nMahasiswa: mhs.n,
        nDosen: dos.n,
        nTendik: tdk.n
      };
    });
  }, [scopedPelayananSubs, metricScale]);

  const lintasInstrumenChartData = useMemo<LintasInstrumenDatum[]>(() => {
    const toMetric = (skor: number) =>
      skor <= 0 ? 0 : metricScale === 'persen' ? Math.round((skor / 5) * 1000) / 10 : skor;

    return groupCards.map((c) => ({
      kelompok: c.key,
      Pelayanan: toMetric(c.pelAvg),
      Visi: toMetric(c.visiAvg),
      EDOM: toMetric(c.edomAvg),
      nPelayanan: c.pelCount,
      nVisi: c.visiCount,
      nEdom: c.edomCount
    }));
  }, [groupCards, metricScale]);

  return (
    <div className="space-y-4">
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        {/* Header & Filter Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <BarChart3 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Visualisasi Ringkasan Survei Kepuasan &amp; Pemahaman Mutu</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
              Ringkasan Hasil Survei Mahasiswa, Dosen, &amp; Tenaga Kependidikan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Komparasi capaian kepuasan pelayanan akademik (6 dimensi, 23 butir), pemahaman visi keilmuan, dan EDOM mahasiswa secara real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedPeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              aria-label="Pilih periode survei pelayanan"
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="semua">Semua Periode ({surveiKepuasanPeriods.length})</option>
              {surveiKepuasanPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.kodeSiklus} · {p.tahunAkademik}
                </option>
              ))}
            </select>

            <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setChartView('dimensi-kelompok')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  chartView === 'dimensi-kelompok'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                6 Dimensi Layanan
              </button>
              <button
                type="button"
                onClick={() => setChartView('lintas-instrumen')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  chartView === 'lintas-instrumen'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Lintas Instrumen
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
                Persen %
              </button>
            </div>

            {onOpenDetailSurvei && (
              <button
                type="button"
                onClick={onOpenDetailSurvei}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Detail &amp; RTL</span>
                <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
              </button>
            )}
          </div>
        </div>

        {/* 3 Stakeholder Group Summary Cards (Fluid Auto-Fit Grid) */}
        <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-4">
          {groupCards.map((card) => (
            <div
              key={card.key}
              className="min-w-0 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {card.label}
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums font-mono shrink-0">
                  N={card.pelCount + card.visiCount} resp.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pelayanan Akademik
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                    {card.pelAvg > 0 ? card.pelAvg.toFixed(2) : '—'}
                    {card.pelAvg > 0 && (
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
                        ({card.pelPersen}%)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                    {card.pelKategori} · N={card.pelCount}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pemahaman Visi Prodi
                  </div>
                  <div className="text-lg font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
                    {card.visiAvg > 0 ? card.visiAvg.toFixed(2) : '—'}
                    {card.visiCount > 0 && (
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
                        (Lv.2–3: {card.visiLvl23Pct}%)
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-teal-700 dark:text-teal-400 font-medium tabular-nums">
                    17 Butir · N={card.visiCount}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                <span>
                  {card.key === 'Mahasiswa'
                    ? `EDOM Dosen (21 Butir): ${card.edomAvg.toFixed(2)} / 5.00 (N=${card.edomCount})`
                    : 'EDOM: Instrumen evaluasi khusus Mahasiswa'}
                </span>
                {card.pelTbTotal > 0 && (
                  <span className="font-mono text-slate-500">TB={card.pelTbTotal}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Recharts Grouped BarChart */}
        <div className="h-80 pt-1">
          <ResponsiveContainer width="100%" height="100%">
            {chartView === 'dimensi-kelompok' ? (
              <BarChart
                data={dimensiKelompokChartData}
                margin={{ top: 18, right: 16, left: -10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                  interval={0}
                />
                <YAxis
                  domain={metricScale === 'persen' ? [0, 100] : [0, 5]}
                  ticks={metricScale === 'persen' ? [0, 25, 50, 75, 100] : [0, 1, 2, 3, 4, 5]}
                  tickFormatter={(v) => (metricScale === 'persen' ? `${v}%` : `${v}`)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <ReferenceLine
                  y={metricScale === 'persen' ? 75 : 3.75}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value:
                      metricScale === 'persen'
                        ? 'Target Internal (75%)'
                        : 'Target Internal (3.75)',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                />
                <Tooltip content={<DimensiTooltip metricScale={metricScale} />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar
                  dataKey="Mahasiswa"
                  name="Mahasiswa"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="Dosen"
                  name="Dosen"
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  dataKey="Tendik"
                  name="Tendik"
                  fill="#0f766e"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            ) : (
              <BarChart
                data={lintasInstrumenChartData}
                margin={{ top: 18, right: 16, left: -10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="kelompok"
                  tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
                  interval={0}
                />
                <YAxis
                  domain={metricScale === 'persen' ? [0, 100] : [0, 5]}
                  ticks={metricScale === 'persen' ? [0, 25, 50, 75, 100] : [0, 1, 2, 3, 4, 5]}
                  tickFormatter={(v) => (metricScale === 'persen' ? `${v}%` : `${v}`)}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <ReferenceLine
                  y={metricScale === 'persen' ? 75 : 3.75}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value:
                      metricScale === 'persen'
                        ? 'Target Internal (75%)'
                        : 'Target Internal (3.75)',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                />
                <Tooltip content={<LintasTooltip metricScale={metricScale} />} />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar
                  dataKey="Pelayanan"
                  name="Pelayanan Akademik (23 Butir)"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="Visi"
                  name="Pemahaman Visi Keilmuan (17 Butir)"
                  fill="#0f766e"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="EDOM"
                  name="EDOM Dosen (21 Butir · Mahasiswa)"
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Methodological Note */}
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <strong>Catatan Metodologis:</strong> Opsi <strong>TB (Tidak Berkenaan)</strong> dikecualikan dari pembagi rata-rata. Kategori interpretasi skor <span className="font-mono">1,00–5,00</span> merupakan kategori internal SPMI Prodi, bukan ambang resmi LAMDIK.
          </div>
        </div>
      </section>

      {/* Integrated Export Center for GPMF */}
      <SurveiExportCenterBar role="gpmf" />
    </div>
  );
};
