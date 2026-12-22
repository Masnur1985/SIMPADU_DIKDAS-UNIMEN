import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  User,
  LogOut,
  Save,
  CheckCircle2,
  Mail,
  Phone,
  Building,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Award,
  Archive,
  FileCheck,
  Key,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  Shield,
  Clock,
  Check
} from 'lucide-react';
import { StudentDocumentRepositoryView } from '../repository/StudentDocumentRepositoryView';

export const UserProfileView: React.FC = () => {
  const {
    userRole,
    activeUserId,
    adminProfile,
    dosenList,
    mahasiswaList,
    updateCurrentProfile,
    updateAdminProfile,
    logout,
    studentDocumentList,
    userAccounts,
    changeCurrentUserPassword,
  } = useApp();

  const [profileTab, setProfileTab] = useState<'biodata' | 'keamanan' | 'repository'>('biodata');

  const currentDosen = dosenList.find((d) => d.id === activeUserId);
  const currentMahasiswa = mahasiswaList.find((m) => m.id === activeUserId);
  const myStudentDocuments = studentDocumentList.filter((d) => d.mahasiswaId === activeUserId);

  // Current user account record for security details
  const currentUserAccount = userAccounts.find(
    (u) => u.userId === activeUserId || (userRole === 'admin' && u.role === 'admin')
  ) || userAccounts.find((u) => u.role === userRole);

  const isFirstLogin = currentUserAccount?.firstLogin ?? false;

  // Form states based on role
  const [nama, setNama] = useState(
    userRole === 'admin'
      ? adminProfile.nama
      : userRole === 'gpmf'
      ? 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.'
      : userRole === 'mahasiswa'
      ? currentMahasiswa?.nama || ''
      : currentDosen?.nama || ''
  );

  const [gelar, setGelar] = useState(userRole === 'gpmf' ? 'S.Pd., M.Pd.' : currentDosen?.gelar || '');
  const [nomorInduk, setNomorInduk] = useState(
    userRole === 'admin'
      ? adminProfile.nip
      : userRole === 'gpmf'
      ? '0920046501'
      : userRole === 'mahasiswa'
      ? currentMahasiswa?.nim || ''
      : currentDosen?.nidn || ''
  );

  const [email, setEmail] = useState(
    userRole === 'admin'
      ? adminProfile.email
      : userRole === 'gpmf'
      ? 'gpmf.pasca@unimen.ac.id'
      : userRole === 'mahasiswa'
      ? currentMahasiswa?.email || ''
      : currentDosen?.email || ''
  );

  const [telepon, setTelepon] = useState(userRole === 'admin' ? adminProfile.telepon : '+62 812-4215-8890');
  const [keahlian, setKeahlian] = useState(userRole === 'gpmf' ? 'Penjaminan Mutu & Pendidikan Dasar' : currentDosen?.keahlian || 'Pendidikan Dasar');
  const [konsentrasi, setKonsentrasi] = useState(currentMahasiswa?.konsentrasi || 'Pembelajaran IPA SD');

  const [saveSuccess, setSaveSuccess] = useState(false);

  // Password Change Form States
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  const handleSaveBiodata = (e: React.FormEvent) => {
    e.preventDefault();
    if (userRole === 'admin') {
      updateAdminProfile({
        nama,
        nip: nomorInduk,
        email,
        telepon,
      });
    } else if (userRole === 'mahasiswa') {
      updateCurrentProfile({
        nama,
        nim: nomorInduk,
        email,
        konsentrasi,
      });
    } else {
      updateCurrentProfile({
        nama,
        gelar,
        nidn: nomorInduk,
        email,
        keahlian,
      });
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!isFirstLogin && !oldPassword.trim()) {
      setPasswordError('Mohon masukkan kata sandi lama Anda.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('Kata sandi baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Konfirmasi kata sandi baru tidak sama.');
      return;
    }

    const res = changeCurrentUserPassword(oldPassword, newPassword);
    if (res.success) {
      setPasswordSuccess(res.message);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordSuccess(null), 4000);
    } else {
      setPasswordError(res.message);
    }
  };

  // Password strength helper
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 2) return { score: 1, label: 'Cukup', color: 'bg-amber-500' };
    if (score <= 4) return { score: 2, label: 'Kuat', color: 'bg-blue-500' };
    return { score: 3, label: 'Sangat Kuat', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);

  const getRoleHeaderInfo = () => {
    switch (userRole) {
      case 'admin':
        return {
          title: 'Profil Administrator & Staf Akademik',
          badge: 'Administrator Sistem',
          desc: 'Pengelola operasional jadwal, data mahasiswa, dan dosen Pascasarjana UNIMEN.',
          icon: Building,
          bgGradient: 'from-slate-800 to-indigo-900',
        };
      case 'gpmf':
        return {
          title: 'Profil Ketua Gugus Penjaminan Mutu Fakultas (GPMF)',
          badge: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.',
          desc: 'Auditor penjaminan mutu, monitoring evaluasi berkala, dan penilai data dukung akreditasi LAMDIK Pascasarjana UNIMEN.',
          icon: ShieldCheck,
          bgGradient: 'from-teal-900 to-indigo-950',
        };
      case 'kaprodi':
        return {
          title: 'Profil Ketua Program Studi (Kaprodi)',
          badge: 'Dr. Masnur, S.Pd., M.Pd.',
          desc: 'Pimpinan penyelenggara kurikulum OBE, penugasan dosen, dan dewan penguji tugas akhir.',
          icon: BookOpen,
          bgGradient: 'from-emerald-800 to-teal-900',
        };
      case 'dosen':
        return {
          title: 'Profil Dosen Pengampu & Pembimbing',
          badge: currentDosen?.nama ? `${currentDosen.nama}, ${currentDosen.gelar}` : 'Dosen S2',
          desc: 'Tenaga pendidik pengampu mata kuliah, penilai CPMK, dan dewan penguji tesis.',
          icon: User,
          bgGradient: 'from-teal-800 to-slate-900',
        };
      case 'mahasiswa':
        return {
          title: 'Profil Mahasiswa Magister (S2)',
          badge: currentMahasiswa?.nama || 'Mahasiswa S2',
          desc: `Mahasiswa aktif Angkatan ${currentMahasiswa?.angkatan || '2025/2026'} • Semester ${currentMahasiswa?.semester || 1}.`,
          icon: GraduationCap,
          bgGradient: 'from-emerald-800 to-cyan-900',
        };
      case 'direktur':
        return {
          title: 'Profil Direktur Program Pascasarjana',
          badge: 'Dr. Drs. Yunus Busa, M.Si.',
          desc: 'Pimpinan Program Pascasarjana Universitas Muhammadiyah Enrekang.',
          icon: ShieldCheck,
          bgGradient: 'from-blue-900 to-slate-900',
        };
      default:
        return {
          title: 'Profil Pengguna',
          badge: 'Pengguna',
          desc: 'Sistem Informasi Manajemen Program Studi S2.',
          icon: User,
          bgGradient: 'from-slate-800 to-slate-900',
        };
    }
  };

  const headerInfo = getRoleHeaderInfo();
  const HeaderIcon = headerInfo.icon;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Banner */}
      <div className={`p-6 sm:p-8 rounded-3xl bg-gradient-to-r ${headerInfo.bgGradient} text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0">
            <HeaderIcon className="w-7 h-7 text-white" />
          </div>
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider">
              {headerInfo.badge}
            </span>
            <h1 className="text-xl sm:text-2xl font-black mt-1 tracking-tight">
              {headerInfo.title}
            </h1>
            <p className="text-xs text-white/80 mt-0.5">
              {headerInfo.desc}
            </p>
          </div>
        </div>

        {/* Explicit Logout Button on Profile */}
        <button
          onClick={logout}
          className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg transition flex items-center gap-2 self-start sm:self-center shrink-0"
        >
          <LogOut className="w-4 h-4" /> Keluar (Logout)
        </button>
      </div>

      {/* Navigation Tabs for Profile */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
        <button
          type="button"
          onClick={() => setProfileTab('biodata')}
          className={`flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl transition ${
            profileTab === 'biodata'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          } flex items-center justify-center gap-2`}
        >
          <User className="w-4 h-4 text-emerald-600" />
          <span>Biodata Diri</span>
        </button>

        <button
          type="button"
          onClick={() => setProfileTab('keamanan')}
          className={`flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl transition ${
            profileTab === 'keamanan'
              ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          } flex items-center justify-center gap-2`}
        >
          <Key className="w-4 h-4 text-indigo-600" />
          <span>Keamanan & Ganti Password</span>
          {isFirstLogin && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Disarankan mengganti password" />
          )}
        </button>

        {userRole === 'mahasiswa' && (
          <button
            type="button"
            onClick={() => setProfileTab('repository')}
            className={`flex-1 py-2.5 px-4 text-xs font-semibold rounded-xl transition ${
              profileTab === 'repository'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            } flex items-center justify-center gap-2`}
          >
            <Archive className="w-4 h-4 text-emerald-600" />
            <span>Repositori Dokumen ({myStudentDocuments.length})</span>
          </button>
        )}
      </div>

      {/* TAB 1: BIODATA DIRI */}
      {profileTab === 'biodata' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              Informasi Data Diri & Akun
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              Role Terkunci: <strong>{userRole.toUpperCase()}</strong>
            </span>
          </div>

          <form onSubmit={handleSaveBiodata} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap:
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                />
              </div>

              {userRole !== 'admin' && userRole !== 'mahasiswa' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Gelar Akademik:
                  </label>
                  <input
                    type="text"
                    value={gelar}
                    onChange={(e) => setGelar(e.target.value)}
                    placeholder="S.Pd., M.Pd."
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {userRole === 'mahasiswa' ? 'NIM Mahasiswa:' : userRole === 'admin' ? 'NIP / NUPTK:' : 'NIDN Dosen:'}
                </label>
                <input
                  type="text"
                  required
                  value={nomorInduk}
                  onChange={(e) => setNomorInduk(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Aktif:
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nomor WhatsApp / HP:
                </label>
                <input
                  type="text"
                  value={telepon}
                  onChange={(e) => setTelepon(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            {userRole === 'mahasiswa' && (
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Konsentrasi Bidang Studi:
                </label>
                <select
                  value={konsentrasi}
                  onChange={(e) => setKonsentrasi(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                  <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                  <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
                  <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
                  <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
                </select>
              </div>
            )}

            {(userRole === 'dosen' || userRole === 'kaprodi' || userRole === 'direktur') && (
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Bidang Keahlian / Kepakaran PCK:
                </label>
                <input
                  type="text"
                  value={keahlian}
                  onChange={(e) => setKeahlian(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>
            )}

            {/* Institutional Static Data */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Institusi Perguruan Tinggi:</span>
                <span className="font-bold text-slate-700 dark:text-slate-200">Universitas Muhammadiyah Enrekang</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Fakultas / Direktorat:</span>
                <span className="font-bold text-slate-700 dark:text-slate-200">Direktorat Pascasarjana</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Program Studi:</span>
                <span className="font-bold text-emerald-600">Magister (S2) Pendidikan Dasar (KKNI Level 8)</span>
              </div>
            </div>

            {saveSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Perubahan profil berhasil disimpan ke sistem!
              </div>
            )}

            <div className="pt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={logout}
                className="px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar dari Akun Ini
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> Simpan Pembaruan Profil
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: KEAMANAN & GANTI PASSWORD BARU */}
      {profileTab === 'keamanan' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Key className="w-4 h-4 text-indigo-600" />
                Pengaturan Keamanan & Ganti Password Baru
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Amankan akun portal akademik Anda dengan mengganti kata sandi secara berkala.
              </p>
            </div>
            <div className="px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Status: {currentUserAccount?.statusAkun || 'Aktif'}
            </div>
          </div>

          {/* Alert if default / first login password */}
          {isFirstLogin && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-800">
                <Clock className="w-4 h-4 text-amber-600" />
                <span>Akun Anda Masih Menggunakan Password Bawaan Awal</span>
              </div>
              <p className="text-amber-700 leading-relaxed">
                Anda baru pertama kali masuk ke sistem. Sangat disarankan untuk segera memperbarui password baru agar privasi dokumen, tugas akhir, dan nilai akademik Anda tetap terjaga.
              </p>
            </div>
          )}

          {passwordSuccess && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{passwordSuccess}</span>
            </div>
          )}

          {passwordError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2 animate-fadeIn">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4">
            {/* Old Password (not strictly required if firstLogin, but prompted) */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Kata Sandi Lama {!isFirstLogin && '*'}
              </label>
              <div className="relative">
                <input
                  type={showOldPassword ? 'text' : 'password'}
                  required={!isFirstLogin}
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder={isFirstLogin ? 'Kosongkan jika baru pertama kali login' : 'Masukkan password lama Anda'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showOldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Kata Sandi Baru (Minimal 6 Karakter) *
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Ketik kata sandi baru yang kuat"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password strength bar */}
              {newPassword.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Kekuatan Sandi:</span>
                    <span className="font-bold text-slate-700">{strength.label}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                    <div className={`h-full flex-1 ${strength.score >= 1 ? strength.color : 'bg-slate-200'}`} />
                    <div className={`h-full flex-1 ${strength.score >= 2 ? strength.color : 'bg-slate-200'}`} />
                    <div className={`h-full flex-1 ${strength.score >= 3 ? strength.color : 'bg-slate-200'}`} />
                  </div>
                </div>
              )}
            </div>

            {/* Confirm New Password */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Konfirmasi Kata Sandi Baru *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru Anda"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 space-y-1">
              <p className="font-bold text-slate-800 dark:text-slate-200">Tips Kata Sandi Aman:</p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                <li>Gunakan minimal 6 karakter (disarankan 8 karakter atau lebih)</li>
                <li>Campurkan huruf besar, huruf kecil, dan angka</li>
                <li>Jangan gunakan tanggal lahir atau NIM/NIDN sebagai password</li>
              </ul>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all flex items-center gap-2 hover:scale-[1.01]"
              >
                <Save className="w-4 h-4" />
                Simpan Password Baru
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 3: REPOSITORY MAHASISWA */}
      {userRole === 'mahasiswa' && profileTab === 'repository' && (
        <StudentDocumentRepositoryView
          targetMahasiswaId={activeUserId}
          title="Repositori Dokumen Digital Mahasiswa"
          description="Arsip resmi naskah akhir tesis (PDF), artikel rekognisi jurnal terakreditasi, LoA resmi, serta sertifikat Turnitin & kaji etik riset Anda."
        />
      )}
    </div>
  );
};
