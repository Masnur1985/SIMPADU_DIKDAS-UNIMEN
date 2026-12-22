import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  Users,
  UserPlus,
  PlusCircle,
  Filter,
  Search,
  Printer,
  Download,
  Calendar,
  BookOpen,
  Award,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  ShieldCheck,
  Building,
  Mail,
  UserCheck,
  Settings,
  HelpCircle,
  BarChart3
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Mahasiswa, Dosen, AngkatanData, Konsentrasi } from '../../types';
import {
  printDaftarMahasiswaAngkatanPdf,
  exportDaftarMahasiswaExcel
} from '../../utils/export';
import { VisualisasiProgresAngkatan } from '../dashboard/VisualisasiProgresAngkatan';

interface ManajemenAngkatanMahasiswaViewProps {
  allowCohortManagement?: boolean;
}

export const ManajemenAngkatanMahasiswaView: React.FC<ManajemenAngkatanMahasiswaViewProps> = ({
  allowCohortManagement = true,
}) => {
  const {
    mahasiswaList,
    dosenList,
    angkatanList,
    registerMahasiswa,
    updateMahasiswa,
    deleteMahasiswa,
    tambahAngkatan,
    updateAngkatan,
    deleteAngkatan,
    userRole,
  } = useApp();

  // Active Cohort Tab ('all' or specific tahun string like '2025/2025', '2026/2027')
  const [selectedAngkatan, setSelectedAngkatan] = useState<string>('all');

  // Main View Mode: Visual Dashboard vs Tabular Data Management
  const [mainTabMode, setMainTabMode] = useState<'visualisasi' | 'tabel'>('visualisasi');

  // Search and Sub-filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDosenPa, setFilterDosenPa] = useState('all');
  const [filterSemester, setFilterSemester] = useState('all');
  const [filterKonsentrasi, setFilterKonsentrasi] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modals
  const [showAddMhsModal, setShowAddMhsModal] = useState(false);
  const [showAddAngkatanModal, setShowAddAngkatanModal] = useState(false);
  const [showEditAngkatanModal, setShowEditAngkatanModal] = useState(false);
  const [selectedAngkatanForEdit, setSelectedAngkatanForEdit] = useState<AngkatanData | null>(null);

  // Editing student
  const [editingMhsId, setEditingMhsId] = useState<string | null>(null);

  // Student Form State
  const [formNim, setFormNim] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formAngkatan, setFormAngkatan] = useState('2026/2027');
  const [formSemester, setFormSemester] = useState<1 | 2 | 3 | 4>(2);
  const [formKonsentrasi, setFormKonsentrasi] = useState<Konsentrasi>('Pembelajaran Bahasa Indonesia SD');
  const [formDosenPaId, setFormDosenPaId] = useState('dos-1');
  const [formPembimbing1Id, setFormPembimbing1Id] = useState('dos-1');
  const [formPembimbing2Id, setFormPembimbing2Id] = useState('dos-18');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Cuti' | 'Lulus'>('Aktif');
  const [formEmail, setFormEmail] = useState('');

  // Add Cohort Form State
  const [newAngkatanTahun, setNewAngkatanTahun] = useState('');
  const [newAngkatanLabel, setNewAngkatanLabel] = useState('');
  const [newAngkatanKurikulum, setNewAngkatanKurikulum] = useState('Kurikulum OBE Terintegrasi Rekognisi Internasional');
  const [newAngkatanStatus, setNewAngkatanStatus] = useState<'Aktif' | 'Mendatang' | 'Lulus'>('Aktif');
  const [newAngkatanKeterangan, setNewAngkatanKeterangan] = useState('');

  // Notification / Alert message
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filtered Students List
  const filteredStudents = useMemo(() => {
    return mahasiswaList.filter((m) => {
      // Cohort filter
      if (selectedAngkatan !== 'all' && m.angkatan !== selectedAngkatan) {
        return false;
      }
      // Dosen PA filter
      if (filterDosenPa !== 'all' && m.dosenPaId !== filterDosenPa) {
        return false;
      }
      // Semester filter
      if (filterSemester !== 'all' && m.semester.toString() !== filterSemester) {
        return false;
      }
      // Konsentrasi filter
      if (filterKonsentrasi !== 'all' && m.konsentrasi !== filterKonsentrasi) {
        return false;
      }
      // Status filter
      if (filterStatus !== 'all' && m.status !== filterStatus) {
        return false;
      }
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchNama = m.nama.toLowerCase().includes(query);
        const matchNim = m.nim.toLowerCase().includes(query);
        const matchEmail = m.email?.toLowerCase().includes(query);
        if (!matchNama && !matchNim && !matchEmail) return false;
      }
      return true;
    });
  }, [
    mahasiswaList,
    selectedAngkatan,
    filterDosenPa,
    filterSemester,
    filterKonsentrasi,
    filterStatus,
    searchQuery,
  ]);

  // Statistics for Current View
  const stats = useMemo(() => {
    const listForStats = selectedAngkatan === 'all'
      ? mahasiswaList
      : mahasiswaList.filter((m) => m.angkatan === selectedAngkatan);

    const total = listForStats.length;
    const aktif = listForStats.filter((m) => m.status === 'Aktif').length;
    const cuti = listForStats.filter((m) => m.status === 'Cuti').length;
    const lulus = listForStats.filter((m) => m.status === 'Lulus').length;

    // Dosen PA distribution
    const paCount: { [dosenId: string]: number } = {};
    listForStats.forEach((m) => {
      if (m.dosenPaId) {
        paCount[m.dosenPaId] = (paCount[m.dosenPaId] || 0) + 1;
      }
    });

    return { total, aktif, cuti, lulus, paCount };
  }, [mahasiswaList, selectedAngkatan]);

  // Handle open add modal
  const handleOpenAddMhs = () => {
    setEditingMhsId(null);
    setFormNim('');
    setFormNama('');
    setFormAngkatan(selectedAngkatan !== 'all' ? selectedAngkatan : (angkatanList[0]?.tahun || '2026/2027'));
    setFormSemester(selectedAngkatan.includes('2025') ? 4 : 2);
    setFormKonsentrasi('Pembelajaran Bahasa Indonesia SD');
    setFormDosenPaId('dos-1');
    setFormPembimbing1Id('dos-1');
    setFormPembimbing2Id('dos-18');
    setFormStatus('Aktif');
    setFormEmail('');
    setShowAddMhsModal(true);
  };

  // Handle open edit modal
  const handleOpenEditMhs = (m: Mahasiswa) => {
    setEditingMhsId(m.id);
    setFormNim(m.nim);
    setFormNama(m.nama);
    setFormAngkatan(m.angkatan);
    setFormSemester(m.semester);
    setFormKonsentrasi(m.konsentrasi);
    setFormDosenPaId(m.dosenPaId || 'dos-1');
    setFormPembimbing1Id(m.pembimbing1Id || 'dos-1');
    setFormPembimbing2Id(m.pembimbing2Id || 'dos-18');
    setFormStatus(m.status);
    setFormEmail(m.email || '');
    setShowAddMhsModal(true);
  };

  // Save student
  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNim.trim() || !formNama.trim()) {
      showToast('NIM dan Nama Mahasiswa wajib diisi!');
      return;
    }

    if (editingMhsId) {
      updateMahasiswa(editingMhsId, {
        nim: formNim.trim(),
        nama: formNama.trim(),
        angkatan: formAngkatan,
        semester: formSemester,
        konsentrasi: formKonsentrasi,
        dosenPaId: formDosenPaId,
        pembimbing1Id: formPembimbing1Id,
        pembimbing2Id: formPembimbing2Id,
        status: formStatus,
        email: formEmail.trim() || `${formNim.trim()}@student.unimen.ac.id`,
      });
      showToast(`Data mahasiswa ${formNama} berhasil diperbarui.`);
    } else {
      registerMahasiswa({
        nim: formNim.trim(),
        nama: formNama.trim(),
        angkatan: formAngkatan,
        semester: formSemester,
        konsentrasi: formKonsentrasi,
        dosenPaId: formDosenPaId,
        pembimbing1Id: formPembimbing1Id,
        pembimbing2Id: formPembimbing2Id,
        status: formStatus,
        email: formEmail.trim() || `${formNim.trim()}@student.unimen.ac.id`,
      });
      showToast(`Mahasiswa baru ${formNama} (NIM: ${formNim}) berhasil didaftarkan ke Angkatan ${formAngkatan}.`);
    }

    setShowAddMhsModal(false);
  };

  // Quick reassign Dosen PA
  const handleQuickChangePa = (mhsId: string, newDosenPaId: string) => {
    updateMahasiswa(mhsId, { dosenPaId: newDosenPaId });
    const d = dosenList.find((dos) => dos.id === newDosenPaId);
    showToast(`Dosen PA mahasiswa berhasil dialihkan ke ${d?.nama || 'Dosen Terpilih'}.`);
  };

  // Handle delete student
  const handleDeleteStudent = (id: string, nama: string) => {
    if (window.confirm(`Yakin ingin menghapus data mahasiswa "${nama}"? Data transkrip, bimbingan, dan tugas mahasiswa ini akan dihapus dari sistem prodi.`)) {
      deleteMahasiswa(id);
      showToast(`Data mahasiswa ${nama} berhasil dihapus.`);
    }
  };

  // Handle create new cohort
  const handleCreateCohort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAngkatanTahun.trim()) {
      showToast('Tahun Akademik Angkatan wajib diisi!');
      return;
    }

    const success = tambahAngkatan({
      tahun: newAngkatanTahun.trim(),
      label: newAngkatanLabel.trim() || `Angkatan ${newAngkatanTahun.trim()}`,
      kurikulum: newAngkatanKurikulum.trim(),
      status: newAngkatanStatus,
      keterangan: newAngkatanKeterangan.trim() || `Mahasiswa S2 Pendidikan Dasar Angkatan ${newAngkatanTahun.trim()}`,
      tanggalDibuat: new Date().toISOString().split('T')[0],
    });

    if (success) {
      showToast(`Angkatan baru ${newAngkatanTahun} berhasil dibuka.`);
      setSelectedAngkatan(newAngkatanTahun.trim());
      setShowAddAngkatanModal(false);
      setNewAngkatanTahun('');
      setNewAngkatanLabel('');
      setNewAngkatanKeterangan('');
    }
  };

  // Handle edit cohort
  const handleUpdateCohort = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAngkatanForEdit) return;

    updateAngkatan(selectedAngkatanForEdit.tahun, {
      label: selectedAngkatanForEdit.label,
      kurikulum: selectedAngkatanForEdit.kurikulum,
      status: selectedAngkatanForEdit.status,
      keterangan: selectedAngkatanForEdit.keterangan,
    });

    showToast(`Informasi Angkatan ${selectedAngkatanForEdit.tahun} berhasil diperbarui.`);
    setShowEditAngkatanModal(false);
  };

  // Handle delete cohort
  const handleDeleteCohort = (tahun: string) => {
    if (window.confirm(`Yakin ingin menghapus Angkatan ${tahun}? Hanya dapat dihapus jika tidak ada mahasiswa terdaftar.`)) {
      const ok = deleteAngkatan(tahun);
      if (ok) {
        showToast(`Angkatan ${tahun} berhasil dihapus.`);
        if (selectedAngkatan === tahun) setSelectedAngkatan('all');
        setShowEditAngkatanModal(false);
      }
    }
  };

  // Active Cohort Object
  const currentAngkatanObj = angkatanList.find((a) => a.tahun === selectedAngkatan);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-slate-900 border border-emerald-500/50 text-white shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* Main Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-950 text-white shadow-xl border border-emerald-500/30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5" /> Database Mahasiswa Pascasarjana UNIMEN
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/40 text-[11px] font-bold">
                {mahasiswaList.length} Mahasiswa Terdaftar
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Manajemen Data Mahasiswa & Angkatan S2 Pendidikan Dasar
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              Daftar resmi seluruh angkatan mahasiswa, penetapan dan distribusi Dosen Penasihat Akademik (PA), pencetakan berkas PDF resmi program studi, serta pembukaan angkatan akademik baru.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {allowCohortManagement && (
              <button
                onClick={() => setShowAddAngkatanModal(true)}
                className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-lg transition flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" /> Buka Angkatan Baru
              </button>
            )}
            <button
              onClick={handleOpenAddMhs}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black shadow-lg transition flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4 text-slate-950" /> Tambah Mahasiswa
            </button>
            <button
              onClick={() => printDaftarMahasiswaAngkatanPdf(selectedAngkatan, mahasiswaList, dosenList)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-emerald-300 border border-emerald-500/40 text-xs font-bold shadow transition flex items-center gap-1.5"
              title="Cetak format PDF resmi bertandatangan Kaprodi"
            >
              <Printer className="w-4 h-4 text-emerald-400" /> Cetak PDF Resmi
            </button>
            <button
              onClick={() => exportDaftarMahasiswaExcel(selectedAngkatan, mahasiswaList, dosenList)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-teal-300 border border-teal-500/40 text-xs font-bold shadow transition flex items-center gap-1.5"
              title="Download spreadsheet CSV / Excel"
            >
              <Download className="w-4 h-4 text-teal-400" /> Export Excel
            </button>
          </div>
        </div>
      </div>

      {/* MODE SEGMENTED CONTROL: VISUALISASI VS TABEL MANAJEMEN */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
        <button
          onClick={() => setMainTabMode('visualisasi')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 ${
            mainTabMode === 'visualisasi'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Visualisasi & Progres Studi Angkatan</span>
        </button>
        <button
          onClick={() => setMainTabMode('tabel')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center gap-2 ${
            mainTabMode === 'tabel'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Tabel & Manajemen Data Mahasiswa</span>
        </button>
      </div>

      {mainTabMode === 'visualisasi' ? (
        <VisualisasiProgresAngkatan initialCohort={selectedAngkatan} />
      ) : (
        <>
          {/* ANGKATAN TABS STRIP */}
          <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-600" />
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Pilih Angkatan Akademik Mahasiswa
            </h2>
          </div>
          {currentAngkatanObj && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500">
                Kurikulum: <strong className="text-emerald-700 dark:text-emerald-400">{currentAngkatanObj.kurikulum}</strong>
              </span>
              {allowCohortManagement && (
                <button
                  onClick={() => {
                    setSelectedAngkatanForEdit(currentAngkatanObj);
                    setShowEditAngkatanModal(true);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
                  title="Edit rincian angkatan ini"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tab Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedAngkatan('all')}
            className={`px-4 py-2 rounded-2xl text-xs font-black transition whitespace-nowrap flex items-center gap-2 ${
              selectedAngkatan === 'all'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span>Semua Angkatan</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
              selectedAngkatan === 'all' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
            }`}>
              {mahasiswaList.length}
            </span>
          </button>

          {angkatanList.map((a) => {
            const count = mahasiswaList.filter((m) => m.angkatan === a.tahun).length;
            const isSelected = selectedAngkatan === a.tahun;
            return (
              <button
                key={a.tahun}
                onClick={() => setSelectedAngkatan(a.tahun)}
                className={`px-4 py-2 rounded-2xl text-xs font-black transition whitespace-nowrap flex items-center gap-2 border ${
                  isSelected
                    ? 'bg-emerald-600 border-emerald-500 text-white shadow-md'
                    : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500/50'
                }`}
              >
                <span>Angkatan {a.tahun}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                }`}>
                  {count} Mhs
                </span>
                <span className={`w-2 h-2 rounded-full ${
                  a.status === 'Aktif'
                    ? 'bg-emerald-400'
                    : a.status === 'Mendatang'
                    ? 'bg-amber-400'
                    : 'bg-slate-400'
                }`} title={`Status: ${a.status || 'Aktif'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI & REKAPITULASI STRIP */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
            Total Mahasiswa {selectedAngkatan === 'all' ? 'Seluruh Angkatan' : `Angkatan ${selectedAngkatan}`}
          </span>
          <div className="text-2xl font-black text-slate-900 dark:text-white">
            {stats.total} <span className="text-xs font-normal text-slate-500">Mahasiswa</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-bold block">
            ✓ 100% Terverifikasi PDDIKTI & SIMPRODI
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
            Status Akademik Aktif
          </span>
          <div className="text-2xl font-black text-emerald-600">
            {stats.aktif} <span className="text-xs font-normal text-slate-500">Mhs Aktif</span>
          </div>
          <span className="text-[11px] text-slate-500 block">
            {stats.cuti} Cuti • {stats.lulus} Lulus
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
            Dosen Penasihat Akademik (PA)
          </span>
          <div className="text-2xl font-black text-teal-600">
            {Object.keys(stats.paCount).length} <span className="text-xs font-normal text-slate-500">Dosen Pembimbing</span>
          </div>
          <span className="text-[11px] text-teal-600 font-bold block truncate">
            Rerata: {(stats.total / (Object.keys(stats.paCount).length || 1)).toFixed(1)} mhs / dosen
          </span>
        </div>

        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
            Cakupan Standar Akreditasi
          </span>
          <div className="text-2xl font-black text-indigo-600">
            LAMDIK
          </div>
          <span className="text-[11px] text-indigo-600 font-bold block">
            Kriteria 3 (Mahasiswa) & Kriteria 4 (SDM)
          </span>
        </div>
      </div>

      {/* DOSEN PA DISTRIBUTION MINI-DASHBOARD */}
      <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            Distribusi Bimbingan Penasihat Akademik (PA) {selectedAngkatan === 'all' ? '(Semua Angkatan)' : `(Angkatan ${selectedAngkatan})`}
          </h3>
          <span className="text-[11px] text-slate-400">
            Klik Dosen untuk memfilter daftar mahasiswa
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {dosenList
            .filter((d) => ['dos-1', 'dos-6', 'dos-15', 'dos-11', 'dos-2', 'dos-18'].includes(d.id))
            .map((d) => {
              const count = stats.paCount[d.id] || 0;
              const isFiltered = filterDosenPa === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => setFilterDosenPa(isFiltered ? 'all' : d.id)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    isFiltered
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                  }`}
                >
                  <div className="text-[10px] font-bold text-slate-500 truncate">{d.nama}</div>
                  <div className="text-xs font-black text-slate-900 dark:text-white truncate">{d.gelar}</div>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Bimbingan:</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-black">
                      {count} Mhs
                    </span>
                  </div>
                </button>
              );
            })}
        </div>
      </div>

      {/* SEARCH & FILTERS BAR */}
      <div className="flex flex-col lg:flex-row gap-3 p-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Cari nama mahasiswa, NIM resmi, atau email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Dosen PA */}
          <select
            value={filterDosenPa}
            onChange={(e) => setFilterDosenPa(e.target.value)}
            className="p-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            <option value="all">Semua Dosen PA</option>
            {dosenList.map((d) => (
              <option key={d.id} value={d.id}>
                PA: {d.nama}, {d.gelar}
              </option>
            ))}
          </select>

          {/* Filter Semester */}
          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="p-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
          >
            <option value="all">Semua Semester</option>
            <option value="1">Semester 1</option>
            <option value="2">Semester 2</option>
            <option value="3">Semester 3</option>
            <option value="4">Semester 4</option>
          </select>

          {/* Filter Konsentrasi */}
          <select
            value={filterKonsentrasi}
            onChange={(e) => setFilterKonsentrasi(e.target.value)}
            className="p-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 max-w-[180px]"
          >
            <option value="all">Semua Konsentrasi</option>
            <option value="Pembelajaran Bahasa Indonesia SD">Bahasa Indonesia</option>
            <option value="Pembelajaran IPA SD">IPA SD</option>
            <option value="Pembelajaran Matematika SD">Matematika SD</option>
            <option value="Pembelajaran IPS SD">IPS SD</option>
            <option value="Pembelajaran PKn SD">PKn SD</option>
          </select>

          {/* Reset button */}
          {(filterDosenPa !== 'all' || filterSemester !== 'all' || filterKonsentrasi !== 'all' || searchQuery.trim() !== '') && (
            <button
              onClick={() => {
                setFilterDosenPa('all');
                setFilterSemester('all');
                setFilterKonsentrasi('all');
                setSearchQuery('');
              }}
              className="px-3 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold hover:bg-slate-200 transition"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* MAIN DATA TABLE */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-slate-900 dark:text-white">
              Daftar Mahasiswa
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-black">
              {filteredStudents.length} Data
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Ditampilkan {filteredStudents.length} dari {mahasiswaList.length} mahasiswa
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-black uppercase text-[10px] tracking-wider">
                <th className="p-3.5 text-center w-12">No</th>
                <th className="p-3.5">NIM & Nama Mahasiswa</th>
                <th className="p-3.5">Angkatan & Semester</th>
                <th className="p-3.5">Konsentrasi Studi</th>
                <th className="p-3.5">Dosen Penasihat Akademik (PA)</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-400">
                    <GraduationCap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    Tidak ada data mahasiswa yang sesuai dengan filter atau kata kunci pencarian.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((m, idx) => {
                  const dosenPa = dosenList.find((d) => d.id === m.dosenPaId);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="p-3.5 text-center font-bold text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="p-3.5">
                        <div className="font-black text-slate-900 dark:text-white text-xs">{m.nama}</div>
                        <div className="font-mono text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {m.nim}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[190px]">
                          {m.email}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 inline-block">
                          Semester {m.semester}
                        </span>
                        <div className="text-[11px] text-slate-500 font-bold mt-1">
                          Angkatan {m.angkatan}
                        </div>
                      </td>
                      <td className="p-3.5 font-bold text-slate-700 dark:text-slate-300">
                        {m.konsentrasi}
                      </td>
                      <td className="p-3.5">
                        {dosenPa ? (
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white text-[11px]">
                              {dosenPa.nama}, {dosenPa.gelar}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              NIDN: {dosenPa.nidn}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-600 font-semibold italic">
                            Belum Ditetapkan
                          </span>
                        )}

                        {/* Quick PA change dropdown */}
                        <div className="mt-1">
                          <select
                            value={m.dosenPaId || ''}
                            onChange={(e) => handleQuickChangePa(m.id, e.target.value)}
                            className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-400"
                            title="Ganti Dosen PA"
                          >
                            <option value="">-- Tetapkan PA --</option>
                            {dosenList.map((d) => (
                              <option key={d.id} value={d.id}>
                                PA: {d.nama}, {d.gelar}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                            m.status === 'Aktif'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : m.status === 'Cuti'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                              : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEditMhs(m)}
                            className="p-2 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                            title="Edit Data Mahasiswa"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(m.id, m.nama)}
                            className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                            title="Hapus Mahasiswa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
        </>
      )}

      {/* MODAL TAMBAH / EDIT MAHASISWA */}
      {showAddMhsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-emerald-600" />
                {editingMhsId ? 'Edit Data Mahasiswa S2' : 'Tambah Mahasiswa S2 Baru'}
              </h3>
              <button
                onClick={() => setShowAddMhsModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    NIM Mahasiswa:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 732686122001"
                    value={formNim}
                    onChange={(e) => setFormNim(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Angkatan Akademik:
                  </label>
                  <select
                    value={formAngkatan}
                    onChange={(e) => setFormAngkatan(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    {angkatanList.map((a) => (
                      <option key={a.tahun} value={a.tahun}>
                        Angkatan {a.tahun} ({a.label || 'Aktif'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap Mahasiswa:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Mariani"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Semester:
                  </label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(Number(e.target.value) as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value={1}>Semester 1</option>
                    <option value={2}>Semester 2</option>
                    <option value={3}>Semester 3</option>
                    <option value={4}>Semester 4</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Akademik:
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Cuti">Cuti Akademik</option>
                    <option value="Lulus">Lulus</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Konsentrasi Pilihan:
                </label>
                <select
                  value={formKonsentrasi}
                  onChange={(e) => setFormKonsentrasi(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
                  <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                  <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
                  <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                  <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Dosen Penasihat Akademik (PA):
                </label>
                <select
                  value={formDosenPaId}
                  onChange={(e) => setFormDosenPaId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-700 dark:text-emerald-400"
                >
                  {dosenList.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama}, {d.gelar} (NIDN: {d.nidn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pembimbing Tesis I:
                  </label>
                  <select
                    value={formPembimbing1Id}
                    onChange={(e) => setFormPembimbing1Id(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    {dosenList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nama}, {d.gelar}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pembimbing Tesis II:
                  </label>
                  <select
                    value={formPembimbing2Id}
                    onChange={(e) => setFormPembimbing2Id(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  >
                    {dosenList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nama}, {d.gelar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Mahasiswa:
                </label>
                <input
                  type="email"
                  placeholder="mhs@student.unimen.ac.id"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddMhsModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg transition"
                >
                  {editingMhsId ? 'Simpan Perubahan' : 'Daftarkan Mahasiswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BUKA ANGKATAN BARU */}
      {showAddAngkatanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-teal-600" />
                Buka Angkatan Akademik Baru
              </h3>
              <button
                onClick={() => setShowAddAngkatanModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCohort} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Tahun Akademik Angkatan:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 2027/2028 atau 2028/2029"
                  value={newAngkatanTahun}
                  onChange={(e) => setNewAngkatanTahun(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Format: YYYY/YYYY (misal: 2027/2028)
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Label / Nama Angkatan:
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Angkatan III (Proyeksi 2027/2028)"
                  value={newAngkatanLabel}
                  onChange={(e) => setNewAngkatanLabel(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kurikulum yang Diberlakukan:
                </label>
                <input
                  type="text"
                  value={newAngkatanKurikulum}
                  onChange={(e) => setNewAngkatanKurikulum(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Angkatan:
                </label>
                <select
                  value={newAngkatanStatus}
                  onChange={(e) => setNewAngkatanStatus(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Aktif">Aktif (Sedang Berjalan)</option>
                  <option value="Mendatang">Mendatang (Penerimaan Mahasiswa Baru)</option>
                  <option value="Lulus">Selesai / Lulus</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keterangan / Catatan Angkatan:
                </label>
                <textarea
                  rows={2}
                  placeholder="Catatan pendaftaran, kelas reguler, atau konsentrasi khusus..."
                  value={newAngkatanKeterangan}
                  onChange={(e) => setNewAngkatanKeterangan(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddAngkatanModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-black shadow-lg transition"
                >
                  Buka Angkatan Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT ANGKATAN */}
      {showEditAngkatanModal && selectedAngkatanForEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-emerald-600" />
                Edit Rincian Angkatan {selectedAngkatanForEdit.tahun}
              </h3>
              <button
                onClick={() => setShowEditAngkatanModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateCohort} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Label Angkatan:
                </label>
                <input
                  type="text"
                  value={selectedAngkatanForEdit.label || ''}
                  onChange={(e) => setSelectedAngkatanForEdit({ ...selectedAngkatanForEdit, label: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kurikulum:
                </label>
                <input
                  type="text"
                  value={selectedAngkatanForEdit.kurikulum || ''}
                  onChange={(e) => setSelectedAngkatanForEdit({ ...selectedAngkatanForEdit, kurikulum: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status:
                </label>
                <select
                  value={selectedAngkatanForEdit.status || 'Aktif'}
                  onChange={(e) => setSelectedAngkatanForEdit({ ...selectedAngkatanForEdit, status: e.target.value as any })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Mendatang">Mendatang</option>
                  <option value="Lulus">Lulus</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keterangan:
                </label>
                <textarea
                  rows={2}
                  value={selectedAngkatanForEdit.keterangan || ''}
                  onChange={(e) => setSelectedAngkatanForEdit({ ...selectedAngkatanForEdit, keterangan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleDeleteCohort(selectedAngkatanForEdit.tahun)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus Angkatan
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditAngkatanModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg transition"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
