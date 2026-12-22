import React, { useState } from 'react';
import {
  ShieldAlert,
  Key,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  X,
  ArrowRight
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const FirstLoginPasswordModal: React.FC = () => {
  const {
    promptChangePassword,
    dismissChangePasswordPrompt,
    isChangePasswordModalOpen,
    setIsChangePasswordModalOpen,
    changeCurrentUserPassword,
    userRole,
    activeUserId,
    userAccounts
  } = useApp();

  // If user clicks "Ya, perbarui sekarang", we show the form
  const [showFormMode, setShowFormMode] = useState<boolean>(false);

  // Form fields
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Find user account info to check if first login
  const currentUserAcc = userAccounts.find(
    (u) => u.userId === activeUserId || (userRole === 'admin' && u.role === 'admin')
  ) || userAccounts.find((u) => u.role === userRole);

  const isFirstLogin = currentUserAcc?.firstLogin ?? true;

  const isOpen = promptChangePassword || isChangePasswordModalOpen;

  if (!isOpen) return null;

  const handleDismiss = () => {
    dismissChangePasswordPrompt(false);
    setIsChangePasswordModalOpen(false);
    setShowFormMode(false);
    setFormError(null);
  };

  const handleStartUpdate = () => {
    setShowFormMode(true);
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!isFirstLogin && !oldPassword.trim()) {
      setFormError('Mohon masukkan kata sandi lama Anda.');
      return;
    }

    if (newPassword.length < 6) {
      setFormError('Kata sandi baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    const res = changeCurrentUserPassword(oldPassword, newPassword);
    if (res.success) {
      setFormSuccess(res.message);
      setTimeout(() => {
        setFormSuccess(null);
        handleDismiss();
      }, 1500);
    } else {
      setFormError(res.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-200 overflow-hidden relative">
        {/* Close button */}
        <button
          onClick={handleDismiss}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          title="Tutup dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {!showFormMode && !isChangePasswordModalOpen ? (
          /* Step 1: Decision Modal for First-Time Login (Ya vs Nanti/Tidak) */
          <div className="text-center space-y-4 pt-2">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-indigo-500/25">
              <Key className="w-8 h-8" />
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 mb-2">
                Pemberitahuan Keamanan Akun
              </span>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                Perbarui Password Baru Sekarang?
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Halo! Anda terdeteksi baru pertama kali masuk atau masih menggunakan kata sandi bawaan sistem. Demi keamanan data akademik Anda, apakah Anda ingin memperbarui password baru sekarang?
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-left text-xs text-slate-600 space-y-1">
              <p className="font-semibold text-slate-800">Manfaat memperbarui password:</p>
              <ul className="list-disc list-inside space-y-0.5 text-slate-500 text-[11px]">
                <li>Mencegah akses yang tidak sah ke dokumen & nilai Anda</li>
                <li>Memenuhi standar kepatuhan audit keamanan akademik</li>
                <li>Dapat diganti kapan saja melalui tab Profil akun</li>
              </ul>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                onClick={handleDismiss}
                className="w-full sm:w-1/2 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all order-2 sm:order-1"
              >
                Nanti Saja / Tidak Sekarang
              </button>
              <button
                type="button"
                onClick={handleStartUpdate}
                className="w-full sm:w-1/2 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.02] flex items-center justify-center gap-1.5 order-1 sm:order-2"
              >
                <span>Ya, Perbarui Sekarang</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* Step 2: Form Ganti Password Baru */
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Perbarui Kata Sandi Akun</h3>
                <p className="text-xs text-slate-500">Buat password baru yang kuat & aman</p>
              </div>
            </div>

            {formSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2 animate-fadeIn">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2 animate-fadeIn">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {!isFirstLogin && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kata Sandi Lama *
                  </label>
                  <div className="relative">
                    <input
                      type={showOld ? 'text' : 'password'}
                      required
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="Masukkan kata sandi lama Anda"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowOld(!showOld)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kata Sandi Baru (Min. 6 Karakter) *
                </label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Buat kata sandi baru"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ulangi Kata Sandi Baru *
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ketik ulang kata sandi baru"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors"
                >
                  Nanti Saja
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all"
                >
                  Simpan Password Baru
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
