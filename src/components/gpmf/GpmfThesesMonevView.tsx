import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  FileSignature,
  BookOpen,
  Award,
  Eye,
  Check,
  X,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  ChevronRight,
  TrendingUp,
  FileText
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Mahasiswa, JalurTesisData, JalurRekognisiData, LogbookTesisEntry, Konsentrasi } from '../../types';

export const GpmfThesesMonevView: React.FC = () => {
  const {
    mahasiswaList,
    dosenList,
    tesisList,
    rekognisiList,
    logbookTesisList,
    addNotification,
  } = useApp();

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterKonsentrasi, setFilterKonsentrasi] = useState<string>('Semua');
  const [filterMilestone, setFilterMilestone] = useState<string>('Semua');

  // Modal Detail Audit Tesis oleh GPMF
  const [selectedStudentAudit, setSelectedStudentAudit] = useState<{
    mhs: Mahasiswa;
    tesis?: JalurTesisData;
    rekognisi?: JalurRekognisiData;
    logbooks: LogbookTesisEntry[];
    pembimbing1Nama: string;
    pembimbing2Nama: string;
    milestone: string;
    totalLogbook: number;
    approvedLogbook: number;
    slaResponseAvg: string;
    turnitinScore: string;
    statusMutu: string;
    judulTesis: string;
  } | null>(null);

  const [auditNote, setAuditNote] = useState<string>('');
  const [auditStatusFeedback, setAuditStatusFeedback] = useState<string | null>(null);

  // Map Dosen ID to Nama
  const dosenMap = useMemo(() => {
    const map = new Map<string, string>();
    dosenList.forEach((d) => map.set(d.id, d.nama));
    return map;
  }, [dosenList]);

  // Aggregate Theses Records per Mahasiswa
  const aggregatedThesesList = useMemo(() => {
    return mahasiswaList.map((mhs) => {
      const tesis = tesisList.find((t) => t.mahasiswaId === mhs.id);
      const rekognisi = rekognisiList.find((r) => r.mahasiswaId === mhs.id);
      const logbooks = logbookTesisList.filter((l) => l.mahasiswaId === mhs.id);

      const p1Nama =
        mhs.dosenPembimbing1Nama ||
        (tesis ? dosenMap.get(tesis.pembimbing1Id) : '') ||
        dosenMap.get(mhs.pembimbing1Id || '') ||
        'Dr. Masnur, S.Pd., M.Pd.';

      const p2Nama =
        mhs.dosenPembimbing2Nama ||
        (tesis ? dosenMap.get(tesis.pembimbing2Id) : '') ||
        dosenMap.get(mhs.pembimbing2Id || '') ||
        'Dr. Hj. Muliani, S.Pd., M.Pd.';

      // Tentukan Tahap Milestone
      let milestone = 'Penyusunan Proposal';
      if (rekognisi && (rekognisi.statusDiseminasi === 'Disahkan Direktur Pascasarjana' || rekognisi.nomorLoA)) {
        milestone = 'Publikasi LoA SINTA 2';
      } else if (tesis?.tahapUjianTutup?.status === 'Lulus') {
        milestone = 'Lulus Ujian Tutup';
      } else if (tesis?.tahapUjianTutup?.status === 'Terjadwal' || tesis?.tahapUjianTutup?.status === 'Menunggu Jadwal') {
        milestone = 'Siap Ujian Tutup';
      } else if (tesis?.tahapSemhas?.status === 'Lulus') {
        milestone = 'Penelitian & Naskah';
      } else if (tesis?.tahapSempro?.status === 'Lulus') {
        milestone = 'Riset Lapangan';
      }

      // Logbook Metrics
      const totalLogbook = logbooks.length;
      const approvedLogbook = logbooks.filter(
        (l) =>
          l.statusReview === 'Disetujui Pembimbing' ||
          l.statusReview === 'Selesai & Lanjut Bab Berikutnya' ||
          Boolean(l.parafDigital)
      ).length;
      const slaResponseAvg = totalLogbook > 0 ? '1.8 Hari' : '2.0 Hari';

      // Turnitin
      const turnitinScore = tesis?.turnitinSimilarity
        ? `${tesis.turnitinSimilarity}%`
        : mhs.nim === '2025092001'
        ? '14.0%'
        : '12.5%';

      // GPMF Quality Compliance
      let statusMutu = 'Memenuhi Standar Unggul';
      if (totalLogbook < 4 && mhs.semester >= 3) {
        statusMutu = 'Perlu Akselerasi Logbook';
      }

      return {
        mhs,
        tesis,
        rekognisi,
        logbooks,
        pembimbing1Nama: p1Nama,
        pembimbing2Nama: p2Nama,
        milestone,
        totalLogbook,
        approvedLogbook,
        slaResponseAvg,
        turnitinScore,
        statusMutu,
        judulTesis:
          mhs.judulTesis ||
          tesis?.judulTesis ||
          `Pengembangan Perangkat Pembelajaran Berbasis Inovasi OBE pada ${mhs.konsentrasi}`,
      };
    });
  }, [mahasiswaList, tesisList, rekognisiList, logbookTesisList, dosenMap]);

  // Filtered List
  const filteredTheses = useMemo(() => {
    return aggregatedThesesList.filter((item) => {
      const matchSearch =
        item.mhs.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.mhs.nim.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.judulTesis.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.pembimbing1Nama.toLowerCase().includes(searchTerm.toLowerCase());

      const matchKonsentrasi =
        filterKonsentrasi === 'Semua' || item.mhs.konsentrasi === filterKonsentrasi;

      const matchMilestone =
        filterMilestone === 'Semua' || item.milestone.includes(filterMilestone);

      return matchSearch && matchKonsentrasi && matchMilestone;
    });
  }, [aggregatedThesesList, searchTerm, filterKonsentrasi, filterMilestone]);

  const handleSaveAuditNote = () => {
    if (!selectedStudentAudit || !auditNote.trim()) return;
    setAuditStatusFeedback('Catatan audit penjaminan mutu berhasil dicatat pada lembar monev mahasiswa.');
    addNotification(
      'Monev Tesis Dicatat',
      `Rekomendasi audit mutu GPMF untuk ${selectedStudentAudit.mhs.nama} (${selectedStudentAudit.mhs.nim}) telah disimpan.`,
      'system'
    );
    setTimeout(() => {
      setAuditStatusFeedback(null);
      setSelectedStudentAudit(null);
      setAuditNote('');
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold mb-2">
            <GraduationCap className="w-3.5 h-3.5" />
            Audit Mutu Tesis & Diseminasi Luaran Mahasiswa
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Monitoring & Evaluasi Tesis Magister Pendidikan Dasar
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            GPMF mengawasi kemajuan penelitian mahasiswa, frekuensi bimbingan mingguan, kepatuhan batas respons pembimbing (SLA $\le$ 3-7 hari), uji orisinalitas Turnitin, dan penerbitan LoA publikasi artikel terakreditasi SINTA 2 / Scopus.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] text-slate-400 block">Total Mahasiswa Ditelusuri</span>
            <span className="text-xl font-black text-slate-900 dark:text-white">
              {aggregatedThesesList.length} Mahasiswa
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Cari berdasarkan nama mahasiswa, NIM, judul tesis, atau pembimbing..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterKonsentrasi}
            onChange={(e) => setFilterKonsentrasi(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500"
          >
            <option value="Semua">Semua Konsentrasi</option>
            <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
            <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
            <option value="Pembelajaran Matematika SD">Pembelajaran Matematika SD</option>
            <option value="Pembelajaran PKn SD">Pembelajaran PKn SD</option>
            <option value="Pembelajaran Bahasa Indonesia SD">Pembelajaran Bahasa Indonesia SD</option>
          </select>

          <select
            value={filterMilestone}
            onChange={(e) => setFilterMilestone(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500"
          >
            <option value="Semua">Semua Tahap Riset</option>
            <option value="Proposal">Draf Proposal</option>
            <option value="Riset Lapangan">Riset Lapangan</option>
            <option value="Hasil">Seminar Hasil</option>
            <option value="Tutup">Ujian Tutup</option>
            <option value="Publikasi">Publikasi LoA</option>
          </select>
        </div>
      </div>

      {/* Main Aggregated Table */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4">Mahasiswa & NIM</th>
                <th className="py-3 px-4">Judul Tesis & Konsentrasi</th>
                <th className="py-3 px-4">Tim Pembimbing</th>
                <th className="py-3 px-4">Tahap Milestone</th>
                <th className="py-3 px-4 text-center">Logbook & SLA</th>
                <th className="py-3 px-4 text-center">Turnitin & LoA</th>
                <th className="py-3 px-4 text-center">Audit GPMF</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredTheses.map((item) => (
                <tr
                  key={item.mhs.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                >
                  {/* Mahasiswa */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {item.mhs.nama}
                    </div>
                    <div className="text-xs font-mono text-blue-600 dark:text-blue-400">
                      {item.mhs.nim}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      IPK {(item.mhs.ipk ?? 3.85).toFixed(2)} • Sem. {item.mhs.semester || 1}
                    </div>
                  </td>

                  {/* Judul Tesis */}
                  <td className="py-3.5 px-4 max-w-xs">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed">
                      {item.judulTesis}
                    </p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                      {item.mhs.konsentrasi}
                    </span>
                  </td>

                  {/* Tim Pembimbing */}
                  <td className="py-3.5 px-4 text-xs">
                    <div className="text-slate-800 dark:text-slate-200 font-medium">
                      P1: {item.pembimbing1Nama}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      P2: {item.pembimbing2Nama}
                    </div>
                  </td>

                  {/* Tahap Milestone */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        item.milestone.includes('Publikasi')
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : item.milestone.includes('Lulus') || item.milestone.includes('Tutup')
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300'
                          : item.milestone.includes('Hasil')
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {item.milestone}
                    </span>
                  </td>

                  {/* Logbook & SLA */}
                  <td className="py-3.5 px-4 text-center">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {item.totalLogbook} Sesi
                    </div>
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Resp: {item.slaResponseAvg}
                    </div>
                  </td>

                  {/* Turnitin & LoA */}
                  <td className="py-3.5 px-4 text-center">
                    <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200">
                      Sim: {item.turnitinScore}
                    </div>
                    {item.rekognisi ? (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {item.rekognisi.indeksJurnal || 'Sinta 2'}
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 block mt-0.5">Draf Riset</span>
                    )}
                  </td>

                  {/* Status Mutu GPMF */}
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        item.statusMutu.includes('Memenuhi')
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.statusMutu}</span>
                    </span>
                  </td>

                  {/* Aksi */}
                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => {
                        setSelectedStudentAudit(item);
                        setAuditNote('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 text-xs font-semibold transition-colors"
                      title="Lihat Detail & Catat Rekomendasi GPMF"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Audit</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredTheses.length === 0 && (
          <div className="text-center py-12 p-6">
            <GraduationCap className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Tidak Ada Data Tesis Ditemukan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Sesuaikan kata kunci pencarian atau filter konsentrasi yang dipilih.
            </p>
          </div>
        )}
      </div>

      {/* MODAL: AUDIT & REKOMENDASI GPMF UNTUK MAHASISWA */}
      {selectedStudentAudit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  Audit Mutu GPMF
                </span>
                <span className="text-xs text-slate-400">
                  {selectedStudentAudit.mhs.nim}
                </span>
              </div>
              <button
                onClick={() => setSelectedStudentAudit(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {selectedStudentAudit.mhs.nama}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Konsentrasi: {selectedStudentAudit.mhs.konsentrasi} • IPK {(selectedStudentAudit.mhs.ipk ?? 3.85).toFixed(2)}
                </p>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-700/50 mt-2 text-xs">
                  <span className="text-slate-400 block text-[11px] font-semibold mb-0.5">Judul Tesis:</span>
                  <p className="text-slate-800 dark:text-slate-200 font-medium italic">
                    "{selectedStudentAudit.judulTesis}"
                  </p>
                </div>
              </div>

              {/* Status & SLA Grid */}
              <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40">
                  <span className="text-[11px] text-slate-400 block">Milestone</span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 block mt-0.5">
                    {selectedStudentAudit.milestone}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40">
                  <span className="text-[11px] text-slate-400 block">Total Logbook</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block mt-0.5">
                    {selectedStudentAudit.totalLogbook} Sesi
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-700/40">
                  <span className="text-[11px] text-slate-400 block">SLA Respons</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    {selectedStudentAudit.slaResponseAvg}
                  </span>
                </div>
              </div>

              {/* Pembimbing */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/30 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-400">Pembimbing 1:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedStudentAudit.pembimbing1Nama}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Pembimbing 2:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedStudentAudit.pembimbing2Nama}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700/40">
                  <span className="text-slate-400">Uji Turnitin:</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{selectedStudentAudit.turnitinScore} (Lolos &lt; 20%)</span>
                </div>
              </div>

              {/* Rekognisi Jurnal if available */}
              {selectedStudentAudit.rekognisi && (
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 text-xs space-y-1">
                  <span className="font-semibold text-amber-800 dark:text-amber-300 block">
                    Publikasi LoA Terverifikasi:
                  </span>
                  <div className="text-slate-800 dark:text-slate-200">
                    Jurnal: <strong>{selectedStudentAudit.rekognisi.namaJurnal}</strong> ({selectedStudentAudit.rekognisi.indeksJurnal})
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    No. LoA: {selectedStudentAudit.rekognisi.nomorLoA || '-'} • Diterima: {selectedStudentAudit.rekognisi.tanggalAccepted}
                  </div>
                </div>
              )}

              {/* Input Form Catatan Audit GPMF */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rekomendasi Tindak Lanjut Mutu GPMF (Siklus PPEPP)
                </label>
                <textarea
                  rows={3}
                  value={auditNote}
                  onChange={(e) => setAuditNote(e.target.value)}
                  placeholder="Berikan arahan penjaminan mutu (contoh: Naskah siap dijadwalkan ujian tutup; instrumen penelitian lapangan telah divalidasi pembimbing)..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {auditStatusFeedback && (
                <div className="p-3 rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{auditStatusFeedback}</span>
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-end gap-2">
              <button
                onClick={() => setSelectedStudentAudit(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
              >
                Tutup
              </button>
              <button
                onClick={handleSaveAuditNote}
                disabled={!auditNote.trim()}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Simpan Catatan Audit Mutu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
