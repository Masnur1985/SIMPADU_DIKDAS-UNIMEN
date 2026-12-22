import React, { useState } from 'react';
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  Filter,
  Printer,
  PenTool,
  CheckCheck,
  Building2,
  Calendar,
  Users,
  Eye,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BapDetailModal } from './BapDetailModal';
import { DigitalSignatureModal } from '../common/DigitalSignatureModal';
import {
  printBapDanAbsensiGabungan,
  printFormatBap16PertemuanOfficial,
  printFormatAbsen16PertemuanOfficial
} from '../../utils/export';
import {
  JENIS_MK_OPTIONS,
  KELAS_OPTIONS,
  KONSENTRASI_OPTIONS,
  PrintPresensiFilterMeta,
  filterMahasiswaPresensi,
  filterMataKuliahOptions,
  resolveCourseJadwalLabel,
  resolveCourseLecturersTeam,
  resolveCourseTahunAkademik,
} from '../../utils/presensiHelpers';
import { PertemuanKuliah, MataKuliah, DigitalSignatureInfo } from '../../types';

export const KaprodiBapValidationView: React.FC = () => {
  const {
    mataKuliahList,
    jadwalKuliahList,
    angkatanList,
    pertemuanList,
    dosenList,
    mahasiswaList,
    selectedCourseKode,
    setSelectedCourseKode,
    generateBapOtomatisDariPresensi,
    signBapDosen,
    validasiBapKaprodi,
    userRole,
  } = useApp();

  const [filterCourseKode, setFilterCourseKode] = useState<string>(selectedCourseKode || 'all');
  const [selectedKelas, setSelectedKelas] = useState<string>('Semua');
  const [selectedAngkatan, setSelectedAngkatan] = useState<string>('Semua');
  const [selectedKonsentrasi, setSelectedKonsentrasi] = useState<string>('Semua');
  const [selectedJenisMk, setSelectedJenisMk] = useState<string>('Semua');
  const [statusFilter, setStatusFilter] = useState<'all' | 'menunggu' | 'tervalidasi' | 'revisi' | 'draft'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected meeting for modal inspection
  const [selectedMeeting, setSelectedMeeting] = useState<PertemuanKuliah | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Batch approve modal
  const [showBatchSignModal, setShowBatchSignModal] = useState(false);

  const filteredMataKuliah = filterMataKuliahOptions(
    mataKuliahList,
    selectedJenisMk,
    selectedKonsentrasi
  );

  const cohortOptions = Array.from(
    new Set([
      ...(angkatanList || []).map((a) => a.tahun),
      ...mahasiswaList.map((m) => m.angkatan).filter(Boolean),
    ])
  ).sort();

  const activeCourse =
    mataKuliahList.find((m) => m.kode === (filterCourseKode !== 'all' ? filterCourseKode : selectedCourseKode)) ||
    filteredMataKuliah[0] ||
    mataKuliahList[0];

  const assignedDosen =
    dosenList.find((d) => activeCourse?.dosenPengampuIds?.includes(d.id) || d.id === activeCourse?.koordinatorId) || dosenList[0];

  const timDosenActive = resolveCourseLecturersTeam(activeCourse, dosenList, assignedDosen);
  const scopedMahasiswa = filterMahasiswaPresensi(mahasiswaList, {
    kelas: selectedKelas,
    angkatan: selectedAngkatan,
    konsentrasi: selectedKonsentrasi,
    activeCourse,
  });

  const activeFilterMeta: PrintPresensiFilterMeta = {
    kelas: selectedKelas,
    angkatan: selectedAngkatan,
    konsentrasi:
      selectedKonsentrasi === 'Semua' && activeCourse?.jenis === 'Pilihan Konsentrasi' && activeCourse?.konsentrasi
        ? `${activeCourse.konsentrasi} (Pilihan MK)`
        : selectedKonsentrasi,
    jenisMkFilter: selectedJenisMk,
    jadwalLabel: resolveCourseJadwalLabel(activeCourse, jadwalKuliahList, pertemuanList[0]),
    timDosenList: timDosenActive,
    tahunAkademik: resolveCourseTahunAkademik(activeCourse, selectedAngkatan),
  };

  // Filter meetings
  const filteredMeetings = pertemuanList.filter((p) => {
    // Status check
    const status = p.bap?.statusValidasi || 'Draft';
    if (statusFilter === 'menunggu' && status !== 'Menunggu Validasi Kaprodi') return false;
    if (statusFilter === 'tervalidasi' && status !== 'Divalidasi Kaprodi') return false;
    if (statusFilter === 'revisi' && status !== 'Perlu Revisi') return false;
    if (statusFilter === 'draft' && status !== 'Draft' && status !== 'Divalidasi Dosen') return false;

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTopic = p.topik.toLowerCase().includes(q);
      const matchSub = p.subTopik.toLowerCase().includes(q);
      const matchNo = `pertemuan ${p.nomorPertemuan}`.includes(q) || `p${p.nomorPertemuan}`.includes(q);
      const matchBapNo = p.bap?.nomorBap?.toLowerCase().includes(q) || false;
      if (!matchTopic && !matchSub && !matchNo && !matchBapNo) return false;
    }

    return true;
  });

  // Aggregate Stats
  const totalMeetings = pertemuanList.length;
  const countMenunggu = pertemuanList.filter((p) => p.bap?.statusValidasi === 'Menunggu Validasi Kaprodi').length;
  const countTervalidasi = pertemuanList.filter((p) => p.bap?.statusValidasi === 'Divalidasi Kaprodi').length;
  const countRevisi = pertemuanList.filter((p) => p.bap?.statusValidasi === 'Perlu Revisi').length;
  const countDraft = totalMeetings - (countMenunggu + countTervalidasi + countRevisi);

  const handleOpenDetail = (p: PertemuanKuliah) => {
    setSelectedMeeting(p);
    setIsDetailModalOpen(true);
  };

  // Batch approve all pending meetings
  const handleBatchApprove = (signatureInfo: DigitalSignatureInfo) => {
    const pendingMeetings = pertemuanList.filter(
      (p) => p.bap?.statusValidasi === 'Menunggu Validasi Kaprodi' || p.bap?.statusValidasi === 'Divalidasi Dosen'
    );

    pendingMeetings.forEach((p) => {
      validasiBapKaprodi(
        p.nomorPertemuan,
        'Disetujui',
        'BAP perkuliahan telah diverifikasi dan disahkan secara kolektif oleh Kaprodi S2 Pendidikan Dasar.',
        signatureInfo
      );
    });

    setShowBatchSignModal(false);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              Penjaminan Mutu Perkuliahan
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Dr. Masnur, S.Pd., M.Pd. (Kaprodi)
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-teal-600" />
            Validasi & Pengesahan Berita Acara Perkuliahan (BAP)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Telaah keterlaksanaan 16 pertemuan kuliah yang ditarik otomatis dari log presensi dosen, evaluasi capaian CPMK RPS, dan pengesahan tanda tangan digital Kaprodi.
          </p>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {countMenunggu > 0 && (
            <button
              type="button"
              onClick={() => setShowBatchSignModal(true)}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Sahkan Semua ({countMenunggu} BAP Menunggu)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              printFormatBap16PertemuanOfficial(
                activeCourse,
                pertemuanList,
                assignedDosen,
                scopedMahasiswa,
                activeFilterMeta
              )
            }
            className="px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Cetak Format Resmi BAP 16 Pertemuan Pascasarjana UNIMEN (3 Penandatangan QR)"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak BAP 16 Sesi (Resmi)</span>
          </button>

          <button
            type="button"
            onClick={() =>
              printFormatAbsen16PertemuanOfficial(
                activeCourse,
                scopedMahasiswa,
                pertemuanList,
                assignedDosen,
                activeFilterMeta
              )
            }
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            title="Cetak Format Resmi Absen 16 Pertemuan Pascasarjana UNIMEN (3 Penandatangan QR)"
          >
            <Printer className="w-4 h-4 text-emerald-600" />
            <span>Cetak Rekap Absen 16 Sesi</span>
          </button>
        </div>
      </div>

      {/* Metric Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-2xl border transition cursor-pointer ${
            statusFilter === 'all'
              ? 'bg-slate-900 text-white dark:bg-teal-950 border-teal-500 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-slate-400">
            <span>Total BAP Pertemuan</span>
            <FileText className="w-4 h-4 text-teal-500" />
          </div>
          <div className="text-2xl font-black mt-2">{totalMeetings}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">16 Pertemuan Kuliah</span>
        </div>

        <div
          onClick={() => setStatusFilter('menunggu')}
          className={`p-4 rounded-2xl border transition cursor-pointer ${
            statusFilter === 'menunggu'
              ? 'bg-amber-500 text-white border-amber-600 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-amber-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
            <span>Menunggu Validasi</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-amber-600 dark:text-amber-300">{countMenunggu}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Perlu TTD Digital Kaprodi</span>
        </div>

        <div
          onClick={() => setStatusFilter('tervalidasi')}
          className={`p-4 rounded-2xl border transition cursor-pointer ${
            statusFilter === 'tervalidasi'
              ? 'bg-emerald-600 text-white border-emerald-700 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <span>Telah Divalidasi</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-emerald-600 dark:text-emerald-300">{countTervalidasi}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Sah & Tervalidasi Resmi</span>
        </div>

        <div
          onClick={() => setStatusFilter('revisi')}
          className={`p-4 rounded-2xl border transition cursor-pointer ${
            statusFilter === 'revisi'
              ? 'bg-rose-600 text-white border-rose-700 shadow-md'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-400'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-400">
            <span>Perlu Revisi</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black mt-2 text-rose-600 dark:text-rose-300">{countRevisi}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Catatan dikirim ke dosen</span>
        </div>
      </div>

      {/* Filter Toolbar & Search */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Kelas</label>
            <select
              value={selectedKelas}
              onChange={(e) => setSelectedKelas(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              {KELAS_OPTIONS.map((kls) => (
                <option key={kls} value={kls}>
                  {kls === 'Semua' ? 'Semua Kelas' : kls}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Angkatan</label>
            <select
              value={selectedAngkatan}
              onChange={(e) => setSelectedAngkatan(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="Semua">Semua Angkatan ({mahasiswaList.length})</option>
              {cohortOptions.map((c) => (
                <option key={c} value={c}>
                  Angkatan {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Konsentrasi</label>
            <select
              value={selectedKonsentrasi}
              onChange={(e) => {
                const kons = e.target.value;
                setSelectedKonsentrasi(kons);
                const nextCourses = filterMataKuliahOptions(mataKuliahList, selectedJenisMk, kons);
                if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === activeCourse?.kode)) {
                  setSelectedCourseKode(nextCourses[0].kode);
                  setFilterCourseKode(nextCourses[0].kode);
                }
              }}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="Semua">Semua Konsentrasi</option>
              {activeCourse?.jenis === 'Pilihan Konsentrasi' && activeCourse?.konsentrasi && (
                <option value="Sesuai MK">Sesuai MK ({activeCourse.konsentrasi})</option>
              )}
              {KONSENTRASI_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Pilihan Mata Kuliah</label>
            <select
              value={selectedJenisMk}
              onChange={(e) => {
                const jenis = e.target.value;
                setSelectedJenisMk(jenis);
                const nextCourses = filterMataKuliahOptions(mataKuliahList, jenis, selectedKonsentrasi);
                if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === activeCourse?.kode)) {
                  setSelectedCourseKode(nextCourses[0].kode);
                  setFilterCourseKode(nextCourses[0].kode);
                }
              }}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              {JENIS_MK_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Mata Kuliah</label>
            <select
              value={activeCourse?.kode || selectedCourseKode}
              onChange={(e) => {
                setSelectedCourseKode(e.target.value);
                setFilterCourseKode(e.target.value);
              }}
              className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500"
            >
              {(filteredMataKuliah.length > 0 ? filteredMataKuliah : mataKuliahList).map((m) => (
                <option key={m.kode} value={m.kode}>
                  [{m.kode}] {m.nama} (Smt {m.semester} · {m.jenis === 'Pilihan Konsentrasi' ? 'Pilihan' : m.jenis})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] font-semibold text-slate-500 whitespace-nowrap">
              Peserta Terfilter: <strong className="text-teal-700 dark:text-teal-300 tabular-nums">{scopedMahasiswa.length} Mhs</strong>
            </span>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Semua ({totalMeetings})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('menunggu')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'menunggu'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Menunggu ({countMenunggu})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('tervalidasi')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'tervalidasi'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Tervalidasi ({countTervalidasi})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('revisi')}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === 'revisi'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Revisi ({countRevisi})
            </button>
          </div>
        </div>

        {/* Search Box */}
        <div className="relative w-full md:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pokok materi, sesi, BAP..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>
        </div>
      </div>

      {/* Meetings BAP List Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Daftar Berita Acara Perkuliahan: [{activeCourse.kode}] {activeCourse.nama}
            </h3>
            <p className="text-xs text-slate-500">
              Dosen Pengampu: <strong>{assignedDosen.nama}, {assignedDosen.gelar}</strong> (NIDN: {assignedDosen.nidn})
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            {filteredMeetings.length} dari {totalMeetings} Sesi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="py-3 px-4 text-center w-12">Sesi</th>
                <th className="py-3 px-4 w-32">Hari / Tanggal</th>
                <th className="py-3 px-4">Pokok Bahasan & CPMK RPS</th>
                <th className="py-3 px-4 text-center w-28">Presensi Mhs</th>
                <th className="py-3 px-4 text-center w-36">TTD Dosen</th>
                <th className="py-3 px-4 text-center w-36">Validasi Kaprodi</th>
                <th className="py-3 px-4 text-center w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredMeetings.map((p) => {
                const bap = p.bap;
                const scopedIds = new Set(scopedMahasiswa.map((m) => m.id));
                const totalMhs = scopedMahasiswa.length;
                const hadirCount = p.presensiList.filter((r) => scopedIds.has(r.mahasiswaId) && r.status === 'Hadir').length;
                const persentase = totalMhs > 0 ? Math.round((hadirCount / totalMhs) * 100) : 0;
                const status = bap?.statusValidasi || 'Draft';
                const hasDosenSign = Boolean(bap?.tandaTanganDosen);
                const isKaprodiApproved = status === 'Divalidasi Kaprodi';
                const isNeedRevision = status === 'Perlu Revisi';

                return (
                  <tr key={p.nomorPertemuan} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 text-center">
                      <span className="w-7 h-7 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-400 font-black inline-flex items-center justify-center font-mono">
                        P{p.nomorPertemuan}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{p.tanggal}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {p.waktuMulai} - {p.waktuSelesai}
                      </div>
                      <div className="text-[10px] text-slate-400">{p.ruang}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-extrabold text-slate-900 dark:text-white line-clamp-1">
                        {bap?.materiPokok || p.topik}
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {bap?.subMateriCpmk || p.subTopik}
                      </div>
                      {bap?.autoPulledFromPresensi && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-bold text-teal-600 dark:text-teal-400 mt-1">
                          <Sparkles className="w-3 h-3" /> Auto-Sync Presensi
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="inline-flex items-baseline gap-1 font-mono">
                        <span className="font-bold text-emerald-600">{hadirCount}</span>
                        <span className="text-slate-400">/{totalMhs}</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden mt-1 max-w-[60px] mx-auto">
                        <div
                          className="bg-emerald-500 h-full rounded-full"
                          style={{ width: `${persentase}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">{persentase}%</span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {hasDosenSign ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Tertandatangani
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
                          <Clock className="w-3 h-3" />
                          Belum TTD
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {isKaprodiApproved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 shadow-xs">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Tervalidasi
                        </span>
                      ) : isNeedRevision ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                          <AlertCircle className="w-3 h-3 text-rose-600" />
                          Perlu Revisi
                        </span>
                      ) : status === 'Menunggu Validasi Kaprodi' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Menunggu Kaprodi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDetail(p)}
                          className="px-2.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] shadow-sm transition flex items-center gap-1 cursor-pointer"
                          title="Buka Lembar BAP, Pratinjau Presensi & Bubuhkan Tanda Tangan Kaprodi"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Telaah & Sahkan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            printBapDanAbsensiGabungan(
                              activeCourse,
                              p,
                              scopedMahasiswa,
                              assignedDosen,
                              activeFilterMeta
                            )
                          }
                          className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                          title="Cetak Berita Acara & Daftar Hadir Sesi Ini (3 Penandatangan QR)"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredMeetings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Tidak ada Berita Acara Perkuliahan yang sesuai dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail & Signatures */}
      {selectedMeeting && (
        <BapDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          pertemuan={selectedMeeting}
          course={activeCourse}
          dosen={assignedDosen}
          dosenList={dosenList}
          mahasiswaList={scopedMahasiswa}
          userRole={userRole}
          filterMeta={activeFilterMeta}
          onAutoPullPresensi={(no) => generateBapOtomatisDariPresensi(no)}
          onSignDosen={(no, sig) => signBapDosen(no, sig)}
          onValidasiKaprodi={(no, decision, note, sig) => {
            validasiBapKaprodi(no, decision, note, sig);
            // Refresh meeting in local state
            const updated = pertemuanList.find((x) => x.nomorPertemuan === no);
            if (updated) setSelectedMeeting(updated);
          }}
        />
      )}

      {/* Batch Approval Signature Modal */}
      {showBatchSignModal && (
        <DigitalSignatureModal
          isOpen={showBatchSignModal}
          onClose={() => setShowBatchSignModal(false)}
          onSaveSignature={handleBatchApprove}
          signerName="Dr. Masnur, S.Pd., M.Pd."
          signerIdentity="0912058501"
          signerRoleTitle="Ketua Program Studi S2 Pendidikan Dasar"
          documentTitle={`Pengesahan Kolektif Seluruh BAP Perkuliahan [${activeCourse.kode}]`}
        />
      )}
    </div>
  );
};

export default KaprodiBapValidationView;
