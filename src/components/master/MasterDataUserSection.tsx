import React, { useState, useMemo } from 'react';
import {
  Users,
  Key,
  ShieldCheck,
  UserCheck,
  UserX,
  Clock,
  Eye,
  EyeOff,
  Plus,
  Search,
  Filter,
  Trash2,
  Edit2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  RefreshCw,
  Mail,
  Shield,
  Copy,
  Check,
  Layers,
  Sparkles,
  RotateCcw,
  GraduationCap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  generateCohortPassword,
  isExcludedLegacyUserAccount,
  normalizePersonKey,
} from '../../data/initialData';
import { UserAccount, AccountStatus, UserRole } from '../../types';

const getCohortPasswordFormatLabel = (tahun: string): string => {
  if (tahun === '2025/2026') return 'Mhs2025B_XXXX';
  const match = tahun.match(/^(\d{4})/);
  const yr = match ? match[1] : '2025';
  return `Mhs${yr}_XXXX`;
};

export const MasterDataUserSection: React.FC = () => {
  const {
    userAccounts,
    validateUserAccount,
    validateAllPendingUserAccounts,
    updateUserAccountPassword,
    addUserAccount,
    deleteUserAccount,
    userRole,
    angkatanList,
    resetCohortPasswords,
    generateCohortWaveAccounts,
    syncCohortUsersAndAttendance,
  } = useApp();

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('Semua');
  const [filterAngkatan, setFilterAngkatan] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');

  // Show/Hide password & Copy feedback
  const [visiblePasswords, setVisiblePasswords] = useState<{ [id: string]: boolean }>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [isSyncingCohort, setIsSyncingCohort] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showValidateModal, setShowValidateModal] = useState(false);
  const [showGenerateWaveModal, setShowGenerateWaveModal] = useState(false);
  const [showResetCohortModal, setShowResetCohortModal] = useState(false);

  // Selected account for password edit / validation
  const [selectedAccount, setSelectedAccount] = useState<UserAccount | null>(null);

  // Form states for individual password reset
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Form states for validation review
  const [validationStatus, setValidationStatus] = useState<AccountStatus>('Aktif');
  const [validationCatatan, setValidationCatatan] = useState('');

  // Form states for Generate Cohort Wave Accounts (2025/2026, 2026/2027, 2027/n)
  const [wavePresetCohort, setWavePresetCohort] = useState<string>('2026/2027');
  const [waveCustomCohort, setWaveCustomCohort] = useState<string>('2028/2029');
  const [waveCount, setWaveCount] = useState<number>(5);
  const [waveError, setWaveError] = useState<string | null>(null);

  // Form states for Batch Cohort Password Reset
  const [resetTargetCohort, setResetTargetCohort] = useState<string>('2025/2025');
  const [resetMode, setResetMode] = useState<'pattern' | 'custom'>('pattern');
  const [resetCustomPassword, setResetCustomPassword] = useState<string>('');
  const [resetCohortError, setResetCohortError] = useState<string | null>(null);

  // Form states for add new user
  const [newUserForm, setNewUserForm] = useState<{
    nama: string;
    username: string;
    email: string;
    role: UserRole;
    angkatan: string;
    customAngkatan: string;
    password: string;
    statusAkun: AccountStatus;
    prodi: string;
  }>({
    nama: '',
    username: '',
    email: '',
    role: 'mahasiswa',
    angkatan: '2026/2027',
    customAngkatan: '',
    password: '',
    statusAkun: 'Aktif',
    prodi: 'S2 Pendidikan Dasar',
  });
  const [addUserError, setAddUserError] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 5000);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleCopyCredentials = async (acc: UserAccount) => {
    const text = `Nama: ${acc.nama} | Username/NIM: ${acc.username} | Password: ${acc.password}${
      acc.angkatan ? ` | Angkatan: ${acc.angkatan}` : ''
    }`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignore if clipboard permission denied
    }
    setCopiedId(acc.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Deduplicate & sanitize accounts as UI safeguard (prevents duplicate dosen or legacy removed users)
  const cleanAccounts = useMemo(() => {
    const deduped: UserAccount[] = [];
    userAccounts.forEach((acc) => {
      if (!acc || isExcludedLegacyUserAccount(acc)) return;
      const isDup = deduped.some((u) => {
        if (u.id === acc.id) return true;
        if (u.role !== acc.role) return false;
        if (u.userId && acc.userId && u.userId === acc.userId) return true;
        const uIdNum = (u.nimOrNidn || '').trim().toLowerCase();
        const aIdNum = (acc.nimOrNidn || '').trim().toLowerCase();
        if (uIdNum && aIdNum && uIdNum === aIdNum) return true;
        const uEmail = (u.email || '').trim().toLowerCase();
        const aEmail = (acc.email || '').trim().toLowerCase();
        if (uEmail && aEmail && uEmail === aEmail) return true;
        if (u.role !== 'mahasiswa') {
          const uName = normalizePersonKey(u.nama);
          const aName = normalizePersonKey(acc.nama);
          if (uName && aName && uName === aName) return true;
        }
        return false;
      });
      if (!isDup) {
        deduped.push(acc);
      }
    });
    return deduped;
  }, [userAccounts]);

  // All known cohorts merged dynamically (2025/2025, 2025/2026, 2026/2027, 2027/2028 + cleanAccounts + angkatanList)
  const allCohortYears = useMemo(() => {
    const set = new Set<string>(['2025/2025', '2025/2026', '2026/2027', '2027/2028']);
    angkatanList.forEach((a) => {
      if (a.tahun) set.add(a.tahun);
    });
    cleanAccounts.forEach((u) => {
      if (u.angkatan) set.add(u.angkatan);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [angkatanList, cleanAccounts]);

  // Summary per cohort for quick-filter cards
  const cohortSummaries = useMemo(() => {
    return allCohortYears.map((tahun) => {
      const accounts = cleanAccounts.filter((u) => u.angkatan === tahun);
      const active = accounts.filter((u) => !u.statusAkun || u.statusAkun === 'Aktif').length;
      const pending = accounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length;
      const angkatanMeta = angkatanList.find((a) => a.tahun === tahun);
      const label =
        angkatanMeta?.label ||
        (tahun === '2025/2025'
          ? 'Angkatan 2025/2025 (Pioneer)'
          : `Angkatan ${tahun}`);
      return {
        tahun,
        label,
        total: accounts.length,
        active,
        pending,
        passwordFormat: getCohortPasswordFormatLabel(tahun),
      };
    });
  }, [allCohortYears, cleanAccounts, angkatanList]);

  // Metrics
  const stats = useMemo(() => {
    const total = cleanAccounts.length;
    const pending = cleanAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length;
    const active = cleanAccounts.filter((u) => u.statusAkun === 'Aktif' || !u.statusAkun).length;
    const suspendedOrRejected = cleanAccounts.filter(
      (u) => u.statusAkun === 'Ditangguhkan' || u.statusAkun === 'Ditolak'
    ).length;
    return { total, pending, active, suspendedOrRejected };
  }, [cleanAccounts]);

  // Filtered accounts
  const filteredAccounts = useMemo(() => {
    return cleanAccounts.filter((account) => {
      if (filterRole !== 'Semua' && account.role !== filterRole) {
        return false;
      }
      if (filterAngkatan === 'Non-Mahasiswa') {
        if (account.role === 'mahasiswa' || Boolean(account.angkatan)) return false;
      } else if (filterAngkatan !== 'Semua') {
        if (account.angkatan !== filterAngkatan) return false;
      }
      if (filterStatus !== 'Semua') {
        const accStatus = account.statusAkun || 'Aktif';
        if (accStatus !== filterStatus) return false;
      }
      if (searchTerm.trim() !== '') {
        const q = searchTerm.toLowerCase();
        const matchesName = account.nama.toLowerCase().includes(q);
        const matchesUsername = account.username.toLowerCase().includes(q);
        const matchesEmail = account.email.toLowerCase().includes(q);
        const matchesRole = account.role.toLowerCase().includes(q);
        const matchesAngkatan = (account.angkatan || '').toLowerCase().includes(q);
        if (!matchesName && !matchesUsername && !matchesEmail && !matchesRole && !matchesAngkatan) {
          return false;
        }
      }
      return true;
    });
  }, [cleanAccounts, filterRole, filterAngkatan, filterStatus, searchTerm]);

  // Handlers
  const handleSyncCohortData = () => {
    setIsSyncingCohort(true);
    const target =
      filterAngkatan !== 'Semua' && filterAngkatan !== 'Non-Mahasiswa' ? filterAngkatan : undefined;
    const res = syncCohortUsersAndAttendance(target);
    setTimeout(() => {
      setIsSyncingCohort(false);
      triggerToast(
        `Sinkronisasi selesai (${res.timestamp}): ${res.syncedUsersCount} akun pengguna & ${res.syncedAttendanceCount} catatan presensi pada ${res.cohortsCount} angkatan telah diselaraskan.`
      );
    }, 350);
  };

  const handleOpenPasswordModal = (acc: UserAccount) => {
    setSelectedAccount(acc);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setShowPasswordModal(true);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    if (newPassword.length < 6) {
      setPasswordError('Password minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi password tidak cocok.');
      return;
    }

    const res = updateUserAccountPassword(selectedAccount.id, newPassword);
    if (res.success) {
      setShowPasswordModal(false);
      setSelectedAccount(null);
      triggerToast(`Password akun ${selectedAccount.nama} berhasil diperbarui.`);
    } else {
      setPasswordError(res.message);
    }
  };

  const handleOpenValidateModal = (acc: UserAccount, targetStatus: AccountStatus) => {
    setSelectedAccount(acc);
    setValidationStatus(targetStatus);
    setValidationCatatan(
      targetStatus === 'Aktif'
        ? 'Data akun dan identitas valid, disetujui untuk akses portal S2 Pendidikan Dasar.'
        : targetStatus === 'Ditolak'
        ? 'Pendaftaran akun ditolak karena verifikasi data identitas/NIM/NIDN tidak valid.'
        : 'Akun ditangguhkan sementara oleh pengelola prodi.'
    );
    setShowValidateModal(true);
  };

  const handleConfirmValidation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    validateUserAccount(selectedAccount.id, validationStatus, validationCatatan);
    setShowValidateModal(false);
    triggerToast(`Status akun ${selectedAccount.nama} diubah menjadi "${validationStatus}".`);
    setSelectedAccount(null);
  };

  const handleQuickApprove = (acc: UserAccount) => {
    validateUserAccount(acc.id, 'Aktif', 'Disetujui langsung oleh ' + userRole.toUpperCase());
    triggerToast(`Akun ${acc.nama} berhasil divalidasi & diaktifkan.`);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setAddUserError(null);

    if (!newUserForm.nama.trim() || !newUserForm.username.trim() || !newUserForm.email.trim()) {
      setAddUserError('Mohon isi semua field yang wajib diisi.');
      return;
    }

    const resolvedAngkatan =
      newUserForm.role === 'mahasiswa'
        ? newUserForm.angkatan === '__custom__'
          ? newUserForm.customAngkatan.trim()
          : newUserForm.angkatan
        : undefined;

    if (newUserForm.role === 'mahasiswa' && !resolvedAngkatan) {
      setAddUserError('Mohon tentukan angkatan mahasiswa (mis. 2026/2027 atau 2028/2029).');
      return;
    }

    if (!newUserForm.password || newUserForm.password.length < 6) {
      setAddUserError('Password minimal 6 karakter.');
      return;
    }

    const res = addUserAccount({
      nama: newUserForm.nama.trim(),
      username: newUserForm.username.trim(),
      email: newUserForm.email.trim(),
      nimOrNidn: newUserForm.username.trim(),
      role: newUserForm.role,
      angkatan: resolvedAngkatan,
      password: newUserForm.password.trim(),
      statusAkun: newUserForm.statusAkun,
      prodi: newUserForm.prodi,
    });

    if (res.success) {
      setShowAddModal(false);
      triggerToast(`Akun ${newUserForm.nama.trim()} berhasil ditambahkan.`);
      setNewUserForm({
        nama: '',
        username: '',
        email: '',
        role: 'mahasiswa',
        angkatan: '2026/2027',
        customAngkatan: '',
        password: '',
        statusAkun: 'Aktif',
        prodi: 'S2 Pendidikan Dasar',
      });
    } else {
      setAddUserError(res.message);
    }
  };

  const handleSubmitGenerateWave = (e: React.FormEvent) => {
    e.preventDefault();
    setWaveError(null);
    const targetAngkatan =
      wavePresetCohort === '__custom__' ? waveCustomCohort.trim() : wavePresetCohort;
    if (!/^\d{4}\/\d{4}$/.test(targetAngkatan)) {
      setWaveError('Format angkatan harus YYYY/YYYY (contoh: 2025/2026 atau 2028/2029).');
      return;
    }
    if (waveCount < 1 || waveCount > 50) {
      setWaveError('Jumlah akun per gelombang antara 1 hingga 50 akun.');
      return;
    }
    const res = generateCohortWaveAccounts(targetAngkatan, waveCount);
    setShowGenerateWaveModal(false);
    setFilterAngkatan(targetAngkatan);
    triggerToast(res.message);
  };

  const handleSubmitResetCohortPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setResetCohortError(null);
    if (resetMode === 'custom' && resetCustomPassword.trim().length < 6) {
      setResetCohortError('Password kustom minimal 6 karakter.');
      return;
    }
    const res = resetCohortPasswords(
      resetTargetCohort,
      resetMode,
      resetMode === 'custom' ? resetCustomPassword.trim() : undefined
    );
    setShowResetCohortModal(false);
    setResetCustomPassword('');
    triggerToast(res.message);
  };

  const handleBulkActivate = () => {
    if (stats.pending === 0) return;
    if (
      window.confirm(
        `Yakin ingin memvalidasi dan mengaktifkan massal seluruh ${stats.pending} akun pendaftar baru?`
      )
    ) {
      const res = validateAllPendingUserAccounts(
        'Aktivasi massal disetujui melalui Master Data Pengguna.'
      );
      if (res.success) {
        triggerToast(res.message);
      }
    }
  };

  const handleDeleteUser = (acc: UserAccount) => {
    if (
      acc.role === 'kaprodi' ||
      acc.role === 'admin' ||
      acc.id === 'acc-kaprodi-1' ||
      acc.id === 'acc-dosen-masnur' ||
      acc.id === 'acc-admin-1'
    ) {
      triggerToast(
        `Akun utama ${acc.role.toUpperCase()} (${acc.nama}) dilindungi sistem dan tidak dapat dihapus.`
      );
      return;
    }
    if (
      window.confirm(
        `Yakin ingin menghapus akun ${acc.nama} (${acc.username})? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      deleteUserAccount(acc.id);
      triggerToast(`Akun ${acc.nama} telah dihapus.`);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Nama Lengkap',
      'Username/NIM/NIDN',
      'Email',
      'Role',
      'Angkatan',
      'Password Kredensial',
      'Status Akun',
      'First Login',
      'Tanggal Validasi',
      'Catatan Validasi',
    ];
    const rows = filteredAccounts.map((a) => [
      a.id,
      `"${a.nama.replace(/"/g, '""')}"`,
      `"${a.username}"`,
      `"${a.email}"`,
      a.role,
      `"${a.angkatan || 'Non-Mahasiswa'}"`,
      `"${a.password.replace(/"/g, '""')}"`,
      a.statusAkun || 'Aktif',
      a.firstLogin ? 'Ya' : 'Tidak',
      a.tanggalValidasi || '-',
      `"${(a.catatanValidasi || '-').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    const cohortSuffix =
      filterAngkatan === 'Semua' ? 'Semua_Angkatan' : filterAngkatan.replace('/', '-');
    link.setAttribute(
      'download',
      `Master_Data_User_${cohortSuffix}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast(`Ekspor CSV berhasil (${filteredAccounts.length} akun).`);
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'kaprodi':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            Kaprodi
          </span>
        );
      case 'dosen':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            Dosen
          </span>
        );
      case 'mahasiswa':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
            Mahasiswa
          </span>
        );
      case 'direktur':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
            Direktur
          </span>
        );
      case 'gpmf':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
            GPMF
          </span>
        );
      case 'admin':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            Admin Staf
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            {role}
          </span>
        );
    }
  };

  const getStatusBadge = (status?: AccountStatus) => {
    const s = status || 'Aktif';
    switch (s) {
      case 'Aktif':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            Aktif
          </span>
        );
      case 'Menunggu Validasi':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Menunggu Validasi
          </span>
        );
      case 'Ditangguhkan':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
            <AlertTriangle className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
            Ditangguhkan
          </span>
        );
      case 'Ditolak':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            Ditolak
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-2xl p-6 sm:p-7 shadow-xl border border-indigo-700/50">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-200 text-xs font-semibold mb-3 border border-blue-400/30">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Master Data Keamanan, Password Angkatan & Kredensial Portal S2
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Master Data User, Password Angkatan & Validasi
            </h1>
            <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
              Kelola kredensial login dan password terstruktur per angkatan (2025/2025 Pioneer, 2025/2026, 2026/2027, 2027/n), dosen pengampu, serta sinkronisasi presensi mahasiswa lintas semester.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {stats.pending > 0 && (
              <button
                onClick={handleBulkActivate}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-amber-900/30 transition-all cursor-pointer"
                title="Aktivasi massal seluruh akun yang belum divalidasi"
              >
                <UserCheck className="w-4 h-4" />
                Aktivasi Massal ({stats.pending})
              </button>
            )}
            <button
              onClick={handleSyncCohortData}
              disabled={isSyncingCohort}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 text-xs font-bold border border-cyan-400/40 transition-all cursor-pointer disabled:opacity-60"
              title="Sinkronkan seluruh akun angkatan & catatan presensi mahasiswa"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingCohort ? 'animate-spin' : ''}`} />
              {isSyncingCohort ? 'Menyinkronkan...' : 'Sinkronkan Data & Absensi'}
            </button>
            <button
              onClick={() => {
                setWaveError(null);
                setShowGenerateWaveModal(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-500/30 hover:bg-indigo-500/40 text-white text-xs font-bold border border-indigo-400/40 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              Generate Akun Angkatan
            </button>
            <button
              onClick={() => {
                setResetCohortError(null);
                setResetTargetCohort(
                  filterAngkatan !== 'Semua' && filterAngkatan !== 'Non-Mahasiswa'
                    ? filterAngkatan
                    : allCohortYears[0] || '2025/2025'
                );
                setShowResetCohortModal(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-all cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Password Angkatan
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 transition-all cursor-pointer"
              title="Unduh data pengguna & password sesuai filter dalam format CSV"
            >
              <Download className="w-4 h-4" />
              Ekspor CSV
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-900/40 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah User
            </button>
          </div>
        </div>
      </div>

      {/* Action Toast */}
      {actionToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 shadow-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionToast}</span>
          </div>
          <button
            onClick={() => setActionToast(null)}
            className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 text-xs font-bold"
          >
            Tutup
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Akun
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3 tabular-nums">
            {stats.total}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Dosen, pimpinan, admin & {allCohortYears.length} angkatan
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-amber-200 dark:border-amber-800/70 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-1.5 h-full bg-amber-500" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Menunggu Validasi
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-amber-700 dark:text-amber-400 mt-3 tabular-nums">
            {stats.pending}
          </p>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-1">
            {stats.pending > 0 ? 'Perlu validasi Kaprodi / Admin' : 'Semua akun pendaftar tervalidasi'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Akun Aktif
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-3 tabular-nums">
            {stats.active}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Siap login sesuai role masing-masing
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Ditangguhkan / Ditolak
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <UserX className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-rose-600 dark:text-rose-400 mt-3 tabular-nums">
            {stats.suspendedOrRejected}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Akses login dibatasi sementara
          </p>
        </div>
      </div>

      {/* Distribusi Akun & Format Password Berdasarkan Angkatan */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Distribusi Akun & Standar Password per Angkatan (2025/2025 · 2025/2026 · 2026/2027 · 2027/n)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik kartu angkatan untuk menyaring daftar user dan mengelola password angkatan terkait.
            </p>
          </div>
          {filterAngkatan !== 'Semua' && (
            <button
              onClick={() => setFilterAngkatan('Semua')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline self-start sm:self-auto"
            >
              Tampilkan Semua Angkatan
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cohortSummaries.map((c) => {
            const isSelected = filterAngkatan === c.tahun;
            return (
              <button
                key={c.tahun}
                type="button"
                onClick={() => setFilterAngkatan(isSelected ? 'Semua' : c.tahun)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500'
                    : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {c.tahun}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                    {c.passwordFormat}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {c.label}
                </p>
                <div className="flex items-baseline justify-between mt-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                    {c.total} <span className="text-[11px] font-semibold text-slate-500">Akun</span>
                  </span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                    <strong className="text-emerald-600 dark:text-emerald-400">{c.active}</strong> Aktif
                    {c.pending > 0 && (
                      <>
                        {' · '}
                        <strong className="text-amber-600 dark:text-amber-400">{c.pending}</strong> Pending
                      </>
                    )}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, NIM/NIDN, email, angkatan, atau username..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="text-slate-600 dark:text-slate-300 font-semibold">Role:</span>
              <select
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
                className="bg-transparent font-medium text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="Semua" className="dark:bg-slate-900">Semua Role</option>
                <option value="mahasiswa" className="dark:bg-slate-900">Mahasiswa</option>
                <option value="dosen" className="dark:bg-slate-900">Dosen</option>
                <option value="kaprodi" className="dark:bg-slate-900">Kaprodi</option>
                <option value="direktur" className="dark:bg-slate-900">Direktur</option>
                <option value="gpmf" className="dark:bg-slate-900">GPMF</option>
                <option value="admin" className="dark:bg-slate-900">Admin Staf</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <GraduationCap className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="text-slate-600 dark:text-slate-300 font-semibold">Angkatan:</span>
              <select
                value={filterAngkatan}
                onChange={(e) => setFilterAngkatan(e.target.value)}
                className="bg-transparent font-medium text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="Semua" className="dark:bg-slate-900">Semua Angkatan</option>
                <option value="Non-Mahasiswa" className="dark:bg-slate-900">Dosen / Pimpinan / Admin</option>
                {allCohortYears.map((tahun) => (
                  <option key={tahun} value={tahun} className="dark:bg-slate-900">
                    Angkatan {tahun}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
              <Shield className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="text-slate-600 dark:text-slate-300 font-semibold">Status:</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-transparent font-medium text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
              >
                <option value="Semua" className="dark:bg-slate-900">Semua Status</option>
                <option value="Menunggu Validasi" className="dark:bg-slate-900">Menunggu Validasi ({stats.pending})</option>
                <option value="Aktif" className="dark:bg-slate-900">Aktif ({stats.active})</option>
                <option value="Ditangguhkan" className="dark:bg-slate-900">Ditangguhkan</option>
                <option value="Ditolak" className="dark:bg-slate-900">Ditolak</option>
              </select>
            </div>

            {(searchTerm || filterRole !== 'Semua' || filterAngkatan !== 'Semua' || filterStatus !== 'Semua') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterRole('Semua');
                  setFilterAngkatan('Semua');
                  setFilterStatus('Semua');
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Quick Pending Banner */}
        {stats.pending > 0 && filterStatus !== 'Menunggu Validasi' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200 font-medium">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
              <span>
                Terdapat <strong>{stats.pending} akun pendaftar baru</strong> (termasuk gelombang angkatan) yang menunggu validasi oleh Kaprodi / Admin.
              </span>
            </div>
            <button
              onClick={() => setFilterStatus('Menunggu Validasi')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all self-start sm:self-auto"
            >
              Tampilkan Pendaftar
            </button>
          </div>
        )}
      </div>

      {/* User Accounts Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              Daftar Pengguna & Kredensial ({filteredAccounts.length} Akun)
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Filter Angkatan: <strong>{filterAngkatan}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100/75 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                <th className="py-3 px-4">Nama & Identitas</th>
                <th className="py-3 px-4">Username / NIM / NIDN</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Angkatan</th>
                <th className="py-3 px-4">Password Kredensial</th>
                <th className="py-3 px-4">Status Akun</th>
                <th className="py-3 px-4">Validasi & Keamanan</th>
                <th className="py-3 px-4 text-right">Aksi Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <UserX className="w-12 h-12 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                    <p className="font-semibold text-slate-600 dark:text-slate-300">
                      Tidak ada pengguna yang cocok
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Coba ubah filter angkatan, role, atau kata kunci pencarian.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((account) => {
                  const isPending = account.statusAkun === 'Menunggu Validasi';
                  const isVisible = visiblePasswords[account.id] || false;
                  const isCopied = copiedId === account.id;

                  return (
                    <tr
                      key={account.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                        isPending ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''
                      }`}
                    >
                      {/* Nama & Email */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-bold flex items-center justify-center text-xs shadow-sm flex-shrink-0">
                            {account.nama.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white leading-snug">
                              {account.nama}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {account.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Username */}
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {account.username}
                      </td>

                      {/* Role */}
                      <td className="py-3.5 px-4">{getRoleBadge(account.role)}</td>

                      {/* Angkatan */}
                      <td className="py-3.5 px-4">
                        {account.angkatan ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 tabular-nums">
                            {account.angkatan}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            Dosen / Pengelola
                          </span>
                        )}
                      </td>

                      {/* Password + Copy */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <div className="font-mono bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[11px] flex items-center gap-1.5 min-w-[110px] justify-between">
                            <span>{isVisible ? account.password : '••••••••••'}</span>
                            <button
                              type="button"
                              onClick={() => togglePasswordVisibility(account.id)}
                              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                              title={isVisible ? 'Sembunyikan password' : 'Lihat password'}
                            >
                              {isVisible ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(account)}
                            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors"
                            title="Salin username & password"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            onClick={() => handleOpenPasswordModal(account)}
                            className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors"
                            title="Ganti / Reset Password User"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Status Akun */}
                      <td className="py-3.5 px-4">
                        {getStatusBadge(account.statusAkun)}
                        {account.catatanValidasi && (
                          <p
                            className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 max-w-[170px] truncate"
                            title={account.catatanValidasi}
                          >
                            {account.catatanValidasi}
                          </p>
                        )}
                      </td>

                      {/* Validasi & First Login */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span
                            className={`inline-block text-[10px] px-2 py-0.5 rounded font-medium ${
                              account.firstLogin
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {account.firstLogin ? 'Perlu Ganti Password' : 'Password Terverifikasi'}
                          </span>
                          {account.validatedBy && (
                            <p className="text-[10px] text-slate-400">
                              Oleh: <strong className="text-slate-600 dark:text-slate-300">{account.validatedBy}</strong>
                            </p>
                          )}
                          {account.tanggalValidasi && (
                            <p className="text-[10px] text-slate-400">{account.tanggalValidasi}</p>
                          )}
                        </div>
                      </td>

                      {/* Action buttons */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleQuickApprove(account)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-1"
                                title="Setujui dan Aktifkan Akun Langsung"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Validasi
                              </button>
                              <button
                                onClick={() => handleOpenValidateModal(account, 'Ditolak')}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-semibold border border-rose-200 dark:border-rose-800 transition-all flex items-center gap-1"
                                title="Tolak Pendaftaran Akun"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Tolak
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() =>
                                  handleOpenValidateModal(
                                    account,
                                    account.statusAkun === 'Ditangguhkan' ? 'Aktif' : 'Ditangguhkan'
                                  )
                                }
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                                  account.statusAkun === 'Ditangguhkan'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                                }`}
                                title={
                                  account.statusAkun === 'Ditangguhkan'
                                    ? 'Aktifkan Kembali'
                                    : 'Tangguhkan Akun'
                                }
                              >
                                {account.statusAkun === 'Ditangguhkan' ? 'Aktifkan' : 'Tangguhkan'}
                              </button>

                              <button
                                onClick={() => handleOpenPasswordModal(account)}
                                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors"
                                title="Setel Ulang Password"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              <button
                                onClick={() => handleDeleteUser(account)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                                title="Hapus Akun Pengguna"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Generate Akun Gelombang Angkatan (2025/2026, 2026/2027, 2027/n) */}
      {showGenerateWaveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Generate Akun & Password Angkatan
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Buat akun gelombang baru (2025/2026, 2026/2027, 2027/n)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGenerateWaveModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitGenerateWave} className="mt-4 space-y-4">
              {waveError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{waveError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Pilih Angkatan Target *
                </label>
                <select
                  value={wavePresetCohort}
                  onChange={(e) => setWavePresetCohort(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {allCohortYears.map((tahun) => (
                    <option key={tahun} value={tahun}>
                      Angkatan {tahun}
                    </option>
                  ))}
                  <option value="__custom__">+ Input Angkatan Baru (2027/n, mis. 2028/2029)</option>
                </select>
              </div>

              {wavePresetCohort === '__custom__' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Angkatan Kustom (YYYY/YYYY) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 2028/2029"
                    value={waveCustomCohort}
                    onChange={(e) => setWaveCustomCohort(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Jumlah Akun Mahasiswa yang Dibuat (1–50) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={waveCount}
                  onChange={(e) => setWaveCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p>
                  <strong>Pola Password Otomatis:</strong>{' '}
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                    {getCohortPasswordFormatLabel(
                      wavePresetCohort === '__custom__' ? waveCustomCohort : wavePresetCohort
                    )}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Akun baru berstatus awal <em>Menunggu Validasi</em> (dapat langsung diaktifkan massal oleh Admin/Kaprodi).
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowGenerateWaveModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  Generate Akun Angkatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset Massal Password Angkatan */}
      {showResetCohortModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Reset Massal Password Angkatan
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Terapkan ulang kata sandi untuk satu angkatan sekaligus
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowResetCohortModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitResetCohortPassword} className="mt-4 space-y-4">
              {resetCohortError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{resetCohortError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Pilih Angkatan *
                </label>
                <select
                  value={resetTargetCohort}
                  onChange={(e) => setResetTargetCohort(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {allCohortYears.map((tahun) => (
                    <option key={tahun} value={tahun}>
                      Angkatan {tahun} (
                      {cleanAccounts.filter((u) => u.angkatan === tahun).length} akun)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Metode Penyetelan Password *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetMode('pattern')}
                    className={`p-3 rounded-xl border text-left text-xs transition-all ${
                      resetMode === 'pattern'
                        ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p>Standar Angkatan</p>
                    <p className="text-[10px] font-mono opacity-80 mt-0.5">
                      {getCohortPasswordFormatLabel(resetTargetCohort)}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setResetMode('custom')}
                    className={`p-3 rounded-xl border text-left text-xs transition-all ${
                      resetMode === 'custom'
                        ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <p>Password Kustom</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Seragam per angkatan</p>
                  </button>
                </div>
              </div>

              {resetMode === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Password Baru untuk Angkatan {resetTargetCohort} *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Minimal 6 karakter"
                    value={resetCustomPassword}
                    onChange={(e) => setResetCustomPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResetCohortModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  Reset Password Angkatan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah User Baru */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Tambah Akun Pengguna Baru
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kredensial login portal S2 Pendidikan Dasar
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-4">
              {addUserError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{addUserError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Lengkap & Gelar *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Dr. H. Ahmad Fauzi, M.Pd. / Fadhilah Putri, S.Pd."
                  value={newUserForm.nama}
                  onChange={(e) => setNewUserForm({ ...newUserForm, nama: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Username / NIM / NIDN *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 732686122034"
                    value={newUserForm.username}
                    onChange={(e) => setNewUserForm({ ...newUserForm, username: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Aktif *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="user@unimen.ac.id"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Peran / Role *
                  </label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) =>
                      setNewUserForm({ ...newUserForm, role: e.target.value as UserRole })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="mahasiswa">Mahasiswa</option>
                    <option value="dosen">Dosen</option>
                    <option value="kaprodi">Kaprodi</option>
                    <option value="direktur">Direktur</option>
                    <option value="gpmf">GPMF</option>
                    <option value="admin">Admin Staf</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Status Validasi Awal *
                  </label>
                  <select
                    value={newUserForm.statusAkun}
                    onChange={(e) =>
                      setNewUserForm({
                        ...newUserForm,
                        statusAkun: e.target.value as AccountStatus,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Aktif">Aktif Langsung</option>
                    <option value="Menunggu Validasi">Menunggu Validasi</option>
                  </select>
                </div>
              </div>

              {newUserForm.role === 'mahasiswa' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Angkatan Mahasiswa *
                    </label>
                    <select
                      value={newUserForm.angkatan}
                      onChange={(e) =>
                        setNewUserForm({ ...newUserForm, angkatan: e.target.value })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {allCohortYears.map((tahun) => (
                        <option key={tahun} value={tahun}>
                          Angkatan {tahun}
                        </option>
                      ))}
                      <option value="__custom__">+ Angkatan Lainnya (2027/n)</option>
                    </select>
                  </div>
                  {newUserForm.angkatan === '__custom__' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Isi Tahun Angkatan *
                      </label>
                      <input
                        type="text"
                        placeholder="Misal: 2028/2029"
                        value={newUserForm.customAngkatan}
                        onChange={(e) =>
                          setNewUserForm({ ...newUserForm, customAngkatan: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Password Awal (Min 6 Karakter) *
                  </label>
                  {newUserForm.role === 'mahasiswa' && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetYr =
                          newUserForm.angkatan === '__custom__'
                            ? newUserForm.customAngkatan || '2028/2029'
                            : newUserForm.angkatan;
                        setNewUserForm({
                          ...newUserForm,
                          password: generateCohortPassword(targetYr, newUserForm.username || '0001'),
                        });
                      }}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Auto-Generate Password Angkatan
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Masukkan password awal atau klik Auto-Generate"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  User akan diminta memperbarui password saat login pertama kali.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  Simpan & Tambah Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Ganti / Reset Password */}
      {showPasswordModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Setel Ulang Password
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pengguna: {selectedAccount.nama}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePassword} className="mt-4 space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p>
                  <strong>Username:</strong>{' '}
                  <span className="font-mono">{selectedAccount.username}</span>
                </p>
                <p>
                  <strong>Role / Angkatan:</strong> {selectedAccount.role}
                  {selectedAccount.angkatan ? ` · ${selectedAccount.angkatan}` : ''}
                </p>
                <p>
                  <strong>Password Saat Ini:</strong>{' '}
                  <span className="font-mono bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    {selectedAccount.password}
                  </span>
                </p>
              </div>

              {passwordError && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{passwordError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Password Baru (Min 6 Karakter) *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Masukkan kata sandi baru"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Konfirmasi Password Baru *
                </label>
                <input
                  type="password"
                  required
                  placeholder="Ketik ulang kata sandi baru"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                {selectedAccount.angkatan && (
                  <button
                    type="button"
                    onClick={() => {
                      const std = generateCohortPassword(
                        selectedAccount.angkatan,
                        selectedAccount.nimOrNidn || selectedAccount.username
                      );
                      setNewPassword(std);
                      setConfirmPassword(std);
                      setPasswordError(null);
                    }}
                    className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                  >
                    Gunakan Pola Angkatan (
                    {generateCohortPassword(
                      selectedAccount.angkatan,
                      selectedAccount.nimOrNidn || selectedAccount.username
                    )}
                    )
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNewPassword('password123');
                    setConfirmPassword('password123');
                    setPasswordError(null);
                  }}
                  className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                >
                  Setel Default ("password123")
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  Perbarui Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Validasi Akun Pendaftar */}
      {showValidateModal && selectedAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                    validationStatus === 'Aktif'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600'
                      : validationStatus === 'Ditolak'
                      ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600'
                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-600'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Validasi & Telaah Akun Pengguna
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedAccount.nama} ({selectedAccount.username})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowValidateModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmValidation} className="mt-4 space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                <p>
                  <strong>Nama Lengkap:</strong> {selectedAccount.nama}
                </p>
                <p>
                  <strong>NIM/NIDN/Username:</strong>{' '}
                  <span className="font-mono">{selectedAccount.username}</span>
                </p>
                <p>
                  <strong>Email:</strong> {selectedAccount.email}
                </p>
                <p>
                  <strong>Peran / Angkatan:</strong> {selectedAccount.role}
                  {selectedAccount.angkatan ? ` · Angkatan ${selectedAccount.angkatan}` : ''}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tentukan Keputusan Status Akun:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setValidationStatus('Aktif')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      validationStatus === 'Aktif'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    ✓ Aktifkan Akun
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidationStatus('Ditangguhkan')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      validationStatus === 'Ditangguhkan'
                        ? 'bg-amber-500 text-white border-amber-500 shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    ⏸ Tangguhkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setValidationStatus('Ditolak')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      validationStatus === 'Ditolak'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    ✕ Tolak Akun
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan / Keterangan Validasi:
                </label>
                <textarea
                  rows={3}
                  value={validationCatatan}
                  onChange={(e) => setValidationCatatan(e.target.value)}
                  placeholder="Tulis alasan persetujuan, penolakan, atau instruksi tindak lanjut..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowValidateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-xl text-white font-bold text-xs shadow-md transition-all ${
                    validationStatus === 'Aktif'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : validationStatus === 'Ditolak'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-amber-600 hover:bg-amber-700'
                  }`}
                >
                  Konfirmasi Keputusan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
