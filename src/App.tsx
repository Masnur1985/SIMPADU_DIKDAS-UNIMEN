import React, { useState, useEffect } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { auth, testConnection } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { CurriculumView } from './components/CurriculumView';
import { PresensiView } from './components/PresensiView';
import { AssessmentView } from './components/AssessmentView';
import { FinalTaskView } from './components/FinalTaskView';
import { MonthlyReportView } from './components/MonthlyReportView';
import { CalendarScheduleView } from './components/CalendarScheduleView';
import { SyncModal } from './components/SyncModal';
import { LoginView } from './components/auth/LoginView';
import { UserProfileView } from './components/profile/UserProfileView';
import { SidangTesisSchedulingView } from './components/SidangTesisSchedulingView';
import { AkreditasiUnggulDashboard } from './components/akreditasi/AkreditasiUnggulDashboard';
import { MasterDataManagerView } from './components/master/MasterDataManagerView';
import { FirstLoginPasswordModal } from './components/auth/FirstLoginPasswordModal';
import { ToastContainer } from './components/common/ToastContainer';
import { PanduanPenggunaanView } from './components/panduan/PanduanPenggunaanView';

// Dedicated Role Dashboards
import { AdminDashboardView } from './components/roles/AdminDashboardView';
import { KaprodiDashboardView } from './components/roles/KaprodiDashboardView';
import { DosenDashboardView } from './components/roles/DosenDashboardView';
import { MahasiswaDashboardView } from './components/roles/MahasiswaDashboardView';
import { DirekturDashboardView } from './components/roles/DirekturDashboardView';
import { GpmfDashboardView } from './components/roles/GpmfDashboardView';

const MainLayout: React.FC = () => {
  const { activeTab, setActiveTab, userRole, isAuthenticated, login, verifyUserAccountExists } = useApp();
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [hasFirebaseUser, setHasFirebaseUser] = useState(false);

  // 1. Boot connection test & Firebase Auth session synchronization
  useEffect(() => {
    // Validate connection to Firestore on boot (as required by Firebase skill)
    testConnection().catch(() => {});

    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        if (currentUser) {
          setHasFirebaseUser(true);
          // Sync user role with AppContext if logged in via Firebase / Google
          const userEmail = currentUser.email || '';
          const matched = verifyUserAccountExists(userEmail);
          if (matched) {
            login(matched.role, matched.userId);
          } else {
            if (userEmail.toLowerCase().includes('masnur')) {
              login('kaprodi', 'dos-1');
            } else {
              login('mahasiswa', currentUser.uid);
            }
          }
        } else {
          setHasFirebaseUser(false);
        }
        setSessionChecked(true);
      },
      () => {
        setHasFirebaseUser(false);
        setSessionChecked(true);
      }
    );

    return () => {
      unsubscribe();
    };
  }, []);

  const isUserAuthenticated = isAuthenticated || hasFirebaseUser;

  // Clean URL if user was on /login
  useEffect(() => {
    if (isUserAuthenticated && typeof window !== 'undefined' && window.location.pathname === '/login') {
      window.history.replaceState(null, '', '/');
    }
  }, [isUserAuthenticated]);

  // 1. Loading state while checking session on first mount
  if (!sessionChecked && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-xs font-medium">
        Memverifikasi sesi SIMPRODI...
      </div>
    );
  }

  // 2. If not authenticated, show Login & Registration Portal
  if (!isUserAuthenticated) {
    return <LoginView />;
  }

  const renderContent = () => {
    // 0. Profile view for all roles
    if (activeTab === 'profil') {
      return <UserProfileView />;
    }

    // 0. Panduan Penggunaan & Video Tutorial
    if (activeTab === 'panduan-penggunaan') {
      return <PanduanPenggunaanView />;
    }

    // 0. Unified Master Data Manager (Dokumen Kurikulum, Mahasiswa, Dosen)
    if (activeTab === 'master-data') {
      return <MasterDataManagerView />;
    }

    // 0. GPMF Monev Dedicated View
    if (activeTab === 'gpmf-monev') {
      return <GpmfDashboardView />;
    }

    // 0. EDOM Evaluasi Dosen Views
    if (activeTab === 'edom-monev') {
      if (userRole === 'kaprodi') {
        return <KaprodiDashboardView initialTab="evaluasi-edom" />;
      }
      return <GpmfDashboardView initialTab="evaluasi-edom" />;
    }

    if (activeTab === 'edom-mahasiswa') {
      return <MahasiswaDashboardView initialTab="evaluasi-edom" />;
    }

    // 0. Quick Access for data management (Mahasiswa, Angkatan & Dosen)
    if (activeTab === 'kelola-data') {
      if (userRole === 'kaprodi') {
        return <KaprodiDashboardView initialTab="kelola-mahasiswa" />;
      }
      return <AdminDashboardView initialTab="kelola-mahasiswa" />;
    }

    if (activeTab === 'hasil-penilaian') {
      if (userRole === 'admin') return <AdminDashboardView initialTab="hasil-penilaian" />;
      if (userRole === 'dosen') return <DosenDashboardView />;
      return <FinalTaskView />;
    }

    // 1. If dashboard tab is selected, render the dedicated dashboard for the active role
    if (activeTab === 'dashboard') {
      switch (userRole) {
        case 'admin':
          return <AdminDashboardView />;
        case 'gpmf':
          return <GpmfDashboardView />;
        case 'kaprodi':
          return <KaprodiDashboardView />;
        case 'dosen':
          return <DosenDashboardView />;
        case 'mahasiswa':
          return <MahasiswaDashboardView />;
        case 'direktur':
          return <DirekturDashboardView />;
        default:
          return <KaprodiDashboardView />;
      }
    }

    // 2. Specific role-tailored views when specific tabs are clicked
    if (activeTab === 'jadwal') {
      if (userRole === 'admin') return <AdminDashboardView initialTab="jadwal-kuliah" />;
      if (userRole === 'dosen') return <DosenDashboardView initialTab="jadwal" />;
      if (userRole === 'mahasiswa') return <MahasiswaDashboardView />;
      return <CalendarScheduleView />;
    }

    if (activeTab === 'kurikulum') {
      if (userRole === 'direktur') return <DirekturDashboardView />;
      return <CurriculumView />;
    }

    if (activeTab === 'presensi') {
      if (userRole === 'dosen') return <DosenDashboardView initialTab="presensi" />;
      if (userRole === 'mahasiswa') return <MahasiswaDashboardView />;
      return <PresensiView />;
    }

    if (activeTab === 'penilaian') {
      if (userRole === 'dosen') return <DosenDashboardView initialTab="penilaian-mk" />;
      return <AssessmentView />;
    }

    if (activeTab === 'milestone-tesis') {
      return <MahasiswaDashboardView initialTab="milestone-tesis" />;
    }

    if (activeTab === 'logbook-tesis') {
      if (userRole === 'dosen') return <DosenDashboardView initialTab="logbook-tesis" />;
      if (userRole === 'mahasiswa') return <MahasiswaDashboardView initialTab="logbook-tesis" />;
    }

    if (activeTab === 'penasihat-akademik') {
      if (userRole === 'dosen') return <DosenDashboardView initialTab="penasihat-akademik" />;
    }

    if (activeTab === 'tugas-akhir') {
      if (userRole === 'kaprodi') return <KaprodiDashboardView />;
      if (userRole === 'dosen') return <DosenDashboardView initialTab="penilaian-ta" />;
      if (userRole === 'mahasiswa') return <MahasiswaDashboardView initialTab="milestone-tesis" />;
      if (userRole === 'direktur') return <DirekturDashboardView />;
      return <FinalTaskView />;
    }

    if (activeTab === 'repositori-dokumen') {
      if (userRole === 'mahasiswa') return <MahasiswaDashboardView initialTab="repositori-dokumen" />;
      return <FinalTaskView />;
    }

    if (activeTab === 'sidang-tesis') {
      return <SidangTesisSchedulingView />;
    }

    if (activeTab === 'akreditasi-mutu') {
      return <AkreditasiUnggulDashboard />;
    }

    if (activeTab === 'validasi-akreditasi') {
      return <KaprodiDashboardView initialTab="validasi-akreditasi" />;
    }

    if (activeTab === 'penelitian-pkm-hki') {
      return <DosenDashboardView initialTab="penelitian-pkm-hki" />;
    }

    if (activeTab === 'karya-publikasi-hki') {
      return <MahasiswaDashboardView initialTab="karya-publikasi-hki" />;
    }

    if (activeTab === 'jurnal-akademik') {
      if (userRole === 'dosen') return <DosenDashboardView initialTab="jurnal-akademik" />;
      return <MahasiswaDashboardView initialTab="jurnal-akademik" />;
    }

    if (activeTab === 'survei-kepuasan') {
      if (userRole === 'gpmf') {
        return <GpmfDashboardView initialTab="survei-mutu" />;
      }
      return <KaprodiDashboardView initialTab="survei-kepuasan" />;
    }

    if (activeTab === 'survei-kepuasan-mhs') {
      return <MahasiswaDashboardView initialTab="survei-kepuasan" />;
    }

    if (activeTab === 'survei-mutu-dosen') {
      return <DosenDashboardView initialTab="survei-mutu-dosen" />;
    }

    if (activeTab === 'survei-mutu-tendik') {
      return <AdminDashboardView initialTab="survei-mutu-tendik" />;
    }

    if (activeTab === 'laporan-bulanan') {
      return <MonthlyReportView />;
    }

    if (activeTab === 'audit-log') {
      return <AdminDashboardView initialTab="audit-log" />;
    }

    // Default fallback
    return <KaprodiDashboardView />;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-200">
      {/* Top Header */}
      <Navbar
        onOpenSyncModal={() => setIsSyncModalOpen(true)}
        onOpenCalendarModal={() => setActiveTab('jadwal')}
      />

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Navigation Sidebar with Role-Specific Menus */}
          <Sidebar />

          {/* Active Content Workspace */}
          <main className="flex-1 min-w-0">
            {renderContent()}
          </main>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            &copy; 2026 <strong>SIMPRODI S2 Pendidikan Dasar</strong> • Universitas Muhammadiyah Enrekang
          </p>
          <div className="flex items-center gap-4">
            <span>Kurikulum OBE KKNI Level 8</span>
            <span>•</span>
            <span>Permendiktisaintek No. 39 Tahun 2025</span>
          </div>
        </div>
      </footer>

      {/* Device Sync Modal */}
      <SyncModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
      />

      {/* First Login & On-Demand Change Password Modal */}
      <FirstLoginPasswordModal />

      {/* Global Toast Notification Container */}
      <ToastContainer />
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Terjadi kesalahan pada aplikasi.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-rose-400">Terjadi Kendala Sistem</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Aplikasi mengalami kesalahan tak terduga. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <MainLayout />
      </AppProvider>
    </AppErrorBoundary>
  );
}
