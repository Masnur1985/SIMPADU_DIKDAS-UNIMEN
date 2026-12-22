import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LabelList,
  ReferenceLine
} from 'recharts';
import {
  Plus,
  Bell,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  Clock,
  Lock,
  Unlock,
  MessageSquare,
  Search,
  X,
  ClipboardCheck,
  Compass,
  ShieldCheck,
  Info,
  Users,
  Layers
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  KELOMPOK_RESPONDEN_PELAYANAN,
  LAYANAN_AKADEMIK_OPTIONS,
  SURVEI_DIMENSI_META,
  SURVEI_KEPUASAN_QUESTIONS,
  getKategoriInterpretasiInternal,
  normalizeDimensiRecord
} from '../../data/surveiKepuasanSeed';
import {
  KelompokRespondenPelayanan,
  StatusTindakLanjutSurvei,
  SurveiKepuasanSubmission
} from '../../types/surveiKepuasan';
import {
  exportSurveiKepuasanCsv,
  printLaporanSurveiKepuasanPdf
} from '../../utils/export';
import { SurveiVisiKeilmuanView } from './SurveiVisiKeilmuanView';
import { PanduanPpeppRtlView } from './PanduanPpeppRtlView';
import { SurveiExportCenterBar } from './SurveiExportCenterBar';

type ModuleTab = 'pelayanan' | 'visi' | 'ppepp-rtl';
type MetricMode = 'persen' | 'skor';
type SecondaryChartMode = 'periode' | 'angkatan';

export interface KaprodiSurveiKepuasanViewProps {
  initialModule?: ModuleTab;
  role?: 'kaprodi' | 'gpmf';
}

interface DimensionBarDatum {
  kode: string;
  dimensi: string;
  shortLabel: string;
  deskripsi: string;
  jumlahButir: number;
  skor: number;
  persen: number;
  targetPersen: number;
  gapPersen: number;
  respondenValid: number;
  kategoriSpmi: string;
  harapanAvg: number | null;
  gapKinerjaHarapan: number | null;
  gapRespondenCount: number;
}

const getScoreBarColor = (persen: number): string => {
  if (persen === 0) return '#cbd5e1';
  if (persen >= 84.2) return '#059669'; // >= 4.21 (Sangat Baik)
  if (persen >= 68.2) return '#0d9488'; // >= 3.41 (Baik)
  if (persen >= 52.2) return '#d97706'; // >= 2.61 (Cukup)
  return '#e11d48';
};

const DimensionChartTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: DimensionBarDatum }>;
}> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl shadow-xl p-3.5 text-xs max-w-xs space-y-1.5">
      <div className="font-bold text-white">
        {d.dimensi} ({d.jumlahButir} Butir)
      </div>
      <div className="text-[11px] text-slate-400 leading-snug">{d.deskripsi}</div>
      <div className="pt-1.5 border-t border-slate-700/80 space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-300">Capaian (TB dikecualikan)</span>
          <span className="font-mono font-bold text-emerald-400">{d.persen}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-300">Rerata Kinerja (1–5)</span>
          <span className="font-mono font-semibold text-white">
            {d.skor.toFixed(2)} ({d.kategoriSpmi})
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-300">Responden Valid Dimensi</span>
          <span className="font-mono text-slate-200">{d.respondenValid} resp.</span>
        </div>
        {d.gapKinerjaHarapan !== null && d.harapanAvg !== null && (
          <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
            <span className="text-slate-300">Gap Harapan (K − H)</span>
            <span
              className={`font-mono font-semibold ${
                d.gapKinerjaHarapan >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {d.gapKinerjaHarapan >= 0 ? `+${d.gapKinerjaHarapan.toFixed(2)}` : d.gapKinerjaHarapan.toFixed(2)} (H: {d.harapanAvg.toFixed(2)})
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const KaprodiSurveiKepuasanView: React.FC<KaprodiSurveiKepuasanViewProps> = ({
  initialModule = 'pelayanan',
  role = 'kaprodi'
}) => {
  const {
    surveiKepuasanPeriods,
    surveiKepuasanSubmissions,
    activeSurveiPeriodId,
    surveiVisiSubmissions,
    surveiRtlList,
    angkatanList,
    mahasiswaList,
    createSurveiPeriod,
    toggleSurveiPeriodStatus,
    broadcastSurveiReminder,
    updateSurveiTindakLanjut
  } = useApp();

  const [activeModule, setActiveModule] = useState<ModuleTab>(initialModule);
  useEffect(() => {
    setActiveModule(initialModule);
  }, [initialModule]);

  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    activeSurveiPeriodId || surveiKepuasanPeriods[0]?.id || 'semua'
  );
  const [selectedAngkatan, setSelectedAngkatan] = useState<string>('semua');
  const [selectedKelompok, setSelectedKelompok] = useState<'semua' | KelompokRespondenPelayanan>('semua');
  const [metricMode, setMetricMode] = useState<MetricMode>('persen');
  const [secondaryChartMode, setSecondaryChartMode] = useState<SecondaryChartMode>('periode');
  const [statusFilter, setStatusFilter] = useState<'semua' | StatusTindakLanjutSurvei>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal: Buat Periode Survei Baru
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [newNama, setNewNama] = useState('Survei Pelayanan Akademik Semester Genap 2026/2027 (LAMDIK)');
  const [newKode, setNewKode] = useState('SKM-2026-2');
  const [newTahunAkademik, setNewTahunAkademik] = useState('2026/2027');
  const [newSemesterType, setNewSemesterType] = useState<'Ganjil' | 'Genap' | 'Tengah Semester'>('Genap');
  const [newTanggalMulai, setNewTanggalMulai] = useState('2027-04-01');
  const [newTanggalSelesai, setNewTanggalSelesai] = useState('2027-05-15');
  const [newTarget, setNewTarget] = useState(65);
  const [newKeterangan, setNewKeterangan] = useState(
    'Pengukuran berkala mutu pelayanan akademik 6 dimensi (23 butir) lintas Mahasiswa, Dosen, Tendik, dan Alumni.'
  );

  // Modal: Tindak Lanjut RTM
  const [editingSub, setEditingSub] = useState<SurveiKepuasanSubmission | null>(null);
  const [modalStatusRtm, setModalStatusRtm] =
    useState<StatusTindakLanjutSurvei>('Selesai Ditindaklanjuti');
  const [modalCatatanRtm, setModalCatatanRtm] = useState('');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const activePeriodObj = useMemo(() => {
    if (selectedPeriodId === 'semua') return null;
    return (
      surveiKepuasanPeriods.find((p) => p.id === selectedPeriodId) ||
      surveiKepuasanPeriods[0] ||
      null
    );
  }, [surveiKepuasanPeriods, selectedPeriodId]);

  const periodLabel = activePeriodObj ? activePeriodObj.nama : 'Semua Periode Berkala';
  const scopeLabel = useMemo(() => {
    const parts: string[] = [];
    parts.push(selectedKelompok === 'semua' ? 'Semua Kelompok' : selectedKelompok);
    parts.push(selectedAngkatan === 'semua' ? 'Semua Angkatan' : `Angkatan ${selectedAngkatan}`);
    return parts.join(' · ');
  }, [selectedKelompok, selectedAngkatan]);

  // Filtered submissions based on Period, Angkatan & Kelompok Responden
  const scopedSubmissions = useMemo(() => {
    return surveiKepuasanSubmissions.filter((s) => {
      if (selectedPeriodId !== 'semua' && s.periodeId !== selectedPeriodId) return false;
      if (selectedAngkatan !== 'semua' && s.angkatan !== selectedAngkatan) return false;
      const kel = s.kelompokResponden || 'Mahasiswa';
      if (selectedKelompok !== 'semua' && kel !== selectedKelompok) return false;
      return true;
    });
  }, [surveiKepuasanSubmissions, selectedPeriodId, selectedAngkatan, selectedKelompok]);

  // Dimension Bar Chart Data & Gap Harapan (using normalizeDimensiRecord & TB-safe averaging)
  const dimensionChartData = useMemo<DimensionBarDatum[]>(() => {
    return SURVEI_DIMENSI_META.map((meta) => {
      let sumSkor = 0;
      let validDimCount = 0;
      let sumHarapan = 0;
      let sumGap = 0;
      let gapCount = 0;

      scopedSubmissions.forEach((s) => {
        const normSkor = normalizeDimensiRecord(s.skorPerDimensi as unknown as Record<string, number>);
        const val = normSkor[meta.dimensi] ?? 0;
        if (val > 0) {
          sumSkor += val;
          validDimCount += 1;
        }
        if (s.includeHarapan && s.harapanPerDimensi && s.gapPerDimensi) {
          const normHarapan = normalizeDimensiRecord(s.harapanPerDimensi as unknown as Record<string, number>);
          const normGap = normalizeDimensiRecord(s.gapPerDimensi as unknown as Record<string, number>);
          const hVal = normHarapan[meta.dimensi] ?? 0;
          if (hVal > 0 && val > 0) {
            sumHarapan += hVal;
            sumGap += normGap[meta.dimensi] ?? (val - hVal);
            gapCount += 1;
          }
        }
      });

      const avgSkor =
        validDimCount > 0 ? Math.round((sumSkor / validDimCount) * 100) / 100 : 0;
      const persen = Math.round((avgSkor / 5) * 1000) / 10;
      const gapPersen = Math.round((persen - meta.targetPersen) * 10) / 10;
      const harapanAvg =
        gapCount > 0 ? Math.round((sumHarapan / gapCount) * 100) / 100 : null;
      const gapKinerjaHarapan =
        gapCount > 0 ? Math.round((sumGap / gapCount) * 100) / 100 : null;

      return {
        kode: meta.kode,
        dimensi: meta.dimensi,
        shortLabel: meta.shortLabel,
        deskripsi: meta.deskripsi,
        jumlahButir: meta.jumlahButir,
        skor: avgSkor,
        persen,
        targetPersen: meta.targetPersen,
        gapPersen,
        respondenValid: validDimCount,
        kategoriSpmi: avgSkor > 0 ? getKategoriInterpretasiInternal(avgSkor) : '-',
        harapanAvg,
        gapKinerjaHarapan,
        gapRespondenCount: gapCount
      };
    });
  }, [scopedSubmissions]);

  // Summary KPIs
  const summaryStats = useMemo(() => {
    const validSubs = scopedSubmissions.filter((s) => s.skorRataRata > 0);
    const nAll = scopedSubmissions.length;
    const nValid = validSubs.length;
    const avgSkor =
      nValid > 0
        ? Math.round(
            (validSubs.reduce((acc, s) => acc + s.skorRataRata, 0) / nValid) * 100
          ) / 100
        : 0;
    const avgPersen = Math.round((avgSkor / 5) * 1000) / 10;

    const targetResponden =
      selectedAngkatan !== 'semua'
        ? Math.max(1, mahasiswaList.filter((m) => m.angkatan === selectedAngkatan).length)
        : activePeriodObj?.targetResponden || Math.max(1, mahasiswaList.length);
    const partisipasiPersen = Math.min(
      100,
      Math.round((nAll / Math.max(1, targetResponden)) * 1000) / 10
    );

    const activeDims = dimensionChartData.filter((d) => d.respondenValid > 0);
    const sortedDim = [...activeDims].sort((a, b) => b.persen - a.persen);
    const topDim = sortedDim[0];
    const lowestDim = sortedDim[sortedDim.length - 1];

    const pendingRtmCount = scopedSubmissions.filter(
      (s) => s.statusTindakLanjut !== 'Selesai Ditindaklanjuti'
    ).length;

    const totalTbCount = scopedSubmissions.reduce(
      (acc, s) => acc + (s.tbCountTotal ?? 0),
      0
    );

    const harapanSubsCount = scopedSubmissions.filter((s) => s.includeHarapan).length;

    return {
      n: nAll,
      nValid,
      avgSkor,
      avgPersen,
      kategoriSpmi: avgSkor > 0 ? getKategoriInterpretasiInternal(avgSkor) : '-',
      targetResponden,
      partisipasiPersen,
      topDim,
      lowestDim,
      pendingRtmCount,
      totalTbCount,
      harapanSubsCount
    };
  }, [scopedSubmissions, dimensionChartData, activePeriodObj, selectedAngkatan, mahasiswaList]);

  // Breakdown by Kelompok Responden & Layanan Digunakan
  const participationBreakdown = useMemo(() => {
    const kelompokCounts: Record<KelompokRespondenPelayanan, number> = {
      Mahasiswa: 0,
      Dosen: 0,
      Tendik: 0,
      Alumni: 0
    };
    const layananCounts: Record<string, number> = {};
    LAYANAN_AKADEMIK_OPTIONS.forEach((l) => {
      layananCounts[l] = 0;
    });

    scopedSubmissions.forEach((s) => {
      const kel = s.kelompokResponden || 'Mahasiswa';
      kelompokCounts[kel] = (kelompokCounts[kel] || 0) + 1;
      (s.layananDigunakan || []).forEach((lay) => {
        layananCounts[lay] = (layananCounts[lay] || 0) + 1;
      });
    });

    return { kelompokCounts, layananCounts };
  }, [scopedSubmissions]);

  // Secondary Bar Chart Data: Period Trend vs Cohort Comparison
  const periodTrendData = useMemo(() => {
    return [...surveiKepuasanPeriods].reverse().map((p) => {
      const subs = surveiKepuasanSubmissions.filter((s) => {
        if (s.periodeId !== p.id) return false;
        if (selectedAngkatan !== 'semua' && s.angkatan !== selectedAngkatan) return false;
        const kel = s.kelompokResponden || 'Mahasiswa';
        if (selectedKelompok !== 'semua' && kel !== selectedKelompok) return false;
        return true;
      });
      const valid = subs.filter((s) => s.skorRataRata > 0);
      const n = valid.length;
      const avgSkor =
        n > 0
          ? Math.round((valid.reduce((acc, s) => acc + s.skorRataRata, 0) / n) * 100) / 100
          : 0;
      const persen = Math.round((avgSkor / 5) * 1000) / 10;
      return {
        label: p.kodeSiklus,
        namaLengkap: p.nama,
        status: p.status,
        persen,
        skor: avgSkor,
        responden: subs.length
      };
    });
  }, [surveiKepuasanPeriods, surveiKepuasanSubmissions, selectedAngkatan, selectedKelompok]);

  const cohortComparisonData = useMemo(() => {
    return angkatanList.map((ang) => {
      const subs = surveiKepuasanSubmissions.filter((s) => {
        if (s.angkatan !== ang.tahun) return false;
        if (selectedPeriodId !== 'semua' && s.periodeId !== selectedPeriodId) return false;
        const kel = s.kelompokResponden || 'Mahasiswa';
        if (selectedKelompok !== 'semua' && kel !== selectedKelompok) return false;
        return true;
      });
      const valid = subs.filter((s) => s.skorRataRata > 0);
      const n = valid.length;
      const totalMhs = mahasiswaList.filter((m) => m.angkatan === ang.tahun).length;
      const avgSkor =
        n > 0
          ? Math.round((valid.reduce((acc, s) => acc + s.skorRataRata, 0) / n) * 100) / 100
          : 0;
      const persen = Math.round((avgSkor / 5) * 1000) / 10;
      return {
        label: ang.tahun,
        namaLengkap: `Angkatan ${ang.tahun} (${totalMhs} mhs)`,
        status: ang.status || 'Aktif',
        persen,
        skor: avgSkor,
        responden: subs.length
      };
    });
  }, [angkatanList, surveiKepuasanSubmissions, selectedPeriodId, selectedKelompok, mahasiswaList]);

  const secondaryChartData: Array<{
    label: string;
    namaLengkap: string;
    status: string;
    persen: number;
    skor: number;
    responden: number;
  }> = secondaryChartMode === 'periode' ? periodTrendData : cohortComparisonData;

  // Per-item question averages (23 items, excluding 'TB' from denominators)
  const itemMetrics = useMemo(() => {
    return SURVEI_KEPUASAN_QUESTIONS.map((q) => {
      let sum = 0;
      let validCount = 0;
      let tbCount = 0;

      scopedSubmissions.forEach((s) => {
        const raw = s.ratings?.[q.id];
        if (raw === 'TB' || raw === 0 || raw === undefined || raw === null) {
          tbCount += 1;
          return;
        }
        const val = Number(raw);
        if (Number.isFinite(val) && val >= 1 && val <= 5) {
          sum += val;
          validCount += 1;
        } else {
          tbCount += 1;
        }
      });

      const avg = validCount > 0 ? Math.round((sum / validCount) * 100) / 100 : 0;
      const pct = Math.round((avg / 5) * 1000) / 10;
      return {
        ...q,
        avg,
        pct,
        validCount,
        tbCount
      };
    });
  }, [scopedSubmissions]);

  // Filtered qualitative feedback rows
  const filteredFeedbacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSubmissions.filter((s) => {
      if (statusFilter !== 'semua' && s.statusTindakLanjut !== statusFilter) return false;
      if (
        q &&
        !s.saranPerbaikan.toLowerCase().includes(q) &&
        !s.aspekPositif.toLowerCase().includes(q) &&
        !(s.harapanPerubahan || '').toLowerCase().includes(q) &&
        !(s.saluranBelumTersedia || '').toLowerCase().includes(q) &&
        !s.dimensiPrioritasPerbaikan.toLowerCase().includes(q) &&
        !s.mahasiswaNama.toLowerCase().includes(q) &&
        !(s.kelompokResponden || 'Mahasiswa').toLowerCase().includes(q) &&
        !s.angkatan.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [scopedSubmissions, statusFilter, searchQuery]);

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNama.trim() || !newKode.trim()) return;
    const created = createSurveiPeriod({
      nama: newNama.trim(),
      kodeSiklus: newKode.trim(),
      tahunAkademik: newTahunAkademik.trim(),
      semesterType: newSemesterType,
      status: 'Buka',
      tanggalMulai: newTanggalMulai,
      tanggalSelesai: newTanggalSelesai,
      targetResponden: Number(newTarget) || 65,
      keterangan: newKeterangan.trim()
    });
    setSelectedPeriodId(created.id);
    setIsPeriodModalOpen(false);
    showToast(`Periode "${created.nama}" berhasil dibuat dan dibuka.`);
  };

  const handleSaveRtm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub) return;
    updateSurveiTindakLanjut(editingSub.id, modalStatusRtm, modalCatatanRtm);
    setEditingSub(null);
    showToast(`Status tindak lanjut RTM untuk ${editingSub.tokenValidasi} diperbarui.`);
  };

  return (
    <div className="space-y-6">
      {/* Top Unified LAMDIK Survey Suite Switcher */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveModule('pelayanan')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'pelayanan'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ClipboardCheck className="w-4 h-4" />
          <span>1. Survei Pelayanan Akademik (23 Butir · 6 Dimensi)</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
              activeModule === 'pelayanan'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {surveiKepuasanSubmissions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('visi')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'visi'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Compass className="w-4 h-4" />
          <span>2. Pemahaman Visi Keilmuan Prodi (17 Butir + Rubrik 0–3)</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
              activeModule === 'visi'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {surveiVisiSubmissions.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('ppepp-rtl')}
          className={`px-4 py-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
            activeModule === 'ppepp-rtl'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>3. Panduan PPEPP, Matriks RTL &amp; Pengesahan</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
              activeModule === 'ppepp-rtl'
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {surveiRtlList.length} RTL
          </span>
        </button>
      </div>

      {/* Unified PDF & CSV Export Center for Kaprodi and GPMF */}
      <SurveiExportCenterBar role={role} />

      {/* Sub-module 2: Instrumen Pemahaman Visi Keilmuan Prodi */}
      {activeModule === 'visi' && <SurveiVisiKeilmuanView mode="both" />}

      {/* Sub-module 3: Panduan PPEPP, Matriks RTL & Pengesahan */}
      {activeModule === 'ppepp-rtl' && <PanduanPpeppRtlView />}

      {/* Sub-module 1: Instrumen 3 - Survei Pelayanan Akademik */}
      {activeModule === 'pelayanan' && (
        <>
          {/* Executive Header & Filters */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Instrumen 3 LAMDIK</span>
                  <span aria-hidden="true">/</span>
                  <span>23 Butir · 6 Dimensi + Opsi TB</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Multi-Responden (Mahasiswa, Dosen, Tendik, Alumni)
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Survei Mutu Pelayanan Akademik (23 Butir · 6 Dimensi)
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Pemantauan mutu layanan akademik S2 Pendidikan Dasar mencakup keandalan, daya tanggap, kepastian, empati/aksesibilitas, sarana/sistem, serta kepuasan dan kepercayaan beserta modul terpisah Gap Harapan (K − H).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPeriodModalOpen(true)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Buat Periode Baru
                </button>

                {activePeriodObj && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        toggleSurveiPeriodStatus(activePeriodObj.id);
                        showToast(
                          `Status periode "${activePeriodObj.nama}" diubah menjadi ${
                            activePeriodObj.status === 'Buka' ? 'Ditutup' : 'Buka'
                          }.`
                        );
                      }}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      {activePeriodObj.status === 'Buka' ? (
                        <>
                          <Lock className="w-3.5 h-3.5 text-amber-600" />
                          Tutup Periode
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                          Buka Kembali
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        broadcastSurveiReminder(activePeriodObj.id);
                        showToast(
                          `Pengingat pengisian survei "${activePeriodObj.nama}" dikirim ke seluruh responden.`
                        );
                      }}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      Kirim Pengingat
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => exportSurveiKepuasanCsv(scopedSubmissions, `${periodLabel} (${scopeLabel})`)}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  CSV
                </button>

                <button
                  type="button"
                  onClick={() =>
                    printLaporanSurveiKepuasanPdf(scopedSubmissions, periodLabel, scopeLabel)
                  }
                  className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-rose-600" />
                  Laporan PDF
                </button>
              </div>
            </div>

            {/* Scope Selectors (Periode, Kelompok Responden, Angkatan) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Periode Survei Berkala
                </label>
                <select
                  value={selectedPeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="semua">
                    Semua Periode Berkala ({surveiKepuasanPeriods.length} Siklus)
                  </option>
                  {surveiKepuasanPeriods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama} [{p.status}]
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Kelompok Responden
                </label>
                <select
                  value={selectedKelompok}
                  onChange={(e) =>
                    setSelectedKelompok(e.target.value as 'semua' | KelompokRespondenPelayanan)
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="semua">Semua Kelompok (Mahasiswa, Dosen, Tendik, Alumni)</option>
                  {KELOMPOK_RESPONDEN_PELAYANAN.map((kel) => (
                    <option key={kel} value={kel}>
                      {kel}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Filter Angkatan / Unit
                </label>
                <select
                  value={selectedAngkatan}
                  onChange={(e) => setSelectedAngkatan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="semua">Semua Angkatan &amp; Unit</option>
                  {angkatanList.map((ang) => (
                    <option key={ang.tahun} value={ang.tahun}>
                      Angkatan {ang.tahun}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4 Summary Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Indeks Kepuasan Layanan
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
                  {summaryStats.avgPersen}%
                  <span className="text-xs font-mono font-normal text-slate-500 dark:text-slate-400 ml-2">
                    ({summaryStats.avgSkor.toFixed(2)} / 5.00)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, summaryStats.avgPersen)}%`,
                      backgroundColor: getScoreBarColor(summaryStats.avgPersen)
                    }}
                  />
                </div>
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-2">
                  {summaryStats.nValid === 0
                    ? 'Belum ada jawaban valid (1–5)'
                    : `Kategori Internal SPMI: ${summaryStats.kategoriSpmi}`}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Partisipasi &amp; Pengecualian TB
                </div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
                  {summaryStats.n}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                    responden ({summaryStats.nValid} valid)
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
                  Respons vs target: <strong>{summaryStats.partisipasiPersen}%</strong> · TB:{' '}
                  <strong>{summaryStats.totalTbCount} butir</strong>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Modul Harapan (Gap): <strong>{summaryStats.harapanSubsCount} resp.</strong>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Dimensi Layanan Tertinggi
                </div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                  {summaryStats.topDim ? summaryStats.topDim.shortLabel : '-'}
                </div>
                <div className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
                  {summaryStats.topDim
                    ? `${summaryStats.topDim.persen}% (${summaryStats.topDim.skor.toFixed(2)} / 5.00)`
                    : '-'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Keunggulan mutu layanan utama prodi
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Prioritas Peningkatan (RTM)
                </div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1.5 truncate">
                  {summaryStats.lowestDim ? summaryStats.lowestDim.shortLabel : '-'}
                </div>
                <div className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
                  {summaryStats.lowestDim
                    ? `${summaryStats.lowestDim.persen}% (${summaryStats.lowestDim.skor.toFixed(2)} / 5.00)`
                    : '-'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                  {summaryStats.pendingRtmCount} saran menunggu tindak lanjut
                </div>
              </div>
            </div>

            {/* SPMI Internal Threshold & TB Exclusion Disclaimer */}
            <div className="mt-4 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Catatan Metodologis:</strong> Kategori skor{' '}
                <span className="font-mono">1,00–1,80 (Sangat Rendah)</span>,{' '}
                <span className="font-mono">1,81–2,60 (Rendah)</span>,{' '}
                <span className="font-mono">2,61–3,40 (Cukup)</span>,{' '}
                <span className="font-mono">3,41–4,20 (Baik)</span>,{' '}
                <span className="font-mono">4,21–5,00 (Sangat Baik)</span> merupakan kategori{' '}
                <strong>internal SPMI Prodi</strong>, bukan ambang resmi LAMDIK. Opsi{' '}
                <strong>TB (Tidak Berkenaan / Tidak Menggunakan)</strong> dikecualikan dari pembagi rata-rata.
              </div>
            </div>
          </section>

          {/* Partisipasi Kelompok Responden & Cakupan 9 Jenis Layanan */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Sebaran Kelompok Responden
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {KELOMPOK_RESPONDEN_PELAYANAN.map((kel) => (
                  <div
                    key={kel}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between"
                  >
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{kel}</span>
                    <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {participationBreakdown.kelompokCounts[kel] || 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-teal-600" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Cakupan Jenis Layanan Akademik yang Digunakan Responden (9 Layanan)
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {LAYANAN_AKADEMIK_OPTIONS.map((lay) => {
                  const cnt = participationBreakdown.layananCounts[lay] || 0;
                  return (
                    <div
                      key={lay}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-2"
                    >
                      <span className="text-slate-700 dark:text-slate-300 truncate">{lay}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                        {cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Primary & Secondary Recharts Bar Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Bar Chart: Kepuasan Per 6 Dimensi Layanan Akademik */}
            <section className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Grafik Batang Capaian 6 Dimensi Pelayanan Akademik (23 Butir)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Dihitung hanya dari jawaban valid (skala 1–5) dengan target internal SPMI 75% (3,75).
                  </p>
                </div>

                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setMetricMode('persen')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      metricMode === 'persen'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Persentase (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricMode('skor')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      metricMode === 'skor'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Skor Likert (1–5)
                  </button>
                </div>
              </div>

              <div className="h-80 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dimensionChartData}
                    margin={{ top: 24, right: 16, left: -8, bottom: 12 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                      interval={0}
                    />
                    <YAxis
                      domain={metricMode === 'persen' ? [0, 100] : [0, 5]}
                      ticks={metricMode === 'persen' ? [0, 25, 50, 75, 100] : [0, 1, 2, 3, 4, 5]}
                      tickFormatter={(v) => (metricMode === 'persen' ? `${v}%` : `${v}`)}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <ReferenceLine
                      y={metricMode === 'persen' ? 75 : 3.75}
                      stroke="#059669"
                      strokeDasharray="4 4"
                      label={{
                        value:
                          metricMode === 'persen'
                            ? 'Target Internal SPMI (75%)'
                            : 'Target Internal (3.75)',
                        position: 'insideTopRight',
                        fill: '#059669',
                        fontSize: 11,
                        fontWeight: 600
                      }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                      content={<DimensionChartTooltip />}
                    />
                    <Bar
                      dataKey={metricMode === 'persen' ? 'persen' : 'skor'}
                      name={
                        metricMode === 'persen'
                          ? 'Indeks Kepuasan (%)'
                          : 'Rerata Skor Valid (1.00 - 5.00)'
                      }
                      radius={[6, 6, 0, 0]}
                      maxBarSize={52}
                      background={{ fill: '#f1f5f9', radius: 6 }}
                    >
                      {dimensionChartData.map((entry) => (
                        <Cell key={`dim-${entry.kode}`} fill={getScoreBarColor(entry.persen)} />
                      ))}
                      <LabelList
                        dataKey={metricMode === 'persen' ? 'persen' : 'skor'}
                        position="top"
                        formatter={(val) =>
                          metricMode === 'persen' ? `${val ?? 0}%` : Number(val ?? 0).toFixed(2)
                        }
                        style={{ fontSize: 11, fontWeight: 700, fill: '#334155' }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Secondary Bar Chart: Tren Berkala Antar Periode / Per Angkatan */}
            <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Tren Berkala &amp; Komparasi Angkatan
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Perbandingan indeks kepuasan (%) antar siklus evaluasi atau angkatan.
                    </p>
                  </div>

                  <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-full">
                    <button
                      type="button"
                      onClick={() => setSecondaryChartMode('periode')}
                      className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                        secondaryChartMode === 'periode'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Antar Periode
                    </button>
                    <button
                      type="button"
                      onClick={() => setSecondaryChartMode('angkatan')}
                      className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                        secondaryChartMode === 'angkatan'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Per Angkatan
                    </button>
                  </div>
                </div>

                <div className="h-64 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={secondaryChartData}
                      margin={{ top: 20, right: 10, left: -16, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} />
                      <YAxis
                        domain={[0, 100]}
                        ticks={[0, 25, 50, 75, 100]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <ReferenceLine y={75} stroke="#059669" strokeDasharray="3 3" />
                      <Tooltip
                        formatter={(
                          value: unknown,
                          _name: unknown,
                          props: { payload?: { responden?: number; skor?: number; namaLengkap?: string } }
                        ) => [
                          `${value}% (${props?.payload?.skor?.toFixed(2) ?? '0.00'}/5.00 · ${props?.payload?.responden ?? 0} resp.)`,
                          props?.payload?.namaLengkap || 'Indeks'
                        ]}
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          fontSize: '11px',
                          color: '#f8fafc'
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Bar
                        dataKey="persen"
                        name="Indeks Kepuasan (%)"
                        radius={[5, 5, 0, 0]}
                        maxBarSize={42}
                        background={{ fill: '#f1f5f9', radius: 5 }}
                      >
                        {secondaryChartData.map((item) => (
                          <Cell key={`sec-${item.label}`} fill={getScoreBarColor(item.persen)} />
                        ))}
                        <LabelList
                          dataKey="persen"
                          position="top"
                          formatter={(v) => `${v ?? 0}%`}
                          style={{ fontSize: 11, fontWeight: 700, fill: '#334155' }}
                        />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
                {secondaryChartData.map((row) => (
                  <div
                    key={`row-${row.label}`}
                    className="flex items-center justify-between text-slate-600 dark:text-slate-400 tabular-nums"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {row.label} ({row.responden} resp.)
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {row.persen}% · {row.skor.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Rekapitulasi 6 Dimensi & Analisis Gap Harapan (Terpisah dari Indeks Kepuasan) */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Rekapitulasi 6 Dimensi Pelayanan &amp; Analisis Gap Harapan (K − H)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Indeks Kinerja (Kepuasan) dilaporkan terpisah dari Modul Harapan opsional; skor Gap negatif menunjukkan ekspektasi pengguna belum sepenuhnya terpenuhi.
                </p>
              </div>
              <span className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                Modul Gap Aktif pada {summaryStats.harapanSubsCount} Responden
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Dimensi Pelayanan Akademik</th>
                    <th className="py-3 px-4 text-center">Jml Butir</th>
                    <th className="py-3 px-4 text-center">Resp. Valid</th>
                    <th className="py-3 px-4 text-right">Rerata Kinerja (1–5)</th>
                    <th className="py-3 px-4 text-right">% Capaian</th>
                    <th className="py-3 px-4">Kategori Internal SPMI</th>
                    <th className="py-3 px-4 text-right">Harapan (H)</th>
                    <th className="py-3 px-4 text-right">Gap (K − H)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {dimensionChartData.map((dim) => (
                    <tr key={dim.kode} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                        {dim.dimensi}
                      </td>
                      <td className="py-3 px-4 text-center font-mono">{dim.jumlahButir}</td>
                      <td className="py-3 px-4 text-center font-mono">{dim.respondenValid}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white">
                        {dim.skor.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {dim.persen}%
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                        {dim.kategoriSpmi}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-600 dark:text-slate-300">
                        {dim.harapanAvg !== null ? dim.harapanAvg.toFixed(2) : '-'}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono font-bold ${
                          dim.gapKinerjaHarapan === null
                            ? 'text-slate-400'
                            : dim.gapKinerjaHarapan >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {dim.gapKinerjaHarapan !== null
                          ? dim.gapKinerjaHarapan >= 0
                            ? `+${dim.gapKinerjaHarapan.toFixed(2)}`
                            : dim.gapKinerjaHarapan.toFixed(2)
                          : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 23-Item Breakdown Table */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Rincian Skor Per Butir Instrumen Pelayanan (23 Butir)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Rerata per butir dihitung hanya dari jawaban skala 1–5 yang valid (jawaban TB dikecualikan dari pembagi).
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 w-12 text-center">No</th>
                    <th className="py-3 px-4 w-48">Dimensi</th>
                    <th className="py-3 px-4">Butir Pertanyaan &amp; Indikator</th>
                    <th className="py-3 px-4 w-28 text-center">Valid / TB</th>
                    <th className="py-3 px-4 w-36">Capaian (%)</th>
                    <th className="py-3 px-4 w-24 text-right">Skor (1–5)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {itemMetrics.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-500">
                        {item.nomor}
                      </td>
                      <td className="py-3 px-4 font-semibold text-teal-700 dark:text-teal-300 whitespace-nowrap">
                        {item.dimensi}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-white leading-snug">
                          {item.pertanyaan}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.indikator}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {item.validCount}
                        </span>
                        <span className="text-slate-400"> / </span>
                        <span className="text-amber-700 dark:text-amber-400">
                          {item.tbCount} TB
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 tabular-nums">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, item.pct)}%`,
                                backgroundColor: getScoreBarColor(item.pct)
                              }}
                            />
                          </div>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 w-11 text-right">
                            {item.pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                        {item.avg.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Masukan Kualitatif 4 Pertanyaan Terbuka & Tindak Lanjut RTM Kaprodi */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Masukan Kualitatif (4 Pertanyaan Terbuka) &amp; Tindak Lanjut RTM
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Catat status perbaikan layanan untuk setiap saran masuk sebagai bukti siklus SPMI (PPEPP).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'semua' | StatusTindakLanjutSurvei)
                  }
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="semua">Semua Status RTM</option>
                  <option value="Belum Ditindaklanjuti">Belum Ditindaklanjuti</option>
                  <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                  <option value="Selesai Ditindaklanjuti">Selesai Ditindaklanjuti</option>
                </select>

                <div className="relative min-w-[230px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari saran, saluran, kelompok..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              {filteredFeedbacks.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada masukan survei yang cocok dengan filter saat ini.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">Responden, Kelompok &amp; Frekuensi</th>
                      <th className="py-3 px-4">Indeks &amp; Prioritas</th>
                      <th className="py-3 px-4">4 Umpan Balik Terbuka (Positif, Kendala, Harapan, Saluran)</th>
                      <th className="py-3 px-4">Status Tindak Lanjut RTM</th>
                      <th className="py-3 px-4 text-right">Aksi Kaprodi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredFeedbacks.map((sub) => (
                      <tr
                        key={sub.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 align-top"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {sub.isAnonim ? 'Responden Anonim' : sub.mahasiswaNama}
                          </div>
                          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                            {sub.kelompokResponden || 'Mahasiswa'} ·{' '}
                            {sub.frekuensiPenggunaan || 'Sering'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            {sub.angkatan} {sub.semester > 0 ? `· Smt ${sub.semester}` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                            {sub.tanggalPengisian.slice(0, 10)} · {sub.tokenValidasi}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {sub.indeksKepuasanPersen}% ({sub.skorRataRata.toFixed(2)}/5)
                          </div>
                          <div className="text-[11px] text-teal-700 dark:text-teal-300 font-semibold mt-1">
                            Fokus: {sub.dimensiPrioritasPerbaikan}
                          </div>
                          {sub.tbCountTotal ? (
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              Valid: {sub.validCountTotal ?? '-'} · TB: {sub.tbCountTotal}
                            </div>
                          ) : null}
                        </td>

                        <td className="py-3.5 px-4 max-w-md space-y-1.5">
                          <div>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Memuaskan:{' '}
                            </span>
                            <span className="text-slate-700 dark:text-slate-300">
                              {sub.aspekPositif || '-'}
                            </span>
                          </div>
                          <div>
                            <span className="font-semibold text-amber-700 dark:text-amber-400">
                              Perbaikan &amp; Kendala:{' '}
                            </span>
                            <span className="text-slate-800 dark:text-slate-200 font-medium">
                              {sub.saranPerbaikan || '-'}
                            </span>
                          </div>
                          {sub.harapanPerubahan && (
                            <div>
                              <span className="font-semibold text-teal-700 dark:text-teal-400">
                                Perubahan Diharapkan:{' '}
                              </span>
                              <span className="text-slate-700 dark:text-slate-300">
                                {sub.harapanPerubahan}
                              </span>
                            </div>
                          )}
                          {sub.saluranBelumTersedia && (
                            <div>
                              <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                                Saluran/Info Belum Tersedia:{' '}
                              </span>
                              <span className="text-slate-700 dark:text-slate-300">
                                {sub.saluranBelumTersedia}
                              </span>
                            </div>
                          )}
                          {sub.catatanTindakLanjutKaprodi && (
                            <div className="pt-1 text-[11px] text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
                              <strong>Catatan RTM ({sub.tanggalTindakLanjut}):</strong>{' '}
                              {sub.catatanTindakLanjutKaprodi}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {sub.statusTindakLanjut === 'Selesai Ditindaklanjuti' ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Selesai Ditindaklanjuti
                            </span>
                          ) : sub.statusTindakLanjut === 'Dalam Perbaikan' ? (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                              <Clock className="w-3.5 h-3.5" /> Dalam Perbaikan
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-400">
                              <MessageSquare className="w-3.5 h-3.5" /> Belum Ditindaklanjuti
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSub(sub);
                              setModalStatusRtm(sub.statusTindakLanjut);
                              setModalCatatanRtm(sub.catatanTindakLanjutKaprodi || '');
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center gap-1 transition cursor-pointer"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                            Tindak Lanjut
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </>
      )}

      {/* Modal: Buat Periode Survei Baru */}
      {isPeriodModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Buat Siklus Periode Survei Pelayanan Baru
              </h3>
              <button
                type="button"
                onClick={() => setIsPeriodModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePeriod} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Periode Survei
                </label>
                <input
                  type="text"
                  required
                  value={newNama}
                  onChange={(e) => setNewNama(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kode Siklus
                  </label>
                  <input
                    type="text"
                    required
                    value={newKode}
                    onChange={(e) => setNewKode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Akademik
                  </label>
                  <input
                    type="text"
                    required
                    value={newTahunAkademik}
                    onChange={(e) => setNewTahunAkademik(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jenis Siklus
                  </label>
                  <select
                    value={newSemesterType}
                    onChange={(e) =>
                      setNewSemesterType(
                        e.target.value as 'Ganjil' | 'Genap' | 'Tengah Semester'
                      )
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                    <option value="Tengah Semester">Tengah Semester</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={newTanggalMulai}
                    onChange={(e) => setNewTanggalMulai(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Batas Akhir
                  </label>
                  <input
                    type="date"
                    required
                    value={newTanggalSelesai}
                    onChange={(e) => setNewTanggalSelesai(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Target Responden
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newTarget}
                    onChange={(e) => setNewTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Keterangan / Fokus Evaluasi Berkala
                </label>
                <textarea
                  rows={2}
                  value={newKeterangan}
                  onChange={(e) => setNewKeterangan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPeriodModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan &amp; Buka Periode
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Catat Tindak Lanjut RTM */}
      {editingSub && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tindak Lanjut Rapat Tinjauan Manajemen (RTM)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
                  {editingSub.tokenValidasi} · {editingSub.kelompokResponden || 'Mahasiswa'} ·{' '}
                  {editingSub.dimensiPrioritasPerbaikan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSub(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRtm} className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Kendala &amp; Saran Perbaikan</div>
                  <div className="font-medium text-slate-900 dark:text-white leading-relaxed">
                    {editingSub.saranPerbaikan || '-'}
                  </div>
                </div>
                {editingSub.harapanPerubahan && (
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Perubahan Diharapkan</div>
                    <div className="text-slate-800 dark:text-slate-200">
                      {editingSub.harapanPerubahan}
                    </div>
                  </div>
                )}
                {editingSub.saluranBelumTersedia && (
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Saluran Belum Tersedia</div>
                    <div className="text-slate-800 dark:text-slate-200">
                      {editingSub.saluranBelumTersedia}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status Tindak Lanjut
                </label>
                <select
                  value={modalStatusRtm}
                  onChange={(e) => setModalStatusRtm(e.target.value as StatusTindakLanjutSurvei)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="Belum Ditindaklanjuti">Belum Ditindaklanjuti</option>
                  <option value="Dalam Perbaikan">Dalam Perbaikan</option>
                  <option value="Selesai Ditindaklanjuti">Selesai Ditindaklanjuti</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Rencana / Bukti Tindak Lanjut Prodi
                </label>
                <textarea
                  rows={3}
                  required
                  value={modalCatatanRtm}
                  onChange={(e) => setModalCatatanRtm(e.target.value)}
                  placeholder="Tuliskan langkah perbaikan atau keputusan rapat tindak lanjut Kaprodi/GPMF..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingSub(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Tindak Lanjut
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 dark:border-emerald-600 flex items-center gap-2.5 text-xs font-semibold max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
