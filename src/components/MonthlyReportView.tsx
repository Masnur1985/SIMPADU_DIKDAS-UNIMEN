import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { MonthlyReportItem } from '../types';
import {
  Send,
  CheckCircle2,
  Printer,
  PlusCircle,
  Sparkles,
  Search,
  Award,
  ShieldCheck,
  Filter,
  FileDown
} from 'lucide-react';
import {
  printPdfDocument,
  printRekapLaporanBulananAkreditasiUnggulPdf
} from '../utils/export';
import { KONSENTRASI_OPTIONS } from '../utils/presensiHelpers';
import { computeLiveSpuReadiness } from '../utils/spuSync';

export const MonthlyReportView: React.FC = () => {
  const {
    monthlyReports,
    dosenList,
    mahasiswaList,
    angkatanList,
    mataKuliahList,
    pertemuanList,
    nilaiMahasiswaList,
    tesisList,
    rekognisiList,
    dosenLuaranList,
    mahasiswaKaryaList,
    dokumenAkreditasiList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    jurnalAkademikList,
    dokumenTugasKuliahList,
    kirimLaporanBulanan,
    generateBulananBaru,
    showToast,
  } = useApp();

  const [selectedReportId, setSelectedReportId] = useState<string>(monthlyReports[0]?.id || '');
  const [newMonthInput, setNewMonthInput] = useState('November 2026');
  const [filterPeriod, setFilterPeriod] = useState<string>('all');
  const [filterAngkatan, setFilterAngkatan] = useState<string>('Semua');
  const [filterKonsentrasi, setFilterKonsentrasi] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const getDosen = (id: string) => dosenList.find((d) => d.id === id);
  const getMahasiswa = (id: string) => mahasiswaList.find((m) => m.id === id);

  const uniquePeriods = useMemo(
    () => Array.from(new Set(monthlyReports.map((r) => r.bulanTahun))),
    [monthlyReports]
  );

  const uniqueAngkatan = useMemo(() => {
    const set = new Set<string>();
    angkatanList.forEach((a) => {
      if (a.tahun) set.add(a.tahun);
    });
    mahasiswaList.forEach((m) => {
      if (m.angkatan) set.add(m.angkatan);
    });
    return Array.from(set).sort();
  }, [angkatanList, mahasiswaList]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthlyReports.filter((r) => {
      if (filterPeriod !== 'all' && r.bulanTahun !== filterPeriod) return false;
      const mhs = getMahasiswa(r.mahasiswaId);
      const dos = getDosen(r.dosenPembimbingId);
      if (filterAngkatan !== 'Semua' && mhs?.angkatan !== filterAngkatan) return false;
      if (filterKonsentrasi !== 'Semua' && mhs?.konsentrasi !== filterKonsentrasi) return false;
      if (q) {
        const text = `${mhs?.nama || ''} ${mhs?.nim || ''} ${dos?.nama || ''} ${r.bulanTahun} ${r.progresTesis} ${r.catatanEvaluasiPembimbing}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [monthlyReports, filterPeriod, filterAngkatan, filterKonsentrasi, searchQuery, mahasiswaList, dosenList]);

  const selectedReport =
    filteredReports.find((r) => r.id === selectedReportId) ||
    filteredReports[0] ||
    monthlyReports.find((r) => r.id === selectedReportId) ||
    monthlyReports[0];

  const liveSpuReport = useMemo(
    () =>
      computeLiveSpuReadiness({
        dosenList,
        mahasiswaList,
        dosenLuaranList,
        mahasiswaKaryaList,
        mataKuliahList,
        nilaiMahasiswaList,
        dokumenAkreditasiList,
        surveiKepuasanSubmissions,
        edomSubmissions,
        pertemuanList,
        tesisList,
        jurnalAkademikList,
        rekognisiList,
        dokumenTugasKuliahList,
      }),
    [
      dosenList,
      mahasiswaList,
      dosenLuaranList,
      mahasiswaKaryaList,
      mataKuliahList,
      nilaiMahasiswaList,
      dokumenAkreditasiList,
      surveiKepuasanSubmissions,
      edomSubmissions,
      pertemuanList,
      tesisList,
      jurnalAkademikList,
      rekognisiList,
      dokumenTugasKuliahList,
    ]
  );

  const summaryMetrics = useMemo(() => {
    const count = filteredReports.length;
    if (count === 0) {
      return { count: 0, avgKehadiran: 0, avgTugas: 0, memuaskanCount: 0 };
    }
    const avgKehadiran =
      Math.round(
        (filteredReports.reduce((acc, r) => acc + (r.totalKehadiranPersen || 0), 0) / count) * 10
      ) / 10;
    const avgTugas =
      Math.round(
        (filteredReports.reduce((acc, r) => acc + (r.rataRataNilaiTugas || 0), 0) / count) * 10
      ) / 10;
    const memuaskanCount = filteredReports.filter(
      (r) => r.statusKetercapaianCpmk === 'Memuaskan'
    ).length;
    return { count, avgKehadiran, avgTugas, memuaskanCount };
  }, [filteredReports]);

  const handleExportAccreditationPdf = () => {
    const periodLabel = filterPeriod === 'all' ? 'Semua Periode Bulanan' : filterPeriod;
    printRekapLaporanBulananAkreditasiUnggulPdf({
      periodLabel,
      angkatanFilter: filterAngkatan,
      konsentrasiFilter: filterKonsentrasi,
      reports: filteredReports,
      mahasiswaList,
      dosenList,
      mataKuliahList,
      pertemuanList,
      nilaiMahasiswaList,
      tesisList,
      rekognisiList,
      dosenLuaranList,
      mahasiswaKaryaList,
      dokumenAkreditasiList,
      surveiKepuasanSubmissions,
      edomSubmissions,
      jurnalAkademikList,
      dokumenTugasKuliahList,
    });
    showToast({
      title: 'Ekspor PDF Akreditasi Unggul Siap',
      message: `Rekapitulasi ${filteredReports.length} laporan bulanan (${periodLabel}) format Landscape berstandar LAMDIK IAPSK 3.0 & PPEPP telah disiapkan.`,
      variant: 'success',
      category: 'sistem',
    });
  };

  const handlePrintReport = (report: MonthlyReportItem) => {
    const dos = getDosen(report.dosenPembimbingId);
    const mhs = getMahasiswa(report.mahasiswaId);

    const html = `
      <div class="doc-title">
        <h4>LAPORAN BERKALA CAPAIAN AKADEMIK BULANAN MAHASISWA</h4>
        <p>Program Studi Magister (S2) Pendidikan Dasar - Periode: <strong>${report.bulanTahun}</strong></p>
        <span>Sistem Pelaporan Otomatis Terintegrasi SIMPRODI &bull; Standar Akreditasi Unggul LAMDIK</span>
      </div>

      <p>Disampaikan secara otomatis kepada Dosen Pembimbing untuk monitoring evaluasi berkala (Siklus PPEPP):</p>

      <table>
        <tr>
          <td width="30%"><strong>Dosen Pembimbing</strong></td>
          <td><strong>${dos?.nama}, ${dos?.gelar}</strong> (NIDN: ${dos?.nidn})</td>
        </tr>
        <tr>
          <td><strong>Nama Mahasiswa</strong></td>
          <td><strong>${mhs?.nama}</strong> (NIM: ${mhs?.nim})</td>
        </tr>
        <tr>
          <td><strong>Angkatan / Konsentrasi</strong></td>
          <td>${mhs?.angkatan || '-'} &bull; ${mhs?.konsentrasi || '-'}</td>
        </tr>
        <tr>
          <td><strong>Akumulasi Kehadiran</strong></td>
          <td><strong>${report.totalKehadiranPersen}%</strong></td>
        </tr>
        <tr>
          <td><strong>Rata-rata Nilai Tugas</strong></td>
          <td><strong>${report.rataRataNilaiTugas} / 100</strong></td>
        </tr>
        <tr>
          <td><strong>Status Ketercapaian CPMK</strong></td>
          <td><span class="badge" style="background:#dcfce7; color:#166534; padding: 4px 8px;">${report.statusKetercapaianCpmk}</span></td>
        </tr>
        <tr>
          <td><strong>Progres Tugas Akhir</strong></td>
          <td>${report.progresTesis}</td>
        </tr>
        <tr>
          <td><strong>Catatan Evaluasi Pembimbing</strong></td>
          <td><em>"${report.catatanEvaluasiPembimbing || 'Mahasiswa menunjukkan konsistensi belajar yang baik.'}"</em></td>
        </tr>
        <tr>
          <td><strong>Tanggal Dispatch Otomatis</strong></td>
          <td>${report.tanggalKirimOtomatis}</td>
        </tr>
      </table>
    `;

    printPdfDocument(
      `Laporan_Bulanan_${mhs?.nim || 'MHS'}_${report.bulanTahun.replace(/\s+/g, '_')}`,
      html,
      'landscape'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Send className="w-6 h-6 text-emerald-600 shrink-0" />
            <span>Rekapitulasi &amp; Pelaporan Otomatis Capaian Bulanan</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Monitoring capaian akademik bulanan, log pengiriman pembimbing, &amp; ekspor PDF rekapitulasi berstandar Akreditasi Unggul LAMDIK
          </p>
        </div>

        {/* Actions: Generate & Export Accreditation PDF */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAccreditationPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition shadow-md whitespace-nowrap cursor-pointer"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>Ekspor Rekap Bulanan (PDF Akreditasi Unggul)</span>
          </button>

          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={newMonthInput}
              onChange={(e) => setNewMonthInput(e.target.value)}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 w-36 font-bold"
              placeholder="Bulan Tahun..."
            />
            <button
              type="button"
              onClick={() => generateBulananBaru(newMonthInput)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow whitespace-nowrap cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Generate &amp; Kirim</span>
            </button>
          </div>
        </div>
      </div>

      {/* Info Card: Standar Akreditasi Unggul LAMDIK */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50/80 to-indigo-50/60 dark:from-teal-950/30 dark:to-indigo-950/20 border border-teal-200 dark:border-teal-900/50 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-teal-950 dark:text-teal-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Format Ekspor PDF Berstandar Akreditasi Unggul (LAMDIK IAPSK 3.0 &amp; Siklus PPEPP):</span>
          </p>
          <p className="text-teal-800 dark:text-teal-300 leading-relaxed">
            Dokumen PDF Rekapitulasi Bulanan dicetak dalam format <strong>A4 Landscape resmi Kop UNIMEN</strong> yang memuat Scorecard IKU Bulanan (K3, K6, K9), Matriks Capaian Akademik &amp; Bimbingan Tesis Mahasiswa, Audit 5 Syarat Perlu Unggul (SPU #14, #18, #45, #51, #60), serta 3 Tanda Tangan QR Code sejajar horizontal (<strong>Ketua GPMF · Kaprodi S2 · Direktur Pascasarjana</strong>).
          </p>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Laporan Terfilter</span>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
            {summaryMetrics.count}
          </div>
          <span className="text-[11px] text-slate-500">dari {monthlyReports.length} log bulanan</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Rerata Kehadiran</span>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">
            {summaryMetrics.avgKehadiran.toFixed(1)}%
          </div>
          <span className="text-[11px] text-slate-500">Standar minimal ujian 75%</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <span className="text-[11px] font-bold text-slate-400 uppercase">Rerata Nilai Tugas</span>
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1 tabular-nums">
            {summaryMetrics.avgTugas.toFixed(1)}
          </div>
          <span className="text-[11px] text-slate-500">{summaryMetrics.memuaskanCount} capaian CPMK Memuaskan</span>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 shadow-sm">
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase flex items-center gap-1">
            <Award className="w-3.5 h-3.5 shrink-0" /> Kesiapan SPU Unggul
          </span>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1 tabular-nums">
            {liveSpuReport.persentaseKesiapanUnggul}%
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold">
            {liveSpuReport.terpenuhi5TahunCount}/{liveSpuReport.totalSpuCount} SPU LAMDIK Terpenuhi
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-2 overflow-x-auto">
          <span className="text-xs font-bold text-slate-400 uppercase mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Periode:
          </span>
          <button
            type="button"
            onClick={() => setFilterPeriod('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              filterPeriod === 'all'
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Semua Periode ({monthlyReports.length})
          </button>
          {uniquePeriods.map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setFilterPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                filterPeriod === p
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Filter Angkatan
            </label>
            <select
              value={filterAngkatan}
              onChange={(e) => setFilterAngkatan(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="Semua">Semua Angkatan Aktif</option>
              {uniqueAngkatan.map((ang) => (
                <option key={ang} value={ang}>
                  Angkatan {ang}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Filter Konsentrasi
            </label>
            <select
              value={filterKonsentrasi}
              onChange={(e) => setFilterKonsentrasi(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="Semua">Semua Konsentrasi S2 Dikdas</option>
              {KONSENTRASI_OPTIONS.map((kons) => (
                <option key={kons} value={kons}>
                  {kons}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Cari Mahasiswa / Dosen / Progres
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nama, NIM, dosen pembimbing..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Report List & Selected Report View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Report List */}
        <div className="space-y-3">
          {filteredReports.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center text-xs text-slate-500">
              Tidak ada laporan bulanan yang cocok dengan kombinasi filter saat ini.
            </div>
          ) : (
            filteredReports.map((rep) => {
              const mhs = getMahasiswa(rep.mahasiswaId);
              const dos = getDosen(rep.dosenPembimbingId);
              const isSelected = selectedReport?.id === rep.id;

              return (
                <div
                  key={rep.id}
                  onClick={() => setSelectedReportId(rep.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-emerald-700 dark:text-emerald-300">
                      {rep.bulanTahun}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Terkirim Otomatis
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                    {mhs?.nama || 'Mahasiswa S2 Dikdas'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {mhs?.angkatan || '-'} &bull; Pembimbing: {dos?.nama}, {dos?.gelar}
                  </p>

                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span>Kehadiran: <strong>{rep.totalKehadiranPersen}%</strong></span>
                    <span>Rata2 Tugas: <strong>{rep.rataRataNilaiTugas}</strong></span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Detailed Printable Document Preview */}
        <div className="lg:col-span-2">
          {selectedReport && (
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                    Preview Laporan Otomatis
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                    Periode {selectedReport.bulanTahun} &bull; {getMahasiswa(selectedReport.mahasiswaId)?.nama}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Dikirimkan kepada: <strong>{getDosen(selectedReport.dosenPembimbingId)?.nama}, {getDosen(selectedReport.dosenPembimbingId)?.gelar}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportAccreditationPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-bold transition whitespace-nowrap cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" /> Rekap PDF Unggul ({filteredReports.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintReport(selectedReport)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold transition whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-emerald-600" /> Cetak Individu
                  </button>
                  <button
                    type="button"
                    onClick={() => kirimLaporanBulanan(selectedReport.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow whitespace-nowrap cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Kirim Ulang
                  </button>
                </div>
              </div>

              {/* Data Table */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Kehadiran Perkuliahan:</span>
                    <p className="text-2xl font-black text-emerald-600 mt-1">{selectedReport.totalKehadiranPersen}%</p>
                    <span className="text-[10px] text-slate-500">Batas kelulusan ujian 75%</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Rata-rata Nilai Tugas:</span>
                    <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{selectedReport.rataRataNilaiTugas}</p>
                    <span className="text-[10px] text-slate-500">Skala 0 - 100</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <span className="text-slate-400 text-[10px] font-bold uppercase">Ketercapaian CPMK:</span>
                    <p className="text-lg font-black text-emerald-600 mt-1">{selectedReport.statusKetercapaianCpmk}</p>
                    <span className="text-[10px] text-slate-500">Standar mutu OBE</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    Progres Riset &amp; Bimbingan Tugas Akhir:
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedReport.progresTesis}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    Evaluasi &amp; Arahan Dosen Pembimbing:
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                    "{selectedReport.catatanEvaluasiPembimbing}"
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
