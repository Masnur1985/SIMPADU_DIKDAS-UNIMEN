import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Check,
  Pin,
  PinOff,
  SlidersHorizontal,
  RotateCcw,
  Sparkles,
  FileCheck,
  CalendarCheck,
  Award,
  CheckCircle2,
  UserCheck,
  Printer,
  FileSpreadsheet,
  TrendingUp,
  Clock,
  Calendar,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  Upload,
  FileText
} from 'lucide-react';
import { UserRole } from '../../types';
import { PinnedTaskDefinition, TaskCategory } from '../../types/dashboard';
import { getTasksForRole, getDefaultPinnedTaskIds, resolveTaskBadge } from '../../data/pinnedTasksCatalog';

interface CustomizeDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: UserRole;
  activeUserId: string;
  currentPinnedIds: string[];
  onSavePinnedIds: (newPinnedIds: string[]) => void;
  appState: any;
}

export const CustomizeDashboardModal: React.FC<CustomizeDashboardModalProps> = ({
  isOpen,
  onClose,
  userRole,
  activeUserId,
  currentPinnedIds,
  onSavePinnedIds,
  appState
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(currentPinnedIds);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | TaskCategory>('all');
  const [showSavedToast, setShowSavedToast] = useState(false);

  // Sync state if modal reopens
  React.useEffect(() => {
    if (isOpen) {
      setSelectedIds(currentPinnedIds);
      setSearchQuery('');
      setActiveCategoryFilter('all');
    }
  }, [isOpen, currentPinnedIds]);

  const allAvailableTasks = useMemo(() => {
    return getTasksForRole(userRole);
  }, [userRole]);

  const filteredTasks = useMemo(() => {
    return allAvailableTasks.filter((t) => {
      const matchCategory = activeCategoryFilter === 'all' || t.category === activeCategoryFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.shortTitle && t.shortTitle.toLowerCase().includes(q)) ||
        t.description.toLowerCase().includes(q);
      return matchCategory && matchSearch;
    });
  }, [allAvailableTasks, activeCategoryFilter, searchQuery]);

  if (!isOpen) return null;

  const handleTogglePin = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleApplyPreset = (type: 'default' | 'approvals' | 'reports' | 'clear') => {
    if (type === 'default') {
      setSelectedIds(getDefaultPinnedTaskIds(userRole));
    } else if (type === 'approvals') {
      const approvalIds = allAvailableTasks.filter((t) => t.category === 'approval').map((t) => t.id);
      setSelectedIds(approvalIds);
    } else if (type === 'reports') {
      const reportIds = allAvailableTasks.filter((t) => t.category === 'report').map((t) => t.id);
      setSelectedIds(reportIds);
    } else if (type === 'clear') {
      setSelectedIds([]);
    }
  };

  const handleSave = () => {
    onSavePinnedIds(selectedIds);
    setShowSavedToast(true);
    setTimeout(() => {
      setShowSavedToast(false);
      onClose();
    }, 400);
  };

  const renderIcon = (iconName: string) => {
    const props = { className: 'w-5 h-5' };
    switch (iconName) {
      case 'CalendarCheck':
        return <CalendarCheck {...props} />;
      case 'Award':
        return <Award {...props} />;
      case 'CheckCircle2':
        return <CheckCircle2 {...props} />;
      case 'FileCheck':
        return <FileCheck {...props} />;
      case 'UserCheck':
        return <UserCheck {...props} />;
      case 'Printer':
        return <Printer {...props} />;
      case 'FileSpreadsheet':
        return <FileSpreadsheet {...props} />;
      case 'TrendingUp':
        return <TrendingUp {...props} />;
      case 'Clock':
        return <Clock {...props} />;
      case 'Calendar':
        return <Calendar {...props} />;
      case 'ShieldCheck':
        return <ShieldCheck {...props} />;
      case 'BookOpen':
        return <BookOpen {...props} />;
      case 'GraduationCap':
        return <GraduationCap {...props} />;
      case 'Upload':
        return <Upload {...props} />;
      case 'FileText':
        return <FileText {...props} />;
      default:
        return <Sparkles {...props} />;
    }
  };

  const getCategoryLabel = (cat: TaskCategory) => {
    switch (cat) {
      case 'approval':
        return 'Persetujuan / Approval';
      case 'report':
        return 'Laporan & Cetak';
      case 'input':
        return 'Input & Evaluasi';
      case 'monev':
        return 'Monev & Audit';
    }
  };

  const getCategoryBadgeClass = (cat: TaskCategory) => {
    switch (cat) {
      case 'approval':
        return 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800';
      case 'report':
        return 'text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800';
      case 'input':
        return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800';
      case 'monev':
        return 'text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 border-purple-200 dark:border-purple-800';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Kustomisasi Beranda & Tugas Tersemat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pilih persetujuan, modul nilai, atau laporan yang ingin disematkan di halaman depan Anda.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Search, Filters, and Presets */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-4 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari tugas, modul, laporan, atau persetujuan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
            </div>

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              <button
                type="button"
                onClick={() => handleApplyPreset('default')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700 dark:hover:bg-teal-950 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700 transition whitespace-nowrap flex items-center gap-1.5"
                title="Gunakan kombinasi standar yang disarankan untuk peran ini"
              >
                <Sparkles className="w-3.5 h-3.5 text-teal-600" /> Standar Rekomendasi
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('approvals')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950 dark:hover:text-amber-300 border border-slate-200 dark:border-slate-700 transition whitespace-nowrap"
                title="Semua tugas kategori persetujuan dan verifikasi"
              >
                Fokus Persetujuan
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('reports')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950 dark:hover:text-blue-300 border border-slate-200 dark:border-slate-700 transition whitespace-nowrap"
                title="Semua dokumen cetak dan laporan rutin"
              >
                Fokus Laporan
              </button>
              <button
                type="button"
                onClick={() => handleApplyPreset('clear')}
                className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition whitespace-nowrap flex items-center gap-1"
                title="Hapus semua sematan"
              >
                <RotateCcw className="w-3 h-3" /> Bersihkan
              </button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            <button
              onClick={() => setActiveCategoryFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeCategoryFilter === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Semua Modul ({allAvailableTasks.length})
            </button>
            <button
              onClick={() => setActiveCategoryFilter('approval')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeCategoryFilter === 'approval'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Persetujuan & Verifikasi
            </button>
            <button
              onClick={() => setActiveCategoryFilter('report')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeCategoryFilter === 'report'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Laporan & Ekspor
            </button>
            <button
              onClick={() => setActiveCategoryFilter('input')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeCategoryFilter === 'input'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Input & Evaluasi
            </button>
            <button
              onClick={() => setActiveCategoryFilter('monev')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                activeCategoryFilter === 'monev'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Monev Mutu
            </button>
          </div>
        </div>

        {/* Task Selection List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">Tidak ada tugas yang sesuai dengan pencarian.</p>
              <p className="text-xs mt-1">Coba kata kunci lain atau pilih kategori "Semua Modul".</p>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const isPinned = selectedIds.includes(task.id);
              const badge = resolveTaskBadge(task, appState);

              return (
                <div
                  key={task.id}
                  onClick={() => handleTogglePin(task.id)}
                  className={`p-4 rounded-2xl border transition cursor-pointer flex items-start gap-4 ${
                    isPinned
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-300 dark:border-teal-700/80 shadow-xs'
                      : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {/* Category / Icon */}
                  <div
                    className={`p-3 rounded-2xl shrink-0 ${
                      isPinned
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {renderIcon(task.iconName)}
                  </div>

                  {/* Task Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${getCategoryBadgeClass(task.category)}`}>
                        {getCategoryLabel(task.category)}
                      </span>
                      {badge.badgeText && (
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          · {badge.badgeText}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {task.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {task.description}
                    </p>
                  </div>

                  {/* Pin Status Action Button */}
                  <div className="shrink-0 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePin(task.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        isPinned
                          ? 'bg-teal-600 text-white shadow-sm hover:bg-teal-700'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600'
                      }`}
                    >
                      {isPinned ? (
                        <>
                          <Pin className="w-3.5 h-3.5 fill-current" />
                          <span>Tersemat</span>
                        </>
                      ) : (
                        <>
                          <PinOff className="w-3.5 h-3.5 text-slate-400" />
                          <span>Sematkan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-400 text-center sm:text-left">
            <strong className="text-slate-900 dark:text-white font-mono">{selectedIds.length}</strong> tugas akan disematkan di beranda Anda. Preferensi tersimpan otomatis.
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Simpan & Terapkan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
