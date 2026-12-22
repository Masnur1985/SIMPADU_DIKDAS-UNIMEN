import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Dosen, Mahasiswa, LogbookTesisEntry } from '../../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
  LabelList
} from 'recharts';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Users,
  FileText,
  Send,
  Printer,
  Search,
  Filter,
  Sparkles,
  BarChart2,
  ChevronRight,
  UserCheck,
  TrendingUp,
  Award,
  BellRing,
  Download,
  Calendar,
  Layers,
  ArrowUpDown,
  FileCheck,
  FileSpreadsheet
} from 'lucide-react';
import {
  printLaporanAuditBimbinganTesis,
  exportLaporanAuditBimbinganExcel
} from '../../utils/export';

interface AuditItemCalculated {
  entry: LogbookTesisEntry;
  mahasiswa: Mahasiswa | undefined;
  dosen: Dosen | undefined;
  dosenNama: string;
  durasiHari: number;
  isPending: boolean;
  statusSla: 'tepat-waktu' | 'toleransi' | 'terlambat' | 'menunggu-normal' | 'menunggu-terlambat';
  statusSlaLabel: string;
  tanggalKirim: string;
  tanggalReview: string;
}

export const AuditBimbinganTesisView: React.FC = () => {
  const {
    logbookTesisList,
    dosenList,
    mahasiswaList,
    tesisList,
    addNotification
  } = useApp();

  // Filters & States
  const [selectedDosenFilter, setSelectedDosenFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBabFilter, setSelectedBabFilter] = useState<string>('all');
  const [chartViewMode, setChartViewMode] = useState<'avg-duration' | 'sla-distribution'>('avg-duration');
  
  // Notice modal state for Kaprodi
  const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
  const [targetNoticeItem, setTargetNoticeItem] = useState<AuditItemCalculated | null>(null);
  const [noticeSubject, setNoticeSubject] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [showNoticeSuccessToast, setShowNoticeSuccessToast] = useState(false);

  // SLA Configuration (Standar Pelayanan Minimal Pascasarjana)
  const SLA_TARGET_DAYS = 3; // Target Waktu Respons: <= 3 hari kerja
  const SLA_MAX_DAYS = 5;    // Batas Maksimal Toleransi: <= 5 hari kerja

  // Compute calculated audit entries
  const calculatedAuditList = useMemo<AuditItemCalculated[]>(() => {
    return logbookTesisList.map((entry) => {
      const mhs = mahasiswaList.find((m) => m.id === entry.mahasiswaId);
      const thesis = tesisList.find(
        (t) => t.id === entry.tesisId || t.mahasiswaId === entry.mahasiswaId
      );

      // Resolve targeted or reviewing supervisor
      let targetDosenId = entry.dosenReviewerId;
      if (!targetDosenId && thesis) {
        if (entry.targetPembimbing === 'Pembimbing 2') {
          targetDosenId = thesis.pembimbing2Id;
        } else {
          targetDosenId = thesis.pembimbing1Id;
        }
      }
      if (!targetDosenId && mhs) {
        targetDosenId = mhs.pembimbing1Id || 'dos-1';
      }

      const dosen = dosenList.find((d) => d.id === targetDosenId) || dosenList[0];
      const isPending = !entry.tanggalReview;

      let durasiHari = 1;
      const tglSubmit = new Date(entry.tanggal).getTime();

      if (!isPending && entry.tanggalReview) {
        const tglRev = new Date(entry.tanggalReview).getTime();
        const diffMs = tglRev - tglSubmit;
        durasiHari = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      } else {
        // Running duration for pending draft up to today (October 2026 local time)
        const now = new Date().getTime();
        const diffMs = now - tglSubmit;
        durasiHari = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
      }

      let statusSla: AuditItemCalculated['statusSla'] = 'tepat-waktu';
      let statusSlaLabel = 'Tepat Waktu (≤ 3 Hari)';

      if (isPending) {
        if (durasiHari > SLA_TARGET_DAYS) {
          statusSla = 'menunggu-terlambat';
          statusSlaLabel = `Menunggu Respons (${durasiHari} Hari - Lewat SLA!)`;
        } else {
          statusSla = 'menunggu-normal';
          statusSlaLabel = `Menunggu Respons (${durasiHari} Hari - Dalam SLA)`;
        }
      } else {
        if (durasiHari <= SLA_TARGET_DAYS) {
          statusSla = 'tepat-waktu';
          statusSlaLabel = `Tepat Waktu (${durasiHari} Hari)`;
        } else if (durasiHari <= SLA_MAX_DAYS) {
          statusSla = 'toleransi';
          statusSlaLabel = `Toleransi Menengah (${durasiHari} Hari)`;
        } else {
          statusSla = 'terlambat';
          statusSlaLabel = `Terlambat (${durasiHari} Hari - Melampaui Batas)`;
        }
      }

      return {
        entry,
        mahasiswa: mhs,
        dosen,
        dosenNama: dosen ? `${dosen.nama}, ${dosen.gelar}` : 'Dosen Pembimbing',
        durasiHari,
        isPending,
        statusSla,
        statusSlaLabel,
        tanggalKirim: entry.tanggal,
        tanggalReview: entry.tanggalReview || 'Belum Direspons'
      };
    });
  }, [logbookTesisList, dosenList, mahasiswaList, tesisList]);

  // Supervisor aggregate performance scorecard
  const supervisorStats = useMemo(() => {
    return dosenList.map((d) => {
      const supervisorEntries = calculatedAuditList.filter((a) => a.dosen?.id === d.id);
      const reviewedEntries = supervisorEntries.filter((a) => !a.isPending);
      const pendingEntries = supervisorEntries.filter((a) => a.isPending);

      const totalDrafMasuk = supervisorEntries.length;
      const selesaiDitinjau = reviewedEntries.length;
      const menungguReview = pendingEntries.length;

      let rataRataDurasiHari = 0;
      if (reviewedEntries.length > 0) {
        const sumDays = reviewedEntries.reduce((acc, c) => acc + c.durasiHari, 0);
        rataRataDurasiHari = Number((sumDays / reviewedEntries.length).toFixed(1));
      } else if (pendingEntries.length > 0) {
        rataRataDurasiHari = Number(
          (pendingEntries.reduce((acc, c) => acc + c.durasiHari, 0) / pendingEntries.length).toFixed(1)
        );
      }

      const onTimeCount = reviewedEntries.filter((r) => r.durasiHari <= SLA_TARGET_DAYS).length;
      const persenKepatuhan =
        selesaiDitinjau > 0 ? Math.round((onTimeCount / selesaiDitinjau) * 100) : totalDrafMasuk > 0 ? 80 : 100;

      let statusLayanan = 'Standar';
      if (totalDrafMasuk === 0) statusLayanan = 'Belum Ada Draf';
      else if (rataRataDurasiHari <= SLA_TARGET_DAYS && menungguReview === 0) statusLayanan = 'Sangat Responsif';
      else if (rataRataDurasiHari <= SLA_MAX_DAYS) statusLayanan = 'Memenuhi Standar';
      else statusLayanan = 'Perlu Percepatan';

      return {
        dosen: d,
        dosenNamaSingkat: d.nama.split(' ')[0] + ' ' + (d.nama.split(' ')[1] || ''),
        totalDrafMasuk,
        selesaiDitinjau,
        menungguReview,
        rataRataDurasiHari,
        persenKepatuhan,
        statusLayanan
      };
    }).filter((s) => s.totalDrafMasuk > 0);
  }, [dosenList, calculatedAuditList]);

  // Overall Program Statistics
  const overallMetrics = useMemo(() => {
    const totalEntries = calculatedAuditList.length;
    const reviewed = calculatedAuditList.filter((a) => !a.isPending);
    const pending = calculatedAuditList.filter((a) => a.isPending);
    const overduePending = pending.filter((p) => p.durasiHari > SLA_TARGET_DAYS);

    const avgDuration =
      reviewed.length > 0
        ? Number((reviewed.reduce((acc, c) => acc + c.durasiHari, 0) / reviewed.length).toFixed(1))
        : 2.8;

    const onTimeReviewed = reviewed.filter((r) => r.durasiHari <= SLA_TARGET_DAYS).length;
    const complianceRate =
      reviewed.length > 0 ? Math.round((onTimeReviewed / reviewed.length) * 100) : 85;

    // Fastest supervisor
    const sortedSupervisors = [...supervisorStats].filter((s) => s.selesaiDitinjau > 0).sort(
      (a, b) => a.rataRataDurasiHari - b.rataRataDurasiHari
    );
    const fastestDosen = sortedSupervisors[0];

    return {
      totalEntries,
      reviewedCount: reviewed.length,
      pendingCount: pending.length,
      overduePendingCount: overduePending.length,
      avgDuration,
      complianceRate,
      fastestDosen
    };
  }, [calculatedAuditList, supervisorStats]);

  // Filtered Audit Table Data
  const filteredAuditData = useMemo(() => {
    return calculatedAuditList.filter((item) => {
      if (selectedDosenFilter !== 'all' && item.dosen?.id !== selectedDosenFilter) {
        return false;
      }
      if (selectedStatusFilter === 'tepat-waktu' && item.statusSla !== 'tepat-waktu') {
        return false;
      }
      if (selectedStatusFilter === 'terlambat' && item.statusSla !== 'terlambat' && item.statusSla !== 'menunggu-terlambat') {
        return false;
      }
      if (selectedStatusFilter === 'menunggu' && !item.isPending) {
        return false;
      }
      if (selectedBabFilter !== 'all' && item.entry.babTarget !== selectedBabFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mhsMatch = item.mahasiswa?.nama.toLowerCase().includes(q) || item.mahasiswa?.nim.includes(q);
        const dosMatch = item.dosenNama.toLowerCase().includes(q);
        const babMatch = item.entry.babTarget.toLowerCase().includes(q);
        const judulMatch = item.entry.kegiatanDilakukan.toLowerCase().includes(q);
        if (!mhsMatch && !dosMatch && !babMatch && !judulMatch) return false;
      }
      return true;
    });
  }, [calculatedAuditList, selectedDosenFilter, selectedStatusFilter, selectedBabFilter, searchQuery]);

  // Open Notice Modal Handler
  const handleOpenNoticeModal = (item: AuditItemCalculated) => {
    setTargetNoticeItem(item);
    setNoticeSubject(
      `Peringatan Kaprodi: Percepatan Telaah Draf Tesis (${item.mahasiswa?.nama} - ${item.entry.babTarget})`
    );
    setNoticeMessage(
      `Yth. ${item.dosenNama},\n\nMelalui sistem pemantauan audit Standar Pelayanan Minimal (SLA) bimbingan tesis Pascasarjana UNIMEN, terdeteksi bahwa draf naskah atas nama mahasiswa ${item.mahasiswa?.nama} (${item.entry.babTarget}) yang diajukan pada ${item.tanggalKirim} telah melewati batas waktu SLA ${SLA_TARGET_DAYS} hari (durasi saat ini: ${item.durasiHari} hari).\n\nMohon kesediaan Bapak/Ibu untuk segera memberikan telaah, feedback, atau persetujuan logbook agar kemajuan riset mahasiswa dan jadwal ujian tidak tertunda.\n\nSalam hormat,\nDr. Masnur, S.Pd., M.Pd.\nKetua Program Studi S2 Pendidikan Dasar`
    );
    setIsNoticeModalOpen(true);
  };

  // Send Notice by Kaprodi
  const handleSendNotice = () => {
    if (!targetNoticeItem) return;

    addNotification(
      `Peringatan Kaprodi: Telaah Draf ${targetNoticeItem.mahasiswa?.nama}`,
      `Mohon segera telaah draf ${targetNoticeItem.entry.babTarget} mahasiswa ${targetNoticeItem.mahasiswa?.nama}. Durasi antrean saat ini ${targetNoticeItem.durasiHari} hari.`,
      'reminder',
      {
        actionUrl: 'logbook-tesis',
        category: 'tesis',
        targetRole: 'dosen',
        urgent: true,
        sisaWaktu: 'Tenggat Terlampaui'
      }
    );

    setIsNoticeModalOpen(false);
    setShowNoticeSuccessToast(true);
    setTimeout(() => setShowNoticeSuccessToast(false), 5000);
  };

  // Print Audit Report Handler
  const handlePrintAuditReport = () => {
    printLaporanAuditBimbinganTesis(
      dosenList,
      logbookTesisList,
      mahasiswaList,
      supervisorStats
    );
  };

  // Custom Tooltip for Recharts Supervisor Bar Chart
  const CustomSupervisorTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl shadow-2xl border border-slate-700/80 text-xs min-w-[240px] z-50">
          <div className="border-b border-slate-800 pb-2 mb-2">
            <span className="font-bold text-sm text-white block">
              {data.dosen.nama}, {data.dosen.gelar}
            </span>
            <span className="text-[11px] text-teal-300 font-mono">
              NIDN: {data.dosen.nidn}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span>Rata-Rata Waktu Respons:</span>
              <strong className={`text-sm ${data.rataRataDurasiHari <= 3 ? 'text-emerald-400' : data.rataRataDurasiHari <= 5 ? 'text-amber-400' : 'text-rose-400'}`}>
                {data.rataRataDurasiHari.toFixed(1)} Hari
              </strong>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Kepatuhan SLA (≤ 3 Hari):</span>
              <strong className="text-teal-300">{data.persenKepatuhan}%</strong>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Draf Selesai Ditelaah:</span>
              <span className="text-white font-bold">{data.selesaiDitinjau} Draf</span>
            </div>
            <div className="flex justify-between items-center text-slate-300">
              <span>Antrean Menunggu Review:</span>
              <span className={`font-bold ${data.menungguReview > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {data.menungguReview} Draf
              </span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-800 flex items-center justify-between text-[10px]">
            <span className="text-slate-400">Status Layanan:</span>
            <span className="font-bold text-teal-300">{data.statusLayanan}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Kaprodi Audit Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-950 text-white p-6 sm:p-8 shadow-xl border border-emerald-800/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-2">
              <span className="px-3 py-1 rounded-full bg-emerald-800/70 text-emerald-200 text-xs font-bold border border-emerald-500/40 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Dasbor Pengendalian & Audit Mutu Akademik Kaprodi
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800/80 text-teal-300 border border-teal-500/30">
                Standar SLA: Maksimal 3 Hari Kerja
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Audit Durasi Respons Dosen Pembimbing Tesis
            </h1>
            <p className="text-xs sm:text-sm text-teal-100/90 mt-1.5 max-w-2xl leading-relaxed">
              Pelacakan real-time kecepatan feedback dosen pembimbing terhadap unggahan draf bab mahasiswa, pengawasan batas waktu SLA, serta penertiban layanan akademik untuk akreditasi LAMDIK.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={handlePrintAuditReport}
              className="px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-100 text-emerald-950 text-xs font-bold shadow-lg transition flex items-center gap-2 cursor-pointer"
              title="Cetak Laporan Audit Layanan Pembimbingan Tesis (PDF Resmi UNIMEN)"
            >
              <Printer className="w-4 h-4 text-emerald-700" />
              <span>Cetak Laporan Audit (PDF)</span>
            </button>

            <button
              onClick={() => exportLaporanAuditBimbinganExcel(supervisorStats)}
              className="px-4 py-2.5 rounded-2xl bg-teal-800/80 hover:bg-teal-700 text-white border border-teal-500/50 text-xs font-bold shadow-lg transition flex items-center gap-2 cursor-pointer"
              title="Ekspor Rekapitulasi Audit SLA ke Format Excel (.CSV)"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Ekspor Excel (.CSV)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success Notice Toast */}
      {showNoticeSuccessToast && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-3 shadow-md animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Surat Peringatan & Pengingat Teguran Resmi berhasil dikirimkan ke dosen pembimbing melalui sistem notifikasi real-time!</span>
        </div>
      )}

      {/* Overdue Drafts Alert Callout (If Any) */}
      {overallMetrics.overduePendingCount > 0 && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border-2 border-rose-300 dark:border-rose-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500 text-white shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-rose-800 dark:text-rose-200">
                  Perhatian Kaprodi: Antrean Kritis Melampaui Batas SLA!
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-200 dark:bg-rose-900 text-rose-900 dark:text-rose-100">
                  {overallMetrics.overduePendingCount} Draf Tertunda
                </span>
              </div>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-1 max-w-3xl">
                Terdapat <strong>{overallMetrics.overduePendingCount} draf naskah tesis mahasiswa</strong> yang telah menunggu telaah lebih dari {SLA_TARGET_DAYS} hari kerja tanpa respons pembimbing. Hal ini dapat menghambat batas waktu pendaftaran ujian proposal atau munaqasyah mahasiswa.
              </p>
            </div>
          </div>

          <button
            onClick={() => setSelectedStatusFilter('terlambat')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition shadow shrink-0 cursor-pointer flex items-center gap-1.5"
          >
            <span>Tinjau & Kirim Teguran</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Rata-Rata Waktu Respons */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Rata-Rata Respons Prodi</span>
              <div className="p-2 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-slate-900 dark:text-white">
                {overallMetrics.avgDuration}
              </span>
              <span className="text-xs font-bold text-slate-500">Hari Kerja</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Target SLA: ≤ 3.0 Hari</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {overallMetrics.avgDuration <= 3 ? '✓ Sesuai Target' : '⚠️ Perlu Evaluasi'}
            </span>
          </div>
        </div>

        {/* Card 2: Kepatuhan SLA */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Tingkat Kepatuhan SLA</span>
              <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {overallMetrics.complianceRate}%
              </span>
              <span className="text-xs font-bold text-slate-500">Tepat Waktu</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Tuntas Ditelaah:</span>
            <span className="font-bold text-slate-900 dark:text-white">
              {overallMetrics.reviewedCount} dari {overallMetrics.totalEntries} Draf
            </span>
          </div>
        </div>

        {/* Card 3: Antrean Sedang Menunggu */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Draf Menunggu Respons</span>
              <div className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                <FileText className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-slate-900 dark:text-white">
                {overallMetrics.pendingCount}
              </span>
              <span className="text-xs font-bold text-slate-500">Naskah Aktif</span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Kritis (&gt; 3 Hari):</span>
            <span className={`font-bold ${overallMetrics.overduePendingCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
              {overallMetrics.overduePendingCount} Perlu Teguran
            </span>
          </div>
        </div>

        {/* Card 4: Dosen Pembimbing Tercepat */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">Pembimbing Tercepat</span>
              <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                <Award className="w-4 h-4 text-purple-600" />
              </div>
            </div>
            <div className="mt-2">
              <span className="text-sm font-black text-slate-900 dark:text-white block truncate" title={overallMetrics.fastestDosen?.dosen.nama}>
                {overallMetrics.fastestDosen?.dosen.nama || 'Dr. Masnur'}
              </span>
              <span className="text-xs text-purple-700 dark:text-purple-400 font-bold mt-0.5 block">
                Rata-Rata {overallMetrics.fastestDosen?.rataRataDurasiHari} Hari
              </span>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500">Kepatuhan:</span>
            <span className="font-bold text-emerald-600">
              {overallMetrics.fastestDosen?.persenKepatuhan || 100}% Tepat Waktu
            </span>
          </div>
        </div>
      </div>

      {/* RECHARTS AUDIT BAR CHARTS SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                Visualisasi Audit Recharts
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {supervisorStats.length} Dosen Pembimbing Terdata
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
              Komparasi Kecepatan Respons Antar Dosen Pembimbing
            </h2>
            <p className="text-xs text-slate-500">
              Grafik perbandingan rata-rata hari yang dibutuhkan tiap dosen pembimbing untuk menanggapi draf tesis mahasiswa.
            </p>
          </div>

          {/* Mode Switcher Chart */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold shrink-0">
            <button
              onClick={() => setChartViewMode('avg-duration')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                chartViewMode === 'avg-duration'
                  ? 'bg-teal-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Rata-Rata Waktu Respons (Hari)
            </button>
            <button
              onClick={() => setChartViewMode('sla-distribution')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                chartViewMode === 'sla-distribution'
                  ? 'bg-teal-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Volume Draf (Selesai vs Antrean)
            </button>
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="w-full">
          {/* Legend Guide */}
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 mb-3 px-1">
            <div className="flex flex-wrap items-center gap-4">
              {chartViewMode === 'avg-duration' ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-emerald-600 inline-block"></span>
                    <span>Tepat Waktu (≤ 3.0 Hari)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-amber-500 inline-block"></span>
                    <span>Toleransi (3.1 - 5.0 Hari)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-rose-500 inline-block"></span>
                    <span>Terlambat (&gt; 5.0 Hari)</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-teal-600 inline-block"></span>
                    <span>Draf Selesai Ditelaah</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-amber-500 inline-block"></span>
                    <span>Antrean Aktif Menunggu</span>
                  </div>
                </>
              )}
            </div>

            <div className="text-[11px] text-slate-400 italic">
              *Garis hijau putus-putus menandai batas SLA ideal (3 Hari)
            </div>
          </div>

          <div className="h-[340px] w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              {chartViewMode === 'avg-duration' ? (
                <BarChart
                  data={supervisorStats}
                  margin={{ top: 20, right: 30, left: -10, bottom: 50 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.25}
                  />

                  <XAxis
                    dataKey="dosenNamaSingkat"
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={50}
                  />

                  <YAxis
                    domain={[0, 8]}
                    ticks={[0, 1, 2, 3, 4, 5, 6, 7, 8]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    unit=" h"
                  />

                  <Tooltip content={<CustomSupervisorTooltip />} />

                  {/* Reference Lines for Quality SLA */}
                  <ReferenceLine
                    y={SLA_TARGET_DAYS}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Target SLA (≤ 3 Hari)',
                      fill: '#059669',
                      fontSize: 10,
                      fontWeight: 700,
                      position: 'insideTopRight'
                    }}
                  />
                  <ReferenceLine
                    y={SLA_MAX_DAYS}
                    stroke="#f43f5e"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    label={{
                      value: 'Batas Toleransi (5 Hari)',
                      fill: '#e11d48',
                      fontSize: 10,
                      fontWeight: 700,
                      position: 'insideTopRight'
                    }}
                  />

                  <Bar
                    dataKey="rataRataDurasiHari"
                    name="Rata-Rata Waktu Respons (Hari)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={44}
                  >
                    {supervisorStats.map((entry) => {
                      let col = '#059669'; // Emerald
                      if (entry.rataRataDurasiHari > SLA_MAX_DAYS) col = '#f43f5e'; // Rose
                      else if (entry.rataRataDurasiHari > SLA_TARGET_DAYS) col = '#f59e0b'; // Amber
                      return <Cell key={`cell-${entry.dosen.id}`} fill={col} />;
                    })}
                    <LabelList
                      dataKey="rataRataDurasiHari"
                      position="top"
                      fill="#475569"
                      fontSize={11}
                      fontWeight={700}
                      formatter={(v: any) => `${v} h`}
                    />
                  </Bar>
                </BarChart>
              ) : (
                <BarChart
                  data={supervisorStats}
                  margin={{ top: 20, right: 30, left: -10, bottom: 50 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b8"
                    strokeOpacity={0.25}
                  />

                  <XAxis
                    dataKey="dosenNamaSingkat"
                    tick={{ fontSize: 11, fontWeight: 700, fill: '#64748b' }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={50}
                  />

                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />

                  <Tooltip content={<CustomSupervisorTooltip />} />

                  <Bar
                    dataKey="selesaiDitinjau"
                    name="Draf Tuntas Ditinjau"
                    fill="#0d9488"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                  <Bar
                    dataKey="menungguReview"
                    name="Antrean Menunggu"
                    fill="#f59e0b"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={32}
                  />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Supervisor Scorecard Grid */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3">
            Rapor Kinerja Layanan Dosen Pembimbing (Leaderboard SPMI)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {supervisorStats.map((s) => (
              <div
                key={s.dosen.id}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 text-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 dark:text-white truncate" title={s.dosen.nama}>
                      {s.dosen.nama}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        s.rataRataDurasiHari <= 3
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : s.rataRataDurasiHari <= 5
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                      }`}
                    >
                      {s.statusLayanan}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                    NIDN: {s.dosen.nidn}
                  </span>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Rata-Rata:</span>
                      <strong className="text-sm font-black text-slate-900 dark:text-white">
                        {s.rataRataDurasiHari} Hari
                      </strong>
                    </div>
                    <div className="bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                      <span className="text-slate-400 block text-[10px]">Kepatuhan:</span>
                      <strong className="text-sm font-black text-teal-600 dark:text-teal-400">
                        {s.persenKepatuhan}%
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{s.totalDrafMasuk} Total Draf</span>
                  <span className={s.menungguReview > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                    {s.menungguReview > 0 ? `${s.menungguReview} Antrean` : 'Semua Beres'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* COMPREHENSIVE AUDIT LOG TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 border border-slate-200 dark:border-slate-800 shadow-md space-y-4">
        {/* Table Header & Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-teal-600" />
              Log Audit Rinci Riwayat Telaah Draf Tesis ({filteredAuditData.length} Entri)
            </h3>
            <p className="text-xs text-slate-500">
              Rekam jejak setiap naskah draf bab yang dikirimkan mahasiswa, tanggal pengajuan, durasi respons pembimbing, dan status SLA.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari mahasiswa / dosen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Dosen Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Pembimbing:</span>
            <select
              value={selectedDosenFilter}
              onChange={(e) => setSelectedDosenFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Semua Pembimbing</option>
              {dosenList.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nama}
                </option>
              ))}
            </select>
          </div>

          {/* Status SLA Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Status SLA:</span>
            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Semua Status</option>
              <option value="tepat-waktu">Tepat Waktu (≤ 3 Hari)</option>
              <option value="menunggu">Sedang Menunggu Respons</option>
              <option value="terlambat">Terlambat (&gt; 3 Hari / Overdue)</option>
            </select>
          </div>

          {/* Bab Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Target Bab:</span>
            <select
              value={selectedBabFilter}
              onChange={(e) => setSelectedBabFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Semua Bab</option>
              <option value="Bab I: Pendahuluan & Latar Belakang">Bab I</option>
              <option value="Bab II: Kajian Pustaka & Kerangka Teori">Bab II</option>
              <option value="Bab III: Metodologi Penelitian & Instrumen">Bab III</option>
              <option value="Bab IV: Hasil Penelitian & Pembahasan">Bab IV</option>
              <option value="Naskah Lengkap Tesis (Bab I - V)">Naskah Lengkap</option>
            </select>
          </div>

          {(selectedDosenFilter !== 'all' || selectedStatusFilter !== 'all' || selectedBabFilter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedDosenFilter('all');
                setSelectedStatusFilter('all');
                setSelectedBabFilter('all');
                setSearchQuery('');
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold hover:text-slate-900 transition"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800 font-bold">
              <tr>
                <th className="py-3 px-3 w-10 text-center">No</th>
                <th className="py-3 px-3">Mahasiswa</th>
                <th className="py-3 px-3">Bab & Dokumen Draf</th>
                <th className="py-3 px-3">Dosen Pembimbing Target</th>
                <th className="py-3 px-3 text-center">Tgl Masuk Draf</th>
                <th className="py-3 px-3 text-center">Tgl Review</th>
                <th className="py-3 px-3 text-center">Durasi Respons</th>
                <th className="py-3 px-3 text-center">Status Audit SLA</th>
                <th className="py-3 px-3 text-right">Tindakan Kaprodi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
              {filteredAuditData.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                    Tidak ada catatan draf bimbingan yang cocok dengan kriteria pencarian.
                  </td>
                </tr>
              ) : (
                filteredAuditData.map((item, idx) => {
                  const isLate = item.statusSla === 'terlambat' || item.statusSla === 'menunggu-terlambat';
                  return (
                    <tr
                      key={item.entry.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition ${
                        isLate ? 'bg-rose-50/30 dark:bg-rose-950/20' : ''
                      }`}
                    >
                      <td className="py-3 px-3 text-center text-slate-400 font-mono">
                        {idx + 1}
                      </td>

                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                        <div>
                          <span>{item.mahasiswa?.nama || 'Mahasiswa'}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">
                            NIM: {item.mahasiswa?.nim} • Sem. {item.entry.semester}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="max-w-[200px]">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block truncate" title={item.entry.babTarget}>
                            {item.entry.babTarget}
                          </span>
                          <span className="text-[10px] text-teal-600 dark:text-teal-400 block truncate font-mono">
                            {item.entry.namaDraftFile || `Draft_${item.entry.babTarget.split(':')[0]}_v1.pdf`}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200 block">
                            {item.dosenNama}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {item.entry.targetPembimbing}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                        {item.tanggalKirim}
                      </td>

                      <td className="py-3 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                        {item.isPending ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 animate-pulse">
                            Menunggu Review
                          </span>
                        ) : (
                          item.tanggalReview
                        )}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`font-black font-mono text-sm ${
                            item.durasiHari <= 3
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.durasiHari <= 5
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.durasiHari} Hari
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            item.statusSla === 'tepat-waktu'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                              : item.statusSla === 'toleransi'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                              : item.statusSla === 'menunggu-normal'
                              ? 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 animate-pulse'
                          }`}
                        >
                          {item.statusSla === 'tepat-waktu' && <CheckCircle2 className="w-3 h-3" />}
                          {item.statusSla === 'toleransi' && <Clock className="w-3 h-3" />}
                          {item.statusSla === 'menunggu-normal' && <Clock className="w-3 h-3" />}
                          {isLate && <AlertTriangle className="w-3 h-3" />}
                          {item.statusSlaLabel}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Alert / Notice Button */}
                          <button
                            type="button"
                            onClick={() => handleOpenNoticeModal(item)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                              isLate
                                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm'
                                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300'
                            }`}
                            title="Kirimkan surat pengingat atau teguran percepatan telaah ke dosen pembimbing"
                          >
                            <Send className="w-3 h-3" />
                            <span>{isLate ? 'Kirim Teguran' : 'Pengingat'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Audit Quality Assurance Note */}
        <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-teal-950 dark:text-teal-200">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              <strong>Ketentuan SPMI Penjaminan Mutu UNIMEN:</strong> Berdasarkan SK Pedoman Pembimbingan Tesis Magister, dosen pembimbing wajib menelaah naskah paling lambat 3 hari kerja sejak diunggah. Keterlambatan berkelanjutan akan diteruskan ke Direktur Pascasarjana untuk penyesuaian penugasan pembimbing.
            </span>
          </div>
          <span className="font-mono font-bold text-[11px] shrink-0 text-teal-800 dark:text-teal-300">
            SOP No: PASCA-SPM-04/2026
          </span>
        </div>
      </div>

      {/* MODAL KIRIM TEGURAN / PENGINGAT RESMI KAPRODI */}
      {isNoticeModalOpen && targetNoticeItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Kirim Surat Pengingat & Teguran SLA
                  </h3>
                  <span className="text-xs text-slate-400">
                    Dari: Ketua Program Studi S2 Pendidikan Dasar (Dr. Masnur)
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsNoticeModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Target info card */}
            <div className="bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 mb-4 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Tujuan:</span>
                <strong className="text-slate-900 dark:text-white">{targetNoticeItem.dosenNama}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mahasiswa:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {targetNoticeItem.mahasiswa?.nama} ({targetNoticeItem.mahasiswa?.nim})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Berkas / Bab:</span>
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  {targetNoticeItem.entry.babTarget}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Lama Menunggu:</span>
                <strong className="text-rose-600 font-mono">
                  {targetNoticeItem.durasiHari} Hari (Target SLA: ≤ 3 Hari)
                </strong>
              </div>
            </div>

            {/* Notice Form */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Subjek Pengingat Resmi:
                </label>
                <input
                  type="text"
                  value={noticeSubject}
                  onChange={(e) => setNoticeSubject(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Isi Surat Teguran / Notifikasi:
                </label>
                <textarea
                  rows={6}
                  value={noticeMessage}
                  onChange={(e) => setNoticeMessage(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 leading-relaxed font-sans"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsNoticeModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSendNotice}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kirimkan Teguran ke Dosen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
