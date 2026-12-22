import React, { useState, useMemo } from 'react';
import {
  Database,
  FileText,
  Users,
  GraduationCap,
  RefreshCw,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Download,
  Upload,
  Edit2,
  Trash2,
  Eye,
  ExternalLink,
  ShieldCheck,
  Calendar,
  Layers,
  Award,
  BookOpen,
  ArrowRight,
  Sparkles,
  FileSpreadsheet,
  Check,
  X,
  Clock,
  BarChart2,
  Share2,
  Hash,
  ShieldAlert,
  Lock,
  Shield,
  Key
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DokumenKurikulumItem, Mahasiswa, Dosen, Konsentrasi } from '../../types';
import { MasterDataUserSection } from './MasterDataUserSection';

export const MasterDataManagerView: React.FC = () => {
  const {
    dokumenKurikulumList,
    addDokumenKurikulum,
    updateDokumenKurikulum,
    deleteDokumenKurikulum,
    mahasiswaList,
    registerMahasiswa,
    updateMahasiswa,
    deleteMahasiswa,
    dosenList,
    addDosen,
    updateDosen,
    deleteDosen,
    mataKuliahList,
    userAccounts,
    syncAllMasterDataToAllRoles,
    lastSyncTime,
    userRole,
    exportDatabaseJson,
    importDatabaseJson,
    addNotification,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'kurikulum' | 'mahasiswa' | 'dosen' | 'users' | 'sync'>('kurikulum');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterKategoriKurikulum, setFilterKategoriKurikulum] = useState<string>('Semua');
  const [filterAngkatanMhs, setFilterAngkatanMhs] = useState<string>('Semua');
  const [filterKonsentrasiMhs, setFilterKonsentrasiMhs] = useState<string>('Semua');
  const [filterDtpsDosen, setFilterDtpsDosen] = useState<string>('Semua');

  // Modals
  const [showAddDocModal, setShowAddDocModal] = useState<boolean>(false);
  const [editingDoc, setEditingDoc] = useState<DokumenKurikulumItem | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DokumenKurikulumItem | null>(null);

  const [showAddMhsModal, setShowAddMhsModal] = useState<boolean>(false);
  const [editingMhs, setEditingMhs] = useState<Mahasiswa | null>(null);
  const [previewMhs, setPreviewMhs] = useState<Mahasiswa | null>(null);

  const [showAddDosenModal, setShowAddDosenModal] = useState<boolean>(false);
  const [editingDosen, setEditingDosen] = useState<Dosen | null>(null);
  const [previewDosen, setPreviewDosen] = useState<Dosen | null>(null);

  // Wewenang Kelola & Modifikasi Master Data: HANYA Admin/Staf dan Kaprodi
  const canModifyMaster = userRole === 'admin' || userRole === 'kaprodi';

  // Import JSON Modal
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [jsonInput, setJsonInput] = useState<string>('');
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Form States - Dokumen Kurikulum
  const [docForm, setDocForm] = useState<{
    judulDokumen: string;
    kategori: DokumenKurikulumItem['kategori'];
    nomorSk: string;
    tahunBerlaku: string;
    deskripsi: string;
    namaFile: string;
    ukuranFile: string;
    tautanFile: string;
    penanggungJawab: string;
    statusValidasi: DokumenKurikulumItem['statusValidasi'];
  }>({
    judulDokumen: '',
    kategori: 'SK & Kebijakan',
    nomorSk: '',
    tahunBerlaku: '2026/2027',
    deskripsi: '',
    namaFile: 'Dokumen_Kurikulum_Master.pdf',
    ukuranFile: '2.4 MB',
    tautanFile: '#',
    penanggungJawab: 'Kaprodi S2 Pendidikan Dasar',
    statusValidasi: 'Disahkan Direktur',
  });

  // Form States - Mahasiswa
  const [mhsForm, setMhsForm] = useState<Omit<Mahasiswa, 'id'>>({
    nim: '',
    nama: '',
    angkatan: '2025/2026',
    semester: 1,
    konsentrasi: 'Pembelajaran IPA SD',
    pembimbing1Id: 'dos-1',
    pembimbing2Id: 'dos-25',
    status: 'Aktif',
    ipk: 3.85,
    sksLulus: 36,
    statusAkademik: 'Aktif',
    jalurPenyelesaian: 'Tesis Magister',
    judulTesis: '',
    dosenPaNama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenPembimbing1Nama: 'Dr. Masnur, S.Pd., M.Pd.',
    dosenPembimbing2Nama: 'Dr. Hj. Muliani, S.Pd., M.Pd.',
    email: '',
    noHp: '081234567890',
  });

  // Form States - Dosen
  const [dosenForm, setDosenForm] = useState<Omit<Dosen, 'id'>>({
    nidn: '',
    nama: '',
    gelar: 'Dr. M.Pd.',
    email: '',
    keahlian: 'Pendidikan Dasar & Inovasi Kurikulum',
    bidangKeahlian: 'Pendidikan Dasar & Inovasi Kurikulum',
    statusDtps: true,
    jabatanFungsional: 'Lektor Kepala',
    kualifikasi: 'S3 Pendidikan Dasar',
    kuotaBimbinganMaks: 6,
    jumlahBimbinganAktif: 2,
    mataKuliahDiampu: ['MKU011202', 'MKPKP011204'],
    sintaScore: 450,
    scopusHIndex: 4,
  });

  // Handle Master Sync All Roles (HANYA Admin & Kaprodi)
  const handleTriggerSync = () => {
    if (!canModifyMaster) {
      addNotification(
        'Akses Dibatasi',
        'Hanya Administrator/Staf Prodi dan Kaprodi yang berwenang mengeksekusi sinkronisasi master data.',
        'system'
      );
      return;
    }
    setIsSyncing(true);
    setSyncFeedback(null);
    setTimeout(() => {
      const syncActor = userRole === 'admin' ? 'Admin Pascasarjana' : 'Kaprodi S2 Pendidikan Dasar';
      const result = syncAllMasterDataToAllRoles(userRole, syncActor);
      setIsSyncing(false);
      setSyncFeedback(
        `Sukses: ${result.countKurDoc} dokumen kurikulum, ${result.countMk} MK, ${result.countMhs} mahasiswa, dan ${result.countDosen} dosen telah disinkronkan ke seluruh peran (${result.timestamp}).`
      );
      setTimeout(() => setSyncFeedback(null), 6000);
    }, 700);
  };

  // Filtered Dokumen Kurikulum
  const filteredKurikulum = useMemo(() => {
    return dokumenKurikulumList.filter((doc) => {
      const docTitle = doc.judulDokumen || doc.namaDokumen || '';
      const docSk = doc.nomorSk || '';
      const docPj = doc.penanggungJawab || doc.pejabatPengesah || '';
      const matchesSearch =
        docTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        docSk.toLowerCase().includes(searchTerm.toLowerCase()) ||
        docPj.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesKategori =
        filterKategoriKurikulum === 'Semua' || doc.kategori === filterKategoriKurikulum;
      return matchesSearch && matchesKategori;
    });
  }, [dokumenKurikulumList, searchTerm, filterKategoriKurikulum]);

  // Filtered Mahasiswa
  const filteredMahasiswa = useMemo(() => {
    return mahasiswaList.filter((mhs) => {
      const matchesSearch =
        mhs.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mhs.nim.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (mhs.dosenPembimbing1Nama && mhs.dosenPembimbing1Nama.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesAngkatan = filterAngkatanMhs === 'Semua' || mhs.angkatan === filterAngkatanMhs;
      const matchesKonsentrasi = filterKonsentrasiMhs === 'Semua' || mhs.konsentrasi === filterKonsentrasiMhs;
      return matchesSearch && matchesAngkatan && matchesKonsentrasi;
    });
  }, [mahasiswaList, searchTerm, filterAngkatanMhs, filterKonsentrasiMhs]);

  // Filtered Dosen
  const filteredDosen = useMemo(() => {
    return dosenList.filter((dos) => {
      const keahlianStr = dos.bidangKeahlian || dos.keahlian || '';
      const matchesSearch =
        dos.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dos.nidn.toLowerCase().includes(searchTerm.toLowerCase()) ||
        keahlianStr.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDtps =
        filterDtpsDosen === 'Semua' ||
        (filterDtpsDosen === 'DTPS' ? dos.statusDtps : !dos.statusDtps);
      return matchesSearch && matchesDtps;
    });
  }, [dosenList, searchTerm, filterDtpsDosen]);

  // Distinct Lists for Select Options
  const angkatanOptions = useMemo(() => {
    const set = new Set(mahasiswaList.map((m) => m.angkatan));
    return Array.from(set);
  }, [mahasiswaList]);

  const konsentrasiOptions = useMemo(() => {
    const set = new Set(mahasiswaList.map((m) => m.konsentrasi));
    return Array.from(set);
  }, [mahasiswaList]);

  // Handlers for Dokumen Kurikulum (HANYA Admin & Kaprodi)
  const handleOpenAddDoc = () => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Penambahan dokumen kurikulum hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingDoc(null);
    setDocForm({
      judulDokumen: '',
      kategori: 'SK & Kebijakan',
      nomorSk: '',
      tahunBerlaku: '2026/2027',
      deskripsi: '',
      namaFile: 'Dokumen_Kurikulum_Master.pdf',
      ukuranFile: '2.5 MB',
      tautanFile: '#',
      penanggungJawab: 'Kaprodi S2 Pendidikan Dasar',
      statusValidasi: 'Disahkan Direktur',
    });
    setShowAddDocModal(true);
  };

  const handleOpenEditDoc = (doc: DokumenKurikulumItem) => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Pengubahan dokumen kurikulum hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingDoc(doc);
    setDocForm({
      judulDokumen: doc.judulDokumen || doc.namaDokumen || '',
      kategori: doc.kategori,
      nomorSk: doc.nomorSk || '',
      tahunBerlaku: doc.tahunBerlaku,
      deskripsi: doc.deskripsi || '',
      namaFile: doc.namaFile || doc.namaDokumen || 'Dokumen_Kurikulum_Master.pdf',
      ukuranFile: doc.ukuranFile || doc.ukuranBerkas || '2.4 MB',
      tautanFile: doc.tautanFile || doc.tautanBerkas || '#',
      penanggungJawab: doc.penanggungJawab || doc.pejabatPengesah || 'Kaprodi S2 Pendidikan Dasar',
      statusValidasi: doc.statusValidasi,
    });
    setShowAddDocModal(true);
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyMaster) {
      addNotification('Akses Ditolak', 'Hanya Admin/Staf dan Kaprodi yang berwenang menyimpan dokumen kurikulum.', 'system');
      return;
    }
    if (!docForm.judulDokumen.trim()) return;

    if (editingDoc) {
      updateDokumenKurikulum(editingDoc.id, {
        ...docForm,
        namaDokumen: docForm.judulDokumen,
        terakhirDiperbarui: new Date().toISOString().split('T')[0],
      });
    } else {
      addDokumenKurikulum({
        ...docForm,
        namaDokumen: docForm.judulDokumen,
        tanggalUpload: new Date().toISOString().split('T')[0],
        terakhirDiperbarui: new Date().toISOString().split('T')[0],
      });
    }
    setShowAddDocModal(false);
  };

  // Handlers for Mahasiswa (HANYA Admin & Kaprodi)
  const handleOpenAddMhs = () => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Pendaftaran mahasiswa baru hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingMhs(null);
    setMhsForm({
      nim: `202509${Math.floor(1000 + Math.random() * 9000)}`,
      nama: '',
      angkatan: '2025/2026',
      semester: 1,
      konsentrasi: 'Pembelajaran IPA SD',
      pembimbing1Id: 'dos-1',
      pembimbing2Id: 'dos-25',
      status: 'Aktif',
      ipk: 3.8,
      sksLulus: 47,
      statusAkademik: 'Aktif',
      jalurPenyelesaian: 'Tesis Magister',
      judulTesis: '',
      dosenPaNama: 'Dr. Masnur, S.Pd., M.Pd.',
      dosenPembimbing1Nama: 'Dr. Masnur, S.Pd., M.Pd.',
      dosenPembimbing2Nama: 'Dr. Hj. Muliani, S.Pd., M.Pd.',
      email: '',
      noHp: '081234567890',
    });
    setShowAddMhsModal(true);
  };

  const handleOpenEditMhs = (mhs: Mahasiswa) => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Pengubahan data mahasiswa hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingMhs(mhs);
    setMhsForm({
      nim: mhs.nim,
      nama: mhs.nama,
      angkatan: mhs.angkatan,
      semester: mhs.semester || 1,
      konsentrasi: mhs.konsentrasi,
      pembimbing1Id: mhs.pembimbing1Id || 'dos-1',
      pembimbing2Id: mhs.pembimbing2Id || 'dos-25',
      status: mhs.status || 'Aktif',
      ipk: mhs.ipk ?? 3.85,
      sksLulus: mhs.sksLulus ?? 47,
      statusAkademik: mhs.statusAkademik || 'Aktif',
      jalurPenyelesaian: mhs.jalurPenyelesaian || 'Tesis Magister',
      judulTesis: mhs.judulTesis || '',
      dosenPaNama: mhs.dosenPaNama || 'Dr. Masnur, S.Pd., M.Pd.',
      dosenPembimbing1Nama: mhs.dosenPembimbing1Nama || '',
      dosenPembimbing2Nama: mhs.dosenPembimbing2Nama || '',
      email: mhs.email || '',
      noHp: mhs.noHp || '',
    });
    setShowAddMhsModal(true);
  };

  const handleSaveMhs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyMaster) {
      addNotification('Akses Ditolak', 'Hanya Admin/Staf dan Kaprodi yang berwenang menyimpan data mahasiswa.', 'system');
      return;
    }
    if (!mhsForm.nama.trim() || !mhsForm.nim.trim()) return;

    if (editingMhs) {
      updateMahasiswa(editingMhs.id, mhsForm);
      addNotification('Data Mahasiswa Diperbarui', `Data ${mhsForm.nama} (${mhsForm.nim}) berhasil disimpan dan disinkronkan ke semua role.`, 'system');
    } else {
      registerMahasiswa(mhsForm, 'password123');
      addNotification('Mahasiswa Baru Ditambahkan', `Mahasiswa ${mhsForm.nama} (${mhsForm.nim}) berhasil didaftarkan ke master sistem.`, 'system');
    }
    setShowAddMhsModal(false);
  };

  // Handlers for Dosen (HANYA Admin & Kaprodi)
  const handleOpenAddDosen = () => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Pendaftaran dosen DTPS baru hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingDosen(null);
    setDosenForm({
      nidn: `09${Math.floor(10000000 + Math.random() * 90000000)}`,
      nama: '',
      gelar: 'Dr. M.Pd.',
      email: '',
      keahlian: 'Pendidikan Dasar',
      bidangKeahlian: 'Pendidikan Dasar',
      statusDtps: true,
      jabatanFungsional: 'Lektor Kepala',
      kualifikasi: 'S3 Pendidikan Dasar',
      kuotaBimbinganMaks: 6,
      jumlahBimbinganAktif: 0,
      mataKuliahDiampu: ['MKU011202'],
      sintaScore: 400,
      scopusHIndex: 3,
    });
    setShowAddDosenModal(true);
  };

  const handleOpenEditDosen = (dos: Dosen) => {
    if (!canModifyMaster) {
      addNotification('Akses Dibatasi', 'Pengubahan profil dosen hanya dapat dilakukan oleh Admin/Staf dan Kaprodi.', 'system');
      return;
    }
    setEditingDosen(dos);
    setDosenForm({
      nidn: dos.nidn,
      nama: dos.nama,
      gelar: dos.gelar,
      email: dos.email,
      keahlian: dos.keahlian || 'Pendidikan Dasar',
      bidangKeahlian: dos.bidangKeahlian || dos.keahlian || 'Pendidikan Dasar',
      statusDtps: dos.statusDtps ?? true,
      jabatanFungsional: dos.jabatanFungsional || 'Lektor Kepala',
      kualifikasi: dos.kualifikasi || 'S3 Pendidikan Dasar',
      kuotaBimbinganMaks: dos.kuotaBimbinganMaks ?? 6,
      jumlahBimbinganAktif: dos.jumlahBimbinganAktif ?? 0,
      mataKuliahDiampu: dos.mataKuliahDiampu || ['MKU011202'],
      sintaScore: dos.sintaScore ?? 400,
      scopusHIndex: dos.scopusHIndex ?? 3,
    });
    setShowAddDosenModal(true);
  };

  const handleSaveDosen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyMaster) {
      addNotification('Akses Ditolak', 'Hanya Admin/Staf dan Kaprodi yang berwenang menyimpan profil dosen.', 'system');
      return;
    }
    if (!dosenForm.nama.trim() || !dosenForm.nidn.trim()) return;

    if (editingDosen) {
      updateDosen(editingDosen.id, dosenForm);
      addNotification('Data Dosen Diperbarui', `Profil ${dosenForm.nama} berhasil diperbarui dan disinkronkan ke seluruh sistem.`, 'system');
    } else {
      addDosen(dosenForm, 'password123');
      addNotification('Dosen Baru Terdaftar', `Dosen ${dosenForm.nama} (${dosenForm.nidn}) berhasil ditambahkan ke master DTPS.`, 'system');
    }
    setShowAddDosenModal(false);
  };

  // Export / Import Database JSON
  const handleExportJson = () => {
    const jsonStr = exportDatabaseJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Master_Database_UNIMEN_S2_Pendidikan_Dasar_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    addNotification('Ekspor Database Berhasil', 'Cadangan data master berhasil diunduh dalam format JSON.', 'system');
  };

  const handleImportJson = () => {
    if (!canModifyMaster) {
      setImportStatus('Akses Ditolak: Hanya Admin/Staf dan Kaprodi yang berwenang memulihkan basis data.');
      return;
    }
    if (!jsonInput.trim()) return;
    const success = importDatabaseJson(jsonInput);
    if (success) {
      setImportStatus('Berhasil memulihkan dan menyinkronkan seluruh database master.');
      setTimeout(() => {
        setShowImportModal(false);
        setImportStatus(null);
        setJsonInput('');
      }, 1500);
    } else {
      setImportStatus('Gagal: Format JSON tidak valid atau struktur data tidak sesuai.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden border border-emerald-700/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold uppercase tracking-wider">
                <Database className="w-3.5 h-3.5" />
                Sistem Master Data Terpadu & Sinkronisasi Lintas Peran
              </div>
              {canModifyMaster ? (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-xs font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                  <span>Hak Kelola: {userRole === 'admin' ? 'Administrator / Staf Prodi' : 'Kaprodi (Akses Penuh)'}</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-semibold">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
                  <span>Mode Akses: Hanya Lihat (Read-Only) — Role: {userRole.toUpperCase()}</span>
                </div>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Master Dokumen Kurikulum, Mahasiswa & Dosen
            </h1>
            <p className="text-emerald-100/80 text-sm max-w-2xl leading-relaxed">
              Pusat kendali data referensi Pascasarjana UNIMEN. Penambahan, pengeditan, penghapusan, dan sinkronisasi manual terpadu hanya dapat dilakukan oleh <strong>Admin/Staf Prodi</strong> dan <strong>Kaprodi</strong>. Seluruh data disinkronkan secara otomatis dan real-time ke seluruh peran (Admin, Kaprodi, GPMF, Dosen, Mahasiswa, Direktur).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {canModifyMaster ? (
              <button
                onClick={handleTriggerSync}
                disabled={isSyncing}
                className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold shadow-lg text-sm transition-all duration-200 ${
                  isSyncing
                    ? 'bg-emerald-600 text-white cursor-wait'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 active:scale-95 shadow-emerald-950/40'
                }`}
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan ke Semua Role'}</span>
              </button>
            ) : (
              <div
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300 text-xs font-medium select-none shadow-sm"
                title="Sinkronisasi manual hanya dapat dijalankan oleh Admin/Staf dan Kaprodi. Data Anda otomatis tersinkron."
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Sinkronisasi Otomatis Aktif</span>
                <span className="px-1.5 py-0.5 bg-slate-700 text-slate-300 text-[10px] rounded font-mono">
                  Read-Only
                </span>
              </div>
            )}
            <button
              onClick={handleExportJson}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium transition-colors"
              title="Unduh cadangan database format JSON"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor JSON</span>
            </button>
          </div>
        </div>

        {/* Sync Status Feedback Banner */}
        {syncFeedback && (
          <div className="mt-4 p-3 bg-emerald-800/60 border border-emerald-500/50 rounded-xl text-xs md:text-sm text-emerald-200 flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{syncFeedback}</span>
          </div>
        )}

        {/* Notice for Read-Only Roles */}
        {!canModifyMaster && (
          <div className="mt-4 p-3.5 bg-amber-950/60 border border-amber-500/40 rounded-xl text-xs md:text-sm text-amber-200 flex items-start gap-2.5 animate-fadeIn">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-semibold text-amber-300">Hak Akses Terbatas (Mode Hanya Lihat): </span>
              Berdasarkan wewenang tata kelola akademik Pascasarjana UNIMEN, penambahan, pengeditan, penghapusan data master, serta pemulihan database hanya dapat dilakukan oleh <strong>Administrator / Staf Prodi</strong> dan <strong>Ketua Program Studi (Kaprodi)</strong>. Anda saat ini dapat menelusuri seluruh data yang telah disinkronkan.
            </div>
          </div>
        )}

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-emerald-800/50">
          <div className="bg-slate-900/60 backdrop-blur rounded-xl p-3 border border-emerald-800/30">
            <div className="text-xs text-emerald-300/80 font-medium flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              Master Kurikulum
            </div>
            <div className="text-xl font-bold text-white mt-1">
              {dokumenKurikulumList.length} <span className="text-xs font-normal text-slate-300">Dokumen</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-0.5">16 Mata Kuliah OBE</div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur rounded-xl p-3 border border-emerald-800/30">
            <div className="text-xs text-emerald-300/80 font-medium flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Data Mahasiswa
            </div>
            <div className="text-xl font-bold text-white mt-1">
              {mahasiswaList.length} <span className="text-xs font-normal text-slate-300">Mahasiswa</span>
            </div>
            <div className="text-[11px] text-teal-400 mt-0.5">
              {mahasiswaList.filter((m) => m.statusAkademik === 'Aktif').length} Status Aktif
            </div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur rounded-xl p-3 border border-emerald-800/30">
            <div className="text-xs text-emerald-300/80 font-medium flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5" />
              Data Dosen (DTPS)
            </div>
            <div className="text-xl font-bold text-white mt-1">
              {dosenList.length} <span className="text-xs font-normal text-slate-300">Dosen</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-0.5">
              {dosenList.filter((d) => d.statusDtps).length} Dosen Tetap PS
            </div>
          </div>

          <div className="bg-slate-900/60 backdrop-blur rounded-xl p-3 border border-emerald-800/30">
            <div className="text-xs text-emerald-300/80 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Sinkronisasi Terakhir
            </div>
            <div className="text-base font-bold text-emerald-300 mt-1 truncate">
              {lastSyncTime || 'Hari ini'}
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Realtime Multi-Role
            </div>
          </div>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-xl">
            <button
              onClick={() => {
                setActiveTab('kurikulum');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'kurikulum'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Dokumen Kurikulum ({dokumenKurikulumList.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('mahasiswa');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'mahasiswa'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Data Mahasiswa ({mahasiswaList.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('dosen');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'dosen'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Data Dosen ({dosenList.length})</span>
            </button>

            <button
              onClick={() => {
                setActiveTab('users');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'users'
                  ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Key className="w-4 h-4" />
              <span>Master User & Password ({userAccounts.length})</span>
              {userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse ml-0.5" title="Ada pendaftar baru yang menunggu validasi" />
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('sync');
                setSearchTerm('');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                activeTab === 'sync'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Share2 className="w-4 h-4" />
              <span>Audit Sinkronisasi & Backup</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {canModifyMaster ? (
              <>
                {activeTab === 'kurikulum' && (
                  <button
                    onClick={handleOpenAddDoc}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Dokumen Kurikulum</span>
                  </button>
                )}
                {activeTab === 'mahasiswa' && (
                  <button
                    onClick={handleOpenAddMhs}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Mahasiswa Baru</span>
                  </button>
                )}
                {activeTab === 'dosen' && (
                  <button
                    onClick={handleOpenAddDosen}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Dosen DTPS</span>
                  </button>
                )}
                {activeTab === 'sync' && (
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-semibold shadow-sm transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Impor Database JSON</span>
                  </button>
                )}
              </>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-medium">
                <Lock className="w-3.5 h-3.5 text-amber-500" />
                <span>Mode Hanya Lihat (Admin & Kaprodi Berwenang Tambah/Edit)</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DOKUMEN KURIKULUM                                                 */}
      {/* ========================================================================= */}
      {activeTab === 'kurikulum' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari dokumen kurikulum, nomor SK, atau penanggung jawab..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filterKategoriKurikulum}
                onChange={(e) => setFilterKategoriKurikulum(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Kategori</option>
                <option value="SK & Kebijakan">SK & Kebijakan</option>
                <option value="Pedoman & Panduan">Pedoman & Panduan</option>
                <option value="Matriks CPL-CPMK">Matriks CPL-CPMK</option>
                <option value="RPS & Perangkat">RPS & Perangkat</option>
                <option value="Tesis & Capstone">Tesis & Capstone</option>
                <option value="Rekognisi & Publikasi">Rekognisi & Publikasi</option>
              </select>
            </div>
          </div>

          {/* Table / Cards of Curriculum Documents */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredKurikulum.map((doc) => (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        doc.kategori === 'SK & Kebijakan'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                          : doc.kategori === 'Matriks CPL-CPMK'
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300'
                          : doc.kategori === 'RPS & Perangkat'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      }`}
                    >
                      {doc.kategori}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                      {doc.tahunBerlaku}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                      {doc.judulDokumen}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 font-mono">
                      <Hash className="w-3.5 h-3.5 text-slate-400" />
                      {doc.nomorSk}
                    </p>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {doc.deskripsi}
                  </p>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Penanggung Jawab:</span>
                      <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[180px]">
                        {doc.penanggungJawab}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                      <span>Status:</span>
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {doc.statusValidasi}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400 text-[11px]">
                      <span>Ukuran File:</span>
                      <span>{doc.ukuranFile} ({doc.namaFile})</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Detail</span>
                  </button>

                  {canModifyMaster ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditDoc(doc)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors"
                        title="Edit Dokumen Kurikulum (Admin & Kaprodi)"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Hapus dokumen "${doc.judulDokumen}" dari master?`)) {
                            deleteDokumenKurikulum(doc.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 transition-colors"
                        title="Hapus Dokumen (Admin & Kaprodi)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-500" />
                      Master Terverifikasi
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {filteredKurikulum.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Tidak ada dokumen kurikulum ditemukan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Silakan sesuaikan kata kunci pencarian atau tambahkan dokumen kurikulum baru ke master sistem.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DATA MAHASISWA                                                    */}
      {/* ========================================================================= */}
      {activeTab === 'mahasiswa' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari mahasiswa berdasarkan nama, NIM, atau dosen pembimbing..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterAngkatanMhs}
                onChange={(e) => setFilterAngkatanMhs(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Angkatan</option>
                {angkatanOptions.map((ang) => (
                  <option key={ang} value={ang}>
                    Angkatan {ang}
                  </option>
                ))}
              </select>

              <select
                value={filterKonsentrasiMhs}
                onChange={(e) => setFilterKonsentrasiMhs(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Konsentrasi</option>
                {konsentrasiOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mahasiswa Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">NIM & Mahasiswa</th>
                    <th className="py-3 px-4">Angkatan & Konsentrasi</th>
                    <th className="py-3 px-4">IPK & SKS</th>
                    <th className="py-3 px-4">Jalur & Status</th>
                    <th className="py-3 px-4">Pembimbing Tesis / PA</th>
                    <th className="py-3 px-4 text-center">
                      {canModifyMaster ? 'Aksi' : 'Detail'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {filteredMahasiswa.map((mhs) => (
                    <tr
                      key={mhs.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {mhs.nama}
                        </div>
                        <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                          {mhs.nim}
                        </div>
                        {mhs.email && (
                          <div className="text-[11px] text-slate-400 truncate max-w-[200px]">
                            {mhs.email}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                          Angkatan {mhs.angkatan}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {mhs.konsentrasi}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 rounded font-mono text-xs">
                            IPK {(mhs.ipk ?? 3.85).toFixed(2)}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {mhs.sksLulus} SKS Tempuh
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                          {mhs.jalurPenyelesaian}
                        </span>
                        <div className="mt-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                              mhs.statusAkademik === 'Aktif'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                            }`}
                          >
                            {mhs.statusAkademik}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs">
                        <div className="text-slate-800 dark:text-slate-200 font-medium">
                          P1: {mhs.dosenPembimbing1Nama || '-'}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          P2: {mhs.dosenPembimbing2Nama || '-'}
                        </div>
                        {mhs.dosenPaNama && (
                          <div className="text-[11px] text-teal-600 dark:text-teal-400 mt-0.5">
                            PA: {mhs.dosenPaNama}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => setPreviewMhs(mhs)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors"
                            title="Lihat Detail Profil Mahasiswa"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {canModifyMaster && (
                            <>
                              <button
                                onClick={() => handleOpenEditMhs(mhs)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors"
                                title="Edit Mahasiswa (Admin & Kaprodi)"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`Hapus mahasiswa "${mhs.nama}" (${mhs.nim}) dari master?`)) {
                                    deleteMahasiswa(mhs.id);
                                  }
                                }}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 transition-colors"
                                title="Hapus Mahasiswa (Admin & Kaprodi)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredMahasiswa.length === 0 && (
              <div className="text-center py-12 p-6">
                <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Data Mahasiswa Tidak Ditemukan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Coba kata kunci lain atau tambahkan data mahasiswa baru.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: DATA DOSEN                                                        */}
      {/* ========================================================================= */}
      {activeTab === 'dosen' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari dosen berdasarkan nama, NIDN, atau bidang keahlian..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filterDtpsDosen}
                onChange={(e) => setFilterDtpsDosen(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="Semua">Semua Dosen</option>
                <option value="DTPS">Dosen Tetap Program Studi (DTPS)</option>
                <option value="Non-DTPS">Bukan DTPS</option>
              </select>
            </div>
          </div>

          {/* Dosen Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDosen.map((dos) => (
              <div
                key={dos.id}
                className="bg-white dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                        dos.statusDtps
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {dos.statusDtps ? 'DTPS LAMDIK' : 'Dosen Tamu/Praktisi'}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                      {dos.jabatanFungsional}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {dos.nama}
                    </h3>
                    <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                      NIDN: {dos.nidn}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-700/40">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Kualifikasi:</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {dos.kualifikasi}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Keahlian:</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[170px]">
                        {dos.bidangKeahlian}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Kuota Bimbingan Tesis:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {dos.jumlahBimbinganAktif} / {dos.kuotaBimbinganMaks} Mahasiswa
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700/60">
                      <span className="text-slate-400">SINTA / Scopus h-Index:</span>
                      <span className="font-mono text-slate-700 dark:text-slate-200 font-semibold">
                        {dos.sintaScore || 0} pts / h={dos.scopusHIndex || 0}
                      </span>
                    </div>
                  </div>

                  {dos.mataKuliahDiampu && dos.mataKuliahDiampu.length > 0 && (
                    <div className="text-xs">
                      <span className="text-slate-400 text-[11px] block mb-1">Mata Kuliah Diampu:</span>
                      <div className="flex flex-wrap gap-1">
                        {dos.mataKuliahDiampu.map((mkKode) => (
                          <span
                            key={mkKode}
                            className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded text-[11px] font-mono"
                          >
                            {mkKode}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-1">
                  <button
                    onClick={() => setPreviewDosen(dos)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail DTPS</span>
                  </button>

                  {canModifyMaster ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditDosen(dos)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors"
                        title="Edit Profil Dosen (Admin & Kaprodi)"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Hapus dosen "${dos.nama}" dari master?`)) {
                            deleteDosen(dos.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 transition-colors"
                        title="Hapus Dosen (Admin & Kaprodi)"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Check className="w-3 h-3 text-emerald-500" />
                      DTPS Resmi
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {filteredDosen.length === 0 && (
            <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6">
              <GraduationCap className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Data Dosen Tidak Ditemukan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Coba sesuaikan pencarian atau daftarkan dosen baru.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: AUDIT SINKRONISASI & BACKUP LINTAS ROLE                           */}
      {/* ========================================================================= */}
      {activeTab === 'sync' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Distribusi & Sinkronisasi Real-Time Lintas 6 Peran Pengguna
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Master data dijamin berintegritas dan serentak diakses oleh seluruh sivitas akademika Pascasarjana UNIMEN:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  Administrator Sistem
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Memiliki hak kelola CRUD penuh pada seluruh master dokumen kurikulum, pendaftaran akun mahasiswa baru, serta konfigurasi kuota dan data DTPS.
                </p>
                <div className="mt-3 text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                  Status: Sinkron & Aktif
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Ketua Program Studi (Kaprodi)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Mengakses 16 mata kuliah OBE, memverifikasi RPS dosen pengampu, menugaskan pembimbing dan penguji tesis berdasarkan master data DTPS.
                </p>
                <div className="mt-3 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                  Status: Sinkron & Aktif
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                  GPMF (Gugus Penjaminan Mutu)
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Melakukan audit monev ketercapaian kurikulum OBE, memeriksa kesiapan berkas syarat perlu unggul (SPU), dan menilai data dukung 9 kriteria LAMDIK.
                </p>
                <div className="mt-3 text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                  Status: Sinkron & Aktif (Nurwafiqah Amirah Budi, S.Pd., M.Pd.)
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Dosen Pengampu & Pembimbing
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Mengunggah RPS terstandar, mengisi BAP dan presensi perkuliahan, mengevaluasi CPMK mahasiswa, serta memberikan feedback logbook bimbingan tesis.
                </p>
                <div className="mt-3 text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                  Status: Sinkron & Aktif ({dosenList.length} Dosen)
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                  Mahasiswa Magister
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Melihat silabus kurikulum dan RPS mata kuliah yang diambil, memantau kemajuan IPK & SKS, reservasi slot sidang tesis, serta mengunggah draf tesis.
                </p>
                <div className="mt-3 text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                  Status: Sinkron & Aktif ({mahasiswaList.length} Mahasiswa)
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                  Direktur Pascasarjana
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                  Mengesahkan Surat Keputusan (SK) kurikulum, menyetujui rekognisi publikasi jurnal internasional bereputasi, serta memantau audit monev mutu.
                </p>
                <div className="mt-3 text-[11px] text-purple-600 dark:text-purple-400 font-semibold">
                  Status: Sinkron & Aktif (Dr. Drs. Yunus Busa, M.Si.)
                </div>
              </div>
            </div>

            {/* Backup & Restore Controls */}
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                  Cadangan & Pemulihan Basis Data Master (JSON)
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Unduh seluruh relasi data (dokumen kurikulum, mahasiswa, dosen, jadwal, presensi, tesis) atau pulihkan dari berkas cadangan.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Cadangkan (Ekspor)</span>
                </button>
                {canModifyMaster ? (
                  <button
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Pulihkan (Impor)</span>
                  </button>
                ) : (
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 text-xs select-none"
                    title="Pemulihan database master hanya diizinkan untuk Admin dan Kaprodi."
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                    <span>Impor Terbatas (Admin & Kaprodi)</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: MASTER DATA USER, PASSWORD & VALIDASI PENDAFTAR                   */}
      {/* ========================================================================= */}
      {activeTab === 'users' && <MasterDataUserSection />}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT DOKUMEN KURIKULUM                                      */}
      {/* ========================================================================= */}
      {showAddDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {editingDoc ? 'Edit Dokumen Kurikulum' : 'Tambah Dokumen Kurikulum Baru'}
              </h3>
              <button
                onClick={() => setShowAddDocModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoc} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Dokumen Kurikulum *
                </label>
                <input
                  type="text"
                  required
                  value={docForm.judulDokumen}
                  onChange={(e) => setDocForm({ ...docForm, judulDokumen: e.target.value })}
                  placeholder="Contoh: SK Kurikulum OBE S2 Pendidikan Dasar 2026-2030"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori Dokumen
                  </label>
                  <select
                    value={docForm.kategori}
                    onChange={(e) =>
                      setDocForm({
                        ...docForm,
                        kategori: e.target.value as DokumenKurikulumItem['kategori'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="SK & Kebijakan">SK & Kebijakan</option>
                    <option value="Pedoman & Panduan">Pedoman & Panduan</option>
                    <option value="Matriks CPL-CPMK">Matriks CPL-CPMK</option>
                    <option value="RPS & Perangkat">RPS & Perangkat</option>
                    <option value="Tesis & Capstone">Tesis & Capstone</option>
                    <option value="Rekognisi & Publikasi">Rekognisi & Publikasi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Berlaku
                  </label>
                  <input
                    type="text"
                    value={docForm.tahunBerlaku}
                    onChange={(e) => setDocForm({ ...docForm, tahunBerlaku: e.target.value })}
                    placeholder="2026/2027"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nomor SK / Dokumen
                  </label>
                  <input
                    type="text"
                    value={docForm.nomorSk}
                    onChange={(e) => setDocForm({ ...docForm, nomorSk: e.target.value })}
                    placeholder="012/SK-KUR/PPs/UNIMEN/2026"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Pengesahan
                  </label>
                  <select
                    value={docForm.statusValidasi}
                    onChange={(e) =>
                      setDocForm({
                        ...docForm,
                        statusValidasi: e.target.value as DokumenKurikulumItem['statusValidasi'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Disahkan Direktur">Disahkan Direktur</option>
                    <option value="Disetujui Kaprodi">Disetujui Kaprodi</option>
                    <option value="Draf Pengembangan">Draf Pengembangan</option>
                    <option value="Review GPMF">Review GPMF</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi / Ringkasan Dokumen
                </label>
                <textarea
                  rows={3}
                  value={docForm.deskripsi}
                  onChange={(e) => setDocForm({ ...docForm, deskripsi: e.target.value })}
                  placeholder="Ringkasan substansi dokumen kurikulum dan keterkaitannya dengan SN-Dikti atau kriteria akreditasi LAMDIK..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Penanggung Jawab / Pengunggah
                  </label>
                  <input
                    type="text"
                    value={docForm.penanggungJawab}
                    onChange={(e) => setDocForm({ ...docForm, penanggungJawab: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Berkas File
                  </label>
                  <input
                    type="text"
                    value={docForm.namaFile}
                    onChange={(e) => setDocForm({ ...docForm, namaFile: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddDocModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                >
                  {editingDoc ? 'Simpan Perubahan' : 'Tambahkan ke Master'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: PREVIEW DOKUMEN KURIKULUM                                         */}
      {/* ========================================================================= */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {previewDoc.kategori}
              </span>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {previewDoc.judulDokumen}
              </h3>
              <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                {previewDoc.nomorSk}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700/60">
                {previewDoc.deskripsi}
              </p>

              <div className="grid grid-cols-2 gap-2 text-xs pt-2">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">Tahun Berlaku</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {previewDoc.tahunBerlaku}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">Penanggung Jawab</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                    {previewDoc.penanggungJawab}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">Status Validasi</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {previewDoc.statusValidasi}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">Ukuran Berkas</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {previewDoc.ukuranFile}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  addNotification('Unduhan Dimulai', `Mengunduh berkas ${previewDoc.namaFile}`, 'system');
                  setPreviewDoc(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Unduh Berkas ({previewDoc.namaFile})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT MAHASISWA                                              */}
      {/* ========================================================================= */}
      {showAddMhsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {editingMhs ? 'Edit Data Mahasiswa' : 'Pendaftaran Mahasiswa Baru'}
              </h3>
              <button
                onClick={() => setShowAddMhsModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMhs} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIM Mahasiswa *
                  </label>
                  <input
                    type="text"
                    required
                    value={mhsForm.nim}
                    onChange={(e) => setMhsForm({ ...mhsForm, nim: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={mhsForm.nama}
                    onChange={(e) => setMhsForm({ ...mhsForm, nama: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Angkatan
                  </label>
                  <input
                    type="text"
                    value={mhsForm.angkatan}
                    onChange={(e) => setMhsForm({ ...mhsForm, angkatan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Konsentrasi Keilmuan
                  </label>
                  <select
                    value={mhsForm.konsentrasi}
                    onChange={(e) => setMhsForm({ ...mhsForm, konsentrasi: e.target.value as Konsentrasi })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                    <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                    <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
                    <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
                    <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    IPK Sementara
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="4.00"
                    value={mhsForm.ipk}
                    onChange={(e) => setMhsForm({ ...mhsForm, ipk: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    SKS Lulus
                  </label>
                  <input
                    type="number"
                    value={mhsForm.sksLulus}
                    onChange={(e) => setMhsForm({ ...mhsForm, sksLulus: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Akademik
                  </label>
                  <select
                    value={mhsForm.statusAkademik}
                    onChange={(e) =>
                      setMhsForm({
                        ...mhsForm,
                        statusAkademik: e.target.value as Mahasiswa['statusAkademik'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dosen Pembimbing 1 (Utama)
                  </label>
                  <input
                    type="text"
                    value={mhsForm.dosenPembimbing1Nama || ''}
                    onChange={(e) => setMhsForm({ ...mhsForm, dosenPembimbing1Nama: e.target.value })}
                    placeholder="Nama dosen pembimbing 1..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Dosen Pembimbing 2 (Pendamping)
                  </label>
                  <input
                    type="text"
                    value={mhsForm.dosenPembimbing2Nama || ''}
                    onChange={(e) => setMhsForm({ ...mhsForm, dosenPembimbing2Nama: e.target.value })}
                    placeholder="Nama dosen pembimbing 2..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Tesis / Proyek Capstone
                </label>
                <textarea
                  rows={2}
                  value={mhsForm.judulTesis || ''}
                  onChange={(e) => setMhsForm({ ...mhsForm, judulTesis: e.target.value })}
                  placeholder="Rancangan judul tesis magister mahasiswa..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddMhsModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                >
                  {editingMhs ? 'Simpan Perubahan' : 'Daftarkan Mahasiswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / EDIT DOSEN                                                  */}
      {/* ========================================================================= */}
      {showAddDosenModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {editingDosen ? 'Edit Profil Dosen' : 'Tambah Dosen DTPS Baru'}
              </h3>
              <button
                onClick={() => setShowAddDosenModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDosen} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    NIDN *
                  </label>
                  <input
                    type="text"
                    required
                    value={dosenForm.nidn}
                    onChange={(e) => setDosenForm({ ...dosenForm, nidn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-mono focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Lengkap & Gelar *
                  </label>
                  <input
                    type="text"
                    required
                    value={dosenForm.nama}
                    onChange={(e) => setDosenForm({ ...dosenForm, nama: e.target.value })}
                    placeholder="Dr. Nama Dosen, M.Pd."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Jabatan Fungsional
                  </label>
                  <select
                    value={dosenForm.jabatanFungsional}
                    onChange={(e) => setDosenForm({ ...dosenForm, jabatanFungsional: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Guru Besar">Guru Besar</option>
                    <option value="Lektor Kepala">Lektor Kepala</option>
                    <option value="Lektor">Lektor</option>
                    <option value="Asisten Ahli">Asisten Ahli</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kualifikasi Pendidikan
                  </label>
                  <input
                    type="text"
                    value={dosenForm.kualifikasi}
                    onChange={(e) => setDosenForm({ ...dosenForm, kualifikasi: e.target.value })}
                    placeholder="S3 Pendidikan Dasar"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Bidang Keahlian
                  </label>
                  <input
                    type="text"
                    value={dosenForm.bidangKeahlian}
                    onChange={(e) => setDosenForm({ ...dosenForm, bidangKeahlian: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status DTPS (LAMDIK)
                  </label>
                  <select
                    value={dosenForm.statusDtps ? 'true' : 'false'}
                    onChange={(e) => setDosenForm({ ...dosenForm, statusDtps: e.target.value === 'true' })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="true">Dosen Tetap Program Studi (DTPS)</option>
                    <option value="false">Dosen Luar Biasa / Praktisi</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Maks Kuota Bimbingan
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={dosenForm.kuotaBimbinganMaks}
                    onChange={(e) =>
                      setDosenForm({ ...dosenForm, kuotaBimbinganMaks: parseInt(e.target.value) || 6 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Skor SINTA
                  </label>
                  <input
                    type="number"
                    value={dosenForm.sintaScore || 0}
                    onChange={(e) =>
                      setDosenForm({ ...dosenForm, sintaScore: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Scopus h-Index
                  </label>
                  <input
                    type="number"
                    value={dosenForm.scopusHIndex || 0}
                    onChange={(e) =>
                      setDosenForm({ ...dosenForm, scopusHIndex: parseInt(e.target.value) || 0 })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddDosenModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                >
                  {editingDosen ? 'Simpan Perubahan' : 'Daftarkan Dosen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: IMPORT JSON                                                       */}
      {/* ========================================================================= */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Pulihkan / Impor Database Master
              </h3>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setImportStatus(null);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tempelkan teks JSON cadangan master data atau unggah berkas .json yang telah diekspor sebelumnya.
              </p>

              <textarea
                rows={8}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"dokumenKurikulumList": [...], "mahasiswaList": [...], ...}'
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-xs font-mono focus:ring-2 focus:ring-emerald-500"
              />

              {importStatus && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                    importStatus.startsWith('Berhasil')
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {importStatus.startsWith('Berhasil') ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{importStatus}</span>
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setImportStatus(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={handleImportJson}
                disabled={!jsonInput.trim()}
                className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Proses & Sinkronkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DETAIL / PREVIEW MAHASISWA (READ-ONLY SEMUA PERAN)                */}
      {/* ========================================================================= */}
      {previewMhs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {previewMhs.statusAkademik || 'Aktif'}
                </span>
                <span className="text-xs text-slate-400">Angkatan {previewMhs.angkatan}</span>
              </div>
              <button
                onClick={() => setPreviewMhs(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {previewMhs.nama}
                </h3>
                <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                  NIM: {previewMhs.nim} • Semester {previewMhs.semester || 1}
                </div>
                <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
                  Konsentrasi: {previewMhs.konsentrasi}
                </div>
              </div>

              {/* Academic Metrics */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 text-center">
                  <span className="text-[11px] text-slate-400 block">IPK Kumulatif</span>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    {(previewMhs.ipk ?? 3.85).toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 text-center">
                  <span className="text-[11px] text-slate-400 block">SKS Lulus</span>
                  <span className="text-lg font-bold text-slate-800 dark:text-slate-200 font-mono">
                    {previewMhs.sksLulus ?? 36}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 text-center">
                  <span className="text-[11px] text-slate-400 block">Jalur</span>
                  <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 block mt-1">
                    {previewMhs.jalurPenyelesaian || 'Tesis'}
                  </span>
                </div>
              </div>

              {/* Pembimbing & PA */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 space-y-2 text-xs">
                <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs">
                  Tim Dosen Pembimbing & Penasihat Akademik (PA)
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pembimbing 1 (Utama):</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {previewMhs.dosenPembimbing1Nama || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pembimbing 2 (Pendamping):</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {previewMhs.dosenPembimbing2Nama || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-400">Dosen Penasihat Akademik (PA):</span>
                  <span className="font-medium text-teal-600 dark:text-teal-400">
                    {previewMhs.dosenPaNama || '-'}
                  </span>
                </div>
              </div>

              {/* Judul Tesis */}
              {previewMhs.judulTesis && (
                <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/50 dark:border-emerald-800/40 text-xs">
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300 block mb-1">
                    Judul Tesis Magister:
                  </span>
                  <p className="text-slate-700 dark:text-slate-300 italic leading-relaxed">
                    "{previewMhs.judulTesis}"
                  </p>
                </div>
              )}

              {/* Kontak */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">Email</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate block">
                    {previewMhs.email || '-'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/30">
                  <span className="text-slate-400 block text-[11px]">No. Telepon / WhatsApp</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {previewMhs.noHp || '-'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900/60 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Data terintegrasi ke modul jadwal ujian, logbook tesis, dan Monev GPMF.</span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
              <button
                onClick={() => setPreviewMhs(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DETAIL / PREVIEW DOSEN DTPS (READ-ONLY SEMUA PERAN)                */}
      {/* ========================================================================= */}
      {previewDosen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    previewDosen.statusDtps
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {previewDosen.statusDtps ? 'DTPS Terakreditasi LAMDIK' : 'Dosen Tamu / Praktisi'}
                </span>
                <span className="text-xs text-slate-400">{previewDosen.jabatanFungsional}</span>
              </div>
              <button
                onClick={() => setPreviewDosen(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {previewDosen.nama}
                </h3>
                <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                  NIDN: {previewDosen.nidn} • {previewDosen.gelar}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Kualifikasi: {previewDosen.kualifikasi}
                </div>
              </div>

              {/* Keahlian & Kuota */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Bidang Keahlian:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {previewDosen.bidangKeahlian || previewDosen.keahlian}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Bimbingan Tesis Aktif:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {previewDosen.jumlahBimbinganAktif} / {previewDosen.kuotaBimbinganMaks} Mahasiswa
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        ((previewDosen.jumlahBimbinganAktif || 0) /
                          (previewDosen.kuotaBimbinganMaks || 6)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700/60">
                  <span className="text-slate-400">Skor SINTA & Scopus h-Index:</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {previewDosen.sintaScore || 0} pts • h-index={previewDosen.scopusHIndex || 0}
                  </span>
                </div>
              </div>

              {/* Mata Kuliah Diampu */}
              {previewDosen.mataKuliahDiampu && previewDosen.mataKuliahDiampu.length > 0 && (
                <div className="space-y-1.5 text-xs">
                  <span className="text-slate-400 block font-medium">Mata Kuliah Diampu:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {previewDosen.mataKuliahDiampu.map((mkKode) => (
                      <span
                        key={mkKode}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-mono font-semibold"
                      >
                        {mkKode}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Kontak */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/30 text-xs">
                <span className="text-slate-400 block text-[11px]">Email Institusi</span>
                <span className="font-mono text-slate-800 dark:text-slate-200 block mt-0.5">
                  {previewDosen.email || `${previewDosen.nidn}@unimen.ac.id`}
                </span>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
              <button
                onClick={() => setPreviewDosen(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
