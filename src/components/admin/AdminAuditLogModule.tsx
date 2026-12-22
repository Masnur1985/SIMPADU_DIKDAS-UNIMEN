import React, { useMemo, useState } from 'react';
import {
  History,
  Search,
  Download,
  Printer,
  Filter,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Award,
  Eye,
  X,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Lock
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AuditActionType,
  AuditCategory,
  AuditLogEntry,
  AuditSeverity
} from '../../types/auditLog';
import { UserRole } from '../../types';
import { LOGO_UNIMEN_BASE64 } from '../../utils/logoDataUri';

const CATEGORY_OPTIONS: AuditCategory[] = [
  'Dokumen Akreditasi',
  'Penilaian & Nilai',
  'RPS & Asesmen OBE',
  'Jurnal & Tugas Akhir',
  'Master Data & Akun',
  'Kurikulum & Perkuliahan',
  'Keamanan & Sinkronisasi'
];

const ACTION_OPTIONS: AuditActionType[] = [
  'CREATE',
  'UPLOAD',
  'UPDATE',
  'GRADE_CHANGE',
  'VERIFY',
  'DELETE',
  'SYNC',
  'SECURITY',
  'RESTORE'
];

const ACTION_LABELS: Record<AuditActionType, string> = {
  CREATE: 'Tambah Baru',
  UPLOAD: 'Unggah Dokumen',
  UPDATE: 'Pembaruan Data',
  GRADE_CHANGE: 'Perubahan Nilai',
  VERIFY: 'Verifikasi / Validasi',
  DELETE: 'Hapus Data',
  SYNC: 'Sinkronisasi',
  SECURITY: 'Keamanan & Akses',
  RESTORE: 'Pemulihan Versi'
};

const ROLE_LABELS: Record<UserRole | 'system', string> = {
  admin: 'Admin',
  kaprodi: 'Kaprodi',
  gpmf: 'Ketua GPMF',
  dosen: 'Dosen',
  mahasiswa: 'Mahasiswa',
  direktur: 'Direktur Pasca',
  system: 'Sistem'
};

const SEVERITY_LABELS: Record<AuditSeverity, string> = {
  normal: 'Normal',
  penting: 'Penting',
  kritis: 'Kritis'
};

const PAGE_SIZE = 12;

export const AdminAuditLogModule: React.FC = () => {
  const { auditLogList, adminProfile } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [quickFocus, setQuickFocus] = useState<'semua' | 'akreditasi' | 'nilai' | 'kritis'>('semua');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const sortedLogs = useMemo(() => {
    return [...auditLogList].sort((a, b) => {
      const ta = new Date(a.timestampIso).getTime();
      const tb = new Date(b.timestampIso).getTime();
      return tb - ta;
    });
  }, [auditLogList]);

  const kpiStats = useMemo(() => {
    const total = sortedLogs.length;
    const akreditasiDanRps = sortedLogs.filter(
      (e) => e.kategori === 'Dokumen Akreditasi' || e.kategori === 'RPS & Asesmen OBE'
    ).length;
    const nilaiDanTa = sortedLogs.filter(
      (e) =>
        e.kategori === 'Penilaian & Nilai' ||
        e.kategori === 'Jurnal & Tugas Akhir' ||
        e.aksi === 'GRADE_CHANGE'
    ).length;
    const kritisDanKeamanan = sortedLogs.filter(
      (e) =>
        e.tingkat === 'kritis' ||
        e.kategori === 'Keamanan & Sinkronisasi' ||
        e.aksi === 'DELETE' ||
        e.aksi === 'SECURITY'
    ).length;
    return { total, akreditasiDanRps, nilaiDanTa, kritisDanKeamanan };
  }, [sortedLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedLogs.filter((entry) => {
      if (quickFocus === 'akreditasi') {
        if (entry.kategori !== 'Dokumen Akreditasi' && entry.kategori !== 'RPS & Asesmen OBE') {
          return false;
        }
      } else if (quickFocus === 'nilai') {
        if (
          entry.kategori !== 'Penilaian & Nilai' &&
          entry.aksi !== 'GRADE_CHANGE' &&
          entry.kategori !== 'Jurnal & Tugas Akhir'
        ) {
          return false;
        }
      } else if (quickFocus === 'kritis') {
        if (entry.tingkat !== 'kritis' && entry.aksi !== 'DELETE' && entry.aksi !== 'SECURITY') {
          return false;
        }
      }

      if (selectedCategory !== 'all' && entry.kategori !== selectedCategory) return false;
      if (selectedAction !== 'all' && entry.aksi !== selectedAction) return false;
      if (selectedSeverity !== 'all' && entry.tingkat !== selectedSeverity) return false;
      if (selectedRole !== 'all' && entry.aktorRole !== selectedRole) return false;
      if (dateFrom && entry.tanggalLabel < dateFrom) return false;
      if (dateTo && entry.tanggalLabel > dateTo) return false;

      if (q) {
        const haystack = [
          entry.judul,
          entry.deskripsi,
          entry.aktorNama,
          entry.aktorId,
          entry.entitasNama,
          entry.entitasId,
          entry.entitasTipe,
          entry.checksumIntegritas,
          entry.nilaiSebelum || '',
          entry.nilaiSesudah || '',
          entry.metadataRingkas || ''
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [
    sortedLogs,
    quickFocus,
    selectedCategory,
    selectedAction,
    selectedSeverity,
    selectedRole,
    dateFrom,
    dateTo,
    searchQuery
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredLogs.slice(start, start + PAGE_SIZE);
  }, [filteredLogs, safePage]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    selectedAction !== 'all' ||
    selectedSeverity !== 'all' ||
    selectedRole !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '' ||
    quickFocus !== 'semua';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedAction('all');
    setSelectedSeverity('all');
    setSelectedRole('all');
    setDateFrom('');
    setDateTo('');
    setQuickFocus('semua');
    setCurrentPage(1);
  };

  const triggerNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(null), 4000);
  };

  const handleExportCsv = () => {
    const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'No',
      'ID Log',
      'Tanggal',
      'Waktu',
      'Kategori',
      'Jenis Aksi',
      'Tingkat',
      'Judul Aktivitas',
      'Deskripsi',
      'Tipe Entitas',
      'ID Entitas',
      'Nama Entitas',
      'Nama Aktor',
      'Role Aktor',
      'Keadaan Sebelum',
      'Keadaan Sesudah',
      'Metadata',
      'Checksum Integritas'
    ];

    const rows = filteredLogs.map((item, idx) =>
      [
        idx + 1,
        esc(item.id),
        esc(item.tanggalLabel),
        esc(item.waktuLabel),
        esc(item.kategori),
        esc(`${item.aksi} (${ACTION_LABELS[item.aksi]})`),
        esc(SEVERITY_LABELS[item.tingkat]),
        esc(item.judul),
        esc(item.deskripsi),
        esc(item.entitasTipe),
        esc(item.entitasId),
        esc(item.entitasNama),
        esc(item.aktorNama),
        esc(ROLE_LABELS[item.aktorRole] || item.aktorRole),
        esc(item.nilaiSebelum || '-'),
        esc(item.nilaiSesudah || '-'),
        esc(item.metadataRingkas || '-'),
        esc(item.checksumIntegritas)
      ].join(',')
    );

    const csvContent =
      '\uFEFF' +
      [
        esc('LAPORAN AUDIT LOG TATA KELOLA DATA SIMPRODI S2 PENDIDIKAN DASAR'),
        esc('Universitas Muhammadiyah Enrekang - Direktorat Pascasarjana'),
        esc(`Diekspor Oleh: ${adminProfile.nama} (${adminProfile.nip})`),
        esc(`Tanggal Ekspor: ${new Date().toLocaleString('id-ID')} | Jumlah Rekaman: ${filteredLogs.length}`),
        '',
        headers.map(esc).join(','),
        ...rows
      ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateSlug = new Date().toISOString().split('T')[0];
    link.href = url;
    link.setAttribute('download', `Audit_Log_SIMPRODI_UNIMEN_${dateSlug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerNotice(`Berhasil mengekspor ${filteredLogs.length} entri Audit Log ke file CSV.`);
  };

  const handlePrintPdf = () => {
    const escHtml = (str: string) =>
      String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const rowsToPrint = filteredLogs.slice(0, 120);
    const rowsHtml = rowsToPrint
      .map(
        (item, idx) => `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${idx + 1}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7.5pt;white-space:nowrap;">
            ${escHtml(item.tanggalLabel)}<br/>${escHtml(item.waktuLabel)}
          </td>
          <td style="border:1px solid #cbd5e1;padding:5px;">
            <strong>${escHtml(item.aktorNama)}</strong><br/>
            <span style="font-size:7.5pt;color:#475569;">${escHtml(ROLE_LABELS[item.aktorRole] || item.aktorRole)}</span>
          </td>
          <td style="border:1px solid #cbd5e1;padding:5px;">
            <strong>${escHtml(item.kategori)}</strong><br/>
            <span style="font-size:7.5pt;color:#334155;">${escHtml(ACTION_LABELS[item.aksi])} (${escHtml(SEVERITY_LABELS[item.tingkat])})</span>
          </td>
          <td style="border:1px solid #cbd5e1;padding:5px;">
            <strong>${escHtml(item.judul)}</strong><br/>
            <span style="font-size:7.5pt;color:#334155;">${escHtml(item.entitasNama)}</span>
            ${
              item.nilaiSebelum || item.nilaiSesudah
                ? `<div style="margin-top:3px;font-size:7pt;color:#1e293b;background:#f8fafc;padding:2px 4px;border:1px solid #e2e8f0;">
                     Sebelum: ${escHtml(item.nilaiSebelum || '-')} &rarr; Sesudah: ${escHtml(item.nilaiSesudah || '-')}
                   </div>`
                : ''
            }
          </td>
          <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7.5pt;text-align:center;">
            ${escHtml(item.checksumIntegritas)}
          </td>
        </tr>
      `
      )
      .join('');

    const htmlDoc = `
      <!DOCTYPE html>
      <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Laporan Audit Log Tata Kelola SIMPRODI</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { font-family: 'Times New Roman', Times, serif; color: #0f172a; font-size: 9.5pt; margin: 0; padding: 8px; }
          .kop { display: flex; align-items: center; justify-content: center; gap: 14px; border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 14px; }
          .kop h3 { margin: 0; font-size: 10pt; text-transform: uppercase; }
          .kop h2 { margin: 2px 0; font-size: 13pt; color: #1e3a8a; text-transform: uppercase; }
          .kop p { margin: 2px 0; font-size: 8pt; color: #475569; }
          table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 8pt; }
          th { background: #1e293b; color: #ffffff; border: 1px solid #0f172a; padding: 6px; text-align: left; }
          .sign { margin-top: 24px; display: flex; justify-content: space-between; font-size: 8.5pt; page-break-inside: avoid; }
          .sign-col { width: 240px; text-align: center; }
          .sign-space { height: 50px; }
        </style>
      </head>
      <body>
        <div class="kop">
          <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width:64px;height:64px;object-fit:contain;" />
          <div style="text-align:center;">
            <h3>MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</h3>
            <h2>UNIVERSITAS MUHAMMADIYAH ENREKANG</h2>
            <h3>DIREKTORAT PASCASARJANA · PROGRAM STUDI S2 PENDIDIKAN DASAR</h3>
            <p>Jalan Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan · Sistem Informasi Tata Kelola (SIMPRODI)</p>
          </div>
        </div>

        <div style="text-align:center;margin-bottom:10px;">
          <div style="font-size:11.5pt;font-weight:bold;text-decoration:underline;text-transform:uppercase;">
            LAPORAN JEJAK AUDIT (AUDIT LOG) TATA KELOLA &amp; PERUBAHAN DATA AKADEMIK
          </div>
          <div style="font-size:8.5pt;color:#334155;margin-top:3px;">
            Tanggal Cetak: ${escHtml(new Date().toLocaleString('id-ID'))} · Rekaman Ditampilkan: <strong>${rowsToPrint.length}</strong> dari ${filteredLogs.length} entri terfilter
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th style="width:28px;text-align:center;">No</th>
              <th style="width:92px;">Waktu (WITA)</th>
              <th style="width:130px;">Aktor &amp; Peran</th>
              <th style="width:130px;">Kategori &amp; Aksi</th>
              <th>Objek Perubahan &amp; Perbandingan Nilai</th>
              <th style="width:90px;text-align:center;">Checksum</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="6" style="padding:10px;text-align:center;">Tidak ada data log sesuai filter.</td></tr>'}
          </tbody>
        </table>

        <div class="sign">
          <div class="sign-col">
            <p>Mengetahui,<br/><strong>Ketua Program Studi S2 Pendidikan Dasar</strong></p>
            <div class="sign-space"></div>
            <p><strong>Dr. Masnur, S.Pd., M.Pd.</strong><br/>NIDN. 0912058501</p>
          </div>
          <div class="sign-col">
            <p>Enrekang, ${escHtml(new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }))}<br/><strong>Administrator Sistem SIMPRODI</strong></p>
            <div class="sign-space"></div>
            <p><strong>${escHtml(adminProfile.nama)}</strong><br/>NIP. ${escHtml(adminProfile.nip)}</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Gunakan hidden iframe agar aman dari popup blocker di dalam iframe preview
    const existingFrame = document.getElementById('audit-log-print-frame');
    if (existingFrame) {
      existingFrame.remove();
    }
    const iframe = document.createElement('iframe');
    iframe.id = 'audit-log-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (frameDoc && iframe.contentWindow) {
      frameDoc.open();
      frameDoc.write(htmlDoc);
      frameDoc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        triggerNotice(`Dokumen PDF Audit Log (${rowsToPrint.length} entri) siap dicetak / disimpan.`);
      }, 250);
    }
  };

  const handleCopyChecksum = (entry: AuditLogEntry) => {
    const text = `[${entry.timestampIso}] ${entry.judul} | Aktor: ${entry.aktorNama} (${entry.aktorRole}) | Entitas: ${entry.entitasNama} | Checksum: ${entry.checksumIntegritas}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(entry.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getSeverityBadgeStyle = (tingkat: AuditSeverity) => {
    switch (tingkat) {
      case 'kritis':
        return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'penting':
        return 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  const getActionBadgeStyle = (aksi: AuditActionType) => {
    switch (aksi) {
      case 'VERIFY':
        return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'UPLOAD':
      case 'CREATE':
        return 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
      case 'GRADE_CHANGE':
        return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'DELETE':
      case 'SECURITY':
        return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'SYNC':
      case 'RESTORE':
        return 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              <Lock className="w-3.5 h-3.5" />
              <span>Tata Kelola &amp; Akuntabilitas Akademik (SPMI / LAMDIK)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
              <History className="w-6 h-6 text-indigo-600 shrink-0" />
              <span>Audit Log Perubahan Data Sistem</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
              Rekam jejak kronologis untuk setiap unggahan dokumen akreditasi, verifikasi GPMF/Kaprodi, perubahan nilai mahasiswa, pembaruan RPS, dan aktivitas keamanan akun lengkap dengan perbandingan nilai sebelum dan sesudah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ekspor CSV ({filteredLogs.length})</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Laporan PDF</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Total Log Tercatat</span>
              <History className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1.5 tabular-nums">
              {kpiStats.total}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              Menampilkan {filteredLogs.length} hasil filter
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Akreditasi &amp; RPS</span>
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1.5 tabular-nums">
              {kpiStats.akreditasiDanRps}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Unggah &amp; verifikasi berkas mutu</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Nilai &amp; Tugas Akhir</span>
              <Award className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
              {kpiStats.nilaiDanTa}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Mutasi skor MK, tesis &amp; jurnal</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <span>Kritis &amp; Keamanan</span>
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-1.5 tabular-nums">
              {kpiStats.kritisDanKeamanan}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Hapus data, sandi &amp; sinkronisasi</p>
          </div>
        </div>
      </div>

      {/* Filter & Quick Focus Workspace */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4">
        {/* Segmented Quick Focus + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(
              [
                { id: 'semua', label: 'Semua Aktivitas' },
                { id: 'akreditasi', label: 'Dokumen Akreditasi & RPS' },
                { id: 'nilai', label: 'Perubahan Nilai & TA' },
                { id: 'kritis', label: 'Aksi Kritis & Hapus' }
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setQuickFocus(tab.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  quickFocus === tab.id
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>

        {/* Search & Facet Selects */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari aktor, entitas, NIM/kode, judul, atau checksum..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <select
              aria-label="Filter Kategori"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Semua Kategori</option>
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              aria-label="Filter Jenis Aksi"
              value={selectedAction}
              onChange={(e) => {
                setSelectedAction(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Semua Aksi</option>
              {ACTION_OPTIONS.map((act) => (
                <option key={act} value={act}>
                  {ACTION_LABELS[act]} ({act})
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              aria-label="Filter Peran Aktor"
              value={selectedRole}
              onChange={(e) => {
                setSelectedRole(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Semua Peran Aktor</option>
              {(Object.keys(ROLE_LABELS) as Array<UserRole | 'system'>).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              aria-label="Filter Tingkat Kepentingan"
              value={selectedSeverity}
              onChange={(e) => {
                setSelectedSeverity(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Semua Tingkat</option>
              <option value="normal">Normal</option>
              <option value="penting">Penting</option>
              <option value="kritis">Kritis</option>
            </select>
          </div>
        </div>

        {/* Date range row */}
        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1.5 font-semibold">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Rentang Tanggal:</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="Dari Tanggal"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 tabular-nums"
            />
            <span>s.d.</span>
            <input
              type="date"
              aria-label="Sampai Tanggal"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Audit Log Governance Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 whitespace-nowrap">Waktu (WITA)</th>
                <th className="py-3 px-4 whitespace-nowrap">Aktor &amp; Peran</th>
                <th className="py-3 px-4 whitespace-nowrap">Kategori &amp; Aksi</th>
                <th className="py-3 px-4">Entitas / Objek</th>
                <th className="py-3 px-4">Ringkasan Perubahan (Before &rarr; After)</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Integritas &amp; Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-slate-500 dark:text-slate-400">
                    Tidak ada rekaman Audit Log yang sesuai dengan kriteria pencarian saat ini.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    onClick={() => setSelectedEntry(entry)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition cursor-pointer align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {entry.tanggalLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.waktuLabel}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white leading-snug">
                        {entry.aktorNama}
                      </div>
                      <div className="mt-1 inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {ROLE_LABELS[entry.aktorRole] || entry.aktorRole}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {entry.kategori}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold ${getActionBadgeStyle(
                            entry.aksi
                          )}`}
                        >
                          {ACTION_LABELS[entry.aksi]}
                        </span>
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${getSeverityBadgeStyle(
                            entry.tingkat
                          )}`}
                        >
                          {SEVERITY_LABELS[entry.tingkat]}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {entry.entitasNama}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {entry.entitasTipe} · {entry.entitasId}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {entry.judul}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {entry.deskripsi}
                      </p>
                      {(entry.nilaiSebelum || entry.nilaiSesudah) && (
                        <div className="mt-1.5 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-[11px] flex flex-col gap-0.5">
                          {entry.nilaiSebelum && (
                            <div className="text-slate-500 dark:text-slate-400 truncate">
                              <span className="font-semibold text-slate-600 dark:text-slate-300">Sebelum:</span>{' '}
                              {entry.nilaiSebelum}
                            </div>
                          )}
                          {entry.nilaiSesudah && (
                            <div className="text-emerald-700 dark:text-emerald-400 font-medium truncate">
                              <span className="font-semibold">Sesudah:</span> {entry.nilaiSesudah}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        #{entry.checksumIntegritas.slice(0, 10)}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEntry(entry);
                        }}
                        className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] transition cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="tabular-nums">
            Menampilkan{' '}
            <strong className="text-slate-900 dark:text-white">
              {filteredLogs.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}
            </strong>{' '}
            &ndash;{' '}
            <strong className="text-slate-900 dark:text-white">
              {Math.min(safePage * PAGE_SIZE, filteredLogs.length)}
            </strong>{' '}
            dari <strong className="text-slate-900 dark:text-white">{filteredLogs.length}</strong> rekaman audit
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>
            <span className="px-3 py-1 font-bold tabular-nums text-slate-800 dark:text-slate-200">
              Hal {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Audit Detail Inspector Modal */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setSelectedEntry(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl max-w-2xl w-full overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50 dark:bg-slate-800/60">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold ${getActionBadgeStyle(
                      selectedEntry.aksi
                    )}`}
                  >
                    {ACTION_LABELS[selectedEntry.aksi]} ({selectedEntry.aksi})
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-bold ${getSeverityBadgeStyle(
                      selectedEntry.tingkat
                    )}`}
                  >
                    Tingkat: {SEVERITY_LABELS[selectedEntry.tingkat]}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {selectedEntry.judul}
                </h3>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  ID: {selectedEntry.id} · {selectedEntry.tanggalLabel} {selectedEntry.waktuLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEntry(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition cursor-pointer"
                aria-label="Tutup Detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedEntry.deskripsi}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Aktor Pelaksana
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {selectedEntry.aktorNama}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Peran: <strong className="text-slate-700 dark:text-slate-200">{ROLE_LABELS[selectedEntry.aktorRole] || selectedEntry.aktorRole}</strong> · ID: <span className="font-mono">{selectedEntry.aktorId}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Objek / Entitas Terdampak
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {selectedEntry.entitasNama}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {selectedEntry.entitasTipe} ({selectedEntry.entitasId})
                  </div>
                </div>
              </div>

              {/* Before vs After Diff Comparison */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <span>Perbandingan Kondisi Perubahan</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/60">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1">
                      Keadaan Sebelum (Before)
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 break-words font-medium">
                      {selectedEntry.nilaiSebelum || 'Tidak ada data sebelumnya (entitas baru)'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1">
                      Keadaan Sesudah (After)
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200 break-words font-medium">
                      {selectedEntry.nilaiSesudah || 'Entitas dihapus / tidak ada status lanjutan'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Integrity & Metadata Footer */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Checksum Integritas &amp; Stempel Waktu ISO
                  </div>
                  <div className="font-mono text-[11px] text-slate-800 dark:text-slate-200 truncate tabular-nums">
                    {selectedEntry.checksumIntegritas} · {selectedEntry.timestampIso}
                  </div>
                  {selectedEntry.metadataRingkas && (
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Metadata: {selectedEntry.metadataRingkas}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyChecksum(selectedEntry)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedId === selectedEntry.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Bukti Audit</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
