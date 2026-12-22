import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { JadwalKuliahItem, JadwalUjianItem, Mahasiswa, Dosen, Konsentrasi, JalurTesisData, JalurRekognisiData } from '../../types';
import { buildDosenAccountEmail } from '../../data/initialData';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  PlusCircle,
  Edit2,
  Trash2,
  Save,
  CheckCircle2,
  Award,
  Layers,
  BookOpen,
  Building,
  Phone,
  Mail,
  ShieldAlert,
  Users,
  UserPlus,
  RefreshCw,
  GraduationCap,
  Search,
  Filter,
  X,
  Sparkles,
  FileText,
  Printer,
  Download,
  CheckSquare,
  FileSpreadsheet,
  Key,
  UserCheck,
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  History,
  ClipboardList,
  Compass
} from 'lucide-react';
import { printBeritaAcaraPenilaianTA } from '../../utils/export';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';
import { MasterDataUserSection } from '../master/MasterDataUserSection';
import { ManajemenAngkatanMahasiswaView } from '../master/ManajemenAngkatanMahasiswaView';
import { VisualisasiKelulusanAdminChart } from '../analytics/VisualisasiKelulusanAdminChart';
import { AdminAuditLogModule } from '../admin/AdminAuditLogModule';
import { MahasiswaSurveiKepuasanView } from '../survei/MahasiswaSurveiKepuasanView';
import { SurveiVisiKeilmuanView } from '../survei/SurveiVisiKeilmuanView';

export interface AdminDashboardViewProps {
  initialTab?: 'jadwal-kuliah' | 'jadwal-ujian' | 'hasil-penilaian' | 'kelola-mahasiswa' | 'kelola-dosen' | 'profil' | 'kelola-user' | 'visualisasi-kelulusan' | 'audit-log' | 'survei-mutu-tendik';
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ initialTab = 'jadwal-kuliah' }) => {
  const {
    adminProfile,
    updateAdminProfile,
    jadwalKuliahList,
    addJadwalKuliah,
    updateJadwalKuliah,
    deleteJadwalKuliah,
    jadwalUjianList,
    addJadwalUjian,
    updateJadwalUjian,
    deleteJadwalUjian,
    mataKuliahList,
    dosenList,
    addDosen,
    updateDosen,
    deleteDosen,
    mahasiswaList,
    registerMahasiswa,
    updateMahasiswa,
    deleteMahasiswa,
    angkatanList,
    tesisList,
    rekognisiList,
    updateTesisSempro,
    updateTesisSemhas,
    updateTesisUjianTutup,
    reviewRekognisi,
    updateRekognisiData,
    syncUpdatedDataAdmin,
    lastSyncTime,
    userAccounts,
    validateAllPendingUserAccounts,
    auditLogList
  } = useApp();

  const [activeAdminTab, setActiveAdminTab] = useState<'jadwal-kuliah' | 'jadwal-ujian' | 'hasil-penilaian' | 'kelola-mahasiswa' | 'kelola-dosen' | 'profil' | 'kelola-user' | 'visualisasi-kelulusan' | 'audit-log' | 'survei-mutu-tendik'>(initialTab);
  const [adminSurveyInstrument, setAdminSurveyInstrument] = useState<'visi' | 'pelayanan'>('visi');
  const [showGraduationChartPanel, setShowGraduationChartPanel] = useState<boolean>(true);

  React.useEffect(() => {
    if (initialTab) {
      setActiveAdminTab(initialTab);
    }
  }, [initialTab]);

  React.useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setActiveAdminTab(e.detail);
      }
    };
    window.addEventListener('switch-admin-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-admin-tab', handleSwitchTab);
  }, []);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncAlert, setSyncAlert] = useState(false);

  // Hasil Penilaian TA & Diseminasi State (Save, Print, PDF)
  const [taFilterStage, setTaFilterStage] = useState<'all' | 'sempro' | 'semhas' | 'tutup' | 'diseminasi'>('all');
  const [searchTa, setSearchTa] = useState('');
  const [isTaModalOpen, setIsTaModalOpen] = useState(false);
  const [editingTaId, setEditingTaId] = useState<string | null>(null);
  const [editingTaType, setEditingTaType] = useState<'sempro' | 'semhas' | 'tutup' | 'diseminasi'>('sempro');
  const [isEditingTaRekognisi, setIsEditingTaRekognisi] = useState(false);
  const [inputTaSkor1, setInputTaSkor1] = useState(88);
  const [inputTaSkor2, setInputTaSkor2] = useState(90);
  const [inputTaSkor3, setInputTaSkor3] = useState(92);
  const [inputTaFinalScore, setInputTaFinalScore] = useState(90);
  const [inputTaHurufMutu, setInputTaHurufMutu] = useState<'A' | 'B+' | 'B'>('A');
  const [inputTaStatusLulus, setInputTaStatusLulus] = useState<string>('Lulus');
  const [inputTaSkNumber, setInputTaSkNumber] = useState('');
  const [inputTaCatatan, setInputTaCatatan] = useState('');
  const [saveNoticeTa, setSaveNoticeTa] = useState<string | null>(null);

  // Modal / Form Jadwal Kuliah State
  const [isKuliahModalOpen, setIsKuliahModalOpen] = useState(false);
  const [editingKuliahId, setEditingKuliahId] = useState<string | null>(null);
  const [mkKode, setMkKode] = useState('MKPKP011301');
  const [hari, setHari] = useState<JadwalKuliahItem['hari']>('Senin');
  const [jamMulai, setJamMulai] = useState('08:00');
  const [jamSelesai, setJamSelesai] = useState('10:30');
  const [ruang, setRuang] = useState('Ruang Pascasarjana 201');
  const [semester, setSemester] = useState<1 | 2 | 3 | 4>(1);
  const [dosenPengampuId, setDosenPengampuId] = useState('dos-1');
  const [kapasitas, setKapasitas] = useState(25);

  // Modal / Form Jadwal Ujian State
  const [isUjianModalOpen, setIsUjianModalOpen] = useState(false);
  const [editingUjianId, setEditingUjianId] = useState<string | null>(null);
  const [jenisUjian, setJenisUjian] = useState<JadwalUjianItem['jenisUjian']>('Seminar Proposal Tesis');
  const [ujianMhsId, setUjianMhsId] = useState('mhs-1');
  const [ujianTanggal, setUjianTanggal] = useState('2026-10-25');
  const [ujianJamMulai, setUjianJamMulai] = useState('09:00');
  const [ujianJamSelesai, setUjianJamSelesai] = useState('11:00');
  const [ujianRuang, setUjianRuang] = useState('Ruang Sidang Pascasarjana Utama');
  const [ujianPenguji1, setUjianPenguji1] = useState('dos-15');
  const [ujianPenguji2, setUjianPenguji2] = useState('dos-6');
  const [ujianPembimbing1, setUjianPembimbing1] = useState('dos-1');
  const [ujianPembimbing2, setUjianPembimbing2] = useState('dos-25');
  const [ujianStatus, setUjianStatus] = useState<JadwalUjianItem['status']>('Dijadwalkan');
  const [ujianKet, setUjianKet] = useState('');

  // Form Profil Admin State
  const [profileForm, setProfileForm] = useState(adminProfile);

  // Mahasiswa Management State
  const [searchMhs, setSearchMhs] = useState('');
  const [filterMhsSemester, setFilterMhsSemester] = useState<string>('all');
  const [isMhsModalOpen, setIsMhsModalOpen] = useState(false);
  const [editingMhsId, setEditingMhsId] = useState<string | null>(null);
  const [mhsNim, setMhsNim] = useState('');
  const [mhsNama, setMhsNama] = useState('');
  const [mhsAngkatan, setMhsAngkatan] = useState('2025/2026');
  const [mhsSemester, setMhsSemester] = useState<1 | 2 | 3 | 4>(1);
  const [mhsKonsentrasi, setMhsKonsentrasi] = useState<Konsentrasi>('Pembelajaran IPA SD');
  const [mhsEmail, setMhsEmail] = useState('');
  const [mhsStatus, setMhsStatus] = useState<'Aktif' | 'Cuti' | 'Lulus'>('Aktif');
  const [mhsPembimbing1Id, setMhsPembimbing1Id] = useState('dos-1');
  const [mhsPembimbing2Id, setMhsPembimbing2Id] = useState('dos-25');

  // Dosen Management State
  const [searchDosen, setSearchDosen] = useState('');
  const [isDosenModalOpen, setIsDosenModalOpen] = useState(false);
  const [editingDosenId, setEditingDosenId] = useState<string | null>(null);
  const [dosenNidn, setDosenNidn] = useState('');
  const [dosenNama, setDosenNama] = useState('');
  const [dosenGelar, setDosenGelar] = useState('M.Pd.');
  const [dosenKeahlian, setDosenKeahlian] = useState('Pendidikan Dasar');
  const [dosenEmail, setDosenEmail] = useState('');
  const [dosenTelepon, setDosenTelepon] = useState('+62 812-');

  // Bulk Activation State for Unvalidated Accounts
  const [bulkActivationNotice, setBulkActivationNotice] = useState<string | null>(null);
  const [showBulkModal, setShowBulkModal] = useState<boolean>(false);
  const [bulkNote, setBulkNote] = useState<string>('Disetujui dan divalidasi resmi oleh Admin Akademik.');

  const pendingAccounts = userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi');
  const pendingCount = pendingAccounts.length;
  const activeCount = userAccounts.filter((u) => u.statusAkun === 'Aktif' || !u.statusAkun).length;

  const handleBulkActivate = () => {
    if (pendingCount === 0) return;
    const res = validateAllPendingUserAccounts(bulkNote);
    if (res.success) {
      setBulkActivationNotice(res.message);
      setShowBulkModal(false);
      setTimeout(() => setBulkActivationNotice(null), 5000);
    }
  };

  // Synchronize handler
  const handleTriggerSync = () => {
    setIsSyncing(true);
    syncUpdatedDataAdmin();
    setTimeout(() => {
      setIsSyncing(false);
      setSyncAlert(true);
      setTimeout(() => setSyncAlert(false), 5000);
    }, 600);
  };

  // Handlers for Jadwal Kuliah
  const handleOpenAddKuliah = () => {
    setEditingKuliahId(null);
    setMkKode(mataKuliahList[0]?.kode || 'MKPKP011301');
    setHari('Senin');
    setJamMulai('08:00');
    setJamSelesai('10:30');
    setRuang('Ruang Pascasarjana 201');
    setSemester(1);
    setDosenPengampuId(dosenList[0]?.id || 'dos-1');
    setKapasitas(25);
    setIsKuliahModalOpen(true);
  };

  const handleOpenEditKuliah = (item: JadwalKuliahItem) => {
    setEditingKuliahId(item.id);
    setMkKode(item.mataKuliahKode);
    setHari(item.hari);
    setJamMulai(item.waktuMulai);
    setJamSelesai(item.waktuSelesai);
    setRuang(item.ruang);
    setSemester(item.semester);
    setDosenPengampuId(item.dosenPengampuId);
    setKapasitas(item.kapasitas);
    setIsKuliahModalOpen(true);
  };

  const handleSaveKuliah = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingKuliahId) {
      updateJadwalKuliah(editingKuliahId, {
        mataKuliahKode: mkKode,
        hari,
        waktuMulai: jamMulai,
        waktuSelesai: jamSelesai,
        ruang,
        semester,
        dosenPengampuId,
        kapasitas,
      });
    } else {
      addJadwalKuliah({
        mataKuliahKode: mkKode,
        hari,
        waktuMulai: jamMulai,
        waktuSelesai: jamSelesai,
        ruang,
        semester,
        dosenPengampuId,
        kapasitas,
      });
    }
    setIsKuliahModalOpen(false);
  };

  // Handlers for Jadwal Ujian
  const handleOpenAddUjian = () => {
    setEditingUjianId(null);
    setJenisUjian('Seminar Proposal Tesis');
    setUjianMhsId(mahasiswaList[0]?.id || 'mhs-1');
    setUjianTanggal(new Date().toISOString().split('T')[0]);
    setUjianJamMulai('09:00');
    setUjianJamSelesai('11:00');
    setUjianRuang('Ruang Sidang Pascasarjana Utama');
    setUjianPenguji1('dos-15');
    setUjianPenguji2('dos-6');
    setUjianPembimbing1('dos-1');
    setUjianPembimbing2('dos-25');
    setUjianStatus('Dijadwalkan');
    setUjianKet('');
    setIsUjianModalOpen(true);
  };

  const handleOpenEditUjian = (item: JadwalUjianItem) => {
    setEditingUjianId(item.id);
    setJenisUjian(item.jenisUjian);
    setUjianMhsId(item.mahasiswaId);
    setUjianTanggal(item.tanggal);
    setUjianJamMulai(item.waktuMulai);
    setUjianJamSelesai(item.waktuSelesai);
    setUjianRuang(item.ruang);
    setUjianPenguji1(item.penguji1Id);
    setUjianPenguji2(item.penguji2Id);
    setUjianPembimbing1(item.pembimbing1Id);
    setUjianPembimbing2(item.pembimbing2Id);
    setUjianStatus(item.status);
    setUjianKet(item.keterangan || '');
    setIsUjianModalOpen(true);
  };

  const handleSaveUjian = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUjianId) {
      updateJadwalUjian(editingUjianId, {
        jenisUjian,
        mahasiswaId: ujianMhsId,
        tanggal: ujianTanggal,
        waktuMulai: ujianJamMulai,
        waktuSelesai: ujianJamSelesai,
        ruang,
        penguji1Id: ujianPenguji1,
        penguji2Id: ujianPenguji2,
        pembimbing1Id: ujianPembimbing1,
        pembimbing2Id: ujianPembimbing2,
        status: ujianStatus,
        keterangan: ujianKet,
      });
    } else {
      addJadwalUjian({
        jenisUjian,
        mahasiswaId: ujianMhsId,
        tanggal: ujianTanggal,
        waktuMulai: ujianJamMulai,
        waktuSelesai: ujianJamSelesai,
        ruang,
        penguji1Id: ujianPenguji1,
        penguji2Id: ujianPenguji2,
        pembimbing1Id: ujianPembimbing1,
        pembimbing2Id: ujianPembimbing2,
        status: ujianStatus,
        keterangan: ujianKet,
      });
    }
    setIsUjianModalOpen(false);
  };

  // Handlers for Mahasiswa
  const handleOpenAddMhs = () => {
    setEditingMhsId(null);
    setMhsNim(`202509${Math.floor(1000 + Math.random() * 9000)}`);
    setMhsNama('');
    setMhsAngkatan('2025');
    setMhsSemester(1);
    setMhsKonsentrasi('Pembelajaran IPA SD');
    setMhsEmail('');
    setMhsStatus('Aktif');
    setMhsPembimbing1Id(dosenList[0]?.id || 'dos-1');
    setMhsPembimbing2Id(dosenList[1]?.id || 'dos-25');
    setIsMhsModalOpen(true);
  };

  const handleOpenEditMhs = (m: Mahasiswa) => {
    setEditingMhsId(m.id);
    setMhsNim(m.nim);
    setMhsNama(m.nama);
    setMhsAngkatan(m.angkatan);
    setMhsSemester(m.semester);
    setMhsKonsentrasi(m.konsentrasi);
    setMhsEmail(m.email);
    setMhsStatus(m.status);
    setMhsPembimbing1Id(m.pembimbing1Id || 'dos-1');
    setMhsPembimbing2Id(m.pembimbing2Id || 'dos-25');
    setIsMhsModalOpen(true);
  };

  const handleSaveMhs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mhsNim.trim() || !mhsNama.trim()) {
      alert('NIM dan Nama Mahasiswa wajib diisi!');
      return;
    }
    if (editingMhsId) {
      updateMahasiswa(editingMhsId, {
        nim: mhsNim,
        nama: mhsNama,
        angkatan: mhsAngkatan,
        semester: mhsSemester,
        konsentrasi: mhsKonsentrasi,
        email: mhsEmail || `${mhsNim}@student.unimen.ac.id`,
        status: mhsStatus,
        pembimbing1Id: mhsPembimbing1Id,
        pembimbing2Id: mhsPembimbing2Id,
      });
    } else {
      registerMahasiswa({
        nim: mhsNim,
        nama: mhsNama,
        angkatan: mhsAngkatan,
        semester: mhsSemester,
        konsentrasi: mhsKonsentrasi,
        email: mhsEmail || `${mhsNim}@student.unimen.ac.id`,
        status: mhsStatus,
        pembimbing1Id: mhsPembimbing1Id,
        pembimbing2Id: mhsPembimbing2Id,
      });
    }
    setIsMhsModalOpen(false);
  };

  const handleDeleteMhs = (id: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data mahasiswa "${nama}"?`)) {
      deleteMahasiswa(id);
    }
  };

  // Handlers for Dosen
  const handleOpenAddDosen = () => {
    setEditingDosenId(null);
    setDosenNidn(`09${Math.floor(10000000 + Math.random() * 90000000)}`);
    setDosenNama('');
    setDosenGelar('M.Pd.');
    setDosenKeahlian('Pendidikan Dasar & Pembelajaran Inovatif');
    setDosenEmail('');
    setDosenTelepon('+62 812-');
    setIsDosenModalOpen(true);
  };

  const handleOpenEditDosen = (d: Dosen) => {
    setEditingDosenId(d.id);
    setDosenNidn(d.nidn);
    setDosenNama(d.nama);
    setDosenGelar(d.gelar);
    setDosenKeahlian(d.keahlian);
    setDosenEmail(d.email);
    setDosenTelepon(d.telepon || '+62 812-');
    setIsDosenModalOpen(true);
  };

  const handleSaveDosen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dosenNidn.trim() || !dosenNama.trim()) {
      alert('NIDN dan Nama Dosen wajib diisi!');
      return;
    }
    if (editingDosenId) {
      updateDosen(editingDosenId, {
        nidn: dosenNidn,
        nama: dosenNama,
        gelar: dosenGelar,
        keahlian: dosenKeahlian,
        email: dosenEmail,
        telepon: dosenTelepon,
      });
    } else {
      addDosen({
        nidn: dosenNidn,
        nama: dosenNama,
        gelar: dosenGelar,
        keahlian: dosenKeahlian,
        email: dosenEmail.trim() || buildDosenAccountEmail({ id: '', nama: dosenNama, nidn: dosenNidn }),
        telepon: dosenTelepon,
      });
    }
    setIsDosenModalOpen(false);
  };

  const handleDeleteDosen = (id: string, nama: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data dosen "${nama}"?`)) {
      deleteDosen(id);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateAdminProfile(profileForm);
    alert('Profil Admin & Staf Akademik berhasil disimpan!');
  };

  // Handlers for Hasil Penilaian Tugas Akhir & Diseminasi (Save, Print, PDF)
  const handleOpenEditTaModal = (
    item: JalurTesisData | JalurRekognisiData,
    type: 'sempro' | 'semhas' | 'tutup' | 'diseminasi'
  ) => {
    setEditingTaId(item.id);
    setEditingTaType(type);
    const isRekog = type === 'diseminasi';
    setIsEditingTaRekognisi(isRekog);

    if (isRekog) {
      const r = item as JalurRekognisiData;
      setInputTaSkor1(r.skorSubstansiDiseminasi || 92);
      setInputTaSkor2(r.skorKontribusiKebaruan || 90);
      setInputTaSkor3(r.skorKesesuaianKonsentrasi || 94);
      setInputTaFinalScore(r.nilaiEkuivalensiTesis || 92);
      setInputTaHurufMutu(r.hurufMutuEkuivalensi || 'A');
      setInputTaStatusLulus(r.statusDiseminasi || 'Disahkan Direktur Pascasarjana');
      setInputTaSkNumber(r.nomorSkEkuivalensi || `SK-EKUIV/DIR-PASCA/092/2026`);
      setInputTaCatatan(r.catatanReviewer || 'Artikel memenuhi kriteria ekuivalensi tesis S2 pada jurnal bereputasi.');
    } else {
      const t = item as JalurTesisData;
      if (type === 'sempro') {
        setInputTaSkor1(t.tahapSempro.skorProposalR2 || 88);
        setInputTaSkor2(t.tahapSempro.skorPresentasiR6 || 90);
        setInputTaSkor3(t.tahapSempro.skorSikapR8 || 92);
        setInputTaFinalScore(t.tahapSempro.nilaiAkhirSempro || 89.5);
        setInputTaHurufMutu('A');
        setInputTaStatusLulus(t.tahapSempro.status || 'Lulus');
        setInputTaSkNumber('');
        setInputTaCatatan(t.tahapSempro.catatanRevisi || 'Proposal disetujui untuk lanjut riset lapangan.');
      } else if (type === 'semhas') {
        setInputTaSkor1(t.tahapSemhas.skorSubstansiR6 || 89);
        setInputTaSkor2(t.tahapSemhas.skorNaskahR7 || 91);
        setInputTaSkor3(t.tahapSemhas.ujiKemiripanTurnitinPersen || 14);
        setInputTaFinalScore(t.tahapSemhas.nilaiAkhirSemhas || 90);
        setInputTaHurufMutu('A');
        setInputTaStatusLulus(t.tahapSemhas.status || 'Lulus');
        setInputTaSkNumber('');
        setInputTaCatatan(t.tahapSemhas.catatanRevisi || 'Hasil riset valid, persentase turnitin memenuhi syarat <20%.');
      } else {
        setInputTaSkor1(t.tahapUjianTutup.skorPelaksanaanRiset || 90);
        setInputTaSkor2(t.tahapUjianTutup.skorNaskahTesis || 92);
        setInputTaSkor3(t.tahapUjianTutup.skorUjianTesis || 91);
        setInputTaFinalScore(t.tahapUjianTutup.nilaiAkhirTesis || 91.3);
        setInputTaHurufMutu(t.tahapUjianTutup.hurufMutu || 'A');
        setInputTaStatusLulus(t.tahapUjianTutup.status || 'Lulus');
        setInputTaSkNumber(t.tahapUjianTutup.nomorSkKelulusan || `SK-LULUS/DIR-PASCA/2026/041`);
        setInputTaCatatan(t.tahapUjianTutup.catatanTimPenguji || 'Mahasiswa dinyatakan Lulus Ujian Tutup Magister Pendidikan Dasar.');
      }
    }
    setIsTaModalOpen(true);
  };

  const handleSaveTaModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTaId) return;

    if (isEditingTaRekognisi) {
      const hurufMutuRekog: 'A' | 'B+' = inputTaHurufMutu === 'B' ? 'B+' : inputTaHurufMutu;
      reviewRekognisi(
        editingTaId,
        inputTaStatusLulus as any,
        inputTaFinalScore,
        hurufMutuRekog,
        inputTaSkNumber,
        inputTaCatatan
      );
      updateRekognisiData(editingTaId, {
        skorSubstansiDiseminasi: inputTaSkor1,
        skorKontribusiKebaruan: inputTaSkor2,
        skorKesesuaianKonsentrasi: inputTaSkor3,
        nilaiEkuivalensiTesis: inputTaFinalScore,
        hurufMutuEkuivalensi: hurufMutuRekog,
        statusDiseminasi: inputTaStatusLulus as any,
        nomorSkEkuivalensi: inputTaSkNumber,
        catatanReviewer: inputTaCatatan,
      });
      setSaveNoticeTa(`Hasil Penilaian Diseminasi Publikasi berhasil disimpan dan diperbarui!`);
    } else {
      if (editingTaType === 'sempro') {
        updateTesisSempro(editingTaId, {
          skorProposalR2: inputTaSkor1,
          skorPresentasiR6: inputTaSkor2,
          skorSikapR8: inputTaSkor3,
          nilaiAkhirSempro: inputTaFinalScore,
          status: inputTaStatusLulus as any,
          catatanRevisi: inputTaCatatan,
        });
        setSaveNoticeTa(`Hasil Penilaian Seminar Proposal berhasil disimpan dan diperbarui!`);
      } else if (editingTaType === 'semhas') {
        updateTesisSemhas(editingTaId, {
          skorSubstansiR6: inputTaSkor1,
          skorNaskahR7: inputTaSkor2,
          ujiKemiripanTurnitinPersen: inputTaSkor3,
          nilaiAkhirSemhas: inputTaFinalScore,
          status: inputTaStatusLulus as any,
          catatanRevisi: inputTaCatatan,
        });
        setSaveNoticeTa(`Hasil Penilaian Seminar Hasil Penelitian berhasil disimpan dan diperbarui!`);
      } else {
        updateTesisUjianTutup(editingTaId, {
          skorPelaksanaanRiset: inputTaSkor1,
          skorNaskahTesis: inputTaSkor2,
          skorUjianTesis: inputTaSkor3,
          nilaiAkhirTesis: inputTaFinalScore,
          hurufMutu: inputTaHurufMutu,
          status: inputTaStatusLulus as any,
          nomorSkKelulusan: inputTaSkNumber,
          catatanTimPenguji: inputTaCatatan,
        });
        setSaveNoticeTa(`Hasil Penilaian Ujian Tutup / Sidang Tesis berhasil disimpan dan diperbarui!`);
      }
    }

    setIsTaModalOpen(false);
    setTimeout(() => setSaveNoticeTa(null), 4000);
  };

  const handlePrintTa = (item: JalurTesisData | JalurRekognisiData, type: 'sempro' | 'semhas' | 'tutup' | 'diseminasi') => {
    const mhs = mahasiswaList.find((m) => m.id === item.mahasiswaId);
    if (!mhs) {
      alert('Data mahasiswa tidak ditemukan.');
      return;
    }
    printBeritaAcaraPenilaianTA(item, type, mhs, dosenList);
  };

  const handleExportCsvTa = () => {
    const headers = [
      'No',
      'NIM',
      'Nama Mahasiswa',
      'Konsentrasi',
      'Jalur',
      'Judul',
      'Sempro (Nilai/Status)',
      'Semhas (Nilai/Status/Turnitin)',
      'Ujian Tutup (Nilai/Huruf/SK)',
      'Diseminasi (Jurnal/Ekuivalensi/Status)'
    ];
    const rows: string[][] = [];
    let counter = 1;

    tesisList.forEach((t) => {
      const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
      rows.push([
        (counter++).toString(),
        `"${mhs?.nim || '-'}"`,
        `"${mhs?.nama || '-'}"`,
        `"${t.konsentrasi}"`,
        `"Jalur Tesis"`,
        `"${t.judulTesis.replace(/"/g, '""')}"`,
        `"${t.tahapSempro.nilaiAkhirSempro || '-'} (${t.tahapSempro.status})"`,
        `"${t.tahapSemhas.nilaiAkhirSemhas || '-'} (${t.tahapSemhas.status}) - Turnitin ${t.tahapSemhas.ujiKemiripanTurnitinPersen || '-'}%"`,
        `"${t.tahapUjianTutup.nilaiAkhirTesis || '-'} (${t.tahapUjianTutup.hurufMutu || '-'}) - SK: ${t.tahapUjianTutup.nomorSkKelulusan || '-'}"`,
        `"-"`
      ]);
    });

    rekognisiList.forEach((r) => {
      const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
      rows.push([
        (counter++).toString(),
        `"${mhs?.nim || '-'}"`,
        `"${mhs?.nama || '-'}"`,
        `"${mhs?.konsentrasi || '-'}"`,
        `"Jalur Rekognisi"`,
        `"${r.judulArtikel.replace(/"/g, '""')}"`,
        `"-"`,
        `"-"`,
        `"-"`,
        `"${r.namaJurnal} (${r.indeksJurnal}) - Skor ${r.nilaiEkuivalensiTesis} (${r.hurufMutuEkuivalensi}) - ${r.statusDiseminasi}"`
      ]);
    });

    const csvContent = '\uFEFF' + [
      `"REKAPITULASI HASIL PENILAIAN TUGAS AKHIR & DISEMINASI S2 PENDIDIKAN DASAR"`,
      `"Universitas Muhammadiyah Enrekang - Direktorat Pascasarjana"`,
      `"Tanggal Ekspor: ${new Date().toLocaleDateString('id-ID')}"`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Rekap_Hasil_Penilaian_TA_UNIMEN_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered lists
  const filteredTesisList = tesisList.filter((t) => {
    const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
    const query = searchTa.toLowerCase();
    return (
      (mhs?.nama.toLowerCase().includes(query) || false) ||
      (mhs?.nim.includes(query) || false) ||
      t.judulTesis.toLowerCase().includes(query)
    );
  });

  const filteredRekognisiList = rekognisiList.filter((r) => {
    const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
    const query = searchTa.toLowerCase();
    return (
      (mhs?.nama.toLowerCase().includes(query) || false) ||
      (mhs?.nim.includes(query) || false) ||
      r.judulArtikel.toLowerCase().includes(query) ||
      r.namaJurnal.toLowerCase().includes(query)
    );
  });

  // Filtered lists
  const filteredMahasiswa = mahasiswaList.filter((m) => {
    const matchSearch = m.nama.toLowerCase().includes(searchMhs.toLowerCase()) || m.nim.includes(searchMhs);
    const matchSem = filterMhsSemester === 'all' || m.semester.toString() === filterMhsSemester;
    return matchSearch && matchSem;
  });

  const filteredDosen = dosenList.filter((d) => {
    return (
      d.nama.toLowerCase().includes(searchDosen.toLowerCase()) ||
      d.nidn.includes(searchDosen) ||
      d.keahlian.toLowerCase().includes(searchDosen.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-800/60 text-indigo-200 text-xs font-bold border border-indigo-600/30">
              Hak Akses: Admin / Staf Administrasi Akademik
            </span>
            <span className="text-xs text-indigo-300 font-mono">NIP: {adminProfile.nip}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Dasbor Pengelolaan Data & Jadwal Pascasarjana
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Atur jadwal perkuliahan, jadwal ujian tugas akhir, kelola data mahasiswa & dosen S2, serta sinkronisasikan pembaruan secara terpadu.
          </p>
        </div>

        {/* Sync Button on Top Banner */}
        <div className="flex flex-col sm:flex-row items-start md:items-end gap-2 shrink-0">
          <button
            onClick={handleTriggerSync}
            disabled={isSyncing}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-600/30 transition flex items-center gap-2 transform active:scale-95 cursor-pointer disabled:opacity-75"
            title="Klik untuk menyinkronkan seluruh data mahasiswa, dosen, kurikulum, dan jadwal ke semua perangkat dan modul"
          >
            <RefreshCw className={`w-4 h-4 text-emerald-200 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronisasi Data yang Diperbaharui'}</span>
          </button>
          <span className="text-[10px] text-slate-400">
            Terakhir Sinkron: <strong className="text-emerald-400">{lastSyncTime}</strong>
          </span>
        </div>
      </div>

      {/* Sync Success Feedback Alert */}
      {syncAlert && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-3 shadow-md animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <span>
              <strong>Sinkronisasi Berhasil!</strong> Seluruh pembaruan data mahasiswa, dosen, akun & password angkatan (2025/2025, 2025/2026, 2026/2027, 2027/n), absensi semua angkatan, dan jadwal kuliah/ujian telah disinkronkan ke seluruh sistem dan role dashboard.
            </span>
          </div>
          <button onClick={() => setSyncAlert(false)} className="text-emerald-600 dark:text-emerald-400 hover:opacity-80">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setActiveAdminTab(tab as any)} />

      {/* ========================================================================= */}
      {/* RINGKASAN STATISTIK AKUN PENDAFTAR & KENDALI CEPAT AKTIVASI MASSAL       */}
      {/* ========================================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-800 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              Statistik Akun Pendaftar & Pengelolaan Akses Portal
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
              Status Pendaftaran Akun & Validasi Massal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pantau verifikasi identitas pendaftar baru dan eksekusi aktivasi akun secara serentak untuk kemudahan operasional.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {pendingCount > 0 ? (
              <button
                onClick={() => setShowBulkModal(true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs shadow-lg shadow-emerald-900/30 transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95 cursor-pointer"
                title="Aktivasi massal seluruh akun pendaftar yang berstatus Menunggu Validasi"
              >
                <UserCheck className="w-4 h-4" />
                <span>Aktivasi Massal ({pendingCount} Akun)</span>
              </button>
            ) : (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Semua Pendaftar Tervalidasi</span>
              </div>
            )}

            <button
              onClick={() => setActiveAdminTab('kelola-user')}
              className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5"
            >
              <Key className="w-3.5 h-3.5 text-indigo-600" />
              <span>Buka Master User</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Pengguna</span>
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{userAccounts.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Sivitas terdaftar di portal</p>
          </div>

          <div className={`p-4 rounded-2xl border transition-all ${
            pendingCount > 0
              ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 shadow-sm'
              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${
                pendingCount > 0 ? 'text-amber-700 dark:text-amber-400 font-black' : 'text-slate-500'
              }`}>
                Belum Tervalidasi
              </span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                pendingCount > 0
                  ? 'bg-amber-500 text-white animate-pulse'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500'
              }`}>
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className={`text-2xl font-black mt-2 ${
              pendingCount > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-900 dark:text-white'
            }`}>
              {pendingCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {pendingCount > 0 ? 'Pendaftar butuh persetujuan' : 'Semua pendaftar aktif'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Akun Aktif</span>
              <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">{activeCount}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Akses login portal terbuka</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Jadwal S2 Aktif</span>
              <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-2">{jadwalKuliahList.length + jadwalUjianList.length}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Sesi kuliah & jadwal ujian TA</p>
          </div>
        </div>

        {/* Warning Callout when pendingCount > 0 */}
        {pendingCount > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  Perhatian: Terdapat {pendingCount} akun pendaftar baru yang menunggu validasi.
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                  Pengguna tidak dapat login ke portal hingga status akun mereka disetujui menjadi "Aktif".
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                onClick={() => setShowBulkModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Aktivasi Massal Sekarang
              </button>
            </div>
          </div>
        )}

        {/* Bulk activation feedback toast */}
        {bulkActivationNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bulkActivationNotice}</span>
          </div>
        )}
      </div>

      {/* Sub Tabs Bar */}
      <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          onClick={() => setActiveAdminTab('jadwal-kuliah')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'jadwal-kuliah'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" /> Jadwal Kuliah ({jadwalKuliahList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('jadwal-ujian')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'jadwal-ujian'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4" /> Jadwal Ujian Tugas Akhir ({jadwalUjianList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('hasil-penilaian')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'hasil-penilaian'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" /> Hasil Penilaian TA & Diseminasi ({tesisList.length + rekognisiList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('kelola-mahasiswa')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'kelola-mahasiswa'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4" /> Kelola Mahasiswa ({mahasiswaList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('kelola-dosen')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'kelola-dosen'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" /> Kelola Dosen ({dosenList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('kelola-user')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'kelola-user'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Key className="w-4 h-4" /> Kelola User & Validasi ({userAccounts.length})
          {userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black animate-pulse">
              {userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveAdminTab('visualisasi-kelulusan')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'visualisasi-kelulusan'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" /> Visualisasi Kelulusan
        </button>

        <button
          onClick={() => setActiveAdminTab('audit-log')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'audit-log'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <History className="w-4 h-4" /> Audit Log ({auditLogList.length})
        </button>

        <button
          onClick={() => setActiveAdminTab('survei-mutu-tendik')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'survei-mutu-tendik'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Survei Mutu (Tendik)
        </button>

        <button
          onClick={() => setActiveAdminTab('profil')}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap ${
            activeAdminTab === 'profil'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <User className="w-4 h-4" /> Profil Admin
        </button>
      </div>

      {/* PANEL LANGSUNG VISUALISASI KELULUSAN & YUDISIUM (RECHARTS) DI ADMIN DASHBOARD */}
      {activeAdminTab !== 'visualisasi-kelulusan' && activeAdminTab !== 'audit-log' && activeAdminTab !== 'survei-mutu-tendik' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Ringkasan Visualisasi Kelulusan & Yudisium (Recharts)
            </span>
            <button
              type="button"
              onClick={() => setShowGraduationChartPanel((prev) => !prev)}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {showGraduationChartPanel ? 'Sembunyikan Grafik' : 'Tampilkan Grafik Kelulusan'}
            </button>
          </div>
          {showGraduationChartPanel && <VisualisasiKelulusanAdminChart />}
        </div>
      )}

      {/* TAB: VISUALISASI KELULUSAN & YUDISIUM (FULL FOCUS) */}
      {activeAdminTab === 'visualisasi-kelulusan' && (
        <div className="animate-fadeIn">
          <VisualisasiKelulusanAdminChart />
        </div>
      )}

      {/* TAB: AUDIT LOG TATA KELOLA SISTEM */}
      {activeAdminTab === 'audit-log' && (
        <div className="animate-fadeIn">
          <AdminAuditLogModule />
        </div>
      )}

      {/* TAB: SURVEI MUTU LAMDIK (TENAGA KEPENDIDIKAN / TENDIK) */}
      {activeAdminTab === 'survei-mutu-tendik' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAdminSurveyInstrument('visi')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                adminSurveyInstrument === 'visi'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Compass className="w-4 h-4" />
              Instrumen 2: Pemahaman Visi Keilmuan Prodi (Tendik)
            </button>
            <button
              type="button"
              onClick={() => setAdminSurveyInstrument('pelayanan')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                adminSurveyInstrument === 'pelayanan'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Instrumen 3: Survei Pelayanan Akademik (Tendik)
            </button>
          </div>

          {adminSurveyInstrument === 'visi' ? (
            <SurveiVisiKeilmuanView mode="fill" defaultStakeholder="Tenaga Kependidikan" />
          ) : (
            <MahasiswaSurveiKepuasanView defaultKelompok="Tendik" />
          )}
        </div>
      )}

      {/* TAB: KELOLA USER & VALIDASI PENDAFTAR */}
      {activeAdminTab === 'kelola-user' && (
        <div className="animate-fadeIn">
          <MasterDataUserSection />
        </div>
      )}

      {/* TAB 1: JADWAL MATA KULIAH */}
      {activeAdminTab === 'jadwal-kuliah' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" /> Pengaturan Jadwal Perkuliahan S2
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alokasi waktu, hari, dosen pengampu, dan ruang kelas perkuliahan reguler.
              </p>
            </div>

            <button
              onClick={handleOpenAddKuliah}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" /> Tambah Jadwal Kuliah
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {jadwalKuliahList.map((item) => {
              const mk = mataKuliahList.find((m) => m.kode === item.mataKuliahKode);
              const dos = dosenList.find((d) => d.id === item.dosenPengampuId);
              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 uppercase">
                        Semester {item.semester} • {item.hari}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                        {mk?.nama || item.mataKuliahKode}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono">[{item.mataKuliahKode}] • {mk?.sks || 3} SKS</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditKuliah(item)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                        title="Edit Jadwal"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Hapus jadwal untuk ${item.mataKuliahKode}?`)) {
                            deleteJadwalKuliah(item.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                        title="Hapus Jadwal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{item.waktuMulai} - {item.waktuSelesai} WITA</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{item.ruang} (Kapasitas: {item.kapasitas} Mhs)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {dos ? `${dos.nama}, ${dos.gelar}` : 'Belum Ditugaskan'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: JADWAL UJIAN TUGAS AKHIR */}
      {activeAdminTab === 'jadwal-ujian' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-600" /> Jadwal Ujian Tugas Akhir (Tesis & Diseminasi)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pengaturan tanggal, jam sidang, ruang ujian, dan tim dewan penguji/pembimbing mahasiswa.
              </p>
            </div>

            <button
              onClick={handleOpenAddUjian}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <PlusCircle className="w-4 h-4" /> Jadwalkan Ujian Baru
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {jadwalUjianList.map((item) => {
              const mhs = mahasiswaList.find((m) => m.id === item.mahasiswaId);
              const penguji1 = dosenList.find((d) => d.id === item.penguji1Id);
              const penguji2 = dosenList.find((d) => d.id === item.penguji2Id);
              const pemb1 = dosenList.find((d) => d.id === item.pembimbing1Id);
              const pemb2 = dosenList.find((d) => d.id === item.pembimbing2Id);

              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                        {item.jenisUjian}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                        {mhs?.nama || 'Mahasiswa Terdaftar'}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono">
                        NIM: {mhs?.nim} • {mhs?.konsentrasi}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.status}
                      </span>
                      <button
                        onClick={() => handleOpenEditUjian(item)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Hapus jadwal ujian untuk ${mhs?.nama}?`)) {
                            deleteJadwalUjian(item.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{item.tanggal} ({item.waktuMulai} - {item.waktuSelesai} WITA)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span>{item.ruang}</span>
                    </div>
                    <div className="text-[11px] bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl space-y-1 mt-2">
                      <p>
                        <strong>Penguji I:</strong> {penguji1 ? `${penguji1.nama}, ${penguji1.gelar}` : '-'}
                      </p>
                      <p>
                        <strong>Penguji II:</strong> {penguji2 ? `${penguji2.nama}, ${penguji2.gelar}` : '-'}
                      </p>
                      <p>
                        <strong>Pembimbing:</strong> {pemb1?.nama || '-'} / {pemb2?.nama || '-'}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: HASIL PENILAIAN TUGAS AKHIR & DISEMINASI (SAVE, PRINT, PDF) */}
      {activeAdminTab === 'hasil-penilaian' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                Hasil Penilaian Tugas Akhir & Diseminasi Publikasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Rekapitulasi resmi berita acara penilaian Seminar Proposal, Seminar Hasil Penelitian, Ujian Tutup, dan Diseminasi Rekognisi Artikel dengan fitur <strong>Simpan (Save)</strong>, <strong>Cetak (Print)</strong>, <strong>Unduh PDF</strong>, serta Rekapitulasi CSV.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportCsvTa}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5"
                title="Ekspor seluruh data penilaian tesis dan rekognisi publikasi ke format Excel / CSV"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Unduh Rekap CSV/Excel</span>
              </button>
            </div>
          </div>

          {/* Feedback Banner Save Notice */}
          {saveNoticeTa && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-3 shadow-md animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <span>{saveNoticeTa}</span>
              </div>
              <button onClick={() => setSaveNoticeTa(null)} className="text-emerald-600 hover:opacity-80">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Filters & Search Toolbar */}
          <div className="flex flex-col sm:flex-row gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            {/* Filter Stage Buttons */}
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => setTaFilterStage('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  taFilterStage === 'all'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Semua ({tesisList.length + rekognisiList.length})
              </button>
              <button
                onClick={() => setTaFilterStage('sempro')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  taFilterStage === 'sempro'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Seminar Proposal
              </button>
              <button
                onClick={() => setTaFilterStage('semhas')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  taFilterStage === 'semhas'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Seminar Hasil
              </button>
              <button
                onClick={() => setTaFilterStage('tutup')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  taFilterStage === 'tutup'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Ujian Tutup / Sidang Tesis
              </button>
              <button
                onClick={() => setTaFilterStage('diseminasi')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  taFilterStage === 'diseminasi'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Diseminasi Rekognisi ({rekognisiList.length})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari berdasarkan nama mahasiswa, NIM, judul tesis, atau artikel..."
                value={searchTa}
                onChange={(e) => setSearchTa(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* LIST JALUR TESIS */}
          {taFilterStage !== 'diseminasi' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-indigo-600" />
                  Jalur Tesis (Seminar Proposal / Seminar Hasil / Ujian Tutup):
                </h3>
                <span className="text-xs text-slate-400">{filteredTesisList.length} Pengajuan Terdata</span>
              </div>

              {filteredTesisList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  Tidak ditemukan hasil penilaian tesis yang sesuai dengan pencarian.
                </div>
              ) : (
                filteredTesisList.map((t) => {
                  const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                  const p1 = dosenList.find((d) => d.id === t.pembimbing1Id);
                  const p2 = dosenList.find((d) => d.id === t.pembimbing2Id);
                  const u1 = dosenList.find((d) => d.id === t.penguji1Id);
                  const u2 = dosenList.find((d) => d.id === t.penguji2Id);

                  return (
                    <div
                      key={t.id}
                      className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 hover:shadow-md transition"
                    >
                      {/* Student & Thesis Header */}
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900 dark:text-white text-base">
                              {mhs?.nama || 'Mahasiswa'}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                              ({mhs?.nim || '-'})
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                              {t.konsentrasi}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 italic">
                            "{t.judulTesis}"
                          </p>
                          <div className="mt-2 text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                            <span>Pembimbing I: <strong>{p1?.nama || '-'}</strong></span>
                            <span>Pembimbing II: <strong>{p2?.nama || '-'}</strong></span>
                            <span>Penguji I: <strong>{u1?.nama || '-'}</strong></span>
                            <span>Penguji II: <strong>{u2?.nama || '-'}</strong></span>
                          </div>
                        </div>

                        <div className="flex md:flex-col items-end justify-between md:justify-start gap-1 shrink-0 text-right">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Nilai Akhir Tesis</span>
                          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                            {t.tahapUjianTutup.nilaiAkhirTesis || t.tahapSemhas.nilaiAkhirSemhas || t.tahapSempro.nilaiAkhirSempro || '-'}
                          </span>
                          <span className="text-[10px] text-emerald-600 font-bold">
                            Huruf: {t.tahapUjianTutup.hurufMutu || (t.tahapSemhas.nilaiAkhirSemhas ? 'A' : 'Proses')}
                          </span>
                        </div>
                      </div>

                      {/* 3 Stages Grid Cards with Save, Print, and PDF buttons */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* 1. SEMINAR PROPOSAL */}
                        <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                          taFilterStage === 'sempro'
                            ? 'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800 ring-2 ring-indigo-500/30'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                        }`}>
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 dark:text-white">1. Seminar Proposal</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                t.tahapSempro.status === 'Lulus'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : t.tahapSempro.status === 'Revisi'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {t.tahapSempro.status}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                              <div className="flex justify-between">
                                <span>Nilai Akhir Sempro:</span>
                                <strong className="text-slate-900 dark:text-white font-mono">{t.tahapSempro.nilaiAkhirSempro || '-'}</strong>
                              </div>
                              <div className="flex justify-between text-slate-500 text-[10px]">
                                <span>R2 Proposal / R6 Presentasi / R8:</span>
                                <span>{t.tahapSempro.skorProposalR2 || '-'} / {t.tahapSempro.skorPresentasiR6 || '-'} / {t.tahapSempro.skorSikapR8 || '-'}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 italic mt-1 line-clamp-2">
                                Catatan: {t.tahapSempro.catatanRevisi || '-'}
                              </p>
                            </div>
                          </div>

                          {/* Action Buttons: Save/Edit, Print, PDF */}
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-1">
                            <button
                              onClick={() => handleOpenEditTaModal(t, 'sempro')}
                              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 shadow-xs transition"
                              title="Edit dan simpan perubahan penilaian seminar proposal"
                            >
                              <Edit2 className="w-3 h-3 text-indigo-600" />
                              <span>Edit / Simpan</span>
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handlePrintTa(t, 'sempro')}
                                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition"
                                title="Cetak Berita Acara & Lembar Penilaian Seminar Proposal"
                              >
                                <Printer className="w-3.5 h-3.5 text-indigo-600" />
                              </button>

                              <button
                                onClick={() => handlePrintTa(t, 'sempro')}
                                className="px-2 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold transition flex items-center gap-1 shadow-xs"
                                title="Unduh atau simpan sebagai format PDF resmi"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 2. SEMINAR HASIL PENELITIAN */}
                        <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                          taFilterStage === 'semhas'
                            ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800 ring-2 ring-blue-500/30'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                        }`}>
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 dark:text-white">2. Seminar Hasil</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                t.tahapSemhas.status === 'Lulus'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : t.tahapSemhas.status === 'Revisi'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {t.tahapSemhas.status}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                              <div className="flex justify-between">
                                <span>Nilai Akhir Semhas:</span>
                                <strong className="text-slate-900 dark:text-white font-mono">{t.tahapSemhas.nilaiAkhirSemhas || '-'}</strong>
                              </div>
                              <div className="flex justify-between text-slate-500 text-[10px]">
                                <span>Uji Turnitin / R6 / R7:</span>
                                <span>{t.tahapSemhas.ujiKemiripanTurnitinPersen || '-'}% / {t.tahapSemhas.skorSubstansiR6 || '-'} / {t.tahapSemhas.skorNaskahR7 || '-'}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 italic mt-1 line-clamp-2">
                                Catatan: {t.tahapSemhas.catatanRevisi || '-'}
                              </p>
                            </div>
                          </div>

                          {/* Action Buttons: Save/Edit, Print, PDF */}
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-1">
                            <button
                              onClick={() => handleOpenEditTaModal(t, 'semhas')}
                              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 shadow-xs transition"
                              title="Edit dan simpan perubahan penilaian seminar hasil penelitian"
                            >
                              <Edit2 className="w-3 h-3 text-blue-600" />
                              <span>Edit / Simpan</span>
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handlePrintTa(t, 'semhas')}
                                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition"
                                title="Cetak Berita Acara & Lembar Penilaian Seminar Hasil"
                              >
                                <Printer className="w-3.5 h-3.5 text-blue-600" />
                              </button>

                              <button
                                onClick={() => handlePrintTa(t, 'semhas')}
                                className="px-2 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold transition flex items-center gap-1 shadow-xs"
                                title="Unduh atau simpan sebagai format PDF resmi"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 3. UJIAN TUTUP / SIDANG TESIS */}
                        <div className={`p-4 rounded-2xl border flex flex-col justify-between ${
                          taFilterStage === 'tutup'
                            ? 'bg-teal-50/60 dark:bg-teal-950/30 border-teal-300 dark:border-teal-800 ring-2 ring-teal-500/30'
                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                        }`}>
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-slate-900 dark:text-white">3. Ujian Tutup (Sidang)</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                t.tahapUjianTutup.status === 'Lulus'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : t.tahapUjianTutup.status === 'Revisi'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {t.tahapUjianTutup.status}
                              </span>
                            </div>

                            <div className="mt-3 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                              <div className="flex justify-between">
                                <span>Nilai Akhir Tesis:</span>
                                <strong className="text-teal-700 dark:text-teal-400 font-mono font-bold">
                                  {t.tahapUjianTutup.nilaiAkhirTesis || '-'} ({t.tahapUjianTutup.hurufMutu || '-'})
                                </strong>
                              </div>
                              <div className="flex justify-between text-slate-500 text-[10px]">
                                <span>Riset / Naskah / Ujian:</span>
                                <span>{t.tahapUjianTutup.skorPelaksanaanRiset || '-'} / {t.tahapUjianTutup.skorNaskahTesis || '-'} / {t.tahapUjianTutup.skorUjianTesis || '-'}</span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-mono truncate mt-0.5">
                                SK: {t.tahapUjianTutup.nomorSkKelulusan || 'Belum Terbit'}
                              </p>
                            </div>
                          </div>

                          {/* Action Buttons: Save/Edit, Print, PDF */}
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-1">
                            <button
                              onClick={() => handleOpenEditTaModal(t, 'tutup')}
                              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-[10px] font-bold flex items-center gap-1 shadow-xs transition"
                              title="Edit dan simpan perubahan penilaian ujian tutup tesis"
                            >
                              <Edit2 className="w-3 h-3 text-teal-600" />
                              <span>Edit / Simpan</span>
                            </button>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handlePrintTa(t, 'tutup')}
                                className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition"
                                title="Cetak Berita Acara & Lembar Penilaian Ujian Tutup Tesis"
                              >
                                <Printer className="w-3.5 h-3.5 text-teal-600" />
                              </button>

                              <button
                                onClick={() => handlePrintTa(t, 'tutup')}
                                className="px-2 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[10px] font-bold transition flex items-center gap-1 shadow-xs"
                                title="Unduh atau simpan sebagai format PDF resmi"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* LIST JALUR REKOGNISI ARTIKEL ILMIAH (DISEMINASI PUBLIKASI) */}
          {(taFilterStage === 'all' || taFilterStage === 'diseminasi') && (
            <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  Jalur Rekognisi Artikel Ilmiah (Diseminasi Publikasi / Ekuivalensi Tesis):
                </h3>
                <span className="text-xs text-slate-400">{filteredRekognisiList.length} Pengajuan Terdata</span>
              </div>

              {filteredRekognisiList.length === 0 ? (
                <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  Tidak ditemukan pengajuan diseminasi artikel ilmiah yang sesuai.
                </div>
              ) : (
                filteredRekognisiList.map((r) => {
                  const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
                  const p1 = dosenList.find((d) => d.id === r.pembimbing1Id);
                  const p2 = dosenList.find((d) => d.id === r.pembimbing2Id);

                  return (
                    <div
                      key={r.id}
                      className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 shadow-sm space-y-4 hover:shadow-md transition"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900 dark:text-white text-base">
                              {mhs?.nama || 'Mahasiswa'}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                              ({mhs?.nim || '-'})
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              {r.indeksJurnal}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 italic">
                            "{r.judulArtikel}"
                          </p>
                          <div className="mt-2 text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                            <span>Jurnal: <strong>{r.namaJurnal}</strong></span>
                            <span>No. LoA: <strong>{r.nomorLoA}</strong></span>
                            <span>Pembimbing I: <strong>{p1?.nama || '-'}</strong></span>
                            <span>Pembimbing II: <strong>{p2?.nama || '-'}</strong></span>
                          </div>
                        </div>

                        <div className="flex md:flex-col items-end justify-between md:justify-start gap-1 shrink-0 text-right">
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ekuivalensi Tesis</span>
                          <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                            {r.nilaiEkuivalensiTesis}
                          </span>
                          <span className="text-[10px] text-amber-700 dark:text-amber-300 font-bold">
                            Mutu: {r.hurufMutuEkuivalensi}
                          </span>
                        </div>
                      </div>

                      {/* Rubrics & Actions Row */}
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
                        <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-3">
                            <span>Status Diseminasi: <strong className="text-amber-700 dark:text-amber-300">{r.statusDiseminasi}</strong></span>
                            <span>SK Ekuivalensi: <strong className="font-mono">{r.nomorSkEkuivalensi || 'Belum Terbit'}</strong></span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Skor Rincian: Substansi ({r.skorSubstansiDiseminasi}) • Kebaruan ({r.skorKontribusiKebaruan}) • Kesesuaian Prodi ({r.skorKesesuaianKonsentrasi})
                          </p>
                          {r.catatanReviewer && (
                            <p className="text-[11px] text-slate-500 italic">
                              Catatan Reviewer: {r.catatanReviewer}
                            </p>
                          )}
                        </div>

                        {/* Save, Print, and PDF Buttons */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenEditTaModal(r, 'diseminasi')}
                            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
                            title="Edit dan simpan perubahan penilaian diseminasi publikasi"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-amber-600" />
                            <span>Edit / Simpan Nilai</span>
                          </button>

                          <button
                            onClick={() => handlePrintTa(r, 'diseminasi')}
                            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5"
                            title="Cetak Berita Acara Diseminasi Publikasi Artikel"
                          >
                            <Printer className="w-3.5 h-3.5 text-amber-600" />
                            <span>Cetak</span>
                          </button>

                          <button
                            onClick={() => handlePrintTa(r, 'diseminasi')}
                            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5"
                            title="Unduh atau simpan dokumen penilaian sebagai format PDF resmi"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Unduh PDF</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KELOLA MAHASISWA & ANGKATAN (TAMBAH, EDIT, HAPUS, FILTER ANGKATAN, CETAK PDF RESMI) */}
      {activeAdminTab === 'kelola-mahasiswa' && (
        <ManajemenAngkatanMahasiswaView allowCohortManagement={true} />
      )}

      {/* TAB 4: KELOLA DOSEN (TAMBAH, EDIT, HAPUS, SINKRONISASI) */}
      {activeAdminTab === 'kelola-dosen' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" /> Manajemen Tenaga Pendidik / Dosen S2 Pendidikan Dasar
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pendaftaran dosen pengampu matakuliah, kepakaran PCK, NIDN, dan penugasan akademik.
              </p>
            </div>

            <button
              onClick={handleOpenAddDosen}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" /> Tambah Dosen Pengampu
            </button>
          </div>

          {/* Search Dosen */}
          <div className="p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Cari berdasarkan nama dosen, NIDN, atau bidang kepakaran..."
                value={searchDosen}
                onChange={(e) => setSearchDosen(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Table / List Dosen */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 font-bold">
                    <th className="p-3.5">NIDN & Nama Dosen</th>
                    <th className="p-3.5">Gelar Akademik</th>
                    <th className="p-3.5">Bidang Keahlian / PCK</th>
                    <th className="p-3.5">Kontak Resmi</th>
                    <th className="p-3.5 text-center">Mata Kuliah Diampu</th>
                    <th className="p-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredDosen.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">
                        Tidak ada dosen yang cocok dengan pencarian.
                      </td>
                    </tr>
                  ) : (
                    filteredDosen.map((d) => {
                      const coursesTaught = mataKuliahList.filter((m) => m.dosenPengampuIds.includes(d.id));
                      return (
                        <tr key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900 dark:text-white">{d.nama}</div>
                            <div className="text-[11px] text-slate-400 font-mono">NIDN: {d.nidn}</div>
                          </td>
                          <td className="p-3.5 font-bold text-indigo-600 dark:text-indigo-400">
                            {d.gelar}
                          </td>
                          <td className="p-3.5 font-medium text-slate-700 dark:text-slate-300">
                            {d.keahlian}
                          </td>
                          <td className="p-3.5 text-[11px] text-slate-600 dark:text-slate-400">
                            <div>{d.email}</div>
                            <div className="text-slate-400">{d.telepon}</div>
                          </td>
                          <td className="p-3.5 text-center">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {coursesTaught.length} Mata Kuliah
                            </span>
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenEditDosen(d)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                                title="Edit Data Dosen"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteDosen(d.id, d.nama)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                                title="Hapus Dosen"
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
        </div>
      )}

      {/* TAB 5: PROFIL ADMIN */}
      {activeAdminTab === 'profil' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm max-w-2xl">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600" /> Profil Administrator & Staf Akademik Prodi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Data identitas pengelola akademik yang berwenang atas tata kelola jadwal, mahasiswa, dan dosen.
          </p>

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap Administrator:
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.nama}
                  onChange={(e) => setProfileForm({ ...profileForm, nama: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  NIP / Nomor Pegawai:
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.nip}
                  onChange={(e) => setProfileForm({ ...profileForm, nip: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Jabatan / Posisi:
                </label>
                <input
                  type="text"
                  value={profileForm.jabatan}
                  onChange={(e) => setProfileForm({ ...profileForm, jabatan: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Resmi:
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Nomor Kontak / WhatsApp:
              </label>
              <input
                type="text"
                value={profileForm.telepon}
                onChange={(e) => setProfileForm({ ...profileForm, telepon: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> Simpan Profil Administrator
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 1: TAMBAH / EDIT MAHASISWA */}
      {isMhsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-indigo-600" />
                {editingMhsId ? 'Edit Data Mahasiswa' : 'Tambah Mahasiswa S2 Baru'}
              </h3>
              <button onClick={() => setIsMhsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMhs} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    NIM Mahasiswa:
                  </label>
                  <input
                    type="text"
                    required
                    value={mhsNim}
                    onChange={(e) => setMhsNim(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Angkatan Masuk:
                  </label>
                  <input
                    type="text"
                    required
                    list="angkatan-suggestions"
                    value={mhsAngkatan}
                    onChange={(e) => setMhsAngkatan(e.target.value)}
                    placeholder="Contoh: 2025/2026"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                  <datalist id="angkatan-suggestions">
                    {angkatanList.map((a) => (
                      <option key={a.tahun} value={a.tahun}>
                        {a.tahun} - {a.label || 'Aktif'}
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap Mahasiswa:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Andi Muhammad Fauzan, S.Pd."
                  value={mhsNama}
                  onChange={(e) => setMhsNama(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Semester Aktif:
                  </label>
                  <select
                    value={mhsSemester}
                    onChange={(e) => setMhsSemester(Number(e.target.value) as any)}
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
                    value={mhsStatus}
                    onChange={(e) => setMhsStatus(e.target.value as any)}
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
                  value={mhsKonsentrasi}
                  onChange={(e) => setMhsKonsentrasi(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                  <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                  <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
                  <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
                  <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Email Mahasiswa:
                </label>
                <input
                  type="email"
                  placeholder="mhs@student.unimen.ac.id"
                  value={mhsEmail}
                  onChange={(e) => setMhsEmail(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pembimbing Utama (I):
                  </label>
                  <select
                    value={mhsPembimbing1Id}
                    onChange={(e) => setMhsPembimbing1Id(e.target.value)}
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
                    Pembimbing Pendamping (II):
                  </label>
                  <select
                    value={mhsPembimbing2Id}
                    onChange={(e) => setMhsPembimbing2Id(e.target.value)}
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

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsMhsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
                >
                  Simpan Data Mahasiswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: TAMBAH / EDIT DOSEN */}
      {isDosenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                {editingDosenId ? 'Edit Data Dosen Pengampu' : 'Tambah Dosen Pengampu Baru'}
              </h3>
              <button onClick={() => setIsDosenModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDosen} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    NIDN Dosen:
                  </label>
                  <input
                    type="text"
                    required
                    value={dosenNidn}
                    onChange={(e) => setDosenNidn(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Gelar Akademik:
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="M.Pd. / Dr. / Prof."
                    value={dosenGelar}
                    onChange={(e) => setDosenGelar(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Lengkap (tanpa gelar):
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Dr. H. Muh. Syahrir"
                  value={dosenNama}
                  onChange={(e) => setDosenNama(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Bidang Keahlian / PCK:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Misal: Pedagogical Content Knowledge IPA SD"
                  value={dosenKeahlian}
                  onChange={(e) => setDosenKeahlian(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Email Dosen:
                  </label>
                  <input
                    type="email"
                    placeholder="dosen@unimen.ac.id"
                    value={dosenEmail}
                    onChange={(e) => setDosenEmail(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nomor WhatsApp:
                  </label>
                  <input
                    type="text"
                    value={dosenTelepon}
                    onChange={(e) => setDosenTelepon(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDosenModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
                >
                  Simpan Data Dosen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: TAMBAH / EDIT JADWAL KULIAH */}
      {isKuliahModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" />
              {editingKuliahId ? 'Edit Jadwal Kuliah' : 'Tambah Jadwal Kuliah Baru'}
            </h3>

            <form onSubmit={handleSaveKuliah} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pilih Mata Kuliah:
                </label>
                <select
                  value={mkKode}
                  onChange={(e) => setMkKode(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  {mataKuliahList.map((m) => (
                    <option key={m.kode} value={m.kode}>
                      [{m.kode}] {m.nama} ({m.sks} SKS - Smt {m.semester})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Hari:
                  </label>
                  <select
                    value={hari}
                    onChange={(e) => setHari(e.target.value as any)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="Senin">Senin</option>
                    <option value="Selasa">Selasa</option>
                    <option value="Rabu">Rabu</option>
                    <option value="Kamis">Kamis</option>
                    <option value="Jumat">Jumat</option>
                    <option value="Sabtu">Sabtu</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Semester:
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(Number(e.target.value) as any)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value={1}>Semester 1</option>
                    <option value={2}>Semester 2</option>
                    <option value={3}>Semester 3</option>
                    <option value={4}>Semester 4</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jam Mulai:
                  </label>
                  <input
                    type="time"
                    required
                    value={jamMulai}
                    onChange={(e) => setJamMulai(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jam Selesai:
                  </label>
                  <input
                    type="time"
                    required
                    value={jamSelesai}
                    onChange={(e) => setJamSelesai(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Ruang Kelas:
                  </label>
                  <input
                    type="text"
                    required
                    value={ruang}
                    onChange={(e) => setRuang(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Kapasitas Mahasiswa:
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={kapasitas}
                    onChange={(e) => setKapasitas(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Dosen Pengampu Utama:
                </label>
                <select
                  value={dosenPengampuId}
                  onChange={(e) => setDosenPengampuId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  {dosenList.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.nama}, {d.gelar} ({d.keahlian})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsKuliahModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
                >
                  Simpan Jadwal Kuliah
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: TAMBAH / EDIT JADWAL UJIAN */}
      {isUjianModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" />
              {editingUjianId ? 'Edit Jadwal Ujian Tugas Akhir' : 'Jadwalkan Ujian Tugas Akhir'}
            </h3>

            <form onSubmit={handleSaveUjian} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Jenis Ujian Tugas Akhir:
                </label>
                <select
                  value={jenisUjian}
                  onChange={(e) => setJenisUjian(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Seminar Proposal Tesis">Seminar Proposal Tesis</option>
                  <option value="Seminar Hasil Penelitian">Seminar Hasil Penelitian</option>
                  <option value="Ujian Tutup (Sidang Tesis)">Ujian Tutup (Sidang Tesis)</option>
                  <option value="Diseminasi Rekognisi Publikasi">Diseminasi Rekognisi Publikasi</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Mahasiswa Teruji:
                </label>
                <select
                  value={ujianMhsId}
                  onChange={(e) => setUjianMhsId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  {mahasiswaList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama} ({m.nim}) - {m.konsentrasi}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tanggal:
                  </label>
                  <input
                    type="date"
                    required
                    value={ujianTanggal}
                    onChange={(e) => setUjianTanggal(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jam Mulai:
                  </label>
                  <input
                    type="time"
                    required
                    value={ujianJamMulai}
                    onChange={(e) => setUjianJamMulai(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jam Selesai:
                  </label>
                  <input
                    type="time"
                    required
                    value={ujianJamSelesai}
                    onChange={(e) => setUjianJamSelesai(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Ruang Sidang / Auditorium:
                </label>
                <input
                  type="text"
                  required
                  value={ujianRuang}
                  onChange={(e) => setUjianRuang(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Penguji I:
                  </label>
                  <select
                    value={ujianPenguji1}
                    onChange={(e) => setUjianPenguji1(e.target.value)}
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
                    Penguji II:
                  </label>
                  <select
                    value={ujianPenguji2}
                    onChange={(e) => setUjianPenguji2(e.target.value)}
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
                  Status Pelaksanaan:
                </label>
                <select
                  value={ujianStatus}
                  onChange={(e) => setUjianStatus(e.target.value as any)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Dijadwalkan">Dijadwalkan</option>
                  <option value="Berlangsung">Sedang Berlangsung</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Dibatalkan">Dibatalkan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keterangan / Catatan Sidang:
                </label>
                <input
                  type="text"
                  value={ujianKet}
                  onChange={(e) => setUjianKet(e.target.value)}
                  placeholder="Misal: Ujian tertutup khusus panitia..."
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUjianModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow"
                >
                  Simpan Jadwal Ujian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT & SIMPAN HASIL PENILAIAN TUGAS AKHIR / DISEMINASI */}
      {isTaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-600" />
                  Edit & Simpan Hasil Penilaian
                </h3>
                <p className="text-xs text-slate-500">
                  Tahap: <strong className="text-indigo-600 dark:text-indigo-400 uppercase">{editingTaType}</strong>
                </p>
              </div>
              <button
                onClick={() => setIsTaModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTaModal} className="mt-4 space-y-4">
              {/* Score Component 1 */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {editingTaType === 'sempro'
                    ? '1. Skor Proposal & Kajian Teori (Rubrik R2):'
                    : editingTaType === 'semhas'
                    ? '1. Skor Substansi Hasil Riset & Pembahasan (Rubrik R6):'
                    : editingTaType === 'tutup'
                    ? '1. Skor Pelaksanaan & Kontribusi Riset (20%):'
                    : '1. Skor Substansi & Metodologi Diseminasi:'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={inputTaSkor1}
                  onChange={(e) => setInputTaSkor1(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </div>

              {/* Score Component 2 */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {editingTaType === 'sempro'
                    ? '2. Skor Presentasi & Metodologi (Rubrik R6):'
                    : editingTaType === 'semhas'
                    ? '2. Skor Format Naskah Tesis & Draf Jurnal (Rubrik R7):'
                    : editingTaType === 'tutup'
                    ? '2. Skor Kualitas Naskah Tesis Komprehensif (50%):'
                    : '2. Skor Kontribusi Kebaruan (Novelty):'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={inputTaSkor2}
                  onChange={(e) => setInputTaSkor2(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </div>

              {/* Score Component 3 */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {editingTaType === 'sempro'
                    ? '3. Skor Sikap Ilmiah & Etika Riset (Rubrik R8):'
                    : editingTaType === 'semhas'
                    ? '3. Uji Kemiripan Turnitin (% Similiarity, batas maks 20%):'
                    : editingTaType === 'tutup'
                    ? '3. Skor Ujian Lisan & Pertanggungjawaban Sidang (30%):'
                    : '3. Skor Kesesuaian Bidang Studi S2 Pendas:'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={inputTaSkor3}
                  onChange={(e) => setInputTaSkor3(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                />
              </div>

              {/* Nilai Akhir / Ekuivalensi Tesis */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nilai Akhir (Skala 0 - 100):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    required
                    value={inputTaFinalScore}
                    onChange={(e) => setInputTaFinalScore(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400"
                  />
                </div>

                {(editingTaType === 'tutup' || isEditingTaRekognisi) ? (
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Huruf Mutu:
                    </label>
                    <select
                      value={inputTaHurufMutu}
                      onChange={(e) => setInputTaHurufMutu(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-indigo-700 dark:text-indigo-300"
                    >
                      <option value="A">A (Sangat Memuaskan, minimal 85)</option>
                      <option value="B+">B+ (Memuaskan, 80 - 84.9)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Predikat Sementara:
                    </label>
                    <input
                      type="text"
                      disabled
                      value={inputTaFinalScore >= 85 ? 'Sangat Baik (A)' : 'Baik (B+)'}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs text-slate-500 font-bold"
                    />
                  </div>
                )}
              </div>

              {/* Status Kelulusan */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Kelulusan Dewan Penguji:
                </label>
                <select
                  value={inputTaStatusLulus}
                  onChange={(e) => setInputTaStatusLulus(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Lulus">Lulus / Disetujui</option>
                  <option value="Revisi">Lulus dengan Revisi</option>
                  <option value="Mengulang">Perlu Perbaikan / Ujian Ulang</option>
                  {isEditingTaRekognisi && (
                    <option value="Disahkan Direktur Pascasarjana">Disahkan Direktur Pascasarjana</option>
                  )}
                </select>
              </div>

              {/* SK Number for Tutup or Rekognisi */}
              {(editingTaType === 'tutup' || isEditingTaRekognisi) && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nomor SK Kelulusan / SK Ekuivalensi:
                  </label>
                  <input
                    type="text"
                    value={inputTaSkNumber}
                    onChange={(e) => setInputTaSkNumber(e.target.value)}
                    placeholder="Misal: SK-LULUS/DIR-PASCA/2026/041"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold"
                  />
                </div>
              )}

              {/* Notes / Catatan Revisi */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan & Rekomendasi Dewan Penguji:
                </label>
                <textarea
                  rows={3}
                  value={inputTaCatatan}
                  onChange={(e) => setInputTaCatatan(e.target.value)}
                  placeholder="Catatan perbaikan naskah, masukan metodologi, atau pertimbangan dewan penguji..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsTaModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Hasil Penilaian</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Konfirmasi Aktivasi Massal Akun Pendaftar */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Konfirmasi Aktivasi Massal Akun
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pendingCount} akun pendaftar akan diaktifkan secara serentak
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowBulkModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/80 text-xs space-y-2">
              <p className="font-bold text-slate-800 dark:text-slate-200">
                Daftar Pendaftar yang Akan Diaktifkan ({pendingCount}):
              </p>
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-700/60 pr-1">
                {pendingAccounts.map((acc) => (
                  <div key={acc.id} className="py-1.5 flex items-center justify-between text-[11px]">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{acc.nama}</span>
                      <span className="text-slate-400 ml-1.5 font-mono">({acc.username})</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 uppercase font-semibold text-[10px]">
                      {acc.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Catatan Berita Acara Validasi Massal:
              </label>
              <textarea
                rows={2}
                value={bulkNote}
                onChange={(e) => setBulkNote(e.target.value)}
                placeholder="Contoh: Disetujui dan divalidasi resmi oleh Admin Akademik..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleBulkActivate}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-700/30 transition flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                <span>Konfirmasi & Aktifkan Semua</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
