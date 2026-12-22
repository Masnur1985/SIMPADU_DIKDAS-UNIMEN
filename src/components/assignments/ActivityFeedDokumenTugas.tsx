import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { LogAktivitasDokumenTugas, TipeAktivitasDokumen } from '../../types';
import {
  Activity,
  FileUp,
  RefreshCw,
  Trash2,
  Download,
  MessageSquare,
  Search,
  Filter,
  Clock,
  BookOpen,
  User,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Layers,
  Calendar,
  Eye,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { isInstrumenSoalUploadedByDosen, downloadDataUrlFile } from '../../utils/documentAccess';

interface ActivityFeedDokumenTugasProps {
  role?: 'dosen' | 'kaprodi' | 'all';
  currentDosenId?: string;
  selectedCourseKode?: string;
  compact?: boolean;
  maxItems?: number;
  title?: string;
  subtitle?: string;
  onNavigateToCourse?: (kode: string) => void;
  onSelectDocPreview?: (docId: string) => void;
}

export const ActivityFeedDokumenTugas: React.FC<ActivityFeedDokumenTugasProps> = ({
  role = 'dosen',
  currentDosenId,
  selectedCourseKode,
  compact = false,
  maxItems,
  title,
  subtitle,
  onNavigateToCourse,
  onSelectDocPreview
}) => {
  const {
    logAktivitasDokumenList,
    dokumenTugasKuliahList,
    mataKuliahList,
    catatUnduhanDokumenTugas
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | TipeAktivitasDokumen>('all');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>(selectedCourseKode || 'all');
  const [downloadSuccessNotice, setDownloadSuccessNotice] = useState<string | null>(null);

  // Helper formatting relative time
  const getRelativeTimeDisplay = (isoTimestamp: string, fallback?: string): string => {
    if (fallback && fallback !== 'Baru saja') return fallback;
    try {
      const now = new Date();
      const past = new Date(isoTimestamp);
      const diffMs = now.getTime() - past.getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHour = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHour / 24);

      if (diffSec < 45) return 'Baru saja';
      if (diffMin < 60) return `${diffMin} menit lalu`;
      if (diffHour < 24) return `${diffHour} jam lalu`;
      if (diffDay === 1) return 'Kemarin';
      if (diffDay < 7) return `${diffDay} hari lalu`;
      return past.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return fallback || 'Baru saja';
    }
  };

  // Filtered Activity List
  const filteredActivities = useMemo(() => {
    return logAktivitasDokumenList.filter((act) => {
      // Course filter
      if (selectedCourseFilter !== 'all' && act.mataKuliahKode !== selectedCourseFilter) {
        return false;
      }
      // Type filter
      if (selectedTypeFilter !== 'all' && act.tipe !== selectedTypeFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchSearch =
          act.judulAktivitas.toLowerCase().includes(q) ||
          act.detail.toLowerCase().includes(q) ||
          act.mataKuliahKode.toLowerCase().includes(q) ||
          act.mataKuliahNama.toLowerCase().includes(q) ||
          act.pelakuNama.toLowerCase().includes(q) ||
          (act.namaDokumen || '').toLowerCase().includes(q);
        if (!matchSearch) return false;
      }
      return true;
    });
  }, [logAktivitasDokumenList, selectedCourseFilter, selectedTypeFilter, searchQuery]);

  const displayList = maxItems ? filteredActivities.slice(0, maxItems) : filteredActivities;

  // Type metadata helper
  const getTypeMeta = (tipe: TipeAktivitasDokumen) => {
    switch (tipe) {
      case 'UNGGAH_BARU':
        return {
          label: 'Unggah Baru',
          icon: <FileUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
          badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
          dotColor: 'bg-emerald-500'
        };
      case 'PEMBARUAN_DOKUMEN':
        return {
          label: 'Pembaruan',
          icon: <RefreshCw className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
          badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border-amber-200 dark:border-amber-800',
          dotColor: 'bg-amber-500'
        };
      case 'UNDUHAN_MAHASISWA':
        return {
          label: 'Unduhan Mahasiswa',
          icon: <Download className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
          badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300 border-teal-200 dark:border-teal-800',
          dotColor: 'bg-teal-500'
        };
      case 'KOMENTAR_BARU':
        return {
          label: 'Diskusi / Tanya Jawab',
          icon: <MessageSquare className="w-4 h-4 text-purple-600 dark:text-purple-400" />,
          badgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300 border-purple-200 dark:border-purple-800',
          dotColor: 'bg-purple-500'
        };
      case 'HAPUS_DOKUMEN':
        return {
          label: 'Dihapus',
          icon: <Trash2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
          badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 border-rose-200 dark:border-rose-800',
          dotColor: 'bg-rose-500'
        };
      default:
        return {
          label: 'Aktivitas',
          icon: <Activity className="w-4 h-4 text-slate-600 dark:text-slate-400" />,
          badgeClass: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200',
          dotColor: 'bg-slate-500'
        };
    }
  };

  const handleDownloadFromFeed = (docId?: string) => {
    if (!docId) return;
    const doc = dokumenTugasKuliahList.find((d) => d.id === docId);
    if (!doc || !isInstrumenSoalUploadedByDosen(doc)) return;

    catatUnduhanDokumenTugas(doc.id);
    if (doc.fileData && doc.fileData.startsWith('data:')) {
      downloadDataUrlFile(doc.fileData, doc.namaFile);
    } else if (doc.fileUrl || doc.tautanEksternal) {
      const targetUrl = doc.fileUrl || doc.tautanEksternal || '';
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const docContent = `========================================================================
UNIVERSITAS MUHAMMADIYAH ENREKANG - DIREKTORAT PASCASARJANA
PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR
========================================================================
DOKUMEN RESMI TUGAS PERKULIAHAN BERBASIS OBE
Mata Kuliah     : [${doc.mataKuliahKode}] ${doc.mataKuliahNama}
Dosen Pengampu  : ${doc.dosenNama}
Kategori Asesmen: ${doc.kategori.toUpperCase()}
Pertemuan Ke    : Pertemuan ${doc.pertemuan}
Bobot Penilaian : ${doc.bobotPersen}%
Tenggat Waktu   : ${doc.tenggatWaktu.replace('T', ' ')} WITA
Target CPMK     : ${(doc.cpmkTarget || []).join(', ')}
------------------------------------------------------------------------
JUDUL PENUGASAN:
${doc.judul}

PETUNJUK & DESKRIPSI:
${doc.deskripsi}
========================================================================`;
      const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.namaFile || `Tugas_${doc.mataKuliahKode}_${doc.kategori}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    setDownloadSuccessNotice(`Dokumen "${doc.namaFile}" berhasil diunduh langsung dari feed aktivitas.`);
    setTimeout(() => setDownloadSuccessNotice(null), 3500);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header Feed */}
      <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-50 via-teal-50/20 to-emerald-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Live Real-Time Activity Feed
            </span>
            {role === 'kaprodi' && (
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Visibilitas Kaprodi
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            {title || 'Feed Aktivitas & Log Dokumen Tugas Kuliah'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            {subtitle ||
              'Pemantauan waktu-nyata terhadap unggahan naskah tugas 6 asesmen, revisi panduan, aktivitas unduhan mahasiswa, dan diskusi interaktif dosen.'}
          </p>
        </div>

        {/* Summary Counter Pill */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs shadow-sm flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-600" />
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {filteredActivities.length} Aktivitas
            </span>
          </div>
        </div>
      </div>

      {/* Filter Bar (if not compact mode) */}
      {!compact && (
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aktivitas, dokumen, dosen, atau mahasiswa..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Type Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('all')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                selectedTypeFilter === 'all'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('UNGGAH_BARU')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                selectedTypeFilter === 'UNGGAH_BARU'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Unggah Baru
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('PEMBARUAN_DOKUMEN')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                selectedTypeFilter === 'PEMBARUAN_DOKUMEN'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Pembaruan
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('UNDUHAN_MAHASISWA')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                selectedTypeFilter === 'UNDUHAN_MAHASISWA'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Unduhan Mahasiswa
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('KOMENTAR_BARU')}
              className={`px-2.5 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                selectedTypeFilter === 'KOMENTAR_BARU'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Diskusi
            </button>
          </div>

          {/* Course Selector */}
          <select
            value={selectedCourseFilter}
            onChange={(e) => setSelectedCourseFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200"
          >
            <option value="all">Semua Mata Kuliah ({mataKuliahList.length})</option>
            {mataKuliahList.map((m) => (
              <option key={m.kode} value={m.kode}>
                [{m.kode}] {m.nama}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Toast Notice */}
      {downloadSuccessNotice && (
        <div className="mx-5 mt-4 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{downloadSuccessNotice}</span>
        </div>
      )}

      {/* Activity Timeline List */}
      <div className="p-5 sm:p-6 space-y-3.5">
        {displayList.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Activity className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-500">
              Tidak ada catatan aktivitas dokumen yang sesuai dengan kriteria filter saat ini.
            </p>
          </div>
        ) : (
          displayList.map((act) => {
            const meta = getTypeMeta(act.tipe);
            const matchedDoc = act.dokumenId
              ? dokumenTugasKuliahList.find((d) => d.id === act.dokumenId)
              : dokumenTugasKuliahList.find(
                  (d) => d.mataKuliahKode === act.mataKuliahKode && d.kategori === act.kategoriTugas
                );

            return (
              <div
                key={act.id}
                className="p-4 rounded-2xl bg-slate-50/70 hover:bg-slate-50 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/60 transition group flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
              >
                {/* Left Side: Avatar + Details */}
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm shrink-0 mt-0.5">
                    {meta.icon}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      {act.kategoriTugas && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                          {act.kategoriTugas}
                        </span>
                      )}
                      {act.pertemuan && (
                        <span className="text-[10px] font-bold text-slate-500">
                          • Pertemuan {act.pertemuan}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-medium">
                        • {getRelativeTimeDisplay(act.timestamp, act.waktuRelatif)}
                      </span>
                    </div>

                    <h4 className="text-sm font-black text-slate-900 dark:text-white leading-tight">
                      {act.judulAktivitas}
                    </h4>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {act.detail}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        [{act.mataKuliahKode}] {act.mataKuliahNama}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500 font-medium flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-400" />
                        <strong>{act.pelakuNama}</strong> ({act.pelakuRole.toUpperCase()})
                      </span>
                      {act.namaDokumen && (
                        <>
                          <span className="text-slate-400">•</span>
                          <span className="font-mono text-[10px] text-slate-500 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                            {act.namaDokumen}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Quick Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0 sm:self-center pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/50 dark:border-slate-700/50 justify-end">
                  {matchedDoc && isInstrumenSoalUploadedByDosen(matchedDoc) ? (
                    <button
                      type="button"
                      onClick={() => handleDownloadFromFeed(matchedDoc.id)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[11px] border border-slate-200 dark:border-slate-700 transition flex items-center gap-1 shadow-sm cursor-pointer"
                      title={`Unduh berkas ${matchedDoc.namaFile}`}
                    >
                      <Download className="w-3.5 h-3.5 text-teal-600" />
                      <span>Unduh Berkas</span>
                    </button>
                  ) : matchedDoc ? (
                    <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 font-semibold text-[11px] border border-slate-200 dark:border-slate-700 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>Belum Diunggah Dosen</span>
                    </span>
                  ) : null}

                  {onNavigateToCourse && (
                    <button
                      type="button"
                      onClick={() => onNavigateToCourse(act.mataKuliahKode)}
                      className="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-bold text-[11px] transition flex items-center gap-1 cursor-pointer"
                      title="Buka Mata Kuliah Terkait"
                    >
                      <span>Lihat MK</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info / Live Sync Banner */}
      <div className="p-3.5 px-6 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Feed terhubung langsung dengan SIMPRODI S2 Pendidikan Dasar UNIMEN</span>
        </div>
        <span className="font-bold text-slate-600 dark:text-slate-300">
          Otomatis sinkron antar-role (Dosen, Mahasiswa, Kaprodi)
        </span>
      </div>
    </div>
  );
};
