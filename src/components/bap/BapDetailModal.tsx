import React, { useState } from 'react';
import {
  X,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  PenTool,
  Printer,
  Sparkles,
  Users,
  Calendar,
  Building,
  CheckSquare,
  ShieldCheck,
  RefreshCw,
  BookOpen
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { PertemuanKuliah, MataKuliah, Dosen, Mahasiswa, DigitalSignatureInfo, UserRole } from '../../types';
import { DigitalSignatureModal } from '../common/DigitalSignatureModal';
import { printBapDanAbsensiGabungan } from '../../utils/export';
import {
  PrintPresensiFilterMeta,
  formatDosenFullName,
  resolveCourseLecturersTeam,
} from '../../utils/presensiHelpers';

interface BapDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  pertemuan: PertemuanKuliah;
  course: MataKuliah;
  dosen: Dosen;
  dosenList?: Dosen[];
  mahasiswaList: Mahasiswa[];
  userRole: UserRole;
  filterMeta?: PrintPresensiFilterMeta;
  onAutoPullPresensi: (pertemuanNomor: number) => void;
  onSignDosen: (pertemuanNomor: number, signatureInfo: DigitalSignatureInfo) => void;
  onValidasiKaprodi: (
    pertemuanNomor: number,
    decision: 'Disetujui' | 'Perlu Revisi',
    catatan: string,
    signatureInfo?: DigitalSignatureInfo
  ) => void;
}

export const BapDetailModal: React.FC<BapDetailModalProps> = ({
  isOpen,
  onClose,
  pertemuan,
  course,
  dosen,
  dosenList = [],
  mahasiswaList,
  userRole,
  filterMeta,
  onAutoPullPresensi,
  onSignDosen,
  onValidasiKaprodi,
}) => {
  const [showDosenSignModal, setShowDosenSignModal] = useState(false);
  const [showKaprodiSignModal, setShowKaprodiSignModal] = useState(false);
  const [kaprodiDecision, setKaprodiDecision] = useState<'Disetujui' | 'Perlu Revisi'>('Disetujui');
  const [kaprodiNote, setKaprodiNote] = useState('');
  const [isPulling, setIsPulling] = useState(false);

  if (!isOpen) return null;

  const bap = pertemuan.bap;
  const noBap = bap?.nomorBap || `BAP/${course.kode}/P${pertemuan.nomorPertemuan.toString().padStart(2, '0')}/UNIMEN/2026`;

  // Calculate stats from attendance list
  const totalMhs = mahasiswaList.length || 6;
  const hadirCount = bap?.jumlahMahasiswaHadir ?? pertemuan.presensiList.filter((r) => r.status === 'Hadir').length;
  const izinCount = bap?.jumlahIzin ?? pertemuan.presensiList.filter((r) => r.status === 'Izin').length;
  const sakitCount = bap?.jumlahSakit ?? pertemuan.presensiList.filter((r) => r.status === 'Sakit').length;
  const alpaCount = bap?.jumlahAlpa ?? Math.max(0, totalMhs - (hadirCount + izinCount + sakitCount));
  const persentase = totalMhs > 0 ? Math.round((hadirCount / totalMhs) * 100) : 100;

  const handlePullPresensi = () => {
    setIsPulling(true);
    setTimeout(() => {
      onAutoPullPresensi(pertemuan.nomorPertemuan);
      setIsPulling(false);
    }, 400);
  };

  const handleOpenKaprodiSign = (decision: 'Disetujui' | 'Perlu Revisi') => {
    setKaprodiDecision(decision);
    if (decision === 'Disetujui') {
      setShowKaprodiSignModal(true);
    } else {
      // If revision, prompt note without requiring signature
      if (!kaprodiNote.trim()) {
        alert('Silakan tuliskan catatan perbaikan atau alasan revisi BAP terlebih dahulu.');
        return;
      }
      onValidasiKaprodi(pertemuan.nomorPertemuan, 'Perlu Revisi', kaprodiNote.trim());
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col text-slate-900 dark:text-slate-100 my-auto">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-400">
              <FileText className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-teal-600 text-white">
                  BAP Resmi
                </span>
                <span className="text-xs font-mono text-slate-500">{noBap}</span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                Berita Acara Perkuliahan: Pertemuan Ke-{pertemuan.nomorPertemuan}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printBapDanAbsensiGabungan(course, pertemuan, mahasiswaList, dosen, filterMeta)}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              title="Cetak Berita Acara & Daftar Hadir Resmi (3 Penandatangan QR)"
            >
              <Printer className="w-4 h-4 text-teal-600" />
              <span className="hidden sm:inline">Cetak Dokumen</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Top Banner: Auto-Pull from Presensi Indicator */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 to-emerald-500/10 border border-teal-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-3">
              <span className="p-2 rounded-xl bg-teal-600 text-white shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h4 className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                  Sinkronisasi Otomatis dari Log Presensi Dosen
                  {bap?.autoPulledFromPresensi && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      Tersinkron
                    </span>
                  )}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Sistem otomatis mengagregasi data daftar hadir mahasiswa, waktu scan check-in QR dinamis, pokok materi RPS, dan persentase partisipasi kelas.
                  {bap?.waktuPenarikanPresensi && (
                    <span className="block text-[10px] text-teal-600 dark:text-teal-400 font-mono mt-0.5">
                      Terakhir ditarik: {bap.waktuPenarikanPresensi}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePullPresensi}
              disabled={isPulling}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPulling ? 'animate-spin' : ''}`} />
              <span>{isPulling ? 'Menarik Data...' : 'Tarik Ulang dari Presensi'}</span>
            </button>
          </div>

          {/* Academic Info & Attendance Stat Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Mata Kuliah
              </span>
              <span className="text-xs font-black text-slate-900 dark:text-white block mt-0.5 truncate" title={course.nama}>
                [{course.kode}] {course.nama}
              </span>
              <span className="text-[11px] text-slate-500">Semester {course.semester} • {course.sks} SKS</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Dosen Pengampu
              </span>
              <span className="text-xs font-black text-slate-900 dark:text-white block mt-0.5 truncate">
                {bap?.dosenPengampuNama || `${dosen.nama}, ${dosen.gelar}`}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">NIDN: {bap?.dosenPengampuNidn || dosen.nidn}</span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Waktu & Ruang Kuliah
              </span>
              <span className="text-xs font-black text-slate-900 dark:text-white block mt-0.5">
                {pertemuan.tanggal}
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                {pertemuan.waktuMulai} - {pertemuan.waktuSelesai} ({pertemuan.ruang})
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Tingkat Kehadiran
              </span>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-lg font-black text-emerald-600">{persentase}%</span>
                <span className="text-[10px] text-slate-500 font-mono">({hadirCount}/{totalMhs} Mhs)</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5 font-semibold">
                <span className="text-emerald-600">H: {hadirCount}</span>
                <span className="text-amber-600">I: {izinCount}</span>
                <span className="text-blue-600">S: {sakitCount}</span>
                <span className="text-rose-600">A: {alpaCount}</span>
              </div>
            </div>
          </div>

          {/* Materi & CPMK Details */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-teal-600" />
              Materi & Capaian Pembelajaran Perkuliahan
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Materi Pokok / Pokok Bahasan RPS:
                </label>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 font-bold text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80">
                  {bap?.materiPokok || pertemuan.topik}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Sub-Materi & Capaian CPMK:
                </label>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  {bap?.subMateriCpmk || pertemuan.subTopik}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Metode Pembelajaran:
                </label>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  {bap?.metodePembelajaran || 'Case Method / Problem-Based Learning'}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 block mb-1">
                  Media & Sumber Belajar:
                </label>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80">
                  {bap?.mediaPembelajaran || 'LMS Pascasarjana UNIMEN & Smart Classroom'}
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">
                Catatan Evaluasi / Ketercapaian Pembelajaran:
              </label>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 leading-relaxed text-xs">
                {bap?.catatanEvaluasi || 'Perkuliahan tatap muka terlaksana secara lancar sesuai RPS dan CPMK.'}
              </div>
            </div>
          </div>

          {/* Snapshot Presensi Mahasiswa yang Ditarik Otomatis */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-teal-600" />
                Log Presensi Mahasiswa Pertemuan Ke-{pertemuan.nomorPertemuan} ({mahasiswaList.length} Mahasiswa)
              </h3>
              <span className="text-[11px] text-slate-500">
                Tingkat Kehadiran: <strong className="text-emerald-600 font-bold">{persentase}%</strong>
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-3 text-center w-10">No</th>
                    <th className="py-2.5 px-3">Nama Mahasiswa</th>
                    <th className="py-2.5 px-3 font-mono">NIM</th>
                    <th className="py-2.5 px-3">Konsentrasi</th>
                    <th className="py-2.5 px-3 text-center">Status Kehadiran</th>
                    <th className="py-2.5 px-3 text-center">Waktu Presensi</th>
                    <th className="py-2.5 px-3">Metode Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mahasiswaList.map((mhs, idx) => {
                    const snap = bap?.presensiSnapshot?.find((s) => s.mahasiswaId === mhs.id);
                    const record = pertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
                    const status = snap?.status || record?.status || 'Alpa';
                    const waktu = snap?.waktuPresensi || record?.waktuPresensi || (status === 'Hadir' ? '08:15 WITA' : '-');
                    const metode = snap?.metode || record?.metode || 'Presensi Digital UNIMEN';

                    return (
                      <tr key={mhs.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                        <td className="py-2 px-3 text-center text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">{mhs.nama}</td>
                        <td className="py-2 px-3 font-mono text-slate-500">{mhs.nim}</td>
                        <td className="py-2 px-3 text-slate-500">{mhs.konsentrasi}</td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              status === 'Hadir'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : status === 'Izin'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : status === 'Sakit'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-500">{waktu}</td>
                        <td className="py-2 px-3 text-slate-500 text-[11px]">{metode}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* TRI-PARTITE DIGITAL SIGNATURE & QR VALIDATION SECTION (DOSEN PENGAMPU, KAPRODI, DIREKTUR) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {(() => {
              const team =
                filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
                  ? filterMeta.timDosenList
                  : resolveCourseLecturersTeam(course, dosenList, dosen);
              const isTeam = team.length > 1;
              const dosenDisplayNama = bap?.dosenPengampuNama || formatDosenFullName(team[0] || dosen);
              const dosenDisplayNidn = bap?.dosenPengampuNidn || team[0]?.nidn || dosen.nidn;

              return (
                <>
                  {/* 1. Tanda Tangan & QR Code Dosen Pengampu */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        1. Dosen Pengampu
                      </span>
                      {bap?.tandaTanganDosen ? (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3" />
                          Ditandatangani
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          Menunggu TTD
                        </span>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between text-center p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                      <div className="min-h-[44px] flex flex-col justify-center">
                        <div className="text-[11px] text-slate-500 font-medium">
                          {isTeam ? `Tim Dosen Pengampu (${team.length} Dosen):` : 'Dosen Pengampu Mata Kuliah:'}
                        </div>
                        <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 leading-snug">
                          {dosenDisplayNama}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          NIDN: {dosenDisplayNidn}
                        </div>
                      </div>

                      <div className="my-2.5 py-2.5 border-y border-dashed border-slate-200 dark:border-slate-700 flex-1 flex flex-col items-center justify-center">
                        {!isTeam ? (
                          <>
                            <div className="p-2 bg-white rounded-xl border border-slate-300 shadow-xs">
                              <QRCodeSVG
                                value={`UNIMEN|${noBap}|DOSEN|${dosenDisplayNidn}|P${pertemuan.nomorPertemuan}|${(
                                  bap?.tandaTanganDosen?.certificateHash ||
                                  `DSN-${course.kode}-${dosenDisplayNidn}`
                                ).slice(0, 14)}`}
                                size={72}
                                level="M"
                                fgColor="#0f172a"
                                bgColor="#ffffff"
                              />
                            </div>
                            <span className="text-[8.5px] font-mono text-slate-600 dark:text-slate-300 font-bold mt-1.5 tracking-wide">
                              {bap?.tandaTanganDosen?.signedAt
                                ? `✓ ${bap.tandaTanganDosen.signedAt}`
                                : 'e-Sign Terverifikasi · Dosen'}
                            </span>
                          </>
                        ) : (
                          <div className="grid grid-cols-2 gap-2.5 w-full">
                            {team.map((dsn, idx) => (
                              <div key={dsn.id} className="flex flex-col items-center text-center min-w-0">
                                <div className="p-1.5 bg-white rounded-lg border border-slate-300 shadow-xs">
                                  <QRCodeSVG
                                    value={`UNIMEN|${noBap}|DOSEN|${dsn.nidn}|P${pertemuan.nomorPertemuan}|${(
                                      idx === 0 && bap?.tandaTanganDosen?.certificateHash
                                        ? bap.tandaTanganDosen.certificateHash
                                        : `DSN-${course.kode}-${dsn.nidn}`
                                    ).slice(0, 14)}`}
                                    size={58}
                                    level="M"
                                    fgColor="#0f172a"
                                    bgColor="#ffffff"
                                  />
                                </div>
                                <span
                                  className="text-[9px] font-bold text-slate-700 dark:text-slate-300 mt-1 w-full truncate"
                                  title={formatDosenFullName(dsn)}
                                >
                                  {dsn.nama}
                                </span>
                                <span className="text-[8px] font-mono text-slate-400">
                                  {dsn.nidn}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowDosenSignModal(true)}
                        className="w-full py-2.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>
                          {bap?.tandaTanganDosen ? 'Perbarui TTD Digital' : 'TTD Digital Dosen'}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}

            {/* 2. Pengesahan & QR Code Kaprodi */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  2. Ketua Program Studi
                </span>
                {bap?.validasiKaprodi?.status === 'Divalidasi Kaprodi' ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1 whitespace-nowrap">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Tervalidasi
                  </span>
                ) : bap?.validasiKaprodi?.status === 'Perlu Revisi' ? (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800 flex items-center gap-1 whitespace-nowrap">
                    <AlertCircle className="w-3 h-3 text-rose-600" />
                    Revisi
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1 whitespace-nowrap">
                    <Clock className="w-3 h-3 text-amber-600" />
                    Menunggu
                  </span>
                )}
              </div>

              <div className="flex-1 flex flex-col justify-between text-center p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="min-h-[44px] flex flex-col justify-center">
                  <div className="text-[11px] text-slate-500 font-medium">Ka. Prodi S2 Pendidikan Dasar:</div>
                  <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 leading-snug">
                    Dr. Masnur, S.Pd., M.Pd.
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    NIDN: 0912058501
                  </div>
                </div>

                <div className="my-2.5 py-2.5 border-y border-dashed border-slate-200 dark:border-slate-700 flex-1 flex flex-col items-center justify-center">
                  <div className="p-2 bg-white rounded-xl border border-emerald-300 shadow-xs">
                    <QRCodeSVG
                      value={`UNIMEN|${noBap}|KAPRODI|0912058501|P${pertemuan.nomorPertemuan}|${(
                        bap?.validasiKaprodi?.tandaTanganDigital?.certificateHash ||
                        `KAP-${course.kode}-0912058501`
                      ).slice(0, 14)}`}
                      size={72}
                      level="M"
                      fgColor="#065f46"
                      bgColor="#ffffff"
                    />
                  </div>
                  <span className="text-[8.5px] font-mono text-emerald-700 dark:text-emerald-400 font-bold mt-1.5 tracking-wide">
                    {bap?.validasiKaprodi?.validatedAt || 'e-Sign Terverifikasi · Kaprodi'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={kaprodiNote}
                  onChange={(e) => setKaprodiNote(e.target.value)}
                  placeholder="Catatan validasi Kaprodi..."
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenKaprodiSign('Disetujui')}
                    className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Validasi &amp; TTD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenKaprodiSign('Perlu Revisi')}
                    className="py-2 px-2.5 rounded-xl border border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-bold text-xs transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    title="Minta dosen melakukan revisi"
                  >
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Revisi</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Pengesahan & QR Code Direktur Program Pascasarjana */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  3. Direktur Pascasarjana
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 flex items-center gap-1 whitespace-nowrap">
                  <ShieldCheck className="w-3 h-3 text-indigo-600" />
                  Pengesahan QR
                </span>
              </div>

              <div className="flex-1 flex flex-col justify-between text-center p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="min-h-[44px] flex flex-col justify-center">
                  <div className="text-[11px] text-slate-500 font-medium">Direktur Program Pascasarjana:</div>
                  <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 leading-snug">
                    Dr. Drs. Yunus Busa, M.Si.
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    NIDN: 0915116701
                  </div>
                </div>

                <div className="my-2.5 py-2.5 border-y border-dashed border-slate-200 dark:border-slate-700 flex-1 flex flex-col items-center justify-center">
                  <div className="p-2 bg-white rounded-xl border border-indigo-300 shadow-xs">
                    <QRCodeSVG
                      value={`UNIMEN|${noBap}|DIREKTUR|0915116701|P${pertemuan.nomorPertemuan}|${(
                        bap?.tandaTanganDirektur?.certificateHash ||
                        `DIR-${course.kode}-0915116701`
                      ).slice(0, 14)}`}
                      size={72}
                      level="M"
                      fgColor="#1e3a8a"
                      bgColor="#ffffff"
                    />
                  </div>
                  <span className="text-[8.5px] font-mono text-indigo-700 dark:text-indigo-400 font-bold mt-1.5 tracking-wide">
                    e-Sign Terverifikasi · Direktur
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 text-[11px] text-indigo-900 dark:text-indigo-200 leading-relaxed">
                Otomatis tersemat pada seluruh dokumen cetak/PDF Presensi dan Berita Acara Perkuliahan bersama QR Dosen Pengampu &amp; Kaprodi.
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Dokumen Terenkripsi & Terverifikasi di Pangkalan Data UNIMEN</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition cursor-pointer"
          >
            Tutup Lembar BAP
          </button>
        </div>
      </div>

      {/* Signature Modal: Dosen */}
      {showDosenSignModal && (
        <DigitalSignatureModal
          isOpen={showDosenSignModal}
          onClose={() => setShowDosenSignModal(false)}
          onSaveSignature={(sig) => onSignDosen(pertemuan.nomorPertemuan, sig)}
          signerName={bap?.dosenPengampuNama || `${dosen.nama}, ${dosen.gelar}`}
          signerIdentity={bap?.dosenPengampuNidn || dosen.nidn}
          signerRoleTitle="Dosen Pengampu Mata Kuliah"
          documentTitle={`BAP Pertemuan Ke-${pertemuan.nomorPertemuan} [${course.kode}]`}
          initialSignatureData={bap?.tandaTanganDosen?.signatureData}
        />
      )}

      {/* Signature Modal: Kaprodi */}
      {showKaprodiSignModal && (
        <DigitalSignatureModal
          isOpen={showKaprodiSignModal}
          onClose={() => setShowKaprodiSignModal(false)}
          onSaveSignature={(sig) => {
            onValidasiKaprodi(pertemuan.nomorPertemuan, 'Disetujui', kaprodiNote.trim(), sig);
            setShowKaprodiSignModal(false);
          }}
          signerName="Dr. Masnur, S.Pd., M.Pd."
          signerIdentity="0912058501"
          signerRoleTitle="Ketua Program Studi S2 Pendidikan Dasar"
          documentTitle={`Pengesahan BAP Pertemuan Ke-${pertemuan.nomorPertemuan} [${course.kode}]`}
          initialSignatureData={bap?.validasiKaprodi?.tandaTanganDigital?.signatureData}
        />
      )}
    </div>
  );
};

export default BapDetailModal;
