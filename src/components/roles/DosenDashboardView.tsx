import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mahasiswa,
  Dosen,
  MataKuliah,
  JalurTesisData,
  JalurRekognisiData,
  UnggahanTugasMahasiswa,
  JenisPenilaian,
  RubrikItem,
  FeedbackKualitatif,
  BimbinganAkademikRecord,
  BimbinganStatus,
  PerkembanganAkademik,
  BabTesis,
  LogbookStatus,
  LogbookKomentar,
  LogbookTesisEntry
} from '../../types';
import {
  Calendar,
  CalendarCheck,
  LineChart,
  Award,
  CheckCircle2,
  Clock,
  MapPin,
  Lock,
  Unlock,
  RefreshCw,
  QrCode,
  Edit3,
  UserCheck,
  FileText,
  TrendingUp,
  ShieldAlert,
  Printer,
  FileSpreadsheet,
  Download,
  Save,
  CheckSquare,
  BookOpen,
  Send,
  Sparkles,
  AlertCircle,
  User,
  Users,
  GraduationCap,
  Search,
  ExternalLink,
  Filter,
  BarChart2,
  PieChart,
  ChevronUp,
  ChevronDown,
  Lightbulb,
  Upload,
  HeartHandshake,
  BookmarkCheck,
  CheckCircle,
  MessageSquare,
  FileSignature,
  FileUp,
  MessageCircle,
  PenTool,
  Eye,
  ShieldCheck,
  GitBranch,
  ClipboardList,
  Compass
} from 'lucide-react';
import { isRpsUploadedByDosen, downloadDataUrlFile } from '../../utils/documentAccess';
import {
  printBapPertemuan,
  printAbsensiPertemuan,
  printBapDanAbsensiGabungan,
  printBeritaAcaraPenilaianTA,
  printRekapNilaiTugasDanUjian,
  printRpsMataKuliahDocument,
  printKartuBimbinganAkademik,
  printLogbookBimbinganTesis,
  printSuratTugasMengajarDosen,
  exportBebanMengajarDosenExcel,
  printFormatAbsen16PertemuanOfficial,
  printFormatBap16PertemuanOfficial,
  printFormulirNilaiAkhirOfficial
} from '../../utils/export';
import { CpmkBarChartComparison } from '../analytics/CpmkBarChartComparison';
import { DosenCpmkSemesterTrendChart } from '../analytics/DosenCpmkSemesterTrendChart';
import { DynamicClassQrModal } from '../presensi/DynamicClassQrModal';
import { QRCodeSVG } from 'qrcode.react';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';
import { DosenDokumenTugasManager } from '../assignments/DosenDokumenTugasManager';
import { ActivityFeedDokumenTugas } from '../assignments/ActivityFeedDokumenTugas';
import { DigitalSignatureModal } from '../common/DigitalSignatureModal';
import { BapDetailModal } from '../bap/BapDetailModal';
import { DigitalSignatureInfo } from '../../types';
import { DosenPenelitianPkmHkiDashboard } from '../akreditasi/DosenPenelitianPkmHkiDashboard';
import { JurnalAkademikModule } from '../jurnal/JurnalAkademikModule';
import { MahasiswaSurveiKepuasanView } from '../survei/MahasiswaSurveiKepuasanView';
import { SurveiVisiKeilmuanView } from '../survei/SurveiVisiKeilmuanView';
import { RpsAiIndicatorPanel } from '../kurikulum/RpsAiIndicatorPanel';
import {
  getCourseRpsWeights,
  getStudentNilaiForCourse,
  getCoursePrimaryLecturer,
} from '../../utils/rpsCpmkCalculator';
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
  resolveMahasiswaKelas,
} from '../../utils/presensiHelpers';

export interface DosenDashboardViewProps {
  initialTab?: 'jadwal' | 'presensi' | 'penilaian-mk' | 'penilaian-ta' | 'penasihat-akademik' | 'logbook-tesis' | 'grafik-cpmk' | 'penelitian-pkm-hki' | 'jurnal-akademik' | 'survei-mutu-dosen';
}

export const DosenDashboardView: React.FC<DosenDashboardViewProps> = ({ initialTab }) => {
  const {
    activeUserId,
    dosenList,
    angkatanList,
    mataKuliahList,
    jadwalKuliahList,
    pertemuanList,
    mahasiswaList,
    nilaiMahasiswaList,
    unggahanTugasList,
    nilaiUnggahanTugas,
    hapusUnggahanTugas,
    tambahUnggahanTugas,
    tesisList,
    rekognisiList,
    updatePresensi,
    generateNewKodePresensi,
    toggleLockPertemuan,
    updateNilaiPertemuan,
    updateKomponenUjian,
    updateBapPertemuan,
    generateBapOtomatisDariPresensi,
    signBapDosen,
    validasiBapKaprodi,
    userRole,
    updateTesisSempro,
    updateTesisSemhas,
    updateTesisUjianTutup,
    reviewRekognisi,
    updateRekognisiData,
    setActiveTab,
    muatDataTerbaruDosenMataKuliah,
    unggahRpsMataKuliah,
    bimbinganAkademikList,
    verifikasiBimbinganDosenPa,
    perkembanganAkademikList,
    updatePerkembanganAkademik,
    logbookTesisList,
    reviewLogbookTesis,
    tambahKomentarLogbook,
    tambahKomentarTugas,
    showToast,
  } = useApp();

  const currentDosen =
    dosenList.find((d) => d.id === activeUserId) ||
    dosenList[0];

  // Filter Mata Kuliah assigned to this lecturer
  const myAssignedCourses = mataKuliahList.filter((m) =>
    (m.dosenPengampuIds || []).includes(currentDosen.id) ||
    m.koordinatorId === currentDosen.id ||
    jadwalKuliahList.some((j) => j.dosenPengampuId === currentDosen.id && j.mataKuliahKode === m.kode)
  );

  // Filter Jadwal Kuliah assigned to this lecturer
  const mySchedules = jadwalKuliahList.filter(
    (j) => j.dosenPengampuId === currentDosen.id || myAssignedCourses.some((m) => m.kode === j.mataKuliahKode)
  );

  // Filter Tesis where this lecturer is Pembimbing or Penguji
  const myTesisRoles = tesisList.filter(
    (t) =>
      t.pembimbing1Id === currentDosen.id ||
      t.pembimbing2Id === currentDosen.id ||
      t.penguji1Id === currentDosen.id ||
      t.penguji2Id === currentDosen.id
  );

  // Filter Rekognisi where this lecturer is Pembimbing
  const myRekognisiRoles = rekognisiList.filter(
    (r) =>
      r.pembimbing1Id === currentDosen.id ||
      r.pembimbing2Id === currentDosen.id
  );

  // Mahasiswa Bimbingan Tesis (Pembimbing Utama & Pendamping)
  const myTesisAdvisees = mahasiswaList.filter((m) => {
    const t = tesisList.find((tesis) => tesis.mahasiswaId === m.id);
    return (
      m.pembimbing1Id === currentDosen.id ||
      m.pembimbing2Id === currentDosen.id ||
      t?.pembimbing1Id === currentDosen.id ||
      t?.pembimbing2Id === currentDosen.id
    );
  });

  const allDosenLogbookList = (logbookTesisList || []).filter((l) => {
    const m = mahasiswaList.find((mhs) => mhs.id === l.mahasiswaId);
    const isMyAdvisee =
      m?.pembimbing1Id === currentDosen.id ||
      m?.pembimbing2Id === currentDosen.id;
    return isMyAdvisee || myTesisAdvisees.some((adv) => adv.id === l.mahasiswaId);
  });

  const pendingLogbookCount = allDosenLogbookList.filter(
    (l) => l.statusReview === 'Menunggu Review' || l.statusReview === 'Sedang Direview'
  ).length;

  // Mahasiswa Bimbingan Akademik (Dosen Penasihat Akademik / PA)
  const myAdvisees = mahasiswaList.filter(
    (m) => (m.dosenPaId || m.pembimbing1Id) === currentDosen.id
  );

  const myBimbinganAdvisees = (bimbinganAkademikList || []).filter(
    (b) => b.dosenPaId === currentDosen.id || myAdvisees.some((m) => m.id === b.mahasiswaId)
  );

  const pendingBimbinganCount = myBimbinganAdvisees.filter((b) => b.status === 'Diajukan').length;

  // Active selected assigned course for presensi
  const [selectedCourseKode, setSelectedCourseKode] = useState<string>(
    myAssignedCourses[0]?.kode || 'MKPKP011301'
  );

  useEffect(() => {
    if (myAssignedCourses.length > 0 && !myAssignedCourses.some((m) => m.kode === selectedCourseKode)) {
      setSelectedCourseKode(myAssignedCourses[0].kode);
    }
  }, [currentDosen.id, myAssignedCourses]);

  const activeCourse = mataKuliahList.find((m) => m.kode === selectedCourseKode) || myAssignedCourses[0] || mataKuliahList[0];

  // Active meeting for attendance & class/cohort/concentration filters
  const [selectedPertemuanNo, setSelectedPertemuanNo] = useState<number>(6);
  const currentPertemuan = pertemuanList.find((p) => p.nomorPertemuan === selectedPertemuanNo) || pertemuanList[0];
  const [showDynamicQrModal, setShowDynamicQrModal] = useState(false);

  const [presensiKelas, setPresensiKelas] = useState<string>('Semua');
  const [presensiAngkatan, setPresensiAngkatan] = useState<string>('Semua');
  const [presensiKonsentrasi, setPresensiKonsentrasi] = useState<string>('Semua');
  const [presensiJenisMk, setPresensiJenisMk] = useState<string>('Semua');
  const [presensiSearch, setPresensiSearch] = useState<string>('');

  const presensiCohortOptions = Array.from(
    new Set([
      ...(angkatanList || []).map((a) => a.tahun),
      ...mahasiswaList.map((m) => m.angkatan).filter(Boolean),
    ])
  ).sort();

  const presensiCourseOptionsBase = myAssignedCourses.length > 0 ? myAssignedCourses : mataKuliahList;
  const filteredPresensiCourses = filterMataKuliahOptions(
    presensiCourseOptionsBase,
    presensiJenisMk,
    presensiKonsentrasi
  );

  const scopedPresensiMahasiswa = filterMahasiswaPresensi(mahasiswaList, {
    kelas: presensiKelas,
    angkatan: presensiAngkatan,
    konsentrasi: presensiKonsentrasi,
    activeCourse,
    search: presensiSearch,
  });

  const activeCourseLecturers = resolveCourseLecturersTeam(activeCourse, dosenList, currentDosen);
  const activePresensiFilterMeta: PrintPresensiFilterMeta = {
    kelas: presensiKelas,
    angkatan: presensiAngkatan,
    konsentrasi:
      presensiKonsentrasi === 'Semua' && activeCourse.jenis === 'Pilihan Konsentrasi' && activeCourse.konsentrasi
        ? `${activeCourse.konsentrasi} (Pilihan MK)`
        : presensiKonsentrasi,
    jenisMkFilter: presensiJenisMk,
    jadwalLabel: resolveCourseJadwalLabel(activeCourse, jadwalKuliahList, currentPertemuan),
    timDosenList: activeCourseLecturers,
    tahunAkademik: resolveCourseTahunAkademik(activeCourse, presensiAngkatan),
  };

  // Sub-tabs in Dosen Dashboard
  const [dosenSubTab, setDosenSubTab] = useState<'jadwal' | 'presensi' | 'penilaian-mk' | 'penilaian-ta' | 'penasihat-akademik' | 'logbook-tesis' | 'grafik-cpmk' | 'penelitian-pkm-hki' | 'jurnal-akademik' | 'survei-mutu-dosen'>(
    initialTab || 'jadwal'
  );
  const [dosenSurveyInstrument, setDosenSurveyInstrument] = useState<'visi' | 'pelayanan'>('visi');

  useEffect(() => {
    if (initialTab) {
      setDosenSubTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setDosenSubTab(e.detail);
      }
    };
    window.addEventListener('switch-dosen-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-dosen-tab', handleSwitchTab);
  }, []);

  // Mode Visualisasi CPMK Recharts: 'trend-semester' (Tren per Semester) vs 'komparasi-mk' (Komparasi Antar MK)
  const [cpmkAnalyticsMode, setCpmkAnalyticsMode] = useState<'trend-semester' | 'komparasi-mk'>('trend-semester');

  // Penasihat Akademik (PA) State
  const [selectedAdviseeId, setSelectedAdviseeId] = useState<string>('all');
  const [adviseeSearch, setAdviseeSearch] = useState('');
  const [selectedBimbinganToVerify, setSelectedBimbinganToVerify] = useState<BimbinganAkademikRecord | null>(null);
  const [verifikasiStatus, setVerifikasiStatus] = useState<BimbinganStatus>('Disetujui Dosen PA');
  const [verifikasiCatatan, setVerifikasiCatatan] = useState('');
  const [verifikasiRekomendasiSks, setVerifikasiRekomendasiSks] = useState<number>(11);

  const handleOpenVerifyModal = (rec: BimbinganAkademikRecord) => {
    setSelectedBimbinganToVerify(rec);
    setVerifikasiStatus(rec.status === 'Diajukan' ? 'Disetujui Dosen PA' : rec.status);
    setVerifikasiCatatan(rec.catatanDosenPa || '');
    setVerifikasiRekomendasiSks(rec.rekomendasiSksBerikutnya || 11);
  };

  const handleSaveVerifikasiBimbingan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBimbinganToVerify) return;
    verifikasiBimbinganDosenPa(
      selectedBimbinganToVerify.id,
      verifikasiStatus,
      verifikasiCatatan,
      verifikasiRekomendasiSks
    );
    setSelectedBimbinganToVerify(null);
  };

  const handlePrintKartuAdvisee = (advisee: Mahasiswa) => {
    const adviseeBimbingan = (bimbinganAkademikList || []).filter((b) => b.mahasiswaId === advisee.id);
    const adviseePerkembangan = (perkembanganAkademikList || []).find((p) => p.mahasiswaId === advisee.id) || {
      mahasiswaId: advisee.id,
      ipkKumulatif: 3.85,
      totalSksLulus: advisee.semester >= 4 ? 39 : advisee.semester === 3 ? 29 : advisee.semester === 2 ? 15 : 0,
      targetTotalSks: 47,
      persentaseSelesai: advisee.semester >= 4 ? 83.0 : advisee.semester === 3 ? 61.7 : advisee.semester === 2 ? 31.9 : 0,
      statusStudi: 'Cumlaude',
      milestones: [
        { tahap: 'Perkuliahan Fondasi & Riset (15 SKS)', semester: 1, status: 'Selesai', keterangan: 'Tuntas semester 1' },
        { tahap: 'Pendalaman Pedagogi & Konsentrasi (14 SKS)', semester: 2, status: advisee.semester >= 2 ? 'Selesai' : 'Belum Dimulai', keterangan: 'Lulus semester 2' },
        { tahap: 'Intership & Seminar Proposal Tesis (10 SKS)', semester: 3, status: advisee.semester >= 3 ? 'Berjalan' : 'Belum Dimulai', keterangan: 'Intership & Sempro MKPKP013218' },
        { tahap: 'Tesis & Seminar Hasil Publikasi (8 SKS)', semester: 4, status: advisee.semester >= 4 ? 'Berjalan' : 'Belum Dimulai', keterangan: 'Tesis 6 SKS & Semhas 2 SKS' },
      ],
      catatanEvaluasiPa: 'Progres studi terarah dan konsisten sesuai Kurikulum 20261 (47 SKS).',
      rekomendasiSksSemesterDepan: 8,
      tanggalUpdateTerakhir: new Date().toISOString().split('T')[0],
    };
    printKartuBimbinganAkademik(advisee, currentDosen, adviseeBimbingan, adviseePerkembangan);
  };

  // Fitur Logbook Bimbingan Tesis (Dosen Pembimbing) State
  const [selectedLogbookMhsId, setSelectedLogbookMhsId] = useState<string>('all');
  const [selectedLogbookBabFilter, setSelectedLogbookBabFilter] = useState<string>('all');
  const [selectedLogbookStatusFilter, setSelectedLogbookStatusFilter] = useState<string>('all');
  const [selectedLogbookToReview, setSelectedLogbookToReview] = useState<LogbookTesisEntry | null>(null);
  const [reviewStatusInput, setReviewStatusInput] = useState<LogbookStatus>('Disetujui Pembimbing');
  const [reviewFeedbackInput, setReviewFeedbackInput] = useState<string>('');
  const [reviewCatatanRevisiInput, setReviewCatatanRevisiInput] = useState<string>('');
  const [reviewRekomendasiInput, setReviewRekomendasiInput] = useState<string>('');
  const [reviewParafInput, setReviewParafInput] = useState<boolean>(true);
  const [expandedLogbookThreadId, setExpandedLogbookThreadId] = useState<string | null>(null);
  const [dosenReplyMap, setDosenReplyMap] = useState<{ [key: string]: string }>({});

  const filteredDosenLogbookList = allDosenLogbookList.filter((l) => {
    if (selectedLogbookMhsId !== 'all' && l.mahasiswaId !== selectedLogbookMhsId) return false;
    if (selectedLogbookBabFilter !== 'all' && l.babTarget !== selectedLogbookBabFilter) return false;
    if (selectedLogbookStatusFilter !== 'all' && l.statusReview !== selectedLogbookStatusFilter) return false;
    return true;
  });

  const handleOpenReviewModal = (entry: LogbookTesisEntry) => {
    setSelectedLogbookToReview(entry);
    setReviewStatusInput(
      entry.statusReview === 'Menunggu Review' ? 'Disetujui Pembimbing' : entry.statusReview
    );
    setReviewFeedbackInput(entry.feedbackDosen || '');
    setReviewCatatanRevisiInput(entry.catatanRevisi || '');
    setReviewRekomendasiInput(entry.rekomendasiTindakLanjut || '');
    setReviewParafInput(entry.parafDigital !== undefined ? entry.parafDigital : true);
  };

  const handleSaveReviewLogbook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLogbookToReview) return;
    reviewLogbookTesis(
      selectedLogbookToReview.id,
      reviewStatusInput,
      reviewFeedbackInput,
      reviewCatatanRevisiInput,
      reviewRekomendasiInput,
      reviewParafInput
    );
    setSelectedLogbookToReview(null);
  };

  const handleDosenKirimKomentar = (logbookId: string) => {
    const text = (dosenReplyMap[logbookId] || '').trim();
    if (!text) return;
    tambahKomentarLogbook(logbookId, {
      penulisId: currentDosen.id,
      penulisNama: `${currentDosen.nama}, ${currentDosen.gelar}`,
      penulisRole: 'dosen',
      dosenRole: 'Pembimbing 1',
      pesan: text,
    });
    setDosenReplyMap((prev) => ({ ...prev, [logbookId]: '' }));
  };

  const handlePrintStudentLogbook = (mhsId: string) => {
    const mhs = mahasiswaList.find((m) => m.id === mhsId);
    if (!mhs) return;
    const tesis = tesisList.find((t) => t.mahasiswaId === mhsId) || {
      id: 'tesis-default',
      mahasiswaId: mhs.id,
      judulTesis: 'Penelitian & Pengembangan Pendidikan Dasar Magister',
      pembimbing1Id: currentDosen.id,
      pembimbing2Id: dosenList[1]?.id || 'dos-25',
      statusTahap: 'Penelitian & Penulisan Naskah',
      skPembimbing: 'SK-TESIS/2026/01',
      bimbinganList: [],
    };
    const p1 = dosenList.find((d) => d.id === (tesis.pembimbing1Id || currentDosen.id)) || currentDosen;
    const p2 = dosenList.find((d) => d.id === (tesis.pembimbing2Id || '')) || dosenList[1] || currentDosen;
    const studentLogs = (logbookTesisList || []).filter((l) => l.mahasiswaId === mhsId);
    printLogbookBimbinganTesis(mhs, tesis as any, p1, p2, studentLogs);
  };

  // BAP State for current meeting
  const [bapMateriPokok, setBapMateriPokok] = useState(currentPertemuan.bap?.materiPokok || currentPertemuan.topik);
  const [bapSubMateri, setBapSubMateri] = useState(currentPertemuan.bap?.subMateriCpmk || currentPertemuan.subTopik);
  const [bapMetode, setBapMetode] = useState(currentPertemuan.bap?.metodePembelajaran || 'Case Method / Problem-Based Learning');
  const [bapMedia, setBapMedia] = useState(currentPertemuan.bap?.mediaPembelajaran || 'LMS Pascasarjana & Proyektor Multimedia');
  const [bapCatatan, setBapCatatan] = useState(currentPertemuan.bap?.catatanEvaluasi || 'Perkuliahan terlaksana efektif sesuai RPS dan CPMK.');
  const [bapKendala, setBapKendala] = useState(currentPertemuan.bap?.kendalaDanSolusi || '');
  const [bapSaveNotice, setBapSaveNotice] = useState(false);

  // Synchronize BAP form when meeting changes
  useEffect(() => {
    const p = pertemuanList.find((x) => x.nomorPertemuan === selectedPertemuanNo);
    if (p) {
      setBapMateriPokok(p.bap?.materiPokok || p.topik);
      setBapSubMateri(p.bap?.subMateriCpmk || p.subTopik);
      setBapMetode(p.bap?.metodePembelajaran || 'Case Method / Problem-Based Learning');
      setBapMedia(p.bap?.mediaPembelajaran || 'LMS Pascasarjana & Proyektor Multimedia');
      setBapCatatan(p.bap?.catatanEvaluasi || 'Perkuliahan terlaksana efektif sesuai RPS dan CPMK.');
      setBapKendala(p.bap?.kendalaDanSolusi || '');
    }
  }, [selectedPertemuanNo, pertemuanList]);

  const handleSaveBap = () => {
    updateBapPertemuan(selectedPertemuanNo, {
      nomorBap: `BAP/${activeCourse.kode}/P${selectedPertemuanNo.toString().padStart(2, '0')}/UNIMEN/2026`,
      materiPokok: bapMateriPokok,
      subMateriCpmk: bapSubMateri,
      metodePembelajaran: bapMetode,
      mediaPembelajaran: bapMedia,
      catatanEvaluasi: bapCatatan,
      kendalaDanSolusi: bapKendala,
      jumlahMahasiswaHadir: currentPertemuan.presensiList.filter((r) => r.status === 'Hadir').length,
      jumlahMahasiswaTidakHadir: currentPertemuan.presensiList.filter((r) => r.status !== 'Hadir').length,
      statusValidasi: 'Divalidasi Dosen',
      dosenPengampuNama: `${currentDosen.nama}, ${currentDosen.gelar}`,
    });
    setBapSaveNotice(true);
    setTimeout(() => setBapSaveNotice(false), 3500);
  };

  const [showDosenSignModal, setShowDosenSignModal] = useState(false);
  const [showBapDetailModal, setShowBapDetailModal] = useState(false);

  const handleAutoPullPresensi = () => {
    generateBapOtomatisDariPresensi(selectedPertemuanNo);
    const p = pertemuanList.find((x) => x.nomorPertemuan === selectedPertemuanNo);
    if (p) {
      setBapMateriPokok(p.topik);
      setBapSubMateri(p.subTopik);
      setBapMetode(p.bap?.metodePembelajaran || 'Case Method / Problem-Based Learning');
      setBapMedia(p.bap?.mediaPembelajaran || 'LMS Pascasarjana & Proyektor Multimedia');
      setBapCatatan(
        `Perkuliahan tatap muka Pertemuan Ke-${selectedPertemuanNo} terlaksana secara efektif sesuai RPS dan CPMK. Kehadiran mahasiswa: ${p.presensiList.filter((r) => r.status === 'Hadir').length}/${mahasiswaList.length} orang.`
      );
    }
    setBapSaveNotice(true);
    setTimeout(() => setBapSaveNotice(false), 3500);
  };

  // Filter TA stage: all, sempro, semhas, tutup, diseminasi
  const [taFilterStage, setTaFilterStage] = useState<'all' | 'sempro' | 'semhas' | 'tutup' | 'diseminasi'>('all');

  // Modal scoring TA state
  const [activeScoringId, setActiveScoringId] = useState<string | null>(null);
  const [scoringTahap, setScoringTahap] = useState<'sempro' | 'semhas' | 'tutup' | 'diseminasi'>('sempro');
  const [isScoringRekognisi, setIsScoringRekognisi] = useState(false);
  const [inputSkor1, setInputSkor1] = useState(88);
  const [inputSkor2, setInputSkor2] = useState(90);
  const [inputSkor3, setInputSkor3] = useState(92);
  const [inputHurufMutu, setInputHurufMutu] = useState<'A' | 'B+' | 'B'>('A');
  const [inputStatusLulus, setInputStatusLulus] = useState<string>('Lulus');
  const [inputNote, setInputNote] = useState('');

  const handleOpenScoreTesis = (tesisId: string, tahap: 'sempro' | 'semhas' | 'tutup') => {
    setActiveScoringId(tesisId);
    setIsScoringRekognisi(false);
    setScoringTahap(tahap);
    const item = tesisList.find((t) => t.id === tesisId);
    if (tahap === 'sempro') {
      setInputSkor1(item?.tahapSempro.skorProposalR2 || 88);
      setInputSkor2(item?.tahapSempro.skorPresentasiR6 || 90);
      setInputSkor3(item?.tahapSempro.skorSikapR8 || 92);
      setInputStatusLulus(item?.tahapSempro.status || 'Lulus');
      setInputNote(item?.tahapSempro.catatanRevisi || `Penilaian Seminar Proposal oleh penguji ${currentDosen.nama}`);
    } else if (tahap === 'semhas') {
      setInputSkor1(item?.tahapSemhas.skorSubstansiR6 || 89);
      setInputSkor2(item?.tahapSemhas.skorNaskahR7 || 91);
      setInputSkor3(item?.tahapSemhas.ujiKemiripanTurnitinPersen || 14);
      setInputStatusLulus(item?.tahapSemhas.status || 'Lulus');
      setInputNote(item?.tahapSemhas.catatanRevisi || `Penilaian Seminar Hasil Penelitian oleh dewan penguji ${currentDosen.nama}`);
    } else {
      setInputSkor1(item?.tahapUjianTutup.skorPelaksanaanRiset || 90);
      setInputSkor2(item?.tahapUjianTutup.skorNaskahTesis || 92);
      setInputSkor3(item?.tahapUjianTutup.skorUjianTesis || 91);
      setInputHurufMutu(item?.tahapUjianTutup.hurufMutu || 'A');
      setInputStatusLulus(item?.tahapUjianTutup.status || 'Lulus');
      setInputNote(item?.tahapUjianTutup.catatanTimPenguji || `Penilaian Ujian Tutup oleh dewan penguji ${currentDosen.nama}`);
    }
  };

  const handleOpenScoreRekognisi = (rekogId: string) => {
    setActiveScoringId(rekogId);
    setIsScoringRekognisi(true);
    setScoringTahap('diseminasi');
    const r = rekognisiList.find((x) => x.id === rekogId);
    setInputSkor1(r?.skorSubstansiDiseminasi || 92);
    setInputSkor2(r?.skorKontribusiKebaruan || 90);
    setInputSkor3(r?.skorKesesuaianKonsentrasi || 94);
    setInputHurufMutu(r?.hurufMutuEkuivalensi || 'A');
    setInputStatusLulus(r?.statusDiseminasi || 'Terverifikasi Kaprodi');
    setInputNote(r?.catatanReviewer || `Review diseminasi artikel ilmiah bereputasi oleh ${currentDosen.nama}`);
  };

  const handleSaveScoreTA = () => {
    if (!activeScoringId) return;

    if (isScoringRekognisi) {
      const finalScore = Math.round((inputSkor1 * 0.4 + inputSkor2 * 0.3 + inputSkor3 * 0.3) * 10) / 10;
      const hurufMutuRekog: 'A' | 'B+' = inputHurufMutu === 'B' ? 'B+' : inputHurufMutu;
      reviewRekognisi(activeScoringId, inputStatusLulus as any, finalScore, hurufMutuRekog, undefined, inputNote);
      updateRekognisiData(activeScoringId, {
        skorSubstansiDiseminasi: inputSkor1,
        skorKontribusiKebaruan: inputSkor2,
        skorKesesuaianKonsentrasi: inputSkor3,
        nilaiEkuivalensiTesis: finalScore,
        hurufMutuEkuivalensi: hurufMutuRekog,
        catatanReviewer: inputNote,
        statusDiseminasi: inputStatusLulus as any,
      });
    } else {
      if (scoringTahap === 'sempro') {
        const finalScore = Math.round((inputSkor1 * 0.4 + inputSkor2 * 0.4 + inputSkor3 * 0.2) * 10) / 10;
        updateTesisSempro(activeScoringId, {
          nilaiAkhirSempro: finalScore,
          skorProposalR2: inputSkor1,
          skorPresentasiR6: inputSkor2,
          skorSikapR8: inputSkor3,
          status: inputStatusLulus as any,
          catatanRevisi: inputNote,
        });
      } else if (scoringTahap === 'semhas') {
        const finalScore = Math.round((inputSkor1 * 0.5 + inputSkor2 * 0.5) * 10) / 10;
        updateTesisSemhas(activeScoringId, {
          nilaiAkhirSemhas: finalScore,
          skorSubstansiR6: inputSkor1,
          skorNaskahR7: inputSkor2,
          ujiKemiripanTurnitinPersen: inputSkor3,
          status: inputStatusLulus as any,
          catatanRevisi: inputNote,
        });
      } else {
        const finalScore = Math.round((inputSkor1 * 0.2 + inputSkor2 * 0.5 + inputSkor3 * 0.3) * 10) / 10;
        updateTesisUjianTutup(activeScoringId, {
          nilaiAkhirTesis: finalScore,
          skorPelaksanaanRiset: inputSkor1,
          skorNaskahTesis: inputSkor2,
          skorUjianTesis: inputSkor3,
          hurufMutu: inputHurufMutu,
          status: inputStatusLulus as any,
          catatanTimPenguji: inputNote,
        });
      }
    }

    setActiveScoringId(null);
  };

  // State & Handlers untuk Penilaian Tugas Mahasiswa (Individu, Kelompok, Kuis, UTS, UAS)
  const [tugasFilterCategory, setTugasFilterCategory] = useState<'all' | JenisPenilaian>('all');
  const [tugasFilterStatus, setTugasFilterStatus] = useState<'all' | 'Menunggu Penilaian' | 'Sudah Dinilai' | 'Perlu Revisi'>('all');
  const [tugasSearchQuery, setTugasSearchQuery] = useState('');
  const [selectedTugasToGrade, setSelectedTugasToGrade] = useState<UnggahanTugasMahasiswa | null>(null);
  const [isGradingModalOpen, setIsGradingModalOpen] = useState(false);
  const [expandedDosenTugasCommentId, setExpandedDosenTugasCommentId] = useState<string | null>(null);
  const [dosenTaskCommentInputMap, setDosenTaskCommentInputMap] = useState<{ [tugasId: string]: string }>({});

  // Form input nilai & rubrik & feedback kualitatif
  const [gradeNilaiAngka, setGradeNilaiAngka] = useState<number>(85);
  const [gradeCatatan, setGradeCatatan] = useState<string>('');
  const [gradeStatus, setGradeStatus] = useState<'Sudah Dinilai' | 'Perlu Revisi'>('Sudah Dinilai');
  const [feedbackKelebihan, setFeedbackKelebihan] = useState<string>('');
  const [feedbackKelemahan, setFeedbackKelemahan] = useState<string>('');
  const [feedbackRekomendasi, setFeedbackRekomendasi] = useState<string>('');
  const [feedbackOrisinalitas, setFeedbackOrisinalitas] = useState<string>('');
  const [feedbackMetodologi, setFeedbackMetodologi] = useState<string>('');
  const [gradeRubriks, setGradeRubriks] = useState<RubrikItem[]>([
    { aspek: '1. Penguasaan Konsep & Kedalaman Teori', bobotPersen: 35, skor: 85 },
    { aspek: '2. Analisis Kritis & Aplikasi Solutif', bobotPersen: 30, skor: 85 },
    { aspek: '3. Kerapian Format, Sistematika & Sitasi', bobotPersen: 20, skor: 85 },
    { aspek: '4. Ketercapaian Indikator Capaian CPMK', bobotPersen: 15, skor: 85 },
  ]);

  const handleOpenGradeTugas = (tugas: UnggahanTugasMahasiswa) => {
    setSelectedTugasToGrade(tugas);
    const scoreVal = tugas.nilaiAngka !== undefined ? tugas.nilaiAngka : 85;
    setGradeNilaiAngka(scoreVal);
    setGradeCatatan(tugas.catatanDosen || `Pekerjaan telah dinilai dan diverifikasi oleh ${currentDosen.nama}`);
    setGradeStatus(tugas.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Sudah Dinilai');

    // Qualitative feedback values
    setFeedbackKelebihan(tugas.feedbackKualitatif?.kelebihan || 'Konsep teoretis pedagogik diuraikan secara runtut dengan referensi yang relevan.');
    setFeedbackKelemahan(tugas.feedbackKualitatif?.kelemahan || 'Perlu memperdalam analisis kontekstual pada setting kelas sekolah dasar.');
    setFeedbackRekomendasi(tugas.feedbackKualitatif?.rekomendasiTindakLanjut || 'Tautkan sintaks pembelajaran dengan instrumen evaluasi capaian CPMK.');
    setFeedbackOrisinalitas(tugas.feedbackKualitatif?.aspekOrisinalitas || 'Indeks kemiripan aman (< 15%), rujukan terkini 5 tahun terakhir.');
    setFeedbackMetodologi(tugas.feedbackKualitatif?.aspekMetodologi || 'Alur penalaran logis dan metodologi analitis tepat sasaran.');

    if (tugas.rubrikPenilaian && tugas.rubrikPenilaian.length > 0) {
      setGradeRubriks(tugas.rubrikPenilaian);
    } else {
      setGradeRubriks([
        { aspek: '1. Penguasaan Konsep & Kedalaman Teori', bobotPersen: 35, skor: scoreVal },
        { aspek: '2. Analisis Kritis & Aplikasi Solutif', bobotPersen: 30, skor: scoreVal },
        { aspek: '3. Kerapian Format, Sistematika & Sitasi', bobotPersen: 20, skor: scoreVal },
        { aspek: '4. Ketercapaian Indikator Capaian CPMK', bobotPersen: 15, skor: scoreVal },
      ]);
    }
    setIsGradingModalOpen(true);
  };

  const handleSaveTugasGrade = () => {
    if (!selectedTugasToGrade) return;

    const feedbackKualitatif: FeedbackKualitatif = {
      kelebihan: feedbackKelebihan.trim() || undefined,
      kelemahan: feedbackKelemahan.trim() || undefined,
      rekomendasiTindakLanjut: feedbackRekomendasi.trim() || undefined,
      aspekOrisinalitas: feedbackOrisinalitas.trim() || undefined,
      aspekMetodologi: feedbackMetodologi.trim() || undefined,
    };

    nilaiUnggahanTugas(
      selectedTugasToGrade.id,
      Number(gradeNilaiAngka),
      gradeCatatan,
      currentDosen.id,
      `${currentDosen.nama}, ${currentDosen.gelar}`,
      gradeStatus,
      gradeRubriks,
      feedbackKualitatif
    );
    showToast({
      title: 'Nilai Tugas Berhasil Disimpan',
      message: `Nilai ${selectedTugasToGrade.jenisPenilaian} ("${selectedTugasToGrade.judul}") telah disinkronkan ke rekapitulasi mahasiswa.`,
      variant: 'success',
      category: 'sistem',
    });
    setIsGradingModalOpen(false);
    setSelectedTugasToGrade(null);
  };

  const handlePrintRekapNilaiTugas = () => {
    printRekapNilaiTugasDanUjian(
      activeCourse,
      mahasiswaList,
      unggahanTugasList,
      nilaiMahasiswaList,
      currentDosen
    );
  };

  // Filter tugas untuk mata kuliah yang dipilih dosen
  const filteredTugasList = unggahanTugasList.filter((t) => {
    const matchCourse = t.mataKuliahKode === activeCourse.kode;
    const matchCategory = tugasFilterCategory === 'all' || t.jenisPenilaian === tugasFilterCategory;
    const matchStatus = tugasFilterStatus === 'all' || t.status === tugasFilterStatus;
    const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
    const matchSearch =
      tugasSearchQuery === '' ||
      t.judul.toLowerCase().includes(tugasSearchQuery.toLowerCase()) ||
      (mhs && mhs.nama.toLowerCase().includes(tugasSearchQuery.toLowerCase())) ||
      (mhs && mhs.nim.includes(tugasSearchQuery));

    return matchCourse && matchCategory && matchStatus && matchSearch;
  });

  const pendingTugasCount = unggahanTugasList.filter(
    (t) => t.mataKuliahKode === activeCourse.kode && t.status === 'Menunggu Penilaian'
  ).length;

  // Toast & Sync Status
  const [showSyncSuccessToast, setShowSyncSuccessToast] = useState(false);
  const handleMuatDataTerbaru = () => {
    muatDataTerbaruDosenMataKuliah();
    setShowSyncSuccessToast(true);
    setTimeout(() => setShowSyncSuccessToast(false), 4500);
  };

  // State Unggah & Validasi RPS
  const [isRpsModalOpen, setIsRpsModalOpen] = useState(false);
  const [rpsJudulFile, setRpsJudulFile] = useState('');
  const [rpsUkuranFile, setRpsUkuranFile] = useState('');
  const [rpsFileDataUrl, setRpsFileDataUrl] = useState('');
  const [rpsVersi, setRpsVersi] = useState('Versi 2.0 (OBE KKNI 8)');
  const [rpsTahunAjaran, setRpsTahunAjaran] = useState('2026/2027 Ganjil');
  const [rpsTautanEksternal, setRpsTautanEksternal] = useState('');
  const [rpsUploadError, setRpsUploadError] = useState<string | null>(null);
  const [rpsAlertSuccess, setRpsAlertSuccess] = useState(false);

  const handleRpsFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRpsUploadError(null);
    setRpsJudulFile(file.name);
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setRpsUkuranFile(sizeLabel);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result;
      if (typeof result === 'string') {
        setRpsFileDataUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSimpanUnggahRps = (e: React.FormEvent) => {
    e.preventDefault();
    const existingUrl = activeCourse.rpsFile?.fileUrl || activeCourse.rpsFile?.tautanRps;
    const existingData = activeCourse.rpsFile?.fileDataUrl;
    const hasFileOrLink = Boolean(
      rpsFileDataUrl || rpsTautanEksternal.trim() || existingData || existingUrl
    );
    if (!hasFileOrLink) {
      setRpsUploadError('Pilih file dokumen RPS (PDF/DOCX) atau masukkan tautan repositori RPS yang valid sebelum menyimpan.');
      return;
    }
    const namaFile =
      rpsJudulFile.trim() ||
      activeCourse.rpsFile?.namaFile ||
      `RPS_${activeCourse.kode}_${activeCourse.nama.replace(/\s+/g, '_')}.pdf`;
    const cleanLink = rpsTautanEksternal.trim() || existingUrl || undefined;
    unggahRpsMataKuliah(activeCourse.kode, {
      namaFile,
      ukuranFile: rpsUkuranFile || activeCourse.rpsFile?.ukuranFile || '1.8 MB',
      fileUrl: cleanLink,
      fileDataUrl: rpsFileDataUrl || existingData || undefined,
      tautanRps: cleanLink,
      versiRps: rpsVersi.trim() || 'Versi 2.0 (OBE KKNI 8)',
      tahunAjaran: rpsTahunAjaran.trim() || '2026/2027 Ganjil',
      diunggahOlehId: currentDosen.id,
      diunggahOlehNama: `${currentDosen.nama}, ${currentDosen.gelar}`,
    });
    setIsRpsModalOpen(false);
    setRpsJudulFile('');
    setRpsUkuranFile('');
    setRpsFileDataUrl('');
    setRpsTautanEksternal('');
    setRpsUploadError(null);
    setRpsAlertSuccess(true);
    setTimeout(() => setRpsAlertSuccess(false), 5000);
  };

  // Mode Tampilan Penilaian Dosen: 'dokumen-tugas' (6 Asesmen Soal & Dokumen) vs 'per-mahasiswa' vs 'berkas-tugas' vs 'grafik-cpmk' vs 'feed-aktivitas' vs 'rps-indikator'
  const [penilaianViewMode, setPenilaianViewMode] = useState<
    'dokumen-tugas' | 'per-mahasiswa' | 'berkas-tugas' | 'grafik-cpmk' | 'feed-aktivitas' | 'rps-indikator'
  >('dokumen-tugas');
  const [mhsSearchQuery, setMhsSearchQuery] = useState<string>('');
  const activeCourseWeights = getCourseRpsWeights(activeCourse);

  // Modal Penilaian 5 Komponen per Mahasiswa (Tugas Individu, Kelompok, Kuis, UTS, UAS)
  const [selectedMhsToGrade, setSelectedMhsToGrade] = useState<Mahasiswa | null>(null);
  const [isMhs5ModalOpen, setIsMhs5ModalOpen] = useState(false);
  const [activeMhs5CompTab, setActiveMhs5CompTab] = useState<JenisPenilaian>('Tugas Individu');
  
  const [mhsGradeScore, setMhsGradeScore] = useState<number>(85);
  const [mhsGradeStatus, setMhsGradeStatus] = useState<'Sudah Dinilai' | 'Perlu Revisi'>('Sudah Dinilai');
  const [mhsGradeCatatan, setMhsGradeCatatan] = useState<string>('');
  const [mhsFeedbackKelebihan, setMhsFeedbackKelebihan] = useState<string>('');
  const [mhsFeedbackKelemahan, setMhsFeedbackKelemahan] = useState<string>('');
  const [mhsFeedbackRekomendasi, setMhsFeedbackRekomendasi] = useState<string>('');

  const loadMhs5CompData = (mhsId: string, compTab: JenisPenilaian) => {
    const existing = unggahanTugasList.find(
      (t) =>
        t.mataKuliahKode === activeCourse.kode &&
        t.mahasiswaId === mhsId &&
        t.jenisPenilaian === compTab
    );
    const mhsObj = mahasiswaList.find((m) => m.id === mhsId) || mahasiswaList[0];
    const mhsIdx = Math.max(0, mahasiswaList.findIndex((m) => m.id === mhsId));
    const computed = mhsObj
      ? getStudentNilaiForCourse(activeCourse, mhsObj, mhsIdx, nilaiMahasiswaList, unggahanTugasList)
      : null;

    if (existing) {
      setMhsGradeScore(existing.nilaiAngka !== undefined ? existing.nilaiAngka : 85);
      setMhsGradeStatus(existing.status === 'Perlu Revisi' ? 'Perlu Revisi' : 'Sudah Dinilai');
      setMhsGradeCatatan(existing.catatanDosen || '');
      setMhsFeedbackKelebihan(existing.feedbackKualitatif?.kelebihan || 'Kemampuan sintesis konsep dan sistematika penyajian tugas sangat baik.');
      setMhsFeedbackKelemahan(existing.feedbackKualitatif?.kelemahan || 'Perlu memperluas analisis studi kasus implementatif pada kelas SD.');
      setMhsFeedbackRekomendasi(existing.feedbackKualitatif?.rekomendasiTindakLanjut || 'Tautkan instrumen evaluasi dengan sintaks model pembelajaran.');
    } else {
      let defaultScore = 85;
      if (compTab === 'UTS' && computed) defaultScore = Math.round(computed.uts);
      else if (compTab === 'UAS' && computed) defaultScore = Math.round(computed.uas);
      else if (compTab === 'Kuis' && computed) defaultScore = Math.round(computed.tugas2);
      else if (compTab === 'Tugas Individu' && computed) defaultScore = Math.round(computed.tugas1);
      else if (compTab === 'Tugas Kelompok' && computed) defaultScore = Math.round(computed.proyekT3);

      setMhsGradeScore(defaultScore);
      setMhsGradeStatus('Sudah Dinilai');
      setMhsGradeCatatan(`Pekerjaan ${compTab} (${activeCourse.kode}) telah dievaluasi oleh dosen pengampu.`);
      setMhsFeedbackKelebihan('Kesesuaian dengan indikator CPMK tercapai dengan baik.');
      setMhsFeedbackKelemahan('Perkuat referensi artikel jurnal internasional bereputasi.');
      setMhsFeedbackRekomendasi('Tingkatkan kedalaman analisis kritis pada aspek metodologi.');
    }
  };

  const handleOpenMhs5GradeModal = (mhs: Mahasiswa, compTab: JenisPenilaian = 'Tugas Individu') => {
    setSelectedMhsToGrade(mhs);
    setActiveMhs5CompTab(compTab);
    loadMhs5CompData(mhs.id, compTab);
    setIsMhs5ModalOpen(true);
  };

  const handleSaveMhs5ComponentGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMhsToGrade) return;

    const feedbackKualitatif: FeedbackKualitatif = {
      kelebihan: mhsFeedbackKelebihan.trim() || undefined,
      kelemahan: mhsFeedbackKelemahan.trim() || undefined,
      rekomendasiTindakLanjut: mhsFeedbackRekomendasi.trim() || undefined,
    };

    const existing = unggahanTugasList.find(
      (t) =>
        t.mataKuliahKode === activeCourse.kode &&
        t.mahasiswaId === selectedMhsToGrade.id &&
        t.jenisPenilaian === activeMhs5CompTab
    );

    if (existing) {
      nilaiUnggahanTugas(
        existing.id,
        Number(mhsGradeScore),
        mhsGradeCatatan.trim() || `Telah dinilai oleh ${currentDosen.nama}`,
        currentDosen.id,
        `${currentDosen.nama}, ${currentDosen.gelar}`,
        mhsGradeStatus,
        undefined,
        feedbackKualitatif
      );
    } else {
      tambahUnggahanTugas({
        mataKuliahKode: activeCourse.kode,
        mahasiswaId: selectedMhsToGrade.id,
        jenisPenilaian: activeMhs5CompTab,
        judul: `Penilaian ${activeMhs5CompTab} - ${selectedMhsToGrade.nama}`,
        deskripsi: `Penilaian langsung oleh dosen pengampu ${currentDosen.nama}`,
        namaFile: `Penilaian_${activeMhs5CompTab.replace(/\s+/g, '_')}_${selectedMhsToGrade.nim}.pdf`,
      });
      setTimeout(() => {
        const newlyAdded = unggahanTugasList.find(
          (t) =>
            t.mataKuliahKode === activeCourse.kode &&
            t.mahasiswaId === selectedMhsToGrade.id &&
            t.jenisPenilaian === activeMhs5CompTab
        );
        if (newlyAdded) {
          nilaiUnggahanTugas(
            newlyAdded.id,
            Number(mhsGradeScore),
            mhsGradeCatatan.trim() || `Telah dinilai oleh ${currentDosen.nama}`,
            currentDosen.id,
            `${currentDosen.nama}, ${currentDosen.gelar}`,
            mhsGradeStatus,
            undefined,
            feedbackKualitatif
          );
        }
      }, 50);
    }

    const mhsIdx = Math.max(0, mahasiswaList.findIndex((m) => m.id === selectedMhsToGrade.id));
    const computedExisting = getStudentNilaiForCourse(
      activeCourse,
      selectedMhsToGrade,
      mhsIdx,
      nilaiMahasiswaList,
      unggahanTugasList
    );

    if (activeMhs5CompTab === 'UTS' || activeMhs5CompTab === 'UAS' || activeMhs5CompTab === 'Tugas Kelompok') {
      const utsVal = activeMhs5CompTab === 'UTS' ? Number(mhsGradeScore) : computedExisting.uts;
      const uasVal = activeMhs5CompTab === 'UAS' ? Number(mhsGradeScore) : computedExisting.uas;
      const proyekVal = activeMhs5CompTab === 'Tugas Kelompok' ? Number(mhsGradeScore) : computedExisting.proyekT3;
      updateKomponenUjian(
        selectedMhsToGrade.id,
        utsVal,
        uasVal,
        proyekVal,
        computedExisting.sikapR8,
        activeCourse.kode,
        {
          partisipasi: computedExisting.partisipasi,
          tugas1: computedExisting.tugas1,
          tugas2: computedExisting.tugas2,
        }
      );
    } else {
      const tugasVal = activeMhs5CompTab === 'Tugas Individu' ? Number(mhsGradeScore) : computedExisting.tugas1;
      const kuisVal = activeMhs5CompTab === 'Kuis' ? Number(mhsGradeScore) : computedExisting.tugas2;
      updateNilaiPertemuan(
        selectedMhsToGrade.id,
        1,
        computedExisting.partisipasi,
        tugasVal,
        kuisVal,
        mhsGradeCatatan,
        activeCourse.kode
      );
    }

    showToast({
      title: 'Nilai Komponen Disimpan',
      message: `Nilai ${activeMhs5CompTab} untuk ${selectedMhsToGrade.nama} (${Number(mhsGradeScore)}) berhasil disinkronkan ke rekapitulasi.`,
      variant: 'success',
      category: 'sistem',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-teal-800 via-emerald-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-700/60 text-teal-200 text-xs font-bold border border-teal-500/30">
              Hak Akses: Dosen Pengampu & Penguji
            </span>
            <span className="text-xs text-teal-200 font-mono">NIDN: {currentDosen.nidn}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            {currentDosen.nama}, {currentDosen.gelar}
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1">
            Bidang Keahlian: <strong>{currentDosen.keahlian}</strong>
          </p>
        </div>

        {/* Action Buttons & Status Dosen */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => printSuratTugasMengajarDosen(currentDosen, myAssignedCourses, mySchedules, dosenList)}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 shadow backdrop-blur-md cursor-pointer"
            title="Cetak Dokumen Resmi Surat Tugas & Penetapan Beban Dosen Pengampu Pascasarjana"
          >
            <Printer className="w-3.5 h-3.5 text-teal-300" />
            <span>Cetak Surat Tugas Dosen (PDF)</span>
          </button>

          <button
            onClick={() => exportBebanMengajarDosenExcel(currentDosen, myAssignedCourses, mySchedules, dosenList)}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 shadow backdrop-blur-md cursor-pointer"
            title="Ekspor Beban Mengajar Dosen Pengampu ke Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-300" />
            <span>Ekspor Excel (.CSV)</span>
          </button>

          <button
            onClick={() => {
              setDosenSubTab('grafik-cpmk');
              setCpmkAnalyticsMode('trend-semester');
            }}
            className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition flex items-center gap-2 shadow backdrop-blur-md cursor-pointer ${
              dosenSubTab === 'grafik-cpmk'
                ? 'bg-emerald-500 text-white border-emerald-400'
                : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
            }`}
            title="Lihat visualisasi data Recharts untuk tren rata-rata capaian CPMK mahasiswa per semester"
          >
            <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
            <span>Tren Capaian CPMK (Recharts)</span>
          </button>

          <button
            onClick={handleMuatDataTerbaru}
            className="bg-white/10 hover:bg-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-white/20 text-white text-xs font-bold transition flex items-center gap-2 shadow"
            title="Muat data terbaru untuk menyesuaikan dosen pengampu dengan kurikulum mata kuliah"
          >
            <RefreshCw className="w-3.5 h-3.5 text-teal-300" />
            <span>Memuat Data Terbaru</span>
          </button>

          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/15 text-left md:text-right">
            <span className="text-[10px] text-teal-200 uppercase font-bold block">
              Status Penugasan Dosen
            </span>
            <span className="text-xs font-bold text-white flex items-center md:justify-end gap-1.5 mt-0.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Aktif Mengajar & Menguji
            </span>
          </div>
        </div>
      </div>

      {/* Ringkasan Beban & Penugasan Mengajar Dosen Pengampu */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Beban SKS</span>
            <span className="text-lg font-black text-slate-900 dark:text-white">
              {myAssignedCourses.reduce((sum, c) => sum + (c.sks || 0), 0)} SKS
            </span>
            <span className="text-[10px] text-slate-500 block">{myAssignedCourses.length} Mata Kuliah Diampu</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Jadwal Kelas</span>
            <span className="text-lg font-black text-slate-900 dark:text-white">
              {mySchedules.length} Sesi Kuliah
            </span>
            <span className="text-[10px] text-slate-500 block">
              {myAssignedCourses.filter((c) => c.koordinatorId === currentDosen.id).length} Koordinator • {myAssignedCourses.filter((c) => c.koordinatorId !== currentDosen.id).length} Anggota Tim
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Validasi RPS OBE</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {myAssignedCourses.filter((c) => c.statusValidasiRps === 'Tervalidasi Kaprodi').length} / {myAssignedCourses.length || 0}
            </span>
            <span className="text-[10px] text-slate-500 block">RPS Sah Pascasarjana</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Bimbingan & PA</span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-400">
              {myTesisAdvisees.length + myAdvisees.length} Mahasiswa
            </span>
            <span className="text-[10px] text-slate-500 block">{myTesisAdvisees.length} Tesis • {myAdvisees.length} Bimbingan PA</span>
          </div>
        </div>
      </div>

      {/* Sync Success & RPS Success Toasts */}
      {showSyncSuccessToast && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-3 shadow-md animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Data penugasan dosen pengampu dengan mata kuliah berhasil disinkronkan & dimuat ulang dengan data terbaru!</span>
        </div>
      )}
      {rpsAlertSuccess && (
        <div className="p-4 rounded-2xl bg-teal-500/15 border border-teal-500/40 text-teal-900 dark:text-teal-200 text-xs font-bold flex items-center gap-3 shadow-md animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-teal-500 shrink-0" />
          <span>Berkas RPS berhasil diunggah! Status telah diperbarui menjadi "Menunggu Validasi Kaprodi".</span>
        </div>
      )}

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setDosenSubTab(tab as any)} />

      {/* Sub Tabs Navigation */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          onClick={() => setDosenSubTab('jadwal')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'jadwal'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" /> 1. Jadwal Mengajar ({mySchedules.length})
        </button>

        <button
          onClick={() => setDosenSubTab('presensi')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'presensi'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <CalendarCheck className="w-4 h-4" /> 2. Presensi Kelas & Berita Acara (BAP)
        </button>

        <button
          onClick={() => setDosenSubTab('penilaian-mk')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'penilaian-mk'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <LineChart className="w-4 h-4" /> 3. Penilaian Tugas & Ujian {pendingTugasCount > 0 ? `(${pendingTugasCount} Perlu Dinilai)` : `(${filteredTugasList.length})`}
        </button>

        <button
          onClick={() => setDosenSubTab('penilaian-ta')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'penilaian-ta'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4" /> 4. Penilaian Tugas Akhir & Diseminasi ({myTesisRoles.length + myRekognisiRoles.length})
        </button>

        <button
          onClick={() => setDosenSubTab('penasihat-akademik')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'penasihat-akademik'
              ? 'bg-cyan-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <HeartHandshake className="w-4 h-4 text-cyan-400" /> 5. Penasihat Akademik (PA) {pendingBimbinganCount > 0 ? `(${pendingBimbinganCount} Pengajuan)` : `(${myAdvisees.length} Mahasiswa)`}
        </button>

        <button
          onClick={() => setDosenSubTab('logbook-tesis')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'logbook-tesis'
              ? 'bg-teal-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileSignature className="w-4 h-4 text-teal-400" /> 6. Logbook Bimbingan Tesis {pendingLogbookCount > 0 ? `(${pendingLogbookCount} Perlu Review)` : `(${allDosenLogbookList.length})`}
        </button>

        <button
          onClick={() => setDosenSubTab('grafik-cpmk')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'grafik-cpmk'
              ? 'bg-emerald-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-emerald-400" /> 7. Tren Capaian CPMK (Recharts)
        </button>

        <button
          onClick={() => setDosenSubTab('penelitian-pkm-hki')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'penelitian-pkm-hki'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" /> 8. Penelitian, PKM, Publikasi & HKI/Paten
        </button>

        <button
          onClick={() => setDosenSubTab('jurnal-akademik')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'jurnal-akademik'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <GitBranch className="w-4 h-4 text-teal-400" /> 9. Jurnal Akademik (Kontrol Versi)
        </button>

        <button
          onClick={() => setDosenSubTab('survei-mutu-dosen')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            dosenSubTab === 'survei-mutu-dosen'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4 text-emerald-400" /> 10. Survei Visi &amp; Pelayanan
        </button>
      </div>

      {/* 1. JADWAL MATA KULIAH YANG DITUGASKAN */}
      {dosenSubTab === 'jadwal' && (
        <div className="space-y-4">
          <div className="pb-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Jadwal Perkuliahan yang Ditugaskan kepada Anda
            </h2>
            <p className="text-xs text-slate-500">
              Menampilkan mata kuliah yang Anda ampu sesuai SK penugasan Kaprodi & validasi Direktur Pascasarjana.
            </p>
          </div>

          {mySchedules.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
              Belum ada jadwal perkuliahan yang ditugaskan untuk profil dosen ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mySchedules.map((j) => {
                const mk = mataKuliahList.find((m) => m.kode === j.mataKuliahKode);
                return (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                          {j.mataKuliahKode}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          Semester {j.semester}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                        {mk?.nama || j.mataKuliahKode}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Beban: {mk?.sks} SKS • {mk?.jenis}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-teal-600" />
                          <span>{j.hari}, {j.waktuMulai} - {j.waktuSelesai} WITA</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" />
                          <span>{j.ruang}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <button
                        onClick={() => {
                          setSelectedCourseKode(j.mataKuliahKode);
                          setDosenSubTab('presensi');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition"
                      >
                        Buka Presensi & BAP &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Feed & Log Aktivitas Dokumen Tugas & Materi Kuliah Terbaru */}
          <div className="pt-2">
            <ActivityFeedDokumenTugas
              role="dosen"
              currentDosenId={currentDosen.id}
              selectedCourseKode={selectedCourseKode}
              onNavigateToCourse={(kode) => {
                setSelectedCourseKode(kode);
                setDosenSubTab('penilaian-mk');
                setPenilaianViewMode('dokumen-tugas');
              }}
            />
          </div>
        </div>
      )}

      {/* 2. PELAKSANAAN PRESENSI & PENGISIAN BERITA ACARA PERKULIAHAN (BAP) */}
      {dosenSubTab === 'presensi' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-teal-600" /> Pelaksanaan Presensi & Berita Acara Perkuliahan (BAP)
              </h2>
              <p className="text-xs text-slate-500">
                Filter berdasarkan kelas, angkatan, konsentrasi/pilihan mata kuliah, lalu cetak PDF resmi dengan 3 penandatangan QR Code.
              </p>
            </div>

            {/* Course Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-bold hidden sm:inline whitespace-nowrap">Mata Kuliah:</span>
              <select
                value={selectedCourseKode}
                onChange={(e) => setSelectedCourseKode(e.target.value)}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-teal-800 dark:text-teal-300"
              >
                {(filteredPresensiCourses.length > 0 ? filteredPresensiCourses : presensiCourseOptionsBase).map((m) => (
                  <option key={m.kode} value={m.kode}>
                    [{m.kode}] {m.nama} ({m.sks} SKS · {m.jenis === 'Pilihan Konsentrasi' ? 'Pilihan' : m.jenis})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Filter Kelas, Angkatan, Konsentrasi & Pilihan Mata Kuliah */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Kelas</label>
                <select
                  value={presensiKelas}
                  onChange={(e) => setPresensiKelas(e.target.value)}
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
                  value={presensiAngkatan}
                  onChange={(e) => setPresensiAngkatan(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="Semua">Semua Angkatan ({mahasiswaList.length})</option>
                  {presensiCohortOptions.map((c) => (
                    <option key={c} value={c}>
                      Angkatan {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Konsentrasi</label>
                <select
                  value={presensiKonsentrasi}
                  onChange={(e) => {
                    const kons = e.target.value;
                    setPresensiKonsentrasi(kons);
                    const nextCourses = filterMataKuliahOptions(presensiCourseOptionsBase, presensiJenisMk, kons);
                    if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === selectedCourseKode)) {
                      setSelectedCourseKode(nextCourses[0].kode);
                    }
                  }}
                  className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="Semua">Semua Konsentrasi</option>
                  {activeCourse.jenis === 'Pilihan Konsentrasi' && activeCourse.konsentrasi && (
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
                  value={presensiJenisMk}
                  onChange={(e) => {
                    const jenis = e.target.value;
                    setPresensiJenisMk(jenis);
                    const nextCourses = filterMataKuliahOptions(presensiCourseOptionsBase, jenis, presensiKonsentrasi);
                    if (nextCourses.length > 0 && !nextCourses.some((m) => m.kode === selectedCourseKode)) {
                      setSelectedCourseKode(nextCourses[0].kode);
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
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Cari Mahasiswa</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={presensiSearch}
                    onChange={(e) => setPresensiSearch(e.target.value)}
                    placeholder="Nama / NIM..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
              <span>
                Peserta Terfilter: <strong className="text-teal-700 dark:text-teal-300 tabular-nums">{scopedPresensiMahasiswa.length} Mahasiswa</strong>
                {' · '}Tim Dosen ({activeCourseLecturers.length} QR Code):{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {activeCourseLecturers.map((d) => d.nama).join(', ')}
                </strong>
              </span>
              <span className="whitespace-nowrap">
                Pengesahan Cetak: Dosen Pengampu &bull; Kaprodi &bull; Direktur
              </span>
            </div>
          </div>

          {/* Meeting Selector Buttons (1 s.d. 16) */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Pilih Pertemuan Perkuliahan (1 s.d. 16):
            </span>
            <div className="grid grid-cols-8 sm:grid-cols-16 gap-1.5">
              {pertemuanList.map((p) => {
                const isSelected = p.nomorPertemuan === selectedPertemuanNo;
                const isDone = p.status === 'Selesai';
                const isOngoing = p.status === 'Sedang Berlangsung';
                return (
                  <button
                    key={p.nomorPertemuan}
                    onClick={() => setSelectedPertemuanNo(p.nomorPertemuan)}
                    className={`py-2 px-1 rounded-xl text-xs font-extrabold transition text-center flex flex-col items-center justify-center border ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-600 shadow ring-2 ring-teal-500/40'
                        : isOngoing
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border-amber-300'
                        : isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>P{p.nomorPertemuan}</span>
                    <span className="text-[9px] font-normal leading-none mt-0.5">
                      {isDone ? '✓' : isOngoing ? '●' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Save Notice Banner */}
          {bapSaveNotice && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2 shadow-sm animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Berita Acara Perkuliahan (BAP) Pertemuan Ke-{selectedPertemuanNo} berhasil disimpan dan tervalidasi!</span>
            </div>
          )}

          {/* Attendance Controls & Student Marking */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="px-2.5 py-0.5 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-black">
                  Pertemuan Ke-{currentPertemuan.nomorPertemuan} • {currentPertemuan.metode}
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {currentPertemuan.topik}
                </h3>
                <p className="text-xs text-slate-500">
                  {currentPertemuan.tanggal} • {currentPertemuan.waktuMulai} - {currentPertemuan.waktuSelesai} WITA • {currentPertemuan.ruang}
                </p>
              </div>

              {/* PIN Code Box & Controls */}
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setShowDynamicQrModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>Buka QR Dinamis (Proyektor)</span>
                </button>

                <div className="text-right pl-2 border-l border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-bold block">PIN 6-Digit:</span>
                  <span className="font-mono text-lg font-black text-teal-600 dark:text-teal-400 tracking-widest">
                    {currentPertemuan.kodePresensi}
                  </span>
                </div>
                <button
                  onClick={() => generateNewKodePresensi(currentPertemuan.nomorPertemuan)}
                  title="Generate PIN Baru"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => toggleLockPertemuan(currentPertemuan.nomorPertemuan)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    currentPertemuan.isLocked
                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-300'
                      : 'bg-teal-600 text-white hover:bg-teal-700 shadow'
                  }`}
                >
                  {currentPertemuan.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  {currentPertemuan.isLocked ? 'Terkunci' : 'Presensi Dibuka'}
                </button>
              </div>
            </div>

            {/* DYNAMIC QR CODE INTERACTIVE BANNER */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/15 via-teal-950/10 to-slate-900/10 dark:from-emerald-950/40 dark:to-slate-900 border-2 border-emerald-500/40 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-white rounded-2xl border-2 border-emerald-500 shadow shrink-0">
                  <QRCodeSVG
                    value={JSON.stringify({
                      course: activeCourse.kode,
                      p: currentPertemuan.nomorPertemuan,
                      pin: currentPertemuan.kodePresensi,
                      token: currentPertemuan.qrToken
                    })}
                    size={72}
                    level="M"
                    fgColor="#0f172a"
                    bgColor="#ffffff"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      QR Code Dinamis Siap Scan
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      Anti-Screenshot • Rotasi Otomatis
                    </span>
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    Presensi Digital Otomatis Mahasiswa Pertemuan Ke-{currentPertemuan.nomorPertemuan}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Buka tampilan proyektor resolusi tinggi di depan ruang kelas agar mahasiswa dapat memindai kehadiran secara instan.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
                <button
                  type="button"
                  onClick={() => setShowDynamicQrModal(true)}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer group"
                >
                  <QrCode className="w-4 h-4 group-hover:scale-110 transition" />
                  <span>Buka Layar Proyektor QR Dinamis</span>
                </button>
              </div>
            </div>

            {/* Attendance Marking Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Daftar Presensi Mahasiswa Pertemuan Ke-{currentPertemuan.nomorPertemuan} ({scopedPresensiMahasiswa.length} Mahasiswa):
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      printAbsensiPertemuan(
                        activeCourse,
                        currentPertemuan,
                        scopedPresensiMahasiswa,
                        currentDosen,
                        activePresensiFilterMeta
                      )
                    }
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap"
                    title="Cetak atau simpan PDF lembar daftar hadir pertemuan ini sesuai filter"
                  >
                    <Printer className="w-3.5 h-3.5 text-teal-600" />
                    <span>Cetak / PDF Absensi</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[520px] overflow-y-auto pr-1">
                {scopedPresensiMahasiswa.map((mhs, mIdx) => {
                  const record = currentPertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
                  const status = record?.status || 'Belum Presensi';
                  const kelasMhs = resolveMahasiswaKelas(mhs, mIdx);

                  return (
                    <div key={mhs.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{mhs.nama}</span>
                        <span className="text-[11px] text-slate-400 ml-2 font-mono">({mhs.nim})</span>
                        <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold ml-2">
                          [{kelasMhs} &middot; {mhs.angkatan}]
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1.5">[{mhs.konsentrasi}]</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {(['Hadir', 'Izin', 'Sakit', 'Alpa'] as const).map((st) => (
                          <button
                            key={st}
                            onClick={() =>
                              updatePresensi(currentPertemuan.nomorPertemuan, mhs.id, st, undefined, 'Dosen Manual')
                            }
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                              status === st
                                ? st === 'Hadir'
                                  ? 'bg-emerald-600 text-white shadow'
                                  : st === 'Izin'
                                  ? 'bg-amber-500 text-white shadow'
                                  : st === 'Sakit'
                                  ? 'bg-blue-600 text-white shadow'
                                  : 'bg-rose-600 text-white shadow'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BERITA ACARA PERKULIAHAN (BAP) FORM SECTION */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-teal-600" />
                  Berita Acara Perkuliahan (BAP) - Pertemuan Ke-{currentPertemuan.nomorPertemuan}
                </h3>
                <p className="text-xs text-slate-500">
                  Formulir BAP resmi yang mencatat pokok materi, capaian CPMK, metode belajar, dan evaluasi keterlaksanaan.
                </p>
              </div>

              {/* Action Buttons: Auto-pull, Digital Signature, Preview, Save, Official UNIMEN Prints */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Tombol Tarik Otomatis dari Log Presensi */}
                <button
                  type="button"
                  onClick={handleAutoPullPresensi}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  title="Tarik otomatis data presensi mahasiswa, pokok materi RPS, dan persentase kehadiran ke dalam BAP"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Tarik Otomatis Presensi</span>
                </button>

                {/* Tombol Bubuhkan Tanda Tangan Digital Dosen */}
                <button
                  type="button"
                  onClick={() => setShowDosenSignModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
                  title="Bubuhkan tanda tangan digital dosen pengampu dan teruskan ke Kaprodi untuk divalidasi"
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>
                    {currentPertemuan.bap?.tandaTanganDosen ? 'Perbarui TTD Digital' : 'TTD Digital & Ajukan'}
                  </span>
                </button>

                {/* Tombol Pratinjau & Telaah Lengkap BAP */}
                <button
                  type="button"
                  onClick={() => setShowBapDetailModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 cursor-pointer"
                  title="Buka pratinjau lembar BAP resmi lengkap beserta rekap presensi dan pengesahan"
                >
                  <Eye className="w-3.5 h-3.5 text-teal-400" />
                  <span>Lembar BAP Lengkap</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveBap}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan BAP</span>
                </button>

                {/* Tombol Format Absen Resmi 16 Pertemuan */}
                <button
                  type="button"
                  onClick={() =>
                    printFormatAbsen16PertemuanOfficial(
                      activeCourse,
                      scopedPresensiMahasiswa,
                      pertemuanList,
                      currentDosen,
                      activePresensiFilterMeta
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title="Cetak Format Absen 16 Pertemuan Resmi Pascasarjana UNIMEN (3 Penandatangan QR)"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Absen 16 Sesi</span>
                </button>

                {/* Tombol Format BAP Resmi 16 Pertemuan */}
                <button
                  type="button"
                  onClick={() =>
                    printFormatBap16PertemuanOfficial(
                      activeCourse,
                      pertemuanList,
                      currentDosen,
                      scopedPresensiMahasiswa,
                      activePresensiFilterMeta
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title="Cetak Format BAP 16 Pertemuan Resmi Pascasarjana UNIMEN (3 Penandatangan QR)"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>BAP 16 Sesi</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    printBapDanAbsensiGabungan(
                      activeCourse,
                      currentPertemuan,
                      scopedPresensiMahasiswa,
                      currentDosen,
                      activePresensiFilterMeta
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title={`Cetak Berita Acara Perkuliahan dan Daftar Hadir Mahasiswa P${currentPertemuan.nomorPertemuan}`}
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>Cetak BAP P{currentPertemuan.nomorPertemuan}</span>
                </button>
              </div>
            </div>

            {/* BAP Input Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Materi Pokok / Pokok Bahasan:
                </label>
                <input
                  type="text"
                  value={bapMateriPokok}
                  onChange={(e) => setBapMateriPokok(e.target.value)}
                  placeholder="Misal: Landasan Filosofis & Desain Kurikulum OBE"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Sub-Pokok Bahasan & Capaian CPMK:
                </label>
                <input
                  type="text"
                  value={bapSubMateri}
                  onChange={(e) => setBapSubMateri(e.target.value)}
                  placeholder="Misal: Analisis Taksonomi Bloom Terintegrasi IK CPL 1"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Metode Pembelajaran:
                </label>
                <select
                  value={bapMetode}
                  onChange={(e) => setBapMetode(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="Case Method / Studi Kasus Nyata">Case Method / Studi Kasus Nyata</option>
                  <option value="Problem-Based Learning & Diskusi Analisis">Problem-Based Learning & Diskusi Analisis</option>
                  <option value="Ceramah Interaktif & Diskusi Kritis">Ceramah Interaktif & Diskusi Kritis</option>
                  <option value="Praktikum Lapangan / Observasi Sekolah Mitra">Praktikum Lapangan / Observasi Sekolah Mitra</option>
                  <option value="Proyek Kelompok / Pembelajaran Berdiferensiasi">Proyek Kelompok / Pembelajaran Berdiferensiasi</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Media & Sumber Pembelajaran:
                </label>
                <input
                  type="text"
                  value={bapMedia}
                  onChange={(e) => setBapMedia(e.target.value)}
                  placeholder="Misal: LMS Pascasarjana UNIMEN, Jurnal Bereputasi, LCD Proyektor"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Catatan Evaluasi / Ketercapaian Pembelajaran:
              </label>
              <textarea
                rows={2}
                value={bapCatatan}
                onChange={(e) => setBapCatatan(e.target.value)}
                placeholder="Tuliskan catatan proses pembelajaran, respon keaktifan mahasiswa, dan tindak lanjut materi..."
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Attendance Summary Stat Card */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-4">
                <span>Total Mahasiswa: <strong>{mahasiswaList.length}</strong></span>
                <span className="text-emerald-600 font-bold">
                  Hadir: {currentPertemuan.presensiList.filter((r) => r.status === 'Hadir').length}
                </span>
                <span className="text-amber-600 font-bold">
                  Izin: {currentPertemuan.presensiList.filter((r) => r.status === 'Izin').length}
                </span>
                <span className="text-blue-600 font-bold">
                  Sakit: {currentPertemuan.presensiList.filter((r) => r.status === 'Sakit').length}
                </span>
                <span className="text-rose-600 font-bold">
                  Alpa: {mahasiswaList.length - currentPertemuan.presensiList.filter((r) => r.status === 'Hadir' || r.status === 'Izin' || r.status === 'Sakit').length}
                </span>
              </div>

              <div className="text-right">
                <span className="text-slate-500">Status Validasi:</span>{' '}
                <span className="font-bold text-teal-600 dark:text-teal-400">
                  {currentPertemuan.bap?.statusValidasi || 'Draft BAP'}
                </span>
              </div>
            </div>

            {/* Status Pengesahan & Tanda Tangan Digital Dua Arah */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Status Dosen */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Tanda Tangan Dosen Pengampu
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentPertemuan.bap?.dosenPengampuNama || `${currentDosen.nama}, ${currentDosen.gelar}`}
                  </div>
                  {currentPertemuan.bap?.tandaTanganDosen ? (
                    <span className="text-[10px] text-emerald-600 font-mono mt-0.5 block">
                      ✓ {currentPertemuan.bap.tandaTanganDosen.signedAt}
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-500 italic mt-0.5 block">
                      Belum ditandatangani digital
                    </span>
                  )}
                </div>
                {currentPertemuan.bap?.tandaTanganDosen ? (
                  <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-5 h-5" />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowDosenSignModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] shadow-sm transition cursor-pointer"
                  >
                    Tanda Tangan
                  </button>
                )}
              </div>

              {/* Status Kaprodi */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Validasi Kaprodi (Dr. Masnur, S.Pd., M.Pd.)
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white mt-0.5">
                    {currentPertemuan.bap?.validasiKaprodi?.status === 'Divalidasi Kaprodi'
                      ? 'Disetujui & Disahkan'
                      : currentPertemuan.bap?.validasiKaprodi?.status === 'Perlu Revisi'
                      ? 'Perlu Revisi Dosen'
                      : 'Menunggu Telaah Kaprodi'}
                  </div>
                  {currentPertemuan.bap?.validasiKaprodi?.validatedAt ? (
                    <span className="text-[10px] text-emerald-600 font-mono mt-0.5 block">
                      ✓ {currentPertemuan.bap.validasiKaprodi.validatedAt}
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      {currentPertemuan.bap?.validasiKaprodi?.catatan || 'Otomatis masuk antrean Kaprodi setelah dosen TTD.'}
                    </span>
                  )}
                </div>
                {currentPertemuan.bap?.validasiKaprodi?.status === 'Divalidasi Kaprodi' ? (
                  <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="w-5 h-5" />
                  </span>
                ) : currentPertemuan.bap?.validasiKaprodi?.status === 'Perlu Revisi' ? (
                  <span className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                    <AlertCircle className="w-5 h-5" />
                  </span>
                ) : (
                  <span className="p-2 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">
                    <Clock className="w-5 h-5" />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Modal TTD Digital Dosen */}
          {showDosenSignModal && (
            <DigitalSignatureModal
              isOpen={showDosenSignModal}
              onClose={() => setShowDosenSignModal(false)}
              onSaveSignature={(sig) => {
                signBapDosen(selectedPertemuanNo, sig);
                setShowDosenSignModal(false);
              }}
              signerName={`${currentDosen.nama}, ${currentDosen.gelar}`}
              signerIdentity={currentDosen.nidn}
              signerRoleTitle="Dosen Pengampu Mata Kuliah"
              documentTitle={`BAP Pertemuan Ke-${selectedPertemuanNo} [${activeCourse.kode}]`}
              initialSignatureData={currentPertemuan.bap?.tandaTanganDosen?.signatureData}
            />
          )}

          {/* Modal Pratinjau & Telaah Lengkap BAP */}
          {showBapDetailModal && (
            <BapDetailModal
              isOpen={showBapDetailModal}
              onClose={() => setShowBapDetailModal(false)}
              pertemuan={currentPertemuan}
              course={activeCourse}
              dosen={currentDosen}
              dosenList={dosenList}
              mahasiswaList={scopedPresensiMahasiswa}
              userRole={userRole}
              filterMeta={activePresensiFilterMeta}
              onAutoPullPresensi={(no) => handleAutoPullPresensi()}
              onSignDosen={(no, sig) => signBapDosen(no, sig)}
              onValidasiKaprodi={(no, decision, note, sig) => validasiBapKaprodi(no, decision, note, sig)}
            />
          )}
        </div>
      )}

      {/* 3. PENILAIAN TUGAS & UJIAN MAHASISWA (INDIVIDU, KELOMPOK, KUIS, UTS, UAS) */}
      {dosenSubTab === 'penilaian-mk' && (
        <div className="space-y-6">
          {/* Header & Course Switcher */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  Evaluasi Pembelajaran Berkelanjutan (OBE)
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Semester {activeCourse.semester}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                Penilaian Tugas & Ujian Mahasiswa: [{activeCourse.kode}] {activeCourse.nama}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Periksa berkas unggahan mahasiswa, beri skor (0-100), rubrik CPMK, dan umpan balik untuk Tugas Individu, Tugas Kelompok, Kuis, UTS, dan UAS.
              </p>
            </div>

            {/* Course Selector & Print Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleMuatDataTerbaru}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-800 dark:text-teal-200 text-xs font-bold transition border border-teal-200 dark:border-teal-800 shadow-sm"
                title="Muat data terbaru untuk menyesuaikan dosen pengampu dengan kurikulum mata kuliah"
              >
                <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
                <span>Memuat Data Terbaru</span>
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-500 font-medium hidden sm:inline">Pilih MK:</span>
                <select
                  value={selectedCourseKode}
                  onChange={(e) => setSelectedCourseKode(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {myAssignedCourses.map((m) => (
                    <option key={m.kode} value={m.kode}>
                      [{m.kode}] {m.nama} ({m.sks} SKS)
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handlePrintRekapNilaiTugas}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold transition shadow-sm"
                title="Cetak format lanskap lengkap dengan Logo UNIMEN"
              >
                <Printer className="w-4 h-4 text-teal-600" /> Cetak Rekap Nilai (PDF)
              </button>
            </div>
          </div>

          {/* FITUR UNGGAH & STATUS VALIDASI RPS */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-50 via-emerald-50/60 to-slate-50 dark:from-slate-800 dark:via-slate-800/80 dark:to-slate-900 border border-teal-200/80 dark:border-teal-900/50 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <BookOpen className="w-4 h-4 text-teal-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-teal-950 dark:text-teal-200">
                  Rencana Pembelajaran Semester (RPS): [{activeCourse.kode}] {activeCourse.nama}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 ${
                    activeCourse.statusValidasiRps === 'Tervalidasi Kaprodi'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                      : activeCourse.statusValidasiRps === 'Menunggu Validasi Kaprodi'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 animate-pulse'
                      : activeCourse.statusValidasiRps === 'Perlu Revisi'
                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                      : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-300'
                  }`}
                >
                  {activeCourse.statusValidasiRps === 'Tervalidasi Kaprodi' && <CheckCircle2 className="w-3 h-3" />}
                  {activeCourse.statusValidasiRps === 'Menunggu Validasi Kaprodi' && <Clock className="w-3 h-3" />}
                  {activeCourse.statusValidasiRps === 'Perlu Revisi' && <AlertCircle className="w-3 h-3" />}
                  {isRpsUploadedByDosen(activeCourse) ? (activeCourse.statusValidasiRps || 'Menunggu Validasi Kaprodi') : 'Belum Diunggah'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {isRpsUploadedByDosen(activeCourse) && activeCourse.rpsFile ? (
                  <>
                    Berkas: <strong>{activeCourse.rpsFile.namaFile}</strong> ({activeCourse.rpsFile.ukuranFile || '2.2 MB'}) • Versi: {activeCourse.rpsFile.versiRps || '1.0'} • Diunggah: {activeCourse.rpsFile.tanggalUnggah} oleh {activeCourse.rpsFile.diunggahOlehNama}
                  </>
                ) : (
                  'Belum ada berkas RPS yang diunggah untuk mata kuliah ini. Dokumen RPS baru dapat dilihat dan diunduh oleh seluruh user setelah Anda mengunggah berkasnya.'
                )}
              </p>
              {activeCourse.catatanValidasiRps && (
                <div className="text-[11px] text-teal-900 dark:text-teal-200 bg-teal-100/60 dark:bg-teal-950/60 px-2.5 py-1 rounded-lg border border-teal-200 dark:border-teal-800">
                  <strong>Catatan Kaprodi:</strong> "{activeCourse.catatanValidasiRps}" {activeCourse.tanggalValidasiRps && `(${activeCourse.tanggalValidasiRps})`}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setRpsUploadError(null);
                  setIsRpsModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isRpsUploadedByDosen(activeCourse) ? 'Perbarui RPS' : 'Unggah RPS'}</span>
              </button>

              {isRpsUploadedByDosen(activeCourse) ? (
                <>
                  {activeCourse.rpsFile?.fileDataUrl && (
                    <button
                      type="button"
                      onClick={() => downloadDataUrlFile(activeCourse.rpsFile!.fileDataUrl!, activeCourse.rpsFile!.namaFile)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                      title="Unduh file asli RPS yang telah diunggah"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh File Asli</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => printRpsMataKuliahDocument(activeCourse, dosenList)}
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Lihat & Unduh Dokumen Resmi RPS dalam Format PDF Resmi UNIMEN"
                  >
                    <Download className="w-3.5 h-3.5 text-teal-600" />
                    <span>Lihat / Unduh RPS (PDF)</span>
                  </button>
                </>
              ) : (
                <span
                  className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-semibold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5"
                  title="Lihat & Unduh RPS terkunci sebelum dosen mengunggah berkas RPS"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>RPS Terkunci (Belum Diunggah)</span>
                </span>
              )}
            </div>
          </div>

          {/* Mode Tampilan Switcher Penilaian */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-bold text-slate-500 pl-2">
              Pilih Mode Penilaian & Unggah Tugas:
            </span>
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setPenilaianViewMode('dokumen-tugas')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'dokumen-tugas'
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Dokumen & Soal Tugas (6 Asesmen)
              </button>
              <button
                onClick={() => setPenilaianViewMode('per-mahasiswa')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'per-mahasiswa'
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Rekap Nilai Per Mahasiswa
              </button>
              <button
                onClick={() => setPenilaianViewMode('berkas-tugas')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'berkas-tugas'
                    ? 'bg-teal-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> Jawaban Mahasiswa ({filteredTugasList.length})
              </button>
              <button
                onClick={() => setPenilaianViewMode('grafik-cpmk')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'grafik-cpmk'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" /> Grafik CPMK
              </button>
              <button
                onClick={() => setPenilaianViewMode('feed-aktivitas')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'feed-aktivitas'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Clock className="w-3.5 h-3.5" /> Feed & Log Dokumen
              </button>
              <button
                onClick={() => setPenilaianViewMode('rps-indikator')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  penilaianViewMode === 'rps-indikator'
                    ? 'bg-emerald-700 text-white shadow'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Indikator RPS &amp; AI
              </button>
            </div>
          </div>

          {/* KONTEN MODE DOKUMEN & SOAL TUGAS (6 ASESMEN: INDIVIDU, KELOMPOK, UTS, UAS, PROYEK, PRAKTIK) */}
          {penilaianViewMode === 'dokumen-tugas' && (
            <div className="space-y-4 animate-fadeIn">
              <DosenDokumenTugasManager
                currentDosenId={currentDosen.id}
                selectedCourseKode={selectedCourseKode}
                onSelectCourseKode={setSelectedCourseKode}
              />
            </div>
          )}

          {/* KONTEN MODE GRAFIK KOMPARASI & TREN CPMK */}
          {penilaianViewMode === 'grafik-cpmk' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCpmkAnalyticsMode('trend-semester')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      cpmkAnalyticsMode === 'trend-semester'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-teal-300" />
                    <span>Tren Capaian Tiap Semester</span>
                  </button>
                  <button
                    onClick={() => setCpmkAnalyticsMode('komparasi-mk')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      cpmkAnalyticsMode === 'komparasi-mk'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    <BarChart2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Komparasi Antar Mata Kuliah</span>
                  </button>
                </div>
                <div className="text-[11px] text-slate-500 font-medium px-2">
                  Recharts Visualizer • Magister Pendidikan Dasar
                </div>
              </div>

              {cpmkAnalyticsMode === 'trend-semester' ? (
                <DosenCpmkSemesterTrendChart
                  currentDosenId={currentDosen.id}
                  onSelectCourse={(kode) => {
                    setSelectedCourseKode(kode);
                    setPenilaianViewMode('per-mahasiswa');
                  }}
                />
              ) : (
                <CpmkBarChartComparison
                  currentDosenId={currentDosen.id}
                  onSelectCourse={(kode) => {
                    setSelectedCourseKode(kode);
                    setPenilaianViewMode('per-mahasiswa');
                  }}
                  onSwitchToTrend={() => setCpmkAnalyticsMode('trend-semester')}
                />
              )}
            </div>
          )}

          {/* KONTEN MODE BERKAS UNGGAHAN */}
          {penilaianViewMode === 'berkas-tugas' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Assessment Category Navigation Tabs */}
              <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
            <button
              onClick={() => setTugasFilterCategory('all')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'all'
                  ? 'bg-teal-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Semua Penilaian ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode).length})
            </button>
            <button
              onClick={() => setTugasFilterCategory('Tugas Individu')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'Tugas Individu'
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" /> Tugas Individu ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode && t.jenisPenilaian === 'Tugas Individu').length})
            </button>
            <button
              onClick={() => setTugasFilterCategory('Tugas Kelompok')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'Tugas Kelompok'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Tugas Kelompok / Proyek ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode && t.jenisPenilaian === 'Tugas Kelompok').length})
            </button>
            <button
              onClick={() => setTugasFilterCategory('Kuis')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'Kuis'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Kuis Formatif ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode && t.jenisPenilaian === 'Kuis').length})
            </button>
            <button
              onClick={() => setTugasFilterCategory('UTS')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'UTS'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <Award className="w-3.5 h-3.5" /> UTS ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode && t.jenisPenilaian === 'UTS').length})
            </button>
            <button
              onClick={() => setTugasFilterCategory('UAS')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                tugasFilterCategory === 'UAS'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" /> UAS / Capstone ({unggahanTugasList.filter(t => t.mataKuliahKode === activeCourse.kode && t.jenisPenilaian === 'UAS').length})
            </button>
          </div>

          {/* Filter Status & Search Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              <span className="text-xs font-semibold text-slate-400 pl-2">Status:</span>
              <button
                onClick={() => setTugasFilterStatus('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  tugasFilterStatus === 'all'
                    ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setTugasFilterStatus('Menunggu Penilaian')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  tugasFilterStatus === 'Menunggu Penilaian'
                    ? 'bg-amber-600 text-white'
                    : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                }`}
              >
                Menunggu Penilaian
              </button>
              <button
                onClick={() => setTugasFilterStatus('Sudah Dinilai')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  tugasFilterStatus === 'Sudah Dinilai'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                }`}
              >
                Sudah Dinilai
              </button>
              <button
                onClick={() => setTugasFilterStatus('Perlu Revisi')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  tugasFilterStatus === 'Perlu Revisi'
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                }`}
              >
                Perlu Revisi
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={tugasSearchQuery}
                onChange={(e) => setTugasSearchQuery(e.target.value)}
                placeholder="Cari nama mahasiswa, NIM, judul tugas..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Cards List: Submissions */}
          <div className="space-y-3.5">
            {filteredTugasList.length === 0 ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                <FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700 mb-2" />
                Tidak ada unggahan tugas mahasiswa yang cocok dengan kriteria filter saat ini.
              </div>
            ) : (
              filteredTugasList.map((tugas) => {
                const mhs = mahasiswaList.find((m) => m.id === tugas.mahasiswaId);

                // Badge colors by assessment type
                const badgeStyle =
                  tugas.jenisPenilaian === 'Tugas Individu'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    : tugas.jenisPenilaian === 'Tugas Kelompok'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                    : tugas.jenisPenilaian === 'Kuis'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : tugas.jenisPenilaian === 'UTS'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';

                return (
                  <div
                    key={tugas.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-slate-300 dark:hover:border-slate-700 transition space-y-3"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeStyle}`}>
                            {tugas.jenisPenilaian}
                          </span>
                          {tugas.pertemuan && (
                            <span className="text-[11px] font-mono text-slate-500 font-semibold">
                              Pertemuan {tugas.pertemuan}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            • Diunggah {tugas.tanggalUnggah} ({tugas.waktuUnggah})
                          </span>
                        </div>

                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {tugas.judul}
                        </h3>

                        {tugas.deskripsi && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {tugas.deskripsi}
                          </p>
                        )}

                        {/* Mahasiswa Info Snippet */}
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-teal-600" /> {mhs?.nama || 'Mahasiswa S2'}
                          </span>
                          <span className="font-mono text-slate-500">NIM: {mhs?.nim}</span>
                          <span>Konsentrasi: {mhs?.konsentrasi}</span>
                        </div>

                        {/* Uploaded File & External Link */}
                        <div className="flex flex-wrap items-center gap-2 pt-1.5">
                          {tugas.namaFile && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              <FileText className="w-3.5 h-3.5 text-rose-500" />
                              <span className="font-mono truncate max-w-[200px] sm:max-w-xs">{tugas.namaFile}</span>
                              {tugas.ukuranFile && <span className="text-slate-400 text-[10px]">({tugas.ukuranFile})</span>}
                            </div>
                          )}

                          {tugas.tautanEksternal && (
                            <a
                              href={tugas.tautanEksternal}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[11px] font-semibold hover:underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Buka Tautan Tugas
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Right Side: Score Status & Action Button */}
                      <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                        {tugas.status === 'Sudah Dinilai' ? (
                          <div className="sm:text-right space-y-1">
                            <div className="inline-flex items-baseline gap-1.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
                              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold uppercase">Nilai:</span>
                              <span className="text-lg font-black text-emerald-700 dark:text-emerald-300">
                                {tugas.nilaiAngka}
                              </span>
                              <span className="text-xs font-black text-emerald-800 dark:text-emerald-200">
                                ({tugas.hurufMutu})
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block">
                              Dinilai oleh: {tugas.dosenPenilaiNama || currentDosen.nama}
                            </span>
                          </div>
                        ) : tugas.status === 'Perlu Revisi' ? (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> Perlu Revisi
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1 animate-pulse">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Penilaian
                          </span>
                        )}

                        <button
                          onClick={() => handleOpenGradeTugas(tugas)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition ${
                            tugas.status === 'Sudah Dinilai'
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'
                              : 'bg-teal-600 hover:bg-teal-700 text-white'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {tugas.status === 'Sudah Dinilai' ? 'Lihat & Edit Nilai' : 'Lihat & Beri Nilai'}
                        </button>
                      </div>
                    </div>

                    {/* Evaluator Notes & Qualitative Feedback Snippet */}
                    {tugas.catatanDosen && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs bg-slate-50/50 dark:bg-slate-800/30 p-3 rounded-xl space-y-2">
                        <div>
                          <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                            Catatan / Evaluasi Ringkasan Dosen:
                          </span>
                          <p className="text-slate-600 dark:text-slate-400 italic">
                            "{tugas.catatanDosen}"
                          </p>
                        </div>

                        {tugas.feedbackKualitatif && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-slate-200/50 dark:border-slate-700/50 text-[11px]">
                            {tugas.feedbackKualitatif.kelebihan && (
                              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300">
                                <strong className="block text-[10px] text-emerald-600 uppercase font-black">Kekuatan:</strong>
                                <span>{tugas.feedbackKualitatif.kelebihan}</span>
                              </div>
                            )}
                            {tugas.feedbackKualitatif.kelemahan && (
                              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                                <strong className="block text-[10px] text-amber-600 uppercase font-black">Perlu Perbaikan:</strong>
                                <span>{tugas.feedbackKualitatif.kelemahan}</span>
                              </div>
                            )}
                            {tugas.feedbackKualitatif.rekomendasiTindakLanjut && (
                              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300">
                                <strong className="block text-[10px] text-blue-600 uppercase font-black">Rekomendasi:</strong>
                                <span>{tugas.feedbackKualitatif.rekomendasiTindakLanjut}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Interactive Comment Section on Student Submission */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setExpandedDosenTugasCommentId(expandedDosenTugasCommentId === tugas.id ? null : tugas.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-teal-600" />
                          <span>Diskusi & Klarifikasi Mahasiswa</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-extrabold">
                            {(tugas.komentarList || []).length}
                          </span>
                        </button>
                        <span className="text-[11px] text-slate-400">
                          Umpan balik langsung & tanya jawab tugas
                        </span>
                      </div>

                      {/* Expanded Comment Thread */}
                      {expandedDosenTugasCommentId === tugas.id && (
                        <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 animate-fadeIn">
                          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                            {(tugas.komentarList || []).length === 0 ? (
                              <p className="text-[11px] text-slate-400 italic text-center py-2">
                                Belum ada komentar atau pesan klarifikasi pada tugas ini. Anda dapat memberikan catatan bimbingan atau meminta perbaikan di bawah.
                              </p>
                            ) : (
                              tugas.komentarList!.map((kom) => {
                                const isDosen = kom.penulisRole === 'dosen';
                                const isKaprodi = kom.penulisRole === 'kaprodi';
                                return (
                                  <div
                                    key={kom.id}
                                    className={`p-2.5 rounded-xl text-xs space-y-1 ${
                                      isDosen
                                        ? 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 mr-4'
                                        : isKaprodi
                                        ? 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 ml-4'
                                        : 'bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 ml-4'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between text-[10px]">
                                      <span className="font-bold flex items-center gap-1">
                                        {kom.penulisNama}
                                        <span className={`px-1.5 py-0.2 rounded font-black text-[9px] uppercase ${
                                          isDosen ? 'bg-teal-600 text-white' : isKaprodi ? 'bg-amber-500 text-slate-950' : 'bg-blue-600 text-white'
                                        }`}>
                                          {kom.penulisRole}
                                        </span>
                                      </span>
                                      <span className="text-slate-400">{kom.tanggal} • {kom.waktu}</span>
                                    </div>
                                    <p className="leading-relaxed whitespace-pre-line text-[11px]">{kom.pesan}</p>
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Dosen Input Reply */}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const txt = (dosenTaskCommentInputMap[tugas.id] || '').trim();
                              if (!txt) return;
                              tambahKomentarTugas(tugas.id, {
                                penulisId: currentDosen.id,
                                penulisNama: `${currentDosen.nama}, ${currentDosen.gelar}`,
                                penulisRole: 'dosen',
                                pesan: txt
                              });
                              setDosenTaskCommentInputMap((prev) => ({ ...prev, [tugas.id]: '' }));
                            }}
                            className="flex items-center gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60"
                          >
                            <input
                              type="text"
                              value={dosenTaskCommentInputMap[tugas.id] || ''}
                              onChange={(e) => setDosenTaskCommentInputMap({ ...dosenTaskCommentInputMap, [tugas.id]: e.target.value })}
                              placeholder="Balas klarifikasi atau berikan arahan revisi langsung kepada mahasiswa..."
                              className="flex-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="submit"
                              disabled={!((dosenTaskCommentInputMap[tugas.id] || '').trim())}
                              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Balas</span>
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Rekapitulasi Komponen Penilaian Mahasiswa Terkini */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-teal-600" />
                  Rekapitulasi Nilai Akhir & Ketercapaian Mahasiswa ({activeCourse.kode})
                </h3>
                <p className="text-xs text-slate-500">
                  Nilai akhir dihitung otomatis berdasarkan akumulasi seluruh komponen tugas, kuis, UTS, dan UAS.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() =>
                    printFormulirNilaiAkhirOfficial(
                      activeCourse,
                      mahasiswaList,
                      nilaiMahasiswaList,
                      getCoursePrimaryLecturer(activeCourse, dosenList) || currentDosen,
                      dosenList,
                      unggahanTugasList
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
                  title="Cetak Formulir Nilai Akhir Mahasiswa Standar ISO (UNIMEN/PRODI/F/05/11.14)"
                >
                  <Printer className="w-3.5 h-3.5" /> Formulir Nilai Akhir (Resmi UNIMEN)
                </button>

                <button
                  onClick={handlePrintRekapNilaiTugas}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 font-bold text-xs hover:bg-teal-100"
                >
                  <Printer className="w-3.5 h-3.5" /> Unduh Dokumen Rekap Lengkap
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold bg-slate-50 dark:bg-slate-800/50">
                    <th className="py-2.5 px-3">Mahasiswa</th>
                    <th className="py-2.5 px-3">Konsentrasi</th>
                    <th className="py-2.5 px-3 text-center">Tgs 1 ({activeCourseWeights.tugas1}%)</th>
                    <th className="py-2.5 px-3 text-center">Proyek ({activeCourseWeights.proyekT3}%)</th>
                    <th className="py-2.5 px-3 text-center">Kuis/T2 ({activeCourseWeights.tugas2}%)</th>
                    <th className="py-2.5 px-3 text-center">UTS ({activeCourseWeights.uts}%)</th>
                    <th className="py-2.5 px-3 text-center">UAS ({activeCourseWeights.uas}%)</th>
                    <th className="py-2.5 px-3 text-center bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">Nilai Akhir</th>
                    <th className="py-2.5 px-3 text-center bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">Huruf</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {mahasiswaList.map((m, idx) => {
                    const computed = getStudentNilaiForCourse(
                      activeCourse,
                      m,
                      idx,
                      nilaiMahasiswaList,
                      unggahanTugasList
                    );
                    const studentTugas = unggahanTugasList.filter(
                      (t) => t.mahasiswaId === m.id && t.mataKuliahKode === activeCourse.kode
                    );

                    const indList = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Individu' && t.nilaiAngka !== undefined);
                    const avgInd = indList.length > 0 ? (indList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / indList.length).toFixed(1) : computed.tugas1.toFixed(1);

                    const kelList = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Kelompok' && t.nilaiAngka !== undefined);
                    const avgKel = kelList.length > 0 ? (kelList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / kelList.length).toFixed(1) : computed.proyekT3.toFixed(1);

                    const kuisList = studentTugas.filter((t) => t.jenisPenilaian === 'Kuis' && t.nilaiAngka !== undefined);
                    const avgKuis = kuisList.length > 0 ? (kuisList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / kuisList.length).toFixed(1) : computed.tugas2.toFixed(1);

                    const utsItem = studentTugas.find((t) => t.jenisPenilaian === 'UTS' && t.nilaiAngka !== undefined);
                    const scoreUts = utsItem?.nilaiAngka !== undefined ? utsItem.nilaiAngka : computed.uts;

                    const uasItem = studentTugas.find((t) => t.jenisPenilaian === 'UAS' && t.nilaiAngka !== undefined);
                    const scoreUas = uasItem?.nilaiAngka !== undefined ? uasItem.nilaiAngka : computed.uas;

                    const finalScore = computed.nilaiAkhirAngka;
                    const letterGrade = computed.hurufMutu;

                    return (
                      <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3">
                          <span className="font-bold block text-slate-900 dark:text-white">{m.nama}</span>
                          <span className="font-mono text-[10px] text-slate-400">{m.nim}</span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">{m.konsentrasi}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{avgInd}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{avgKel}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{avgKuis}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{scoreUts}</td>
                        <td className="py-2.5 px-3 text-center font-mono tabular-nums">{scoreUas}</td>
                        <td className="py-2.5 px-3 text-center font-black font-mono tabular-nums text-teal-600 dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/20">
                          {finalScore.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-black bg-teal-50/50 dark:bg-teal-950/20">
                          {letterGrade}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            computed.isLulus
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                          }`}>
                            {computed.isLulus ? 'Lulus' : 'Remedial'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* KONTEN MODE REKAP & PENILAIAN PER MAHASISWA (5 ASESMEN: TGS INDIVIDU, TGS KELOMPOK, KUIS, UTS, UAS) */}
      {penilaianViewMode === 'per-mahasiswa' && (
        <div className="space-y-4 animate-fadeIn">
          {/* Ringkasan & Panduan Evaluasi 5 Asesmen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Mahasiswa Terdaftar</span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  {mahasiswaList.length} Mahasiswa
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                  Aktif Kuliah
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Kelas S2 Pendidikan Dasar OBE</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Komponen Asesmen RPS</span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-xl font-black text-teal-600 dark:text-teal-400">100% Bobot</span>
                <span className="text-[10px] font-bold text-slate-500">RPS {activeCourse.kode}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Partisipasi ({activeCourseWeights.partisipasi}%), T1 ({activeCourseWeights.tugas1}%), T2/Kuis ({activeCourseWeights.tugas2}%), Proyek ({activeCourseWeights.proyekT3}%), UTS ({activeCourseWeights.uts}%), UAS ({activeCourseWeights.uas}%)
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Status Dokumen RPS</span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-sm font-black text-slate-900 dark:text-white truncate max-w-[150px]">
                  {activeCourse.statusValidasiRps || 'Belum Diunggah'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isRpsUploadedByDosen(activeCourse) && activeCourse.statusValidasiRps === 'Tervalidasi Kaprodi'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                }`}>
                  {isRpsUploadedByDosen(activeCourse) ? 'Ada RPS' : 'Perlu RPS'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {isRpsUploadedByDosen(activeCourse) && activeCourse.rpsFile ? activeCourse.rpsFile.namaFile : 'Klik Unggah RPS di bagian atas'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Ekspor Rekapitulasi</span>
                <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">Dokumen Resmi OBE</p>
              </div>
              <button
                type="button"
                onClick={handlePrintRekapNilaiTugas}
                className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak Nilai Lengkap
              </button>
            </div>
          </div>

          {/* Tabel Matriks Penilaian 5 Komponen Tiap Mahasiswa */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-teal-600" />
                  Matriks Evaluasi & Penilaian Mandiri Dosen Per Mahasiswa ({activeCourse.kode})
                </h3>
                <p className="text-xs text-slate-500">
                  Beri skor (0-100), telaah berkas tugas, dan berikan feedback kualitatif sesuai bobot RPS {activeCourse.kode}.
                </p>
              </div>

              {/* Search Bar */}
              <div className="relative min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={mhsSearchQuery}
                  onChange={(e) => setMhsSearchQuery(e.target.value)}
                  placeholder="Cari nama, NIM, konsentrasi..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Desktop Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-bold bg-slate-50 dark:bg-slate-800/50">
                    <th className="py-3 px-3">Mahasiswa</th>
                    <th className="py-3 px-3">Konsentrasi</th>
                    <th className="py-3 px-2 text-center">Tgs Individu ({activeCourseWeights.tugas1}%)</th>
                    <th className="py-3 px-2 text-center">Tgs Kelompok ({activeCourseWeights.proyekT3}%)</th>
                    <th className="py-3 px-2 text-center">Kuis/T2 ({activeCourseWeights.tugas2}%)</th>
                    <th className="py-3 px-2 text-center">UTS ({activeCourseWeights.uts}%)</th>
                    <th className="py-3 px-2 text-center">UAS ({activeCourseWeights.uas}%)</th>
                    <th className="py-3 px-3 text-center bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">Nilai Akhir</th>
                    <th className="py-3 px-2 text-center bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300">Huruf</th>
                    <th className="py-3 px-3 text-center">Aksi Penilaian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mahasiswaList
                    .filter((m) => {
                      if (!mhsSearchQuery.trim()) return true;
                      const q = mhsSearchQuery.toLowerCase();
                      return (
                        m.nama.toLowerCase().includes(q) ||
                        m.nim.toLowerCase().includes(q) ||
                        m.konsentrasi.toLowerCase().includes(q)
                      );
                    })
                    .map((mhs, mhsIdx) => {
                      const computed = getStudentNilaiForCourse(
                        activeCourse,
                        mhs,
                        mhsIdx,
                        nilaiMahasiswaList,
                        unggahanTugasList
                      );
                      const mhsNilai = computed.sourceRecord;

                      const tgsIndObj = unggahanTugasList.find(
                        (t) => t.mataKuliahKode === activeCourse.kode && t.mahasiswaId === mhs.id && t.jenisPenilaian === 'Tugas Individu'
                      );
                      const tgsKelObj = unggahanTugasList.find(
                        (t) => t.mataKuliahKode === activeCourse.kode && t.mahasiswaId === mhs.id && t.jenisPenilaian === 'Tugas Kelompok'
                      );
                      const kuisObj = unggahanTugasList.find(
                        (t) => t.mataKuliahKode === activeCourse.kode && t.mahasiswaId === mhs.id && t.jenisPenilaian === 'Kuis'
                      );
                      const utsObj = unggahanTugasList.find(
                        (t) => t.mataKuliahKode === activeCourse.kode && t.mahasiswaId === mhs.id && t.jenisPenilaian === 'UTS'
                      );
                      const uasObj = unggahanTugasList.find(
                        (t) => t.mataKuliahKode === activeCourse.kode && t.mahasiswaId === mhs.id && t.jenisPenilaian === 'UAS'
                      );

                      const scoreInd = computed.tugas1;
                      const scoreKel = computed.proyekT3;
                      const scoreKuis = computed.tugas2;
                      const scoreUts = computed.uts;
                      const scoreUas = computed.uas;

                      const finalScore = Math.round(computed.nilaiAkhirAngka);
                      const letterGrade = computed.hurufMutu;

                      return (
                        <tr key={mhs.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200 font-bold flex items-center justify-center text-xs shrink-0">
                                {mhs.nama.charAt(0)}
                              </div>
                              <div>
                                <span className="font-bold block text-slate-900 dark:text-white leading-tight">
                                  {mhs.nama}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400">NIM: {mhs.nim}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-600 dark:text-slate-400">
                            <span className="text-[11px] block">{mhs.konsentrasi}</span>
                            <span className="text-[10px] text-slate-400">Semester {mhs.semester}</span>
                          </td>

                          {/* 1. Tugas Individu */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'Tugas Individu')}
                              className="group inline-flex flex-col items-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="Klik untuk lihat / beri nilai Tugas Individu"
                            >
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                tgsIndObj?.nilaiAngka !== undefined || mhsNilai?.tugas !== undefined
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 group-hover:bg-blue-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {scoreInd}
                              </span>
                              <span className="text-[9px] text-slate-400 group-hover:text-blue-600 mt-0.5">
                                {tgsIndObj?.status === 'Perlu Revisi' ? 'Revisi' : 'Dinilai'}
                              </span>
                            </button>
                          </td>

                          {/* 2. Tugas Kelompok */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'Tugas Kelompok')}
                              className="group inline-flex flex-col items-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="Klik untuk lihat / beri nilai Tugas Kelompok"
                            >
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                tgsKelObj?.nilaiAngka !== undefined || mhsNilai?.proyek !== undefined
                                  ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 group-hover:bg-purple-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {scoreKel}
                              </span>
                              <span className="text-[9px] text-slate-400 group-hover:text-purple-600 mt-0.5">
                                {tgsKelObj?.status === 'Perlu Revisi' ? 'Revisi' : 'Dinilai'}
                              </span>
                            </button>
                          </td>

                          {/* 3. Kuis */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'Kuis')}
                              className="group inline-flex flex-col items-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="Klik untuk lihat / beri nilai Kuis"
                            >
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                kuisObj?.nilaiAngka !== undefined || mhsNilai?.kuis !== undefined
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 group-hover:bg-amber-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {scoreKuis}
                              </span>
                              <span className="text-[9px] text-slate-400 group-hover:text-amber-600 mt-0.5">
                                {kuisObj?.status === 'Perlu Revisi' ? 'Revisi' : 'Dinilai'}
                              </span>
                            </button>
                          </td>

                          {/* 4. UTS */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'UTS')}
                              className="group inline-flex flex-col items-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="Klik untuk lihat / beri nilai UTS"
                            >
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                utsObj?.nilaiAngka !== undefined || mhsNilai?.uts !== undefined
                                  ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 group-hover:bg-rose-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {scoreUts}
                              </span>
                              <span className="text-[9px] text-slate-400 group-hover:text-rose-600 mt-0.5">
                                {utsObj?.status === 'Perlu Revisi' ? 'Revisi' : 'Dinilai'}
                              </span>
                            </button>
                          </td>

                          {/* 5. UAS */}
                          <td className="py-3 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'UAS')}
                              className="group inline-flex flex-col items-center p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="Klik untuk lihat / beri nilai UAS"
                            >
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${
                                uasObj?.nilaiAngka !== undefined || mhsNilai?.uas !== undefined
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 group-hover:bg-emerald-200'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              }`}>
                                {scoreUas}
                              </span>
                              <span className="text-[9px] text-slate-400 group-hover:text-emerald-600 mt-0.5">
                                {uasObj?.status === 'Perlu Revisi' ? 'Revisi' : 'Dinilai'}
                              </span>
                            </button>
                          </td>

                          {/* Nilai Akhir & Huruf */}
                          <td className="py-3 px-3 text-center font-black text-teal-600 dark:text-teal-400 bg-teal-50/40 dark:bg-teal-950/20">
                            {finalScore}
                          </td>
                          <td className="py-3 px-2 text-center font-black bg-teal-50/40 dark:bg-teal-950/20">
                            <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 font-bold">
                              {letterGrade}
                            </span>
                          </td>

                          {/* Aksi Penilaian */}
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleOpenMhs5GradeModal(mhs, 'Tugas Individu')}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition"
                              title="Buka form penilaian 5 komponen untuk mahasiswa ini"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Nilai / Evaluasi</span>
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
      )}

      {/* KONTEN MODE FEED & LOG AKTIVITAS DOKUMEN TUGAS */}
      {penilaianViewMode === 'feed-aktivitas' && (
        <div className="space-y-4 animate-fadeIn">
          <ActivityFeedDokumenTugas
            role="dosen"
            currentDosenId={currentDosen.id}
            selectedCourseKode={selectedCourseKode}
            onNavigateToCourse={(kode) => {
              setSelectedCourseKode(kode);
              setPenilaianViewMode('dokumen-tugas');
            }}
          />
        </div>
      )}

      {/* KONTEN MODE INDIKATOR PERTEMUAN RPS & ANALISIS AI GEMINI */}
      {penilaianViewMode === 'rps-indikator' && (
        <div className="space-y-4 animate-fadeIn">
          <RpsAiIndicatorPanel
            course={activeCourse}
            canEdit={true}
            onOpenUploadRpsModal={() => setIsRpsModalOpen(true)}
          />
        </div>
      )}

      {/* Tutup Konten Subtab Penilaian MK */}
    </div>
  )}

      {/* 4. PENILAIAN TUGAS AKHIR YANG DITUGASKAN OLEH KAPRODI */}
      {dosenSubTab === 'penilaian-ta' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-teal-600" />
                Penilaian Tugas Akhir yang Ditugaskan oleh Kaprodi
              </h2>
              <p className="text-xs text-slate-500">
                Penilaian dewan penguji/pembimbing untuk Seminar Proposal, Seminar Hasil, Ujian Tutup, dan Diseminasi Publikasi.
              </p>
            </div>

            {/* Filter Stage Buttons */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setTaFilterStage('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  taFilterStage === 'all' ? 'bg-teal-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setTaFilterStage('sempro')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  taFilterStage === 'sempro' ? 'bg-teal-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Sempro
              </button>
              <button
                onClick={() => setTaFilterStage('semhas')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  taFilterStage === 'semhas' ? 'bg-teal-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Semhas
              </button>
              <button
                onClick={() => setTaFilterStage('tutup')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  taFilterStage === 'tutup' ? 'bg-teal-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Ujian Tutup
              </button>
              <button
                onClick={() => setTaFilterStage('diseminasi')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  taFilterStage === 'diseminasi' ? 'bg-teal-600 text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Diseminasi
              </button>
            </div>
          </div>

          {/* List of Thesis Assignments */}
          {taFilterStage !== 'diseminasi' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Jalur Tesis (Seminar Proposal / Hasil / Ujian Tutup):
              </h3>
              {myTesisRoles.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  Tidak ada penugasan dewan penguji/pembimbing tesis untuk profil dosen ini.
                </div>
              ) : (
                myTesisRoles.map((t) => {
                  const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
                  const isPembimbing = t.pembimbing1Id === currentDosen.id || t.pembimbing2Id === currentDosen.id;
                  const isPenguji = t.penguji1Id === currentDosen.id || t.penguji2Id === currentDosen.id;

                  return (
                    <div
                      key={t.id}
                      className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                              {mhs?.nama}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">({mhs?.nim})</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                              Peran Anda: {isPembimbing ? 'Dosen Pembimbing' : ''} {isPenguji ? 'Dewan Penguji' : ''}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 italic">
                            "{t.judulTesis}"
                          </p>
                        </div>

                        <div className="text-right text-xs">
                          <span className="text-slate-400 block text-[10px]">Nilai Akhir Tesis:</span>
                          <span className="text-lg font-black text-teal-600">
                            {t.tahapUjianTutup.nilaiAkhirTesis || t.tahapSemhas.nilaiAkhirSemhas || t.tahapSempro.nilaiAkhirSempro || 'Belum Dinilai'}
                          </span>
                        </div>
                      </div>

                      {/* Stage status & actions */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-3 text-slate-500">
                          <span>Sempro: <strong className="text-slate-800 dark:text-slate-200">{t.tahapSempro.status}</strong> ({t.tahapSempro.nilaiAkhirSempro || '-'})</span>
                          <span>Semhas: <strong className="text-slate-800 dark:text-slate-200">{t.tahapSemhas.status}</strong> ({t.tahapSemhas.nilaiAkhirSemhas || '-'})</span>
                          <span>Ujian Tutup: <strong className="text-slate-800 dark:text-slate-200">{t.tahapUjianTutup.status}</strong> ({t.tahapUjianTutup.nilaiAkhirTesis || '-'})</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* Sempro Action */}
                          {(taFilterStage === 'all' || taFilterStage === 'sempro') && (
                            <div className="inline-flex rounded-lg shadow-sm">
                              <button
                                onClick={() => handleOpenScoreTesis(t.id, 'sempro')}
                                className="px-2.5 py-1 rounded-l-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-[11px] font-bold"
                              >
                                Nilai Sempro
                              </button>
                              {mhs && (
                                <button
                                  onClick={() => printBeritaAcaraPenilaianTA(t, 'sempro', mhs, dosenList)}
                                  className="px-2 py-1 rounded-r-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-300 text-[10px]"
                                  title="Cetak Berita Acara Sempro"
                                >
                                  <Printer className="w-3 h-3 text-teal-600" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Semhas Action */}
                          {(taFilterStage === 'all' || taFilterStage === 'semhas') && (
                            <div className="inline-flex rounded-lg shadow-sm">
                              <button
                                onClick={() => handleOpenScoreTesis(t.id, 'semhas')}
                                className="px-2.5 py-1 rounded-l-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-[11px] font-bold"
                              >
                                Nilai Semhas
                              </button>
                              {mhs && (
                                <button
                                  onClick={() => printBeritaAcaraPenilaianTA(t, 'semhas', mhs, dosenList)}
                                  className="px-2 py-1 rounded-r-lg bg-blue-100 dark:bg-blue-900 hover:bg-blue-200 text-blue-700 text-[10px]"
                                  title="Cetak Berita Acara Semhas"
                                >
                                  <Printer className="w-3 h-3 text-blue-600" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Ujian Tutup Action */}
                          {(taFilterStage === 'all' || taFilterStage === 'tutup') && (
                            <div className="inline-flex rounded-lg shadow-sm">
                              <button
                                onClick={() => handleOpenScoreTesis(t.id, 'tutup')}
                                className="px-2.5 py-1 rounded-l-lg bg-teal-600 text-white hover:bg-teal-700 text-[11px] font-bold shadow"
                              >
                                Nilai Ujian Tutup
                              </button>
                              {mhs && (
                                <button
                                  onClick={() => printBeritaAcaraPenilaianTA(t, 'tutup', mhs, dosenList)}
                                  className="px-2 py-1 rounded-r-lg bg-teal-700 text-white hover:bg-teal-800 text-[10px]"
                                  title="Cetak Berita Acara Ujian Tutup"
                                >
                                  <Printer className="w-3 h-3 text-white" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* List of Recognition / Dissemination Assignments */}
          {(taFilterStage === 'all' || taFilterStage === 'diseminasi') && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Jalur Rekognisi Artikel Ilmiah (Diseminasi Publikasi):
              </h3>
              {myRekognisiRoles.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                  Tidak ada penugasan reviewer / pembimbing diseminasi publikasi untuk dosen ini.
                </div>
              ) : (
                myRekognisiRoles.map((r) => {
                  const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
                  return (
                    <div
                      key={r.id}
                      className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50 shadow-sm space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                              {mhs?.nama}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">({mhs?.nim})</span>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                              Jalur Rekognisi • {r.indeksJurnal}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 font-semibold">
                            "{r.judulArtikel}"
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Jurnal: {r.namaJurnal} • LoA: {r.nomorLoA}
                          </p>
                        </div>

                        <div className="text-right text-xs">
                          <span className="text-slate-400 block text-[10px]">Ekuivalensi Tesis:</span>
                          <span className="text-lg font-black text-amber-600">
                            {r.nilaiEkuivalensiTesis} ({r.hurufMutuEkuivalensi})
                          </span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Status Diseminasi: <strong className="text-amber-700 dark:text-amber-400">{r.statusDiseminasi}</strong>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleOpenScoreRekognisi(r.id)}
                            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow transition"
                          >
                            Beri Nilai Diseminasi
                          </button>
                          {mhs && (
                            <button
                              onClick={() => printBeritaAcaraPenilaianTA(r, 'diseminasi', mhs, dosenList)}
                              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1"
                              title="Cetak Berita Acara Diseminasi"
                            >
                              <Printer className="w-3.5 h-3.5 text-amber-600" />
                              <span>Cetak / PDF</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. PENASIHAT AKADEMIK (PA) & PERKEMBANGAN MAHASISWA */}
      {dosenSubTab === 'penasihat-akademik' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-cyan-900 via-teal-900 to-slate-900 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-56 h-56 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-cyan-500/30 text-cyan-200 text-xs font-black border border-cyan-400/40 flex items-center gap-1.5 shadow-sm">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-300" /> Penugasan Otomatis Penasihat Akademik (PA)
                  </span>
                  <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-200 text-xs font-bold border border-teal-400/30">
                    Prodi Magister (S2) Pendidikan Dasar
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Pendampingan Mahasiswa & Monitoring Perkembangan Studi
                </h2>
                <p className="text-xs sm:text-sm text-cyan-100/90 max-w-2xl leading-relaxed">
                  Sebagai Dosen Penasihat Akademik, Anda mendampingi <strong>{myAdvisees.length} mahasiswa</strong> dalam pengisian KRS, evaluasi capaian IPS/IPK, riset tesis/rekognisi publikasi, hingga kesiapan yudisium tepat waktu.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/15">
                  <span className="text-[10px] text-cyan-200 uppercase font-bold block">
                    Menunggu Verifikasi
                  </span>
                  <span className="text-base font-black text-white flex items-center gap-1.5">
                    {pendingBimbinganCount > 0 ? (
                      <span className="text-amber-300 animate-pulse">● {pendingBimbinganCount} Pengajuan Baru</span>
                    ) : (
                      <span className="text-emerald-300">✓ Semua Terverifikasi</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                Mahasiswa Bimbingan
              </span>
              <div className="text-2xl sm:text-3xl font-black text-cyan-700 dark:text-cyan-400">
                {myAdvisees.length}
                <span className="text-xs font-normal text-slate-400 ml-1">Orang</span>
              </div>
              <span className="text-[10px] text-slate-500 block">
                Terhubung otomatis di bawah bimbingan Anda
              </span>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                Pengajuan Perlu Review
              </span>
              <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                {pendingBimbinganCount}
                <span className="text-xs font-normal text-slate-400 ml-1">Sesi</span>
              </div>
              <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold block">
                {pendingBimbinganCount > 0 ? 'Menunggu tanggapan dosen PA' : 'Semua bimbingan telah ditinjau'}
              </span>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                Rata-rata IPK Binaan
              </span>
              <div className="text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400">
                3.86
                <span className="text-xs font-normal text-slate-400 ml-1">/ 4.00</span>
              </div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                Predikat Sangat Memuaskan & Cumlaude
              </span>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                Riwayat Sesi Konsultasi
              </span>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {myBimbinganAdvisees.length}
                <span className="text-xs font-normal text-slate-400 ml-1">Sesi</span>
              </div>
              <span className="text-[10px] text-slate-500 block">
                Tercatat pada kartu bimbingan akademik
              </span>
            </div>
          </div>

          {/* Bagian 1: Daftar Mahasiswa Bimbingan & Monitoring Perkembangan */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  Daftar Mahasiswa Asuhan Penasihat Akademik (PA)
                </h3>
                <p className="text-xs text-slate-500">
                  Pantau rekam jejak capaian SKS, IPK, konsentrasi, dan tahapan milestone studi setiap mahasiswa.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Cari nama / NIM bimbingan..."
                    value={adviseeSearch}
                    onChange={(e) => setAdviseeSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-52 sm:w-60"
                  />
                </div>
              </div>
            </div>

            {myAdvisees.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                <BookmarkCheck className="w-10 h-10 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                  Belum Ada Mahasiswa Bimbingan Ditugaskan
                </h4>
                <p className="text-xs text-slate-500">
                  Program studi akan menugaskan mahasiswa bimbingan PA secara otomatis ke akun Anda.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myAdvisees
                  .filter((m) =>
                    !adviseeSearch ||
                    m.nama.toLowerCase().includes(adviseeSearch.toLowerCase()) ||
                    m.nim.includes(adviseeSearch)
                  )
                  .map((mhs) => {
                    const perk = (perkembanganAkademikList || []).find((p) => p.mahasiswaId === mhs.id) || {
                      mahasiswaId: mhs.id,
                      ipkKumulatif: 3.88,
                      totalSksLulus: mhs.semester >= 4 ? 30 : mhs.semester === 3 ? 24 : mhs.semester === 2 ? 13 : 0,
                      targetTotalSks: 36,
                      persentaseSelesai: mhs.semester >= 4 ? 83.3 : mhs.semester === 3 ? 66.7 : mhs.semester === 2 ? 36.1 : 0,
                      statusStudi: 'Cumlaude',
                      milestones: [],
                      catatanEvaluasiPa: 'Progres studi sangat baik.',
                      rekomendasiSksSemesterDepan: 6,
                    };
                    const mhsBimbinganCount = myBimbinganAdvisees.filter((b) => b.mahasiswaId === mhs.id).length;
                    const mhsPendingCount = myBimbinganAdvisees.filter(
                      (b) => b.mahasiswaId === mhs.id && b.status === 'Diajukan'
                    ).length;

                    return (
                      <div
                        key={mhs.id}
                        className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3.5 hover:border-cyan-400/50 transition flex flex-col justify-between"
                      >
                        <div>
                          {/* Header Mahasiswa */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-500 text-white flex items-center justify-center font-black text-sm shadow">
                                {mhs.nama.charAt(0)}
                              </div>
                              <div>
                                <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white line-clamp-1">
                                  {mhs.nama}
                                </h4>
                                <span className="text-[11px] text-slate-500 font-mono">
                                  NIM: {mhs.nim}
                                </span>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300">
                              Smt {mhs.semester}
                            </span>
                          </div>

                          {/* Detail Konsentrasi & Angkatan */}
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                              Angkatan {mhs.angkatan}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-bold">
                              {mhs.konsentrasi}
                            </span>
                          </div>

                          {/* Progress Metrics */}
                          <div className="mt-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500 font-semibold">IPK Kumulatif:</span>
                              <span className="font-black text-cyan-600 dark:text-cyan-400">
                                {perk.ipkKumulatif.toFixed(2)} ({perk.statusStudi})
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500 font-semibold">SKS Tuntas:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {perk.totalSksLulus} / {perk.targetTotalSks} SKS
                              </span>
                            </div>

                            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5">
                              <div
                                className="bg-cyan-500 h-1.5 rounded-full"
                                style={{ width: `${Math.min(perk.persentaseSelesai, 100)}%` }}
                              />
                            </div>

                            <div className="flex items-center justify-between text-[11px] pt-1">
                              <span className="text-slate-500">Sesi Bimbingan:</span>
                              <span className="font-bold text-teal-600 dark:text-teal-400">
                                {mhsBimbinganCount} Sesi {mhsPendingCount > 0 && `(${mhsPendingCount} pending)`}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setSelectedAdviseeId(mhs.id === selectedAdviseeId ? 'all' : mhs.id)}
                            className={`flex-1 py-2 rounded-xl text-xs font-bold transition text-center cursor-pointer ${
                              selectedAdviseeId === mhs.id
                                ? 'bg-cyan-700 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                            }`}
                          >
                            {selectedAdviseeId === mhs.id ? 'Tampilkan Semua' : 'Filter Konsultasi'}
                          </button>

                          <button
                            type="button"
                            title="Cetak Kartu Bimbingan Mahasiswa Ini"
                            onClick={() => handlePrintKartuAdvisee(mhs)}
                            className="p-2 rounded-xl bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-700 dark:text-teal-300 transition cursor-pointer"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>

          {/* Bagian 2: Pengajuan & Riwayat Konsultasi Bimbingan Akademik */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  Pengajuan & Riwayat Konsultasi Bimbingan Mahasiswa
                </h3>
                <p className="text-xs text-slate-500">
                  Verifikasi, berikan catatan arahan, dan tentukan rekomendasi beban SKS untuk mahasiswa asuhan Anda.
                </p>
              </div>

              {/* Advisee Filter Dropdown */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedAdviseeId}
                  onChange={(e) => setSelectedAdviseeId(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">Semua Mahasiswa Binaan</option>
                  {myAdvisees.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama} (NIM: {m.nim})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* List Sesi Konsultasi */}
            {myBimbinganAdvisees.filter(
              (b) => selectedAdviseeId === 'all' || b.mahasiswaId === selectedAdviseeId
            ).length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
                <BookmarkCheck className="w-10 h-10 text-slate-400 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                  Belum Ada Sesi Konsultasi Masuk
                </h4>
                <p className="text-xs text-slate-500">
                  Saat mahasiswa bimbingan mengajukan sesi bimbingan akademik, data akan muncul di sini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {myBimbinganAdvisees
                  .filter((b) => selectedAdviseeId === 'all' || b.mahasiswaId === selectedAdviseeId)
                  .map((item) => {
                    const student = mahasiswaList.find((m) => m.id === item.mahasiswaId);

                    return (
                      <div
                        key={item.id}
                        className={`p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border shadow-sm space-y-4 transition ${
                          item.status === 'Diajukan'
                            ? 'border-amber-300 dark:border-amber-700/60 ring-2 ring-amber-400/20'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {/* Header Item */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-xs text-slate-900 dark:text-white">
                              {student?.nama || 'Mahasiswa'}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              ({student?.nim || '-'})
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold">
                              Semester {item.semester}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 text-[11px] font-bold">
                              {item.kategori}
                            </span>
                            <span className="text-[11px] text-slate-500 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {item.tanggalKonsultasi} {item.waktuKonsultasi && `• ${item.waktuKonsultasi}`}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                              Metode: {item.metode}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 ${
                                item.status === 'Disetujui Dosen PA'
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                                  : item.status === 'Perlu Bimbingan Lanjutan'
                                  ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                                  : item.status === 'Selesai'
                                  ? 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                                  : 'bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-700 animate-pulse'
                              }`}
                            >
                              {item.status === 'Disetujui Dosen PA' && <CheckCircle className="w-3.5 h-3.5" />}
                              {item.status === 'Diajukan' && <Clock className="w-3.5 h-3.5" />}
                              {item.status}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleOpenVerifyModal(item)}
                              className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold shadow transition flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{item.catatanDosenPa ? 'Edit Verifikasi' : 'Verifikasi / Masukan'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Topik & Catatan Mahasiswa */}
                        <div className="space-y-2">
                          <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                            {item.topik}
                          </h4>
                          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                            <span className="font-bold text-slate-500 dark:text-slate-400 block text-[11px]">
                              Catatan Pengajuan Mahasiswa:
                            </span>
                            <p className="leading-relaxed">{item.catatanMahasiswa}</p>
                            {item.targetTindakLanjut && (
                              <div className="pt-2 border-t border-slate-200/50 dark:border-slate-700/50 text-[11px]">
                                <strong className="text-cyan-700 dark:text-cyan-400">Target Tindak Lanjut:</strong>{' '}
                                {item.targetTindakLanjut}
                              </div>
                            )}
                            {item.dokumenLampiran && (
                              <div className="pt-1 text-[11px] flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold">
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>Lampiran / Dokumen: {item.dokumenLampiran}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Feedback Dosen PA Jika Ada */}
                        {item.catatanDosenPa && (
                          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                Catatan & Arahan Anda (Dosen PA):
                              </span>
                              {item.tanggalVerifikasi && (
                                <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                                  Diverifikasi: {item.tanggalVerifikasi}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-emerald-900 dark:text-emerald-200 italic pl-5 leading-relaxed">
                              "{item.catatanDosenPa}"
                            </p>
                            {item.rekomendasiSksBerikutnya !== undefined && item.rekomendasiSksBerikutnya > 0 && (
                              <div className="pl-5 pt-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                                Rekomendasi Beban SKS Semester Depan: <strong>{item.rekomendasiSksBerikutnya} SKS</strong>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 6. LOGBOOK BIMBINGAN TESIS (REVIEW PROGRES MINGGUAN & DRAFT BAB) */}
      {dosenSubTab === 'logbook-tesis' && (
        <div className="space-y-6">
          {/* Header Banner Logbook Dosen */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-xl border border-teal-800/40">
            <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <FileSignature className="w-3.5 h-3.5" /> Dosen Pembimbing Tesis
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                    {myTesisAdvisees.length} Mahasiswa Bimbingan
                  </span>
                  {pendingLogbookCount > 0 && (
                    <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold animate-pulse">
                      {pendingLogbookCount} Perlu Ditinjau Segera
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Monitoring & Review Logbook Bimbingan Tesis
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Evaluasi pencatatan progres mingguan, telaah draft bab yang diunggah mahasiswa bimbingan, berikan catatan revisi, paraf digital, dan tanggapan interaktif pada kolom diskusi bimbingan.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md min-w-[260px] space-y-1.5">
                <span className="text-[10px] font-black uppercase text-teal-300 tracking-wider block">
                  Dosen Pembimbing Aktif:
                </span>
                <div className="text-xs font-extrabold text-white">
                  {currentDosen.nama}, {currentDosen.gelar}
                </div>
                <div className="text-[11px] text-slate-300 font-mono">
                  NIDN: {currentDosen.nidn}
                </div>
              </div>
            </div>
          </div>

          {/* KPI Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400">
                <FileSignature className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Total Logbook</span>
                <div className="text-lg font-black text-slate-900 dark:text-white">
                  {allDosenLogbookList.length} <span className="text-xs font-normal text-slate-500">Entri</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Menunggu Review</span>
                <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                  {pendingLogbookCount} <span className="text-xs font-normal text-slate-500">Laporan</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Disetujui Pembimbing</span>
                <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                  {allDosenLogbookList.filter((l) => l.statusReview === 'Disetujui Pembimbing' || l.statusReview === 'Selesai & Lanjut Bab Berikutnya').length} <span className="text-xs font-normal text-slate-500">Entri</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Mahasiswa Bimbingan</span>
                <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                  {myTesisAdvisees.length} <span className="text-xs font-normal text-slate-500">Orang</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filter & Selector Bar */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookmarkCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  Daftar Laporan Progres Mingguan Mahasiswa Bimbingan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Klik "Beri Review & Feedback" untuk memvalidasi draft bab dan memberikan arahan perbaikan berkala.
                </p>
              </div>

              {selectedLogbookMhsId !== 'all' && (
                <button
                  type="button"
                  onClick={() => handlePrintStudentLogbook(selectedLogbookMhsId)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <Printer className="w-4 h-4 text-teal-600" /> Cetak Kartu Logbook Mahasiswa (.PDF)
                </button>
              )}
            </div>

            {/* Filter Controls */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                <Filter className="w-3.5 h-3.5" /> Filter Data:
              </div>

              {/* Mahasiswa Filter */}
              <select
                value={selectedLogbookMhsId}
                onChange={(e) => setSelectedLogbookMhsId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <option value="all">Semua Mahasiswa Bimbingan ({myTesisAdvisees.length})</option>
                {myTesisAdvisees.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} ({m.nim})
                  </option>
                ))}
              </select>

              {/* Bab Target Filter */}
              <select
                value={selectedLogbookBabFilter}
                onChange={(e) => setSelectedLogbookBabFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <option value="all">Semua Bab Target</option>
                <option value="Bab I: Pendahuluan & Latar Belakang">Bab I: Pendahuluan</option>
                <option value="Bab II: Kajian Pustaka & Kerangka Teori">Bab II: Kajian Pustaka</option>
                <option value="Bab III: Metode Penelitian & Instrumen">Bab III: Metodologi</option>
                <option value="Bab IV: Hasil Penelitian & Analisis Data">Bab IV: Hasil Penelitian</option>
                <option value="Bab V: Pembahasan & Temuan Riset">Bab V: Pembahasan</option>
                <option value="Bab VI: Penutup, Simpulan & Rekomendasi">Bab VI: Simpulan</option>
                <option value="Manuskrip Jurnal / Artikel Publikasi">Manuskrip Jurnal</option>
                <option value="Full Draft Tesis Lengkap">Full Draft Tesis</option>
              </select>

              {/* Status Review Filter */}
              <select
                value={selectedLogbookStatusFilter}
                onChange={(e) => setSelectedLogbookStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <option value="all">Semua Status Review</option>
                <option value="Menunggu Review">Menunggu Review ({allDosenLogbookList.filter((l) => l.statusReview === 'Menunggu Review').length})</option>
                <option value="Disetujui Pembimbing">Disetujui Pembimbing</option>
                <option value="Revisi Diperlukan">Revisi Diperlukan</option>
                <option value="Sedang Direview">Sedang Direview</option>
                <option value="Selesai & Lanjut Bab Berikutnya">Selesai & Lanjut Bab</option>
              </select>

              {(selectedLogbookMhsId !== 'all' || selectedLogbookBabFilter !== 'all' || selectedLogbookStatusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLogbookMhsId('all');
                    setSelectedLogbookBabFilter('all');
                    setSelectedLogbookStatusFilter('all');
                  }}
                  className="text-xs text-rose-500 hover:text-rose-600 font-bold underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {/* List of Entries */}
          <div className="space-y-4">
            {filteredDosenLogbookList.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="w-16 h-16 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 mx-auto flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <h4 className="text-base font-extrabold text-slate-800 dark:text-white">
                  Tidak Ada Entri Logbook Sesuai Filter
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Belum ada catatan asistensi mingguan atau tidak ada data yang cocok dengan kriteria filter saat ini.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredDosenLogbookList.map((entry) => {
                  const mhs = mahasiswaList.find((m) => m.id === entry.mahasiswaId);
                  const mhsTesis = tesisList.find((t) => t.mahasiswaId === entry.mahasiswaId);

                  return (
                    <div
                      key={entry.id}
                      className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition space-y-5"
                    >
                      {/* Top Row: Mahasiswa Info + Week Badge + Status */}
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center font-black text-sm flex-shrink-0">
                            M{entry.mingguKe}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                {mhs?.nama || 'Mahasiswa'}
                              </h4>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px] font-bold">
                                NIM: {mhs?.nim || '-'}
                              </span>
                              <span className="text-[11px] text-teal-700 dark:text-teal-400 font-bold">
                                Sem {entry.semester}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 italic mt-0.5 line-clamp-1 max-w-xl" title={mhsTesis?.judulTesis}>
                              Judul: "{mhsTesis?.judulTesis || 'Pengembangan Kurikulum Magister PAI'}"
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-extrabold border border-slate-200 dark:border-slate-700">
                            {entry.babTarget}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                            <Calendar className="w-3.5 h-3.5" /> {entry.tanggal}
                          </span>

                          {/* Status Review Badge */}
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-extrabold flex items-center gap-1.5 ${
                              entry.statusReview === 'Disetujui Pembimbing'
                                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
                                : entry.statusReview === 'Selesai & Lanjut Bab Berikutnya'
                                ? 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700'
                                : entry.statusReview === 'Revisi Diperlukan'
                                ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-700'
                                : entry.statusReview === 'Sedang Direview'
                                ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
                                : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            {entry.statusReview === 'Disetujui Pembimbing' || entry.statusReview === 'Selesai & Lanjut Bab Berikutnya' ? (
                              <CheckCircle className="w-3.5 h-3.5" />
                            ) : entry.statusReview === 'Revisi Diperlukan' ? (
                              <AlertCircle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            {entry.statusReview}
                          </span>
                        </div>
                      </div>

                      {/* Progress Capaian Bab */}
                      <div>
                        <div className="flex items-center justify-between text-xs font-bold mb-1">
                          <span className="text-slate-600 dark:text-slate-400">
                            Estimasi Capaian Bab oleh Mahasiswa:
                          </span>
                          <span className="text-teal-600 dark:text-teal-400 font-mono">
                            {entry.progresPersen}% Selesai
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              entry.progresPersen >= 100
                                ? 'bg-emerald-500'
                                : entry.progresPersen >= 70
                                ? 'bg-teal-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, entry.progresPersen))}%` }}
                          />
                        </div>
                      </div>

                      {/* Content 3-col: Kegiatan, Kendala, Rencana Depan */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <CheckSquare className="w-3.5 h-3.5 text-teal-600" /> Progres Kegiatan Mahasiswa
                          </span>
                          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                            {entry.kegiatanDilakukan}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Kendala / Pertanyaan Riset
                          </span>
                          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed italic">
                            {entry.kendalaDihadapi || 'Tidak ada kendala spesifik yang dilaporkan.'}
                          </p>
                        </div>

                        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" /> Rencana Kerja Minggu Depan
                          </span>
                          <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                            {entry.rencanaMingguDepan}
                          </p>
                        </div>
                      </div>

                      {/* Unggahan Draft Bab (Berkas Dokumen) */}
                      {entry.namaDraftFile && (
                        <div className="p-3.5 rounded-2xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-xl bg-teal-600 text-white shadow-sm flex-shrink-0">
                              <FileText className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-teal-950 dark:text-teal-200">
                                  {entry.namaDraftFile}
                                </span>
                                {entry.versiDraft && (
                                  <span className="px-2 py-0.5 rounded-md bg-teal-200 dark:bg-teal-800 text-teal-900 dark:text-teal-100 text-[10px] font-mono font-bold">
                                    {entry.versiDraft}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                Ukuran: {entry.ukuranFile || '2.4 MB'} • Diunggah mahasiswa saat pelaporan
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                showToast({
                                  title: 'Mengunduh Draft Bab Mahasiswa',
                                  message: `Menyiapkan berkas ${entry.namaDraftFile}...`,
                                  variant: 'info',
                                  category: 'tugas-akhir',
                                });
                              }}
                              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                            >
                              <Download className="w-3.5 h-3.5" /> Unduh Draft Dokumen
                            </button>
                            {entry.urlDraftFile && (
                              <a
                                href={entry.urlDraftFile}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                              >
                                <ExternalLink className="w-3.5 h-3.5" /> Buka Google Docs
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Existing Review Box */}
                      {entry.feedbackDosen && (
                        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-black text-emerald-950 dark:text-emerald-200 flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                              Feedback Resmi Pembimbing ({entry.dosenReviewerNama || currentDosen.nama})
                            </span>
                            {entry.tanggalReview && (
                              <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-mono">
                                Tanggal Telaah: {entry.tanggalReview}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-emerald-900 dark:text-emerald-200 italic pl-6 leading-relaxed">
                            "{entry.feedbackDosen}"
                          </p>

                          {entry.catatanRevisi && (
                            <div className="pl-6 pt-1 text-xs text-rose-700 dark:text-rose-300 font-medium">
                              <strong>Catatan Revisi:</strong> {entry.catatanRevisi}
                            </div>
                          )}

                          {entry.rekomendasiTindakLanjut && (
                            <div className="pl-6 pt-1 text-xs text-teal-700 dark:text-teal-300 font-medium">
                              <strong>Rekomendasi Tindak Lanjut:</strong> {entry.rekomendasiTindakLanjut}
                            </div>
                          )}

                          {entry.parafDigital && (
                            <div className="pl-6 pt-2">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-200/80 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 inline-flex items-center gap-1.5">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                                Tervalidasi & Diparaf Digital oleh {entry.dosenReviewerNama || currentDosen.nama}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action Row: Review Button & Print */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenReviewModal(entry)}
                            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer"
                          >
                            <FileSignature className="w-4 h-4" />
                            {entry.feedbackDosen ? 'Perbarui Feedback / Telaah Ulang' : 'Beri Review & Feedback Pembimbing'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handlePrintStudentLogbook(entry.mahasiswaId)}
                            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5 text-slate-400" /> Cetak Logbook
                          </button>
                        </div>

                        {/* Interactive Discussion Toggle */}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLogbookThreadId(
                              expandedLogbookThreadId === entry.id ? null : entry.id
                            )
                          }
                          className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:text-teal-700 flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Diskusi Interaktif ({(entry.komentarList || []).length} komentar)
                          <span className="text-[10px] text-slate-400">
                            {expandedLogbookThreadId === entry.id ? '▲ Tutup' : '▼ Lihat Diskusi'}
                          </span>
                        </button>
                      </div>

                      {/* Expandable Discussion & Comments Thread */}
                      {expandedLogbookThreadId === entry.id && (
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                          <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                            Thread Diskusi Bimbingan Tesis (Mahasiswa & Pembimbing)
                          </span>

                          {(entry.komentarList || []).length === 0 ? (
                            <p className="text-xs text-slate-400 italic">
                              Belum ada tanggapan komentar pada entri minggu ini. Tuliskan arahan atau jawaban di bawah ini.
                            </p>
                          ) : (
                            <div className="space-y-2.5 max-h-60 overflow-y-auto">
                              {(entry.komentarList || []).map((kom) => (
                                <div
                                  key={kom.id}
                                  className={`p-3 rounded-2xl text-xs space-y-1 ${
                                    kom.penulisRole === 'dosen'
                                      ? 'bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 mr-6'
                                      : 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 ml-6'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                          kom.penulisRole === 'dosen'
                                            ? 'bg-teal-200 dark:bg-teal-800 text-teal-900 dark:text-teal-100'
                                            : 'bg-indigo-200 dark:bg-indigo-800 text-indigo-900 dark:text-indigo-100'
                                        }`}
                                      >
                                        {kom.penulisRole === 'dosen' ? 'Dosen Pembimbing' : 'Mahasiswa'}
                                      </span>
                                      <span className="font-bold text-slate-900 dark:text-white">
                                        {kom.penulisNama}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {kom.tanggal} • {kom.waktu}
                                    </span>
                                  </div>
                                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed pt-0.5">
                                    {kom.pesan}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Reply Input by Lecturer */}
                          <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                            <input
                              type="text"
                              placeholder="Ketik tanggapan / instruksi bimbingan ke mahasiswa..."
                              value={dosenReplyMap[entry.id] || ''}
                              onChange={(e) =>
                                setDosenReplyMap((prev) => ({
                                  ...prev,
                                  [entry.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleDosenKirimKomentar(entry.id);
                                }
                              }}
                              className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleDosenKirimKomentar(entry.id)}
                              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" /> Kirim Jawaban
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. VISUALISASI DATA CAPAIAN CPMK (RECHARTS) - TREN PER SEMESTER & KOMPARASI MK */}
      {dosenSubTab === 'grafik-cpmk' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Sub Navigation Switch between Trend Semester vs Komparasi MK */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCpmkAnalyticsMode('trend-semester')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  cpmkAnalyticsMode === 'trend-semester'
                    ? 'bg-teal-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <TrendingUp className="w-4 h-4 text-teal-300" />
                <span>1. Tren Capaian CPMK Tiap Semester</span>
              </button>
              <button
                onClick={() => setCpmkAnalyticsMode('komparasi-mk')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  cpmkAnalyticsMode === 'komparasi-mk'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                <BarChart2 className="w-4 h-4 text-emerald-300" />
                <span>2. Komparasi Rata-Rata Antar Mata Kuliah</span>
              </button>
            </div>
            <div className="text-[11px] text-slate-500 font-medium px-2">
              Visualisasi Interaktif Recharts • Kurikulum OBE S2 Pendas
            </div>
          </div>

          {cpmkAnalyticsMode === 'trend-semester' ? (
            <DosenCpmkSemesterTrendChart
              currentDosenId={currentDosen.id}
              onSelectCourse={(kode) => {
                setSelectedCourseKode(kode);
                setDosenSubTab('penilaian-mk');
                setPenilaianViewMode('per-mahasiswa');
              }}
            />
          ) : (
            <CpmkBarChartComparison
              currentDosenId={currentDosen.id}
              onSelectCourse={(kode) => {
                setSelectedCourseKode(kode);
                setDosenSubTab('penilaian-mk');
                setPenilaianViewMode('per-mahasiswa');
              }}
              onSwitchToTrend={() => setCpmkAnalyticsMode('trend-semester')}
            />
          )}
        </div>
      )}

      {/* 8. PENELITIAN, PKM, PUBLIKASI, HKI & PATEN SEDERHANA (TERSINKRON AKREDITASI) */}
      {dosenSubTab === 'penelitian-pkm-hki' && <DosenPenelitianPkmHkiDashboard />}

      {/* 9. JURNAL AKADEMIK (DRAFT TESIS MAHASISWA BIMBINGAN & ARTIKEL DOSEN DENGAN KONTROL VERSI) */}
      {dosenSubTab === 'jurnal-akademik' && <JurnalAkademikModule role="dosen" />}

      {/* 10. SURVEI VISI KEILMUAN PRODI & PELAYANAN AKADEMIK (DOSEN) */}
      {dosenSubTab === 'survei-mutu-dosen' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDosenSurveyInstrument('visi')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                dosenSurveyInstrument === 'visi'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Compass className="w-4 h-4" />
              Instrumen 2: Pemahaman Visi Keilmuan Prodi (Dosen)
            </button>
            <button
              type="button"
              onClick={() => setDosenSurveyInstrument('pelayanan')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                dosenSurveyInstrument === 'pelayanan'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Instrumen 3: Survei Pelayanan Akademik (Dosen)
            </button>
          </div>

          {dosenSurveyInstrument === 'visi' ? (
            <SurveiVisiKeilmuanView mode="fill" defaultStakeholder="Dosen" />
          ) : (
            <MahasiswaSurveiKepuasanView defaultKelompok="Dosen" />
          )}
        </div>
      )}

      {/* MODAL PENILAIAN TUGAS AKHIR & DISEMINASI DOSEN */}
      {activeScoringId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-teal-600" />
              {isScoringRekognisi
                ? 'Penilaian Diseminasi Publikasi (Rekognisi Artikel)'
                : `Penilaian ${scoringTahap === 'sempro' ? 'Seminar Proposal' : scoringTahap === 'semhas' ? 'Seminar Hasil' : 'Ujian Tutup / Sidang Tesis'}`}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Sebagai dewan penguji/pembimbing yang ditugaskan oleh Kaprodi Dr. Masnur.
            </p>

            <div className="mt-4 space-y-3.5">
              {/* Scoring fields depend on stage */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {scoringTahap === 'sempro'
                    ? '1. Skor Proposal & Kajian Teori (Rubrik R2):'
                    : scoringTahap === 'semhas'
                    ? '1. Skor Penguasaan Substansi Hasil Riset (Rubrik R6):'
                    : scoringTahap === 'tutup'
                    ? '1. Skor Pelaksanaan Riset & Penguasaan Teori (20%):'
                    : '1. Skor Substansi & Metodologi Artikel (Rubrik R6/R7):'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={inputSkor1}
                  onChange={(e) => setInputSkor1(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {scoringTahap === 'sempro'
                    ? '2. Skor Presentasi & Metodologi (Rubrik R6):'
                    : scoringTahap === 'semhas'
                    ? '2. Skor Format Naskah Tesis & Draf Artikel (Rubrik R7):'
                    : scoringTahap === 'tutup'
                    ? '2. Skor Kualitas Naskah Tesis Akhir (50%):'
                    : '2. Skor Kontribusi Kebaruan (Novelty Artikel):'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={inputSkor2}
                  onChange={(e) => setInputSkor2(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  {scoringTahap === 'sempro'
                    ? '3. Skor Sikap Ilmiah & Etika (Rubrik R8):'
                    : scoringTahap === 'semhas'
                    ? '3. Uji Kemiripan Turnitin (%) - Target < 20%:'
                    : scoringTahap === 'tutup'
                    ? '3. Skor Ujian Lisan & Sidang Tesis (30%):'
                    : '3. Skor Kesesuaian Bidang Studi S2 Pendas:'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={inputSkor3}
                  onChange={(e) => setInputSkor3(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              {/* Final Grade Letter for Tutup / Diseminasi */}
              {(scoringTahap === 'tutup' || isScoringRekognisi) && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Huruf Mutu Kelulusan:
                  </label>
                  <select
                    value={inputHurufMutu}
                    onChange={(e) => setInputHurufMutu(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-teal-700 dark:text-teal-300"
                  >
                    <option value="A">A (Sangat Memuaskan / Pujian, minimal 85)</option>
                    <option value="B+">B+ (Memuaskan, 80 - 84.9)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Hasil Penilaian:
                </label>
                <select
                  value={inputStatusLulus}
                  onChange={(e) => setInputStatusLulus(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="Lulus">Lulus / Disetujui</option>
                  <option value="Revisi">Lulus dengan Revisi</option>
                  <option value="Mengulang">Perlu Perbaikan / Ujian Ulang</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Evaluasi / Rekomendasi Dewan Penguji:
                </label>
                <textarea
                  rows={3}
                  value={inputNote}
                  onChange={(e) => setInputNote(e.target.value)}
                  placeholder="Masukkan catatan perbaikan naskah, saran metodologi, atau pertimbangan dewan penguji..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                onClick={() => setActiveScoringId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                onClick={handleSaveScoreTA}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow"
              >
                Simpan Penilaian Ujian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENILAIAN TUGAS MAHASISWA (INDIVIDU, KELOMPOK, KUIS, UTS, UAS) */}
      {isGradingModalOpen && selectedTugasToGrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    {selectedTugasToGrade.jenisPenilaian}
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    [{selectedTugasToGrade.mataKuliahKode}]
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                  Penilaian & Evaluasi Dosen Pengampu
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Mahasiswa:{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    {mahasiswaList.find((m) => m.id === selectedTugasToGrade.mahasiswaId)?.nama}
                  </strong>{' '}
                  (NIM: {mahasiswaList.find((m) => m.id === selectedTugasToGrade.mahasiswaId)?.nim})
                </p>
              </div>

              <button
                onClick={() => setIsGradingModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center justify-center font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {/* Submission Detail Preview */}
            <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Judul Tugas / Berkas:
                </span>
                <p className="font-bold text-slate-800 dark:text-slate-100 text-sm mt-0.5">
                  {selectedTugasToGrade.judul}
                </p>
              </div>

              {selectedTugasToGrade.deskripsi && (
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Keterangan Mahasiswa:
                  </span>
                  <p className="text-slate-600 dark:text-slate-300 italic mt-0.5">
                    "{selectedTugasToGrade.deskripsi}"
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedTugasToGrade.namaFile && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                    <FileText className="w-3.5 h-3.5 text-rose-500" />
                    <span>{selectedTugasToGrade.namaFile}</span>
                    <span className="text-slate-400 text-[10px]">({selectedTugasToGrade.ukuranFile || '2.4 MB'})</span>
                  </div>
                )}
                {selectedTugasToGrade.tautanEksternal && (
                  <a
                    href={selectedTugasToGrade.tautanEksternal}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka Tautan Eksternal
                  </a>
                )}
              </div>
            </div>

            {/* Scoring Inputs */}
            <div className="mt-5 space-y-4">
              {/* Score Value & Quick Preset */}
              <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                      Nilai Angka (Skala 0 - 100):
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Ambang kelulusan: 70.0 (B) • Pujian: minimal 85.0 (A)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      value={gradeNilaiAngka}
                      onChange={(e) => setGradeNilaiAngka(Math.min(100, Math.max(0, Number(e.target.value))))}
                      className="w-24 p-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-center text-lg font-black text-teal-700 dark:text-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />

                    {/* Huruf Mutu Indicator */}
                    <div className="px-3 py-2 rounded-xl bg-teal-600 text-white font-black text-sm text-center">
                      Huruf:{' '}
                      {gradeNilaiAngka >= 85 ? 'A' : gradeNilaiAngka >= 80 ? 'B+' : gradeNilaiAngka >= 70 ? 'B' : gradeNilaiAngka >= 60 ? 'C' : 'D'}
                    </div>
                  </div>
                </div>

                {/* Score Slider */}
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={gradeNilaiAngka}
                  onChange={(e) => setGradeNilaiAngka(Number(e.target.value))}
                  className="w-full accent-teal-600 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />

                {/* Preset quick buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] font-bold text-slate-400 mr-1">Preset Cepat:</span>
                  {[75, 80, 85, 88, 90, 92, 95].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setGradeNilaiAngka(preset)}
                      className={`px-2 py-0.5 rounded-lg text-xs font-bold transition ${
                        gradeNilaiAngka === preset
                          ? 'bg-teal-600 text-white shadow'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Rubrik Penilaian Breakdown */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Rincian Rubrik Penilaian Capaian CPMK:
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const avg = Math.round(
                        gradeRubriks.reduce((acc, r) => acc + (r.skor * r.bobotPersen) / 100, 0) * 10
                      ) / 10;
                      setGradeNilaiAngka(avg);
                    }}
                    className="text-[11px] font-bold text-teal-600 hover:underline"
                  >
                    Hitung Nilai dari Bobot Rubrik
                  </button>
                </div>

                <div className="space-y-2">
                  {gradeRubriks.map((rubrik, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex-1">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {rubrik.aspek}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          Bobot: {rubrik.bobotPersen}%
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={50}
                          max={100}
                          value={rubrik.skor}
                          onChange={(e) => {
                            const updated = [...gradeRubriks];
                            updated[idx].skor = Number(e.target.value);
                            setGradeRubriks(updated);
                          }}
                          className="w-28 sm:w-36 accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={rubrik.skor}
                          onChange={(e) => {
                            const updated = [...gradeRubriks];
                            updated[idx].skor = Number(e.target.value);
                            setGradeRubriks(updated);
                          }}
                          className="w-14 p-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center font-bold text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Kelulusan */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Penilaian:
                </label>
                <select
                  value={gradeStatus}
                  onChange={(e) => setGradeStatus(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                >
                  <option value="Sudah Dinilai">Sudah Dinilai (Lulus & Memenuhi Kriteria)</option>
                  <option value="Perlu Revisi">Perlu Revisi (Naskah/Tugas Belum Memenuhi Kriteria)</option>
                </select>
              </div>

              {/* Catatan / Feedback Dosen */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Ringkasan Umum Evaluasi:
                </label>
                <textarea
                  rows={2}
                  value={gradeCatatan}
                  onChange={(e) => setGradeCatatan(e.target.value)}
                  placeholder="Berikan apresiasi, koreksi umum, atau catatan pemenuhan CPMK..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Umpan Balik Kualitatif Terstruktur */}
              <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  Umpan Balik Kualitatif Komprehensif (Qualitative Feedback):
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                      Kekuatan & Aspek Positif:
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackKelebihan}
                      onChange={(e) => setFeedbackKelebihan(e.target.value)}
                      placeholder="Hal-hal unggul dari analisis/naskah mahasiswa..."
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block mb-1">
                      Aspek yang Perlu Diperbaiki:
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackKelemahan}
                      onChange={(e) => setFeedbackKelemahan(e.target.value)}
                      placeholder="Kelemahan konseptual atau argumentasi..."
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-blue-700 dark:text-blue-400 block mb-1">
                      Rekomendasi Tindak Lanjut:
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackRekomendasi}
                      onChange={(e) => setFeedbackRekomendasi(e.target.value)}
                      placeholder="Langkah konkret untuk perbaikan..."
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-purple-700 dark:text-purple-400 block mb-1">
                      Orisinalitas & Metodologi:
                    </label>
                    <textarea
                      rows={2}
                      value={feedbackOrisinalitas}
                      onChange={(e) => setFeedbackOrisinalitas(e.target.value)}
                      placeholder="Catatan Turnitin, rujukan, atau metodologi..."
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setIsGradingModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveTugasGrade}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md transition"
              >
                Simpan & Publikasikan Nilai ke Mahasiswa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PENILAIAN 5 KOMPONEN MAHASISWA (INDIVIDU, KELOMPOK, KUIS, UTS, UAS) */}
      {isMhs5ModalOpen && selectedMhsToGrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    Penilaian 5 Komponen Mata Kuliah OBE
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    [{activeCourse.kode}] {activeCourse.nama}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                  Evaluasi & Penilaian: {selectedMhsToGrade.nama}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  NIM: <strong className="font-mono text-slate-700 dark:text-slate-300">{selectedMhsToGrade.nim}</strong> • Konsentrasi: {selectedMhsToGrade.konsentrasi}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsMhs5ModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {/* 5 Component Tab Switcher */}
            <div className="mt-4 flex items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl overflow-x-auto">
              {(['Tugas Individu', 'Tugas Kelompok', 'Kuis', 'UTS', 'UAS'] as JenisPenilaian[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setActiveMhs5CompTab(tab);
                    loadMhs5CompData(selectedMhsToGrade.id, tab);
                  }}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                    activeMhs5CompTab === tab
                      ? 'bg-teal-600 text-white shadow'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Grading Form */}
            <form onSubmit={handleSaveMhs5ComponentGrade} className="mt-5 space-y-4">
              {/* Score Input & Presets */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nilai Angka {activeMhs5CompTab} (0 - 100):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={mhsGradeScore}
                      onChange={(e) => setMhsGradeScore(Number(e.target.value))}
                      className="w-20 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-center text-sm font-black text-teal-600 dark:text-teal-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <span className="text-xs font-bold text-slate-400">/ 100</span>
                  </div>
                </div>

                <input
                  type="range"
                  min={0}
                  max={100}
                  value={mhsGradeScore}
                  onChange={(e) => setMhsGradeScore(Number(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />

                {/* Score Quick Presets */}
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[10px] text-slate-400 font-medium">Pilihan Cepat:</span>
                  {[70, 75, 80, 85, 88, 90, 95, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMhsGradeScore(preset)}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold transition ${
                        mhsGradeScore === preset
                          ? 'bg-teal-600 text-white shadow'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Status Kelulusan Asesmen */}
              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Status Penilaian:
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMhsGradeStatus('Sudah Dinilai')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      mhsGradeStatus === 'Sudah Dinilai'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    ✓ Sudah Dinilai
                  </button>
                  <button
                    type="button"
                    onClick={() => setMhsGradeStatus('Perlu Revisi')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                      mhsGradeStatus === 'Perlu Revisi'
                        ? 'bg-rose-600 text-white shadow'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    ⚠ Perlu Revisi Mahasiswa
                  </button>
                </div>
              </div>

              {/* Catatan Evaluasi Dosen */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Umum Dosen Pengampu:
                </label>
                <textarea
                  rows={2}
                  value={mhsGradeCatatan}
                  onChange={(e) => setMhsGradeCatatan(e.target.value)}
                  placeholder="Catatan umum mengenai hasil pengerjaan mahasiswa..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Umpan Balik Kualitatif (Feedback Kualitatif) */}
              <div className="p-4 rounded-2xl bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200/60 dark:border-teal-900/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-extrabold text-teal-950 dark:text-teal-200">
                    Umpan Balik Kualitatif (Format Pembelajaran OBE)
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-teal-900 dark:text-teal-300 block mb-1">
                    1. Kelebihan & Kekuatan Tugas:
                  </label>
                  <textarea
                    rows={2}
                    value={mhsFeedbackKelebihan}
                    onChange={(e) => setMhsFeedbackKelebihan(e.target.value)}
                    placeholder="Tuliskan aspek unggul, ketajaman analisis, atau kebaruan ide..."
                    className="w-full p-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-teal-900 dark:text-teal-300 block mb-1">
                    2. Kelemahan / Area Perbaikan:
                  </label>
                  <textarea
                    rows={2}
                    value={mhsFeedbackKelemahan}
                    onChange={(e) => setMhsFeedbackKelemahan(e.target.value)}
                    placeholder="Tuliskan bagian yang masih perlu disempurnakan..."
                    className="w-full p-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-teal-900 dark:text-teal-300 block mb-1">
                    3. Rekomendasi Tindak Lanjut Akademik:
                  </label>
                  <textarea
                    rows={2}
                    value={mhsFeedbackRekomendasi}
                    onChange={(e) => setMhsFeedbackRekomendasi(e.target.value)}
                    placeholder="Saran bacaan, perbaikan instrumen, atau integrasi dengan tesis..."
                    className="w-full p-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsMhs5ModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Nilai {activeMhs5CompTab}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL UNGGAH & PERBARUI RPS MATA KULIAH */}
      {isRpsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  Rencana Pembelajaran Semester (RPS)
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
                  Unggah Dokumen RPS Mata Kuliah
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  [{activeCourse.kode}] {activeCourse.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRpsModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSimpanUnggahRps} className="mt-4 space-y-3.5 text-xs">
              {rpsUploadError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{rpsUploadError}</span>
                </div>
              )}

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Nama Berkas RPS (PDF / DOCX):
                </label>
                <input
                  type="text"
                  value={rpsJudulFile}
                  onChange={(e) => setRpsJudulFile(e.target.value)}
                  placeholder={`Contoh: RPS_${activeCourse.kode}_2026.pdf (terisi otomatis saat pilih file)`}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Versi RPS:
                  </label>
                  <input
                    type="text"
                    value={rpsVersi}
                    onChange={(e) => setRpsVersi(e.target.value)}
                    placeholder="Versi 2.0 (OBE KKNI 8)"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahun Ajaran / Semester:
                  </label>
                  <input
                    type="text"
                    value={rpsTahunAjaran}
                    onChange={(e) => setRpsTahunAjaran(e.target.value)}
                    placeholder="2026/2027 Ganjil"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Tautan Repositori / Google Drive / LMS (Wajib jika tidak unggah file langsung):
                </label>
                <input
                  type="url"
                  value={rpsTautanEksternal}
                  onChange={(e) => {
                    setRpsTautanEksternal(e.target.value);
                    setRpsUploadError(null);
                  }}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              {/* Real File Upload Picker */}
              <div className="border-2 border-dashed border-teal-300 dark:border-teal-700 rounded-2xl p-4 bg-teal-50/30 dark:bg-teal-950/20 space-y-2">
                <label className="block font-bold text-slate-700 dark:text-slate-200">
                  Pilih Berkas RPS Asli dari Perangkat (PDF / Word):
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleRpsFilePick}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-600 file:text-white hover:file:bg-teal-700 cursor-pointer"
                />
                {rpsFileDataUrl ? (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Siap diunggah: {rpsJudulFile} ({rpsUkuranFile})
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500">
                    Dokumen RPS hanya dapat dilihat dan diunduh mahasiswa serta Kaprodi setelah berkas/tautan diunggah.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRpsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    handleSimpanUnggahRps(e);
                    setDosenSubTab('penilaian-mk');
                    setPenilaianViewMode('rps-indikator');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Simpan &amp; Analisis AI Indikator CPL/CPMK</span>
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Simpan & Ajukan Validasi RPS ke Kaprodi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI KONSULTASI BIMBINGAN AKADEMIK (DOSEN PA) */}
      {selectedBimbinganToVerify && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-4">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Verifikasi Sesi Bimbingan Akademik
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mahasiswa:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {mahasiswaList.find((m) => m.id === selectedBimbinganToVerify.mahasiswaId)?.nama}
                    </strong>{' '}
                    (NIM: {mahasiswaList.find((m) => m.id === selectedBimbinganToVerify.mahasiswaId)?.nim})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBimbinganToVerify(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {/* Detail Pengajuan Mahasiswa */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                  Semester {selectedBimbinganToVerify.semester}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 font-bold">
                  {selectedBimbinganToVerify.kategori}
                </span>
                <span className="text-slate-500">
                  {selectedBimbinganToVerify.tanggalKonsultasi} • {selectedBimbinganToVerify.metode}
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-500 block text-[11px]">Topik Konsultasi:</span>
                <p className="font-black text-slate-900 dark:text-white">{selectedBimbinganToVerify.topik}</p>
              </div>

              <div>
                <span className="font-bold text-slate-500 block text-[11px]">Catatan / Masalah Mahasiswa:</span>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{selectedBimbinganToVerify.catatanMahasiswa}</p>
              </div>

              {selectedBimbinganToVerify.targetTindakLanjut && (
                <div>
                  <span className="font-bold text-cyan-700 dark:text-cyan-400 block text-[11px]">Target Mahasiswa:</span>
                  <p className="text-slate-700 dark:text-slate-300">{selectedBimbinganToVerify.targetTindakLanjut}</p>
                </div>
              )}

              {selectedBimbinganToVerify.dokumenLampiran && (
                <div className="flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-bold text-[11px]">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Lampiran: {selectedBimbinganToVerify.dokumenLampiran}</span>
                </div>
              )}
            </div>

            {/* Form Verifikasi Dosen PA */}
            <form onSubmit={handleSaveVerifikasiBimbingan} className="space-y-3.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Verifikasi Dosen PA:
                  </label>
                  <select
                    value={verifikasiStatus}
                    onChange={(e) => setVerifikasiStatus(e.target.value as BimbinganStatus)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-teal-800 dark:text-teal-200"
                  >
                    <option value="Disetujui Dosen PA">Disetujui Dosen PA (Tuntas & Memenuhi Syarat)</option>
                    <option value="Perlu Bimbingan Lanjutan">Perlu Bimbingan Lanjutan</option>
                    <option value="Selesai">Selesai (Arsip Lengkap)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Rekomendasi Beban SKS Semester Depan:
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={verifikasiRekomendasiSks}
                    onChange={(e) => setVerifikasiRekomendasiSks(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Contoh: 14 SKS (Smt 2), 10 SKS (Smt 3), 8 SKS (Smt 4), atau 0 jika lulus
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Evaluasi, Masukan & Arahan Dosen PA <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  rows={4}
                  required
                  value={verifikasiCatatan}
                  onChange={(e) => setVerifikasiCatatan(e.target.value)}
                  placeholder="Berikan arahan terkait rencana studi, rekomendasi mata kuliah, koreksi proposal/artikel, atau persiapan kelulusan..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed font-normal"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedBimbinganToVerify(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Simpan & Terbitkan Verifikasi PA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TELAAH & FEEDBACK LOGBOOK BIMBINGAN TESIS */}
      {selectedLogbookToReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-teal-100 dark:bg-teal-950/80 text-teal-600 dark:text-teal-400">
                  <FileSignature className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Telaah & Feedback Logbook Bimbingan Tesis
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mahasiswa:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">
                      {mahasiswaList.find((m) => m.id === selectedLogbookToReview.mahasiswaId)?.nama}
                    </strong>{' '}
                    (NIM: {mahasiswaList.find((m) => m.id === selectedLogbookToReview.mahasiswaId)?.nim}) • Minggu Ke-{selectedLogbookToReview.mingguKe}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLogbookToReview(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition"
              >
                ✕
              </button>
            </div>

            {/* Ringkasan Laporan Mahasiswa */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-teal-600 text-white font-black text-[11px]">
                    Minggu Ke-{selectedLogbookToReview.mingguKe}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold">
                    {selectedLogbookToReview.babTarget}
                  </span>
                  <span className="text-slate-500 font-mono">
                    {selectedLogbookToReview.tanggal}
                  </span>
                </div>
                <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                  Capaian: {selectedLogbookToReview.progresPersen}%
                </span>
              </div>

              <div>
                <span className="font-bold text-slate-500 block text-[11px] uppercase tracking-wider">
                  Progres Kegiatan yang Dilaporkan Mahasiswa:
                </span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-normal pt-0.5">
                  {selectedLogbookToReview.kegiatanDilakukan}
                </p>
              </div>

              {selectedLogbookToReview.kendalaDihadapi && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200">
                  <span className="font-bold block text-[11px]">Kendala / Pertanyaan Riset Mahasiswa:</span>
                  <p className="italic leading-relaxed pt-0.5">{selectedLogbookToReview.kendalaDihadapi}</p>
                </div>
              )}

              <div>
                <span className="font-bold text-slate-500 block text-[11px] uppercase tracking-wider">
                  Target Kerja Minggu Depan:
                </span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed font-normal pt-0.5">
                  {selectedLogbookToReview.rencanaMingguDepan}
                </p>
              </div>

              {/* Berkas Draft Bab yang Diunggah */}
              {selectedLogbookToReview.namaDraftFile && (
                <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-600" />
                    <div>
                      <span className="font-bold text-teal-950 dark:text-teal-200">
                        {selectedLogbookToReview.namaDraftFile}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Versi: {selectedLogbookToReview.versiDraft || 'v1.0'} • Ukuran: {selectedLogbookToReview.ukuranFile || '2.4 MB'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        showToast({
                          title: 'Mengunduh Draft Bab Mahasiswa',
                          message: `Menyiapkan berkas ${selectedLogbookToReview.namaDraftFile}...`,
                          variant: 'info',
                          category: 'tugas-akhir',
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 border border-teal-300 dark:border-teal-700 font-bold text-xs"
                    >
                      Unduh Draft
                    </button>
                    {selectedLogbookToReview.urlDraftFile && (
                      <a
                        href={selectedLogbookToReview.urlDraftFile}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs"
                      >
                        Buka Docs
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Form Telaah & Feedback Pembimbing */}
            <form onSubmit={handleSaveReviewLogbook} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Review Pembimbing <span className="text-rose-500">*</span>:
                </label>
                <select
                  value={reviewStatusInput}
                  onChange={(e) => setReviewStatusInput(e.target.value as LogbookStatus)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <option value="Disetujui Pembimbing">Disetujui Pembimbing (Lolos Asistensi)</option>
                  <option value="Selesai & Lanjut Bab Berikutnya">Selesai & Lanjut Bab Berikutnya (Target Tuntas)</option>
                  <option value="Revisi Diperlukan">Revisi Diperlukan (Perlu Perbaikan Naskah)</option>
                  <option value="Sedang Direview">Sedang Direview (Dalam Pemeriksaan Mendalam)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Feedback & Komentar Kualitatif Pembimbing <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewFeedbackInput}
                  onChange={(e) => setReviewFeedbackInput(e.target.value)}
                  placeholder="Tuliskan evaluasi terhadap bab yang disusun, kedalaman teori, ketepatan instrumen atau analisis..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Revisi & Hal yang Harus Diperbaiki (Opsional):
                </label>
                <textarea
                  rows={2}
                  value={reviewCatatanRevisiInput}
                  onChange={(e) => setReviewCatatanRevisiInput(e.target.value)}
                  placeholder="Contoh: Perjelas novelty pada sub-bab 1.3, tambahkan rujukan jurnal bereputasi scopus/sinta 2..."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Rekomendasi Tindak Lanjut untuk Minggu Depan:
                </label>
                <textarea
                  rows={2}
                  value={reviewRekomendasiInput}
                  onChange={(e) => setReviewRekomendasiInput(e.target.value)}
                  placeholder="Contoh: Siapkan instrumen uji coba reliabilitas dan jadwalkan bimbingan tatap muka berikutnya."
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-teal-950 dark:text-teal-200">
                  <input
                    type="checkbox"
                    checked={reviewParafInput}
                    onChange={(e) => setReviewParafInput(e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  Sematkan Paraf & Tanda Validasi Digital Bimbingan ({currentDosen.nama})
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedLogbookToReview(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" /> Simpan Feedback & Validasi Logbook
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING TOAST NOTIFICATIONS */}
      {showSyncSuccessToast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-200 shrink-0" />
          <div>
            <p className="font-black text-xs">Penugasan Dosen Diperbarui</p>
            <p className="text-[11px] text-emerald-100">
              Data dosen pengampu mata kuliah telah disinkronkan dengan kurikulum terbaru.
            </p>
          </div>
        </div>
      )}

      {rpsAlertSuccess && (
        <div className="fixed top-5 right-5 z-50 bg-teal-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-teal-200 shrink-0" />
          <div>
            <p className="font-black text-xs">RPS Berhasil Diajukan</p>
            <p className="text-[11px] text-teal-100">
              Dokumen RPS diteruskan ke Ketua Program Studi untuk ditelaah dan divalidasi.
            </p>
          </div>
        </div>
      )}

      {/* MODAL QR CODE DINAMIS KELAS */}
      <DynamicClassQrModal
        isOpen={showDynamicQrModal}
        onClose={() => setShowDynamicQrModal(false)}
        course={activeCourse}
        pertemuan={currentPertemuan}
        dosen={currentDosen}
      />
    </div>
  );
};
