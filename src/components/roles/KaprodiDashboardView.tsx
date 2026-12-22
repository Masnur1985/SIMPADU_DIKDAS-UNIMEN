import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  BookOpen,
  Award,
  Users,
  LineChart,
  Send,
  Calendar,
  CheckCircle2,
  Clock,
  UserCheck,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Download,
  Printer,
  RefreshCw,
  FileText,
  AlertCircle,
  Edit3,
  FileSpreadsheet,
  Search,
  Filter,
  Building2,
  GraduationCap,
  Scale,
  Eye,
  Layers,
  FileCheck,
  X,
  Key,
  Star,
  FileCheck2,
  ClipboardList,
  Lock
} from 'lucide-react';
import { DokumenTugasKuliah, KategoriTugasKuliah, MataKuliah } from '../../types';
import {
  printRpsMataKuliahDocument,
  printLaporanKemajuanTesisPdf,
  exportLaporanKemajuanTesisExcel,
  printBeritaAcaraTelaahRpsOfficial,
  printRekapLaporanBulananAkreditasiUnggulPdf
} from '../../utils/export';
import { computeLiveSpuReadiness } from '../../utils/spuSync';
import {
  isRpsUploadedByDosen,
  isInstrumenSoalUploadedByDosen,
  downloadDataUrlFile
} from '../../utils/documentAccess';
import { AuditBimbinganTesisView } from '../analytics/AuditBimbinganTesisView';
import { DistribusiBebanBimbinganView } from '../analytics/DistribusiBebanBimbinganView';
import { SidangTesisSchedulingView } from '../SidangTesisSchedulingView';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';
import { KaprodiBapValidationView } from '../bap/KaprodiBapValidationView';
import { MasterDataUserSection } from '../master/MasterDataUserSection';
import { KaprodiEdomView } from '../edom/KaprodiEdomView';
import { ManajemenAngkatanMahasiswaView } from '../master/ManajemenAngkatanMahasiswaView';
import { KaprodiValidasiAkreditasiDashboard } from '../akreditasi/KaprodiValidasiAkreditasiDashboard';
import { KaprodiSurveiKepuasanView } from '../survei/KaprodiSurveiKepuasanView';
import { SurveiExportCenterBar } from '../survei/SurveiExportCenterBar';

export interface KaprodiDashboardViewProps {
  initialTab?: 'overview' | 'audit-bimbingan' | 'distribusi-beban' | 'jadwal-sidang' | 'laporan-kemajuan' | 'penugasan-ta' | 'validasi-rps' | 'audit-asesmen' | 'validasi-bap' | 'master-user' | 'evaluasi-edom' | 'kelola-mahasiswa' | 'validasi-akreditasi' | 'survei-kepuasan';
}

export const KaprodiDashboardView: React.FC<KaprodiDashboardViewProps> = ({ initialTab = 'overview' }) => {
  const {
    mataKuliahList,
    pertemuanList,
    tesisList,
    rekognisiList,
    mahasiswaList,
    dosenList,
    angkatanList,
    userAccounts,
    monthlyReports,
    logbookTesisList,
    defenseSlotList,
    dokumenTugasKuliahList,
    catatUnduhanDokumenTugas,
    setActiveTab,
    assignPembimbingPengujiTesis,
    reviewRekognisi,
    validasiRpsKaprodi,
    muatDataTerbaruDosenMataKuliah,
    edomSubmissions,
    dosenLuaranList,
    mahasiswaKaryaList,
    surveiKepuasanSubmissions,
    nilaiMahasiswaList,
    dokumenAkreditasiList,
    jurnalAkademikList,
    syncLuaranKeDataDukungAkreditasi,
  } = useApp();

  const pendingValidasiAkreditasi =
    dosenLuaranList.filter((d) => d.statusValidasiAkreditasi === 'Menunggu Verifikasi').length +
    mahasiswaKaryaList.filter((m) => m.statusValidasiAkreditasi === 'Menunggu Verifikasi').length;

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

  const uploadedInstrumenList = useMemo(
    () => dokumenTugasKuliahList.filter((d) => isInstrumenSoalUploadedByDosen(d)),
    [dokumenTugasKuliahList]
  );

  // Navigation tab in Kaprodi Dashboard
  const [kaprodiTab, setKaprodiTab] = useState<'overview' | 'audit-bimbingan' | 'distribusi-beban' | 'jadwal-sidang' | 'laporan-kemajuan' | 'penugasan-ta' | 'validasi-rps' | 'audit-asesmen' | 'validasi-bap' | 'master-user' | 'evaluasi-edom' | 'kelola-mahasiswa' | 'validasi-akreditasi' | 'survei-kepuasan'>(initialTab);

  React.useEffect(() => {
    if (initialTab) {
      setKaprodiTab(initialTab);
    }
  }, [initialTab]);

  React.useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setKaprodiTab(e.detail);
      }
    };
    window.addEventListener('switch-kaprodi-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-kaprodi-tab', handleSwitchTab);
  }, []);

  // Filter states for Pelaporan Kemajuan Tesis ke Rektorat
  const [laporanKonsentrasiFilter, setLaporanKonsentrasiFilter] = useState<string>('all');
  const [laporanTahapFilter, setLaporanTahapFilter] = useState<string>('all');
  const [laporanAngkatanFilter, setLaporanAngkatanFilter] = useState<string>('all');
  const [laporanSearchQuery, setLaporanSearchQuery] = useState<string>('');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const [showSyncSuccessToast, setShowSyncSuccessToast] = useState(false);
  const handleMuatDataTerbaru = () => {
    muatDataTerbaruDosenMataKuliah();
    setShowSyncSuccessToast(true);
    setTimeout(() => setShowSyncSuccessToast(false), 4500);
  };

  const handleExportPdf = () => {
    printLaporanKemajuanTesisPdf(tesisList, mahasiswaList, dosenList, rekognisiList, {
      konsentrasi: laporanKonsentrasiFilter,
      statusTahap: laporanTahapFilter,
      angkatan: laporanAngkatanFilter
    });
    setExportNotice('Dokumen PDF resmi laporan kemajuan tesis berhasil disiapkan untuk dicetak/disimpan.');
    setTimeout(() => setExportNotice(null), 5000);
  };

  const handleExportExcel = () => {
    exportLaporanKemajuanTesisExcel(tesisList, mahasiswaList, dosenList, rekognisiList, {
      konsentrasi: laporanKonsentrasiFilter,
      statusTahap: laporanTahapFilter,
      angkatan: laporanAngkatanFilter
    });
    setExportNotice('File Excel/CSV kemajuan tesis berhasil diunduh untuk pelaporan pihak Rektorat.');
    setTimeout(() => setExportNotice(null), 5000);
  };

  // Overdue count for audit SLA
  const overduePendingDrafts = logbookTesisList.filter((l) => {
    if (l.tanggalReview) return false;
    const diffDays = Math.max(1, Math.round((new Date().getTime() - new Date(l.tanggal).getTime()) / (1000 * 3600 * 24)));
    return diffDays > 3;
  }).length;

  // RPS Validation State & Checklist SPMI OBE
  const [selectedRpsCourseKode, setSelectedRpsCourseKode] = useState<string | null>(null);
  const [isRpsValidationModalOpen, setIsRpsValidationModalOpen] = useState(false);
  const [rpsValidationDecision, setRpsValidationDecision] = useState<'Tervalidasi Kaprodi' | 'Perlu Revisi'>('Tervalidasi Kaprodi');
  const [rpsValidationNote, setRpsValidationNote] = useState('');
  const [rpsFilterStatus, setRpsFilterStatus] = useState<'all' | 'menunggu' | 'tervalidasi' | 'revisi'>('all');
  const [rpsChecklist, setRpsChecklist] = useState({
    identitasMk: true,
    pemetaanCplCpmk: true,
    silabus16Pertemuan: true,
    komposisi6Komponen: true,
    integrasiTikAi: true,
    rubrikDanStandarS2: true,
  });

  const selectedRpsCourse = mataKuliahList.find((m) => m.kode === selectedRpsCourseKode);

  const handleOpenValidateRpsModal = (courseKode: string) => {
    const c = mataKuliahList.find((m) => m.kode === courseKode);
    setSelectedRpsCourseKode(courseKode);
    setRpsValidationDecision(c?.statusValidasiRps === 'Perlu Revisi' ? 'Perlu Revisi' : 'Tervalidasi Kaprodi');
    setRpsValidationNote(
      c?.catatanValidasiRps ||
      'RPS telah memenuhi standar mutu kurikulum OBE KKNI Level 8, selaras dengan pemetaan CPL-1 (39%) & CPL-2 (61%), silabus 16 pertemuan mendalam (mindful, meaningful, joyful), dan sistem asesmen 6 komponen resmi (10%, 10%, 20%, 14%, 21%, 25%).'
    );
    setRpsChecklist({
      identitasMk: true,
      pemetaanCplCpmk: true,
      silabus16Pertemuan: true,
      komposisi6Komponen: true,
      integrasiTikAi: true,
      rubrikDanStandarS2: true,
    });
    setIsRpsValidationModalOpen(true);
  };

  const handleSaveRpsValidation = () => {
    if (!selectedRpsCourseKode) return;
    if (rpsValidationDecision === 'Tervalidasi Kaprodi' && !isRpsUploadedByDosen(selectedRpsCourse)) {
      setKaprodiNotice(`RPS [${selectedRpsCourseKode}] belum dapat divalidasi karena dosen pengampu belum mengunggah dokumen RPS.`);
      setTimeout(() => setKaprodiNotice(null), 5000);
      return;
    }
    validasiRpsKaprodi(selectedRpsCourseKode, rpsValidationDecision, rpsValidationNote.trim());
    setIsRpsValidationModalOpen(false);
    setKaprodiNotice(`RPS [${selectedRpsCourseKode}] berhasil disahkan dengan status "${rpsValidationDecision}". Berita acara telaah telah diterbitkan.`);
    setTimeout(() => setKaprodiNotice(null), 5000);
  };

  const handlePrintBeritaAcaraRps = (course: MataKuliah) => {
    printBeritaAcaraTelaahRpsOfficial(course, dosenList, course.catatanValidasiRps, rpsChecklist);
  };

  const handleExportRekapBulananUnggul = () => {
    printRekapLaporanBulananAkreditasiUnggulPdf({
      periodLabel: 'Semua Periode Bulanan',
      reports: monthlyReports,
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
    setKaprodiNotice(`Ekspor PDF Rekapitulasi Laporan Bulanan (${monthlyReports.length} laporan) berstandar Akreditasi Unggul LAMDIK telah disiapkan.`);
    setTimeout(() => setKaprodiNotice(null), 5000);
  };

  const [selectedTesisToAssign, setSelectedTesisToAssign] = useState<string | null>(null);
  const [pemb1, setPemb1] = useState('dos-1');
  const [pemb2, setPemb2] = useState('dos-25');
  const [peng1, setPeng1] = useState('dos-15');
  const [peng2, setPeng2] = useState('dos-6');

  // Stats
  const mkNeedsKaprodi = mataKuliahList.filter((m) => m.statusPenugasan === 'Diajukan').length;
  const tesisNeedsAssignment = tesisList.filter((t) => !t.penguji1Id || !t.penguji2Id).length;
  const rekogNeedsReview = rekognisiList.filter((r) => r.statusDiseminasi === 'Diajukan' || r.statusDiseminasi === 'Review Penguji').length;

  const handleOpenAssignModal = (tesisId: string) => {
    const t = tesisList.find((x) => x.id === tesisId);
    if (t) {
      setPemb1(t.pembimbing1Id);
      setPemb2(t.pembimbing2Id);
      setPeng1(t.penguji1Id || 'dos-15');
      setPeng2(t.penguji2Id || 'dos-6');
      setSelectedTesisToAssign(tesisId);
    }
  };

  const handleSavePembimbingPenguji = () => {
    if (!selectedTesisToAssign) return;
    assignPembimbingPengujiTesis(selectedTesisToAssign, pemb1, pemb2, peng1, peng2);
    setSelectedTesisToAssign(null);
    setKaprodiNotice('Penugasan dewan pembimbing & penguji tesis berhasil ditetapkan dan diteruskan ke Direktur Pascasarjana.');
    setTimeout(() => setKaprodiNotice(null), 4500);
  };

  // State & Handlers: Audit Dokumen Tugas Kuliah 6 Asesmen OBE
  const [auditCourseFilter, setAuditCourseFilter] = useState<string>('all');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<'all' | KategoriTugasKuliah>('all');
  const [auditSearchQuery, setAuditSearchQuery] = useState<string>('');
  const [auditComplianceFilter, setAuditComplianceFilter] = useState<'all' | 'lengkap' | 'sebagian' | 'belum'>('all');
  const [previewDocKaprodi, setPreviewDocKaprodi] = useState<DokumenTugasKuliah | null>(null);
  const [kaprodiNotice, setKaprodiNotice] = useState<string | null>(null);

  const handleDownloadDocKaprodi = (doc: DokumenTugasKuliah) => {
    if (!isInstrumenSoalUploadedByDosen(doc)) {
      setKaprodiNotice(`Dokumen instrumen "${doc.judul}" belum diunggah oleh dosen pengampu sehingga tidak dapat dilihat atau diunduh.`);
      setTimeout(() => setKaprodiNotice(null), 4500);
      return;
    }
    catatUnduhanDokumenTugas(doc.id);
    if (doc.fileData && doc.fileData.startsWith('data:')) {
      downloadDataUrlFile(doc.fileData, doc.namaFile);
    } else if (doc.fileUrl || doc.tautanEksternal) {
      const targetUrl = doc.fileUrl || doc.tautanEksternal || '';
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const docContent = `========================================================================
UNIVERSITAS MUHAMMADIYAH ENREKANG - DIREKTORAT PASCASARJANA
PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR
========================================================================
DOKUMEN RESMI PENUGASAN PERKULIAHAN BERBASIS OUTCOME-BASED EDUCATION (OBE)
------------------------------------------------------------------------
Mata Kuliah     : [${doc.mataKuliahKode}] ${doc.mataKuliahNama}
Dosen Pengampu  : ${doc.dosenNama}
Kategori Asesmen: ${doc.kategori.toUpperCase()}
Pertemuan Ke    : Pertemuan ${doc.pertemuan}
Bobot Nilai     : ${doc.bobotPersen}%
Tenggat Waktu   : ${doc.tenggatWaktu.replace('T', ' ')} WITA
Target CPMK     : ${(doc.cpmkTarget || []).join(', ')}
------------------------------------------------------------------------
JUDUL PENUGASAN:
${doc.judul}

PETUNJUK & INSTRUKSI PENGERJAAN:
${doc.deskripsi}

RUBRIK & KETENTUAN PENILAIAN:
${doc.rubrikPenilaian || 'Kesesuaian teori, orisinalitas ide, kedalaman analisis kritis, sitasi rujukan mutakhir.'}
========================================================================
Audit Verifikasi Kaprodi: Dr. Masnur, S.Pd., M.Pd.
Diunduh pada: ${new Date().toLocaleString('id-ID')}
========================================================================`;
      const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.namaFile || `Tugas_${doc.mataKuliahKode}_${doc.kategori}.txt`}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    setKaprodiNotice(`Dokumen [${doc.namaFile}] berhasil diunduh. Log unduhan tersinkronisasi.`);
    setTimeout(() => setKaprodiNotice(null), 4000);
  };

  const handleExportAuditCsv = () => {
    const headers = ['Kode MK', 'Nama Mata Kuliah', 'Semester', 'SKS', 'Dosen Pengampu', 'Individu', 'Kelompok', 'UTS', 'UAS', 'Proyek', 'Praktik', 'Skor Kepatuhan (x/6)', 'Persentase'];
    const rows = mataKuliahList.map(mk => {
      const docs = dokumenTugasKuliahList.filter(d => d.mataKuliahKode === mk.kode && isInstrumenSoalUploadedByDosen(d));
      const hasInd = docs.some(d => d.kategori === 'Individu') ? 'Ada' : 'Belum';
      const hasKel = docs.some(d => d.kategori === 'Kelompok') ? 'Ada' : 'Belum';
      const hasUts = docs.some(d => d.kategori === 'UTS') ? 'Ada' : 'Belum';
      const hasUas = docs.some(d => d.kategori === 'UAS') ? 'Ada' : 'Belum';
      const hasPro = docs.some(d => d.kategori === 'Proyek') ? 'Ada' : 'Belum';
      const hasPra = docs.some(d => d.kategori === 'Praktik') ? 'Ada' : 'Belum';
      const score = [hasInd, hasKel, hasUts, hasUas, hasPro, hasPra].filter(s => s === 'Ada').length;
      const dosenNama = dosenList.find(d => (mk.dosenPengampuIds || []).includes(d.id))?.nama || 'Dosen Pengampu';
      return [
        `"${mk.kode}"`,
        `"${mk.nama}"`,
        mk.semester,
        mk.sks,
        `"${dosenNama}"`,
        hasInd,
        hasKel,
        hasUts,
        hasUas,
        hasPro,
        hasPra,
        `${score}/6`,
        `${Math.round((score / 6) * 100)}%`
      ].join(',');
    });
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Audit_Kepatuhan_6_Asesmen_OBE_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setKaprodiNotice('Laporan CSV audit kepatuhan 6 asesmen berhasil diunduh.');
    setTimeout(() => setKaprodiNotice(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Kaprodi Hero Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-xs font-bold border border-emerald-500/30">
            Ketua Program Studi S2 Pendidikan Dasar • Dr. Masnur, S.Pd., M.Pd.
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            Dasbor Pengendalian Akademik Kaprodi
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl">
            Penugasan dosen pengampu kurikulum, penetapan pembimbing & penguji tugas akhir/diseminasi, serta audit ketercapaian CPMK & pelaporan otomatis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setKaprodiTab('kelola-mahasiswa')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'kelola-mahasiswa'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Kelola Data Mahasiswa, Angkatan, dan Dosen PA"
          >
            <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
            <span>Data Mahasiswa & Angkatan</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-teal-400 text-slate-950 font-extrabold">
              {mahasiswaList.length} Mhs
            </span>
          </button>

          <button
            onClick={() => setKaprodiTab('audit-asesmen')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'audit-asesmen'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Audit Kelengkapan Dokumen Tugas Perkuliahan 6 Asesmen OBE (Individu, Kelompok, UTS, UAS, Proyek, Praktik)"
          >
            <FileText className="w-3.5 h-3.5 text-amber-300" />
            <span>Audit 6 Asesmen OBE</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-400 text-slate-950 font-black tabular-nums">
              {uploadedInstrumenList.length} File
            </span>
          </button>

          <button
            onClick={() => setKaprodiTab('distribusi-beban')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'distribusi-beban'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Visualisasi Distribusi Beban Bimbingan Tesis Dosen Menggunakan Recharts"
          >
            <Scale className="w-3.5 h-3.5 text-amber-300" />
            <span>Distribusi Beban Dosen</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-teal-400 text-slate-950 font-extrabold">
              Recharts
            </span>
          </button>

          <button
            onClick={() => setKaprodiTab('laporan-kemajuan')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'laporan-kemajuan'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Buka Pelaporan Kemajuan Tesis Berkala ke Pihak Rektorat"
          >
            <Building2 className="w-3.5 h-3.5 text-amber-300" />
            <span>Pelaporan ke Rektorat</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-500/80 text-white font-extrabold">
              PDF & Excel
            </span>
          </button>

          <button
            onClick={() => setKaprodiTab('audit-bimbingan')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'audit-bimbingan'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Buka Dasbor Audit Durasi Respons Bimbingan Tesis Mahasiswa"
          >
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            <span>Audit Respons Tesis (SLA)</span>
            {overduePendingDrafts > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-500 text-white font-extrabold animate-pulse">
                {overduePendingDrafts} Lewat Batas
              </span>
            )}
          </button>

          <button
            onClick={() => setKaprodiTab('jadwal-sidang')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'jadwal-sidang'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Penjadwalan Sidang Tesis & Penetapan Dewan Penguji Otomatis"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Jadwal Sidang Tesis</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-400 text-slate-950 font-black">
              {defenseSlotList.filter((s) => s.status === 'Tersedia').length} Tersedia
            </span>
          </button>

          <button
            onClick={() => setActiveTab('akreditasi-mutu')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black"
            title="Buka Manajemen Mutu & Akreditasi Unggul (Buku 4 LAMDIK)"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
            <span>Akreditasi Unggul (Buku 4)</span>
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-slate-950 text-amber-300 font-extrabold tabular-nums">
              {liveSpuReport.fulfilledCount}/5 SPU
            </span>
          </button>

          <button
            onClick={() => setKaprodiTab('validasi-akreditasi')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow backdrop-blur-md cursor-pointer ${
              kaprodiTab === 'validasi-akreditasi'
                ? 'bg-amber-400 text-slate-950 font-black'
                : 'bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50'
            }`}
            title="Validasi Real-Time Kelengkapan Penelitian, Publikasi & HKI Dosen dan Mahasiswa"
          >
            <FileCheck2 className="w-3.5 h-3.5 text-amber-300" />
            <span>Validasi Data Akreditasi</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                pendingValidasiAkreditasi > 0
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-emerald-400 text-slate-950'
              }`}
            >
              {pendingValidasiAkreditasi > 0
                ? `${pendingValidasiAkreditasi} Pending`
                : `${dosenLuaranList.length + mahasiswaKaryaList.length} Item`}
            </span>
          </button>

          <button
            onClick={handleMuatDataTerbaru}
            className="px-4 py-2 rounded-xl bg-emerald-700/60 hover:bg-emerald-600/60 text-white font-bold text-xs border border-emerald-500/40 shadow transition flex items-center gap-1.5"
            title="Muat data kurikulum dan sesuaikan penugasan dosen pengampu terbaru"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-300" />
            <span>Memuat Data Terbaru</span>
          </button>
          <button
            onClick={() => setActiveTab('kurikulum')}
            className="px-4 py-2 rounded-xl bg-white text-emerald-900 font-bold text-xs shadow hover:bg-emerald-50 transition"
          >
            Tugaskan Dosen Pengampu &rarr;
          </button>
        </div>
      </div>

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setKaprodiTab(tab as any)} />

      {/* Sub Tabs Navigation Kaprodi */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          onClick={() => setKaprodiTab('overview')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'overview'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" /> 1. Ringkasan & Pengendalian
        </button>

        <button
          onClick={() => setKaprodiTab('distribusi-beban')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'distribusi-beban'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Scale className="w-4 h-4 text-amber-300" /> 2. Distribusi Beban Bimbingan (Keadilan SPMI)
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-teal-400 text-slate-950 font-black">
            Recharts
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('jadwal-sidang')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'jadwal-sidang'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4 text-amber-300" /> 3. Penjadwalan Sidang Tesis (AI Matching)
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
            {defenseSlotList.length} Slot
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('audit-bimbingan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'audit-bimbingan'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4 text-amber-300" /> 4. Audit Respons Bimbingan Tesis (SLA)
          {overduePendingDrafts > 0 ? (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-black animate-pulse">
              {overduePendingDrafts} Kritis
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold">
              Sesuai SLA
            </span>
          )}
        </button>

        <button
          onClick={() => setKaprodiTab('laporan-kemajuan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'laporan-kemajuan'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-4 h-4 text-emerald-400" /> 5. Pelaporan Kemajuan Tesis ke Rektorat
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
            PDF & Excel
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('penugasan-ta')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'penugasan-ta'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4" /> 6. Penugasan Pembimbing & Penguji TA ({tesisList.length + rekognisiList.length})
        </button>

        <button
          onClick={() => setKaprodiTab('validasi-rps')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'validasi-rps'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" /> 7. Pengesahan & Validasi RPS ({mataKuliahList.length})
        </button>

        <button
          onClick={() => setKaprodiTab('audit-asesmen')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'audit-asesmen'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4 text-emerald-400" /> 8. Audit Dokumen Tugas Kuliah (6 Asesmen OBE)
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-400 text-slate-950 font-black tabular-nums">
            {uploadedInstrumenList.length} Berkas
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('validasi-bap')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'validasi-bap'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4 text-teal-300" /> 9. Validasi BAP & Presensi Sesi Kuliah
          {pertemuanList.filter((p) => p.bap?.statusValidasi === 'Menunggu Validasi Kaprodi').length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black animate-pulse">
              {pertemuanList.filter((p) => p.bap?.statusValidasi === 'Menunggu Validasi Kaprodi').length} Menunggu
            </span>
          )}
        </button>

        <button
          onClick={() => setKaprodiTab('master-user')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'master-user'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Key className="w-4 h-4 text-indigo-400" /> 10. Master Data User & Validasi
          {userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black animate-pulse">
              {userAccounts.filter((u) => u.statusAkun === 'Menunggu Validasi').length} Baru
            </span>
          )}
        </button>

        <button
          onClick={() => setKaprodiTab('evaluasi-edom')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'evaluasi-edom'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Star className="w-4 h-4 text-amber-300 fill-amber-300" /> 11. Monev EDOM Dosen (Sinkron Mhs & GPMF)
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-400 text-slate-950 font-black">
            {edomSubmissions.length} Respons
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('kelola-mahasiswa')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'kelola-mahasiswa'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-emerald-400" /> 12. Data Mahasiswa & Angkatan ({mahasiswaList.length})
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-teal-400 text-slate-950 font-black">
            {angkatanList.length} Angkatan
          </span>
        </button>

        <button
          onClick={() => setKaprodiTab('validasi-akreditasi')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'validasi-akreditasi'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-emerald-400" /> 13. Validasi Data Akreditasi (Dosen & Mhs)
          {pendingValidasiAkreditasi > 0 ? (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-amber-400 text-slate-950 font-black">
              {pendingValidasiAkreditasi} Menunggu
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-400 text-slate-950 font-black">
              Sinkron
            </span>
          )}
        </button>

        <button
          onClick={() => setKaprodiTab('survei-kepuasan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            kaprodiTab === 'survei-kepuasan'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4 text-emerald-400" /> 14. Survei Pelayanan, Visi &amp; RTL
          <span className="px-1.5 py-0.5 rounded-full text-[9px] bg-teal-400 text-slate-950 font-black">
            {surveiKepuasanSubmissions.length} Respons
          </span>
        </button>
      </div>

      {/* Toast Notice Ekspor & Kaprodi */}
      {(exportNotice || kaprodiNotice) && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 animate-fadeIn shadow-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{exportNotice || kaprodiNotice}</span>
        </div>
      )}

      {/* TAB: SURVEI KEPUASAN MAHASISWA BERKALA */}
      {kaprodiTab === 'survei-kepuasan' && (
        <div className="animate-fadeIn">
          <KaprodiSurveiKepuasanView role="kaprodi" />
        </div>
      )}

      {/* TAB: VALIDASI DATA AKREDITASI REAL-TIME (DOSEN & MAHASISWA) */}
      {kaprodiTab === 'validasi-akreditasi' && (
        <div className="animate-fadeIn">
          <KaprodiValidasiAkreditasiDashboard />
        </div>
      )}

      {/* TAB: KELOLA DATA MAHASISWA & ANGKATAN RESMI PRODI */}
      {kaprodiTab === 'kelola-mahasiswa' && (
        <div className="animate-fadeIn">
          <ManajemenAngkatanMahasiswaView allowCohortManagement={true} />
        </div>
      )}

      {/* TAB: MONEV EDOM DOSEN (SINKRONISASI MAHASISWA & GPMF) */}
      {kaprodiTab === 'evaluasi-edom' && (
        <KaprodiEdomView />
      )}

      {/* TAB: MASTER DATA USER & VALIDASI PENDAFTAR KAPRODI */}
      {kaprodiTab === 'master-user' && (
        <div className="animate-fadeIn">
          <MasterDataUserSection />
        </div>
      )}

      {/* TAB: VALIDASI BAP DIGITAL & PRESENSI KULIAH KAPRODI */}
      {kaprodiTab === 'validasi-bap' && (
        <KaprodiBapValidationView />
      )}

      {/* TAB: PENJADWALAN SIDANG TESIS (DEFENSE SLOTS & EXPERTISE EXAMINER ASSIGNMENT) */}
      {kaprodiTab === 'jadwal-sidang' && (
        <div className="animate-fadeIn">
          <SidangTesisSchedulingView />
        </div>
      )}

      {/* TAB: DISTRIBUSI BEBAN BIMBINGAN TESIS DOSEN (RECHARTS) */}
      {kaprodiTab === 'distribusi-beban' && (
        <div className="animate-fadeIn">
          <DistribusiBebanBimbinganView />
        </div>
      )}

      {/* TAB 2: AUDIT DURASI RESPONS BIMBINGAN TESIS (SLA) */}
      {kaprodiTab === 'audit-bimbingan' && (
        <div className="animate-fadeIn">
          <AuditBimbinganTesisView />
        </div>
      )}

      {/* TAB 3: PELAPORAN KEMAJUAN TESIS KE REKTORAT (PDF & EXCEL) */}
      {kaprodiTab === 'laporan-kemajuan' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header Pelaporan Rektorat & Tombol Ekspor */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Standar Akreditasi LAMDIK Unggul
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    Pelaporan Berkala Rektorat
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Periode: Semester Genap 2026/2027
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-emerald-600" />
                  Pelaporan Kemajuan Tesis & Tugas Akhir Mahasiswa S2
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
                  Laporan resmi komprehensif bagi Pihak Rektorat Universitas Muhammadiyah Enrekang untuk melacak progres seminar proposal, seminar hasil, kepatuhan Turnitin (&lt;20%), kelulusan sidang tutup/yudisium, dan publikasi jurnal bereputasi.
                </p>
              </div>

              {/* Action Buttons: Export to PDF & Excel */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-lg transition flex items-center gap-2 cursor-pointer group"
                  title="Cetak atau unduh dokumen format PDF resmi pelaporan Rektorat lengkap dengan Kop Surat UNIMEN & lembar pengesahan"
                >
                  <Printer className="w-4 h-4 group-hover:scale-110 transition" />
                  <span>Ekspor PDF Resmi (Rektorat)</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition flex items-center gap-2 cursor-pointer group"
                  title="Unduh seluruh data kemajuan tesis mahasiswa dalam format Excel / Spreadsheet (.CSV)"
                >
                  <FileSpreadsheet className="w-4 h-4 group-hover:scale-110 transition" />
                  <span>Ekspor Excel (.CSV)</span>
                </button>
              </div>
            </div>

            {/* Filter Controls Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Pencarian Mahasiswa / NIM / Judul:
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={laporanSearchQuery}
                    onChange={(e) => setLaporanSearchQuery(e.target.value)}
                    placeholder="Ketik nama, NIM, atau judul tesis..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Filter Konsentrasi:
                </label>
                <select
                  value={laporanKonsentrasiFilter}
                  onChange={(e) => setLaporanKonsentrasiFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">Semua Konsentrasi</option>
                  <option value="Pembelajaran IPA SD">Pembelajaran IPA SD</option>
                  <option value="Pembelajaran IPS SD">Pembelajaran IPS SD</option>
                  <option value="Inovasi Pendidikan SD">Inovasi Pendidikan SD</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Filter Status Tahap Tesis:
                </label>
                <select
                  value={laporanTahapFilter}
                  onChange={(e) => setLaporanTahapFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">Semua Tahap</option>
                  <option value="Proposal">Seminar Proposal</option>
                  <option value="Penelitian">Riset & Penelitian Lapangan</option>
                  <option value="Seminar Hasil">Seminar Hasil</option>
                  <option value="Ujian Tutup">Ujian Tutup / Sidang Tesis</option>
                  <option value="Lulus">Lulus / Siap Yudisium</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                  Filter Angkatan:
                </label>
                <select
                  value={laporanAngkatanFilter}
                  onChange={(e) => setLaporanAngkatanFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">Semua Angkatan</option>
                  <option value="2025/2026">Angkatan 2025/2026</option>
                  <option value="2024/2025">Angkatan 2024/2025</option>
                </select>
              </div>
            </div>
          </div>

          {/* Executive Metrics for Rectorate */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Total Mahasiswa Tesis
              </span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {tesisList.length}
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                Terdaftar di SIMPRODI
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                Lulus Sem. Proposal
              </span>
              <div className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                {tesisList.filter((t) => t.tahapSempro?.status === 'Lulus').length}
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">
                Masuk Tahap Riset
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
                Lulus Sem. Hasil
              </span>
              <div className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">
                {tesisList.filter((t) => t.tahapSemhas?.status === 'Lulus').length}
              </div>
              <span className="text-[10px] text-slate-500 font-semibold">
                Hasil Teruji
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                Lulus Ujian Tutup
              </span>
              <div className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {tesisList.filter((t) => t.tahapUjianTutup?.status === 'Lulus').length}
              </div>
              <span className="text-[10px] text-emerald-600 font-semibold">
                Siap Wisuda / Yudisium
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 block">
                Rerata Turnitin
              </span>
              <div className="text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 mt-1">
                14.2%
              </div>
              <span className="text-[10px] text-emerald-600 font-semibold">
                Standar &lt; 20% (Aman)
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
                Rerata Nilai Akhir
              </span>
              <div className="text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">
                88.5 (A)
              </div>
              <span className="text-[10px] text-purple-600 font-semibold">
                Sangat Memuaskan
              </span>
            </div>
          </div>

          {/* Interactive Table of Thesis Progress */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  Daftar Rinci Kemajuan Tesis Mahasiswa S2 Pendidikan Dasar
                </h3>
                <p className="text-xs text-slate-500">
                  Data real-time sinkron dengan logbook bimbingan tesis, penetapan SK, dan verifikasi dewan penguji.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Total: {
                    tesisList.filter((t) => {
                      const m = mahasiswaList.find((mhs) => mhs.id === t.mahasiswaId);
                      if (laporanKonsentrasiFilter !== 'all' && t.konsentrasi !== laporanKonsentrasiFilter) return false;
                      if (laporanTahapFilter !== 'all' && t.statusTahap !== laporanTahapFilter) return false;
                      if (laporanAngkatanFilter !== 'all' && m?.angkatan !== laporanAngkatanFilter) return false;
                      if (laporanSearchQuery.trim()) {
                        const q = laporanSearchQuery.toLowerCase();
                        const matchName = m?.nama.toLowerCase().includes(q);
                        const matchNim = m?.nim.toLowerCase().includes(q);
                        const matchTitle = (t.judulTesis || '').toLowerCase().includes(q);
                        if (!matchName && !matchNim && !matchTitle) return false;
                      }
                      return true;
                    }).length
                  } Mahasiswa
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-bold">
                    <th className="py-3 px-3.5 text-center w-12">No</th>
                    <th className="py-3 px-4 min-w-[200px]">Mahasiswa & Konsentrasi</th>
                    <th className="py-3 px-4 min-w-[260px]">Judul Tesis & Pembimbing</th>
                    <th className="py-3 px-3.5 text-center min-w-[120px]">Status Tahap</th>
                    <th className="py-3 px-3.5 text-center min-w-[120px]">Seminar Proposal</th>
                    <th className="py-3 px-3.5 text-center min-w-[140px]">Sem. Hasil & Turnitin</th>
                    <th className="py-3 px-3.5 text-center min-w-[130px]">Ujian Tutup & Nilai</th>
                    <th className="py-3 px-3.5 text-center min-w-[110px]">Aksi Laporan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tesisList
                    .filter((t) => {
                      const m = mahasiswaList.find((mhs) => mhs.id === t.mahasiswaId);
                      if (laporanKonsentrasiFilter !== 'all' && t.konsentrasi !== laporanKonsentrasiFilter) return false;
                      if (laporanTahapFilter !== 'all' && t.statusTahap !== laporanTahapFilter) return false;
                      if (laporanAngkatanFilter !== 'all' && m?.angkatan !== laporanAngkatanFilter) return false;
                      if (laporanSearchQuery.trim()) {
                        const q = laporanSearchQuery.toLowerCase();
                        const matchName = m?.nama.toLowerCase().includes(q);
                        const matchNim = m?.nim.toLowerCase().includes(q);
                        const matchTitle = (t.judulTesis || '').toLowerCase().includes(q);
                        if (!matchName && !matchNim && !matchTitle) return false;
                      }
                      return true;
                    })
                    .map((t, idx) => {
                      const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                      const pemb1 = dosenList.find((d) => d.id === t.pembimbing1Id);
                      const pemb2 = dosenList.find((d) => d.id === t.pembimbing2Id);

                      return (
                        <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3.5 text-center font-bold text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900 dark:text-white">
                              {mhs?.nama || 'Mahasiswa'}
                            </div>
                            <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                              NIM: {mhs?.nim}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              Angk. {mhs?.angkatan} • Smtr {mhs?.semester}
                            </div>
                            <div className="text-[10px] text-teal-600 dark:text-teal-400 font-medium">
                              {t.konsentrasi}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 leading-snug">
                              {t.judulTesis}
                            </p>
                            <div className="mt-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60 text-[10px] space-y-0.5">
                              <div className="text-slate-600 dark:text-slate-400">
                                <span className="font-bold text-slate-700 dark:text-slate-300">P1:</span>{' '}
                                {pemb1 ? `${pemb1.nama}, ${pemb1.gelar}` : 'Belum Ditugaskan'}
                              </div>
                              <div className="text-slate-600 dark:text-slate-400">
                                <span className="font-bold text-slate-700 dark:text-slate-300">P2:</span>{' '}
                                {pemb2 ? `${pemb2.nama}, ${pemb2.gelar}` : 'Belum Ditugaskan'}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              t.statusTahap === 'Ujian Tutup' || t.tahapUjianTutup?.status === 'Lulus'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : t.statusTahap === 'Seminar Hasil' || t.tahapSemhas?.status === 'Lulus'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {t.statusTahap || 'Proposal'}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-1">
                              {t.statusVerifikasiKaprodi ? '✓ Terverifikasi' : '○ Menunggu'}
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <div className={`font-bold ${
                              t.tahapSempro?.status === 'Lulus' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                            }`}>
                              {t.tahapSempro?.status || 'Belum'}
                            </div>
                            {t.tahapSempro?.nilaiAkhirSempro && (
                              <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                                Nilai: {t.tahapSempro.nilaiAkhirSempro}
                              </div>
                            )}
                            {t.tahapSempro?.tanggalSeminar && (
                              <div className="text-[9px] text-slate-400">
                                {t.tahapSempro.tanggalSeminar}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <div className={`font-bold ${
                              t.tahapSemhas?.status === 'Lulus' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
                            }`}>
                              {t.tahapSemhas?.status || 'Belum'}
                            </div>
                            {t.tahapSemhas?.ujiKemiripanTurnitinPersen !== undefined && (
                              <div className="mt-0.5">
                                <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-black ${
                                  t.tahapSemhas.ujiKemiripanTurnitinPersen < 20
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                }`}>
                                  Turnitin {t.tahapSemhas.ujiKemiripanTurnitinPersen}%
                                </span>
                              </div>
                            )}
                            {t.tahapSemhas?.nilaiAkhirSemhas && (
                              <div className="text-[10px] text-slate-600 dark:text-slate-400 font-semibold">
                                Nilai: {t.tahapSemhas.nilaiAkhirSemhas}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <div className={`font-bold ${
                              t.tahapUjianTutup?.status === 'Lulus' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'
                            }`}>
                              {t.tahapUjianTutup?.status || 'Belum'}
                            </div>
                            {t.tahapUjianTutup?.nilaiAkhirTesis && (
                              <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                                {t.tahapUjianTutup.nilaiAkhirTesis} ({t.tahapUjianTutup.hurufMutu || 'A'})
                              </div>
                            )}
                            {t.tahapUjianTutup?.nomorSkKelulusan && (
                              <div className="text-[9px] font-mono text-blue-600 dark:text-blue-400">
                                SK: {t.tahapUjianTutup.nomorSkKelulusan}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                printLaporanKemajuanTesisPdf([t], mahasiswaList, dosenList, undefined, {
                                  konsentrasi: t.konsentrasi
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold transition flex items-center gap-1 mx-auto cursor-pointer"
                              title="Cetak lembar pelaporan individual mahasiswa"
                            >
                              <FileText className="w-3 h-3 text-emerald-600" />
                              <span>Cetak</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Rekognisi Jurnal / Diseminasi Ilmiah Sub-Section */}
            {rekognisiList && rekognisiList.length > 0 && (
              <div className="p-4 sm:p-5 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-purple-600" />
                    Jalur Rekognisi Artikel Ilmiah Bereputasi (Sinta / Scopus)
                  </h4>
                  <span className="text-[10px] text-slate-500 font-bold">
                    {rekognisiList.length} Artikel Terdata
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {rekognisiList.map((rek) => {
                    const mhs = mahasiswaList.find((m) => m.id === rek.mahasiswaId);
                    return (
                      <div key={rek.id} className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {mhs?.nama} ({mhs?.nim})
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                            {rek.indeksJurnal || 'Sinta 2'}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 font-medium line-clamp-1">
                          "{rek.judulArtikel}"
                        </p>
                        <div className="text-[10px] text-slate-500 flex items-center justify-between">
                          <span>Jurnal: {rek.namaJurnal}</span>
                          <span className="font-bold text-emerald-600">Status: {rek.statusDiseminasi}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}


      {/* TAB 1: OVERVIEW KPI CARDS */}
      {kaprodiTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500">MK Menunggu Verifikasi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{mkNeedsKaprodi} MK</span>
                <span className={`text-[10px] font-bold ${mkNeedsKaprodi > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                  {mkNeedsKaprodi > 0 ? 'Perlu Telaah' : 'Tervalidasi'}
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500">Penetapan Penguji TA</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{tesisNeedsAssignment + rekogNeedsReview}</span>
                <span className="text-[10px] font-bold text-purple-600">Tesis & Rekog</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-semibold text-slate-500">Rata-rata CPMK Prodi</span>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-emerald-600">89.4%</span>
                <span className="text-[10px] font-bold text-emerald-600">Level Unggul (A)</span>
              </div>
            </div>

            {/* Monev EDOM Dosen (Sinkron Mahasiswa & GPMF) Card */}
            <div
              onClick={() => setKaprodiTab('evaluasi-edom')}
              className="bg-gradient-to-br from-emerald-50 to-teal-50/60 dark:from-slate-900 dark:to-slate-900 p-4 rounded-2xl border-2 border-emerald-300/80 dark:border-emerald-700/60 shadow-sm cursor-pointer hover:border-emerald-500 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                  Monev EDOM Dosen
                </span>
                <Star className="w-3.5 h-3.5 text-amber-500 group-hover:scale-110 transition fill-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-emerald-950 dark:text-emerald-100">
                  4.62 / 5.00
                </span>
                <span className="text-[10px] font-black text-emerald-600">
                  {edomSubmissions.length} Respons
                </span>
              </div>
              <div className="mt-1 text-[10px] text-slate-500 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping inline-block" />
                <span>Sinkron Real-Time</span>
              </div>
            </div>

            {/* Audit Respons Bimbingan Tesis Card */}
            <div
              onClick={() => setKaprodiTab('audit-bimbingan')}
              className="bg-gradient-to-br from-amber-50 to-orange-50/60 dark:from-slate-900 dark:to-slate-900 p-4 rounded-2xl border-2 border-amber-300/80 dark:border-amber-700/60 shadow-sm cursor-pointer hover:border-amber-500 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                  Audit SLA Bimbingan Tesis
                </span>
                <Clock className="w-3.5 h-3.5 text-amber-600 group-hover:scale-110 transition" />
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <span className="text-xl sm:text-2xl font-black text-amber-950 dark:text-amber-100">
                  2.9 Hari
                </span>
                <span className={`text-[10px] font-black ${overduePendingDrafts > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {overduePendingDrafts > 0 ? `${overduePendingDrafts} Lewat SLA!` : 'Kepatuhan 85%'}
                </span>
              </div>
            </div>

            <div
              onClick={() => setActiveTab('laporan-bulanan')}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm cursor-pointer hover:border-teal-500 transition group flex flex-col justify-between gap-2"
              title="Buka Sistem Rekapitulasi & Pelaporan Otomatis Bulanan"
            >
              <div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-500">Laporan Bulanan Dosen</span>
                  <Send className="w-3.5 h-3.5 text-teal-600 group-hover:translate-x-0.5 transition shrink-0" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-1">
                  <span className="text-xl sm:text-2xl font-black text-teal-600">{monthlyReports.length} Terbit</span>
                  <span className="text-[10px] font-bold text-teal-600">Otomatis Terkirim</span>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleExportRekapBulananUnggul();
                }}
                className="w-full py-1 px-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold transition flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3 h-3 shrink-0" />
                <span>Ekspor PDF Unggul</span>
              </button>
            </div>
          </div>

          {/* Pusat Ekspor Hasil Survei (EDOM, Visi Keilmuan, Pelayanan Akademik) */}
          <SurveiExportCenterBar role="kaprodi" compact />

          {/* RINGKASAN VISUAL PROGRES MAHASISWA BERDASARKAN ANGKATAN */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Ringkasan Mahasiswa per Angkatan & Ketuntasan Studi S2
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pemantauan capaian SKS, tahapan milestone riset/tesis, dan kelancaran studi {mahasiswaList.length} mahasiswa aktif
                  </p>
                </div>
              </div>

              <button
                onClick={() => setKaprodiTab('kelola-mahasiswa')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow transition flex items-center gap-1.5 self-start sm:self-auto"
              >
                <span>Buka Dasbor Visualisasi Lengkap</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Cohort Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Angkatan 2025/2025 (Pioneer) */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      Angkatan 2025/2025 (Pioneer)
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      Semester 4 • Kurikulum OBE S2 Pendidikan Dasar
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200">
                    {mahasiswaList.filter((m) => m.angkatan === '2025/2025' || m.angkatan === '2025/2027').length || 32} Mahasiswa
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600 dark:text-slate-400">Rata-rata Progres Studi:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-black tabular-nums">83.0% Selesai</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-600 h-full rounded-full" style={{ width: '83.0%' }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Capaian: <strong>~39 / 47 SKS</strong></span>
                    <span>Tahap: <strong className="text-amber-600">Ujian Tutup Tesis & Yudisium</strong></span>
                  </div>
                </div>
              </div>

              {/* Angkatan 2026/2027 */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-black text-slate-900 dark:text-white">
                      Angkatan 2026/2027 (Reguler)
                    </div>
                    <div className="text-xs text-slate-500 font-medium">
                      Semester 2 • Kurikulum Terintegrasi Rekognisi
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-200">
                    {mahasiswaList.filter((m) => m.angkatan === '2026/2027').length} Mahasiswa
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600 dark:text-slate-400">Rata-rata Progres Studi:</span>
                    <span className="text-blue-700 dark:text-blue-400 font-black tabular-nums">31.9% Selesai</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-blue-600 h-full rounded-full" style={{ width: '31.9%' }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Capaian: <strong>15 / 47 SKS</strong></span>
                    <span>Status: <strong className="text-blue-600">Semester 2 Berjalan (14 SKS)</strong></span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MONITOR SINKRONISASI KESIAPAN 5 SYARAT PERLU UNGGUL (SPU-1 s.d. SPU-5) */}
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kesiapan 5 Syarat Perlu Unggul (SPU) — Sinkron Data Mahasiswa & Dosen
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Status real-time {liveSpuReport.fulfilledCount} dari {liveSpuReport.totalCount} SPU LAMDIK memenuhi baku mutu ({liveSpuReport.readinessPct}% kesiapan) berdasarkan kontribusi dosen DTPS & mahasiswa.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const res = syncLuaranKeDataDukungAkreditasi('Dr. Masnur, S.Pd., M.Pd.');
                    setKaprodiNotice(`Sinkronisasi SPU & Data Dukung Akreditasi selesai (${res.timestamp}).`);
                    setTimeout(() => setKaprodiNotice(null), 4000);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  Sinkronkan Data SPU
                </button>
                <button
                  type="button"
                  onClick={() => setKaprodiTab('validasi-akreditasi')}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <span>Buka Validasi & Monitor SPU</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              {liveSpuReport.items.map((spu) => (
                <div
                  key={spu.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 flex flex-col justify-between space-y-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{spu.kode} · #{spu.nomorElemen}</span>
                      <span
                        className={`font-semibold ${
                          spu.memenuhi5Tahun
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : spu.memenuhi3Tahun
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {spu.statusLabel}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white mt-1 leading-snug">
                      {spu.namaSingkat}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
                      <strong className="text-slate-900 dark:text-white">{spu.nilaiAktualLabel}</strong>
                      <span className="text-[11px] text-slate-500">{spu.targetLabel}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          spu.memenuhi5Tahun
                            ? 'bg-emerald-600'
                            : spu.memenuhi3Tahun
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, spu.progressPct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Feature 1: Penugasan Pembimbing & Penguji Tugas Akhir / Diseminasi */}
      {(kaprodiTab === 'overview' || kaprodiTab === 'penugasan-ta') && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 animate-fadeIn">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-purple-600" />
              Penugasan Pembimbing & Dewan Penguji Tugas Akhir / Diseminasi
            </h2>
            <p className="text-xs text-slate-500">
              Kaprodi menetapkan Pembimbing 1, Pembimbing 2, serta Penguji 1 & 2 untuk diajukan validasinya ke Direktur Pascasarjana.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setKaprodiTab('distribusi-beban')}
            className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-slate-700 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
            title="Buka Dasbor Visualisasi Distribusi Beban Dosen (Recharts)"
          >
            <Scale className="w-4 h-4 text-emerald-600" />
            <span>Pantau Grafik Keadilan Beban (Recharts) &rarr;</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Jalur Tesis */}
          <div className="p-4 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/20 dark:bg-purple-950/20 space-y-3">
            <span className="text-xs font-black text-purple-800 dark:text-purple-300 uppercase tracking-wider block">
              Jalur 1: Jalur Tesis Magister
            </span>
            <div className="space-y-2">
              {tesisList.map((t) => {
                const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                const hasExaminers = !!t.penguji1Id && !!t.penguji2Id;

                return (
                  <div
                    key={t.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">{mhs?.nama}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${hasExaminers ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {hasExaminers ? 'Penguji Ditetapkan' : 'Belum Ada Penguji'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 italic">
                        "{t.judulTesis}"
                      </p>
                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>Pembimbing: {dosenList.find((d) => d.id === t.pembimbing1Id)?.nama} & {dosenList.find((d) => d.id === t.pembimbing2Id)?.nama}</div>
                        {hasExaminers && (
                          <div className="text-purple-600 font-semibold">
                            Penguji: {dosenList.find((d) => d.id === t.penguji1Id)?.nama} & {dosenList.find((d) => d.id === t.penguji2Id)?.nama}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-end">
                      <button
                        onClick={() => handleOpenAssignModal(t.id)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] shadow transition"
                      >
                        Tugaskan / Ganti Dewan Pembimbing & Penguji
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Jalur Rekognisi Artikel */}
          <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/20 dark:bg-amber-950/20 space-y-3">
            <span className="text-xs font-black text-amber-800 dark:text-amber-300 uppercase tracking-wider block">
              Jalur 2: Rekognisi Artikel Publikasi
            </span>
            <div className="space-y-2">
              {rekognisiList.map((r) => {
                const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);

                return (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 dark:text-white">{mhs?.nama}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                          {r.indeksJurnal}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1 italic">
                        "{r.judulArtikel}"
                      </p>
                      <div className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
                        Status Diseminasi: <strong>{r.statusDiseminasi}</strong>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-2">
                      <button
                        onClick={() => {
                          reviewRekognisi(r.id, 'Terverifikasi Kaprodi', r.nilaiEkuivalensiTesis, r.hurufMutuEkuivalensi, undefined, 'Diverifikasi oleh Kaprodi Dr. Masnur.');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shadow transition"
                      >
                        Verifikasi Kelayakan LoA & Teruskan ke Direktur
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

      {/* Feature RPS: Validasi & Telaah Dokumen Rencana Pembelajaran Semester (RPS) */}
      {(kaprodiTab === 'overview' || kaprodiTab === 'validasi-rps') && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 animate-fadeIn">
          {/* Header & Deskripsi Pengendalian Mutu RPS */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wide uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  Gugus Penjaminan Mutu (GPMF) • SPMI OBE Level 8
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  Format Resmi TA 2026/2027
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 mt-1.5">
                <BookOpen className="w-5 h-5 text-emerald-600" />
                Validasi & Telaah RPS oleh Kaprodi S2 Pendidikan Dasar
              </h2>
              <p className="text-xs text-slate-500 max-w-3xl mt-0.5">
                Instrumen kendali mutu penelaahan kurikulum Magister (S2) Pendidikan Dasar: evaluasi keselarasan CPL-1 & CPL-2, silabus 16 pertemuan mendalam (mindful, meaningful, joyful), serta komposisi 6 komponen penilaian resmi (Partisipasi 10%, T1 10%, UTS 20%, T2 14%, Proyek T3 21%, UAS 25%).
              </p>
            </div>

            {/* Filter Status RPS */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl shrink-0">
              <button
                onClick={() => setRpsFilterStatus('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  rpsFilterStatus === 'all' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                Semua ({mataKuliahList.length})
              </button>
              <button
                onClick={() => setRpsFilterStatus('menunggu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  rpsFilterStatus === 'menunggu' ? 'bg-amber-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Menunggu ({mataKuliahList.filter((m) => m.statusValidasiRps === 'Menunggu Validasi Kaprodi').length})</span>
              </button>
              <button
                onClick={() => setRpsFilterStatus('tervalidasi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  rpsFilterStatus === 'tervalidasi' ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Tervalidasi ({mataKuliahList.filter((m) => m.statusValidasiRps === 'Tervalidasi Kaprodi').length})</span>
              </button>
              <button
                onClick={() => setRpsFilterStatus('revisi')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  rpsFilterStatus === 'revisi' ? 'bg-rose-600 text-white shadow' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <AlertCircle className="w-3 h-3" />
                <span>Revisi ({mataKuliahList.filter((m) => m.statusValidasiRps === 'Perlu Revisi').length})</span>
              </button>
            </div>
          </div>

          {/* KPI Mini Cards Telaah RPS */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Mata Kuliah Terdaftar</span>
              <span className="text-lg font-black text-slate-900 dark:text-white mt-0.5 block">{mataKuliahList.length} Mata Kuliah</span>
              <span className="text-[10px] text-emerald-600 font-medium">Kurikulum Magister S2</span>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80">
              <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">RPS Tervalidasi Kaprodi</span>
              <span className="text-lg font-black text-emerald-800 dark:text-emerald-200 mt-0.5 block">
                {mataKuliahList.filter((m) => m.statusValidasiRps === 'Tervalidasi Kaprodi').length} RPS Disahkan
              </span>
              <span className="text-[10px] text-emerald-600 font-medium">Siap Pelaksanaan Perkuliahan</span>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80">
              <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">Menunggu Telaah Kaprodi</span>
              <span className="text-lg font-black text-amber-800 dark:text-amber-200 mt-0.5 block">
                {mataKuliahList.filter((m) => m.statusValidasiRps === 'Menunggu Validasi Kaprodi').length} Dokumen
              </span>
              <span className="text-[10px] text-amber-600 font-medium">Perlu Pengesahan Kaprodi</span>
            </div>
            <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/80">
              <span className="text-[10px] font-bold uppercase text-teal-700 dark:text-teal-400 block">Standar Komponen Penilaian</span>
              <span className="text-sm font-black text-teal-900 dark:text-teal-200 mt-0.5 block">6 Komponen RPS (100%)</span>
              <span className="text-[10px] text-teal-600 font-medium">Partisipasi, T1, UTS, T2, Proyek T3, UAS</span>
            </div>
          </div>

          {/* Tabel Mata Kuliah & RPS */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-black bg-slate-50 dark:bg-slate-800/70">
                  <th className="py-3 px-3">Mata Kuliah & Kode</th>
                  <th className="py-3 px-3">Beban SKS & Semester</th>
                  <th className="py-3 px-3">Dosen Pengembang & Pengampu</th>
                  <th className="py-3 px-3">Berkas RPS Resmi</th>
                  <th className="py-3 px-3 text-center">Status Validasi</th>
                  <th className="py-3 px-3 text-right">Aksi Telaah & Pengesahan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mataKuliahList
                  .filter((m) => {
                    if (rpsFilterStatus === 'menunggu') return m.statusValidasiRps === 'Menunggu Validasi Kaprodi';
                    if (rpsFilterStatus === 'tervalidasi') return m.statusValidasiRps === 'Tervalidasi Kaprodi';
                    if (rpsFilterStatus === 'revisi') return m.statusValidasiRps === 'Perlu Revisi';
                    return true;
                  })
                  .map((m) => {
                    const pengampu = m.dosenPengampuIds
                      .map((id) => dosenList.find((d) => d.id === id))
                      .filter(Boolean);
                    const isPds103 = m.kode === 'MKPKP011301' || m.kode === 'PDS-103' || m.kode === 'MKPKP 011301';

                    return (
                      <tr key={m.kode} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="font-mono text-[11px] font-black px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              {m.kode}
                            </span>
                            {isPds103 && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded font-black bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                                Kurikulum 20261 · Kel. G
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-slate-900 dark:text-white block text-xs">
                            {m.nama}
                          </span>
                          {isPds103 && (
                            <div className="flex flex-wrap gap-1 mt-1 text-[9px] text-teal-700 dark:text-teal-300 font-semibold">
                              <span>• CPL-1 (39%)</span>
                              <span>• CPL-2 (61%)</span>
                              <span>• 6 Asesmen Terpetakan</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block">
                            {m.sks} SKS {isPds103 ? '(3 SKS Tatap Muka)' : ''}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Semester {m.semester} • {m.jenis}
                          </span>
                          {m.konsentrasi && (
                            <span className="block text-[10px] text-purple-600 dark:text-purple-400 font-medium">{m.konsentrasi}</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400">
                          {isPds103 ? (
                            <div>
                              <div className="font-bold text-slate-800 dark:text-slate-200 text-[11px]">
                                Dr. Masnur, S.Pd., M.Pd.
                              </div>
                              <div className="text-[10px] text-slate-500">
                                & Dr. Ismail, S.Pd., M.Pd. (Tim Pengembang)
                              </div>
                            </div>
                          ) : (
                            pengampu.map((d) => (
                              <div key={d?.id} className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                {d?.nama}, {d?.gelar}
                              </div>
                            ))
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          {isRpsUploadedByDosen(m) && m.rpsFile ? (
                            <div>
                              <div className="flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span className="font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[210px]" title={m.rpsFile.namaFile}>
                                  {m.rpsFile.namaFile}
                                </span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-0.5">
                                {m.rpsFile.versiRps || 'Versi 1.0'} • Diunggah: {m.rpsFile.tanggalUnggah}
                              </span>
                              {m.rpsFile.fileDataUrl ? (
                                <button
                                  type="button"
                                  onClick={() => downloadDataUrlFile(m.rpsFile!.fileDataUrl!, m.rpsFile!.namaFile)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 mt-1 cursor-pointer"
                                  title="Unduh dokumen RPS asli yang diunggah dosen"
                                >
                                  <Download className="w-2.5 h-2.5" />
                                  <span>Unduh Berkas Asli</span>
                                </button>
                              ) : (m.rpsFile.fileUrl || m.rpsFile.tautanRps) ? (
                                <a
                                  href={m.rpsFile.fileUrl || m.rpsFile.tautanRps}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 hover:text-emerald-700 mt-1"
                                  title="Buka dokumen RPS asli yang diunggah dosen"
                                >
                                  <ExternalLink className="w-2.5 h-2.5" />
                                  <span>Buka Berkas Asli</span>
                                </a>
                              ) : null}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 italic text-[11px]">
                              <Lock className="w-3 h-3 shrink-0" />
                              Belum diunggah dosen
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              !isRpsUploadedByDosen(m)
                                ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                : m.statusValidasiRps === 'Tervalidasi Kaprodi'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                                : m.statusValidasiRps === 'Menunggu Validasi Kaprodi'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                                : m.statusValidasiRps === 'Perlu Revisi'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {isRpsUploadedByDosen(m) && m.statusValidasiRps === 'Tervalidasi Kaprodi' && <CheckCircle2 className="w-3 h-3" />}
                            {isRpsUploadedByDosen(m) && m.statusValidasiRps === 'Menunggu Validasi Kaprodi' && <Clock className="w-3 h-3" />}
                            {isRpsUploadedByDosen(m) && m.statusValidasiRps === 'Perlu Revisi' && <AlertCircle className="w-3 h-3" />}
                            {!isRpsUploadedByDosen(m) && <Lock className="w-3 h-3" />}
                            {isRpsUploadedByDosen(m) ? (m.statusValidasiRps || 'Menunggu Validasi Kaprodi') : 'Belum Diunggah'}
                          </span>
                          {m.catatanValidasiRps && (
                            <span className="block text-[10px] text-slate-500 italic mt-1 line-clamp-2 max-w-[200px] text-left mx-auto" title={m.catatanValidasiRps}>
                              "{m.catatanValidasiRps}"
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1.5">
                            {/* Tombol Cetak RPS hanya aktif jika dosen sudah mengunggah RPS */}
                            {isRpsUploadedByDosen(m) ? (
                              <button
                                type="button"
                                onClick={() => printRpsMataKuliahDocument(m, dosenList)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition cursor-pointer"
                                title="Cetak RPS format OBE resmi Pascasarjana UNIMEN"
                              >
                                <Printer className="w-3 h-3 text-emerald-600" />
                                <span>Cetak RPS</span>
                              </button>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 text-slate-400 text-[11px] font-medium"
                                title="Dokumen RPS hanya dapat dilihat/diunduh setelah dosen mengunggahnya"
                              >
                                <Lock className="w-3 h-3" />
                                <span>Terkunci</span>
                              </span>
                            )}

                            {/* Tombol Berita Acara Telaah Kaprodi */}
                            <button
                              type="button"
                              onClick={() => handlePrintBeritaAcaraRps(m)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-700 dark:text-teal-300 text-[11px] font-bold border border-teal-200 dark:border-teal-800 transition"
                              title="Cetak Berita Acara Telaah & Validasi RPS Resmi Kaprodi (PDF)"
                            >
                              <FileCheck className="w-3 h-3 text-teal-600" />
                              <span>BA Telaah</span>
                            </button>

                            {/* Tombol Buka Modal Validasi Kaprodi */}
                            <button
                              type="button"
                              onClick={() => handleOpenValidateRpsModal(m.kode)}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition"
                              title="Validasi dan telaah RPS mata kuliah ini sesuai format OBE"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>Telaah & Validasi</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Feature 2: Menu Akses Cepat Kaprodi & Feed Aktivitas Dokumen Tugas */}
      {kaprodiTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {/* Distribusi Beban Bimbingan (Recharts) */}
            <div
              onClick={() => setKaprodiTab('distribusi-beban')}
              className="p-5 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-50/50 dark:from-slate-900 dark:to-slate-900 border-2 border-teal-300 dark:border-teal-700/80 hover:border-teal-500 cursor-pointer transition shadow-sm group"
            >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                <Scale className="w-5 h-5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-teal-400 text-slate-950">
                Recharts
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3 flex items-center gap-1.5">
              <span>Distribusi Beban Dosen</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pantau pembagian tugas pembimbing 1, 2, dan penguji dengan visualisasi Recharts interaktif guna menjamin keadilan beban kerja.
            </p>
          </div>

          {/* Pelaporan Kemajuan Tesis ke Rektorat (PDF / Excel) */}
          <div
            onClick={() => setKaprodiTab('laporan-kemajuan')}
            className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-slate-900 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-700/80 hover:border-emerald-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                <Building2 className="w-5 h-5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-amber-400 text-slate-950">
                PDF & Excel
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3 flex items-center gap-1.5">
              <span>Pelaporan ke Rektorat</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Ekspor rekapitulasi kemajuan tesis, skor Turnitin, kelulusan ujian tutup, dan publikasi jurnal mahasiswa format PDF/Excel resmi.
            </p>
          </div>

          {/* Audit Bimbingan Tesis (SLA) */}
          <div
            onClick={() => setKaprodiTab('audit-bimbingan')}
            className="p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50/50 dark:from-slate-900 dark:to-slate-900 border-2 border-amber-300 dark:border-amber-700/80 hover:border-amber-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                <Clock className="w-5 h-5" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3 flex items-center gap-1.5">
              <span>Audit Respons Tesis (SLA)</span>
              {overduePendingDrafts > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pantau durasi feedback dosen pembimbing terhadap draf bab mahasiswa dan kirim surat teguran resmi jika lewat batas 3 hari.
            </p>
          </div>

          {/* CPMK & Grafik Nilai */}
          <div
            onClick={() => setActiveTab('penilaian')}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
                <LineChart className="w-5 h-5" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
              Ketercapaian CPMK & Grafik Nilai
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Pantau trend perkembangan nilai 16 pertemuan seluruh mata kuliah dan matriks capaian OBE.
            </p>
          </div>

          {/* Pelaporan Otomatis */}
          <div
            onClick={() => setActiveTab('laporan-bulanan')}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-600">
                <Send className="w-5 h-5" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
              Sistem Pelaporan Otomatis
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Monitoring dispatch laporan bulanan capaian mahasiswa bimbingan secara berkala.
            </p>
          </div>

          {/* Audit Dokumen Tugas Kuliah (6 Asesmen OBE) */}
          <div
            onClick={() => setKaprodiTab('audit-asesmen')}
            className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/50 dark:from-slate-900 dark:to-slate-900 border-2 border-emerald-300 dark:border-emerald-700/80 hover:border-emerald-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                <FileCheck className="w-5 h-5" />
              </div>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-400 text-slate-950 tabular-nums">
                {uploadedInstrumenList.length} Berkas
              </span>
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3 flex items-center gap-1.5">
              <span>Audit Dokumen Tugas Kuliah (6 Asesmen)</span>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Audit pemenuhan 6 kategori berkas tugas dosen (Individu, Kelompok, UTS, UAS, Proyek, Praktik) serta pantau analitik unduhan mahasiswa.
            </p>
          </div>

          {/* Jadwal & Integrasi Kalender */}
          <div
            onClick={() => setActiveTab('jadwal')}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 cursor-pointer transition shadow-sm group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600">
                <Calendar className="w-5 h-5" />
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-3">
              Jadwal & Integrasi Kalender
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Akses agenda perkuliahan semester, ujian tugas akhir, serta sinkronisasi .ics / Google Calendar.
            </p>
          </div>
        </div>
      </div>
    )}

      {/* TAB 8: AUDIT DOKUMEN TUGAS KULIAH (6 ASESMEN OBE) */}
      {kaprodiTab === 'audit-asesmen' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header Panel */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Standar Akreditasi OBE LAMDIK
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                    Audit 6 Asesmen Lengkap
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Sinkronisasi Multi-Peran: Dosen • Mahasiswa • Kaprodi
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-emerald-600" />
                  Audit Kelengkapan Dokumen Tugas Perkuliahan (6 Asesmen)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
                  Memastikan seluruh dosen pengampu mengunggah berkas penugasan untuk 6 kategori asesmen: <strong>Tugas Individu, Tugas Kelompok, UTS, UAS, Proyek, dan Praktik</strong>. Mahasiswa dapat mengunduh panduan resmi ini dan dosen dapat mengelola umpan balik serta revisi secara sinkron.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportAuditCsv}
                  className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg transition flex items-center gap-2 cursor-pointer group"
                  title="Ekspor laporan audit kepatuhan 6 asesmen format Excel (.CSV)"
                >
                  <FileSpreadsheet className="w-4 h-4 group-hover:scale-110 transition" />
                  <span>Ekspor Laporan Audit (.CSV)</span>
                </button>
              </div>
            </div>

            {/* KPI Cards (4 cards) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Berkas Diunggah
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                    {uploadedInstrumenList.length} Berkas
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600">6 Kategori</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Diunggah dosen & siap diunduh
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Kepatuhan 6 Asesmen Lengkap
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-emerald-600 tabular-nums">
                    {mataKuliahList.filter(mk => {
                      const docs = uploadedInstrumenList.filter(d => d.mataKuliahKode === mk.kode);
                      return ['Individu', 'Kelompok', 'UTS', 'UAS', 'Proyek', 'Praktik'].every(cat =>
                        docs.some(d => d.kategori === cat)
                      );
                    }).length} / {mataKuliahList.length} MK
                  </span>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                    {Math.round((mataKuliahList.filter(mk => {
                      const docs = uploadedInstrumenList.filter(d => d.mataKuliahKode === mk.kode);
                      return ['Individu', 'Kelompok', 'UTS', 'UAS', 'Proyek', 'Praktik'].every(cat =>
                        docs.some(d => d.kategori === cat)
                      );
                    }).length / (mataKuliahList.length || 1)) * 100)}%
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  MK memenuhi seluruh kategori asesmen
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Total Unduhan Mahasiswa
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-teal-600 tabular-nums">
                    {uploadedInstrumenList.reduce((acc, curr) => acc + (curr.jumlahUnduhan || 0), 0)} Kali
                  </span>
                  <span className="text-[10px] font-bold text-teal-600">Terbaca</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Aktivitas pengunduhan panduan tugas
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                  Rata-rata Bobot Asesmen
                </span>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-black text-amber-600 tabular-nums">
                    {Math.round(uploadedInstrumenList.reduce((acc, curr) => acc + (curr.bobotPersen || 0), 0) / (uploadedInstrumenList.length || 1))}%
                  </span>
                  <span className="text-[10px] font-bold text-amber-600">Sesuai RPS</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Distribusi persentase capaian CPMK
                </p>
              </div>
            </div>
          </div>

          {/* Filter & Kontrol Pencarian Audit */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={auditSearchQuery}
                onChange={(e) => setAuditSearchQuery(e.target.value)}
                placeholder="Cari mata kuliah, dosen pengampu, atau judul penugasan..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={auditCourseFilter}
                onChange={(e) => setAuditCourseFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="all">Semua Mata Kuliah ({mataKuliahList.length})</option>
                {mataKuliahList.map((m) => (
                  <option key={m.kode} value={m.kode}>
                    [{m.kode}] {m.nama}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAuditComplianceFilter('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    auditComplianceFilter === 'all'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  Semua
                </button>
                <button
                  type="button"
                  onClick={() => setAuditComplianceFilter('lengkap')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    auditComplianceFilter === 'lengkap'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  Lengkap (6/6)
                </button>
                <button
                  type="button"
                  onClick={() => setAuditComplianceFilter('sebagian')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    auditComplianceFilter === 'sebagian'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  Sebagian (1-5)
                </button>
              </div>
            </div>
          </div>

          {/* Tabel Matriks Kepatuhan 6 Asesmen per Mata Kuliah */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-600" />
                  Matriks Kepatuhan 6 Kategori Dokumen Tugas per Mata Kuliah
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Setiap mata kuliah wajib memiliki instrumen asesmen untuk: Individu, Kelompok, UTS, UAS, Proyek, dan Praktik
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold bg-slate-50 dark:bg-slate-800/50">
                    <th className="py-3 px-3">Mata Kuliah</th>
                    <th className="py-3 px-3">Dosen Pengampu</th>
                    <th className="py-3 px-2 text-center">Individu</th>
                    <th className="py-3 px-2 text-center">Kelompok</th>
                    <th className="py-3 px-2 text-center">UTS</th>
                    <th className="py-3 px-2 text-center">UAS</th>
                    <th className="py-3 px-2 text-center">Proyek</th>
                    <th className="py-3 px-2 text-center">Praktik</th>
                    <th className="py-3 px-3 text-center">Kelengkapan OBE</th>
                    <th className="py-3 px-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mataKuliahList
                    .filter((mk) => {
                      const docs = dokumenTugasKuliahList.filter((d) => d.mataKuliahKode === mk.kode && isInstrumenSoalUploadedByDosen(d));
                      const hasIndividu = docs.some((d) => d.kategori === 'Individu');
                      const hasKelompok = docs.some((d) => d.kategori === 'Kelompok');
                      const hasUTS = docs.some((d) => d.kategori === 'UTS');
                      const hasUAS = docs.some((d) => d.kategori === 'UAS');
                      const hasProyek = docs.some((d) => d.kategori === 'Proyek');
                      const hasPraktik = docs.some((d) => d.kategori === 'Praktik');
                      const coveredCount = [hasIndividu, hasKelompok, hasUTS, hasUAS, hasProyek, hasPraktik].filter(Boolean).length;
                      const isComplete = coveredCount === 6;

                      const matchCourse = auditCourseFilter === 'all' || mk.kode === auditCourseFilter;
                      const q = auditSearchQuery.toLowerCase().trim();
                      const dosen = dosenList.find((d) => (mk.dosenPengampuIds || []).includes(d.id));
                      const matchSearch =
                        !q ||
                        mk.kode.toLowerCase().includes(q) ||
                        mk.nama.toLowerCase().includes(q) ||
                        (dosen?.nama || '').toLowerCase().includes(q);
                      const matchCompliance =
                        auditComplianceFilter === 'all' ||
                        (auditComplianceFilter === 'lengkap' && isComplete) ||
                        (auditComplianceFilter === 'sebagian' && coveredCount > 0 && coveredCount < 6) ||
                        (auditComplianceFilter === 'belum' && coveredCount === 0);

                      return matchCourse && matchSearch && matchCompliance;
                    })
                    .map((mk) => {
                      const docs = dokumenTugasKuliahList.filter((d) => d.mataKuliahKode === mk.kode && isInstrumenSoalUploadedByDosen(d));
                      const hasInd = docs.find((d) => d.kategori === 'Individu');
                      const hasKel = docs.find((d) => d.kategori === 'Kelompok');
                      const hasUts = docs.find((d) => d.kategori === 'UTS');
                      const hasUas = docs.find((d) => d.kategori === 'UAS');
                      const hasPro = docs.find((d) => d.kategori === 'Proyek');
                      const hasPra = docs.find((d) => d.kategori === 'Praktik');
                      const coveredCount = [hasInd, hasKel, hasUts, hasUas, hasPro, hasPra].filter(Boolean).length;
                      const isComplete = coveredCount === 6;
                      const dosen = dosenList.find((d) => (mk.dosenPengampuIds || []).includes(d.id));

                      return (
                        <tr key={mk.kode} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3">
                            <span className="font-extrabold text-slate-900 dark:text-white block">
                              [{mk.kode}] {mk.nama}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Semester {mk.semester} • {mk.sks} SKS
                            </span>
                          </td>

                          <td className="py-3 px-3">
                            <span className="font-bold text-slate-800 dark:text-slate-200 block">
                              {dosen ? `${dosen.nama}, ${dosen.gelar}` : 'Dosen Pengampu'}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              NIDN: {dosen?.nidn || '0917088601'}
                            </span>
                          </td>

                          {/* Individu */}
                          <td className="py-3 px-2 text-center">
                            {hasInd ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasInd)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 hover:ring-2 hover:ring-blue-400 transition"
                                title={hasInd.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* Kelompok */}
                          <td className="py-3 px-2 text-center">
                            {hasKel ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasKel)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 hover:ring-2 hover:ring-purple-400 transition"
                                title={hasKel.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* UTS */}
                          <td className="py-3 px-2 text-center">
                            {hasUts ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasUts)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 hover:ring-2 hover:ring-amber-400 transition"
                                title={hasUts.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* UAS */}
                          <td className="py-3 px-2 text-center">
                            {hasUas ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasUas)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 hover:ring-2 hover:ring-emerald-400 transition"
                                title={hasUas.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* Proyek */}
                          <td className="py-3 px-2 text-center">
                            {hasPro ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasPro)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 hover:ring-2 hover:ring-rose-400 transition"
                                title={hasPro.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* Praktik */}
                          <td className="py-3 px-2 text-center">
                            {hasPra ? (
                              <button
                                type="button"
                                onClick={() => setPreviewDocKaprodi(hasPra)}
                                className="px-2 py-1 rounded-md text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 hover:ring-2 hover:ring-teal-400 transition"
                                title={hasPra.judul}
                              >
                                ✓ Ada
                              </button>
                            ) : (
                              <span className="text-[10px] text-slate-400 font-semibold">—</span>
                            )}
                          </td>

                          {/* Kelengkapan OBE Progress */}
                          <td className="py-3 px-3 text-center">
                            <div className="flex flex-col items-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                  isComplete
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                    : coveredCount > 0
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                }`}
                              >
                                {coveredCount}/6 Kategori ({Math.round((coveredCount / 6) * 100)}%)
                              </span>
                              <div className="w-20 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    isComplete ? 'bg-emerald-500' : coveredCount > 0 ? 'bg-amber-500' : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${(coveredCount / 6) * 100}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Aksi */}
                          <td className="py-3 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setAuditCourseFilter(mk.kode);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition flex items-center gap-1 ml-auto"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Filter Berkas</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Repositori Dokumen Tugas Kuliah (Daftar Lengkap Berkas) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Daftar Berkas Tugas Perkuliahan ({uploadedInstrumenList.length} Berkas Terunggah)
                </h3>
                <p className="text-xs text-slate-500">
                  Dokumen instrumen soal hanya dapat dilihat dan diunduh setelah dosen pengampu mengunggah berkasnya.
                </p>
              </div>

              {/* Category Pills Filter */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'Individu', 'Kelompok', 'UTS', 'UAS', 'Proyek', 'Praktik'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAuditCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      auditCategoryFilter === cat
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {cat === 'all' ? 'Semua Kategori' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Kartu Dokumen */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dokumenTugasKuliahList
                .filter((doc) => {
                  const matchCourse = auditCourseFilter === 'all' || doc.mataKuliahKode === auditCourseFilter;
                  const matchCategory = auditCategoryFilter === 'all' || doc.kategori === auditCategoryFilter;
                  const q = auditSearchQuery.toLowerCase().trim();
                  const matchSearch =
                    !q ||
                    doc.judul.toLowerCase().includes(q) ||
                    doc.deskripsi.toLowerCase().includes(q) ||
                    doc.namaFile.toLowerCase().includes(q) ||
                    doc.mataKuliahNama.toLowerCase().includes(q) ||
                    doc.dosenNama.toLowerCase().includes(q);
                  return matchCourse && matchCategory && matchSearch;
                })
                .map((doc) => {
                  const categoryBadgeColor =
                    doc.kategori === 'Individu'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border-blue-200'
                      : doc.kategori === 'Kelompok'
                      ? 'bg-purple-100 text-purple-800 dark:bg-purple-950/70 dark:text-purple-300 border-purple-200'
                      : doc.kategori === 'UTS'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200'
                      : doc.kategori === 'UAS'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border-emerald-200'
                      : doc.kategori === 'Proyek'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200'
                      : 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 border-teal-200';

                  return (
                    <div
                      key={doc.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-emerald-500 transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${categoryBadgeColor}`}>
                            {doc.kategori}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500">
                            Pertemuan {doc.pertemuan} • Bobot {doc.bobotPersen}%
                          </span>
                        </div>

                        <h4 className="text-sm font-black text-slate-900 dark:text-white line-clamp-2 mb-1">
                          {doc.judul}
                        </h4>

                        <div className="space-y-1 mb-3">
                          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            [{doc.mataKuliahKode}] {doc.mataKuliahNama}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Dosen: <strong>{doc.dosenNama}</strong>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Tenggat: <strong>{doc.tenggatWaktu.replace('T', ' ')} WITA</strong>
                          </p>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 mb-3 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                          {doc.deskripsi}
                        </p>

                        <div className="flex flex-wrap gap-1 mb-3">
                          {(doc.cpmkTarget || []).map((cpmk) => (
                            <span
                              key={cpmk}
                              className="px-2 py-0.5 rounded-md text-[9px] font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {cpmk}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                          {isInstrumenSoalUploadedByDosen(doc) ? (
                            <>
                              <Download className="w-3.5 h-3.5 text-slate-400" />
                              <span>{doc.jumlahUnduhan || 0}x diunduh</span>
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5 text-amber-500" />
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">Belum Diunggah Dosen</span>
                            </>
                          )}
                        </div>

                        {isInstrumenSoalUploadedByDosen(doc) ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDocKaprodi(doc)}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Tinjau</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadDocKaprodi(doc)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm flex items-center gap-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Unduh</span>
                            </button>
                          </div>
                        ) : (
                          <span className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 text-[11px] font-semibold flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>Terkunci</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Penugasan Pembimbing & Penguji */}
      {selectedTesisToAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-purple-600" />
              Penugasan Dewan Pembimbing & Penguji Tesis
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Oleh Ketua Program Studi: <strong>Dr. Masnur, S.Pd., M.Pd.</strong>
            </p>

            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pembimbing Utama (I):
                  </label>
                  <select
                    value={pemb1}
                    onChange={(e) => setPemb1(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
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
                    value={pemb2}
                    onChange={(e) => setPemb2(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    {dosenList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nama}, {d.gelar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Penguji I:
                  </label>
                  <select
                    value={peng1}
                    onChange={(e) => setPeng1(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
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
                    value={peng2}
                    onChange={(e) => setPeng2(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    {dosenList.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nama}, {d.gelar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedTesisToAssign(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
              >
                Batal
              </button>
              <button
                onClick={handleSavePembimbingPenguji}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow"
              >
                Tetapkan & Ajukan ke Direktur
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Validasi & Telaah RPS oleh Kaprodi S2 Pendidikan Dasar */}
      {isRpsValidationModalOpen && selectedRpsCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[92vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Instrumen Telaah & Validasi Mutu RPS
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    Standar SPMI OBE KKNI Level 8
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>[{selectedRpsCourse.kode}] {selectedRpsCourse.nama}</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Beban Studi: <strong>{selectedRpsCourse.sks} SKS (2 Teori + 1 Praktik/Proyek)</strong> • Semester {selectedRpsCourse.semester} • TA 2026/2027 Ganjil
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRpsValidationModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto space-y-4 py-4 text-xs pr-1">
              {/* Toolbar Akses Berkas & Pratinjau Dokumen RPS */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 dark:from-slate-800/80 dark:to-slate-800/40 border border-emerald-200 dark:border-emerald-800/60">
                {isRpsUploadedByDosen(selectedRpsCourse) && selectedRpsCourse.rpsFile ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Berkas RPS Terunggah & Tim Pengembang:
                      </span>
                      <p className="font-bold text-slate-900 dark:text-white text-xs mt-0.5 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>{selectedRpsCourse.rpsFile.namaFile}</span>
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        Diunggah oleh: <strong>{selectedRpsCourse.rpsFile.diunggahOlehNama}</strong> ({selectedRpsCourse.rpsFile.tanggalUnggah})
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {selectedRpsCourse.rpsFile.fileDataUrl ? (
                        <button
                          type="button"
                          onClick={() => downloadDataUrlFile(selectedRpsCourse.rpsFile!.fileDataUrl!, selectedRpsCourse.rpsFile!.namaFile)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                          title="Unduh dokumen RPS asli yang diunggah dosen"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh Berkas Asli</span>
                        </button>
                      ) : (selectedRpsCourse.rpsFile.fileUrl || selectedRpsCourse.rpsFile.tautanRps) ? (
                        <a
                          href={selectedRpsCourse.rpsFile.fileUrl || selectedRpsCourse.rpsFile.tautanRps}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition"
                          title="Buka dokumen PDF asli yang diunggah"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka PDF Asli</span>
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => printRpsMataKuliahDocument(selectedRpsCourse, dosenList)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                        title="Cetak format lengkap RPS OBE Pascasarjana UNIMEN"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cetak RPS OBE</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintBeritaAcaraRps(selectedRpsCourse)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                        title="Cetak Berita Acara Telaah & Validasi RPS Resmi Kaprodi (PDF)"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>Cetak BA Telaah</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300 text-xs">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>Dokumen RPS belum diunggah oleh dosen pengampu.</strong> Berkas RPS hanya dapat dilihat, diunduh, dan disahkan setelah dosen mengunggah dokumen RPS.
                    </span>
                  </div>
                )}
              </div>

              {/* Ringkasan Parameter RPS OBE Resmi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider block">
                    Pemetaan CPL & CPMK (Akuntabilitas Mutu):
                  </span>
                  <ul className="mt-1.5 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                    <li>• <strong>CPL-1 (Bobot 39%)</strong>: Terpetakan ke CPMK-2 (C6-Kreasi) perancangan unit Pembelajaran Mendalam & bukti riset.</li>
                    <li>• <strong>CPL-2 (Bobot 61%)</strong>: Terpetakan ke CPMK-1 (C4-Analisis, 33%) & CPMK-3 (C5-Evaluasi, 28%) studi lapangan.</li>
                    <li>• <strong>Model Pedagogi</strong>: Mindful, meaningful, joyful, lokakarya unit, microteaching & field study.</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                    Distribusi 6 Komponen Asesmen Resmi (100%):
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 text-[10.5px]">
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>Partisipasi</strong>: 10% (P1-16)
                    </div>
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>Tugas 1 (T1)</strong>: 10% (P7)
                    </div>
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>UTS Teori</strong>: 20% (P8)
                    </div>
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>Tugas 2 (T2)</strong>: 14% (P11)
                    </div>
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>T3 / Proyek</strong>: 21% (P14)
                    </div>
                    <div className="p-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <strong>UAS Lapangan</strong>: 25% (P16)
                    </div>
                  </div>
                  <div className="text-[10px] text-emerald-600 font-bold mt-1 text-center">
                    Total Bobot Komponen: Tepat 100% Sesuai Dokumen RPS
                  </div>
                </div>
              </div>

              {/* Instrumen Telaah Checklist 6 Aspek Mutu SPMI */}
              <div>
                <label className="font-bold text-slate-800 dark:text-slate-200 block mb-1.5 uppercase text-[11px] tracking-wide">
                  Checklist Kriteria Telaah & Validasi Substantif Kaprodi:
                </label>
                <div className="space-y-2 border border-slate-200 dark:border-slate-700 rounded-2xl p-3 bg-white dark:bg-slate-900">
                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.identitasMk}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, identitasMk: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        1. Identitas Mata Kuliah, Beban 3 SKS Tatap Muka (Kurikulum 20261) & Tim Pengembang
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Kode MKPKP011301 (Prodi 86122), Kelompok G Inti, diampu oleh Dr. Masnur, S.Pd., M.Pd. & Dr. Ismail, S.Pd., M.Pd.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.pemetaanCplCpmk}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, pemetaanCplCpmk: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        2. Pemetaan CPL & CPMK Sesuai Taksonomi Bloom (C4 Analisis, C6 Kreasi, C5 Evaluasi)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        CPMK-1 (33%), CPMK-2 (39%), dan CPMK-3 (28%) terhubung terukur pada CPL-1 (39%) dan CPL-2 (61%).
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.silabus16Pertemuan}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, silabus16Pertemuan: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        3. Silabus 16 Pertemuan Berbasis Pembelajaran Mendalam & Microteaching
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Pendekatan mindful, meaningful, joyful, bedah kurikulum KOSP, lokakarya unit pembelajaran, dan studi sekolah mitra.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.komposisi6Komponen}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, komposisi6Komponen: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        4. Komposisi Asesmen 6 Komponen RPS (10%, 10%, 20%, 14%, 21%, 25% = 100%)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Bobot penilaian matematis valid dan selaras dengan formulir nilai akhir ISO UNIMEN.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.integrasiTikAi}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, integrasiTikAi: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        5. Integrasi TIK, Literasi Digital & Etika Pemanfaatan AI
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Pertemuan 12 memuat etika pemanfaatan AI dalam desain bahan ajar jenjang SD dan sitasi ilmiah mutakhir.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                    <input
                      type="checkbox"
                      checked={rpsChecklist.rubrikDanStandarS2}
                      onChange={(e) => setRpsChecklist({ ...rpsChecklist, rubrikDanStandarS2: e.target.checked })}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        6. Rubrik Penilaian Objektif & Standar Ambang Kelulusan Minimal S2 (Nilai B / 70.0)
                      </span>
                      <span className="text-[10px] text-slate-500">
                        Lampiran rubrik 1 s/d 4 lengkap, rubrik sikap R8, dan standar predikat mutu kelulusan magister terpenuhi.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Keputusan Validasi Kaprodi */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Keputusan Validasi & Pengesahan Kaprodi:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRpsValidationDecision('Tervalidasi Kaprodi')}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      rpsValidationDecision === 'Tervalidasi Kaprodi'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-400'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Setujui & Sahkan RPS (Tervalidasi)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRpsValidationDecision('Perlu Revisi')}
                    className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-2 ${
                      rpsValidationDecision === 'Perlu Revisi'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-400'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4" />
                    <span>Minta Revisi RPS ke Tim Dosen</span>
                  </button>
                </div>
              </div>

              {/* Preset Rekomendasi Cepat */}
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Preset Catatan Rekomendasi Cepat:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setRpsValidationNote(
                        'RPS telah memenuhi standar mutu kurikulum OBE KKNI Level 8, selaras dengan pemetaan CPL-1 (39%) & CPL-2 (61%), silabus 16 pertemuan mendalam (mindful, meaningful, joyful), dan sistem asesmen 6 komponen resmi (10%, 10%, 20%, 14%, 21%, 25%).'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-medium transition"
                  >
                    + Sangat Lengkap & Sesuai OBE 6 Komponen
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRpsValidationNote(
                        'RPS disahkan sebagai pedoman resmi perkuliahan aktif S2 Pendidikan Dasar Pascasarjana UNIMEN TA 2026/2027. Lokakarya unit pembelajaran dan microteaching siap dijalankan.'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-medium transition"
                  >
                    + Pengesahan Siap Perkuliahan
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRpsValidationNote(
                        'Perlu penyesuaian pada instrumen rubrik tugas proyek T3 dan diferensiasi Pembelajaran Mendalam sebelum finalisasi cetak.'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[10px] font-medium transition"
                  >
                    + Minta Penyesuaian Rubrik Proyek
                  </button>
                </div>
              </div>

              {/* Textarea Catatan Telaah */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Telaah & Rekomendasi Resmi Kaprodi:
                </label>
                <textarea
                  rows={3}
                  value={rpsValidationNote}
                  onChange={(e) => setRpsValidationNote(e.target.value)}
                  placeholder="Masukkan catatan evaluasi keselarasan CPMK, indikator penilaian, atau referensi..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed text-xs"
                />
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handlePrintBeritaAcaraRps(selectedRpsCourse)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-200 hover:bg-teal-100 text-xs font-bold border border-teal-200 dark:border-teal-800 transition"
              >
                <FileCheck className="w-3.5 h-3.5 text-teal-600" />
                <span>Cetak Berita Acara Telaah (PDF)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRpsValidationModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveRpsValidation}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Simpan & Sahkan Keputusan Telaah</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Dokumen Tugas Kuliah oleh Kaprodi */}
      {previewDocKaprodi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    Kategori: {previewDocKaprodi.kategori}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Pertemuan {previewDocKaprodi.pertemuan} • Bobot {previewDocKaprodi.bobotPersen}%
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {previewDocKaprodi.judul}
                </h3>
                <p className="text-xs text-emerald-600 font-bold">
                  [{previewDocKaprodi.mataKuliahKode}] {previewDocKaprodi.mataKuliahNama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDocKaprodi(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 py-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Dosen Pengampu</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{previewDocKaprodi.dosenNama}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Tenggat Waktu</span>
                  <span className="font-bold text-rose-600">{previewDocKaprodi.tenggatWaktu.replace('T', ' ')} WITA</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Aktivitas Unduhan</span>
                  <span className="font-bold text-teal-600">{previewDocKaprodi.jumlahUnduhan || 0} Kali Diunduh</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">
                  Target Capaian Pembelajaran Mata Kuliah (CPMK):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(previewDocKaprodi.cpmkTarget || []).map((cpmk) => (
                    <span
                      key={cpmk}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    >
                      {cpmk}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                  Petunjuk & Deskripsi Penugasan:
                </span>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300">
                  {previewDocKaprodi.deskripsi}
                </div>
              </div>

              {previewDocKaprodi.rubrikPenilaian && (
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1.5">
                    Rubrik & Kriteria Penilaian OBE:
                  </span>
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                    {previewDocKaprodi.rubrikPenilaian}
                  </div>
                </div>
              )}

              {isInstrumenSoalUploadedByDosen(previewDocKaprodi) ? (
                <div className="p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {previewDocKaprodi.namaFile}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Ukuran: {previewDocKaprodi.ukuranFile || '1.8 MB'} • Format Dokumen Resmi
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDocKaprodi(previewDocKaprodi)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center gap-1.5 shadow cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh File</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Instrumen soal belum diunggah oleh dosen pengampu sehingga berkas belum tersedia untuk diunduh.</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPreviewDocKaprodi(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Tutup
              </button>
              {isInstrumenSoalUploadedByDosen(previewDocKaprodi) && (
                <button
                  type="button"
                  onClick={() => {
                    handleDownloadDocKaprodi(previewDocKaprodi);
                    setPreviewDocKaprodi(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Dokumen Tugas</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sync Success Toast */}
      {showSyncSuccessToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <div>
            <p className="font-black text-xs">Penugasan Dosen Terkini Berhasil Dimuat</p>
            <p className="text-[11px] text-emerald-100">
              Dosen pengampu kurikulum dan data RPS telah diselaraskan dengan database terbaru.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
