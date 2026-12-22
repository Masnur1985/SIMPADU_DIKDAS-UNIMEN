import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { JalurTesisData, JalurRekognisiData, Mahasiswa, Dosen } from '../types';
import {
  Award,
  FileCheck,
  CheckCircle2,
  Clock,
  Printer,
  ExternalLink,
  PlusCircle,
  FileText,
  AlertTriangle,
  UserCheck,
  ShieldCheck,
  Sparkles,
  Search,
  BookOpen,
  Archive
} from 'lucide-react';
import { printPdfDocument } from '../utils/export';
import { StudentDocumentRepositoryView } from './repository/StudentDocumentRepositoryView';

export const FinalTaskView: React.FC = () => {
  const {
    tesisList,
    rekognisiList,
    mahasiswaList,
    dosenList,
    userRole,
    updateTesisSempro,
    updateTesisSemhas,
    updateTesisUjianTutup,
    submitRekognisiBaru,
    reviewRekognisi,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'tesis' | 'rekognisi' | 'repositori'>('tesis');
  const [selectedTesisId, setSelectedTesisId] = useState<string>(tesisList[0]?.id || '');
  const [selectedRekognisiId, setSelectedRekognisiId] = useState<string>(rekognisiList[0]?.id || '');

  // Modals
  const [isNewRekognisiOpen, setIsNewRekognisiOpen] = useState(false);
  const [isScoreSemproOpen, setIsScoreSemproOpen] = useState(false);
  const [isScoreSemhasOpen, setIsScoreSemhasOpen] = useState(false);
  const [isScoreTutupOpen, setIsScoreTutupOpen] = useState(false);
  const [isReviewRekognisiModalOpen, setIsReviewRekognisiModalOpen] = useState(false);

  // New Rekognisi Form State
  const [formMhsId, setFormMhsId] = useState<string>(mahasiswaList[0]?.id || '');
  const [formJudul, setFormJudul] = useState('');
  const [formNamaJurnal, setFormNamaJurnal] = useState('');
  const [formIndeks, setFormIndeks] = useState<JalurRekognisiData['indeksJurnal']>('Sinta 2');
  const [formLoaNumber, setFormLoaNumber] = useState('');
  const [formDoi, setFormDoi] = useState('');
  const [formUrl, setFormUrl] = useState('');

  // Score states for modals
  const [inputSkor1, setInputSkor1] = useState(88);
  const [inputSkor2, setInputSkor2] = useState(90);
  const [inputSkor3, setInputSkor3] = useState(92);
  const [inputTurnitin, setInputTurnitin] = useState(14.5);
  const [inputNote, setInputNote] = useState('');
  const [inputSkNumber, setInputSkNumber] = useState('');

  const currentTesis = tesisList.find((t) => t.id === selectedTesisId) || tesisList[0];
  const currentRekognisi = rekognisiList.find((r) => r.id === selectedRekognisiId) || rekognisiList[0];

  const getMhsName = (mhsId: string) => {
    const m = mahasiswaList.find((x) => x.id === mhsId);
    return m ? `${m.nama} (${m.nim})` : 'Mahasiswa';
  };

  const getDosenName = (dosId: string) => {
    const d = dosenList.find((x) => x.id === dosId);
    return d ? `${d.nama}, ${d.gelar}` : '-';
  };

  // Submit New Rekognisi Handler
  const handleSaveNewRekognisi = () => {
    if (!formJudul || !formNamaJurnal || !formLoaNumber) {
      showToast({
        title: 'Data Rekognisi Belum Lengkap',
        message: 'Harap isi judul artikel, nama jurnal, dan nomor LoA.',
        variant: 'warning',
        category: 'tugas-akhir',
      });
      return;
    }

    const mhs = mahasiswaList.find((m) => m.id === formMhsId);
    submitRekognisiBaru({
      mahasiswaId: formMhsId,
      judulArtikel: formJudul,
      namaJurnal: formNamaJurnal,
      indeksJurnal: formIndeks,
      pembimbing1Id: mhs?.pembimbing1Id || 'dos-1',
      pembimbing2Id: mhs?.pembimbing2Id || 'dos-25',
      tanggalSubmit: '2026-06-01',
      tanggalAccepted: new Date().toISOString().split('T')[0],
      nomorLoA: formLoaNumber,
      nomorDoi: formDoi,
      urlArtikel: formUrl,
      skorSubstansiDiseminasi: 90,
      skorKontribusiKebaruan: 90,
      skorKesesuaianKonsentrasi: 92,
      nilaiEkuivalensiTesis: 91,
      hurufMutuEkuivalensi: 'A',
      statusDiseminasi: 'Diajukan',
    });

    setIsNewRekognisiOpen(false);
    setFormJudul('');
    setFormNamaJurnal('');
    setFormLoaNumber('');
  };

  // Print Berita Acara Ujian Tutup / Tesis
  const handlePrintBeritaAcaraTesis = () => {
    if (!currentTesis) return;
    const mhs = mahasiswaList.find((m) => m.id === currentTesis.mahasiswaId);

    const html = `
      <div class="doc-title">
        <h4>BERITA ACARA UJIAN TUTUP (SIDANG TESIS) MAGISTER PENDIDIKAN DASAR</h4>
        <p>Program Pascasarjana Universitas Muhammadiyah Enrekang</p>
        <span>Nomor: <strong>${currentTesis.tahapUjianTutup.nomorSkKelulusan || 'BA-TESIS/084/UNIMEN-PASCA/2026'}</strong></span>
      </div>

      <p>Pada hari ini, panitia ujian tesis telah menyelenggarakan Ujian Tutup (Sidang Tesis) bagi mahasiswa:</p>

      <table>
        <tr>
          <td width="30%"><strong>Nama Mahasiswa</strong></td>
          <td><strong>${mhs?.nama}</strong></td>
        </tr>
        <tr>
          <td><strong>NIM</strong></td>
          <td>${mhs?.nim}</td>
        </tr>
        <tr>
          <td><strong>Konsentrasi Studi</strong></td>
          <td>${currentTesis.konsentrasi}</td>
        </tr>
        <tr>
          <td><strong>Judul Tesis</strong></td>
          <td><strong>${currentTesis.judulTesis}</strong></td>
        </tr>
        <tr>
          <td><strong>Pembimbing 1 / 2</strong></td>
          <td>1. ${getDosenName(currentTesis.pembimbing1Id)}<br>2. ${getDosenName(currentTesis.pembimbing2Id)}</td>
        </tr>
        <tr>
          <td><strong>Nilai Akhir Tesis</strong></td>
          <td><strong>${currentTesis.tahapUjianTutup.nilaiAkhirTesis || '92.1'} (Huruf Mutu: ${currentTesis.tahapUjianTutup.hurufMutu || 'A'})</strong></td>
        </tr>
        <tr>
          <td><strong>Status Kelulusan</strong></td>
          <td><span class="badge" style="background:#dcfce7; color:#166534; padding: 4px 8px;">Dinyatakan LULUS Magister Pendidikan (M.Pd.)</span></td>
        </tr>
      </table>

      <p style="margin-top: 15px;">Demikian Berita Acara Ujian Tutup ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
    `;

    printPdfDocument(`Berita_Acara_Tesis_${mhs?.nim}`, html);
  };

  // Print SK Ekuivalensi Rekognisi Artikel
  const handlePrintSkRekognisi = () => {
    if (!currentRekognisi) return;
    const mhs = mahasiswaList.find((m) => m.id === currentRekognisi.mahasiswaId);

    const html = `
      <div class="doc-title">
        <h4>SURAT KEPUTUSAN DIREKTUR PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG</h4>
        <p>Nomor: <strong>${currentRekognisi.nomorSkEkuivalensi || 'SK-EKUIV/DIR-PASCA/042/2026'}</strong></p>
        <p>Tentang:<br><strong>PENGAKUAN REKOGNISI PUBLIKASI ARTIKEL ILMIAH SEBAGAI EKUIVALENSI TESIS MAGISTER (MKPKP014619)</strong></p>
      </div>

      <p>Berdasarkan Peraturan Rektor dan Kurikulum Berbasis Capaian Pembelajaran (OBE) S2 Pendidikan Dasar, mahasiswa dengan publikasi artikel pada jurnal bereputasi diberikan pengakuan kelulusan Tugas Akhir:</p>

      <table>
        <tr>
          <td width="30%"><strong>Nama Mahasiswa</strong></td>
          <td><strong>${mhs?.nama}</strong> (NIM: ${mhs?.nim})</td>
        </tr>
        <tr>
          <td><strong>Judul Artikel Ilmiah</strong></td>
          <td><strong>${currentRekognisi.judulArtikel}</strong></td>
        </tr>
        <tr>
          <td><strong>Nama Jurnal & Indeks</strong></td>
          <td><strong>${currentRekognisi.namaJurnal}</strong> (${currentRekognisi.indeksJurnal})</td>
        </tr>
        <tr>
          <td><strong>Nomor LoA / DOI</strong></td>
          <td>${currentRekognisi.nomorLoA} ${currentRekognisi.nomorDoi ? '• DOI: ' + currentRekognisi.nomorDoi : ''}</td>
        </tr>
        <tr>
          <td><strong>Nilai Ekuivalensi Tesis</strong></td>
          <td><strong>${currentRekognisi.nilaiEkuivalensiTesis} (Huruf Mutu: ${currentRekognisi.hurufMutuEkuivalensi})</strong></td>
        </tr>
        <tr>
          <td><strong>Ketetapan</strong></td>
          <td>Disetarakan dengan bobot 6 SKS Tesis (MKPKP014619) + 2 SKS Seminar Hasil & Diseminasi (MKPKP014220) dengan Predikat Sangat Memuaskan.</td>
        </tr>
      </table>
    `;

    printPdfDocument(`SK_Rekognisi_${mhs?.nim}`, html);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Award className="w-6 h-6 text-emerald-600" />
            Penilaian Tugas Akhir (2 Jalur Kelulusan)
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Jalur 1: Jalur Tesis (Sempro, Semhas, Ujian Tutup) • Jalur 2: Jalur Rekognisi Artikel (Diseminasi Publikasi Sinta/Scopus)
          </p>
        </div>

        {/* Jalur Switcher Tabs */}
        <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setActiveTab('tesis')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'tesis'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Award className="w-4 h-4" />
            1. Jalur Tesis (Sempro / Semhas / Tutup)
          </button>
          <button
            onClick={() => setActiveTab('rekognisi')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'rekognisi'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <FileCheck className="w-4 h-4" />
            2. Jalur Rekognisi Artikel Diseminasi
          </button>
          <button
            onClick={() => setActiveTab('repositori')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'repositori'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <Archive className="w-4 h-4" />
            3. Repositori Berkas Digital (PDF & LoA)
          </button>
        </div>
      </div>

      {/* JALUR 1: TESIS MAGISTER */}
      {activeTab === 'tesis' && (
        <div className="space-y-6">
          {/* Explanation Card */}
          <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/50 flex items-start gap-3">
            <BookOpen className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-purple-900 dark:text-purple-200">
                Alur Penilaian Jalur Tesis (MKPKP013218 · MKPKP014619 6 SKS · MKPKP014220 2 SKS):
              </p>
              <p className="text-purple-800 dark:text-purple-300 leading-relaxed">
                1. <strong>Seminar Proposal Tesis (MKPKP013218 - 2 SKS):</strong> Penilaian Rubrik R2 & R6, Uji kelayakan etik penelitian (wajib). <br />
                2. <strong>Seminar Hasil dan Diseminasi Publikasi Ilmiah (MKPKP014220 - 2 SKS):</strong> Rubrik R6/R7, Uji Turnitin/Kemiripan wajib &lt; 20%, kesiapan artikel. <br />
                3. <strong>Ujian Tutup / Sidang Tesis (MKPKP014619 - 6 SKS):</strong> Bobot Pelaksanaan Riset (20%), Naskah Tesis (50%), Ujian Sidang (30%).
              </p>
            </div>
          </div>

          {/* List Mahasiswa Tesis */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Daftar Mahasiswa Jalur Tesis:
              </span>
              {tesisList.map((t) => {
                const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                const isSelected = t.id === selectedTesisId;
                return (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTesisId(t.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50/30 dark:bg-purple-950/30 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {mhs?.nama}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{mhs?.nim}</span>
                    </div>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold mt-0.5">
                      {t.konsentrasi}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                      {t.judulTesis}
                    </p>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Progres Terkini:</span>
                      <span className="font-bold text-purple-700 dark:text-purple-300">
                        {t.tahapUjianTutup.status === 'Terjadwal'
                          ? 'Ujian Tutup'
                          : t.tahapSemhas.status === 'Lulus'
                          ? 'Siap Sidang'
                          : t.tahapSempro.status === 'Lulus'
                          ? 'Riset Lapangan'
                          : 'Proposal'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Column: 3 Stages Detail of Selected Tesis */}
            <div className="lg:col-span-2 space-y-4">
              {currentTesis && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-purple-600 uppercase tracking-wider">
                        Detail Capstone Tesis
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                        {currentTesis.judulTesis}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mahasiswa: <strong>{getMhsName(currentTesis.mahasiswaId)}</strong> • Konsentrasi: {currentTesis.konsentrasi}
                      </p>
                    </div>

                    <button
                      onClick={handlePrintBeritaAcaraTesis}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 hover:bg-purple-100 text-xs font-bold transition shrink-0"
                    >
                      <Printer className="w-4 h-4" /> Cetak Berita Acara
                    </button>
                  </div>

                  {/* Pembimbing Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Pembimbing Utama (I):</span>
                      <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{getDosenName(currentTesis.pembimbing1Id)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Pembimbing Pendamping (II):</span>
                      <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">{getDosenName(currentTesis.pembimbing2Id)}</p>
                    </div>
                  </div>

                  {/* TAHAP 1: SEMPRO */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold text-xs">
                          1
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          Tahap 1: Seminar Proposal Tesis (MKPKP013218 - 2 SKS)
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {currentTesis.tahapSempro.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Nilai Sempro:</span>
                        <p className="text-sm font-black text-emerald-600">{currentTesis.tahapSempro.nilaiAkhirSempro || '-'}</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Persetujuan Etik:</span>
                        <p className="text-xs font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                          {currentTesis.tahapSempro.suratPersetujuanEtik ? 'Lolos Uji Etik' : 'Belum Ada'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Tanggal Seminar:</span>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                          {currentTesis.tahapSempro.tanggalSeminar || 'Belum Terjadwal'}
                        </p>
                      </div>
                    </div>

                    {currentTesis.tahapSempro.catatanRevisi && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                        Catatan Penguji: "{currentTesis.tahapSempro.catatanRevisi}"
                      </p>
                    )}

                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setInputSkor1(currentTesis.tahapSempro.skorProposalR2 || 88);
                          setInputSkor2(currentTesis.tahapSempro.skorPresentasiR6 || 90);
                          setInputSkor3(currentTesis.tahapSempro.skorSikapR8 || 92);
                          setInputNote(currentTesis.tahapSempro.catatanRevisi || '');
                          setIsScoreSemproOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold"
                      >
                        Input/Perbarui Nilai Sempro
                      </button>
                    </div>
                  </div>

                  {/* TAHAP 2: SEMHAS */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
                          2
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          Tahap 2: Seminar Hasil Penelitian
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {currentTesis.tahapSemhas.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Uji Kemiripan Turnitin:</span>
                        <p className={`text-sm font-black ${Number(currentTesis.tahapSemhas.ujiKemiripanTurnitinPersen) <= 20 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {currentTesis.tahapSemhas.ujiKemiripanTurnitinPersen ? `${currentTesis.tahapSemhas.ujiKemiripanTurnitinPersen}% (Batas <20%)` : '-'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Draf Artikel Jurnal:</span>
                        <p className="text-xs font-bold text-emerald-600 mt-0.5">
                          {currentTesis.tahapSemhas.drafArtikelJurnalSiap ? 'Siap Submit' : 'Belum Lengkap'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Nilai Semhas:</span>
                        <p className="text-sm font-black text-blue-600">{currentTesis.tahapSemhas.nilaiAkhirSemhas || '-'}</p>
                      </div>
                    </div>

                    {currentTesis.tahapSemhas.catatanRevisi && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 italic">
                        Catatan Penguji: "{currentTesis.tahapSemhas.catatanRevisi}"
                      </p>
                    )}

                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setInputTurnitin(currentTesis.tahapSemhas.ujiKemiripanTurnitinPersen || 15);
                          setInputSkor1(currentTesis.tahapSemhas.skorSubstansiR6 || 90);
                          setInputSkor2(currentTesis.tahapSemhas.skorNaskahR7 || 90);
                          setInputNote(currentTesis.tahapSemhas.catatanRevisi || '');
                          setIsScoreSemhasOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold"
                      >
                        Input/Perbarui Nilai Semhas & Turnitin
                      </button>
                    </div>
                  </div>

                  {/* TAHAP 3: UJIAN TUTUP */}
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-xs">
                          3
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                          Tahap 3: Ujian Tutup / Sidang Tesis (MKPKP014619 - 6 SKS)
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                        {currentTesis.tahapUjianTutup.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Nilai Akhir Tesis:</span>
                        <p className="text-sm font-black text-purple-600">
                          {currentTesis.tahapUjianTutup.nilaiAkhirTesis || '-'} ({currentTesis.tahapUjianTutup.hurufMutu || '-'})
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">Tanggal Ujian:</span>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                          {currentTesis.tahapUjianTutup.tanggalUjian || 'Menunggu Jadwal'}
                        </p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                        <span className="text-slate-400 text-[10px]">SK Yudisium Pasca:</span>
                        <p className="text-[10px] font-mono font-bold text-slate-700 dark:text-slate-300 truncate mt-0.5">
                          {currentTesis.tahapUjianTutup.nomorSkKelulusan || 'Belum Terbit'}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setInputSkor1(currentTesis.tahapUjianTutup.skorPelaksanaanRiset || 90);
                          setInputSkor2(currentTesis.tahapUjianTutup.skorNaskahTesis || 92);
                          setInputSkor3(currentTesis.tahapUjianTutup.skorUjianTesis || 91);
                          setInputSkNumber(currentTesis.tahapUjianTutup.nomorSkKelulusan || `SK-YUDISIUM/084/UNIMEN-PASCA/2026`);
                          setInputNote(currentTesis.tahapUjianTutup.catatanTimPenguji || '');
                          setIsScoreTutupOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow"
                      >
                        Penilaian Sidang & Yudisium
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* JALUR 2: REKOGNISI ARTIKEL PUBLIKASI */}
      {activeTab === 'rekognisi' && (
        <div className="space-y-6">
          {/* Explanation Card */}
          <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-amber-900 dark:text-amber-200">
                  Jalur Rekognisi Artikel Ilmiah (Diseminasi & Ekuivalensi Tesis):
                </p>
                <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
                  Sesuai IK-CPL 4.1 dan 4.2: Mahasiswa yang mempublikasikan hasil riset pada <strong>Jurnal Sinta 1, Sinta 2, Scopus (Q1-Q4), atau WoS</strong> berhak mengajukan Rekognisi Diseminasi Publikasi sebagai pengganti Ujian Tesis biasa dengan nilai otomatis setara A / B+.
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsNewRekognisiOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              Ajukan Rekognisi Baru
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* List Rekognisi */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Pengajuan Rekognisi Publikasi:
              </span>
              {rekognisiList.map((r) => {
                const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
                const isSelected = r.id === selectedRekognisiId;
                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRekognisiId(r.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/30 dark:bg-amber-950/30 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {mhs?.nama}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        {r.indeksJurnal}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white mt-1 line-clamp-2">
                      {r.judulArtikel}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 italic">{r.namaJurnal}</p>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Status:</span>
                      <span className="font-bold text-emerald-600">{r.statusDiseminasi}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Rekognisi Detail & Review Form */}
            <div className="lg:col-span-2 space-y-4">
              {currentRekognisi && (
                <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
                  <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          {currentRekognisi.indeksJurnal}
                        </span>
                        <span className="text-xs font-bold text-emerald-600">
                          Status: {currentRekognisi.statusDiseminasi}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
                        {currentRekognisi.judulArtikel}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mahasiswa: <strong>{getMhsName(currentRekognisi.mahasiswaId)}</strong> • Jurnal: <strong>{currentRekognisi.namaJurnal}</strong>
                      </p>
                    </div>

                    <button
                      onClick={handlePrintSkRekognisi}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 hover:bg-amber-100 text-xs font-bold transition shrink-0"
                    >
                      <Printer className="w-4 h-4" /> Cetak SK Ekuivalensi
                    </button>
                  </div>

                  {/* Metadata and links */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-bold">Nomor Surat LoA:</span>
                      <p className="font-mono font-bold text-slate-800 dark:text-slate-200">{currentRekognisi.nomorLoA}</p>
                      <p className="text-[11px] text-slate-500">Diterima pada: {currentRekognisi.tanggalAccepted}</p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1">
                      <span className="text-slate-400 text-[10px] uppercase font-bold">DOI / Tautan Artikel:</span>
                      {currentRekognisi.urlArtikel ? (
                        <a
                          href={currentRekognisi.urlArtikel}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-emerald-600 hover:underline flex items-center gap-1 font-bold truncate"
                        >
                          {currentRekognisi.urlArtikel} <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <p className="text-slate-400 font-mono">Belum terbit online</p>
                      )}
                    </div>
                  </div>

                  {/* Scoring Box */}
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-yellow-500/10 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-slate-500 font-bold block">
                        Nilai Konversi Ekuivalensi Tesis (MKPKP014619 · 6 SKS):
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl font-black text-amber-700 dark:text-amber-300">
                          {currentRekognisi.nilaiEkuivalensiTesis}
                        </span>
                        <span className="text-lg font-bold text-emerald-600">
                          (Huruf Mutu: {currentRekognisi.hurufMutuEkuivalensi})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Substansi: {currentRekognisi.skorSubstansiDiseminasi} • Kebaruan: {currentRekognisi.skorKontribusiKebaruan} • PCK SD: {currentRekognisi.skorKesesuaianKonsentrasi}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setInputSkor1(currentRekognisi.nilaiEkuivalensiTesis);
                        setInputSkNumber(currentRekognisi.nomorSkEkuivalensi || `SK-EKUIV/DIR-PASCA/042/2026`);
                        setInputNote(currentRekognisi.catatanReviewer || '');
                        setIsReviewRekognisiModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow"
                    >
                      Verifikasi & Sahkan Ekuivalensi
                    </button>
                  </div>

                  {currentRekognisi.catatanReviewer && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Catatan Dewan Penguji & Kaprodi:
                      </span>
                      <p className="text-slate-600 dark:text-slate-400 italic">
                        "{currentRekognisi.catatanReviewer}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* JALUR 3: REPOSITORI DOKUMEN DIGITAL TESIS & REKOGNISI */}
      {activeTab === 'repositori' && (
        <StudentDocumentRepositoryView
          title="Repositori Berkas Resmi Tugas Akhir & Rekognisi"
          description="Arsip dan verifikasi terpusat untuk Naskah Final Tesis (PDF), LoA Resmi Jurnal, Artikel Rekognisi Sinta/Scopus, dan Sertifikat Kemiripan Turnitin."
        />
      )}

      {/* Modal: Tambah Rekognisi Baru */}
      {isNewRekognisiOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-amber-600" />
              Pengajuan Rekognisi Publikasi Ilmiah
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pengganti Ujian Tesis (Ekuivalensi Tesis OBE KKNI Level 8).
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Mahasiswa Pengusul:
                </label>
                <select
                  value={formMhsId}
                  onChange={(e) => setFormMhsId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                >
                  {mahasiswaList.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama} ({m.nim}) - {m.konsentrasi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Artikel Ilmiah:
                </label>
                <textarea
                  rows={2}
                  value={formJudul}
                  onChange={(e) => setFormJudul(e.target.value)}
                  placeholder="Judul lengkap artikel ilmiah..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Jurnal Ilmiah:
                  </label>
                  <input
                    type="text"
                    value={formNamaJurnal}
                    onChange={(e) => setFormNamaJurnal(e.target.value)}
                    placeholder="Contoh: Jurnal Prima Edukasia"
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Indeks Akreditasi:
                  </label>
                  <select
                    value={formIndeks}
                    onChange={(e) => setFormIndeks(e.target.value as any)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  >
                    <option value="Sinta 1">Sinta 1 (Garuda/Dikti)</option>
                    <option value="Sinta 2">Sinta 2</option>
                    <option value="Scopus Q1">Scopus Q1</option>
                    <option value="Scopus Q2">Scopus Q2</option>
                    <option value="Scopus Q3">Scopus Q3</option>
                    <option value="WoS / ESCI">WoS / ESCI</option>
                    <option value="Prosiding Internasional Terindeks">Prosiding Internasional</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nomor Surat LoA:
                  </label>
                  <input
                    type="text"
                    value={formLoaNumber}
                    onChange={(e) => setFormLoaNumber(e.target.value)}
                    placeholder="Contoh: LOA/JPE-UNY/2026/041"
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    DOI / Tautan Artikel (Opsional):
                  </label>
                  <input
                    type="text"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsNewRekognisiOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={handleSaveNewRekognisi}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow"
              >
                Ajukan Berkas Rekognisi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nilai Sempro */}
      {isScoreSemproOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600" />
              Penilaian Seminar Proposal Tesis (R2, R6, R8)
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Skor Rubrik R2 (Rancangan Penelitian 60%):
                </label>
                <input
                  type="number"
                  value={inputSkor1}
                  onChange={(e) => setInputSkor1(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Skor Rubrik R6 (Presentasi Seminar 30%):
                </label>
                <input
                  type="number"
                  value={inputSkor2}
                  onChange={(e) => setInputSkor2(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Revisi Proposal:
                </label>
                <input
                  type="text"
                  value={inputNote}
                  onChange={(e) => setInputNote(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsScoreSemproOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const final = Math.round((inputSkor1 * 0.6 + inputSkor2 * 0.3 + inputSkor3 * 0.1) * 10) / 10;
                  updateTesisSempro(currentTesis.id, {
                    skorProposalR2: inputSkor1,
                    skorPresentasiR6: inputSkor2,
                    skorSikapR8: inputSkor3,
                    nilaiAkhirSempro: final,
                    status: 'Lulus',
                    catatanRevisi: inputNote,
                  });
                  setIsScoreSemproOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow"
              >
                Simpan & Nyatakan Lulus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nilai Semhas */}
      {isScoreSemhasOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-blue-600" />
              Penilaian Seminar Hasil & Cek Turnitin
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Persentase Kemiripan Turnitin (Wajib &lt; 20%):
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={inputTurnitin}
                  onChange={(e) => setInputTurnitin(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Skor Presentasi & Substansi R6 (0 - 100):
                </label>
                <input
                  type="number"
                  value={inputSkor1}
                  onChange={(e) => setInputSkor1(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Skor Naskah Tesis R7 (0 - 100):
                </label>
                <input
                  type="number"
                  value={inputSkor2}
                  onChange={(e) => setInputSkor2(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsScoreSemhasOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const final = Math.round((inputSkor1 * 0.45 + inputSkor2 * 0.45 + 90 * 0.1) * 10) / 10;
                  updateTesisSemhas(currentTesis.id, {
                    ujiKemiripanTurnitinPersen: inputTurnitin,
                    skorSubstansiR6: inputSkor1,
                    skorNaskahR7: inputSkor2,
                    nilaiAkhirSemhas: final,
                    status: 'Lulus',
                    drafArtikelJurnalSiap: true,
                  });
                  setIsScoreSemhasOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold shadow"
              >
                Simpan & Luluskan Semhas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Ujian Tutup / Sidang Akhir */}
      {isScoreTutupOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-purple-600" />
              Penilaian Ujian Tutup (Sidang Tesis MKPKP014619)
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pelaksanaan Riset (20%):
                </label>
                <input
                  type="number"
                  value={inputSkor1}
                  onChange={(e) => setInputSkor1(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Naskah Tesis (50%):
                </label>
                <input
                  type="number"
                  value={inputSkor2}
                  onChange={(e) => setInputSkor2(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Ujian Sidang Tim Penguji (30%):
                </label>
                <input
                  type="number"
                  value={inputSkor3}
                  onChange={(e) => setInputSkor3(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nomor SK Yudisium Kelulusan:
                </label>
                <input
                  type="text"
                  value={inputSkNumber}
                  onChange={(e) => setInputSkNumber(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsScoreTutupOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  const final = Math.round((inputSkor1 * 0.2 + inputSkor2 * 0.5 + inputSkor3 * 0.3) * 10) / 10;
                  const mutu = final >= 85 ? 'A' : (final >= 75 ? 'B+' : 'B');
                  updateTesisUjianTutup(currentTesis.id, {
                    skorPelaksanaanRiset: inputSkor1,
                    skorNaskahTesis: inputSkor2,
                    skorUjianTesis: inputSkor3,
                    nilaiAkhirTesis: final,
                    hurufMutu: mutu,
                    status: 'Lulus',
                    nomorSkKelulusan: inputSkNumber,
                  });
                  setIsScoreTutupOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold shadow"
              >
                Sahkan Kelulusan Yudisium
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Review Rekognisi */}
      {isReviewRekognisiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
              Sahkan Ekuivalensi Rekognisi Artikel
            </h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nilai Ekuivalensi Tesis (0 - 100):
                </label>
                <input
                  type="number"
                  value={inputSkor1}
                  onChange={(e) => setInputSkor1(Number(e.target.value))}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nomor SK Ekuivalensi Direktur Pascasarjana:
                </label>
                <input
                  type="text"
                  value={inputSkNumber}
                  onChange={(e) => setInputSkNumber(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Pengesahan Direktur / Kaprodi:
                </label>
                <textarea
                  rows={2}
                  value={inputNote}
                  onChange={(e) => setInputNote(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setIsReviewRekognisiModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  reviewRekognisi(
                    currentRekognisi.id,
                    'Disahkan Direktur Pascasarjana',
                    inputSkor1,
                    inputSkor1 >= 85 ? 'A' : 'B+',
                    inputSkNumber,
                    inputNote
                  );
                  setIsReviewRekognisiModalOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold shadow"
              >
                Sahkan & Terbitkan SK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
