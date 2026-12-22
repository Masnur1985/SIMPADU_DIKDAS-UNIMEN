import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  Download
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateDosenEdomSummaries } from '../../data/edomData';
import {
  exportLaporanRingkasanEdomExcel,
  printLaporanRingkasanEdomPdf,
  exportSurveiVisiCsv,
  printLaporanSurveiVisiPdf,
  exportSurveiKepuasanCsv,
  printLaporanSurveiKepuasanPdf,
  exportSemuaSurveiMutuCsv,
  printLaporanTerpaduSemuaSurveiPdf
} from '../../utils/export';

export interface SurveiExportCenterBarProps {
  role: 'kaprodi' | 'gpmf';
  compact?: boolean;
}

export const SurveiExportCenterBar: React.FC<SurveiExportCenterBarProps> = ({
  role,
  compact = false
}) => {
  const {
    edomPeriods,
    activeEdomPeriodId,
    edomSubmissions,
    dosenList,
    mataKuliahList,
    surveiVisiPeriods,
    activeVisiPeriodId,
    surveiVisiSubmissions,
    surveiKepuasanPeriods,
    activeSurveiPeriodId,
    surveiKepuasanSubmissions,
    addNotification,
    showToast
  } = useApp();

  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const notifyExport = (title: string, message: string) => {
    setExportNotice(message);
    addNotification(title, message, 'system', { category: 'system' });
    showToast({
      title,
      message,
      variant: 'success',
      category: 'ekspor'
    });
    setTimeout(() => setExportNotice(null), 4500);
  };

  const roleLabel: 'Kaprodi S2 Pendidikan Dasar' | 'Ketua GPMF Pascasarjana' =
    role === 'gpmf' ? 'Ketua GPMF Pascasarjana' : 'Kaprodi S2 Pendidikan Dasar';

  const currentEdomPeriod = useMemo(() => {
    return (
      edomPeriods.find((p) => p.id === activeEdomPeriodId) ||
      edomPeriods[0] || {
        id: 'sem-2026-2',
        nama: 'Semester Genap 2026/2027',
        tahunAkademik: '2026/2027',
        semesterType: 'Genap' as const,
        status: 'Buka' as const,
        tanggalMulai: '2026-09-01',
        tanggalSelesai: '2026-11-30',
        totalTargetResponden: 48
      }
    );
  }, [edomPeriods, activeEdomPeriodId]);

  const edomPeriodSubs = useMemo(() => {
    const filtered = edomSubmissions.filter((s) => s.periodeId === currentEdomPeriod.id);
    return filtered.length > 0 ? filtered : edomSubmissions;
  }, [edomSubmissions, currentEdomPeriod.id]);

  const edomDosenSummaries = useMemo(
    () =>
      generateDosenEdomSummaries(
        dosenList,
        mataKuliahList,
        edomSubmissions,
        currentEdomPeriod.id
      ),
    [dosenList, mataKuliahList, edomSubmissions, currentEdomPeriod.id]
  );

  const edomPeriodStats = useMemo(() => {
    const validSubs = edomPeriodSubs.filter((s) => s.skorTotal > 0);
    const totalSubs = edomPeriodSubs.length;
    const denom = validSubs.length;

    const avgOverall =
      denom > 0
        ? Math.round((validSubs.reduce((a, b) => a + b.skorTotal, 0) / denom) * 100) / 100
        : 0;
    const avgPedagogik =
      denom > 0
        ? Math.round((validSubs.reduce((a, b) => a + b.skorPedagogik, 0) / denom) * 100) / 100
        : 0;
    const avgProfesional =
      denom > 0
        ? Math.round((validSubs.reduce((a, b) => a + b.skorProfesional, 0) / denom) * 100) / 100
        : 0;
    const avgKepribadian =
      denom > 0
        ? Math.round((validSubs.reduce((a, b) => a + b.skorKepribadian, 0) / denom) * 100) / 100
        : 0;
    const avgSosial =
      denom > 0
        ? Math.round((validSubs.reduce((a, b) => a + b.skorSosial, 0) / denom) * 100) / 100
        : 0;

    const target = currentEdomPeriod.totalTargetResponden || 48;
    const participationRate = Math.min(100, Math.round((totalSubs / target) * 1000) / 10);
    const sangatBaikCount = edomDosenSummaries.filter((d) => d.predikat === 'Sangat Baik').length;
    const baikCount = edomDosenSummaries.filter((d) => d.predikat === 'Baik').length;

    return {
      totalSubs,
      avgOverall,
      avgPedagogik,
      avgProfesional,
      avgKepribadian,
      avgSosial,
      participationRate,
      sangatBaikCount,
      baikCount
    };
  }, [edomPeriodSubs, currentEdomPeriod.totalTargetResponden, edomDosenSummaries]);

  const currentVisiPeriod = useMemo(() => {
    return (
      surveiVisiPeriods.find((p) => p.id === activeVisiPeriodId) ||
      surveiVisiPeriods[0]
    );
  }, [surveiVisiPeriods, activeVisiPeriodId]);

  const visiPeriodSubs = useMemo(() => {
    if (!currentVisiPeriod) return surveiVisiSubmissions;
    const filtered = surveiVisiSubmissions.filter(
      (s) => s.periodeId === currentVisiPeriod.id
    );
    return filtered.length > 0 ? filtered : surveiVisiSubmissions;
  }, [surveiVisiSubmissions, currentVisiPeriod]);

  const currentPelayananPeriod = useMemo(() => {
    return (
      surveiKepuasanPeriods.find((p) => p.id === activeSurveiPeriodId) ||
      surveiKepuasanPeriods[0]
    );
  }, [surveiKepuasanPeriods, activeSurveiPeriodId]);

  const pelayananPeriodSubs = useMemo(() => {
    if (!currentPelayananPeriod) return surveiKepuasanSubmissions;
    const filtered = surveiKepuasanSubmissions.filter(
      (s) => s.periodeId === currentPelayananPeriod.id
    );
    return filtered.length > 0 ? filtered : surveiKepuasanSubmissions;
  }, [surveiKepuasanSubmissions, currentPelayananPeriod]);

  const pelayananPeriodLabel =
    currentPelayananPeriod?.nama || 'Semua Periode Pelayanan';

  const handleExportEdomCsv = () => {
    exportLaporanRingkasanEdomExcel(
      currentEdomPeriod,
      edomDosenSummaries,
      edomPeriodStats,
      edomPeriodSubs
    );
    notifyExport(
      'Ekspor CSV EDOM',
      `Data hasil survei EDOM (${edomPeriodSubs.length} respons) berhasil diunduh sebagai CSV oleh ${roleLabel}.`
    );
  };

  const handleExportEdomPdf = () => {
    printLaporanRingkasanEdomPdf(
      currentEdomPeriod,
      edomDosenSummaries,
      edomPeriodStats,
      edomPeriodSubs
    );
    notifyExport(
      'Ekspor PDF EDOM',
      `Laporan PDF hasil EDOM (${edomPeriodSubs.length} respons) siap dicetak/disimpan sebagai PDF.`
    );
  };

  const handleExportVisiCsv = () => {
    exportSurveiVisiCsv(
      visiPeriodSubs,
      currentVisiPeriod?.nama || 'Visi_Keilmuan'
    );
    notifyExport(
      'Ekspor CSV Visi Keilmuan',
      `Data hasil survei pemahaman Visi Keilmuan (${visiPeriodSubs.length} respons) berhasil diunduh sebagai CSV.`
    );
  };

  const handleExportVisiPdf = () => {
    printLaporanSurveiVisiPdf(visiPeriodSubs, currentVisiPeriod);
    notifyExport(
      'Ekspor PDF Visi Keilmuan',
      `Laporan PDF survei pemahaman Visi Keilmuan (${visiPeriodSubs.length} respons) siap dicetak/disimpan.`
    );
  };

  const handleExportPelayananCsv = () => {
    exportSurveiKepuasanCsv(
      pelayananPeriodSubs,
      `${pelayananPeriodLabel} (Semua Kelompok)`
    );
    notifyExport(
      'Ekspor CSV Pelayanan Akademik',
      `Data hasil survei Pelayanan Akademik (${pelayananPeriodSubs.length} respons) berhasil diunduh sebagai CSV.`
    );
  };

  const handleExportPelayananPdf = () => {
    printLaporanSurveiKepuasanPdf(
      pelayananPeriodSubs,
      pelayananPeriodLabel,
      'Semua Kelompok (Mahasiswa, Dosen, Tendik, Alumni)'
    );
    notifyExport(
      'Ekspor PDF Pelayanan Akademik',
      `Laporan PDF survei Pelayanan Akademik (${pelayananPeriodSubs.length} respons) siap dicetak/disimpan.`
    );
  };

  const handleExportAllCsv = () => {
    exportSemuaSurveiMutuCsv({
      roleLabel,
      edomPeriod: currentEdomPeriod,
      edomSubmissions: edomPeriodSubs,
      visiPeriod: currentVisiPeriod,
      visiSubmissions: visiPeriodSubs,
      pelayananPeriodLabel,
      pelayananSubmissions: pelayananPeriodSubs
    });
    notifyExport(
      'Ekspor CSV Terpadu Semua Survei',
      `Paket data CSV terpadu (EDOM, Visi Keilmuan, Pelayanan Akademik) berhasil diunduh oleh ${roleLabel}.`
    );
  };

  const handleExportAllPdf = () => {
    printLaporanTerpaduSemuaSurveiPdf({
      roleLabel,
      edomPeriod: currentEdomPeriod,
      edomSubmissions: edomPeriodSubs,
      visiPeriod: currentVisiPeriod,
      visiSubmissions: visiPeriodSubs,
      pelayananPeriodLabel,
      pelayananSubmissions: pelayananPeriodSubs
    });
    notifyExport(
      'Ekspor PDF Terpadu Semua Survei',
      `Dokumen PDF terpadu seluruh instrumen survei (EDOM, Visi Keilmuan, Pelayanan) siap dicetak/disimpan.`
    );
  };

  return (
    <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Pusat Ekspor Data Survei Mutu</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-700 dark:text-slate-300 font-semibold">{roleLabel}</span>
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
            Ekspor Hasil Survei EDOM, Visi Keilmuan, &amp; Pelayanan Akademik (PDF / CSV)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportAllCsv}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Semua Survei (CSV)</span>
          </button>
          <button
            type="button"
            onClick={handleExportAllPdf}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Laporan Terpadu (PDF)</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-3' : 'md:grid-cols-3'} gap-3`}>
        {/* 1. EDOM */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                1. Survei EDOM
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                21 Butir · {currentEdomPeriod.nama}
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
              N={edomPeriodSubs.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportEdomCsv}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportEdomPdf}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        {/* 2. Visi Keilmuan */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                2. Pemahaman Visi Keilmuan
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                17 Butir + Rubrik 0–3 · {currentVisiPeriod?.nama || 'TA 2026/2027'}
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
              N={visiPeriodSubs.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportVisiCsv}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportVisiPdf}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" />
              <span>PDF</span>
            </button>
          </div>
        </div>

        {/* 3. Pelayanan Akademik */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                3. Pelayanan Akademik
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                23 Butir · {pelayananPeriodLabel}
              </div>
            </div>
            <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums shrink-0">
              N={pelayananPeriodSubs.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportPelayananCsv}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportPelayananPdf}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" />
              <span>PDF</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
