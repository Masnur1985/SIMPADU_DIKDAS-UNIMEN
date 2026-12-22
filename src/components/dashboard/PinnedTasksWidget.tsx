import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  SlidersHorizontal,
  Pin,
  PinOff,
  ArrowRight,
  Sparkles,
  CalendarCheck,
  Award,
  CheckCircle2,
  FileCheck,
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
  FileText,
  AlertCircle
} from 'lucide-react';
import { PinnedTaskDefinition, TaskCategory } from '../../types/dashboard';
import { PINNED_TASKS_CATALOG, getDefaultPinnedTaskIds, resolveTaskBadge } from '../../data/pinnedTasksCatalog';
import { CustomizeDashboardModal } from './CustomizeDashboardModal';
import { printSuratTugasMengajarDosen, exportBebanMengajarDosenExcel } from '../../utils/export';

interface PinnedTasksWidgetProps {
  onNavigateSubTab?: (subTab: string) => void;
  className?: string;
}

export const PinnedTasksWidget: React.FC<PinnedTasksWidgetProps> = ({
  onNavigateSubTab,
  className = ''
}) => {
  const {
    userRole,
    activeUserId,
    setActiveTab,
    dosenList,
    mahasiswaList,
    mataKuliahList,
    jadwalKuliahList,
    pertemuanList,
    tesisList,
    rekognisiList,
    logbookTesisList,
    bimbinganAkademikList,
    monthlyReports,
    edomSubmissions
  } = useApp();

  const storageKey = `simprodi_pinned_tasks_${userRole}_${activeUserId || 'default'}`;

  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to parse pinned tasks from localStorage', e);
    }
    return getDefaultPinnedTaskIds(userRole);
  });

  const [isCustomizeModalOpen, setIsCustomizeModalOpen] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Sync pinned tasks when userRole or activeUserId changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setPinnedIds(JSON.parse(stored));
      } else {
        setPinnedIds(getDefaultPinnedTaskIds(userRole));
      }
    } catch {
      setPinnedIds(getDefaultPinnedTaskIds(userRole));
    }
  }, [storageKey, userRole, activeUserId]);

  const savePinnedTasks = (newIds: string[]) => {
    setPinnedIds(newIds);
    try {
      localStorage.setItem(storageKey, JSON.stringify(newIds));
    } catch (e) {
      console.error('Failed to save pinned tasks', e);
    }
  };

  const handleQuickUnpin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = pinnedIds.filter((item) => item !== id);
    savePinnedTasks(updated);
    setFeedbackToast('Tugas dihapus dari daftar sematan');
    setTimeout(() => setFeedbackToast(null), 2500);
  };

  // State bundle for dynamic badge resolver
  const appStateBundle = useMemo(
    () => ({
      userRole,
      activeUserId,
      mahasiswaList,
      dosenList,
      mataKuliahList,
      jadwalKuliahList,
      pertemuanList,
      tesisList,
      rekognisiList,
      logbookTesisList,
      bimbinganAkademikList,
      monthlyReports,
      edomSubmissions
    }),
    [
      userRole,
      activeUserId,
      mahasiswaList,
      dosenList,
      mataKuliahList,
      jadwalKuliahList,
      pertemuanList,
      tesisList,
      rekognisiList,
      logbookTesisList,
      bimbinganAkademikList,
      monthlyReports,
      edomSubmissions
    ]
  );

  const pinnedTasks = useMemo(() => {
    return pinnedIds
      .map((id) => PINNED_TASKS_CATALOG.find((t) => t.id === id))
      .filter(Boolean) as PinnedTaskDefinition[];
  }, [pinnedIds]);

  // Execute task action or navigate
  const handleExecuteTask = (task: PinnedTaskDefinition) => {
    // 1. Direct print / export actions
    if (task.actionType === 'print_surat_tugas') {
      const currentDosen = dosenList.find((d) => d.id === activeUserId) || dosenList[0];
      const myCourses = mataKuliahList.filter((m) =>
        (m.dosenPengampuIds || []).includes(currentDosen.id) || m.koordinatorId === currentDosen.id
      );
      const mySchedules = jadwalKuliahList.filter((j) => j.dosenPengampuId === currentDosen.id);
      printSuratTugasMengajarDosen(currentDosen, myCourses, mySchedules, dosenList);
      return;
    }

    if (task.actionType === 'export_csv') {
      const currentDosen = dosenList.find((d) => d.id === activeUserId) || dosenList[0];
      const myCourses = mataKuliahList.filter((m) =>
        (m.dosenPengampuIds || []).includes(currentDosen.id) || m.koordinatorId === currentDosen.id
      );
      const mySchedules = jadwalKuliahList.filter((j) => j.dosenPengampuId === currentDosen.id);
      exportBebanMengajarDosenExcel(currentDosen, myCourses, mySchedules, dosenList);
      return;
    }

    // 2. Direct sub-tab callback if available within same view
    if (onNavigateSubTab && task.subTabDetail) {
      onNavigateSubTab(task.subTabDetail);
    }

    // 3. Dispatch role-specific event to ensure nested sub-tabs switch
    if (task.subTabDetail) {
      if (userRole === 'dosen') {
        window.dispatchEvent(new CustomEvent('switch-dosen-tab', { detail: task.subTabDetail }));
      } else if (userRole === 'kaprodi') {
        window.dispatchEvent(new CustomEvent('switch-kaprodi-tab', { detail: task.subTabDetail }));
      } else if (userRole === 'mahasiswa') {
        window.dispatchEvent(new CustomEvent('switch-mhs-tab', { detail: task.subTabDetail }));
      } else if (userRole === 'direktur') {
        window.dispatchEvent(new CustomEvent('switch-direktur-tab', { detail: task.subTabDetail }));
      } else if (userRole === 'admin') {
        window.dispatchEvent(new CustomEvent('switch-admin-tab', { detail: task.subTabDetail }));
      } else if (userRole === 'gpmf') {
        window.dispatchEvent(new CustomEvent('switch-gpmf-tab', { detail: task.subTabDetail }));
      }
    }

    // 4. Update primary tab
    if (task.targetTab) {
      setActiveTab(task.targetTab);
    }
  };

  const renderIcon = (iconName: string) => {
    const props = { className: 'w-4 h-4' };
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

  const getCategoryColor = (cat: TaskCategory) => {
    switch (cat) {
      case 'approval':
        return {
          pill: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800',
          iconBg: 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400',
          label: 'Persetujuan'
        };
      case 'report':
        return {
          pill: 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800',
          iconBg: 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400',
          label: 'Laporan & Dokumen'
        };
      case 'input':
        return {
          pill: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800',
          iconBg: 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400',
          label: 'Input & Nilai'
        };
      case 'monev':
        return {
          pill: 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-800',
          iconBg: 'bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400',
          label: 'Monev & Audit'
        };
    }
  };

  const getBadgeVariantClass = (variant: 'warning' | 'info' | 'success' | 'danger' | 'neutral') => {
    switch (variant) {
      case 'warning':
        return 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/80';
      case 'danger':
        return 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/80';
      case 'success':
        return 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/80';
      case 'info':
        return 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border-teal-200 dark:border-teal-800/80';
      case 'neutral':
      default:
        return 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className={`space-y-3.5 ${className}`}>
      {/* Widget Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-1">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
              <Pin className="w-4 h-4 text-teal-600 dark:text-teal-400 fill-teal-600 dark:fill-teal-400" />
              Tugas Tersemat & Pintasan Cepat
            </h3>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              {pinnedTasks.length} Tersemat
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pintasan prioritas ke persetujuan tertunda, pengisian nilai, dan dokumen rutin yang sering Anda gunakan.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCustomizeModalOpen(true)}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700 shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            title="Buka panel kustomisasi untuk menambah atau mengurangi pintasan tersemat"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>Kustomisasi Dasbor</span>
          </button>
        </div>
      </div>

      {/* Floating feedback toast */}
      {feedbackToast && (
        <div className="text-xs font-bold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/80 border border-teal-200 dark:border-teal-800 p-2.5 rounded-xl shadow-sm flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* Pinned Tasks Grid */}
      {pinnedTasks.length === 0 ? (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center">
          <Pin className="w-7 h-7 mx-auto text-slate-400 mb-2 opacity-50" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Belum ada tugas yang disematkan
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
            Kustomisasi beranda Anda dengan menyematkan persetujuan tertunda atau laporan penting agar dapat diakses dalam 1 klik.
          </p>
          <button
            type="button"
            onClick={() => setIsCustomizeModalOpen(true)}
            className="mt-3.5 px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" /> Kustomisasi Dasbor Sekarang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {pinnedTasks.map((task) => {
            const catStyle = getCategoryColor(task.category);
            const badge = resolveTaskBadge(task, appStateBundle);

            return (
              <div
                key={task.id}
                onClick={() => handleExecuteTask(task)}
                className="group relative p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-400 dark:hover:border-teal-600 hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {/* Top row: Category & Unpin Button */}
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${catStyle.pill}`}
                    >
                      {catStyle.label}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => handleQuickUnpin(task.id, e)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-60 group-hover:opacity-100 transition"
                      title="Lepas sematan dari beranda"
                    >
                      <PinOff className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Task Icon & Title */}
                  <div className="flex items-start gap-2.5 mt-1">
                    <div className={`p-2 rounded-xl shrink-0 ${catStyle.iconBg}`}>
                      {renderIcon(task.iconName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition line-clamp-2 leading-snug">
                        {task.shortTitle || task.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {task.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bottom row: Live Badge & 1-Click Action */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getBadgeVariantClass(
                      badge.badgeVariant
                    )}`}
                  >
                    {badge.badgeText}
                  </span>

                  <span className="text-[11px] font-bold text-teal-600 dark:text-teal-400 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    Buka <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Customization Modal */}
      <CustomizeDashboardModal
        isOpen={isCustomizeModalOpen}
        onClose={() => setIsCustomizeModalOpen(false)}
        userRole={userRole}
        activeUserId={activeUserId}
        currentPinnedIds={pinnedIds}
        onSavePinnedIds={savePinnedTasks}
        appState={appStateBundle}
      />
    </div>
  );
};
