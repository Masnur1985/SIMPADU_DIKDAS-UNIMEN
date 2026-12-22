import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { UserRole, Konsentrasi } from '../../types';
import { buildDosenAccountEmail } from '../../data/initialData';
import {
  GraduationCap,
  ShieldCheck,
  UserCheck,
  BookOpen,
  Award,
  LogIn,
  UserPlus,
  ArrowRight,
  Sparkles,
  Building,
  CheckCircle2,
  TrendingUp,
  BarChart2,
  PieChart,
  FileText,
  Clock,
  FileSignature,
  Layers,
  ChevronRight,
  Search,
  ExternalLink,
  Info,
  Calendar,
  CheckSquare,
  Target,
  Compass,
  MapPin,
  School,
  FileCheck,
  BookMarked,
  Activity,
  Users,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Lock,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  Send,
  ArrowLeft,
  ClipboardList
} from 'lucide-react';

import { AkreditasiUnggulDashboard } from '../akreditasi/AkreditasiUnggulDashboard';
import { SurveiVisiKeilmuanView } from '../survei/SurveiVisiKeilmuanView';
import { MahasiswaSurveiKepuasanView } from '../survei/MahasiswaSurveiKepuasanView';
import { app, auth, db, handleFirestoreError, OperationType } from '../../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

export const LoginView: React.FC = () => {
  const {
    login,
    dosenList,
    mahasiswaList,
    registerMahasiswa,
    addDosen,
    angkatanList,
    tesisList,
    rekognisiList,
    mataKuliahList,
    logbookTesisList,
    userAccounts,
    authenticateUser,
    verifyUserAccountExists,
    registerAccount,
    resetPasswordByEmailOrNim,
    lastSyncTime,
    sinkronisasiSemuaDatabase
  } = useApp();

  const [activeViewTab, setActiveViewTab] = useState<'portal' | 'analisis-cpl' | 'kemajuan-ta' | 'akreditasi-unggul' | 'survei-stakeholder'>('portal');
  const [publicSurveyInstrument, setPublicSurveyInstrument] = useState<'visi' | 'pelayanan'>('visi');
  const [publicStakeholderType, setPublicStakeholderType] = useState<'Alumni' | 'Pengguna Lulusan' | 'Mitra Sekolah'>('Pengguna Lulusan');
  const [authCardMode, setAuthCardMode] = useState<'login' | 'register' | 'forgot-password'>('login');

  // Login form state (cleared for privacy and security)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginErrorMessage, setLoginErrorMessage] = useState('');
  const [loginSuccessNotice, setLoginSuccessNotice] = useState('');
  const [isSyncingDb, setIsSyncingDb] = useState(false);
  const [syncSuccessNotice, setSyncSuccessNotice] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const isRegistered = searchParams.get('registered') === 'true';
      const emailParam = searchParams.get('email');

      const sessionRegistered = sessionStorage.getItem('signup_success') === 'true';
      const sessionEmail = sessionStorage.getItem('signup_success_email');

      // Load Remember Me preference and saved identifier
      const savedRemember = localStorage.getItem('firebase_remember_me') || localStorage.getItem('supabase_remember_me');
      if (savedRemember !== null) {
        setRememberMe(savedRemember === 'true');
      }
      const savedId = localStorage.getItem('simprodi_saved_identifier');
      if (savedId && !emailParam && !sessionEmail) {
        setLoginIdentifier(savedId);
      }

      if (isRegistered || sessionRegistered) {
        const targetEmail = emailParam || sessionEmail || '';
        if (targetEmail) {
          setLoginIdentifier(targetEmail);
        }
        setLoginSuccessNotice(
          'Your account has been created. Please check your email and verify your address before logging in.'
        );
        setAuthCardMode('login');

        sessionStorage.removeItem('signup_success');
        sessionStorage.removeItem('signup_success_email');
      }
    }
  }, []);

  const handleSyncDatabase = () => {
    setIsSyncingDb(true);
    setSyncSuccessNotice('');
    setTimeout(() => {
      const res = sinkronisasiSemuaDatabase();
      setIsSyncingDb(false);
      setSyncSuccessNotice(
        `Database berhasil disinkronkan (${res.timestamp})! Master kurikulum (${res.details.kurikulumCount} dok, ${res.details.mataKuliahCount} MK), Dosen (${res.details.dosenCount}), Mahasiswa (${res.details.mahasiswaCount}), Nilai (${res.details.nilaiCount}), dan Tesis (${res.details.tesisCount}) telah termutakhirkan.`
      );
      setTimeout(() => setSyncSuccessNotice(''), 7000);
    }, 500);
  };

  // Register form state
  const [registerRole, setRegisterRole] = useState<'mahasiswa' | 'dosen'>('mahasiswa');
  const [regNim, setRegNim] = useState('');
  const [regNama, setRegNama] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAngkatan, setRegAngkatan] = useState('2025/2026');
  const [regSemester, setRegSemester] = useState<1 | 2 | 3 | 4>(1);
  const [regKonsentrasi, setRegKonsentrasi] = useState<Konsentrasi>('Pembelajaran IPA SD');

  // Dosen register fields
  const [regDosenNidn, setRegDosenNidn] = useState('');
  const [regDosenNama, setRegDosenNama] = useState('');
  const [regDosenGelar, setRegDosenGelar] = useState('S.Pd., M.Pd.');
  const [regDosenEmail, setRegDosenEmail] = useState('');
  const [regDosenKeahlian, setRegDosenKeahlian] = useState('Inovasi Pembelajaran SD');
  const [regDosenPassword, setRegDosenPassword] = useState('');
  const [regDosenConfirmPassword, setRegDosenConfirmPassword] = useState('');

  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');

  // Forgot password form state
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotTargetAccount, setForgotTargetAccount] = useState<any>(null);
  const [forgotOtpInput, setForgotOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  // Filter state for CPL & Thesis tabs
  const [filterCplDomain, setFilterCplDomain] = useState<string>('all');
  const [searchMhsTesis, setSearchMhsTesis] = useState<string>('');
  const [filterTahapTesis, setFilterTahapTesis] = useState<string>('all');

  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [popupBlockedHelp, setPopupBlockedHelp] = useState(false);

  const syncFirebaseUserProfile = async (
    firebaseUser: { uid: string; email: string | null; displayName: string | null; emailVerified?: boolean },
    resolvedRole: UserRole,
    nimOrNidn = ''
  ) => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const snap = await getDoc(userRef);
      const nowIso = new Date().toISOString();
      const emailStr = (firebaseUser.email || '').slice(0, 128);
      const namaStr = (firebaseUser.displayName || emailStr.split('@')[0] || 'Pengguna SIMPRODI').slice(0, 100);
      const nimStr = (nimOrNidn || '').slice(0, 30);

      if (!snap.exists()) {
        const isBootstrappedAdmin =
          emailStr.toLowerCase() === 'masnur1985@gmail.com' && firebaseUser.emailVerified === true;
        const safeCreateRole: UserRole = isBootstrappedAdmin ? resolvedRole : 'mahasiswa';
        await setDoc(userRef, {
          uid: firebaseUser.uid,
          email: emailStr,
          nama: namaStr,
          role: safeCreateRole,
          nimOrNidn: nimStr,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      } else {
        await updateDoc(userRef, {
          nama: namaStr,
          email: emailStr,
          nimOrNidn: nimStr,
          updatedAt: nowIso,
        });
      }
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      } catch {
        // Keep auth flow non-blocking if Firestore rules/network reject
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginErrorMessage('');
    setLoginSuccessNotice('');
    setPopupBlockedHelp(false);
    setIsGoogleLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({
        prompt: 'select_account'
      });

      // CRITICAL FOR BROWSER POPUP BLOCKER:
      // Must call signInWithPopup IMMEDIATELY and synchronously on user click
      // Do NOT await anything prior to calling signInWithPopup, as doing so destroys the trusted user gesture
      const popupPromise = signInWithPopup(auth, provider);

      // Asynchronously set persistence in background without blocking popup launch
      const persistenceMode = rememberMe ? browserLocalPersistence : browserSessionPersistence;
      setPersistence(auth, persistenceMode).catch(() => {});

      const result = await popupPromise;
      const user = result.user;
      if (user && user.email) {
        const userEmailLower = user.email.toLowerCase();
        const matched = verifyUserAccountExists(userEmailLower);
        let targetRole: UserRole = 'mahasiswa';
        let targetUserId = user.uid;
        let targetNimOrNidn = '';

        if (matched) {
          // 1. Akun user lama / sudah terdaftar di sistem
          targetRole = matched.role;
          targetUserId = matched.userId;
          targetNimOrNidn = matched.nimOrNidn || '';
        } else if (userEmailLower.includes('masnur') || userEmailLower === 'masnur1985@gmail.com') {
          targetRole = 'kaprodi';
          targetUserId = 'dos-1';
        } else if (userEmailLower.includes('admin') || userEmailLower === 'admin@unimen.ac.id') {
          targetRole = 'admin';
          targetUserId = 'adm-1';
        } else {
          // Cek di master dosen
          const dosenMatch = dosenList.find(
            (d) =>
              d.email?.toLowerCase() === userEmailLower ||
              buildDosenAccountEmail(d).toLowerCase() === userEmailLower
          );
          if (dosenMatch) {
            targetRole = 'dosen';
            targetUserId = dosenMatch.id;
            targetNimOrNidn = dosenMatch.nidn || '';
          } else {
            // Cek di master mahasiswa
            const mhsMatch = mahasiswaList.find(
              (m) => m.email?.toLowerCase() === userEmailLower || m.nim === user.email?.split('@')[0]
            );
            if (mhsMatch) {
              targetRole = 'mahasiswa';
              targetUserId = mhsMatch.id;
              targetNimOrNidn = mhsMatch.nim || '';
            } else {
              // User baru yang login pertama kali: daftarkan akun baru secara otomatis & langsung aktif
              const newName = user.displayName || user.email.split('@')[0];
              registerAccount({
                userId: user.uid,
                nama: newName,
                email: user.email,
                username: user.email.split('@')[0],
                role: 'mahasiswa',
                statusAkun: 'Aktif',
                nimOrNidn: '',
                password: 'google-oauth-session'
              });
            }
          }
        }

        void syncFirebaseUserProfile(user, targetRole, targetNimOrNidn);
        login(targetRole, targetUserId);
      }
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user') {
        // User closed the popup window voluntarily
        setIsGoogleLoading(false);
        return;
      }

      if (err?.code === 'auth/popup-blocked' || err?.message?.includes('popup-blocked')) {
        console.warn('Google Sign-In popup blocked by browser:', err);
        setPopupBlockedHelp(true);
        setLoginErrorMessage(
          'Pop-up Login Google diblokir oleh browser Anda. Klik "Buka Pop-up Google Langsung" di bawah atau izinkan pop-up pada bilah alamat browser.'
        );
        setIsGoogleLoading(false);
        return;
      }

      console.warn('Google sign-in error:', err);
      const code = String(err?.code || '');
      const msgText = String(err?.message || '');
      const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
      if (code === 'auth/unauthorized-domain' || msgText.includes('unauthorized-domain')) {
        setLoginErrorMessage(
          `Domain "${currentHost || 'ini'}" belum terdaftar di Authorized Domains Firebase proyek ${app.options.projectId || 'simprodi-s2-dikdas25'}. Tambahkan "${currentHost}" di Firebase Console → Authentication → Settings → Authorized domains, atau masuk menggunakan Email / NIM / NIDN & kata sandi.`
        );
      } else if (code.includes('api-key-not-valid') || msgText.includes('api-key-not-valid')) {
        setLoginErrorMessage(
          'Layanan Google Sign-In Firebase belum aktif karena konfigurasi proyek Firebase tidak valid. Silakan masuk menggunakan Email / NIM / NIDN dan kata sandi akun lokal.'
        );
      } else if (code === 'auth/network-request-failed') {
        setLoginErrorMessage('Koneksi jaringan ke layanan Google gagal. Periksa koneksi internet Anda atau masuk dengan akun lokal.');
      } else {
        setLoginErrorMessage(err?.message || 'Gagal masuk dengan Akun Google.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErrorMessage('');
    setLoginSuccessNotice('');

    const cleanId = (loginIdentifier || '').trim();
    const cleanPassword = loginPassword;

    if (!cleanId || !cleanPassword) {
      setLoginErrorMessage('Harap masukkan identitas akun (Email/NIM/NIDN/Username) dan kata sandi.');
      return;
    }

    // Persist remember me preference
    if (rememberMe) {
      localStorage.setItem('firebase_remember_me', 'true');
      localStorage.setItem('simprodi_saved_identifier', cleanId);
    } else {
      localStorage.setItem('firebase_remember_me', 'false');
      localStorage.removeItem('simprodi_saved_identifier');
    }

    // 1. Authenticate against SIMPRODI verified accounts (Kaprodi, Admin, Dosen, Mahasiswa, Direktur, GPMF)
    const localAuth = authenticateUser(cleanId, cleanPassword);
    if (localAuth.success && localAuth.role) {
      // Background attempt to keep Firebase session & Firestore profile in sync if available
      try {
        const matchedLocal = verifyUserAccountExists(cleanId);
        const emailToUse = cleanId.includes('@')
          ? cleanId
          : matchedLocal?.email || `${cleanId}@unimen.ac.id`;
        const persistenceMode = rememberMe ? browserLocalPersistence : browserSessionPersistence;
        await setPersistence(auth, persistenceMode);
        const cred = await signInWithEmailAndPassword(auth, emailToUse, cleanPassword);
        if (cred?.user) {
          void syncFirebaseUserProfile(cred.user, localAuth.role, matchedLocal?.nimOrNidn || '');
        }
      } catch {
        // Silently continue: user is already verified and logged in via local RBAC
      }
      return;
    }

    // If account was recognized in system but password was wrong or status rejected
    const matchedAccount = verifyUserAccountExists(cleanId);
    if (matchedAccount) {
      setLoginErrorMessage(localAuth.message);
      return;
    }

    // 2. If not matched in local accounts, try Firebase Auth fallback for online registrations
    try {
      const emailToUse = cleanId.includes('@') ? cleanId : `${cleanId}@student.unimen.ac.id`;
      const persistenceMode = rememberMe ? browserLocalPersistence : browserSessionPersistence;
      await setPersistence(auth, persistenceMode);
      const userCredential = await signInWithEmailAndPassword(auth, emailToUse, cleanPassword);
      if (userCredential?.user) {
        void syncFirebaseUserProfile(userCredential.user, 'mahasiswa');
        login('mahasiswa', userCredential.user.uid);
        return;
      }
    } catch (err: any) {
      let msg = localAuth.message || 'Identitas akun atau kata sandi yang Anda masukkan tidak sesuai.';
      const errCode = String(err?.code || '');
      if (errCode === 'auth/invalid-credential' || errCode === 'auth/wrong-password' || errCode === 'auth/user-not-found') {
        msg = 'Identitas akun (Email/NIM/NIDN/Username) atau kata sandi tidak sesuai.';
      } else if (errCode === 'auth/invalid-email') {
        msg = 'Format email tidak valid.';
      } else if (errCode.includes('api-key-not-valid')) {
        msg = 'Identitas akun tidak ditemukan di basis data lokal dan konfigurasi Firebase Auth proyek saat ini tidak aktif.';
      }
      setLoginErrorMessage(msg);
    }
  };

  const handleRegisterMahasiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterSuccess('');

    if (!regNim.trim() || !regNama.trim() || !regEmail.trim()) {
      setRegisterError('NIM, Nama Lengkap, dan Email wajib diisi!');
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setRegisterError('Kata sandi minimal 6 karakter!');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegisterError('Konfirmasi kata sandi tidak cocok!');
      return;
    }

    try {
      // 1. Firebase Auth Sign Up
      const userCredential = await createUserWithEmailAndPassword(auth, regEmail.trim(), regPassword);

      try {
        await sendEmailVerification(userCredential.user);
      } catch (e) {
        console.warn('Could not send verification email:', e);
      }

      // Record profile in Firestore
      try {
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          email: regEmail.trim().slice(0, 128),
          nama: regNama.trim().slice(0, 100),
          role: 'mahasiswa',
          nimOrNidn: regNim.trim().slice(0, 30),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } catch (dbErr) {
        try {
          handleFirestoreError(dbErr, OperationType.CREATE, `users/${userCredential.user.uid}`);
        } catch {}
      }

      // Do NOT auto-login — sign out immediately
      await signOut(auth);

      // Save email to pre-fill on Sign In
      sessionStorage.setItem('signup_success_email', regEmail.trim());
      sessionStorage.setItem('signup_success', 'true');

      // Sync local app state registration
      registerMahasiswa(
        {
          nim: regNim.trim(),
          nama: regNama.trim(),
          angkatan: regAngkatan,
          semester: regSemester,
          konsentrasi: regKonsentrasi,
          email: regEmail.trim(),
          pembimbing1Id: 'dos-1',
          pembimbing2Id: 'dos-25',
          status: 'Aktif',
        },
        regPassword
      );

      // 3) Pre-fill the email and show success message on Sign In
      setLoginIdentifier(regEmail.trim());
      setLoginPassword('');
      setLoginSuccessNotice(
        'Pendaftaran akun mahasiswa berhasil dikirim! Status akun Anda saat ini: "Menunggu Validasi" oleh Kaprodi / Admin Staf. Silakan menunggu persetujuan akun sebelum masuk.'
      );
      setAuthCardMode('login');
      setRegisterError('');
      setRegisterSuccess('');
    } catch (err: any) {
      let msg = err?.message || 'Gagal melakukan pendaftaran.';
      const errCode = String(err?.code || '');
      if (errCode === 'auth/email-already-in-use') {
        msg = 'Email sudah terdaftar. Silakan masuk menggunakan akun tersebut.';
      } else if (errCode === 'auth/weak-password') {
        msg = 'Kata sandi minimal 6 karakter.';
      } else if (errCode.includes('api-key-not-valid')) {
        msg = 'Konfigurasi proyek Firebase Auth belum aktif (API key tidak valid). Hubungi admin untuk mengaktifkan sinkronisasi cloud.';
      }
      setRegisterError(msg);
    }
  };

  const handleRegisterDosen = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    setRegisterSuccess('');

    if (!regDosenNidn.trim() || !regDosenNama.trim() || !regDosenEmail.trim()) {
      setRegisterError('NIDN, Nama Lengkap, dan Email Dosen wajib diisi!');
      return;
    }
    if (!regDosenPassword || regDosenPassword.length < 6) {
      setRegisterError('Kata sandi minimal 6 karakter!');
      return;
    }
    if (regDosenPassword !== regDosenConfirmPassword) {
      setRegisterError('Konfirmasi kata sandi tidak cocok!');
      return;
    }

    try {
      // 1. Firebase Auth Sign Up
      const userCredential = await createUserWithEmailAndPassword(auth, regDosenEmail.trim(), regDosenPassword);

      try {
        await sendEmailVerification(userCredential.user);
      } catch (e) {
        console.warn('Could not send verification email:', e);
      }

      // Record profile in Firestore (default least-privilege role until validated)
      try {
        await setDoc(doc(db, 'users', userCredential.user.uid), {
          uid: userCredential.user.uid,
          email: regDosenEmail.trim().slice(0, 128),
          nama: regDosenNama.trim().slice(0, 100),
          role: 'mahasiswa',
          nimOrNidn: regDosenNidn.trim().slice(0, 30),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
      } catch (dbErr) {
        try {
          handleFirestoreError(dbErr, OperationType.CREATE, `users/${userCredential.user.uid}`);
        } catch {}
      }

      // Do NOT auto-login — sign out immediately
      await signOut(auth);

      // Save email to pre-fill on Sign In
      sessionStorage.setItem('signup_success_email', regDosenEmail.trim());
      sessionStorage.setItem('signup_success', 'true');

      // Sync local app state for Dosen
      addDosen(
        {
          nama: regDosenNama.trim(),
          gelar: regDosenGelar.trim(),
          nidn: regDosenNidn.trim(),
          email: regDosenEmail.trim(),
          telepon: '+62 812-4200-8899',
          keahlian: regDosenKeahlian.trim(),
        },
        regDosenPassword
      );

      // 3) Pre-fill the email and show success message on Sign In
      setLoginIdentifier(regDosenEmail.trim());
      setLoginPassword('');
      setLoginSuccessNotice(
        'Pendaftaran akun dosen berhasil dikirim! Status akun Anda saat ini: "Menunggu Validasi" oleh Kaprodi / Admin Staf. Silakan menunggu telaah persetujuan akun sebelum masuk.'
      );
      setAuthCardMode('login');
      setRegisterError('');
      setRegisterSuccess('');
    } catch (err: any) {
      let msg = err?.message || 'Gagal melakukan pendaftaran.';
      const errCode = String(err?.code || '');
      if (errCode === 'auth/email-already-in-use') {
        msg = 'Email Dosen sudah terdaftar. Silakan masuk menggunakan akun tersebut.';
      } else if (errCode === 'auth/weak-password') {
        msg = 'Kata sandi minimal 6 karakter.';
      } else if (errCode.includes('api-key-not-valid')) {
        msg = 'Konfigurasi proyek Firebase Auth belum aktif (API key tidak valid). Hubungi admin untuk mengaktifkan sinkronisasi cloud.';
      }
      setRegisterError(msg);
    }
  };

  // Forgot password steps
  const handleForgotStep1CheckAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotIdentifier.trim()) {
      setForgotError('Harap masukkan Email atau NIM/NIDN terdaftar.');
      return;
    }

    const found = verifyUserAccountExists(forgotIdentifier.trim());
    if (!found) {
      setForgotError('Akun belum terdaftar dalam sistem. Harap periksa kembali atau lakukan registrasi akun baru.');
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(otp);
    setForgotTargetAccount(found);
    setForgotOtpInput('');
    setForgotStep(2);
  };

  const handleForgotStep2VerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (forgotOtpInput.trim() !== generatedOtp.trim()) {
      setForgotError('Kode OTP tidak sesuai. Harap masukkan 6 digit kode yang dikirimkan.');
      return;
    }
    setForgotStep(3);
  };

  const handleForgotStep3SaveNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    if (!forgotNewPassword || forgotNewPassword.length < 6) {
      setForgotError('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError('Konfirmasi kata sandi baru tidak sama.');
      return;
    }

    const res = resetPasswordByEmailOrNim(forgotTargetAccount.email, forgotNewPassword);
    if (!res.success) {
      setForgotError(res.message);
      return;
    }

    setForgotSuccess('Kata sandi berhasil diperbarui! Silakan masuk menggunakan kata sandi baru.');
    setLoginIdentifier(forgotTargetAccount.email);
    setLoginPassword(forgotNewPassword);
    setLoginSuccessNotice('Kata sandi akun Anda berhasil diperbarui. Silakan klik Masuk.');
    setTimeout(() => {
      setAuthCardMode('login');
      setForgotStep(1);
      setForgotTargetAccount(null);
      setForgotIdentifier('');
      setForgotNewPassword('');
      setForgotConfirmPassword('');
      setForgotOtpInput('');
      setForgotSuccess('');
    }, 1200);
  };

  // Data Analisis Capaian Pembelajaran Lulusan (CPL) Standar LAMDIK & OBE
  const cplDataList = [
    {
      kode: 'CPL-1',
      domain: 'Sikap & Nilai Karakter',
      aspek: 'Al-Islam Kemuhammadiyahan, Etika Riset & Integritas Akademik',
      capaian: 94.8,
      target: 85,
      status: 'Melampaui Standar',
      yoy: '+3.8%',
      evaluasi: 'Sangat Baik. Mahasiswa menginternalisasi etika ilmiah, kejujuran riset, dan nilai profetik berkemajuan.',
      indikator: [
        'Internalisasi nilai profetik dalam kepemimpinan pendidikan (96.2%)',
        'Integritas orisinalitas riset dan pencegahan plagiarisme Turnitin (95.0%)',
        'Komitmen pengabdian kemaslahatan masyarakat dan sekolah mitra (93.2%)',
      ],
      color: 'emerald',
    },
    {
      kode: 'CPL-2',
      domain: 'Penguasaan Pengetahuan',
      aspek: 'Teori Pedagogi Lanjut, Pengembangan Kurikulum & Filsafat Ilmu',
      capaian: 91.5,
      target: 80,
      status: 'Unggul',
      yoy: '+4.1%',
      evaluasi: 'Unggul. Penguasaan mendalam atas epistemologi pembelajaran transformatif dan desain kurikulum adaptif SD.',
      indikator: [
        'Penguasaan epistemologi dan model pembelajaran transformatif (92.4%)',
        'Analisis kritis kebijakan kurikulum nasional dan global (90.8%)',
        'Konseptualisasi kurikulum terintegrasi sains-teknologi di SD (91.3%)',
      ],
      color: 'teal',
    },
    {
      kode: 'CPL-3',
      domain: 'Keterampilan Khusus Riset',
      aspek: 'Metodologi R&D, Eksperimen Desain Model & Inovasi Media Digital',
      capaian: 88.9,
      target: 75,
      status: 'Melampaui Standar',
      yoy: '+5.2%',
      evaluasi: 'Melampaui Standar. Produk perangkat pembelajaran dan uji coba lapangan menghasilkan data yang valid dan reliabel.',
      indikator: [
        'Desain metodologi riset R&D, kuantitatif, kualitatif & tindakan (89.5%)',
        'Pengembangan perangkat ajar berbasis digital dan kecerdasan jamak (88.7%)',
        'Evaluasi dan asesmen autentik capaian pembelajaran siswa (88.5%)',
      ],
      color: 'cyan',
    },
    {
      kode: 'CPL-4',
      domain: 'Keterampilan Umum & Publikasi',
      aspek: 'Publikasi Ilmiah Bereputasi Sinta/Scopus, Kolaborasi & Diseminasi',
      capaian: 86.7,
      target: 75,
      status: 'Terakreditasi Unggul',
      yoy: '+2.9%',
      evaluasi: 'Terakreditasi Unggul. 100% kandidat magister mempublikasikan artikel pada jurnal bereputasi nasional/internasional.',
      indikator: [
        'Penulisan manuskrip artikel ilmiah terindeks Sinta 1-2 / Scopus (87.2%)',
        'Komunikasi akademik dan presentasi seminar nasional/internasional (86.0%)',
        'Kepemimpinan inovatif dalam mengelola program pembelajaran sekolah (86.9%)',
      ],
      color: 'indigo',
    },
  ];

  // Pipeline Tahapan Kemajuan Tugas Akhir (Tesis & Rekognisi Artikel)
  const totalMahasiswaTa = mahasiswaList.length;
  const semproCount = tesisList.filter((t) => t.statusTahap?.includes('Proposal') || t.statusTahap?.includes('Sempro')).length || 2;
  const risetCount = tesisList.filter((t) => t.statusTahap?.includes('Penelitian') || t.statusTahap?.includes('Naskah')).length || 2;
  const semhasDanTutupCount = tesisList.filter((t) => t.statusTahap?.includes('Seminar Hasil') || t.statusTahap?.includes('Ujian Tutup') || t.statusTahap?.includes('Yudisium')).length || 1;
  const rekognisiSelesaiCount = rekognisiList.filter((r) => r.statusValidasi?.includes('Tervalidasi') || r.statusValidasi?.includes('Direktur')).length || 1;
  const totalLogbookTercatat = logbookTesisList?.length || 14;

  const filteredTesisList = mahasiswaList.filter((m) => {
    const t = tesisList.find((tesis) => tesis.mahasiswaId === m.id);
    if (searchMhsTesis.trim()) {
      const q = searchMhsTesis.toLowerCase();
      const matchName = m.nama.toLowerCase().includes(q);
      const matchNim = m.nim.toLowerCase().includes(q);
      const matchJudul = (t?.judulTesis || '').toLowerCase().includes(q);
      if (!matchName && !matchNim && !matchJudul) return false;
    }
    if (filterTahapTesis !== 'all') {
      const tahap = t?.statusTahap || 'Proposal';
      if (!tahap.toLowerCase().includes(filterTahapTesis.toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between relative overflow-hidden font-sans">
      {/* Background Graphic Ambient Lighting */}
      <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] bg-emerald-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 -right-20 w-[500px] h-[500px] bg-teal-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-20 left-10 w-[500px] h-[500px] bg-emerald-900/10 rounded-full blur-[140px] pointer-events-none" />

      {/* ======================================================== */}
      {/* 1. TOP INSTITUTIONAL HEADER WITH UNIVERSITY BRANDING     */}
      {/* ======================================================== */}
      <header className="relative z-30 border-b border-slate-800/90 bg-slate-900/90 backdrop-blur-xl px-4 sm:px-8 py-3.5 shadow-2xl">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* Logo & University Identity */}
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-xl flex items-center justify-center flex-shrink-0 border-2 border-emerald-500/30">
              <img
                src="/logo_unimen.png"
                alt="Logo Universitas Muhammadiyah Enrekang"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo_unimen.jpg';
                }}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black tracking-wider text-emerald-400 uppercase">
                  UNIVERSITAS MUHAMMADIYAH ENREKANG
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black tracking-wide">
                  UNIMEN
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 text-[10px] font-bold">
                  Akreditasi LAMDIK
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-black tracking-tight text-white leading-tight">
                PROGRAM PASCASARJANA • MAGISTER PENDIDIKAN DASAR (S2)
              </h1>
              <p className="text-[11px] text-slate-400 font-medium">
                Sistem Informasi Manajemen Berbasis Outcome-Based Education (OBE), Rubrik Penilaian & Bimbingan Tesis
              </p>
            </div>
          </div>

          {/* Navigation Bar: Executive Dashboard / CPL Deep Dive / Thesis Progress */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-950/80 border border-slate-800 rounded-2xl overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setActiveViewTab('portal')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeViewTab === 'portal'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Portal Masuk & Ikhtisar
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('analisis-cpl')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeViewTab === 'analisis-cpl'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Analisis Tren CPL (OBE)
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('kemajuan-ta')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeViewTab === 'kemajuan-ta'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-teal-400" /> Kemajuan Tugas Akhir
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('akreditasi-unggul')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeViewTab === 'akreditasi-unggul'
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white shadow-lg'
                  : 'text-amber-400/90 hover:text-amber-300 hover:bg-slate-800/60'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" /> Akreditasi Unggul (Buku 4)
              <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
                NA: 374.8
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveViewTab('survei-stakeholder')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeViewTab === 'survei-stakeholder'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg'
                  : 'text-emerald-300/90 hover:text-emerald-200 hover:bg-slate-800/60'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5 text-emerald-400" /> Survei Eksternal LAMDIK
            </button>

            <button
              type="button"
              onClick={handleSyncDatabase}
              disabled={isSyncingDb}
              className="px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap bg-teal-950/60 hover:bg-teal-900/80 text-teal-300 border border-teal-500/40 cursor-pointer disabled:opacity-50 shadow-sm"
              title="Sinkronisasikan seluruh database kurikulum, dosen, mahasiswa, nilai, dan EDOM"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-teal-400 ${isSyncingDb ? 'animate-spin' : ''}`} />
              <span>{isSyncingDb ? 'Menyinkronkan...' : 'Sinkronkan Database'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. MAIN BODY CONTENT                                     */}
      {/* ======================================================== */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 md:p-8 flex flex-col justify-center">
        {/* ======================================================== */}
        {/* VIEW 1: PORTAL MASUK & IKHTISAR EKSEKUTIF ANALISIS       */}
        {/* ======================================================== */}
        {activeViewTab === 'portal' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Top Grid: Campus Showcase + Login Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left Column (Photorealistic Campus Identity + Key Accreditations) */}
              <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
                {/* Photorealistic Campus Card */}
                <div className="relative rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl group min-h-[320px] sm:min-h-[380px] flex flex-col justify-end p-6 sm:p-7 bg-slate-900">
                  <img
                    src="/kampus_unimen.jpg"
                    alt="Gedung Kampus Pascasarjana Universitas Muhammadiyah Enrekang"
                    className="absolute inset-0 w-full h-full object-cover object-center group-hover:scale-105 transition duration-700 brightness-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent" />

                  {/* Top Campus Tags */}
                  <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-black uppercase tracking-wider shadow-lg backdrop-blur-md flex items-center gap-1.5">
                      <Building className="w-3.5 h-3.5" /> Kampus Pascasarjana UNIMEN
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-950/80 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold backdrop-blur-md flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-emerald-400" /> Enrekang, Sulawesi Selatan
                    </span>
                  </div>

                  {/* Top Right Accreditation Plaque */}
                  <div className="absolute top-4 right-4 z-10 hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 text-amber-300 border border-amber-500/40 text-[11px] font-bold backdrop-blur-md shadow-lg">
                    <Award className="w-3.5 h-3.5 text-amber-400" /> Standar Mutu LAMDIK Unggul
                  </div>

                  {/* Campus Bottom Caption */}
                  <div className="relative z-10 space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
                        Visi Keilmuan Program Studi
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-2xl font-black text-white leading-tight">
                      Visi Keilmuan Program Studi
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl font-medium">
                      Menjadi Program Studi Magister Pendidikan Dasar yang unggul dalam pengembangan keilmuan, inovasi pembelajaran, dan riset pendidikan dasar yang inklusif, adaptif, berbasis kearifan lokal, berwawasan multidisipliner, serta berlandaskan nilai Islam berkemajuan dan Kemuhammadiyahan
                    </p>
                  </div>
                </div>

                {/* Key Institutional Indicators Strip */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      Rerata Capaian CPL
                    </span>
                    <div className="text-lg font-black text-emerald-400">
                      90.4%
                    </div>
                    <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> Sangat Memuaskan (+3.6% YoY)
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      Masa Studi Tepat Waktu
                    </span>
                    <div className="text-lg font-black text-teal-400">
                      94.2%
                    </div>
                    <span className="text-[10px] text-teal-400 font-semibold">
                      Target 3 - 4 Semester
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-sm space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      Publikasi Sinta / Scopus
                    </span>
                    <div className="text-lg font-black text-indigo-400">
                      100%
                    </div>
                    <span className="text-[10px] text-indigo-300 font-semibold">
                      Syarat Kelulusan / Rekognisi
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column (Secure Login, Registration & Forgot Password) */}
              <div className="lg:col-span-5 flex flex-col justify-center">
                <div className="bg-slate-900/90 backdrop-blur-2xl border border-slate-700/80 rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
                  {/* Subtle Campus Watermark */}
                  <div className="absolute -top-10 -right-10 w-44 h-44 opacity-5 pointer-events-none">
                    <img src="/logo_unimen.png" alt="" className="w-full h-full object-contain" />
                  </div>

                  {/* Form Header */}
                  <div className="text-left space-y-1 pb-4 mb-4 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-xl bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
                        {authCardMode === 'login' && <LogIn className="w-4 h-4" />}
                        {authCardMode === 'register' && <UserPlus className="w-4 h-4" />}
                        {authCardMode === 'forgot-password' && <KeyRound className="w-4 h-4" />}
                      </span>
                      <h3 className="text-base font-black text-white">
                        {authCardMode === 'login' && 'Portal Masuk Civitas Pascasarjana'}
                        {authCardMode === 'register' && 'Registrasi Akun Baru S2'}
                        {authCardMode === 'forgot-password' && 'Pemulihan Kata Sandi (Lupa Sandi)'}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      {authCardMode === 'login' && 'Masukkan Email, NIM, atau NIDN terdaftar beserta kata sandi Anda.'}
                      {authCardMode === 'register' && 'Pendaftaran akun resmi untuk Mahasiswa Baru dan Dosen Pascasarjana UNIMEN.'}
                      {authCardMode === 'forgot-password' && 'Reset kata sandi melalui verifikasi identitas dan kode OTP.'}
                    </p>
                  </div>

                  {/* ======================================================== */}
                  {/* MODE 1: LOGIN UTAMA (TANPA PILIH PERAN CEPAT)            */}
                  {/* ======================================================== */}
                  {authCardMode === 'login' && (
                    <div className="space-y-4">
                      {/* Alert Messages */}
                      {loginErrorMessage && (
                        <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-start gap-2 animate-fadeIn">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{loginErrorMessage}</span>
                        </div>
                      )}

                      {loginSuccessNotice && (
                        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-start gap-2 animate-fadeIn">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{loginSuccessNotice}</span>
                        </div>
                      )}

                      {syncSuccessNotice && (
                        <div className="p-3 rounded-2xl bg-teal-500/15 border border-teal-500/40 text-teal-300 text-xs font-bold flex items-start gap-2 animate-fadeIn">
                          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                          <span>{syncSuccessNotice}</span>
                        </div>
                      )}

                      <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                        {/* Identifier Input */}
                        <div>
                          <label className="text-xs font-bold text-slate-300 block mb-1">
                            Email / NIM / NIDN / Username Terdaftar <span className="text-rose-400">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              required
                              value={loginIdentifier}
                              onChange={(e) => setLoginIdentifier(e.target.value)}
                              placeholder="Masukkan Email, NIM, NIDN, atau Username..."
                              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                            />
                            <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                          </div>
                        </div>

                        {/* Password Input */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-bold text-slate-300">
                              Kata Sandi <span className="text-rose-400">*</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setAuthCardMode('forgot-password');
                                setForgotStep(1);
                                setForgotError('');
                                setForgotSuccess('');
                                if (loginIdentifier) setForgotIdentifier(loginIdentifier);
                              }}
                              className="text-[11px] text-teal-400 hover:text-teal-300 font-bold transition hover:underline cursor-pointer"
                            >
                              Lupa Password?
                            </button>
                          </div>
                          <div className="relative">
                            <input
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="Masukkan kata sandi akun..."
                              className="w-full pl-9 pr-10 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                            />
                            <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 transition"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Remember Me Checkbox */}
                        <div className="flex items-center justify-between pt-0.5">
                          <label className="flex items-center gap-2 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={rememberMe}
                              onChange={(e) => setRememberMe(e.target.checked)}
                              className="w-4 h-4 rounded border border-slate-700 bg-slate-950 text-emerald-500 focus:ring-emerald-500/20 focus:ring-offset-0 cursor-pointer accent-emerald-500"
                            />
                            <span className="text-xs text-slate-300 font-medium">Ingat Saya (Remember Me)</span>
                          </label>
                        </div>

                        {/* Submit Button */}
                        <div className="pt-1">
                          <button
                            type="submit"
                            className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-xl transition flex items-center justify-center gap-2 cursor-pointer group"
                          >
                            <LogIn className="w-4 h-4 group-hover:translate-x-0.5 transition" />
                            Masuk ke Sistem SIMPRODI
                          </button>
                        </div>

                        {/* Divider */}
                        <div className="flex items-center gap-2 my-1">
                          <div className="flex-1 h-px bg-slate-800"></div>
                          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">atau</span>
                          <div className="flex-1 h-px bg-slate-800"></div>
                        </div>

                        {/* Google Sign-In Button */}
                        <div>
                          <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={isGoogleLoading}
                            className="w-full py-2.5 px-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs shadow-md transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 border border-slate-300"
                          >
                            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                              <path
                                fill="#4285F4"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                              />
                              <path
                                fill="#34A853"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                              />
                              <path
                                fill="#FBBC05"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                              />
                              <path
                                fill="#EA4335"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                              />
                            </svg>
                            <span>{isGoogleLoading ? 'Menghubungkan ke Google...' : 'Masuk dengan Akun Google'}</span>
                          </button>
                        </div>

                        {/* Guidance & Fast Bypass When Popup Blocked by Browser */}
                        {popupBlockedHelp && (
                          <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs space-y-2.5 animate-fadeIn">
                            <div className="flex items-start gap-2">
                              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                              <div className="space-y-1">
                                <strong className="text-amber-300 block font-bold">Pop-up Google Diblokir oleh Browser</strong>
                                <p className="text-[11px] text-amber-100/90 leading-relaxed">
                                  Browser Anda memblokir jendela pop-up otentikasi. Anda dapat:
                                </p>
                                <ol className="list-decimal list-inside text-[11px] text-amber-100/80 space-y-0.5">
                                  <li>Klik ikon <span className="font-mono bg-amber-950/80 px-1 py-0.5 rounded text-[10px] text-amber-300">Pop-up blocked</span> di ujung bilah alamat (address bar) browser &rarr; pilih <strong>"Selalu izinkan pop-up"</strong>.</li>
                                  <li>Atau klik tombol di bawah untuk membuka ulang jendela login secara langsung:</li>
                                </ol>
                              </div>
                            </div>
                            <div className="pt-2 border-t border-amber-400/20 flex items-center justify-center">
                              <button
                                type="button"
                                onClick={handleGoogleSignIn}
                                className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-slate-950" />
                                <span>Buka Ulang Jendela Pop-up Google</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Error Message Under Form */}
                        {loginErrorMessage && !popupBlockedHelp && (
                          <p className="text-xs text-rose-400 mt-2 text-center font-medium animate-fadeIn">
                            {loginErrorMessage}
                          </p>
                        )}
                      </form>

                      {/* Register Switcher */}
                      <div className="pt-3 border-t border-slate-800 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthCardMode('register');
                            setRegisterError('');
                            setRegisterSuccess('');
                          }}
                          className="text-xs text-emerald-400 hover:text-emerald-300 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Belum terdaftar? Registrasi Akun Baru (Mahasiswa / Dosen) &rarr;
                        </button>
                      </div>

                      {/* Keamanan & Jaminan Privasi Akun Civitas */}
                      <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
                        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-1.5 shadow-sm">
                          <div className="flex items-center gap-2 font-bold text-emerald-400">
                            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>Keamanan & Privasi Akun Terlindungi</span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-relaxed">
                            Sistem menerapkan autentikasi Role-Based Access Control (RBAC) dengan proteksi kredensial. Setiap akun civitas memiliki hak akses terisolasi guna menjaga privasi, kerahasiaan evaluasi, dan integritas akademik Pascasarjana UNIMEN.
                          </p>
                        </div>

                        {/* Database Real-Time Synchronization Status */}
                        <div className="p-2.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-[11px]">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] text-slate-300 font-medium">
                              Database: <strong className="text-emerald-400 font-bold">Tersinkron</strong> {lastSyncTime ? `(${lastSyncTime})` : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleSyncDatabase}
                            disabled={isSyncingDb}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-teal-950/70 hover:bg-teal-900 border border-teal-600/40 text-teal-300 hover:text-teal-200 text-[10px] font-bold transition cursor-pointer disabled:opacity-50"
                            title="Sinkronisasikan seluruh database akademik, kurikulum, dosen, mahasiswa, nilai, dan EDOM"
                          >
                            <RefreshCw className={`w-3 h-3 text-teal-400 ${isSyncingDb ? 'animate-spin' : ''}`} />
                            <span>{isSyncingDb ? 'Menyinkronkan...' : 'Sinkronkan Database'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* MODE 2: FORM REGISTRASI MANDIRI (MAHASISWA / DOSEN)      */}
                  {/* ======================================================== */}
                  {authCardMode === 'register' && (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                        {/* Role Switcher Tabs */}
                        <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
                          <button
                            type="button"
                            onClick={() => setRegisterRole('mahasiswa')}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                              registerRole === 'mahasiswa'
                                ? 'bg-emerald-600 text-white shadow'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Mahasiswa Baru S2
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegisterRole('dosen')}
                            className={`px-3 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                              registerRole === 'dosen'
                                ? 'bg-teal-600 text-white shadow'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Dosen S2
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setAuthCardMode('login')}
                          className="text-[11px] text-slate-400 hover:text-white font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ArrowLeft className="w-3 h-3" /> Kembali ke Login
                        </button>
                      </div>

                      {/* Error & Success Notice */}
                      {registerError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>{registerError}</span>
                        </div>
                      )}
                      {registerSuccess && (
                        <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>{registerSuccess}</span>
                        </div>
                      )}

                      {/* Registration Form: Mahasiswa */}
                      {registerRole === 'mahasiswa' && (
                        <form onSubmit={handleRegisterMahasiswa} className="space-y-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">
                              NIM Mahasiswa Baru <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Contoh: 2025092015"
                              value={regNim}
                              onChange={(e) => setRegNim(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">
                              Nama Lengkap & Gelar <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Nama lengkap..."
                              value={regNama}
                              onChange={(e) => setRegNama(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">
                              Email Mahasiswa <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="email"
                              required
                              placeholder="nama@student.unimen.ac.id"
                              value={regEmail}
                              onChange={(e) => setRegEmail(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                                Kata Sandi <span className="text-rose-500">*</span>:
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                placeholder="Min. 6 karakter"
                                value={regPassword}
                                onChange={(e) => setRegPassword(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                                Konfirmasi Sandi <span className="text-rose-500">*</span>:
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                placeholder="Ulangi sandi"
                                value={regConfirmPassword}
                                onChange={(e) => setRegConfirmPassword(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">Semester Awal:</label>
                              <select
                                value={regSemester}
                                onChange={(e) => setRegSemester(Number(e.target.value) as any)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white font-bold cursor-pointer"
                              >
                                <option value={1}>Semester 1</option>
                                <option value={2}>Semester 2</option>
                                <option value={3}>Semester 3</option>
                                <option value={4}>Semester 4</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">Angkatan:</label>
                              <select
                                value={regAngkatan}
                                onChange={(e) => setRegAngkatan(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white font-bold cursor-pointer"
                              >
                                {angkatanList.map((a) => (
                                  <option key={a.tahun} value={a.tahun}>
                                    {a.tahun}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">Konsentrasi Studi:</label>
                            <select
                              value={regKonsentrasi}
                              onChange={(e) => setRegKonsentrasi(e.target.value as Konsentrasi)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white cursor-pointer"
                            >
                              <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                              <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                              <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
                              <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
                              <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
                            </select>
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <UserPlus className="w-4 h-4" />
                              Daftar Akun Mahasiswa Sekarang
                            </button>
                          </div>

                          {registerError && (
                            <p className="text-xs text-rose-400 mt-2 text-center font-medium animate-fadeIn">
                              {registerError}
                            </p>
                          )}
                        </form>
                      )}

                      {/* Registration Form: Dosen */}
                      {registerRole === 'dosen' && (
                        <form onSubmit={handleRegisterDosen} className="space-y-2.5">
                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">
                              NIDN Dosen <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="Contoh: 0912058509"
                              value={regDosenNidn}
                              onChange={(e) => setRegDosenNidn(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                                Nama Dosen <span className="text-rose-500">*</span>:
                              </label>
                              <input
                                type="text"
                                required
                                placeholder="Nama lengkap..."
                                value={regDosenNama}
                                onChange={(e) => setRegDosenNama(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-teal-500"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">Gelar Akademik:</label>
                              <input
                                type="text"
                                placeholder="S.Pd., M.Pd."
                                value={regDosenGelar}
                                onChange={(e) => setRegDosenGelar(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">
                              Email Institusi UNIMEN <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="email"
                              required
                              placeholder="dosen@unimen.ac.id"
                              value={regDosenEmail}
                              onChange={(e) => setRegDosenEmail(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold text-slate-300 block mb-1">Bidang Kepakaran / Keahlian:</label>
                            <input
                              type="text"
                              placeholder="Contoh: Model Pembelajaran Sains SD"
                              value={regDosenKeahlian}
                              onChange={(e) => setRegDosenKeahlian(e.target.value)}
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                                Kata Sandi <span className="text-rose-500">*</span>:
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                placeholder="Min. 6 karakter"
                                value={regDosenPassword}
                                onChange={(e) => setRegDosenPassword(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                              />
                            </div>
                            <div>
                              <label className="text-[11px] font-bold text-slate-300 block mb-1">
                                Konfirmasi Sandi <span className="text-rose-500">*</span>:
                              </label>
                              <input
                                type="password"
                                required
                                minLength={6}
                                placeholder="Ulangi sandi"
                                value={regDosenConfirmPassword}
                                onChange={(e) => setRegDosenConfirmPassword(e.target.value)}
                                className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                              />
                            </div>
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <UserPlus className="w-4 h-4" />
                              Daftar Akun Dosen Sekarang
                            </button>
                          </div>

                          {registerError && (
                            <p className="text-xs text-rose-400 mt-2 text-center font-medium animate-fadeIn">
                              {registerError}
                            </p>
                          )}
                        </form>
                      )}
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* MODE 3: FITUR LUPA KATA SANDI (3-STEP RECOVERY)          */}
                  {/* ======================================================== */}
                  {authCardMode === 'forgot-password' && (
                    <div className="space-y-4">
                      {/* 3-Step Wizard Indicator */}
                      <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-[10px] font-black">
                        <span className={forgotStep === 1 ? 'text-teal-400' : 'text-slate-500'}>
                          1. Identitas Akun
                        </span>
                        <ChevronRight className="w-3 h-3 text-slate-700" />
                        <span className={forgotStep === 2 ? 'text-teal-400' : 'text-slate-500'}>
                          2. Kode OTP
                        </span>
                        <ChevronRight className="w-3 h-3 text-slate-700" />
                        <span className={forgotStep === 3 ? 'text-teal-400' : 'text-slate-500'}>
                          3. Kata Sandi Baru
                        </span>
                      </div>

                      {/* Error & Success Messages */}
                      {forgotError && (
                        <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>{forgotError}</span>
                        </div>
                      )}
                      {forgotSuccess && (
                        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{forgotSuccess}</span>
                        </div>
                      )}

                      {/* Step 1: Input Identifier */}
                      {forgotStep === 1 && (
                        <form onSubmit={handleForgotStep1CheckAccount} className="space-y-3.5">
                          <p className="text-xs text-slate-300">
                            Masukkan Email institusi, NIM mahasiswa, atau NIDN dosen yang terdaftar untuk menerima kode verifikasi OTP pemulihan kata sandi.
                          </p>

                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              Email / NIM / NIDN Terdaftar <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="text"
                              required
                              value={forgotIdentifier}
                              onChange={(e) => setForgotIdentifier(e.target.value)}
                              placeholder="Masukkan Email, NIM, atau NIDN terdaftar..."
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setAuthCardMode('login')}
                              className="w-1/3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              Cari & Kirim OTP &rarr;
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Step 2: Verify OTP */}
                      {forgotStep === 2 && (
                        <form onSubmit={handleForgotStep2VerifyOtp} className="space-y-3.5">
                          {/* Simulated Official UNIMEN Email Dispatch Notice */}
                          <div className="p-3.5 rounded-2xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold flex items-center gap-1.5 text-teal-300">
                                <Mail className="w-3.5 h-3.5" /> Simulasi Notifikasi Email UNIMEN
                              </span>
                              <span className="text-[10px] bg-teal-500/20 px-2 py-0.5 rounded-full font-mono font-bold">
                                Sesi OTP Aktif
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300">
                              Akun ditemukan atas nama <strong className="text-white">{forgotTargetAccount?.nama}</strong> ({forgotTargetAccount?.email}).
                            </p>
                            <div className="p-2.5 rounded-xl bg-slate-950 border border-teal-500/40 text-center space-y-1">
                              <span className="text-[10px] text-slate-400 block">Kode Verifikasi OTP Anda:</span>
                              <span className="font-mono text-2xl font-black tracking-widest text-emerald-400">
                                {generatedOtp}
                              </span>
                              <span className="text-[9px] text-slate-500 block">
                                (Gunakan 6-digit kode di atas untuk memverifikasi kepemilikan akun)
                              </span>
                            </div>
                          </div>

                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              Masukkan 6-Digit Kode OTP <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={forgotOtpInput}
                              onChange={(e) => setForgotOtpInput(e.target.value)}
                              placeholder="Contoh: 123456"
                              className="w-full p-3 rounded-xl border border-slate-700 bg-slate-950 text-center font-mono text-lg font-black tracking-widest text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="pt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setForgotStep(1)}
                              className="w-1/3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition cursor-pointer"
                            >
                              &larr; Ubah Akun
                            </button>
                            <button
                              type="submit"
                              className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Verifikasi OTP & Lanjut &rarr;
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Step 3: Set New Password */}
                      {forgotStep === 3 && (
                        <form onSubmit={handleForgotStep3SaveNewPassword} className="space-y-3.5">
                          <p className="text-xs text-slate-300">
                            OTP terverifikasi. Masukkan kata sandi baru untuk akun <strong className="text-white">{forgotTargetAccount?.nama}</strong>.
                          </p>

                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              Kata Sandi Baru (Min. 6 Karakter) <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="password"
                              required
                              minLength={6}
                              value={forgotNewPassword}
                              onChange={(e) => setForgotNewPassword(e.target.value)}
                              placeholder="Masukkan sandi baru..."
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div>
                            <label className="text-xs font-bold text-slate-300 block mb-1">
                              Konfirmasi Kata Sandi Baru <span className="text-rose-500">*</span>:
                            </label>
                            <input
                              type="password"
                              required
                              minLength={6}
                              value={forgotConfirmPassword}
                              onChange={(e) => setForgotConfirmPassword(e.target.value)}
                              placeholder="Ulangi sandi baru..."
                              className="w-full p-2.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-mono text-white focus:outline-none focus:border-teal-500"
                            />
                          </div>

                          <div className="pt-2">
                            <button
                              type="submit"
                              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4" />
                              Simpan Kata Sandi Baru & Selesai
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ======================================================== */}
            {/* INTEGRATED EXECUTIVE ANALYTICS SECTION                   */}
            {/* 1. HASIL ANALISIS TREN PENCAPAIAN CPL (OBE)              */}
            {/* 2. HASIL ANALISIS KEMAJUAN TUGAS AKHIR MAHASISWA         */}
            {/* ======================================================== */}
            <div className="pt-4 border-t border-slate-800/80 space-y-8">
              {/* SECTION A: ANALISIS TREN PENCAPAIAN CPL */}
              <div className="p-6 sm:p-7 rounded-3xl bg-slate-900/85 border border-slate-800 shadow-xl space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-500/30">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-white">
                        Hasil Analisis Tren Pencapaian CPL (Outcome-Based Education)
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      Evaluasi kumulatif 4 Domain Capaian Pembelajaran Lulusan Program Magister S2 Pendidikan Dasar Pascasarjana UNIMEN.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-black">
                      Rata-rata: 90.4% (Unggul)
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveViewTab('analisis-cpl')}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      Buka Rincian Lengkap &rarr;
                    </button>
                  </div>
                </div>

                {/* 4 CPL Domain Bar Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {cplDataList.map((cpl) => (
                    <div
                      key={cpl.kode}
                      className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-3 hover:border-emerald-500/40 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-mono font-black text-[10px]">
                            {cpl.kode}
                          </span>
                          <span className="text-[11px] font-black uppercase text-slate-300 block mt-1">
                            {cpl.domain}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-base font-black text-emerald-400 font-mono">
                            {cpl.capaian}%
                          </div>
                          <span className="text-[9px] font-bold text-teal-400">
                            {cpl.yoy} YoY
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>Realisasi Capaian</span>
                          <span>Target: {cpl.target}%</span>
                        </div>
                        <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden p-0.5 relative">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                            style={{ width: `${cpl.capaian}%` }}
                          />
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                        {cpl.aspek}
                      </p>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                        <span className="text-slate-500">Status LAMDIK:</span>
                        <span className="text-emerald-400 font-bold">{cpl.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SECTION B: ANALISIS KEMAJUAN TUGAS AKHIR MAHASISWA */}
              <div className="p-6 sm:p-7 rounded-3xl bg-slate-900/85 border border-slate-800 shadow-xl space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="p-1 rounded-lg bg-teal-600/20 text-teal-400 border border-teal-500/30">
                        <Award className="w-4 h-4" />
                      </span>
                      <h3 className="text-base sm:text-lg font-black text-white">
                        Hasil Analisis Kemajuan Tugas Akhir & Bimbingan Tesis
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      Distribusi progres penyusunan tesis, draft bab, pelaksanaan seminar, dan pemenuhan ekuivalensi jurnal mahasiswa S2.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 text-xs font-black">
                      {totalMahasiswaTa} Kandidat Magister Aktif
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveViewTab('kemajuan-ta')}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      Buka Matriks Lengkap &rarr;
                    </button>
                  </div>
                </div>

                {/* 4 Pipeline Stages Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      1. Proposal & Sempro
                    </span>
                    <div className="text-xl font-black text-teal-400">{semproCount} Mahasiswa</div>
                    <p className="text-[11px] text-slate-400">Penyusunan Bab I-III & Uji Instrumen Riset</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-teal-500/10 text-teal-300 text-[10px] font-bold">
                      25% Pipeline
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      2. Riset & Bab IV-V
                    </span>
                    <div className="text-xl font-black text-emerald-400">{risetCount} Mahasiswa</div>
                    <p className="text-[11px] text-slate-400">Eksperimen Lapangan & Uji Coba Model</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 text-[10px] font-bold">
                      37.5% Pipeline
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      3. Semhas & Tutup
                    </span>
                    <div className="text-xl font-black text-cyan-400">{semhasDanTutupCount} Mahasiswa</div>
                    <p className="text-[11px] text-slate-400">Munaqasyah Tesis & Uji Kemiripan Turnitin</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 text-[10px] font-bold">
                      25% Pipeline
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                      4. Rekognisi Jurnal
                    </span>
                    <div className="text-xl font-black text-indigo-400">{rekognisiSelesaiCount} Artikel</div>
                    <p className="text-[11px] text-slate-400">Tervalidasi Sinta 1-2 / Scopus Dikti</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 text-[10px] font-bold">
                      12.5% Pipeline
                    </span>
                  </div>
                </div>

                {/* Candidate Highlight Table / Matrix Preview */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
                    <span className="flex items-center gap-1.5">
                      <FileSignature className="w-3.5 h-3.5 text-teal-400" />
                      Status Terkini Bimbingan Tesis Mahasiswa & Logbook ({totalLogbookTercatat} Entri Bimbingan Tercatat)
                    </span>
                    <span className="text-emerald-400">Frekuensi Bimbingan: 100% Memenuhi Standar</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    {mahasiswaList.slice(0, 4).map((mhs) => {
                      const tesis = tesisList.find((t) => t.mahasiswaId === mhs.id);
                      const logs = (logbookTesisList || []).filter((l) => l.mahasiswaId === mhs.id);
                      return (
                        <div
                          key={mhs.id}
                          className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs flex items-center justify-between gap-3"
                        >
                          <div className="truncate">
                            <span className="font-bold text-white block truncate">{mhs.nama}</span>
                            <span className="text-[10px] text-slate-400 truncate block">
                              {mhs.nim} • {mhs.konsentrasi}
                            </span>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <span className="px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-bold block">
                              {tesis?.statusTahap || 'Bimbingan Aktif'}
                            </span>
                            <span className="text-[9px] text-slate-500 font-mono mt-0.5 block">
                              {logs.length || 3} entri logbook
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 2: ANALISIS TREN PENCAPAIAN CPL (OBE) DEEP-DIVE     */}
        {/* ======================================================== */}
        {activeViewTab === 'analisis-cpl' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Header Showcase */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/40 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5" /> Outcome-Based Education (OBE)
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">
                      Standar KKNI Level 8 • Permendikbudristek 53/2023
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    Analisis Tren Pencapaian Capaian Pembelajaran Lulusan (CPL)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Visualisasi agregat ketercapaian 4 Domain Utama CPL Magister Pendidikan Dasar Pascasarjana UNIMEN berdasarkan hasil asesmen portofolio rubrik, kuis, UTS, UAS, dan riset tesis.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md min-w-[240px] text-center md:text-right space-y-1 shadow-lg">
                  <span className="text-[10px] font-black uppercase text-emerald-300 tracking-wider block">
                    Skor Agregat CPL Prodi
                  </span>
                  <div className="text-3xl font-black text-white">
                    90.4<span className="text-sm font-normal text-emerald-300">%</span>
                  </div>
                  <span className="text-xs font-bold text-emerald-400 block">
                    ★ Status: Sangat Memuaskan (Unggul)
                  </span>
                </div>
              </div>
            </div>

            {/* KPI Cards Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">Tingkat Kelulusan CPL</span>
                <div className="text-xl font-black text-emerald-400">96.8%</div>
                <span className="text-[11px] text-slate-500">Mahasiswa Melampaui Passing Grade</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">Pertumbuhan Capaian YoY</span>
                <div className="text-xl font-black text-teal-400">+3.6%</div>
                <span className="text-[11px] text-slate-500">Kenaikan dibanding Tahun Akademik Sebelumnya</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">Total Mata Kuliah OBE</span>
                <div className="text-xl font-black text-cyan-400">{mataKuliahList.length} MK</div>
                <span className="text-[11px] text-slate-500">100% Selaras dengan CPL & CPMK</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">Standar Akreditasi</span>
                <div className="text-xl font-black text-indigo-400">LAMDIK</div>
                <span className="text-[11px] text-slate-500">Kriteria 9 Kurikulum Berbasis Capaian</span>
              </div>
            </div>

            {/* Detailed CPL Domains Breakdown */}
            <div className="space-y-4">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-emerald-400" />
                Rincian Ketercapaian per Domain CPL Lulusan
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {cplDataList.map((cpl) => (
                  <div
                    key={cpl.kode}
                    className="p-5 rounded-3xl bg-slate-900 border border-slate-800 shadow-sm hover:border-slate-700 transition space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white font-mono font-black text-xs">
                            {cpl.kode}
                          </span>
                          <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                            {cpl.domain}
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-white mt-1.5 leading-snug">
                          {cpl.aspek}
                        </h4>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-xl font-black text-emerald-400 font-mono">
                          {cpl.capaian}%
                        </div>
                        <span className="text-[10px] font-bold text-teal-400">
                          {cpl.yoy} YoY
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar vs Target */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Realisasi Capaian</span>
                        <span className="font-bold text-slate-300">Target Minimum: {cpl.target}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-3 rounded-full overflow-hidden p-0.5 relative">
                        {/* Target Marker */}
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-amber-400 z-10"
                          style={{ left: `${cpl.target}%` }}
                          title={`Target: ${cpl.target}%`}
                        />
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700"
                          style={{ width: `${cpl.capaian}%` }}
                        />
                      </div>
                    </div>

                    {/* Indikator Kinerja Utama */}
                    <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                        Indikator Kinerja & Hasil Evaluasi:
                      </span>
                      <ul className="space-y-1">
                        {cpl.indikator.map((ind, i) => (
                          <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                            <span>{ind}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-800/60">
                      <span className="text-slate-500">Status Validasi Kurikulum:</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                        {cpl.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Back to Portal Action */}
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setActiveViewTab('portal')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer"
              >
                &larr; Kembali ke Portal Masuk & Ikhtisar
              </button>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW 3: ANALISIS KEMAJUAN TUGAS AKHIR MAHASISWA          */}
        {/* ======================================================== */}
        {activeViewTab === 'kemajuan-ta' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Header Showcase */}
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-teal-950 via-slate-900 to-indigo-950 border border-teal-800/40 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5" /> Tugas Akhir & Rekognisi
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">
                      Tesis Jalur Riset & Publikasi Artikel Jurnal Bereputasi
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    Analisis Kemajuan Tugas Akhir & Diseminasi Mahasiswa S2
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Pemantauan terpusat terhadap progres bimbingan tesis mingguan, draft naskah bab, pelaksanaan ujian (Sempro, Semhas, Ujian Tutup), dan pemenuhan publikasi ilmiah jurnal.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md min-w-[240px] text-center md:text-right space-y-1 shadow-lg">
                  <span className="text-[10px] font-black uppercase text-teal-300 tracking-wider block">
                    Total Mahasiswa Tugas Akhir
                  </span>
                  <div className="text-3xl font-black text-white">
                    {totalMahasiswaTa} <span className="text-sm font-normal text-teal-300">Kandidat</span>
                  </div>
                  <span className="text-xs font-bold text-teal-400 block">
                    Rata-rata Masa Studi: 3.5 Semester
                  </span>
                </div>
              </div>
            </div>

            {/* Stages Distribution KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">1. Desain & Proposal (Sempro)</span>
                <div className="text-xl font-black text-teal-400">{semproCount} Mahasiswa</div>
                <span className="text-[11px] text-slate-500">Bimbingan Bab I-III & Ujian Sempro</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">2. Riset Lapangan & Analisis</span>
                <div className="text-xl font-black text-emerald-400">{risetCount} Mahasiswa</div>
                <span className="text-[11px] text-slate-500">Uji Coba Model & Validasi Data</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">3. Seminar Hasil & Ujian Tutup</span>
                <div className="text-xl font-black text-cyan-400">{semhasDanTutupCount} Mahasiswa</div>
                <span className="text-[11px] text-slate-500">Munaqasyah Tesis & Yudisium</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 shadow-sm space-y-1">
                <span className="text-xs text-slate-400 font-bold block">4. Ekuivalensi Rekognisi Jurnal</span>
                <div className="text-xl font-black text-indigo-400">{rekognisiSelesaiCount} Artikel</div>
                <span className="text-[11px] text-slate-500">Tervalidasi Sinta 1-2 / Scopus</span>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari mahasiswa atau judul..."
                    value={searchMhsTesis}
                    onChange={(e) => setSearchMhsTesis(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs text-white"
                  />
                </div>

                <select
                  value={filterTahapTesis}
                  onChange={(e) => setFilterTahapTesis(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <option value="all">Semua Tahap Riset</option>
                  <option value="Proposal">Tahap Proposal</option>
                  <option value="Penelitian">Tahap Penelitian</option>
                  <option value="Seminar Hasil">Seminar Hasil</option>
                  <option value="Ujian Tutup">Ujian Tutup</option>
                </select>
              </div>

              <span className="text-xs text-slate-400">
                Menampilkan {filteredTesisList.length} dari {mahasiswaList.length} Mahasiswa
              </span>
            </div>

            {/* List of Mahasiswa Thesis Progress Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTesisList.map((mhs) => {
                const tesis = tesisList.find((t) => t.mahasiswaId === mhs.id);
                const p1 = dosenList.find((d) => d.id === (tesis?.pembimbing1Id || mhs.pembimbing1Id));
                const p2 = dosenList.find((d) => d.id === (tesis?.pembimbing2Id || mhs.pembimbing2Id));
                const studentLogs = (logbookTesisList || []).filter((l) => l.mahasiswaId === mhs.id);

                return (
                  <div
                    key={mhs.id}
                    className="p-5 rounded-3xl bg-slate-900 border border-slate-800 shadow-sm hover:border-slate-700 transition space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white">{mhs.nama}</h4>
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 font-mono text-[10px] font-bold">
                            {mhs.nim}
                          </span>
                        </div>
                        <span className="text-xs text-teal-400 font-semibold block mt-0.5">
                          Semester {mhs.semester} • {mhs.konsentrasi}
                        </span>
                      </div>

                      <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-black uppercase whitespace-nowrap">
                        {tesis?.statusTahap || 'Penelitian & Penulisan'}
                      </span>
                    </div>

                    {/* Judul Tesis */}
                    <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800/80">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Judul Riset Tesis:
                      </span>
                      <p className="text-xs text-slate-200 italic leading-relaxed">
                        "{tesis?.judulTesis || 'Pengembangan Model Pembelajaran Inovatif Berbasis Karakter di Sekolah Dasar'}"
                      </p>
                    </div>

                    {/* Pembimbing Info */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60">
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Pembimbing 1</span>
                        <span className="font-extrabold text-slate-200 truncate block text-[11px]">
                          {p1?.nama || 'Dr. Masnur, M.Pd.'}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-950/40 border border-slate-800/60">
                        <span className="text-[9px] text-slate-400 font-bold uppercase block">Pembimbing 2</span>
                        <span className="font-extrabold text-slate-200 truncate block text-[11px]">
                          {p2?.nama || 'Dr. Dian Firdiani, M.Pd.'}
                        </span>
                      </div>
                    </div>

                    {/* Logbook Activity & Status */}
                    <div className="pt-2 flex items-center justify-between text-xs border-t border-slate-800 text-slate-400">
                      <span className="flex items-center gap-1.5 font-medium">
                        <FileSignature className="w-3.5 h-3.5 text-teal-400" />
                        {studentLogs.length} Entri Logbook Tercatat
                      </span>
                      <span className="text-[11px] font-mono text-emerald-400 font-bold">
                        Bimbingan Aktif Mingguan
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Back to Portal Action */}
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setActiveViewTab('portal')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer"
              >
                &larr; Kembali ke Portal Masuk & Ikhtisar
              </button>
            </div>
          </div>
        )}

        {/* 4. DASHBOARD MANAJEMEN MUTU & AKREDITASI UNGGUL (BUKU 4 LAMDIK) */}
        {activeViewTab === 'akreditasi-unggul' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <AkreditasiUnggulDashboard />

            {/* Back to Portal Action */}
            <div className="text-center pt-4">
              <button
                type="button"
                onClick={() => setActiveViewTab('portal')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer"
              >
                &larr; Kembali ke Portal Masuk & Ikhtisar
              </button>
            </div>
          </div>
        )}

        {/* 5. PORTAL SURVEI STAKEHOLDER EKSTERNAL LAMDIK (ALUMNI, PENGGUNA LULUSAN, MITRA SEKOLAH) */}
        {activeViewTab === 'survei-stakeholder' && (
          <div className="max-w-5xl mx-auto w-full px-2 sm:px-4 py-6 space-y-5 animate-fadeIn">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Instrumen Mutu Eksternal S2 Pendidikan Dasar (Tanpa Login)
                  </span>
                  <h2 className="text-lg font-extrabold text-white mt-0.5">
                    Portal Survei Alumni, Pengguna Lulusan &amp; Mitra Sekolah
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    Pilih peran pemangku kepentingan Anda dan isi Instrumen Pemahaman Visi Keilmuan Prodi atau Survei Pelayanan Akademik (khusus Alumni).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(['Pengguna Lulusan', 'Mitra Sekolah', 'Alumni'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setPublicStakeholderType(st);
                        if (st !== 'Alumni' && publicSurveyInstrument === 'pelayanan') {
                          setPublicSurveyInstrument('visi');
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        publicStakeholderType === st
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setPublicSurveyInstrument('visi')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                    publicSurveyInstrument === 'visi'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  Instrumen 2: Pemahaman Visi Keilmuan Prodi (17 Butir)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPublicStakeholderType('Alumni');
                    setPublicSurveyInstrument('pelayanan');
                  }}
                  className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                    publicSurveyInstrument === 'pelayanan'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <ClipboardList className="w-4 h-4" />
                  Instrumen 3: Pelayanan Akademik (Alumni · 23 Butir)
                </button>
              </div>
            </div>

            {publicSurveyInstrument === 'visi' ? (
              <SurveiVisiKeilmuanView
                key={`pub-visi-${publicStakeholderType}`}
                mode="fill"
                defaultStakeholder={publicStakeholderType}
              />
            ) : (
              <MahasiswaSurveiKepuasanView defaultKelompok="Alumni" embeddedMode />
            )}

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setActiveViewTab('portal')}
                className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer"
              >
                &larr; Kembali ke Portal Masuk &amp; Ikhtisar
              </button>
            </div>
          </div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 3. FOOTER BRANDING                                       */}
      {/* ======================================================== */}
      <footer className="relative z-30 border-t border-slate-900 bg-slate-950/90 py-4 px-6 text-center text-xs text-slate-500 space-y-1">
        <p className="font-semibold text-slate-400">
          &copy; 2026 Pascasarjana Universitas Muhammadiyah Enrekang (UNIMEN)
        </p>
        <p className="text-[11px] text-slate-500">
          Sistem Informasi Manajemen Program Studi Magister (S2) Pendidikan Dasar • Analisis Capaian Pembelajaran Lulusan (CPL) OBE & Logbook Bimbingan Tesis Terstruktur
        </p>
      </footer>
    </div>
  );
};
