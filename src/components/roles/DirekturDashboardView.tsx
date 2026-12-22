import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { MataKuliah, JalurTesisData, JalurRekognisiData, Dosen } from '../../types';
import {
  ShieldCheck,
  CheckCircle2,
  Printer,
  FileText,
  LineChart,
  Calendar,
  Award,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Download,
  Building
} from 'lucide-react';
import { printPdfDocument } from '../../utils/export';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';

export const DirekturDashboardView: React.FC = () => {
  const {
    mataKuliahList,
    tesisList,
    rekognisiList,
    mahasiswaList,
    dosenList,
    validateKurikulumDirektur,
    validateRekognisiDirektur,
    updateTesisUjianTutup,
    setActiveTab,
  } = useApp();

  const [activeDirekturTab, setActiveDirekturTab] = useState<'validasi' | 'cpmk-grafik' | 'jadwal'>('validasi');

  React.useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setActiveDirekturTab(e.detail);
      }
    };
    window.addEventListener('switch-direktur-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-direktur-tab', handleSwitchTab);
  }, []);

  // Modal Validasi SK Dosen State
  const [selectedCourseForSk, setSelectedCourseForSk] = useState<MataKuliah | null>(null);
  const [skNumberInput, setSkNumberInput] = useState('');
  const [catatanDirekturInput, setCatatanDirekturInput] = useState('Disahkan dan memenuhi standar mutu penjaminan PPEPP.');

  // Modal Validasi SK Pembimbing/Penguji State
  const [selectedTesisForSk, setSelectedTesisForSk] = useState<JalurTesisData | null>(null);
  const [skTesisInput, setSkTesisInput] = useState('');

  // Course penugasan pending validation
  const pendingCourseList = mataKuliahList.filter((m) => m.statusPenugasan === 'Terverifikasi Kaprodi');
  const validatedCourseList = mataKuliahList.filter((m) => m.statusPenugasan === 'Tervalidasi Direktur');

  // Tesis & Rekognisi pending
  const pendingTesisList = tesisList.filter((t) => t.statusVerifikasiKaprodi && !t.statusValidasiDirektur);
  const validatedTesisList = tesisList.filter((t) => t.statusValidasiDirektur);

  const pendingRekogList = rekognisiList.filter((r) => r.statusDiseminasi === 'Terverifikasi Kaprodi');
  const validatedRekogList = rekognisiList.filter((r) => r.statusDiseminasi === 'Disahkan Direktur Pascasarjana');

  // Print SK Penugasan Dosen
  const handlePrintSkDosen = (course: MataKuliah) => {
    const koordinator = dosenList.find((d) => d.id === course.koordinatorId);
    const timDosen = course.dosenPengampuIds
      .map((id) => dosenList.find((d) => d.id === id))
      .filter(Boolean) as Dosen[];

    const html = `
      <div class="doc-title">
        <h4>SURAT KEPUTUSAN DIREKTUR PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG</h4>
        <p>Nomor: <strong>${course.nomorSkPenugasan || 'SK-DIR-PASCA/108/2026'}</strong></p>
        <p>Tentang:<br><strong>PENGESAHAN PENUGASAN DOSEN PENGAMPU MATA KULIAH KURIKULUM OBE S2 PENDIDIKAN DASAR</strong></p>
      </div>

      <p>Berdasarkan hasil telaah dan verifikasi Ketua Program Studi S2 Pendidikan Dasar, Direktur Pascasarjana menetapkan:</p>

      <table>
        <tr>
          <td width="30%"><strong>Mata Kuliah</strong></td>
          <td><strong>${course.kode} - ${course.nama}</strong> (${course.sks} SKS, Semester ${course.semester})</td>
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
          <td><span class="badge" style="background:#dcfce7; color:#166534; padding: 4px 8px;">Tervalidasi Resmi Pascasarjana</span></td>
        </tr>
        <tr>
          <td><strong>Catatan Direktur</strong></td>
          <td>${course.catatanDirektur || 'Telah diverifikasi sesuai standar mutu OBE KKNI 8.'}</td>
        </tr>
      </table>
    `;

    printPdfDocument(`SK_Dosen_${course.kode}`, html);
  };

  // Print SK Pembimbing & Penguji Tesis
  const handlePrintSkTesis = (t: JalurTesisData) => {
    const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
    const b1 = dosenList.find((d) => d.id === t.pembimbing1Id);
    const b2 = dosenList.find((d) => d.id === t.pembimbing2Id);
    const p1 = dosenList.find((d) => d.id === t.penguji1Id);
    const p2 = dosenList.find((d) => d.id === t.penguji2Id);

    const html = `
      <div class="doc-title">
        <h4>SURAT KEPUTUSAN DIREKTUR PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG</h4>
        <p>Nomor: <strong>SK-DEWAN-TESIS/DIR-PASCA/092/2026</strong></p>
        <p>Tentang:<br><strong>PENETAPAN DEWAN PEMBIMBING DAN DEWAN PENGUJI TESIS MAGISTER PENDIDIKAN DASAR</strong></p>
      </div>

      <p>Direktur Pascasarjana Universitas Muhammadiyah Enrekang menetapkan penugasan pembimbingan dan pengujian tesis bagi:</p>

      <table>
        <tr>
          <td width="30%"><strong>Nama Mahasiswa</strong></td>
          <td><strong>${mhs?.nama}</strong> (NIM: ${mhs?.nim})</td>
        </tr>
        <tr>
          <td><strong>Konsentrasi Studi</strong></td>
          <td>${t.konsentrasi}</td>
        </tr>
        <tr>
          <td><strong>Judul Tesis</strong></td>
          <td><strong>${t.judulTesis}</strong></td>
        </tr>
        <tr>
          <td><strong>Pembimbing Utama (I)</strong></td>
          <td>${b1?.nama}, ${b1?.gelar}</td>
        </tr>
        <tr>
          <td><strong>Pembimbing Pendamping (II)</strong></td>
          <td>${b2?.nama}, ${b2?.gelar}</td>
        </tr>
        <tr>
          <td><strong>Penguji I</strong></td>
          <td>${p1 ? `${p1.nama}, ${p1.gelar}` : 'Ditentukan oleh Panitia'}</td>
        </tr>
        <tr>
          <td><strong>Penguji II</strong></td>
          <td>${p2 ? `${p2.nama}, ${p2.gelar}` : 'Ditentukan oleh Panitia'}</td>
        </tr>
      </table>
    `;

    printPdfDocument(`SK_Pembimbing_Penguji_${mhs?.nim}`, html);
  };

  // Print SK Rekognisi Artikel
  const handlePrintSkRekog = (r: JalurRekognisiData) => {
    const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);

    const html = `
      <div class="doc-title">
        <h4>SURAT KEPUTUSAN DIREKTUR PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG</h4>
        <p>Nomor: <strong>${r.nomorSkEkuivalensi || 'SK-EKUIV/DIR-PASCA/042/2026'}</strong></p>
        <p>Tentang:<br><strong>PENGESAHAN EKUIVALENSI REKOGNISI PUBLIKASI ILMIAH SEBAGAI TESIS MAGISTER (MKPKP014619)</strong></p>
      </div>

      <table>
        <tr>
          <td width="30%"><strong>Mahasiswa</strong></td>
          <td><strong>${mhs?.nama}</strong> (NIM: ${mhs?.nim})</td>
        </tr>
        <tr>
          <td><strong>Judul Artikel</strong></td>
          <td><strong>${r.judulArtikel}</strong></td>
        </tr>
        <tr>
          <td><strong>Jurnal & Indeks</strong></td>
          <td>${r.namaJurnal} (${r.indeksJurnal}) • Nomor LoA: ${r.nomorLoA}</td>
        </tr>
        <tr>
          <td><strong>Nilai Ekuivalensi Tesis</strong></td>
          <td><strong>${r.nilaiEkuivalensiTesis} (Huruf Mutu: ${r.hurufMutuEkuivalensi})</strong></td>
        </tr>
        <tr>
          <td><strong>Status</strong></td>
          <td><span class="badge" style="background:#dcfce7; color:#166534; padding: 4px 8px;">Sah Setara Tesis MKPKP014619 (6 SKS)</span></td>
        </tr>
      </table>
    `;

    printPdfDocument(`SK_Rekognisi_${mhs?.nim}`, html);
  };

  return (
    <div className="space-y-6">
      {/* Direktur Hero Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-blue-800/60 text-blue-200 text-xs font-bold border border-blue-600/30">
            Pimpinan Pascasarjana • Dr. Drs. Yunus Busa, M.Si.
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Dasbor Direktur Program Pascasarjana
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Otoritas validasi penugasan dosen & dewan penguji/pembimbing (Fitur Print/Save SK), pemantauan ketercapaian CPMK, serta jadwal kalender akademik.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1.5 p-1 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15">
          <button
            onClick={() => setActiveDirekturTab('validasi')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeDirekturTab === 'validasi'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> 1. Validasi & SK Resmi
          </button>
          <button
            onClick={() => setActiveDirekturTab('cpmk-grafik')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeDirekturTab === 'cpmk-grafik'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LineChart className="w-4 h-4" /> 2. Ketercapaian CPMK
          </button>
          <button
            onClick={() => setActiveDirekturTab('jadwal')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeDirekturTab === 'jadwal'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" /> 3. Jadwal & Kalender
          </button>
          <button
            onClick={() => setActiveTab('akreditasi-mutu')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 text-slate-950 font-black shadow cursor-pointer"
            title="Buka Manajemen Mutu & Akreditasi Unggul (Buku 4 LAMDIK)"
          >
            <ShieldCheck className="w-4 h-4 text-slate-950" /> 4. Akreditasi Unggul (Buku 4)
            <span className="px-1.5 py-0.2 rounded-full text-[9px] bg-slate-950 text-amber-300 font-extrabold">
              NA: 374.8
            </span>
          </button>
        </div>
      </div>

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setActiveDirekturTab(tab as any)} />

      {/* 1. VALIDASI HASIL VERIFIKASI PENUGASAN DOSEN & PEMBIMBING/PENGUJI (DENGAN PRINT/SAVE) */}
      {activeDirekturTab === 'validasi' && (
        <div className="space-y-6">
          {/* Section A: Validasi Penugasan Dosen Pengampu */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-blue-600" />
                  Validasi Penugasan Dosen Pengampu Mata Kuliah
                </h2>
                <p className="text-xs text-slate-500">
                  Daftar hasil verifikasi dari Kaprodi Dr. Masnur yang memerlukan pengesahan SK Direktur Pascasarjana.
                </p>
              </div>
            </div>

            {pendingCourseList.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider block">
                  Perlu Validasi Direktur Segera ({pendingCourseList.length} Mata Kuliah):
                </span>
                {pendingCourseList.map((m) => (
                  <div
                    key={m.kode}
                    className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-amber-900 dark:text-amber-200">
                        [{m.kode}] {m.nama} ({m.sks} SKS - Smt {m.semester})
                      </span>
                      <p className="text-slate-500 mt-0.5">
                        Catatan Kaprodi: "{m.catatanKaprodi || 'Telah memenuhi standar RPS'}"
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        const sk = `SK-DIR-PASCA/${Math.floor(100 + Math.random() * 900)}/2026`;
                        validateKurikulumDirektur(m.kode, true, sk, 'Disahkan Direktur Pascasarjana.');
                        alert(`Mata kuliah ${m.kode} berhasil divalidasi dengan nomor ${sk}!`);
                      }}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow transition shrink-0"
                    >
                      Sahkan & Terbitkan SK
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Validated Courses with Print / Save */}
            <div className="pt-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-2">
                Mata Kuliah Tervalidasi Resmi (Tersedia Dokumen Cetak/Simpan):
              </span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {validatedCourseList.map((m) => (
                  <div key={m.kode} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">
                        [{m.kode}] {m.nama} ({m.sks} SKS)
                      </span>
                      <span className="text-[11px] font-mono text-emerald-600 ml-2 font-bold">
                        {m.nomorSkPenugasan}
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Dosen Koordinator: {dosenList.find((d) => d.id === m.koordinatorId)?.nama}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Sah Tervalidasi
                      </span>
                      <button
                        onClick={() => handlePrintSkDosen(m)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
                      >
                        <Printer className="w-3.5 h-3.5 text-blue-600" />
                        Print / Save SK PDF
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section B: Validasi Dewan Pembimbing / Penguji Tugas Akhir */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-purple-600" />
                  Validasi Dewan Pembimbing & Penguji Tugas Akhir (Tesis & Rekognisi)
                </h2>
                <p className="text-xs text-slate-500">
                  Legitimasi penugasan pembimbing/penguji serta pengesahan SK kelulusan ekuivalensi.
                </p>
              </div>
            </div>

            {/* Jalur Tesis */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase block">
                Penetapan Dewan Pembimbing & Penguji Tesis:
              </span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {tesisList.map((t) => {
                  const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                  const isReady = !!t.penguji1Id && !!t.penguji2Id;

                  return (
                    <div key={t.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {mhs?.nama} ({mhs?.nim}) - {t.konsentrasi}
                        </span>
                        <p className="text-[11px] text-slate-500 italic mt-0.5">
                          "{t.judulTesis}"
                        </p>
                        <p className="text-[11px] text-purple-600 font-medium mt-0.5">
                          Pembimbing: {dosenList.find((d) => d.id === t.pembimbing1Id)?.nama} & {dosenList.find((d) => d.id === t.pembimbing2Id)?.nama}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handlePrintSkTesis(t)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
                        >
                          <Printer className="w-3.5 h-3.5 text-purple-600" />
                          Print / Save SK Dewan Tesis
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Jalur Rekognisi */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase block">
                Pengesahan SK Ekuivalensi Rekognisi Artikel Ilmiah:
              </span>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {rekognisiList.map((r) => {
                  const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
                  const isVerifiedKaprodi = r.statusDiseminasi === 'Terverifikasi Kaprodi';
                  const isDisahkan = r.statusDiseminasi === 'Disahkan Direktur Pascasarjana';

                  return (
                    <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 dark:text-white">{mhs?.nama}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            {r.indeksJurnal}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 italic mt-0.5">
                          "{r.judulArtikel}"
                        </p>
                        <p className="text-[11px] text-emerald-600 font-bold mt-0.5">
                          Status: {r.statusDiseminasi}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {isVerifiedKaprodi && (
                          <button
                            onClick={() => {
                              const sk = `SK-EKUIV/DIR-PASCA/${Math.floor(100 + Math.random() * 900)}/2026`;
                              validateRekognisiDirektur(r.id, true, sk, 'Disahkan Direktur Pascasarjana.');
                              alert(`Rekognisi artikel berhasil disahkan dengan nomor ${sk}!`);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow transition"
                          >
                            Sahkan SK Rekognisi
                          </button>
                        )}
                        <button
                          onClick={() => handlePrintSkRekog(r)}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-1.5 transition"
                        >
                          <Printer className="w-3.5 h-3.5 text-amber-600" />
                          Print / Save SK PDF
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. DASHBOARD KETERCAPAIAN CPMK DAN GRAFIK NILAI */}
      {activeDirekturTab === 'cpmk-grafik' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Dashboard Ketercapaian CPMK & Grafik Nilai Program Pascasarjana
              </h2>
              <p className="text-xs text-slate-500">
                Laporan penjaminan mutu PPEPP tingkat program studi S2 Pendidikan Dasar.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('penilaian')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              Buka Analisis CPMK Detail &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-500">Capaian CPL 1 - PCK & Rekonstruksi</span>
              <div className="text-2xl font-black text-emerald-600 mt-2">91.2%</div>
              <p className="text-[11px] text-slate-400 mt-1">Target mutu ≥ 80% terpenuhi</p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-500">Capaian CPL 2 - Kurikulum & PM</span>
              <div className="text-2xl font-black text-emerald-600 mt-2">89.8%</div>
              <p className="text-[11px] text-slate-400 mt-1">Target mutu ≥ 80% terpenuhi</p>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-xs font-bold text-slate-500">Capaian CPL 4 - Publikasi & Rekognisi</span>
              <div className="text-2xl font-black text-emerald-600 mt-2">93.5%</div>
              <p className="text-[11px] text-slate-400 mt-1">Artikel Sinta 2 & Scopus terbit</p>
            </div>
          </div>
        </div>
      )}

      {/* 3. JADWAL & INTEGRASI KALENDER */}
      {activeDirekturTab === 'jadwal' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Jadwal & Agenda Pascasarjana Terintegrasi
              </h2>
              <p className="text-xs text-slate-500">
                Monitoring pelaksanaan perkuliahan mingguan dan jadwal sidang ujian tugas akhir.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('jadwal')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              Lihat Kalender Lengkap &rarr;
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Direktur Pascasarjana dapat memantau jadwal operasional 47 SKS mata kuliah dan agenda sidang ujian tesis/diseminasi di Auditorium & Ruang Sidang Utama Pascasarjana UNIMEN.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
