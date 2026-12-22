import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  LineChart as LineChartIcon,
  TrendingUp,
  Award,
  FileSpreadsheet,
  Printer,
  Edit3,
  CheckCircle2,
  BarChart2,
  BookOpen,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  exportNilaiToCsv,
  printPdfDocument,
  printFormulirNilaiAkhirOfficial,
  printPortofolioCplRpsOfficial,
} from '../utils/export';
import { UnifiedGradingInterface } from './UnifiedGradingInterface';
import { RpsAiIndicatorPanel } from './kurikulum/RpsAiIndicatorPanel';
import {
  getCourseClassCpmkCplSummary,
  getCourseCpmkMeta,
  getCourseIndikatorPertemuan,
  getCourseLecturersLabel,
  getCoursePrimaryLecturer,
  getCourseRpsWeights,
  getStudentNilaiForCourse,
} from '../utils/rpsCpmkCalculator';

export const AssessmentView: React.FC = () => {
  const {
    activeCourse,
    mataKuliahList,
    selectedCourseKode,
    setSelectedCourseKode,
    mahasiswaList,
    nilaiMahasiswaList,
    unggahanTugasList,
    updateNilaiPertemuan,
    userRole,
    dosenList,
    showToast,
  } = useApp();

  const currentDosen = useMemo(
    () => getCoursePrimaryLecturer(activeCourse, dosenList),
    [activeCourse, dosenList]
  );
  const lecturersLabel = useMemo(
    () => getCourseLecturersLabel(activeCourse, dosenList),
    [activeCourse, dosenList]
  );
  const rpsWeights = useMemo(() => getCourseRpsWeights(activeCourse), [activeCourse]);
  const cpmkMeta = useMemo(() => getCourseCpmkMeta(activeCourse), [activeCourse]);
  const meetingIndicators = useMemo(
    () => getCourseIndikatorPertemuan(activeCourse),
    [activeCourse]
  );

  const [selectedMhsId, setSelectedMhsId] = useState<string>(mahasiswaList[0]?.id || '');
  const [activeRubrikTab, setActiveRubrikTab] = useState<
    'evaluasi-rps' | 'indikator-rps' | 'unified-tugas' | 'perkembangan' | 'cpmk' | 'rubrik'
  >('evaluasi-rps');
  const [editScoreModal, setEditScoreModal] = useState<{ open: boolean; pertemuan: number } | null>(
    null
  );

  // Edit modal inputs
  const [keaktifanInput, setKeaktifanInput] = useState<number>(85);
  const [tugasInput, setTugasInput] = useState<number>(85);
  const [kuisInput, setKuisInput] = useState<number>(85);
  const [catatanInput, setCatatanInput] = useState<string>('');

  const selectedMhsIdx = Math.max(
    0,
    mahasiswaList.findIndex((m) => m.id === selectedMhsId)
  );
  const selectedMhs = mahasiswaList[selectedMhsIdx] || mahasiswaList[0];

  const selectedComputedNilai = useMemo(() => {
    if (!selectedMhs) return null;
    return getStudentNilaiForCourse(
      activeCourse,
      selectedMhs,
      selectedMhsIdx,
      nilaiMahasiswaList,
      unggahanTugasList
    );
  }, [activeCourse, selectedMhs, selectedMhsIdx, nilaiMahasiswaList, unggahanTugasList]);

  const classSummary = useMemo(
    () =>
      getCourseClassCpmkCplSummary(
        activeCourse,
        mahasiswaList,
        nilaiMahasiswaList,
        unggahanTugasList
      ),
    [activeCourse, mahasiswaList, nilaiMahasiswaList, unggahanTugasList]
  );

  const studentComputedRows = useMemo(
    () =>
      mahasiswaList.map((mhs, idx) => ({
        mhs,
        computed: getStudentNilaiForCourse(
          activeCourse,
          mhs,
          idx,
          nilaiMahasiswaList,
          unggahanTugasList
        ),
      })),
    [activeCourse, mahasiswaList, nilaiMahasiswaList, unggahanTugasList]
  );

  // Open edit score modal
  const handleOpenEditPertemuan = (pNo: number) => {
    const pData = selectedComputedNilai?.nilaiPertemuanList.find((x) => x.pertemuan === pNo);
    setKeaktifanInput(pData?.nilaiKeaktifan ?? 85);
    setTugasInput(pData?.nilaiTugas ?? 85);
    setKuisInput(pData?.nilaiKuis ?? 85);
    setCatatanInput(pData?.catatanEvaluasi || '');
    setEditScoreModal({ open: true, pertemuan: pNo });
  };

  const handleSaveScore = () => {
    if (!editScoreModal || !selectedMhs) return;
    updateNilaiPertemuan(
      selectedMhs.id,
      editScoreModal.pertemuan,
      Number(keaktifanInput),
      Number(tugasInput),
      Number(kuisInput),
      catatanInput,
      activeCourse.kode
    );
    showToast({
      title: 'Nilai Pertemuan Disimpan',
      message: `Skor P${editScoreModal.pertemuan} (${activeCourse.kode}) untuk ${selectedMhs.nama} diperbarui.`,
      variant: 'success',
      category: 'sistem',
    });
    setEditScoreModal(null);
  };

  // Trend data for 1-16 meetings
  const meetingTrendData = Array.from({ length: 16 }, (_, i) => {
    const pNo = i + 1;
    const item = selectedComputedNilai?.nilaiPertemuanList.find((x) => x.pertemuan === pNo);
    const score = item
      ? Math.round((item.nilaiKeaktifan + item.nilaiTugas + (item.nilaiKuis || 85)) / 3)
      : null;
    const indicator = meetingIndicators.find((ind) => ind.pertemuanKe === pNo);
    return {
      pertemuan: pNo,
      score,
      item,
      indicator,
    };
  });

  const activeModalIndicator = editScoreModal
    ? meetingIndicators.find((ind) => ind.pertemuanKe === editScoreModal.pertemuan)
    : undefined;

  const handlePrintPdfNilai = () => {
    const html = `
      <div class="doc-title">
        <h4>REKAPITULASI PENILAIAN CAPAIAN CPMK &amp; GRAFIK PERKEMBANGAN</h4>
        <p>Mata Kuliah: <strong>[${activeCourse.kode}] ${activeCourse.nama} (${activeCourse.sks} SKS · Smt ${activeCourse.semester})</strong></p>
        <p style="font-size: 9pt; margin: 2px 0;">Dosen Pengampu: <strong>${lecturersLabel}</strong></p>
        <span>Ambang Batas Kelulusan: Nilai B (70.0) • Kurikulum Berbasis OBE KKNI Level 8</span>
      </div>

      <table>
        <thead>
          <tr>
            <th width="5%">No</th>
            <th width="14%">NIM</th>
            <th width="25%">Nama Mahasiswa</th>
            <th width="14%">Partisipasi (${rpsWeights.partisipasi}%)</th>
            <th width="10%">UTS (${rpsWeights.uts}%)</th>
            <th width="10%">UAS (${rpsWeights.uas}%)</th>
            <th width="12%">Nilai Akhir</th>
            <th width="10%">Huruf</th>
          </tr>
        </thead>
        <tbody>
          ${studentComputedRows
            .map(
              ({ mhs, computed }, idx) => `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="text-center">${mhs.nim}</td>
                <td><strong>${mhs.nama}</strong></td>
                <td class="text-center">${computed.partisipasi.toFixed(1)}</td>
                <td class="text-center">${computed.uts.toFixed(1)}</td>
                <td class="text-center">${computed.uas.toFixed(1)}</td>
                <td class="text-center" style="font-weight: bold; color: #166534;">${computed.nilaiAkhirAngka.toFixed(1)}</td>
                <td class="text-center" style="font-weight: bold;">${computed.hurufMutu}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>

      <div style="margin-top: 16px;">
        <h5 style="margin: 0 0 6px 0; text-transform: uppercase;">Komposisi Bobot Evaluasi RPS [${activeCourse.kode}]</h5>
        <p style="font-size: 9.5pt; color: #444;">
          Partisipasi (${rpsWeights.partisipasi}%), Tugas T1 (${rpsWeights.tugas1}%), UTS (${rpsWeights.uts}%), Tugas T2 (${rpsWeights.tugas2}%), Proyek T3 (${rpsWeights.proyekT3}%), dan UAS (${rpsWeights.uas}%).
        </p>
      </div>
    `;

    printPdfDocument(`Rekap_Nilai_${activeCourse.kode}`, html);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <LineChartIcon className="w-6 h-6 text-emerald-600" />
            Penilaian Ketercapaian CPL/CPMK &amp; Indikator RPS
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Pengukuran per mata kuliah sesuai RPS dosen pengampu · Capaian CPL/CPMK OBE · Analisis AI Indikator P1–P16 · Ekspor Resmi
          </p>
        </div>

        {/* Course Dropdown */}
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-slate-500 hidden sm:inline">Mata Kuliah:</label>
          <select
            value={selectedCourseKode}
            onChange={(e) => setSelectedCourseKode(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-emerald-500 max-w-xs sm:max-w-sm"
          >
            {mataKuliahList.map((m) => (
              <option key={m.kode} value={m.kode}>
                [{m.kode}] {m.nama} ({m.sks} SKS · Smt {m.semester})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Toolbar: Export & Print */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              printPortofolioCplRpsOfficial(
                activeCourse,
                mahasiswaList,
                nilaiMahasiswaList,
                currentDosen,
                dosenList,
                unggahanTugasList
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition cursor-pointer"
            title={`Cetak Portofolio Evaluasi Ketercapaian CPL & CPMK (${activeCourse.kode})`}
          >
            <Award className="w-4 h-4" />
            Portofolio CPL/CPMK (Format RPS)
          </button>

          <button
            type="button"
            onClick={() =>
              printFormulirNilaiAkhirOfficial(
                activeCourse,
                mahasiswaList,
                nilaiMahasiswaList,
                currentDosen,
                dosenList,
                unggahanTugasList
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer"
            title="Cetak Formulir Nilai Akhir Mahasiswa Dokumen Mutu ISO UNIMEN"
          >
            <Printer className="w-4 h-4" />
            Formulir Nilai Akhir (Resmi UNIMEN)
          </button>

          <button
            type="button"
            onClick={() =>
              exportNilaiToCsv(
                activeCourse,
                mahasiswaList,
                nilaiMahasiswaList,
                unggahanTugasList,
                dosenList
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition cursor-pointer"
            title="Ekspor CSV Lengkap 6 Komponen RPS & Skor CPMK/CPL"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Ekspor Nilai RPS (CSV)
          </button>

          <button
            type="button"
            onClick={handlePrintPdfNilai}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />
            Rekap Singkat
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveRubrikTab('evaluasi-rps')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeRubrikTab === 'evaluasi-rps'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Rekap 6 Komponen RPS &amp; CPL
          </button>
          <button
            type="button"
            onClick={() => setActiveRubrikTab('indikator-rps')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeRubrikTab === 'indikator-rps'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Indikator RPS &amp; AI (P1–P16)
          </button>
          <button
            type="button"
            onClick={() => setActiveRubrikTab('unified-tugas')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
              activeRubrikTab === 'unified-tugas'
                ? 'bg-slate-900 dark:bg-slate-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Penyerahan Tugas (5 Jenis)
          </button>
          <button
            type="button"
            onClick={() => setActiveRubrikTab('perkembangan')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap cursor-pointer ${
              activeRubrikTab === 'perkembangan'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Grafik 16 Pertemuan
          </button>
          <button
            type="button"
            onClick={() => setActiveRubrikTab('cpmk')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap cursor-pointer ${
              activeRubrikTab === 'cpmk'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Ketercapaian CPMK
          </button>
          <button
            type="button"
            onClick={() => setActiveRubrikTab('rubrik')}
            className={`px-3 py-1.5 rounded-md transition whitespace-nowrap cursor-pointer ${
              activeRubrikTab === 'rubrik'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Rubrik Baku R1–R8
          </button>
        </div>
      </div>

      {/* TAB UTAMA: Rekapitulasi 6 Komponen RPS & Portofolio Ketercapaian CPL/CPMK */}
      {activeRubrikTab === 'evaluasi-rps' && (
        <div className="space-y-6">
          {/* Header Banner Penilaian Sesuai Dokumen RPS Mata Kuliah Aktif */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-6 rounded-xl border border-emerald-700/40">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-500/20 text-emerald-200 text-xs font-semibold border border-emerald-400/30 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Format Penilaian &amp; Portofolio Selaras RPS ({activeCourse.kode})
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                  {activeCourse.nama} ({activeCourse.sks} SKS)
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100/85 mt-1 max-w-3xl">
                  RPS OBE KKNI Level 8 · 6 Komponen Evaluasi MK ini: Partisipasi ({rpsWeights.partisipasi}%), Tugas T1 ({rpsWeights.tugas1}%), UTS ({rpsWeights.uts}%), Tugas T2 ({rpsWeights.tugas2}%), Proyek T3 ({rpsWeights.proyekT3}%), UAS ({rpsWeights.uas}%) · Kelulusan Minimal B (70.00).
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-emerald-200">
                  <span>
                    Dosen Pengampu: <strong>{lecturersLabel}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Semester: <strong>{activeCourse.semester}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    CPL Terkait: <strong>{(activeCourse.cplTerkait || []).join(', ') || 'CPL-1, CPL-2'}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-row md:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    printPortofolioCplRpsOfficial(
                      activeCourse,
                      mahasiswaList,
                      nilaiMahasiswaList,
                      currentDosen,
                      dosenList,
                      unggahanTugasList
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  Cetak Portofolio CPL (RPS)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printFormulirNilaiAkhirOfficial(
                      activeCourse,
                      mahasiswaList,
                      nilaiMahasiswaList,
                      currentDosen,
                      dosenList,
                      unggahanTugasList
                    )
                  }
                  className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition border border-white/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Cetak Formulir Mutu ISO
                </button>
              </div>
            </div>
          </div>

          {/* Tabel Rekapitulasi 6 Komponen Nilai Mahasiswa Sesuai Format RPS */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-800/30">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart2 className="w-5 h-5 text-emerald-600" />
                  Rekapitulasi 6 Komponen Evaluasi &amp; Nilai Akhir ({activeCourse.kode})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perhitungan otomatis bobot RPS mata kuliah ini menuju Nilai Akhir Angka, Nilai Mutu (0–4), dan Huruf Mutu.
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums font-semibold px-3 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {classSummary.passRate}% Mahasiswa Kompeten (≥ 70.00 / B) · Rerata: {classSummary.avgNilaiAkhir.toFixed(1)}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="py-3 px-3 text-center w-10">No</th>
                    <th className="py-3 px-3">Mahasiswa</th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      Partisipasi
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.partisipasi}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      Tugas 1 (T1)
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.tugas1}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      UTS
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.uts}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      Tugas 2 (T2)
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.tugas2}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      Proyek T3
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.proyekT3}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center font-mono tabular-nums">
                      UAS
                      <br />
                      <span className="text-[10px] text-emerald-600 lowercase font-bold">
                        {rpsWeights.uas}%
                      </span>
                    </th>
                    <th className="py-3 px-2 text-center bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 font-black font-mono tabular-nums">
                      Nilai Akhir
                      <br />
                      <span className="text-[10px] text-emerald-600 font-bold">100%</span>
                    </th>
                    <th className="py-3 px-2 text-center">Mutu</th>
                    <th className="py-3 px-2 text-center font-black">Huruf</th>
                    <th className="py-3 px-3 text-center">Status S2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studentComputedRows.map(({ mhs, computed }, idx) => (
                    <tr
                      key={mhs.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-3 text-center text-slate-400 font-mono tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-800 dark:text-slate-100">{mhs.nama}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {mhs.nim} · {mhs.konsentrasi}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.partisipasi.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.tugas1.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.uts.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.tugas2.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.proyekT3.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                        {computed.uas.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-black text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20">
                        {computed.nilaiAkhirAngka.toFixed(1)}
                      </td>
                      <td className="py-3 px-2 text-center font-mono tabular-nums font-bold text-slate-600 dark:text-slate-400">
                        {computed.nilaiMutu.toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-center font-black text-xs text-slate-900 dark:text-white">
                        {computed.hurufMutu}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                            computed.isLulus
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300'
                          }`}
                        >
                          {computed.isLulus ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Lulus S2
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3" /> Remedial
                            </>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Matriks Ketercapaian CPMK Dinamis Sesuai Mata Kuliah Aktif */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {classSummary.cpmkClassAvg.map((cm, idx) => {
              const metaItem = cpmkMeta[idx];
              const isMet = cm.avgSkor >= 70;
              return (
                <div
                  key={cm.cpmkKode}
                  className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-mono font-bold">
                        {cm.cpmkKode} (Bobot: {cm.bobotPersen}%)
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {cm.cplKode} · {cm.level}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 mt-2 leading-snug">
                      {cm.deskripsi}
                    </h4>
                    {metaItem && (
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                        {metaItem.subCpmkRange} · Sumber: {metaItem.komponenSumber}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-slate-500 font-medium">Rata-rata Kelas:</span>
                      <span className="font-mono tabular-nums font-black text-emerald-600 text-sm">
                        {cm.avgSkor.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.min(100, cm.avgSkor)}%` }}
                      />
                    </div>
                    <div
                      className={`mt-2 text-[10px] font-bold flex items-center gap-1 ${
                        isMet ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />{' '}
                      {isMet ? 'Terlampaui (Target: ≥ 70.00)' : 'Perlu Penguatan (< 70.00)'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: Indikator RPS & AI per Pertemuan (P1-P16) */}
      {activeRubrikTab === 'indikator-rps' && (
        <RpsAiIndicatorPanel
          course={activeCourse}
          canEdit={userRole === 'dosen' || userRole === 'kaprodi'}
        />
      )}

      {/* TAB: Penyerahan Tugas 5 Jenis */}
      {activeRubrikTab === 'unified-tugas' && (
        <UnifiedGradingInterface initialCourseKode={activeCourse.kode} />
      )}

      {/* Student Selector Strip (untuk grafik perkembangan & cpmk individu) */}
      {(activeRubrikTab === 'perkembangan' || activeRubrikTab === 'cpmk') && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Pilih Mahasiswa untuk Analisis ({activeCourse.kode}):
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {studentComputedRows.map(({ mhs, computed }) => {
              const isSelected = mhs.id === selectedMhs?.id;
              return (
                <button
                  key={mhs.id}
                  type="button"
                  onClick={() => setSelectedMhsId(mhs.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center gap-2 border cursor-pointer ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <span>{mhs.nama}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    {computed.hurufMutu} ({computed.nilaiAkhirAngka.toFixed(1)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: Grafik Perkembangan Nilai per Pertemuan */}
      {activeRubrikTab === 'perkembangan' && selectedMhs && selectedComputedNilai && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  Grafik Perkembangan Nilai [{activeCourse.kode}]: {selectedMhs.nama}
                </h2>
                <p className="text-xs text-slate-500">
                  Konsentrasi: {selectedMhs.konsentrasi} · NIM: {selectedMhs.nim}
                </p>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-600 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Capaian Nilai
                </span>
                <span className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Batas Minimal B (70)
                </span>
              </div>
            </div>

            <div className="relative pt-4 pb-2">
              <div className="h-64 w-full flex items-end justify-between gap-1 sm:gap-2 px-2 border-b border-l border-slate-200 dark:border-slate-700 relative">
                <div
                  className="absolute left-0 right-0 border-t-2 border-dashed border-amber-400/70 z-0 pointer-events-none"
                  style={{ bottom: '70%' }}
                >
                  <span className="absolute right-2 -top-4 text-[10px] font-bold text-amber-600 bg-white dark:bg-slate-900 px-1 rounded">
                    Standar B (70)
                  </span>
                </div>

                {meetingTrendData.map((d) => {
                  const hasData = d.score !== null;
                  const scoreVal = d.score || 0;
                  const isUts = d.pertemuan === 8;
                  const isUas = d.pertemuan === 16;

                  return (
                    <div
                      key={d.pertemuan}
                      onClick={() => handleOpenEditPertemuan(d.pertemuan)}
                      className="flex-1 flex flex-col items-center justify-end h-full group relative cursor-pointer"
                    >
                      <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition pointer-events-none bg-slate-800 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap z-20 shadow">
                        P{d.pertemuan}: {hasData ? `${scoreVal} Poin` : 'Belum dinilai'} ·{' '}
                        {d.indicator?.cpmkKode || 'CPMK'}
                      </div>

                      {hasData && (
                        <span className="text-[9px] font-mono font-bold text-slate-600 dark:text-slate-300 mb-1 opacity-0 group-hover:opacity-100 transition">
                          {scoreVal}
                        </span>
                      )}

                      <div
                        className={`w-full max-w-[28px] rounded-t-md transition-all duration-300 ${
                          hasData
                            ? scoreVal >= 85
                              ? 'bg-emerald-600 group-hover:brightness-110'
                              : scoreVal >= 70
                              ? 'bg-teal-600 group-hover:brightness-110'
                              : 'bg-rose-600'
                            : 'bg-slate-100 dark:bg-slate-800/40 border border-dashed border-slate-300 dark:border-slate-700 h-6'
                        }`}
                        style={{ height: hasData ? `${scoreVal}%` : '8%' }}
                      />

                      <span
                        className={`text-[9px] mt-1.5 font-mono font-bold ${
                          isUts || isUas
                            ? 'text-teal-600 dark:text-teal-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {isUts ? 'UTS' : isUas ? 'UAS' : `P${d.pertemuan}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>* Klik pilar pertemuan untuk menelaah indikator RPS dan memperbarui nilai pertemuan.</span>
                <span className="font-semibold text-emerald-600">
                  {selectedComputedNilai.nilaiPertemuanList.length}/16 Pertemuan Dinilai
                </span>
              </div>
            </div>

            <div className="mt-4">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2">
                Rincian Evaluasi Pertemuan &amp; Indikator RPS ({activeCourse.kode}):
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="py-2 px-2">P</th>
                      <th className="py-2 px-2">CPMK / Indikator RPS</th>
                      <th className="py-2 px-2">Aktif</th>
                      <th className="py-2 px-2">Tugas</th>
                      <th className="py-2 px-2">Kuis</th>
                      <th className="py-2 px-2">Rerata</th>
                      <th className="py-2 px-2 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                    {selectedComputedNilai.nilaiPertemuanList.map((p) => {
                      const avg = Math.round(
                        (p.nilaiKeaktifan + p.nilaiTugas + (p.nilaiKuis || 85)) / 3
                      );
                      const ind = meetingIndicators.find((x) => x.pertemuanKe === p.pertemuan);
                      return (
                        <tr
                          key={p.pertemuan}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-2 px-2 font-mono font-bold">P{p.pertemuan}</td>
                          <td className="py-2 px-2 max-w-xs">
                            <span className="font-mono text-[10px] font-bold text-emerald-600 mr-1.5">
                              {ind?.cpmkKode || 'CPMK'}
                            </span>
                            <span className="text-[11px] text-slate-600 dark:text-slate-300">
                              {ind?.topikMateri || p.catatanEvaluasi || '-'}
                            </span>
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums">{p.nilaiKeaktifan}</td>
                          <td className="py-2 px-2 font-mono tabular-nums">{p.nilaiTugas}</td>
                          <td className="py-2 px-2 font-mono tabular-nums">
                            {p.nilaiKuis || '-'}
                          </td>
                          <td className="py-2 px-2 font-mono tabular-nums font-bold text-emerald-600">
                            {avg}
                          </td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenEditPertemuan(p.pertemuan)}
                              className="text-emerald-600 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Rekapitulasi Capaian Akhir
                </span>
                <span className="text-xs font-bold text-emerald-600">
                  {activeCourse.kode} · {activeCourse.sks} SKS
                </span>
              </div>

              <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-500 font-semibold">
                    Predikat &amp; Huruf Mutu:
                  </span>
                  <div className="text-3xl font-black text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                    {selectedComputedNilai.hurufMutu}{' '}
                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      ({selectedComputedNilai.nilaiAkhirAngka.toFixed(1)} / 100)
                    </span>
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl">
                  {selectedComputedNilai.hurufMutu}
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    Partisipasi ({rpsWeights.partisipasi}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.partisipasi.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    Tugas 1 ({rpsWeights.tugas1}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.tugas1.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    UTS - P8 ({rpsWeights.uts}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.uts.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    Tugas 2 ({rpsWeights.tugas2}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.tugas2.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    Proyek T3 ({rpsWeights.proyekT3}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.proyekT3.toFixed(1)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-600 dark:text-slate-400">
                    UAS - P16 ({rpsWeights.uas}%):
                  </span>
                  <span className="font-mono tabular-nums font-bold text-slate-800 dark:text-slate-200">
                    {selectedComputedNilai.uas.toFixed(1)}
                  </span>
                </div>
              </div>

              <div className="mt-5 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {selectedComputedNilai.isLulus
                    ? 'Status: Lulus Memenuhi Ambang (≥ B)'
                    : 'Status: Perlu Penguatan (< 70.0)'}
                </div>
                <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                  Sesuai pedoman kurikulum S2, nilai minimal lulus mata kuliah adalah B (70.0).
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Ketercapaian CPMK Individu */}
      {activeRubrikTab === 'cpmk' && selectedMhs && selectedComputedNilai && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                Matriks Ketercapaian CPMK &amp; CPL [{activeCourse.kode}]
              </h3>
              <p className="text-xs text-slate-500">
                Pemetaan langsung terhadap CPL Prodi dan indikator RPS mata kuliah {activeCourse.nama}.
              </p>
            </div>
            <div className="text-xs font-bold text-emerald-600">
              Mahasiswa: {selectedMhs.nama}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {cpmkMeta.map((c, idx) => {
              const scoreObj = selectedComputedNilai.cpmkScores[idx];
              const score = scoreObj ? scoreObj.skor : selectedComputedNilai.nilaiAkhirAngka;
              const isAchieved = score >= 70;

              return (
                <div
                  key={c.id}
                  className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-black text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950">
                        {c.cpmkKode} ({c.bobotPersen}%)
                      </span>
                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                        {c.cplKode} · {c.level}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-3 font-medium leading-relaxed">
                      {c.deskripsi}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {c.subCpmkRange} · {c.komponenSumber}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-slate-500">Skor Capaian:</span>
                      <span className="font-mono tabular-nums font-black text-emerald-600 text-sm">
                        {score.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, score)}%` }}
                      />
                    </div>
                    <div
                      className={`mt-2 text-[10px] font-bold flex items-center gap-1 ${
                        isAchieved ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />{' '}
                      {isAchieved ? 'Target Ketercapaian Terlampaui' : 'Perlu Penguatan'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: Rubrik Baku R1 - R8 */}
      {activeRubrikTab === 'rubrik' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-600" />
              Pedoman Rubrik Baku Penilaian (Lampiran B Kurikulum S2)
            </h3>
            <p className="text-xs text-slate-500">
              Skala: 4 Sangat Baik (85–100), 3 Baik (70–84), 2 Cukup (55–69), 1 Kurang (&lt;55)
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                R1. Telaah dan Analisis Kritis
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Kedalaman analisis (35%), Kualitas bukti &amp; sumber (25%), Kebaruan &amp; implikasi (25%), Penulisan &amp; sitasi (15%).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                R2. Rancangan Penelitian dan Proposal
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Masalah &amp; kebaruan (25%), Kajian pustaka &amp; kerangka (25%), Metode &amp; instrumen (30%), Etika &amp; kelayakan (20%).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                R3. Produk Pembelajaran (Perangkat, Media, Model)
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Keselarasan teori &amp; PCK (25%), Kualitas &amp; orisinalitas (30%), Validasi &amp; uji coba (30%), Inklusi &amp; etika (15%).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                R8. Sikap, Etika, dan Refleksi (Wajib Semua MK, Bobot 10%)
              </h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Integritas akademik &amp; pelaporan GenAI (40%), Refleksi &amp; belajar mandiri (30%), Kolaborasi lintas disiplin (20%), Penghayatan nilai keislaman &amp; berkemajuan (10%).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Pertemuan Score Modal */}
      {editScoreModal && selectedMhs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-emerald-600" />
                Input Nilai Pertemuan {editScoreModal.pertemuan} ({activeCourse.kode})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Mahasiswa: <strong>{selectedMhs.nama}</strong> ({selectedMhs.nim})
              </p>
            </div>

            {activeModalIndicator && (
              <div className="p-3 rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/30 text-xs space-y-1">
                <div className="font-mono text-[11px] font-bold text-teal-800 dark:text-teal-300">
                  Acuan RPS: {activeModalIndicator.cpmkKode} ({activeModalIndicator.cplKode}) ·{' '}
                  {activeModalIndicator.metodePenilaian}
                </div>
                <div className="text-slate-700 dark:text-slate-300 leading-snug">
                  <strong>Indikator:</strong> {activeModalIndicator.indikatorPengukuran}
                </div>
                <div className="text-[11px] text-slate-500">
                  <strong>Kriteria Rubrik:</strong> {activeModalIndicator.kriteriaRubrik}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nilai Keaktifan Diskusi (0 - 100):
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={keaktifanInput}
                  onChange={(e) => setKeaktifanInput(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nilai Tugas Pertemuan (0 - 100):
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={tugasInput}
                  onChange={(e) => setTugasInput(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nilai Kuis / Prosedur (0 - 100):
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={kuisInput}
                  onChange={(e) => setKuisInput(Number(e.target.value))}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Evaluasi Dosen:
                </label>
                <input
                  type="text"
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  placeholder="Misal: Capaian indikator terpenuhi, perkuat analisis empiris..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEditScoreModal(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveScore}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                Simpan Nilai &amp; Perbarui Capaian
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
