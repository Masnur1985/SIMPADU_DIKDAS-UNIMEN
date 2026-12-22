import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { DefenseSlot, Dosen, Mahasiswa, JalurTesisData } from '../types';
import {
  findBestExaminersForThesis,
  ExaminerRecommendation,
  ExaminerCandidateScore
} from '../utils/examinerAssignment';
import {
  printJadwalSidangTesisPdf,
  exportJadwalSidangTesisExcel
} from '../utils/export';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Award,
  Sparkles,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertTriangle,
  Search,
  Filter,
  Printer,
  FileSpreadsheet,
  CalendarCheck,
  Video,
  X,
  ChevronRight,
  BookOpen,
  Info,
  Layers,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Zap,
  LayoutGrid,
  List
} from 'lucide-react';

export const SidangTesisSchedulingView: React.FC = () => {
  const {
    defenseSlotList,
    addDefenseSlot,
    updateDefenseSlot,
    deleteDefenseSlot,
    batchGenerateDefenseSlots,
    bookDefenseSlot,
    cancelDefenseSlotBooking,
    tesisList,
    mahasiswaList,
    dosenList,
    userRole,
  } = useApp();

  // View state & filters
  const [activeTab, setActiveTab] = useState<'semua' | 'tersedia' | 'terjadwal' | 'selesai' | 'kandidat'>('semua');
  const [viewLayout, setViewLayout] = useState<'cards' | 'table'>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [ruangFilter, setRuangFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  // Modals state
  const [isAddSlotModalOpen, setIsAddSlotModalOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedSlotForBooking, setSelectedSlotForBooking] = useState<DefenseSlot | null>(null);
  const [selectedSlotForDetail, setSelectedSlotForDetail] = useState<DefenseSlot | null>(null);

  // Add single slot form state
  const [slotDate, setSlotDate] = useState<string>(
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [slotSession, setSlotSession] = useState<string>('Sesi 1 (08:30 - 10:30 WITA)');
  const [slotWaktuMulai, setSlotWaktuMulai] = useState<string>('08:30');
  const [slotWaktuSelesai, setSlotWaktuSelesai] = useState<string>('10:30');
  const [slotRuang, setSlotRuang] = useState<string>('Ruang Sidang Pascasarjana Utama');
  const [slotMode, setSlotMode] = useState<DefenseSlot['mode']>('Luring (Tatap Muka)');
  const [slotZoomLink, setSlotZoomLink] = useState<string>('https://zoom.us/j/unimen-pasca-sidang');
  const [slotKeterangan, setSlotKeterangan] = useState<string>('');

  // Batch generate form state
  const [batchDates, setBatchDates] = useState<string[]>([
    new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    new Date(Date.now() + 86400000 * 4).toISOString().split('T')[0]
  ]);
  const [batchRoom, setBatchRoom] = useState<string>('Ruang Sidang Pascasarjana Utama');
  const [batchMode, setBatchMode] = useState<DefenseSlot['mode']>('Luring (Tatap Muka)');

  // Booking modal form state
  const [selectedMahasiswaId, setSelectedMahasiswaId] = useState<string>('');
  const [bookingSlotId, setBookingSlotId] = useState<string>('');
  const [selectedPenguji1Id, setSelectedPenguji1Id] = useState<string>('');
  const [selectedPenguji2Id, setSelectedPenguji2Id] = useState<string>('');
  const [bookingCatatan, setBookingCatatan] = useState<string>('');
  const [customReason, setCustomReason] = useState<string>('');

  // Notification toast
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 4500);
  };

  // Preset sessions for fast selection
  const SESSION_PRESETS = [
    { label: 'Sesi 1 (Pagi A)', mulai: '08:30', selesai: '10:30', sesi: 'Sesi 1 (08:30 - 10:30 WITA)' },
    { label: 'Sesi 2 (Pagi B)', mulai: '10:30', selesai: '12:30', sesi: 'Sesi 2 (10:30 - 12:30 WITA)' },
    { label: 'Sesi 3 (Siang)', mulai: '13:30', selesai: '15:30', sesi: 'Sesi 3 (13:30 - 15:30 WITA)' },
    { label: 'Sesi 4 (Sore)', mulai: '15:30', selesai: '17:30', sesi: 'Sesi 4 (15:30 - 17:30 WITA)' },
  ];

  // Candidates who are eligible for thesis defense
  const eligibleCandidates = useMemo(() => {
    return mahasiswaList.filter((m) => {
      const tesis = tesisList.find((t) => t.mahasiswaId === m.id);
      if (!tesis) return false;
      // Ready if semhas passed, turnitin ok, or stage 3 active
      const isSemhasPassed = tesis.tahapSemhas?.status === 'Lulus';
      const turnitinVal = tesis.turnitinSimilarity ?? tesis.tahapSemhas?.ujiKemiripanTurnitinPersen ?? 14;
      const isTurnitinValid = turnitinVal <= 25;
      const isSiapSidang = tesis.statusTahap === 'siap-sidang' || tesis.statusTahap === 'lulus-semhas' || tesis.tahapUjianTutup;
      return (isSemhasPassed || isSiapSidang || m.semester >= 4) && isTurnitinValid;
    });
  }, [mahasiswaList, tesisList]);

  // Derived slot statistics
  const stats = useMemo(() => {
    const total = defenseSlotList.length;
    const available = defenseSlotList.filter((s) => s.status === 'Tersedia').length;
    const scheduled = defenseSlotList.filter((s) => s.status === 'Terjadwal' || s.status === 'Berlangsung').length;
    const completed = defenseSlotList.filter((s) => s.status === 'Selesai').length;
    const avgScore = defenseSlotList
      .filter((s) => s.skorKecocokanPenguji)
      .reduce((acc, curr, _, arr) => acc + (curr.skorKecocokanPenguji || 0) / arr.length, 0);

    return {
      total,
      available,
      scheduled,
      completed,
      avgScore: Math.round(avgScore) || 92,
      eligibleCount: eligibleCandidates.length
    };
  }, [defenseSlotList, eligibleCandidates]);

  // Unique dates in defense slots for filter
  const uniqueDates = useMemo(() => {
    const setDates = new Set(defenseSlotList.map((s) => s.tanggal));
    return Array.from(setDates).sort();
  }, [defenseSlotList]);

  // Filtered defense slots
  const filteredSlots = useMemo(() => {
    return defenseSlotList.filter((slot) => {
      // Tab filter
      if (activeTab === 'tersedia' && slot.status !== 'Tersedia') return false;
      if (activeTab === 'terjadwal' && slot.status !== 'Terjadwal' && slot.status !== 'Berlangsung') return false;
      if (activeTab === 'selesai' && slot.status !== 'Selesai') return false;

      // Dropdown filters
      if (ruangFilter !== 'all' && slot.ruang !== ruangFilter) return false;
      if (modeFilter !== 'all' && slot.mode !== modeFilter) return false;
      if (dateFilter !== 'all' && slot.tanggal !== dateFilter) return false;

      // Text query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
        const tesis = tesisList.find((t) => t.id === slot.tesisId || t.mahasiswaId === slot.mahasiswaId);
        const p1 = dosenList.find((d) => d.id === slot.penguji1Id);
        const p2 = dosenList.find((d) => d.id === slot.penguji2Id);

        const matchMhs = mhs && (mhs.nama.toLowerCase().includes(q) || mhs.nim.includes(q));
        const matchTitle = tesis && tesis.judulTesis.toLowerCase().includes(q);
        const matchP1 = p1 && p1.nama.toLowerCase().includes(q);
        const matchP2 = p2 && p2.nama.toLowerCase().includes(q);
        const matchRuang = slot.ruang.toLowerCase().includes(q);
        const matchTanggal = slot.tanggal.includes(q);

        if (!matchMhs && !matchTitle && !matchP1 && !matchP2 && !matchRuang && !matchTanggal) {
          return false;
        }
      }

      return true;
    });
  }, [defenseSlotList, activeTab, ruangFilter, modeFilter, dateFilter, searchQuery, mahasiswaList, tesisList, dosenList]);

  // Selected student & thesis for booking modal
  const currentBookingStudent = useMemo(() => {
    return mahasiswaList.find((m) => m.id === selectedMahasiswaId);
  }, [mahasiswaList, selectedMahasiswaId]);

  const currentBookingThesis = useMemo(() => {
    if (!selectedMahasiswaId) return null;
    return tesisList.find((t) => t.mahasiswaId === selectedMahasiswaId);
  }, [tesisList, selectedMahasiswaId]);

  const currentBookingSlot = useMemo(() => {
    return defenseSlotList.find((s) => s.id === bookingSlotId);
  }, [defenseSlotList, bookingSlotId]);

  // Automatic examiner recommendations calculation
  const examinerRecommendation: ExaminerRecommendation | null = useMemo(() => {
    if (!currentBookingThesis || !currentBookingStudent) return null;

    return findBestExaminersForThesis(
      currentBookingThesis,
      currentBookingStudent,
      dosenList,
      defenseSlotList,
      currentBookingSlot?.tanggal,
      currentBookingSlot?.waktuMulai,
      currentBookingSlot?.waktuSelesai,
      currentBookingSlot?.id
    );
  }, [currentBookingThesis, currentBookingStudent, dosenList, defenseSlotList, currentBookingSlot]);

  // Open booking modal for specific slot
  const handleOpenBooking = (slot?: DefenseSlot, candidate?: Mahasiswa) => {
    if (slot) {
      setSelectedSlotForBooking(slot);
      setBookingSlotId(slot.id);
    } else {
      const firstAvailable = defenseSlotList.find((s) => s.status === 'Tersedia');
      setSelectedSlotForBooking(firstAvailable || null);
      setBookingSlotId(firstAvailable?.id || '');
    }

    if (candidate) {
      setSelectedMahasiswaId(candidate.id);
    } else {
      setSelectedMahasiswaId(eligibleCandidates[0]?.id || '');
    }

    setIsBookingModalOpen(true);
  };

  // Automatically sync recommendation into selection when recommendation is calculated
  const applyAutomaticRecommendation = (rec: ExaminerRecommendation) => {
    setSelectedPenguji1Id(rec.penguji1.id);
    setSelectedPenguji2Id(rec.penguji2.id);
    setCustomReason(
      `Ketua Penguji: ${rec.alasanPenguji1} | Sekretaris Penguji: ${rec.alasanPenguji2}`
    );
    showToast(`Rekomendasi Dewan Penguji cerdas berhasil diterapkan (Skor Kesesuaian: ${rec.skorKecocokan}%)`);
  };

  // Handle save booking
  const handleConfirmBooking = () => {
    if (!bookingSlotId || !selectedMahasiswaId || !selectedPenguji1Id || !selectedPenguji2Id) {
      alert('Harap pilih Slot Sidang, Mahasiswa Kandidat, Ketua Penguji, dan Sekretaris Penguji.');
      return;
    }

    if (selectedPenguji1Id === selectedPenguji2Id) {
      alert('Ketua Penguji (Penguji 1) dan Sekretaris Penguji (Penguji 2) tidak boleh orang yang sama.');
      return;
    }

    const tesis = tesisList.find((t) => t.mahasiswaId === selectedMahasiswaId);
    if (!tesis) {
      alert('Data pendaftaran tesis mahasiswa tidak ditemukan.');
      return;
    }

    // Verify supervisor restriction
    if (
      selectedPenguji1Id === tesis.pembimbing1Id ||
      selectedPenguji1Id === tesis.pembimbing2Id ||
      selectedPenguji2Id === tesis.pembimbing1Id ||
      selectedPenguji2Id === tesis.pembimbing2Id
    ) {
      const confirmOverride = window.confirm(
        'PERINGATAN AKADEMIK: Salah satu penguji yang dipilih berstatus sebagai Dosen Pembimbing mahasiswa ini. Standar Pascasarjana mewajibkan penguji independen dari luar pembimbing. Apakah Anda tetap ingin menetapkannya?'
      );
      if (!confirmOverride) return;
    }

    const calculatedScore = examinerRecommendation ? examinerRecommendation.skorKecocokan : 90;
    const finalReason = customReason ||
      (examinerRecommendation
        ? `Penguji 1: ${examinerRecommendation.alasanPenguji1}; Penguji 2: ${examinerRecommendation.alasanPenguji2}`
        : 'Penugasan dewan penguji oleh Ketua Program Studi Pascasarjana.');

    bookDefenseSlot(bookingSlotId, {
      mahasiswaId: selectedMahasiswaId,
      tesisId: tesis.id,
      penguji1Id: selectedPenguji1Id,
      penguji2Id: selectedPenguji2Id,
      pembimbing1Id: tesis.pembimbing1Id,
      pembimbing2Id: tesis.pembimbing2Id,
      keterangan: bookingCatatan || `Sidang Capstone Tesis Magister ${currentBookingStudent?.nama}`,
      alasanPenugasanPenguji: finalReason,
      skorKecocokan: calculatedScore
    });

    setIsBookingModalOpen(false);
    showToast(`Sidang Tesis ${currentBookingStudent?.nama} berhasil dijadwalkan secara resmi!`);
  };

  // Handle create single slot
  const handleCreateSingleSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotDate || !slotWaktuMulai || !slotWaktuSelesai || !slotRuang) {
      alert('Lengkapi seluruh field data slot sidang.');
      return;
    }

    addDefenseSlot({
      tanggal: slotDate,
      sesi: slotSession,
      waktuMulai: slotWaktuMulai,
      waktuSelesai: slotWaktuSelesai,
      ruang: slotRuang,
      mode: slotMode,
      zoomLink: slotMode !== 'Luring (Tatap Muka)' ? slotZoomLink : undefined,
      status: 'Tersedia',
      jenisSidang: 'Ujian Tutup (Sidang Tesis)',
      keterangan: slotKeterangan || 'Slot sidang tesis pascasarjana siap pakai.'
    });

    setIsAddSlotModalOpen(false);
    showToast(`Slot sidang baru pada ${slotDate} (${slotWaktuMulai} WITA) berhasil dibuat.`);
  };

  // Handle batch generate
  const handleBatchGenerate = () => {
    if (batchDates.length === 0) {
      alert('Pilih minimal satu tanggal pelaksanaan sidang.');
      return;
    }

    batchGenerateDefenseSlots(batchDates, batchRoom, batchMode);
    setIsBatchModalOpen(false);
    showToast(`Berhasil membuat slot sidang serentak untuk ${batchDates.length} hari kerja!`);
  };

  // Handle cancel booking
  const handleCancelBooking = (slot: DefenseSlot) => {
    const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
    if (window.confirm(`Batalkan reservasi sidang untuk ${mhs?.nama || 'mahasiswa'} pada ${slot.tanggal}? Slot akan dikembalikan ke status Tersedia.`)) {
      cancelDefenseSlotBooking(slot.id);
      showToast('Jadwal sidang berhasil dibatalkan dan slot kembali terbuka.');
    }
  };

  // Handle delete slot
  const handleDeleteSlot = (slot: DefenseSlot) => {
    if (slot.status === 'Terjadwal') {
      alert('Slot ini sedang digunakan oleh mahasiswa terjadwal. Batalkan reservasi terlebih dahulu sebelum menghapus slot.');
      return;
    }
    if (window.confirm(`Hapus permanen slot sidang pada ${slot.tanggal} (${slot.sesi})?`)) {
      deleteDefenseSlot(slot.id);
      showToast('Slot sidang berhasil dihapus.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-emerald-500/40 flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="ml-auto text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Modul Manajemen Penjadwalan Sidang Tesis (MKPKP014619)</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Penjadwalan Sidang & Penetapan Dewan Penguji Cerdas
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
              Kelola slot waktu ruang ujian pascasarjana, tetapkan kandidat mahasiswa, dan manfaatkan algoritma pencocokan cerdas yang otomatis menganalisis keahlian dosen, topik tesis, keadilan beban kerja, serta pencegahan bentrok waktu.
            </p>
          </div>

          {/* Quick Action Header Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleOpenBooking()}
              className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition flex items-center gap-2 shadow-lg hover:shadow-emerald-500/25 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-slate-950" />
              <span>Jadwalkan Sidang (AI Matching)</span>
            </button>

            <button
              onClick={() => setIsAddSlotModalOpen(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-300" />
              <span>Tambah Slot</span>
            </button>

            <button
              onClick={() => setIsBatchModalOpen(true)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
            >
              <Layers className="w-4 h-4 text-teal-300" />
              <span>Batch Generate</span>
            </button>

            <button
              onClick={() => printJadwalSidangTesisPdf(defenseSlotList, mahasiswaList, dosenList, tesisList)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
              title="Cetak Surat Keputusan Jadwal & Dewan Penguji Sidang Tesis Pascasarjana (PDF)"
            >
              <Printer className="w-4 h-4 text-emerald-300" />
              <span>Cetak SK Jadwal (PDF)</span>
            </button>

            <button
              onClick={() => exportJadwalSidangTesisExcel(defenseSlotList, mahasiswaList, dosenList, tesisList)}
              className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 backdrop-blur-md cursor-pointer"
              title="Ekspor Jadwal Sidang Tesis ke Excel / CSV"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
              <span>Ekspor Excel (.CSV)</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Total Slot Sidang</span>
            <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stats.total}</div>
            <span className="text-[10px] text-slate-400">Di 2 Ruang Sidang Utama</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Slot Tersedia</span>
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{stats.available}</div>
            <span className="text-[10px] text-emerald-600 font-medium">Siap dibooking</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Sidang Terjadwal</span>
            <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{stats.scheduled}</div>
            <span className="text-[10px] text-blue-600 font-medium">Dewan Penguji Sah</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Mahasiswa Siap Sidang</span>
            <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{stats.eligibleCount}</div>
            <span className="text-[10px] text-amber-600 font-medium">Lulus Semhas & Turnitin</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>

        <div className="col-span-2 lg:col-span-1 p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">Kecocokan Penguji</span>
            <div className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">{stats.avgScore}%</div>
            <span className="text-[10px] text-purple-600 font-medium">Sesuai Kepakaran & OBE</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Filter & Navigation Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Subtabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            <button
              onClick={() => setActiveTab('semua')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'semua'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua Slot ({defenseSlotList.length})
            </button>
            <button
              onClick={() => setActiveTab('tersedia')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'tersedia'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Slot Tersedia ({stats.available})
            </button>
            <button
              onClick={() => setActiveTab('terjadwal')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'terjadwal'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sidang Terjadwal ({stats.scheduled})
            </button>
            <button
              onClick={() => setActiveTab('selesai')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'selesai'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Riwayat Selesai ({stats.completed})
            </button>
            <button
              onClick={() => setActiveTab('kandidat')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeTab === 'kandidat'
                  ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kandidat Siap Sidang ({stats.eligibleCount})
            </button>
          </div>

          {/* View toggle (Cards vs Table) */}
          <div className="flex items-center gap-1 border border-slate-200 dark:border-slate-800 rounded-xl p-1 bg-slate-50 dark:bg-slate-800/50 shrink-0">
            <button
              onClick={() => setViewLayout('cards')}
              className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewLayout === 'cards'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Tampilan Kartu Visual"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewLayout('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                viewLayout === 'table'
                  ? 'bg-white dark:bg-slate-700 text-emerald-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
              title="Tampilan Tabel Rinci"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter controls */}
        {activeTab !== 'kandidat' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari mahasiswa, NIM, judul, atau penguji..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-white"
              />
            </div>

            {/* Ruangan */}
            <select
              value={ruangFilter}
              onChange={(e) => setRuangFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Ruang Sidang</option>
              <option value="Ruang Sidang Pascasarjana Utama">Ruang Sidang Utama Pascasarjana</option>
              <option value="Ruang Sidang Pascasarjana 202">Ruang Sidang Pascasarjana 202</option>
              <option value="Auditorium Pascasarjana">Auditorium Pascasarjana</option>
            </select>

            {/* Mode */}
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Mode Ujian</option>
              <option value="Luring (Tatap Muka)">Luring (Tatap Muka)</option>
              <option value="Hybrid (Tatap Muka & Zoom)">Hybrid (Tatap Muka & Zoom)</option>
              <option value="Daring Penuh">Daring Penuh (Zoom)</option>
            </select>

            {/* Tanggal */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              <option value="all">Semua Tanggal Sidang</option>
              {uniqueDates.map((d) => (
                <option key={d} value={d}>
                  {new Date(d).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* CONTENT VIEW 1: KANDIDAT MAHASISWA SIAP SIDANG */}
      {activeTab === 'kandidat' ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>Daftar Mahasiswa Magister Siap Sidang Tesis (MKPKP014619):</strong>
              <p className="mt-0.5">
                Kandidat di bawah telah menuntaskan Seminar Hasil Penelitian, memenuhi syarat kemiripan Turnitin (&lt;25%), dan naskah bab 1–5 disetujui Pembimbing. Klik tombol <strong>"Jadwalkan Sidang & Cari Penguji"</strong> untuk merekomendasikan tim penguji secara otomatis berbasis keahlian.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eligibleCandidates.map((mhs) => {
              const tesis = tesisList.find((t) => t.mahasiswaId === mhs.id);
              const p1 = dosenList.find((d) => d.id === mhs.pembimbing1Id || d.id === tesis?.pembimbing1Id);
              const p2 = dosenList.find((d) => d.id === mhs.pembimbing2Id || d.id === tesis?.pembimbing2Id);
              const alreadyScheduledSlot = defenseSlotList.find(
                (s) => s.mahasiswaId === mhs.id && (s.status === 'Terjadwal' || s.status === 'Berlangsung')
              );

              return (
                <div
                  key={mhs.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-emerald-300 dark:hover:border-emerald-700 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-500">{mhs.nim}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            Semester {mhs.semester}
                          </span>
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white text-base mt-1">
                          {mhs.nama}
                        </h3>
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 mt-1">
                          {tesis?.konsentrasi || mhs.konsentrasi}
                        </span>
                      </div>

                      {alreadyScheduledSlot ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 shrink-0">
                          Sudah Terjadwal ({alreadyScheduledSlot.tanggal})
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 shrink-0">
                          Menunggu Jadwal
                        </span>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Judul Tesis:</span>
                      <p className="font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                        {tesis?.judulTesis || 'Pengembangan Media & Inovasi Pembelajaran Sekolah Dasar.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="font-semibold text-slate-500 block">Pembimbing 1:</span>
                        <span>{p1 ? `${p1.nama}, ${p1.gelar}` : '-'}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500 block">Pembimbing 2:</span>
                        <span>{p2 ? `${p2.nama}, ${p2.gelar}` : '-'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Turnitin:</span>
                        <strong className="text-emerald-600 font-mono">
                          {tesis?.turnitinSimilarity ?? tesis?.tahapSemhas?.ujiKemiripanTurnitinPersen ?? 14}% (Aman)
                        </strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Status Semhas:</span>
                        <strong className="text-slate-800 dark:text-slate-200">
                          {tesis?.tahapSemhas?.status === 'Lulus' ? 'Lulus Seminar Hasil' : 'Siap Ujian Tutup'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    {alreadyScheduledSlot ? (
                      <button
                        onClick={() => setSelectedSlotForDetail(alreadyScheduledSlot)}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>Lihat Rincian Jadwal</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleOpenBooking(undefined, mhs)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-emerald-200" />
                        <span>Jadwalkan Sidang & Cari Penguji Ahli</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* CONTENT VIEW 2: DEFENSE SLOTS (CARDS OR TABLE) */}
      {activeTab !== 'kandidat' && (
        <>
          {filteredSlots.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="font-bold text-slate-700 dark:text-slate-300 text-sm">Tidak ada slot sidang yang sesuai kriteria</h3>
              <p className="text-xs text-slate-500 mt-1">Coba sesuaikan kata kunci pencarian, filter ruangan, atau tambahkan slot baru.</p>
              <button
                onClick={() => setIsAddSlotModalOpen(true)}
                className="mt-4 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Slot Sidang Sekarang</span>
              </button>
            </div>
          ) : viewLayout === 'cards' ? (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSlots.map((slot) => {
                const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
                const tesis = tesisList.find((t) => t.id === slot.tesisId || t.mahasiswaId === slot.mahasiswaId);
                const p1 = dosenList.find((d) => d.id === slot.penguji1Id);
                const p2 = dosenList.find((d) => d.id === slot.penguji2Id);
                const pb1 = dosenList.find((d) => d.id === slot.pembimbing1Id);
                const pb2 = dosenList.find((d) => d.id === slot.pembimbing2Id);

                const isAvailable = slot.status === 'Tersedia';
                const isScheduled = slot.status === 'Terjadwal' || slot.status === 'Berlangsung';

                const formattedDate = new Date(slot.tanggal).toLocaleDateString('id-ID', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric'
                });

                return (
                  <div
                    key={slot.id}
                    className={`rounded-2xl border transition flex flex-col justify-between shadow-sm overflow-hidden ${
                      isAvailable
                        ? 'bg-white dark:bg-slate-900 border-dashed border-emerald-300 dark:border-emerald-800 hover:border-emerald-500'
                        : isScheduled
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-90'
                    }`}
                  >
                    {/* Top Slot Header */}
                    <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isAvailable
                              ? 'bg-emerald-500'
                              : isScheduled
                              ? 'bg-blue-500'
                              : 'bg-slate-400'
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {formattedDate}
                        </span>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isAvailable
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : isScheduled
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {slot.status}
                      </span>
                    </div>

                    {/* Middle Content */}
                    <div className="p-4 space-y-3 flex-1">
                      {/* Time, Room, and Mode */}
                      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {slot.waktuMulai} - {slot.waktuSelesai} WITA
                          </span>
                          <span className="text-[10px] text-slate-400">({slot.sesi.split(' ')[0]})</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{slot.ruang}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <Video className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span>{slot.mode}</span>
                        </div>
                      </div>

                      {/* If Available Slot */}
                      {isAvailable && (
                        <div className="py-6 px-4 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 text-center">
                          <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                            Slot Sidang Terbuka & Belum Terisi
                          </p>
                          <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400 mt-1">
                            Pilih mahasiswa siap sidang untuk merekomendasikan tim dewan penguji secara otomatis.
                          </p>
                        </div>
                      )}

                      {/* If Scheduled Slot */}
                      {isScheduled && mhs && (
                        <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                          {/* Student Info */}
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-mono font-bold text-slate-500">{mhs.nim}</span>
                              {slot.skorKecocokanPenguji && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 flex items-center gap-1">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  {slot.skorKecocokanPenguji}% Cocok
                                </span>
                              )}
                            </div>
                            <h4 className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                              {mhs.nama}
                            </h4>
                            <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 italic">
                              "{tesis?.judulTesis || slot.keterangan}"
                            </p>
                          </div>

                          {/* Examiners Box */}
                          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-1.5 text-[11px]">
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-bold text-slate-500">Ketua Penguji:</span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100 text-right truncate">
                                {p1 ? `${p1.nama}, ${p1.gelar}` : '-'}
                              </span>
                            </div>
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-bold text-slate-500">Sekretaris Penguji:</span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100 text-right truncate">
                                {p2 ? `${p2.nama}, ${p2.gelar}` : '-'}
                              </span>
                            </div>
                          </div>

                          {/* Supervisors Box */}
                          <div className="flex items-center justify-between text-[10px] text-slate-500 px-1">
                            <span>Pembimbing:</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {pb1?.nama?.split(' ')[0] || '-'} & {pb2?.nama?.split(' ')[0] || '-'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="p-3 bg-slate-50/60 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      {isAvailable ? (
                        <>
                          <button
                            onClick={() => handleDeleteSlot(slot)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                            title="Hapus Slot"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenBooking(slot)}
                            className="w-full px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Zap className="w-3.5 h-3.5 text-emerald-200" />
                            <span>Jadwalkan Mahasiswa</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => setSelectedSlotForDetail(slot)}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-semibold transition cursor-pointer"
                              title="Lihat Detail & Surat Pengantar"
                            >
                              Detail
                            </button>
                            <button
                              onClick={() => handleCancelBooking(slot)}
                              className="px-2.5 py-1.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold transition cursor-pointer"
                              title="Batalkan Jadwal"
                            >
                              Batal
                            </button>
                          </div>

                          <button
                            onClick={() => handleOpenBooking(slot, mhs)}
                            className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            title="Ganti Penguji atau Jadwal"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Ubah Penguji</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Table View */
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">Waktu & Tempat</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Mahasiswa Kandidat</th>
                      <th className="px-4 py-3">Judul Tesis</th>
                      <th className="px-4 py-3">Tim Pembimbing</th>
                      <th className="px-4 py-3">Dewan Penguji (Kesesuaian)</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {filteredSlots.map((slot) => {
                      const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
                      const tesis = tesisList.find((t) => t.id === slot.tesisId || t.mahasiswaId === slot.mahasiswaId);
                      const p1 = dosenList.find((d) => d.id === slot.penguji1Id);
                      const p2 = dosenList.find((d) => d.id === slot.penguji2Id);
                      const pb1 = dosenList.find((d) => d.id === slot.pembimbing1Id);
                      const pb2 = dosenList.find((d) => d.id === slot.pembimbing2Id);

                      return (
                        <tr key={slot.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="px-4 py-3">
                            <strong className="text-slate-900 dark:text-white block">
                              {new Date(slot.tanggal).toLocaleDateString('id-ID', {
                                weekday: 'short',
                                day: 'numeric',
                                month: 'short'
                              })}
                            </strong>
                            <span className="font-mono text-teal-700 dark:text-teal-400 font-bold">
                              {slot.waktuMulai} - {slot.waktuSelesai} WITA
                            </span>
                            <small className="block text-slate-400">{slot.ruang}</small>
                          </td>

                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                slot.status === 'Tersedia'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : slot.status === 'Terjadwal'
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {slot.status}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            {mhs ? (
                              <div>
                                <strong className="text-slate-900 dark:text-white">{mhs.nama}</strong>
                                <span className="block font-mono text-[10px] text-slate-400">NIM: {mhs.nim}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Belum dibooking</span>
                            )}
                          </td>

                          <td className="px-4 py-3 max-w-xs">
                            {tesis ? (
                              <span className="line-clamp-2 text-slate-700 dark:text-slate-300">
                                {tesis.judulTesis}
                              </span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            {pb1 ? (
                              <div className="text-[11px]">
                                <div>1. {pb1.nama}</div>
                                <div>2. {pb2?.nama || '-'}</div>
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>

                          <td className="px-4 py-3">
                            {p1 && p2 ? (
                              <div>
                                <div className="font-semibold text-slate-900 dark:text-slate-200">
                                  1. {p1.nama}
                                </div>
                                <div className="text-slate-600 dark:text-slate-400">
                                  2. {p2.nama}
                                </div>
                                {slot.skorKecocokanPenguji && (
                                  <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 mt-0.5">
                                    {slot.skorKecocokanPenguji}% Match Keahlian
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-right">
                            {slot.status === 'Tersedia' ? (
                              <button
                                onClick={() => handleOpenBooking(slot)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 cursor-pointer"
                              >
                                Booking
                              </button>
                            ) : (
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={() => setSelectedSlotForDetail(slot)}
                                  className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                                  title="Detail"
                                >
                                  <Info className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleCancelBooking(slot)}
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                                  title="Batal"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: CERDAS PENJADWALAN SIDANG & EXPERTISE EXAMINER ASSIGNMENT */}
      {/* ========================================================================= */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden my-8">
            {/* Modal Header */}
            <div className="p-6 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-200 text-[10px] font-bold">
                    Algoritma Rekomendasi Dewan Penguji
                  </span>
                  <span className="text-xs text-emerald-200">Sidang Tesis MKPKP014619 (6 SKS)</span>
                </div>
                <h2 className="text-xl font-black mt-1">Penjadwalan Sidang & Penetapan Penguji Cerdas</h2>
              </div>
              <button
                onClick={() => setIsBookingModalOpen(false)}
                className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* STEP 1: PILIH MAHASISWA & TESIS */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  1. Pilih Kandidat Mahasiswa Siap Sidang
                </label>
                <select
                  value={selectedMahasiswaId}
                  onChange={(e) => {
                    setSelectedMahasiswaId(e.target.value);
                  }}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">-- Pilih Mahasiswa --</option>
                  {eligibleCandidates.map((m) => {
                    const t = tesisList.find((item) => item.mahasiswaId === m.id);
                    const turnitin = t?.turnitinSimilarity ?? t?.tahapSemhas?.ujiKemiripanTurnitinPersen ?? 14;
                    return (
                      <option key={m.id} value={m.id}>
                        {m.nama} (NIM: {m.nim}) - {t?.konsentrasi || m.konsentrasi} [Turnitin: {turnitin}%]
                      </option>
                    );
                  })}
                </select>

                {currentBookingThesis && currentBookingStudent && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/60 space-y-2 text-xs">
                    <div>
                      <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 uppercase">Judul Naskah Tesis:</span>
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        {currentBookingThesis.judulTesis}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[11px] pt-1 text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="font-semibold text-slate-500">Konsentrasi:</span>{' '}
                        <strong className="text-emerald-700 dark:text-emerald-300">{currentBookingThesis.konsentrasi}</strong>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500">Turnitin Similarity:</span>{' '}
                        <strong className="text-emerald-700 dark:text-emerald-300">
                          {currentBookingThesis.turnitinSimilarity ?? currentBookingThesis.tahapSemhas?.ujiKemiripanTurnitinPersen ?? 14}%
                        </strong>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-500">Pembimbing:</span>{' '}
                        <span>
                          {dosenList.find((d) => d.id === currentBookingThesis.pembimbing1Id)?.nama?.split(',')[0]} &{' '}
                          {dosenList.find((d) => d.id === currentBookingThesis.pembimbing2Id)?.nama?.split(',')[0]}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 2: PILIH SLOT SIDANG */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                  2. Pilih Waktu & Ruangan Sidang (Slot Defense)
                </label>
                <select
                  value={bookingSlotId}
                  onChange={(e) => setBookingSlotId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold text-slate-900 dark:text-white"
                >
                  <option value="">-- Pilih Slot Sidang --</option>
                  {defenseSlotList
                    .filter((s) => s.status === 'Tersedia' || s.id === bookingSlotId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.tanggal} | {s.waktuMulai} - {s.waktuSelesai} WITA ({s.sesi}) - {s.ruang} [{s.mode}]
                        {s.id === bookingSlotId && s.status !== 'Tersedia' ? ' (Slot Saat Ini)' : ''}
                      </option>
                    ))}
                </select>
              </div>

              {/* STEP 3: AUTOMATIC RECOMMANDATION ENGINE */}
              {examinerRecommendation && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black uppercase tracking-wider text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-purple-600" />
                      3. Hasil Rekomendasi Cerdas Penguji Berbasis Keahlian
                    </label>

                    <button
                      type="button"
                      onClick={() => applyAutomaticRecommendation(examinerRecommendation)}
                      className="px-3 py-1 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold transition flex items-center gap-1.5 shadow cursor-pointer"
                    >
                      <Zap className="w-3 h-3 text-purple-200" />
                      <span>Terapkan Rekomendasi ({examinerRecommendation.skorKecocokan}%)</span>
                    </button>
                  </div>

                  {/* Top Recommendations Banner */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* Rekomendasi Penguji 1 */}
                    <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                          Rekomendasi Ketua Penguji (Substansi)
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-200 text-purple-900 dark:bg-purple-900 dark:text-purple-200">
                          Pilihan Utama
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                        {examinerRecommendation.penguji1.nama}, {examinerRecommendation.penguji1.gelar}
                      </h4>
                      <p className="text-[10px] text-purple-900 dark:text-purple-200 leading-tight">
                        <strong>Keahlian:</strong> {examinerRecommendation.penguji1.keahlian}
                      </p>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400 bg-white/70 dark:bg-slate-900/60 p-2 rounded-xl border border-purple-100 dark:border-purple-900/40">
                        {examinerRecommendation.alasanPenguji1}
                      </p>
                    </div>

                    {/* Rekomendasi Penguji 2 */}
                    <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
                          Rekomendasi Sekretaris (Metodologi/Evaluasi)
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-teal-200 text-teal-900 dark:bg-teal-900 dark:text-teal-200">
                          Pilihan Utama
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                        {examinerRecommendation.penguji2.nama}, {examinerRecommendation.penguji2.gelar}
                      </h4>
                      <p className="text-[10px] text-teal-900 dark:text-teal-200 leading-tight">
                        <strong>Keahlian:</strong> {examinerRecommendation.penguji2.keahlian}
                      </p>
                      <p className="text-[10px] text-slate-600 dark:text-slate-400 bg-white/70 dark:bg-slate-900/60 p-2 rounded-xl border border-teal-100 dark:border-teal-900/40">
                        {examinerRecommendation.alasanPenguji2}
                      </p>
                    </div>
                  </div>

                  {/* Manual Fine-Tuning Dropdowns */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Ketua Penguji (Penguji 1):
                      </label>
                      <select
                        value={selectedPenguji1Id}
                        onChange={(e) => setSelectedPenguji1Id(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold"
                      >
                        <option value="">-- Tetapkan Penguji 1 --</option>
                        {examinerRecommendation.rankedCandidates.map((cand) => (
                          <option key={cand.dosen.id} value={cand.dosen.id}>
                            {cand.dosen.nama}, {cand.dosen.gelar} ({cand.skor}% - {cand.dosen.keahlian})
                            {cand.hasConflict ? ' [BENTROK WAKTU]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Sekretaris Penguji (Penguji 2):
                      </label>
                      <select
                        value={selectedPenguji2Id}
                        onChange={(e) => setSelectedPenguji2Id(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold"
                      >
                        <option value="">-- Tetapkan Penguji 2 --</option>
                        {examinerRecommendation.rankedCandidates.map((cand) => (
                          <option key={cand.dosen.id} value={cand.dosen.id}>
                            {cand.dosen.nama}, {cand.dosen.gelar} ({cand.skor}% - {cand.dosen.keahlian})
                            {cand.hasConflict ? ' [BENTROK WAKTU]' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Notes / Rationale */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Catatan / Alasan Penugasan Dewan Penguji:
                    </label>
                    <textarea
                      rows={2}
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="Alasan penugasan (otomatis terisi atau catatan khusus Kaprodi)..."
                      className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setIsBookingModalOpen(false)}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition cursor-pointer"
              >
                Batal
              </button>

              <button
                type="button"
                onClick={handleConfirmBooking}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                <span>Simpan & Sahkan Jadwal Sidang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: TAMBAH SLOT TUNGGAL */}
      {/* ========================================================================= */}
      {isAddSlotModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-emerald-800 to-teal-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-300 uppercase">Manajemen Ruang & Sesi</span>
                <h3 className="font-bold text-lg">Buat Slot Sidang Baru</h3>
              </div>
              <button onClick={() => setIsAddSlotModalOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSingleSlot} className="p-5 space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Tanggal Pelaksanaan:</label>
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                  required
                />
              </div>

              {/* Sesi Presets */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Preset Sesi Ujian:</label>
                <div className="grid grid-cols-2 gap-2">
                  {SESSION_PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setSlotSession(p.sesi);
                        setSlotWaktuMulai(p.mulai);
                        setSlotWaktuSelesai(p.selesai);
                      }}
                      className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                        slotWaktuMulai === p.mulai
                          ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <span className="font-bold block">{p.label}</span>
                      <span className="text-[10px] opacity-80">{p.mulai} - {p.selesai} WITA</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Waktu Mulai:</label>
                  <input
                    type="time"
                    value={slotWaktuMulai}
                    onChange={(e) => setSlotWaktuMulai(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                    required
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Waktu Selesai:</label>
                  <input
                    type="time"
                    value={slotWaktuSelesai}
                    onChange={(e) => setSlotWaktuSelesai(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Ruangan Sidang:</label>
                <select
                  value={slotRuang}
                  onChange={(e) => setSlotRuang(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                >
                  <option value="Ruang Sidang Pascasarjana Utama">Ruang Sidang Pascasarjana Utama</option>
                  <option value="Ruang Sidang Pascasarjana 202">Ruang Sidang Pascasarjana 202</option>
                  <option value="Auditorium Pascasarjana">Auditorium Pascasarjana</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Mode Pelaksanaan:</label>
                <select
                  value={slotMode}
                  onChange={(e) => setSlotMode(e.target.value as DefenseSlot['mode'])}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                >
                  <option value="Luring (Tatap Muka)">Luring (Tatap Muka)</option>
                  <option value="Hybrid (Tatap Muka & Zoom)">Hybrid (Tatap Muka & Zoom)</option>
                  <option value="Daring Penuh">Daring Penuh</option>
                </select>
              </div>

              {slotMode !== 'Luring (Tatap Muka)' && (
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Link Zoom / Video Conf:</label>
                  <input
                    type="url"
                    value={slotZoomLink}
                    onChange={(e) => setSlotZoomLink(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                    placeholder="https://zoom.us/..."
                  />
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Keterangan / Catatan:</label>
                <input
                  type="text"
                  value={slotKeterangan}
                  onChange={(e) => setSlotKeterangan(e.target.value)}
                  placeholder="e.g. Sesi khusus konsentrasi IPA SD..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  Simpan Slot Baru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: BATCH GENERATE SLOTS */}
      {/* ========================================================================= */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-teal-800 to-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-teal-300 uppercase">Otomasi Jadwal</span>
                <h3 className="font-bold text-lg">Generate Batch Slot Sidang</h3>
              </div>
              <button onClick={() => setIsBatchModalOpen(false)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 dark:text-slate-400">
                Fitur ini akan membuat 3 sesi slot sidang resmi per hari (Sesi 1: 08:30-10:30, Sesi 2: 10:30-12:30, Sesi 3: 13:30-15:30) untuk seluruh tanggal yang ditentukan.
              </p>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Pilih Tanggal Sidang (Pisahkan koma):</label>
                <input
                  type="text"
                  value={batchDates.join(', ')}
                  onChange={(e) =>
                    setBatchDates(
                      e.target.value
                        .split(',')
                        .map((d) => d.trim())
                        .filter(Boolean)
                    )
                  }
                  placeholder="2026-10-27, 2026-10-28"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Format: YYYY-MM-DD</span>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Ruangan Default:</label>
                <select
                  value={batchRoom}
                  onChange={(e) => setBatchRoom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                >
                  <option value="Ruang Sidang Pascasarjana Utama">Ruang Sidang Pascasarjana Utama</option>
                  <option value="Ruang Sidang Pascasarjana 202">Ruang Sidang Pascasarjana 202</option>
                  <option value="Auditorium Pascasarjana">Auditorium Pascasarjana</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Mode Ujian:</label>
                <select
                  value={batchMode}
                  onChange={(e) => setBatchMode(e.target.value as DefenseSlot['mode'])}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                >
                  <option value="Luring (Tatap Muka)">Luring (Tatap Muka)</option>
                  <option value="Hybrid (Tatap Muka & Zoom)">Hybrid (Tatap Muka & Zoom)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBatchModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleBatchGenerate}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold"
                >
                  Generate {batchDates.length * 3} Slot
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: DETAIL & SURAT UNDANGAN RESMI SIDANG */}
      {/* ========================================================================= */}
      {selectedSlotForDetail && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-5 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-400 uppercase">Informasi Sesi Sidang</span>
                <h3 className="font-bold text-lg">Rincian Sidang Tesis</h3>
              </div>
              <button onClick={() => setSelectedSlotForDetail(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Waktu Pelaksanaan:</span>
                  <strong className="text-slate-900 dark:text-white">
                    {selectedSlotForDetail.tanggal} ({selectedSlotForDetail.waktuMulai} - {selectedSlotForDetail.waktuSelesai} WITA)
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ruangan:</span>
                  <strong className="text-slate-900 dark:text-white">{selectedSlotForDetail.ruang}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mode:</span>
                  <strong className="text-slate-900 dark:text-white">{selectedSlotForDetail.mode}</strong>
                </div>
              </div>

              {selectedSlotForDetail.mahasiswaId ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase">Kandidat Mahasiswa:</span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">
                      {mahasiswaList.find((m) => m.id === selectedSlotForDetail.mahasiswaId)?.nama}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                      {tesisList.find((t) => t.id === selectedSlotForDetail.tesisId || t.mahasiswaId === selectedSlotForDetail.mahasiswaId)?.judulTesis}
                    </p>
                  </div>

                  <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ketua Penguji:</span>
                      <strong>{dosenList.find((d) => d.id === selectedSlotForDetail.penguji1Id)?.nama || '-'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Sekretaris Penguji:</span>
                      <strong>{dosenList.find((d) => d.id === selectedSlotForDetail.penguji2Id)?.nama || '-'}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Skor Kesesuaian:</span>
                      <strong className="text-purple-600 font-bold">{selectedSlotForDetail.skorKecocokanPenguji || 90}% Match</strong>
                    </div>
                  </div>

                  {selectedSlotForDetail.alasanPenugasanPenguji && (
                    <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/20 text-[11px] text-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800/40">
                      <strong>Rasionalisasi Penetapan Penguji:</strong>
                      <p className="mt-0.5">{selectedSlotForDetail.alasanPenugasanPenguji}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-center text-slate-400 py-4">Slot ini masih berstatus terbuka dan belum dipesan.</p>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSlotForDetail(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
