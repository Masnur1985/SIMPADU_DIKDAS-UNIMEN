import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Bell, 
  BellRing,
  Moon, 
  Sun, 
  RefreshCw, 
  Calendar, 
  AlertTriangle,
  GraduationCap,
  User,
  LogOut,
  Clock,
  Check,
  Trash2,
  ExternalLink,
  ChevronRight,
  FileText,
  BarChart2,
  FileSignature,
  Volume2,
  VolumeX,
  Radio,
  Sparkles,
  Info,
  CheckCircle2,
  ArrowRight,
  X,
  BookOpen,
  Database,
  ShieldCheck,
  Layers,
  Activity
} from 'lucide-react';
import { NotificationItem } from '../types';

interface NavbarProps {
  onOpenSyncModal: () => void;
  onOpenCalendarModal: () => void;
  onOpenAuthStudentModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSyncModal, onOpenCalendarModal }) => {
  const {
    userRole,
    dosenList,
    mahasiswaList,
    adminProfile,
    activeUserId,
    darkMode,
    toggleDarkMode,
    showToast,
    notifications,
    addNotification,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    lastSyncTime,
    triggerDeviceSync,
    setActiveTab,
    logout,
    tesisList,
    logbookTesisList,
    pertemuanList,
    nilaiMahasiswaList,
    sinkronisasiSemuaDatabase,
  } = useApp();

  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [filterCategory, setFilterCategory] = useState<'all' | 'cpmk' | 'tesis' | 'logbook' | 'urgent'>('all');
  const [filterScope, setFilterScope] = useState<'myRole' | 'all'>('myRole');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    return localStorage.getItem('simprodi_notif_sound') !== 'disabled';
  });
  const [activeToast, setActiveToast] = useState<NotificationItem | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');

  // Interactive Multi-Stage Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStage, setSyncStage] = useState('Semua Data Terkini');
  const [syncProgress, setSyncProgress] = useState(100);
  const [showSyncPopover, setShowSyncPopover] = useState(false);
  const [syncSuccessToast, setSyncSuccessToast] = useState<{
    show: boolean;
    message: string;
    details?: any;
  } | null>(null);

  // Background auto-sync interval (every 45s) for multi-user / cross-device parity without notification spam
  useEffect(() => {
    const timer = setInterval(() => {
      triggerDeviceSync(true);
    }, 45000);
    return () => clearInterval(timer);
  }, [triggerDeviceSync]);

  const handleExecuteInteractiveSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncProgress(15);
    setSyncStage('Memeriksa Modul Database...');

    await new Promise((resolve) => setTimeout(resolve, 300));
    setSyncProgress(38);
    setSyncStage('Sinkronisasi Presensi & RPS (16 Pertemuan)...');

    await new Promise((resolve) => setTimeout(resolve, 350));
    setSyncProgress(68);
    setSyncStage('Sinkronisasi Nilai Asesmen, Survei & PPEPP...');

    await new Promise((resolve) => setTimeout(resolve, 350));
    setSyncProgress(88);
    setSyncStage('Sinkronisasi Milestone Tesis & Cloud Firestore...');

    await new Promise((resolve) => setTimeout(resolve, 350));
    const syncRes = sinkronisasiSemuaDatabase();
    triggerDeviceSync(true);

    setSyncProgress(100);
    setSyncStage('Semua Data Terverifikasi & Sinkron!');
    setIsSyncing(false);
    playChime();

    setSyncSuccessToast({
      show: true,
      message: 'Sinkronisasi Selesai: Modul Presensi, Nilai, Tesis & Logbook terverifikasi terkini!',
      details: syncRes.details,
    });

    setTimeout(() => {
      setSyncSuccessToast(null);
    }, 5500);
  };

  // Live Clock updater for real-time status
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WITA'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Web Audio chime synthesizer
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15); // A5
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.15); // A5
      osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.35); // D6

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      
      osc1.start(now);
      osc1.stop(now + 0.18);
      osc2.start(now + 0.15);
      osc2.stop(now + 0.4);
    } catch {
      // AudioContext policy fallback
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem('simprodi_notif_sound', next ? 'enabled' : 'disabled');
    if (next) playChime();
  };

  // Dynamic Thesis & Logbook deadline alerts computed from live data (integrated with MahasiswaDashboardView)
  const dynamicThesisLogbookAlerts = useMemo<NotificationItem[]>(() => {
    const alerts: NotificationItem[] = [];

    if (userRole === 'mahasiswa') {
      const currentMhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];
      if (!currentMhs) return alerts;

      const myTesis = tesisList.find((t) => t.mahasiswaId === currentMhs.id);
      const myLogbooks = (logbookTesisList || []).filter((l) => l.mahasiswaId === currentMhs.id);

      // 1. Sempro Submission Deadline Alert
      if (!myTesis || !myTesis.tahapSempro || myTesis.tahapSempro.status !== 'Lulus') {
        alerts.push({
          id: `auto-tesis-sempro-${currentMhs.id}`,
          title: 'Tenggat Unggah Draf Seminar Proposal (Sempro)',
          message: 'Batas akhir unggahan berkas draf Bab I - III dan persetujuan pembimbing untuk pendaftaran Sempro dijadwalkan pada 15 November 2026.',
          type: 'reminder',
          category: 'tesis',
          targetRole: 'mahasiswa',
          deadline: '15 Nov 2026, 23:59 WITA',
          urgent: true,
          sisaWaktu: 'Sisa 5 Hari',
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'milestone-tesis'
        });
      }

      // 2. Semhas Submission Deadline Alert (If Sempro passed)
      if (myTesis?.tahapSempro?.status === 'Lulus' && (!myTesis?.tahapSemhas || myTesis.tahapSemhas.status !== 'Lulus')) {
        alerts.push({
          id: `auto-tesis-semhas-${currentMhs.id}`,
          title: 'Tenggat Pengumpulan Draf Hasil Riset (Semhas)',
          message: 'Batas verifikasi draf hasil penelitian Bab IV - V dan instrumen uji lapangan ditutup pada 20 Desember 2026.',
          type: 'reminder',
          category: 'tesis',
          targetRole: 'mahasiswa',
          deadline: '20 Des 2026, 23:59 WITA',
          urgent: true,
          sisaWaktu: 'Sisa 14 Hari',
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'milestone-tesis'
        });
      }

      // 3. Ujian Tutup Deadline Alert (If Semhas passed)
      if (myTesis?.tahapSemhas?.status === 'Lulus' && (!myTesis?.tahapUjianTutup || myTesis.tahapUjianTutup.status !== 'Lulus')) {
        alerts.push({
          id: `auto-tesis-tutup-${currentMhs.id}`,
          title: 'Tenggat Pendaftaran Ujian Tutup / Sidang Magister',
          message: 'Periode pendaftaran Sidang Tertutup Naskah Final Tesis Semester Gasal 2026/2027 dibuka hingga 25 Januari 2027.',
          type: 'reminder',
          category: 'tesis',
          targetRole: 'mahasiswa',
          deadline: '25 Jan 2027, 23:59 WITA',
          urgent: false,
          sisaWaktu: 'Sisa 28 Hari',
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'milestone-tesis'
        });
      }

      // 4. Turnitin Similarity Alert
      if (myTesis?.turnitinSimilarity && myTesis.turnitinSimilarity > 20) {
        alerts.push({
          id: `auto-turnitin-warning-${currentMhs.id}`,
          title: `⚠️ Peringatan Plagiarisme: Turnitin ${myTesis.turnitinSimilarity}%`,
          message: `Indeks kesamaan Turnitin Anda (${myTesis.turnitinSimilarity}%) melebihi ambang batas toleransi maksimal S2 Pendas (20%). Segera lakukan parafrase sebelum pendaftaran sidang!`,
          type: 'thesis',
          category: 'tesis',
          targetRole: 'mahasiswa',
          deadline: 'Sebelum Registrasi Ujian',
          urgent: true,
          sisaWaktu: 'Segera Revisi!',
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'milestone-tesis'
        });
      }

      // 5. Kuota Minimal Logbook Bimbingan Tesis (Standar min. 8 sesi)
      const approvedCount = myLogbooks.filter((l) => l.statusReview === 'Disetujui Pembimbing').length;
      if (myLogbooks.length < 8) {
        alerts.push({
          id: `auto-logbook-kuota-${currentMhs.id}`,
          title: `Batas Minimal Logbook Bimbingan (${myLogbooks.length}/8 Sesi)`,
          message: `Standar Prodi S2 Pendas mewajibkan minimal 8 sesi bimbingan logbook aktif sebelum registrasi ujian tesis. Anda baru mencatat ${myLogbooks.length} sesi (${approvedCount} telah disetujui pembimbing).`,
          type: 'reminder',
          category: 'logbook',
          targetRole: 'mahasiswa',
          deadline: 'Sebelum Semhas / Tutup',
          urgent: myLogbooks.length < 4,
          sisaWaktu: `${8 - myLogbooks.length} Sesi Lagi`,
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'logbook-tesis'
        });
      }

      // 6. Revisi Logbook dari Pembimbing
      const revisionEntries = myLogbooks.filter((l) => l.statusReview === 'Revisi Diperlukan');
      if (revisionEntries.length > 0) {
        const latestRev = revisionEntries[0];
        alerts.push({
          id: `auto-logbook-revisi-${latestRev.id}`,
          title: `🚨 Catatan Revisi Logbook Pembimbing (Minggu ke-${latestRev.mingguKe})`,
          message: `Pembimbing memberikan catatan revisi pada ${latestRev.babTarget || 'Tesis'}. Mohon periksa umpan balik dan submit ulang perbaikan logbook.`,
          type: 'reminder',
          category: 'logbook',
          targetRole: 'mahasiswa',
          deadline: 'Maks. 3 Hari Pasca Bimbingan',
          urgent: true,
          sisaWaktu: 'Perlu Revisi',
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'logbook-tesis'
        });
      }

      // 7. Pengingat Logbook Mingguan
      alerts.push({
        id: `auto-logbook-weekly-${currentMhs.id}`,
        title: '⏰ Pengingat Rutin Logbook Mingguan Tesis',
        message: 'Pastikan perkembangan riset, konsultasi pembimbing, dan progres bab tesis dicatat secara teratur di Logbook Digital setiap pekan.',
        type: 'reminder',
        category: 'logbook',
        targetRole: 'mahasiswa',
        deadline: 'Setiap Pekan, 23:59 WITA',
        urgent: false,
        sisaWaktu: 'Mingguan',
        timestamp: 'Otomatis Sistem',
        read: false,
        actionUrl: 'logbook-tesis'
      });
    }

    // Role Dosen / Kaprodi Alerts
    if (userRole === 'dosen' || userRole === 'kaprodi') {
      const pendingReviewLogbooks = (logbookTesisList || []).filter(
        (l) => l.statusReview === 'Menunggu Review' || l.statusReview === 'Sedang Direview'
      );
      if (pendingReviewLogbooks.length > 0) {
        alerts.push({
          id: `auto-dosen-logbook-pending`,
          title: `📝 Antrean Verifikasi Logbook Tesis (${pendingReviewLogbooks.length} Mahasiswa)`,
          message: `Terdapat ${pendingReviewLogbooks.length} catatan logbook bimbingan tesis mahasiswa menunggu review, catatan revisi, dan paraf pembimbing Anda.`,
          type: 'reminder',
          category: 'logbook',
          targetRole: 'dosen',
          deadline: 'Prioritas Pekan Ini',
          urgent: true,
          sisaWaktu: `${pendingReviewLogbooks.length} Menunggu`,
          timestamp: 'Otomatis Sistem',
          read: false,
          actionUrl: 'logbook-tesis'
        });
      }

      alerts.push({
        id: `auto-dosen-tesis-deadline`,
        title: 'Tenggat Verifikasi Kelayakan Draf Tesis Mahasiswa',
        message: 'Batas verifikasi persetujuan draf proposal dan hasil riset mahasiswa bimbingan untuk gelombang 1 ditutup pada 15 November 2026.',
        type: 'reminder',
        category: 'tesis',
        targetRole: 'dosen',
        deadline: '15 Nov 2026, 23:59 WITA',
        urgent: false,
        sisaWaktu: 'Sisa 5 Hari',
        timestamp: 'Otomatis Sistem',
        read: false,
        actionUrl: 'tugas-akhir'
      });
    }

    return alerts;
  }, [userRole, activeUserId, mahasiswaList, tesisList, logbookTesisList]);

  // Combine static and live dynamic notifications
  const allMergedNotifs = useMemo(() => {
    const existingIds = new Set(notifications.map((n) => n.id));
    const newAlerts = dynamicThesisLogbookAlerts.filter((a) => !existingIds.has(a.id));
    return [...newAlerts, ...notifications];
  }, [notifications, dynamicThesisLogbookAlerts]);

  // Filter notifications by role & category
  const roleRelevantNotifs = useMemo(() => {
    if (filterScope === 'all') return allMergedNotifs;
    return allMergedNotifs.filter((n) => {
      if (!n.targetRole || n.targetRole === 'all') return true;
      if (userRole === 'admin') return true;
      if (userRole === 'kaprodi' || userRole === 'direktur' || userRole === 'gpmf') return true;
      return n.targetRole === userRole;
    });
  }, [allMergedNotifs, filterScope, userRole]);

  const displayedNotifs = useMemo(() => {
    return roleRelevantNotifs.filter((n) => {
      if (filterCategory === 'cpmk') return n.category === 'cpmk';
      if (filterCategory === 'tesis') return n.category === 'tesis';
      if (filterCategory === 'logbook') return n.category === 'logbook';
      if (filterCategory === 'urgent') return n.urgent === true;
      return true;
    });
  }, [roleRelevantNotifs, filterCategory]);

  const unreadCount = useMemo(() => {
    return roleRelevantNotifs.filter((n) => !n.read).length;
  }, [roleRelevantNotifs]);

  const urgentCount = useMemo(() => {
    return roleRelevantNotifs.filter((n) => n.urgent && !n.read).length;
  }, [roleRelevantNotifs]);

  const cpmkDeadlineCount = useMemo(() => {
    return roleRelevantNotifs.filter((n) => n.category === 'cpmk').length;
  }, [roleRelevantNotifs]);

  const tesisDeadlineCount = useMemo(() => {
    return roleRelevantNotifs.filter((n) => n.category === 'tesis').length;
  }, [roleRelevantNotifs]);

  const logbookDeadlineCount = useMemo(() => {
    return roleRelevantNotifs.filter((n) => n.category === 'logbook').length;
  }, [roleRelevantNotifs]);

  // Current user label
  const currentUserDisplay = () => {
    if (userRole === 'admin') {
      return { name: adminProfile.nama, roleTitle: 'Admin / Staf Akademik' };
    }
    if (userRole === 'gpmf') {
      return { name: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.', roleTitle: 'Ketua GPMF Pascasarjana' };
    }
    if (userRole === 'kaprodi') {
      const d = dosenList.find((x) => x.id === 'dos-1');
      return { name: (d?.nama || 'Dr. Masnur') + ', ' + (d?.gelar || 'M.Pd.'), roleTitle: 'Ketua Program Studi S2' };
    }
    if (userRole === 'direktur') {
      const d = dosenList.find((x) => x.id === 'dos-2');
      return { name: (d?.nama || 'Dr. Drs. Yunus Busa') + ', ' + (d?.gelar || 'M.Si.'), roleTitle: 'Direktur Program Pascasarjana' };
    }
    if (userRole === 'dosen') {
      const d = dosenList.find((x) => x.id === activeUserId) || dosenList[0];
      return { name: (d?.nama || 'Dosen Pengampu') + ', ' + (d?.gelar || 'M.Pd.'), roleTitle: 'Dosen Pengampu / Pembimbing' };
    }
    const m = mahasiswaList.find((x) => x.id === activeUserId) || mahasiswaList[0];
    return { name: m?.nama || 'Mahasiswa S2', roleTitle: `Mahasiswa S2 (${m?.nim || '2025092001'})` };
  };

  const user = currentUserDisplay();

  // Action dispatcher when user clicks notification
  const handleNotificationAction = (n: NotificationItem) => {
    markNotificationAsRead(n.id);
    setShowNotifDropdown(false);

    if (n.actionUrl) {
      if (n.actionUrl === 'milestone-tesis') {
        if (userRole === 'mahasiswa') {
          setActiveTab('milestone-tesis');
          window.dispatchEvent(new CustomEvent('switch-mhs-tab', { detail: 'milestone-tesis' }));
        } else {
          setActiveTab('tugas-akhir');
        }
        return;
      }

      if (n.actionUrl === 'logbook-tesis') {
        if (userRole === 'mahasiswa') {
          setActiveTab('logbook-tesis');
          window.dispatchEvent(new CustomEvent('switch-mhs-tab', { detail: 'logbook-tesis' }));
        } else if (userRole === 'dosen') {
          setActiveTab('logbook-tesis');
        } else {
          setActiveTab('tugas-akhir');
        }
        return;
      }

      // Map to correct tab
      if (n.actionUrl === 'evaluasi-edom' || n.title.includes('EDOM') || n.message.includes('EDOM')) {
        if (userRole === 'mahasiswa') {
          setActiveTab('edom-mahasiswa');
        } else if (userRole === 'gpmf') {
          setActiveTab('edom-monev');
        } else {
          setActiveTab(n.actionUrl);
        }
        return;
      }

      if (n.category === 'cpmk') {
        if (userRole === 'dosen') {
          setActiveTab('penilaian');
        } else if (userRole === 'mahasiswa') {
          setActiveTab('penilaian');
        } else {
          setActiveTab(n.actionUrl);
        }
      } else if (n.category === 'tesis') {
        if (userRole === 'dosen') {
          setActiveTab('tugas-akhir');
        } else if (userRole === 'mahasiswa') {
          setActiveTab('milestone-tesis');
          window.dispatchEvent(new CustomEvent('switch-mhs-tab', { detail: 'milestone-tesis' }));
        } else {
          setActiveTab('tugas-akhir');
        }
      } else if (n.category === 'logbook') {
        if (userRole === 'dosen') {
          setActiveTab('logbook-tesis');
        } else if (userRole === 'mahasiswa') {
          setActiveTab('logbook-tesis');
          window.dispatchEvent(new CustomEvent('switch-mhs-tab', { detail: 'logbook-tesis' }));
        } else {
          setActiveTab('tugas-akhir');
        }
      } else {
        setActiveTab(n.actionUrl);
      }
    }
  };

  // Real-Time Trigger Simulation for Testing
  const handleSimulateRealTimeAlert = () => {
    const isDosen = userRole === 'dosen' || userRole === 'kaprodi';
    const alertId = 'sim-' + Date.now();

    const title = isDosen
      ? '🚨 PERINGATAN REAL-TIME: Batas Asesmen CPMK & Draf Bab Tesis!'
      : '🚨 PERINGATAN REAL-TIME: Tenggat Unggah Portofolio CPMK & Logbook!';

    const message = isDosen
      ? 'Sistem mendeteksi 8 mahasiswa belum dinilai rubrik CPMK-1 & CPMK-2 (MKPKP011301), serta draf Bab IV Ahmad Faisal menunggu verifikasi review pembimbing (Sisa 12 Jam).'
      : 'Peringatan otomatis: Batas waktu unggahan artefak tugas CPMK-3 dan logbook bimbingan tesis minggu ke-6 akan ditutup dalam 12 jam (Pukul 23:59 WITA).';

    const category = Math.random() > 0.5 ? 'cpmk' : 'tesis';
    const actionUrl = category === 'cpmk' ? 'penilaian' : 'tugas-akhir';

    addNotification(title, message, 'reminder', {
      category,
      targetRole: isDosen ? 'dosen' : 'mahasiswa',
      deadline: 'Hari Ini, 23:59 WITA',
      urgent: true,
      sisaWaktu: 'Sisa 12 Jam!',
      actionUrl,
    });

    playChime();

    // Show floating toast
    const newToastItem: NotificationItem = {
      id: alertId,
      title,
      message,
      type: 'reminder',
      category,
      deadline: 'Hari Ini, 23:59 WITA',
      urgent: true,
      sisaWaktu: 'Sisa 12 Jam!',
      timestamp: 'Baru saja',
      read: false,
      actionUrl,
    };
    setActiveToast(newToastItem);

    setTimeout(() => {
      setActiveToast((prev) => (prev?.id === alertId ? null : prev));
    }, 6000);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo Brand */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                    SIMPRODI <span className="text-emerald-600 dark:text-emerald-400">S2 PENDAS</span>
                  </span>
                  <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wide bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded-full border border-emerald-300 dark:border-emerald-700">
                    OBE KKNI 8
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Universitas Muhammadiyah Enrekang
                </p>
              </div>
            </div>

            {/* Right Action Controls */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Multi-Device Interactive Sync Button with Multi-Stage Loading & Live Module Health Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={handleExecuteInteractiveSync}
                  title={isSyncing ? syncStage : `Sinkronisasi Otomatis (${lastSyncTime}) - Klik untuk sinkronkan seluruh modul sekarang`}
                  className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold transition border cursor-pointer ${
                    isSyncing
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80'
                  }`}
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${
                      isSyncing ? 'animate-spin' : ''
                    }`}
                  />
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-[11px] leading-tight flex items-center gap-1.5">
                      {isSyncing ? (
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 truncate max-w-[130px]">
                          {syncStage}
                        </span>
                      ) : (
                        <>
                          <span>Sinkron</span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                        </>
                      )}
                    </span>
                    {isSyncing && (
                      <div className="w-20 bg-emerald-200 dark:bg-emerald-900 rounded-full h-1 mt-0.5 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-1 transition-all duration-300 ease-out"
                          style={{ width: `${syncProgress}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Popover trigger button */}
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSyncPopover(!showSyncPopover);
                    }}
                    title="Status Kesehatan Modul & Database"
                    className="p-0.5 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </span>
                </button>

                {/* Live Module Health Popover */}
                {showSyncPopover && (
                  <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-3.5 z-50 animate-fadeIn">
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                          Status Sinkronisasi Modul
                        </h5>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSyncPopover(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2 text-[11px]">
                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Modul Presensi & RPS
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {pertemuanList?.length || 16} Pertemuan Aktif
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Nilai & Asesmen CPMK
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {nilaiMahasiswaList?.length || 0} Data Nilai
                        </span>
                      </div>

                      <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                        <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Tesis & Logbook S2
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                          {tesisList?.length || 0} Tesis • {logbookTesisList?.length || 0} Logbook
                        </span>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                        <span>Pembaruan Terakhir:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{lastSyncTime}</span>
                      </div>

                      <div className="pt-2 flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowSyncPopover(false);
                            handleExecuteInteractiveSync();
                          }}
                          disabled={isSyncing}
                          className="w-full py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer shadow-sm"
                        >
                          <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                          {isSyncing ? 'Sedang Menyinkronkan...' : 'Sinkronkan Sekarang (Paksa Update)'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setShowSyncPopover(false);
                            onOpenSyncModal();
                          }}
                          className="w-full py-1 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[10px] transition text-center cursor-pointer"
                        >
                          Kelola Sinkronisasi Multi-Perangkat
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Calendar Quick Sync */}
              <button
                onClick={onOpenCalendarModal}
                title="Sinkronkan Jadwal ke Kalender Pribadi (.ics / Google Calendar)"
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <Calendar className="w-4 h-4" />
              </button>

              {/* Manual Light / Dark Theme Toggle (Persisted in localStorage) */}
              <button
                type="button"
                onClick={() => {
                  const nextDark = !darkMode;
                  toggleDarkMode();
                  showToast({
                    title: nextDark ? 'Mode Gelap Diaktifkan' : 'Mode Terang Diaktifkan',
                    message: 'Preferensi tema tampilan disimpan otomatis di browser Anda.',
                    variant: 'info',
                    category: 'sistem',
                    durationMs: 2600,
                  });
                }}
                aria-label={darkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                aria-pressed={darkMode}
                title={darkMode ? 'Mode Gelap aktif — klik untuk beralih ke Mode Terang' : 'Mode Terang aktif — klik untuk beralih ke Mode Gelap'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                  darkMode
                    ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {darkMode ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="hidden md:inline">Terang</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-slate-700 shrink-0" />
                    <span className="hidden md:inline">Gelap</span>
                  </>
                )}
              </button>

              {/* ======================================================== */}
              {/* REAL-TIME NOTIFICATION BUTTON & DROPDOWN                 */}
              {/* ======================================================== */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  title={
                    urgentCount > 0
                      ? `${urgentCount} tenggat waktu mendesak (CPMK / Tesis)! Klik untuk melihat rincian.`
                      : 'Notifikasi & Pengingat Tenggat'
                  }
                  className={`p-2 rounded-xl transition relative flex items-center justify-center cursor-pointer ${
                    urgentCount > 0
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 ring-2 ring-rose-500/40'
                      : showNotifDropdown
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {urgentCount > 0 ? (
                    <BellRing className="w-4 h-4 animate-bounce" />
                  ) : (
                    <Bell className="w-4 h-4" />
                  )}

                  {/* Pulsing beacon if urgent */}
                  {urgentCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-600 text-[9px] font-black text-white items-center justify-center">
                        {urgentCount}
                      </span>
                    </span>
                  )}

                  {/* Normal unread badge if not urgent */}
                  {urgentCount === 0 && unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-slate-900"></span>
                  )}
                </button>

                {/* ======================================================== */}
                {/* NOTIFICATION DROPDOWN PANEL                              */}
                {/* ======================================================== */}
                {showNotifDropdown && (
                  <div className="absolute right-0 mt-2 w-[340px] sm:w-[440px] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-0 z-50 animate-fadeIn overflow-hidden">
                    {/* Header */}
                    <div className="p-4 bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 text-white border-b border-slate-800">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            <Radio className="w-4 h-4 animate-pulse" />
                          </span>
                          <div>
                            <h4 className="text-xs font-black tracking-wide flex items-center gap-1.5">
                              Pusat Pengingat Real-Time
                              {urgentCount > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-extrabold animate-pulse">
                                  {urgentCount} Mendesak
                                </span>
                              )}
                            </h4>
                            <span className="text-[10px] text-slate-300 font-mono block">
                              Live Sync • {currentTimeStr || 'WITA'}
                            </span>
                          </div>
                        </div>

                        {/* Controls (Sound Toggle & Mark All) */}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={toggleSound}
                            title={soundEnabled ? 'Matikan Suara Notifikasi' : 'Aktifkan Suara Notifikasi'}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                          >
                            {soundEnabled ? (
                              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>

                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllNotificationsAsRead}
                              className="text-[10px] text-emerald-300 hover:text-white font-bold bg-white/10 hover:bg-white/20 px-2 py-1 rounded-lg transition cursor-pointer"
                            >
                              Tandai Semua Dibaca
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Scope Selector: My Role vs All Roles */}
                      <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                        <span className="text-slate-300 font-medium">Tampilkan:</span>
                        <div className="flex items-center gap-1 bg-black/30 p-0.5 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setFilterScope('myRole')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                              filterScope === 'myRole'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Peran Saya ({userRole.toUpperCase()})
                          </button>
                          <button
                            type="button"
                            onClick={() => setFilterScope('all')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                              filterScope === 'all'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Semua ({notifications.length})
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Category Tabs Strip */}
                    <div className="px-3 pt-2.5 pb-2 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setFilterCategory('all')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition cursor-pointer ${
                          filterCategory === 'all'
                            ? 'bg-slate-800 text-white dark:bg-emerald-600'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        Semua ({roleRelevantNotifs.length})
                      </button>

                      <button
                        type="button"
                        onClick={() => setFilterCategory('tesis')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition flex items-center gap-1 cursor-pointer ${
                          filterCategory === 'tesis'
                            ? 'bg-teal-600 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <GraduationCap className="w-3 h-3 text-teal-400" />
                        Tenggat Tesis ({tesisDeadlineCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => setFilterCategory('logbook')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition flex items-center gap-1 cursor-pointer ${
                          filterCategory === 'logbook'
                            ? 'bg-amber-600 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-3 h-3 text-amber-400" />
                        Logbook ({logbookDeadlineCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => setFilterCategory('cpmk')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition flex items-center gap-1 cursor-pointer ${
                          filterCategory === 'cpmk'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <BarChart2 className="w-3 h-3 text-emerald-400" />
                        CPMK ({cpmkDeadlineCount})
                      </button>

                      <button
                        type="button"
                        onClick={() => setFilterCategory('urgent')}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition flex items-center gap-1 cursor-pointer ${
                          filterCategory === 'urgent'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        Mendesak ({urgentCount})
                      </button>
                    </div>

                    {/* Notification List Scrollable Area */}
                    <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-1">
                      {displayedNotifs.length === 0 ? (
                        <div className="text-center py-8 px-4 space-y-2">
                          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto opacity-70" />
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            Semua tugas dan tenggat waktu terpantau aman!
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Tidak ada pengingat tertunda pada filter ini.
                          </p>
                        </div>
                      ) : (
                        displayedNotifs.map((n) => {
                          const isCpmk = n.category === 'cpmk';
                          const isTesis = n.category === 'tesis';
                          const isLogbook = n.category === 'logbook';

                          return (
                            <div
                              key={n.id}
                              className={`p-3 rounded-xl transition relative group ${
                                n.read
                                  ? 'bg-transparent opacity-75 hover:opacity-100 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                  : n.urgent
                                  ? 'bg-rose-50/80 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/50 shadow-sm'
                                  : isCpmk
                                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40'
                                  : isTesis
                                  ? 'bg-teal-50/70 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40'
                                  : isLogbook
                                  ? 'bg-amber-50/70 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/40'
                                  : 'bg-slate-50 dark:bg-slate-800/50'
                              }`}
                            >
                              {/* Top Meta Line: Category Badge, Deadline & Countdown */}
                              <div className="flex items-center justify-between gap-2 mb-1.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {isCpmk && (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-600/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-500/30 text-[9px] font-black uppercase flex items-center gap-1">
                                      <BarChart2 className="w-2.5 h-2.5" /> Tenggat CPMK
                                    </span>
                                  )}

                                  {isTesis && (
                                    <span className="px-2 py-0.5 rounded-md bg-teal-600/10 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300 border border-teal-500/30 text-[9px] font-black uppercase flex items-center gap-1">
                                      <GraduationCap className="w-2.5 h-2.5" /> Milestone Tesis
                                    </span>
                                  )}

                                  {isLogbook && (
                                    <span className="px-2 py-0.5 rounded-md bg-amber-600/10 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 border border-amber-500/30 text-[9px] font-black uppercase flex items-center gap-1">
                                      <BookOpen className="w-2.5 h-2.5" /> Logbook Bimbingan
                                    </span>
                                  )}

                                  {n.urgent && (
                                    <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider animate-pulse flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5" /> {n.sisaWaktu || 'Segera Berakhir'}
                                    </span>
                                  )}

                                  {!n.urgent && n.sisaWaktu && (
                                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                                      <Clock className="w-2.5 h-2.5" /> {n.sisaWaktu}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1">
                                  {/* Mark Read Button */}
                                  {!n.read && (
                                    <button
                                      type="button"
                                      onClick={() => markNotificationAsRead(n.id)}
                                      title="Tandai sudah dibaca"
                                      className="p-1 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 rounded transition cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" />
                                    </button>
                                  )}

                                  {/* Delete/Dismiss Button */}
                                  <button
                                    type="button"
                                    onClick={() => deleteNotification(n.id)}
                                    title="Hapus pengingat ini"
                                    className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>

                              {/* Title & Message */}
                              <h5 className="text-xs font-black text-slate-900 dark:text-white leading-snug">
                                {n.title}
                              </h5>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                                {n.message}
                              </p>

                              {/* Deadline Info & Action Button */}
                              <div className="mt-2.5 pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  Batas: <strong className="text-slate-700 dark:text-slate-300">{n.deadline || 'Sesuai Jadwal'}</strong>
                                </span>

                                <button
                                  type="button"
                                  onClick={() => handleNotificationAction(n)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold transition flex items-center gap-1 cursor-pointer shadow-sm"
                                >
                                  {n.actionUrl === 'evaluasi-edom' || n.title.includes('EDOM')
                                    ? 'Isi Evaluasi EDOM'
                                    : isCpmk
                                    ? userRole === 'dosen'
                                      ? 'Input Nilai CPMK'
                                      : 'Unggah Portofolio'
                                    : isLogbook
                                    ? userRole === 'dosen'
                                      ? 'Verifikasi Logbook'
                                      : 'Buka Logbook Tesis'
                                    : isTesis
                                    ? userRole === 'dosen'
                                      ? 'Review Draf Tesis'
                                      : 'Buka Milestone Tesis'
                                    : 'Buka Menu'}
                                  <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Dropdown Footer: Test Real-time Simulation & Auto-Sync Info */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px]">
                      <div className="text-slate-400 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                        <span>Sistem Pengingat Aktif</span>
                      </div>

                      <button
                        type="button"
                        onClick={handleSimulateRealTimeAlert}
                        title="Klik untuk mensimulasikan peringatan batas waktu baru secara langsung"
                        className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold flex items-center gap-1 transition shadow-sm cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-amber-300" />
                        Simulasikan Peringatan Baru
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Separator */}
              <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block"></div>

              {/* User Profile & Logout - Role is strictly locked per account */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('profil')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left group"
                  title="Buka Profil Pengguna"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="hidden md:block">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate max-w-[130px]">
                      {user.name}
                    </p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider truncate max-w-[130px]">
                      {userRole.toUpperCase()}
                    </p>
                  </div>
                </button>

                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 text-xs font-bold transition border border-rose-200 dark:border-rose-900/50 shadow-sm"
                  title="Keluar dari akun dan kembali ke halaman Login"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* FLOATING TOAST BANNER (REAL-TIME BROADCAST POPUP)        */}
      {/* ======================================================== */}
      {activeToast && (
        <div className="fixed top-20 right-4 sm:right-6 z-50 max-w-sm w-full bg-slate-900 border-2 border-emerald-500/80 text-white rounded-2xl shadow-2xl p-4 animate-bounce-short">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="p-1.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/40 shrink-0">
                <AlertTriangle className="w-4 h-4 animate-pulse" />
              </span>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase text-rose-400 tracking-wider block">
                  Peringatan Tenggat Waktu Baru
                </span>
                <h5 className="text-xs font-black leading-snug">
                  {activeToast.title}
                </h5>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {activeToast.message}
                </p>
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleNotificationAction(activeToast);
                      setActiveToast(null);
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-extrabold flex items-center gap-1 transition cursor-pointer"
                  >
                    Buka Sekarang &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveToast(null)}
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-semibold transition cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveToast(null)}
              className="text-slate-400 hover:text-white transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* FLOATING SYNC SUCCESS TOAST                              */}
      {/* ======================================================== */}
      {syncSuccessToast && (
        <div className="fixed bottom-6 right-4 sm:right-6 z-50 max-w-sm w-full bg-slate-900 border-2 border-emerald-500 text-white rounded-2xl shadow-2xl p-4 animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="p-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase text-emerald-400 tracking-wider block">
                  Sinkronisasi Modul Berhasil
                </span>
                <p className="text-xs font-bold text-white leading-snug">
                  {syncSuccessToast.message}
                </p>
                {syncSuccessToast.details && (
                  <p className="text-[10px] text-slate-300 leading-tight">
                    {syncSuccessToast.details.nilaiCount} Nilai • {syncSuccessToast.details.tesisCount} Tesis • {syncSuccessToast.details.mahasiswaCount} Mahasiswa terverifikasi.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSyncSuccessToast(null)}
              className="text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
