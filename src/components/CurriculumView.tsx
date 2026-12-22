import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MataKuliah, Dosen } from '../types';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  FileText,
  Filter,
  Search,
  ExternalLink,
  ChevronDown,
  Printer,
  Sparkles,
  Info,
  Award,
  Download,
  RefreshCw,
  Lock
} from 'lucide-react';
import { printPdfDocument, printRpsMataKuliahDocument } from '../utils/export';
import { isRpsUploadedByDosen, downloadDataUrlFile } from '../utils/documentAccess';
import { RpsAiIndicatorPanel } from './kurikulum/RpsAiIndicatorPanel';
import { getCourseIndikatorPertemuan } from '../utils/rpsCpmkCalculator';

export const CurriculumView: React.FC = () => {
  const {
    mataKuliahList,
    dosenList,
    userRole,
    assignDosenToCourse,
    verifyKurikulumKaprodi,
    validateKurikulumDirektur,
    muatDataTerbaruDosenMataKuliah,
    validasiRpsKaprodi,
    showToast,
  } = useApp();

  const [showSyncToast, setShowSyncToast] = useState(false);
  const handleMuatData = () => {
    muatDataTerbaruDosenMataKuliah();
    setShowSyncToast(true);
    setTimeout(() => setShowSyncToast(false), 4500);
  };

  const [selectedSemester, setSelectedSemester] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<MataKuliah>(
    () => mataKuliahList.find((m) => m.kode === 'MKPKP011301') || mataKuliahList[2] || mataKuliahList[0]
  );
  const activeSelectedCourse =
    mataKuliahList.find((m) => m.kode === selectedCourse?.kode) || mataKuliahList[0] || selectedCourse;
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [isValidasiModalOpen, setIsValidasiModalOpen] = useState(false);
  const [isRpsAiModalOpen, setIsRpsAiModalOpen] = useState(false);

  // Form states for modals
  const [assignedDosenIds, setAssignedDosenIds] = useState<string[]>([]);
  const [koordinatorId, setKoordinatorId] = useState<string>('');
  const [kaprodiNote, setKaprodiNote] = useState('');
  const [direkturNote, setDirekturNote] = useState('');
  const [skNumber, setSkNumber] = useState('');

  const filteredCourses = mataKuliahList.filter((m) => {
    const matchSmt = selectedSemester === 'all' || m.semester === selectedSemester;
    const cleanSearch = searchQuery.toLowerCase().replace(/pengampuh/g, 'pengampu').trim();
    const assignedDosenNames = (m.dosenPengampuIds || [])
      .map((id) => dosenList.find((d) => d.id === id)?.nama.toLowerCase() || '')
      .join(' ');
    const koorName = dosenList.find((d) => d.id === m.koordinatorId)?.nama.toLowerCase() || '';

    const matchSearch =
      !cleanSearch ||
      m.kode.toLowerCase().includes(cleanSearch) ||
      m.nama.toLowerCase().includes(cleanSearch) ||
      (m.konsentrasi && m.konsentrasi.toLowerCase().includes(cleanSearch)) ||
      assignedDosenNames.includes(cleanSearch) ||
      koorName.includes(cleanSearch);
    return matchSmt && matchSearch;
  });

  const openAssignModal = (course: MataKuliah) => {
    setSelectedCourse(course);
    setAssignedDosenIds(course.dosenPengampuIds);
    setKoordinatorId(course.koordinatorId || course.dosenPengampuIds[0] || dosenList[0].id);
    setIsAssignModalOpen(true);
  };

  const openVerifyModal = (course: MataKuliah) => {
    setSelectedCourse(course);
    setKaprodiNote(course.catatanKaprodi || 'RPS dan CPMK telah ditelaah sesuai dengan KKNI Level 8 dan OBE.');
    setIsVerifyModalOpen(true);
  };

  const openValidasiModal = (course: MataKuliah) => {
    setSelectedCourse(course);
    setDirekturNote(course.catatanDirektur || 'Disahkan sebagai kurikulum aktif semester berjalan Pascasarjana UNIMEN.');
    setSkNumber(course.nomorSkPenugasan || `SK-DIR-PASCA/${Math.floor(100 + Math.random() * 900)}/2026`);
    setIsValidasiModalOpen(true);
  };

  const handlePrintSkPenugasan = (course: MataKuliah) => {
    const koordinator = dosenList.find((d) => d.id === course.koordinatorId);
    const timDosen = course.dosenPengampuIds
      .map((id) => dosenList.find((d) => d.id === id))
      .filter(Boolean) as Dosen[];

    const html = `
      <div class="doc-title">
        <h4>SURAT KEPUTUSAN DIREKTUR PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG</h4>
        <p>Nomor: <strong>${course.nomorSkPenugasan || 'SK-DIR-PASCA/108/2026'}</strong></p>
        <p>Tentang:<br><strong>PENETAPAN PENUGASAN DOSEN PENGAMPU MATA KULIAH KURIKULUM OBE T.A. 2026/2027</strong></p>
      </div>

      <p>Menimbang dan mengingat ketentuan perundangan mengenai Kurikulum Berbasis Capaian Pembelajaran (OBE) KKNI Level 8 Program Studi Magister (S2) Pendidikan Dasar, dengan ini Direktur Pascasarjana memutuskan:</p>

      <table>
        <tr>
          <td width="30%"><strong>Kode & Mata Kuliah</strong></td>
          <td><strong>${course.kode}</strong> - ${course.nama}</td>
        </tr>
        <tr>
          <td><strong>Beban Studi & Semester</strong></td>
          <td>${course.sks} SKS${course.sksTatapMuka || course.sksPraktek || course.sksPraktekLapangan ? ` (TM: ${course.sksTatapMuka || 0}, Praktek: ${course.sksPraktek || 0}, PL: ${course.sksPraktekLapangan || 0})` : ''} · Semester ${course.semester} · ${course.wajib === false ? 'Pilihan Konsentrasi' : 'Wajib'}</td>
        </tr>
        <tr>
          <td><strong>Klasifikasi Kurikulum</strong></td>
          <td>Tahun Kurikulum ${course.tahunKurikulum || '20261'} • Prodi ${course.kodeProdi || '86122'} • Jenis MK: ${course.jenisMk || '-'} • Kelompok: ${course.kelompokMatakuliah || '-'} (${course.jenis})</td>
        </tr>
        <tr>
          <td><strong>Koordinator Pengampu</strong></td>
          <td><strong>${koordinator?.nama}, ${koordinator?.gelar}</strong> (NIDN: ${koordinator?.nidn})</td>
        </tr>
        <tr>
          <td><strong>Tim Dosen Pengampu</strong></td>
          <td>
            <ol style="margin: 0; padding-left: 20px;">
              ${timDosen.map((d) => `<li>${d.nama}, ${d.gelar} (${d.keahlian})</li>`).join('')}
            </ol>
          </td>
        </tr>
        <tr>
          <td><strong>Status Validasi</strong></td>
          <td><span class="badge" style="background: #dcfce7; color: #166534; padding: 4px 8px;">Tervalidasi Sah Pascasarjana</span></td>
        </tr>
        <tr>
          <td><strong>Catatan Kaprodi</strong></td>
          <td>${course.catatanKaprodi || 'Telah diverifikasi sesuai standar mutu OBE.'}</td>
        </tr>
        <tr>
          <td><strong>Catatan Direktur</strong></td>
          <td>${course.catatanDirektur || 'Memenuhi standar penjaminan mutu internal PPEPP.'}</td>
        </tr>
      </table>

      <p style="margin-top: 20px;">Keputusan ini berlaku sejak tanggal ditetapkan dengan ketentuan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.</p>
    `;

    printPdfDocument(`SK_Penugasan_${course.kode}`, html);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" />
            Manajemen Kurikulum & Validasi Berjenjang
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Penugasan Dosen Pengampu • Verifikasi Kaprodi (Dr. Masnur) • Validasi Direktur Program Pascasarjana (Dr. Drs. Yunus Busa)
          </p>
        </div>

        {/* Header Actions & SKS Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleMuatData}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5"
            title="Muat data terbaru untuk menyelaraskan dosen pengampu dengan kurikulum mata kuliah"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Memuat Data Terbaru</span>
          </button>
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <span>Kurikulum 20261 (Prodi 86122 · {mataKuliahList.length} MK):</span>
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">47 SKS</span>
          </div>
        </div>
      </div>

      {/* Workflow Explanatory Card */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-50 to-emerald-50/40 dark:from-slate-900 dark:to-emerald-950/20 border border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-bold text-slate-800 dark:text-slate-200">
              Siklus Validasi Penugasan Dosen S2 Pendidikan Dasar UNIMEN
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              1. <strong>Penugasan Dosen:</strong> Dosen ditetapkan per mata kuliah lengkap dengan koordinator. <br className="hidden sm:block" />
              2. <strong>Verifikasi Kaprodi:</strong> Ketua Program Studi (Dr. Masnur, S.Pd., M.Pd.) memverifikasi kelayakan RPS, CPMK, dan jam beban belajar (1 SKS = 170 menit). <br className="hidden sm:block" />
              3. <strong>Validasi Direktur Program Pascasarjana:</strong> Direktur Program Pascasarjana (Dr. Drs. Yunus Busa, M.Si.) menerbitkan nomor Surat Keputusan (SK) dan melegitimasi penugasan.
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3 shadow-sm">
        {/* Semester tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          <button
            onClick={() => setSelectedSemester('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
              selectedSemester === 'all'
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            Semua (47 SKS)
          </button>
          {[1, 2, 3, 4].map((smt) => (
            <button
              key={smt}
              onClick={() => setSelectedSemester(smt as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                selectedSemester === smt
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              Semester {smt} ({smt === 1 ? '15 SKS · 7 MK' : smt === 2 ? '14 SKS (12+2)' : smt === 3 ? '10 SKS (8+2)' : '8 SKS · 2 MK'})
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode, nama MK, konsentrasi..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Course List & Validation Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: List of Courses */}
        <div className="lg:col-span-2 space-y-3">
          {filteredCourses.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-slate-200 dark:border-slate-800 text-center text-slate-400 text-xs">
              Tidak ada mata kuliah yang cocok dengan filter.
            </div>
          ) : (
            filteredCourses.map((mk) => {
              const koordinator = dosenList.find((d) => d.id === mk.koordinatorId);
              const isSelected = activeSelectedCourse.kode === mk.kode;

              return (
                <div
                  key={mk.kode}
                  onClick={() => setSelectedCourse(mk)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/30 dark:bg-emerald-950/20 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {mk.kode}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {mk.sks} SKS · Smt {mk.semester}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 font-semibold">
                          {mk.wajib === false ? 'Pilihan Konsentrasi' : 'Wajib'}
                          {mk.jenisMk ? ` · Jenis ${mk.jenisMk}` : ''}
                          {mk.kelompokMatakuliah ? ` · Kel. ${mk.kelompokMatakuliah}` : ''}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1.5">
                        {mk.nama}
                      </h3>
                      {mk.konsentrasi && (
                        <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium mt-0.5">
                          Konsentrasi: {mk.konsentrasi}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {mk.deskripsi}
                      </p>
                    </div>

                    {/* Status Pill */}
                    <div className="shrink-0 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          mk.statusPenugasan === 'Tervalidasi Direktur'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                            : mk.statusPenugasan === 'Terverifikasi Kaprodi'
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300'
                            : mk.statusPenugasan === 'Perlu Revisi'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {mk.statusPenugasan === 'Tervalidasi Direktur' && <ShieldCheck className="w-3 h-3" />}
                        {mk.statusPenugasan === 'Terverifikasi Kaprodi' && <CheckCircle2 className="w-3 h-3" />}
                        {mk.statusPenugasan}
                      </span>

                      {mk.nomorSkPenugasan && (
                        <div className="text-[10px] text-slate-400 mt-1 font-mono">
                          {mk.nomorSkPenugasan}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pengampu Preview & Actions */}
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Pengampu:</span>{' '}
                      {koordinator ? `${koordinator.nama}, ${koordinator.gelar}` : 'Belum ditugaskan'}
                      {mk.dosenPengampuIds.length > 1 && ` (+${mk.dosenPengampuIds.length - 1} tim)`}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openAssignModal(mk);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-semibold transition"
                      >
                        Tugaskan Dosen
                      </button>

                      {/* Kaprodi Action */}
                      {(userRole === 'kaprodi' || userRole === 'direktur') && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openVerifyModal(mk);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-[11px] font-semibold transition"
                        >
                          Verifikasi Kaprodi
                        </button>
                      )}

                      {/* Direktur Action */}
                      {userRole === 'direktur' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openValidasiModal(mk);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-[11px] font-semibold transition shadow-sm"
                        >
                          Validasi Direktur (SK)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Detailed Inspector */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm sticky top-24">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Detail Mata Kuliah & RPS
              </span>
              <span className="font-mono text-xs font-black text-emerald-600">
                {activeSelectedCourse.kode}
              </span>
            </div>

            <div className="mt-3">
              <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                {activeSelectedCourse.nama}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {activeSelectedCourse.sks} SKS (TM: {activeSelectedCourse.sksTatapMuka ?? activeSelectedCourse.sks}, Praktek: {activeSelectedCourse.sksPraktek ?? 0}, PL: {activeSelectedCourse.sksPraktekLapangan ?? 0}) • Semester {activeSelectedCourse.semester} • {activeSelectedCourse.metodePembelajaran || activeSelectedCourse.bentukPembelajaran}
              </p>
            </div>

            {/* Validation Badges */}
            <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status Validasi:</span>
                <span className="font-bold text-emerald-600">
                  {selectedCourse.statusPenugasan}
                </span>
              </div>
              {selectedCourse.nomorSkPenugasan && (
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-slate-500">No. SK Direktur:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {selectedCourse.nomorSkPenugasan}
                  </span>
                </div>
              )}
              {selectedCourse.catatanKaprodi && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-[11px]">
                  <span className="font-semibold text-blue-600 dark:text-blue-400 block">Catatan Kaprodi:</span>
                  <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">
                    "{selectedCourse.catatanKaprodi}"
                  </p>
                </div>
              )}
              {selectedCourse.catatanDirektur && (
                <div className="pt-1 text-[11px]">
                  <span className="font-semibold text-purple-600 dark:text-purple-400 block">Catatan Direktur Pasca:</span>
                  <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">
                    "{selectedCourse.catatanDirektur}"
                  </p>
                </div>
              )}
            </div>

            {/* Tim Pengampu */}
            <div className="mt-4">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                Dosen Pengampu:
              </h4>
              <div className="space-y-2">
                {selectedCourse.dosenPengampuIds.map((id) => {
                  const d = dosenList.find((x) => x.id === id);
                  if (!d) return null;
                  const isKoord = d.id === selectedCourse.koordinatorId;
                  return (
                    <div
                      key={d.id}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 text-xs flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">
                          {d.nama}, {d.gelar}
                        </p>
                        <p className="text-[10px] text-slate-400">NIDN: {d.nidn}</p>
                      </div>
                      {isKoord && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          Koordinator
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Capaian Pembelajaran Mata Kuliah (CPMK) */}
            <div className="mt-4">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                Capaian Pembelajaran Mata Kuliah (CPMK OBE):
              </h4>
              <div className="space-y-2">
                {selectedCourse.cpmkList.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-xs"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        {c.kode}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                        {c.ikCpl} ({c.level})
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                      {c.deskripsi}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick SK Print, RPS AI Indicators & Download Buttons */}
            <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              {(() => {
                const liveCourse =
                  mataKuliahList.find((m) => m.kode === selectedCourse.kode) || selectedCourse;
                const indikatorRows = getCourseIndikatorPertemuan(liveCourse);
                const aiMapped = indikatorRows.filter((r) => r.isAiGenerated).length;
                return (
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        Indikator Pertemuan RPS (P1–P16)
                      </span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                        {indikatorRows.length}/16 {aiMapped > 0 ? '· AI' : '· RPS'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRpsAiModalOpen(true)}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Kelola Indikator CPL/CPMK &amp; AI RPS
                    </button>
                  </div>
                );
              })()}
              <button
                onClick={() => handlePrintSkPenugasan(selectedCourse)}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs transition"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" />
                Cetak SK Penugasan Dosen (PDF)
              </button>
              {isRpsUploadedByDosen(selectedCourse) && selectedCourse.rpsFile ? (
                <>
                  {selectedCourse.rpsFile.fileDataUrl ? (
                    <button
                      type="button"
                      onClick={() => downloadDataUrlFile(selectedCourse.rpsFile!.fileDataUrl!, selectedCourse.rpsFile!.namaFile)}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition shadow-sm text-center cursor-pointer"
                      title="Unduh file asli RPS yang diunggah dosen"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Unduh Berkas RPS Asli ({selectedCourse.rpsFile.namaFile})
                    </button>
                  ) : (selectedCourse.rpsFile.fileUrl || selectedCourse.rpsFile.tautanRps) ? (
                    <a
                      href={selectedCourse.rpsFile.fileUrl || selectedCourse.rpsFile.tautanRps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition shadow-sm text-center"
                      title="Buka dokumen PDF RPS asli di tab baru"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka Dokumen PDF RPS Asli
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => printRpsMataKuliahDocument(selectedCourse, dosenList)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 font-bold text-xs transition border border-emerald-200 dark:border-emerald-800 shadow-sm cursor-pointer"
                    title="Lihat atau cetak dokumen resmi RPS OBE format Pascasarjana UNIMEN"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-600" />
                    Cetak RPS Format OBE Pascasarjana (PDF)
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 text-xs font-medium border border-slate-200 dark:border-slate-700 text-center">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>RPS hanya dapat dilihat/diunduh setelah dosen mengunggah dokumen</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal 1: Penugasan Dosen Pengampu */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              Penugasan Dosen Pengampu: {selectedCourse.kode}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pilih dosen pengampu dan tentukan koordinator penanggung jawab mata kuliah.
            </p>

            <div className="mt-4 space-y-3">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                Pilih Tim Dosen Pengampu:
              </label>
              <div className="max-h-56 overflow-y-auto space-y-2 border border-slate-200 dark:border-slate-700 rounded-xl p-2">
                {dosenList.map((d) => {
                  const isChecked = assignedDosenIds.includes(d.id);
                  const coursesDiampu = mataKuliahList.filter((m) => (m.dosenPengampuIds || []).includes(d.id));
                  const totalSksDiampu = coursesDiampu.reduce((sum, c) => sum + (c.sks || 0), 0);
                  return (
                    <label
                      key={d.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition cursor-pointer text-xs ${
                        isChecked
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-100 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setAssignedDosenIds([...assignedDosenIds, d.id]);
                              if (!koordinatorId) setKoordinatorId(d.id);
                            } else {
                              const filtered = assignedDosenIds.filter((x) => x !== d.id);
                              setAssignedDosenIds(filtered);
                              if (koordinatorId === d.id && filtered.length > 0) {
                                setKoordinatorId(filtered[0]);
                              }
                            }
                          }}
                          className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                        />
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">
                            {d.nama}, {d.gelar}
                          </span>
                          <span className="text-[10px] text-slate-400 block">{d.keahlian}</span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            totalSksDiampu >= 12
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                          title={`Beban semester berjalan: ${coursesDiampu.length} Mata Kuliah (${totalSksDiampu} SKS)`}
                        >
                          {coursesDiampu.length} MK • {totalSksDiampu} SKS
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {assignedDosenIds.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pilih Koordinator Mata Kuliah:
                  </label>
                  <select
                    value={koordinatorId}
                    onChange={(e) => setKoordinatorId(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  >
                    {assignedDosenIds.map((id) => {
                      const d = dosenList.find((x) => x.id === id);
                      return (
                        <option key={id} value={id}>
                          {d?.nama}, {d?.gelar}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  if (assignedDosenIds.length === 0) {
                    showToast({
                      title: 'Pilih Dosen Pengampu',
                      message: 'Pilih minimal satu dosen pengampu mata kuliah terlebih dahulu.',
                      variant: 'warning',
                      category: 'sistem',
                    });
                    return;
                  }
                  assignDosenToCourse(selectedCourse.kode, assignedDosenIds, koordinatorId);
                  setIsAssignModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow"
              >
                Simpan & Ajukan ke Kaprodi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Verifikasi oleh Kaprodi */}
      {isVerifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-blue-600" />
              Verifikasi Kaprodi: {selectedCourse.kode}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ketua Program Studi S2 Pendidikan Dasar: <strong>Dr. Masnur, S.Pd., M.Pd.</strong>
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Telaah RPS & CPMK:
                </label>
                <textarea
                  rows={3}
                  value={kaprodiNote}
                  onChange={(e) => setKaprodiNote(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Berikan catatan kesesuaian kurikulum..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  verifyKurikulumKaprodi(selectedCourse.kode, false, kaprodiNote || 'RPS perlu diperbaiki.');
                  setIsVerifyModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold"
              >
                Minta Revisi
              </button>
              <button
                onClick={() => {
                  verifyKurikulumKaprodi(selectedCourse.kode, true, kaprodiNote);
                  setIsVerifyModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow"
              >
                Setujui & Teruskan ke Direktur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Validasi oleh Direktur Pascasarjana */}
      {isValidasiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Validasi Direktur Pascasarjana
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Direktur Program Pascasarjana: <strong>Dr. Drs. Yunus Busa, M.Si.</strong>
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nomor Surat Keputusan (SK) Penugasan:
                </label>
                <input
                  type="text"
                  value={skNumber}
                  onChange={(e) => setSkNumber(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Pengesahan Direktur:
                </label>
                <textarea
                  rows={2}
                  value={direkturNote}
                  onChange={(e) => setDirekturNote(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsValidasiModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  validateKurikulumDirektur(selectedCourse.kode, true, skNumber, direkturNote);
                  setIsValidasiModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow"
              >
                Sahkan & Terbitkan SK Penugasan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 4: Kelola Indikator RPS (P1-P16) & AI */}
      {isRpsAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full p-5 sm:p-6 border border-slate-200 dark:border-slate-700 shadow-2xl my-6 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Pemetaan Indikator CPL/CPMK per Pertemuan &amp; AI RPS
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  [{selectedCourse.kode}] {selectedCourse.nama} ({selectedCourse.sks} SKS · Semester {selectedCourse.semester})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRpsAiModalOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <RpsAiIndicatorPanel
              course={mataKuliahList.find((m) => m.kode === selectedCourse.kode) || selectedCourse}
              canEdit={userRole === 'kaprodi' || userRole === 'dosen'}
            />
          </div>
        </div>
      )}

      {/* Sync Success Toast */}
      {showSyncToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <div>
            <p className="font-black text-xs">Penugasan Dosen & Kurikulum Diperbarui</p>
            <p className="text-[11px] text-emerald-100">
              Data dosen pengampu mata kuliah berhasil dimuat dan disinkronkan dengan kurikulum terbaru.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
