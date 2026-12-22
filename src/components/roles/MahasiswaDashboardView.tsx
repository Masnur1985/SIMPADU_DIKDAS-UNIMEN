import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { resolveCourseCode } from '../../data/initialData';
import {
  Mahasiswa,
  PertemuanKuliah,
  JenisPenilaian,
  AngkatanData,
  Konsentrasi,
  BimbinganCategory,
  BimbinganStatus,
  BimbinganAkademikRecord,
  PerkembanganAkademik,
  BabTesis,
  LogbookStatus,
  LogbookKomentar,
  LogbookTesisEntry,
  DokumenTugasKuliah,
  KategoriTugasKuliah
} from '../../types';
import {
  Calendar,
  CalendarCheck,
  Award,
  ExternalLink,
  Download,
  CheckCircle2,
  Clock,
  MapPin,
  Send,
  UserCheck,
  FileCheck,
  GraduationCap,
  Sparkles,
  PlusCircle,
  Upload,
  FileText,
  FileUp,
  AlertCircle,
  Trash2,
  Filter,
  CheckCircle,
  BookOpen,
  Printer,
  Users,
  Search,
  CalendarRange,
  Info,
  X,
  ChevronRight,
  Layers,
  ArrowRight,
  HeartHandshake,
  MessageSquare,
  TrendingUp,
  CheckSquare,
  Compass,
  FileSignature,
  History,
  Phone,
  Mail,
  Lock,
  BookmarkCheck,
  CornerDownRight,
  MessageCircle,
  QrCode,
  Camera,
  Archive,
  Star,
  GitBranch,
  ClipboardList
} from 'lucide-react';
import {
  isRpsUploadedByDosen,
  isInstrumenSoalUploadedByDosen,
  downloadDataUrlFile
} from '../../utils/documentAccess';
import { downloadIcsFile, generateIcsSchedule, getGoogleCalendarLink } from '../../utils/calendar';
import {
  printRpsMataKuliahDocument,
  printKartuBimbinganAkademik,
  printLogbookBimbinganTesis,
  printTranskripAkademikMahasiswaPdf,
  TranskripCourseItem,
  TranskripSummary
} from '../../utils/export';
import { StudentThesisMilestoneTracker } from '../thesis/StudentThesisMilestoneTracker';
import { StudentDocumentRepositoryView } from '../repository/StudentDocumentRepositoryView';
import { MahasiswaEdomView } from '../edom/MahasiswaEdomView';
import { CircularSksProgressCard } from '../dashboard/CircularSksProgressCard';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';
import { MahasiswaKaryaPublikasiHkiDashboard } from '../akreditasi/MahasiswaKaryaPublikasiHkiDashboard';
import { JurnalAkademikModule } from '../jurnal/JurnalAkademikModule';
import { MahasiswaSurveiKepuasanView } from '../survei/MahasiswaSurveiKepuasanView';
import { SurveiVisiKeilmuanView } from '../survei/SurveiVisiKeilmuanView';

export type MahasiswaTabType =
  | 'transkrip-nilai'
  | 'jadwal-kalender'
  | 'presensi-saya'
  | 'unggah-tugas'
  | 'rps-kuliah'
  | 'daftar-ujian'
  | 'bimbingan-pa'
  | 'logbook-tesis'
  | 'milestone-tesis'
  | 'repositori-dokumen'
  | 'evaluasi-edom'
  | 'karya-publikasi-hki'
  | 'jurnal-akademik'
  | 'survei-kepuasan';

interface MahasiswaDashboardViewProps {
  initialTab?: MahasiswaTabType;
}

export const MahasiswaDashboardView: React.FC<MahasiswaDashboardViewProps> = ({ initialTab = 'unggah-tugas' }) => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    jadwalKuliahList,
    pertemuanList,
    tesisList,
    rekognisiList,
    updatePresensi,
    daftarUjianTesis,
    submitRekognisiBaru,
    unggahanTugasList,
    tambahUnggahanTugas,
    hapusUnggahanTugas,
    angkatanList,
    tambahAngkatan,
    ubahAngkatanMahasiswa,
    bimbinganAkademikList,
    tambahBimbinganAkademik,
    updateBimbinganAkademik,
    hapusBimbinganAkademik,
    perkembanganAkademikList,
    updatePerkembanganAkademik,
    logbookTesisList,
    tambahLogbookTesis,
    updateLogbookTesis,
    reviewLogbookTesis,
    tambahKomentarLogbook,
    hapusLogbookTesis,
    edomPeriods,
    edomSubmissions,
    activeEdomPeriodId,
    setActiveEdomPeriodId,
    dokumenTugasKuliahList,
    catatUnduhanDokumenTugas,
    tambahKomentarTugas,
    nilaiMahasiswaList,
    showToast
  } = useApp();

  const [activeMhsTab, setActiveMhsTab] = useState<MahasiswaTabType>(initialTab);
  const [mhsSurveyInstrument, setMhsSurveyInstrument] = useState<'pelayanan' | 'visi'>('pelayanan');

  useEffect(() => {
    if (initialTab) {
      setActiveMhsTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setActiveMhsTab(e.detail);
      }
    };
    window.addEventListener('switch-mhs-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-mhs-tab', handleSwitchTab);
  }, []);

  const currentMhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];

  // Integrasi Otomatis Dosen Penasihat Akademik (Dosen PA)
  const currentDosenPa = dosenList.find(
    (d) => d.id === (currentMhs.dosenPaId || currentMhs.pembimbing1Id || 'dos-1')
  ) || dosenList[0];

  // Data Tesis & Dosen Pembimbing Tesis 1 & 2
  const myTesis = tesisList.find((t) => t.mahasiswaId === currentMhs.id);
  const myPembimbing1 = dosenList.find(
    (d) => d.id === (myTesis?.pembimbing1Id || currentMhs.pembimbing1Id || 'dos-1')
  ) || dosenList[0];
  const myPembimbing2 = dosenList.find(
    (d) => d.id === (myTesis?.pembimbing2Id || currentMhs.pembimbing2Id || 'dos-8')
  ) || dosenList[7] || dosenList[1];

  // Data Logbook Bimbingan Tesis Mahasiswa
  const myLogbookList = (logbookTesisList || []).filter(
    (l) => l.mahasiswaId === currentMhs.id
  );

  // Data Sesi Bimbingan & Perkembangan Akademik Mahasiswa
  const myBimbinganList = (bimbinganAkademikList || []).filter(
    (b) => b.mahasiswaId === currentMhs.id
  );

  const myPerkembangan: PerkembanganAkademik = (perkembanganAkademikList || []).find(
    (p) => p.mahasiswaId === currentMhs.id
  ) || {
    mahasiswaId: currentMhs.id,
    ipkKumulatif: 3.88,
    totalSksLulus: currentMhs.semester >= 4 ? 39 : currentMhs.semester === 3 ? 29 : currentMhs.semester === 2 ? 15 : 0,
    targetTotalSks: 47,
    persentaseSelesai: currentMhs.semester >= 4 ? 83.0 : currentMhs.semester === 3 ? 61.7 : currentMhs.semester === 2 ? 31.9 : 0,
    statusStudi: 'Cumlaude',
    milestones: [
      { tahap: 'Perkuliahan Fondasi & Riset OBE (15 SKS)', semester: 1, status: 'Selesai', keterangan: 'Tuntas semester 1', tanggalSelesai: '2026-01-20' },
      { tahap: 'Pendalaman Pedagogi & Konsentrasi (14 SKS)', semester: 2, status: currentMhs.semester >= 2 ? 'Selesai' : 'Belum Dimulai', keterangan: 'Lulus semester 2', tanggalSelesai: '2026-06-15' },
      { tahap: 'Intership & Seminar Proposal / Sempro (10 SKS)', semester: 3, status: currentMhs.semester >= 3 ? 'Berjalan' : 'Belum Dimulai', keterangan: 'Intership & Sempro MKPKP013218' },
      { tahap: 'Tesis & Seminar Hasil Publikasi / Yudisium (8 SKS)', semester: 4, status: currentMhs.semester >= 4 ? 'Berjalan' : 'Belum Dimulai', keterangan: 'Tesis 6 SKS & Semhas 2 SKS' },
    ],
    catatanEvaluasiPa: 'Progres akademik berjalan sangat baik sesuai Kurikulum 20261 (47 SKS).',
    rekomendasiSksSemesterDepan: 8,
    tanggalUpdateTerakhir: new Date().toISOString().split('T')[0],
  };

  // Filter courses in student's semester
  const myCourses = mataKuliahList.filter(
    (m) => m.semester === currentMhs.semester || (currentMhs.semester >= 3 && m.konsentrasi === currentMhs.konsentrasi)
  );

  // Monitoring Periode EDOM Terbuka (Real-Time Notification & Tracking)
  const openEdomPeriod = React.useMemo(() => {
    return edomPeriods?.find((p) => p.status === 'Buka') || null;
  }, [edomPeriods]);

  const edomStudentStats = React.useMemo(() => {
    if (!openEdomPeriod) return null;
    const periodSubs = (edomSubmissions || []).filter(
      (s) => s.mahasiswaId === currentMhs.id && s.periodeId === openEdomPeriod.id
    );
    const targetCourses = myCourses || [];
    const completedCount = targetCourses.filter((mk) =>
      periodSubs.some((s) => resolveCourseCode(s.mataKuliahKode) === resolveCourseCode(mk.kode))
    ).length;
    const remainingCount = Math.max(0, targetCourses.length - completedCount);
    const isCompletedAll = targetCourses.length > 0 && remainingCount === 0;

    return {
      period: openEdomPeriod,
      totalCourses: targetCourses.length,
      completedCount,
      remainingCount,
      isCompletedAll,
      submissions: periodSubs
    };
  }, [openEdomPeriod, edomSubmissions, currentMhs.id, myCourses]);

  // =========================================================================
  // KOMPILASI TRANSKRIP AKADEMIK & CAPAIAN MATA KULIAH (KURIKULUM OBE)
  // =========================================================================
  const { transkripCourses, transkripSummary } = React.useMemo(() => {
    const eligibleCourses = mataKuliahList
      .filter((m) => !m.konsentrasi || m.konsentrasi === currentMhs.konsentrasi)
      .sort((a, b) => a.semester - b.semester || a.kode.localeCompare(b.kode));

    const courseItems: TranskripCourseItem[] = eligibleCourses.map((mk, idx) => {
      const existingNilai = (nilaiMahasiswaList || []).find(
        (n) => n.mahasiswaId === currentMhs.id && resolveCourseCode(n.mataKuliahKode) === resolveCourseCode(mk.kode)
      );

      const isPastSemester = currentMhs.semester > mk.semester;
      const isCurrentSemester = currentMhs.semester === mk.semester;

      let nilaiAngka = 0;
      let hurufMutu: string = '-';
      let angkaMutu = 0;
      let capaianCpmkPercent = 0;
      let statusKelulusan: 'Lulus' | 'Sedang Berjalan' | 'Belum Diambil' = 'Belum Diambil';

      if (existingNilai) {
        nilaiAngka = existingNilai.nilaiAkhirAngka || 88;
        hurufMutu = existingNilai.hurufMutu || 'A';
        capaianCpmkPercent = existingNilai.cpmk1Score && existingNilai.cpmk2Score
          ? Math.round(((existingNilai.cpmk1Score + existingNilai.cpmk2Score + (existingNilai.cpmk3Score || existingNilai.cpmk1Score)) / 3) * 10) / 10
          : 91.5;
        statusKelulusan = existingNilai.statusKelulusan === 'Lulus' || isPastSemester ? 'Lulus' : 'Sedang Berjalan';
      } else if (isPastSemester) {
        const charSum = (mk.kode + currentMhs.nim).split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
        const offset = charSum % 6;
        const base = 88 + offset;
        nilaiAngka = base;
        hurufMutu = base >= 90 ? 'A' : 'A-';
        capaianCpmkPercent = Math.round((base * 0.98 + 1) * 10) / 10;
        statusKelulusan = 'Lulus';
      } else if (isCurrentSemester) {
        const charSum = mk.kode.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
        const base = 86 + (charSum % 5);
        nilaiAngka = base;
        hurufMutu = base >= 90 ? 'A' : 'A-';
        capaianCpmkPercent = Math.round((base * 0.97 + 2) * 10) / 10;
        statusKelulusan = 'Sedang Berjalan';
      }

      if (hurufMutu === 'A') angkaMutu = 4.0;
      else if (hurufMutu === 'A-') angkaMutu = 3.75;
      else if (hurufMutu === 'B+') angkaMutu = 3.5;
      else if (hurufMutu === 'B') angkaMutu = 3.0;
      else if (hurufMutu === 'B-') angkaMutu = 2.75;
      else if (hurufMutu === 'C+') angkaMutu = 2.5;
      else if (hurufMutu === 'C') angkaMutu = 2.0;
      else angkaMutu = 0.0;

      const bobotSks = Math.round(mk.sks * angkaMutu * 100) / 100;
      const cplCode = mk.cplTerkait && mk.cplTerkait.length > 0 ? mk.cplTerkait.join(', ') : 'CPL-1, CPL-2';

      return {
        no: idx + 1,
        semester: mk.semester,
        kode: mk.kode,
        nama: mk.nama,
        sks: mk.sks,
        jenis: mk.jenis,
        nilaiAngka,
        hurufMutu,
        angkaMutu,
        bobotSks,
        capaianCpmkPercent,
        cplCode,
        statusKelulusan
      };
    });

    const takenCourses = courseItems.filter((c) => c.statusKelulusan !== 'Belum Diambil');
    const passedCourses = courseItems.filter((c) => c.statusKelulusan === 'Lulus');

    const totalSksDiambil = takenCourses.reduce((sum, c) => sum + c.sks, 0);
    const totalSksLulus = passedCourses.reduce((sum, c) => sum + c.sks, 0) || myPerkembangan.totalSksLulus || 39;
    const totalBobotMutu = takenCourses.reduce((sum, c) => sum + c.bobotSks, 0);

    const calculatedIpk = totalSksDiambil > 0
      ? Math.round((totalBobotMutu / totalSksDiambil) * 100) / 100
      : myPerkembangan.ipkKumulatif || 3.88;

    const ipkFinal = myPerkembangan.ipkKumulatif ? myPerkembangan.ipkKumulatif : calculatedIpk;

    const validCpmkCourses = takenCourses.filter((c) => c.capaianCpmkPercent > 0);
    const avgCpmk = validCpmkCourses.length > 0
      ? Math.round((validCpmkCourses.reduce((sum, c) => sum + c.capaianCpmkPercent, 0) / validCpmkCourses.length) * 10) / 10
      : 91.8;

    const predikat = ipkFinal >= 3.75 ? 'Dengan Pujian (Cumlaude)' : ipkFinal >= 3.5 ? 'Sangat Memuaskan' : 'Memuaskan';

    const summary: TranskripSummary = {
      totalSksLulus,
      totalSksDiambil,
      targetTotalSks: myPerkembangan.targetTotalSks || 47,
      totalBobotMutu: Math.round(totalSksLulus * ipkFinal * 100) / 100,
      ipkKumulatif: ipkFinal,
      rataRataCpmk: avgCpmk,
      statusStudi: myPerkembangan.statusStudi || 'Aktif',
      predikatKelulusan: predikat,
      nomorTranskrip: `TRA-S2PD/${new Date().getFullYear()}/${currentMhs.nim}/UNIMEN`
    };

    return { transkripCourses: courseItems, transkripSummary: summary };
  }, [mataKuliahList, nilaiMahasiswaList, currentMhs, myPerkembangan]);

  const [transkripSemesterFilter, setTranskripSemesterFilter] = useState<number | 'all'>('all');
  const [transkripSearch, setTranskripSearch] = useState<string>('');

  const handleCetakTranskrip = () => {
    printTranskripAkademikMahasiswaPdf(
      currentMhs,
      currentDosenPa,
      myTesis,
      transkripCourses,
      transkripSummary
    );
  };

  // Filter schedule for this student's semester
  const mySchedules = jadwalKuliahList.filter((j) => j.semester === currentMhs.semester);

  // My Thesis & Recognition status
  const myRekog = rekognisiList.find((r) => r.mahasiswaId === currentMhs.id);

  // Presensi Form State
  const [selectedCourseForPresensi, setSelectedCourseForPresensi] = useState(myCourses[0]?.kode || 'MKPKP011301');
  const [selectedPertemuanNo, setSelectedPertemuanNo] = useState(6);
  const [pinCode, setPinCode] = useState('');
  const [presensiMessage, setPresensiMessage] = useState('');
  const [presensiMethodTab, setPresensiMethodTab] = useState<'qr-scan' | 'pin-code'>('qr-scan');
  const [isSimulatingQrScan, setIsSimulatingQrScan] = useState(false);

  // Form Unggah Tugas & Penilaian Mahasiswa State
  const [tugasMkKode, setTugasMkKode] = useState(myCourses[0]?.kode || 'MKPKP011301');
  const [tugasJenis, setTugasJenis] = useState<JenisPenilaian>('Tugas Individu');
  const [tugasPertemuan, setTugasPertemuan] = useState<number>(1);
  const [tugasJudul, setTugasJudul] = useState('');
  const [tugasDeskripsi, setTugasDeskripsi] = useState('');
  const [tugasNamaFile, setTugasNamaFile] = useState('');
  const [tugasUrlEksternal, setTugasUrlEksternal] = useState('');
  const [tugasFilterJenis, setTugasFilterJenis] = useState<string>('all');
  const [uploadSuccessAlert, setUploadSuccessAlert] = useState(false);

  // State Dokumen Tugas Kuliah dari Dosen Pengampu (6 Kategori Asesmen)
  const [dokFilterMk, setDokFilterMk] = useState<string>('all');
  const [dokFilterKategori, setDokFilterKategori] = useState<'all' | KategoriTugasKuliah>('all');
  const [dokSearch, setDokSearch] = useState<string>('');
  const [selectedDokumenPreview, setSelectedDokumenPreview] = useState<DokumenTugasKuliah | null>(null);

  // State Komentar / Klarifikasi Tugas
  const [expandedTugasCommentId, setExpandedTugasCommentId] = useState<string | null>(null);
  const [mhsCommentInputMap, setMhsCommentInputMap] = useState<{ [tugasId: string]: string }>({});

  const handleDownloadDokumenTugas = (dok: DokumenTugasKuliah) => {
    if (!isInstrumenSoalUploadedByDosen(dok)) {
      return;
    }
    catatUnduhanDokumenTugas(dok.id);
    if (dok.fileData && dok.fileData.startsWith('data:')) {
      downloadDataUrlFile(dok.fileData, dok.namaFile);
    } else if (dok.fileUrl || dok.tautanEksternal) {
      const targetUrl = dok.fileUrl || dok.tautanEksternal || '';
      const link = document.createElement('a');
      link.href = targetUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const cpmkStr = Array.isArray(dok.cpmkTarget) ? dok.cpmkTarget.join(', ') : (dok.cpmkTarget || '-');
      const content = `PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG\nPROGRAM STUDI MAGISTER PENDIDIKAN DASAR\n\nLEMBAR PENUGASAN MAHASISWA OBE\n============================================\nMata Kuliah: [${dok.mataKuliahKode}] ${dok.mataKuliahNama}\nKategori: ${dok.kategori}\nJudul: ${dok.judul}\nPertemuan: Ke-${dok.pertemuan || '-'}\nTarget CPMK: ${cpmkStr}\nBobot Penilaian: ${dok.bobotPersen || '-'}%\nBatas Pengumpulan: ${dok.tenggatWaktu || '-'}\nDosen Pengampu: ${dok.dosenNama}\n\nPETUNJUK PENGERJAAN & INSTRUKSI:\n${dok.deskripsi}\n\n============================================\nDokumen Terverifikasi SPMI & OBE Pascasarjana UNIMEN`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = dok.namaFile.endsWith('.pdf') ? dok.namaFile.replace('.pdf', '.txt') : dok.namaFile;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handlePilihTugasUntukDikerjakan = (dok: DokumenTugasKuliah) => {
    setTugasMkKode(dok.mataKuliahKode);
    if (dok.kategori === 'Individu') setTugasJenis('Tugas Individu');
    else if (dok.kategori === 'Kelompok') setTugasJenis('Tugas Kelompok');
    else if (dok.kategori === 'UTS') setTugasJenis('UTS');
    else if (dok.kategori === 'UAS') setTugasJenis('UAS');
    else if (dok.kategori === 'Proyek') setTugasJenis('Proyek');
    else if (dok.kategori === 'Praktik') setTugasJenis('Praktik');

    if (dok.pertemuan) setTugasPertemuan(dok.pertemuan);
    setTugasJudul(`Jawaban ${dok.kategori}: ${dok.judul}`);
    setTugasNamaFile(`Jawaban_${dok.kategori}_${currentMhs.nim}.pdf`);

    const el = document.getElementById('form-unggah-tugas');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeMeeting = pertemuanList.find((p) => p.nomorPertemuan === selectedPertemuanNo) || pertemuanList[0];
  const myAttendanceRecord = activeMeeting.presensiList.find((r) => r.mahasiswaId === currentMhs.id);

  const handleStudentSubmitPresensi = () => {
    if (activeMeeting.isLocked) {
      showToast({
        title: 'Presensi Pertemuan Dikunci',
        message: 'Presensi untuk pertemuan ini telah dikunci oleh dosen.',
        variant: 'warning',
        category: 'presensi',
      });
      return;
    }
    if (pinCode.trim() !== activeMeeting.kodePresensi) {
      showToast({
        title: 'Kode PIN Tidak Sesuai',
        message: 'Kode PIN tidak sesuai dengan kode yang diberikan dosen!',
        variant: 'error',
        category: 'presensi',
      });
      return;
    }
    updatePresensi(activeMeeting.nomorPertemuan, currentMhs.id, 'Hadir', 'Presensi Mandiri Mahasiswa', 'Kode Kehadiran');
    setPresensiMessage('Presensi berhasil dicatat sebagai HADIR via Kode PIN.');
    setPinCode('');
  };

  const handleStudentScanDynamicQr = () => {
    if (activeMeeting.isLocked) {
      showToast({
        title: 'Presensi Pertemuan Dikunci',
        message: 'Presensi untuk pertemuan ini telah dikunci oleh dosen.',
        variant: 'warning',
        category: 'presensi',
      });
      return;
    }
    setIsSimulatingQrScan(true);
    setTimeout(() => {
      setIsSimulatingQrScan(false);
      const timeNow = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';
      updatePresensi(
        activeMeeting.nomorPertemuan,
        currentMhs.id,
        'Hadir',
        `Presensi digital berhasil diverifikasi via Scan QR Code Dinamis kelas (${timeNow})`,
        'QR Scan'
      );
      setPresensiMessage(`Presensi digital terverifikasi! Anda tercatat HADIR pada Pertemuan Ke-${activeMeeting.nomorPertemuan}.`);
    }, 1200);
  };

  const handleSimpanUnggahTugas = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tugasJudul.trim()) {
      showToast({
        title: 'Judul Tugas Wajib Diisi',
        message: 'Judul tugas atau ujian wajib diisi sebelum mengunggah.',
        variant: 'warning',
        category: 'sistem',
      });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';

    tambahUnggahanTugas({
      mataKuliahKode: tugasMkKode,
      mahasiswaId: currentMhs.id,
      jenisPenilaian: tugasJenis,
      pertemuan: (tugasJenis === 'Tugas Individu' || tugasJenis === 'Tugas Kelompok' || tugasJenis === 'Kuis') ? Number(tugasPertemuan) : undefined,
      judul: tugasJudul.trim(),
      deskripsi: tugasDeskripsi.trim() || undefined,
      namaFile: tugasNamaFile.trim() || `${tugasJenis.replace(/\s+/g, '_')}_${currentMhs.nim}.pdf`,
      ukuranFile: tugasNamaFile.trim() ? '2.4 MB' : '1.8 MB',
      tautanEksternal: tugasUrlEksternal.trim() || undefined,
    });

    showToast({
      title: 'Unggahan Tugas Tersimpan',
      message: `${tugasJenis} ("${tugasJudul.trim()}") berhasil dikirim ke dosen pengampu.`,
      variant: 'success',
      category: 'sistem',
    });

    setTugasJudul('');
    setTugasDeskripsi('');
    setTugasNamaFile('');
    setTugasUrlEksternal('');
    setUploadSuccessAlert(true);
    setTimeout(() => setUploadSuccessAlert(false), 5000);
  };

  const mySubmissions = (unggahanTugasList || []).filter((u) => u.mahasiswaId === currentMhs.id);
  const filteredMySubmissions = mySubmissions.filter((u) => {
    if (tugasFilterJenis !== 'all' && u.jenisPenilaian !== tugasFilterJenis) return false;
    return true;
  });

  // Registration Form States
  const [pendaftaranJalur, setPendaftaranJalur] = useState<'tesis' | 'rekognisi'>('tesis');
  const [tahapTesis, setTahapTesis] = useState<'sempro' | 'semhas' | 'tutup'>('sempro');
  const [judulTesisInput, setJudulTesisInput] = useState(myTesis?.judulTesis || '');
  const [persetujuanEtik, setPersetujuanEtik] = useState(true);
  const [turnitinScore, setTurnitinScore] = useState(14.0);

  // Rekognisi Form
  const [judulArtikelInput, setJudulArtikelInput] = useState(myRekog?.judulArtikel || '');
  const [namaJurnalInput, setNamaJurnalInput] = useState(myRekog?.namaJurnal || '');
  const [indeksJurnalInput, setIndeksJurnalInput] = useState<any>(myRekog?.indeksJurnal || 'Sinta 2');
  const [nomorLoaInput, setNomorLoaInput] = useState(myRekog?.nomorLoA || '');
  const [urlDoiInput, setUrlDoiInput] = useState(myRekog?.urlArtikel || '');

  const handleSubmitDaftarTesis = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myTesis) {
      showToast({
        title: 'Data Tesis Belum Tersedia',
        message: 'Data pendaftaran tesis Anda sedang diproses oleh program studi.',
        variant: 'warning',
        category: 'tugas-akhir',
      });
      return;
    }
    daftarUjianTesis(myTesis.id, tahapTesis, {
      suratPersetujuanEtik: persetujuanEtik,
      turnitin: turnitinScore,
    });
  };

  const handleSubmitDaftarRekognisi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!judulArtikelInput || !namaJurnalInput || !nomorLoaInput) {
      showToast({
        title: 'Data Rekognisi Belum Lengkap',
        message: 'Harap isi judul artikel, nama jurnal, dan nomor surat LoA.',
        variant: 'warning',
        category: 'tugas-akhir',
      });
      return;
    }
    submitRekognisiBaru({
      mahasiswaId: currentMhs.id,
      judulArtikel: judulArtikelInput,
      namaJurnal: namaJurnalInput,
      indeksJurnal: indeksJurnalInput,
      pembimbing1Id: currentMhs.pembimbing1Id || 'dos-1',
      pembimbing2Id: currentMhs.pembimbing2Id || 'dos-8',
      tanggalSubmit: '2026-06-01',
      tanggalAccepted: new Date().toISOString().split('T')[0],
      nomorLoA: nomorLoaInput,
      urlArtikel: urlDoiInput,
      skorSubstansiDiseminasi: 92,
      skorKontribusiKebaruan: 90,
      skorKesesuaianKonsentrasi: 94,
      nilaiEkuivalensiTesis: 92,
      hurufMutuEkuivalensi: 'A',
      statusDiseminasi: 'Diajukan',
    });
  };

  const handleDownloadMyIcs = () => {
    const course = myCourses[0] || mataKuliahList[0];
    const icsData = generateIcsSchedule(course.nama, course.kode, pertemuanList);
    downloadIcsFile(`Jadwal_Kuliah_Smt${currentMhs.semester}_${currentMhs.nim}.ics`, icsData);
  };

  // Presets Angkatan Program Studi (Mulai Tahun 2025/2026)
  const PRESET_ANGKATAN_BARU = [
    '2025/2026',
    '2026/2027',
    '2027/2028',
    '2028/2029',
    '2029/2030',
    '2030/2031',
  ];

  // Fitur Bimbingan & Penasihat Akademik State
  const [isBimbinganModalOpen, setIsBimbinganModalOpen] = useState(false);
  const [bimbinganSemester, setBimbinganSemester] = useState<1 | 2 | 3 | 4>(currentMhs.semester);
  const [bimbinganKategori, setBimbinganKategori] = useState<BimbinganCategory>('Perencanaan KRS & SKS');
  const [bimbinganTopik, setBimbinganTopik] = useState('');
  const [bimbinganCatatan, setBimbinganCatatan] = useState('');
  const [bimbinganTarget, setBimbinganTarget] = useState('');
  const [bimbinganMetode, setBimbinganMetode] = useState<'Tatap Muka' | 'Daring (Online)' | 'Hybrid'>('Tatap Muka');
  const [bimbinganLampiran, setBimbinganLampiran] = useState('');
  const [filterBimbinganSemester, setFilterBimbinganSemester] = useState<string>('all');
  const [filterBimbinganKategori, setFilterBimbinganKategori] = useState<string>('all');
  const [bimbinganToast, setBimbinganToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const handleSimpanPengajuanBimbingan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bimbinganTopik.trim() || !bimbinganCatatan.trim()) {
      showToast({
        title: 'Isian Bimbingan Belum Lengkap',
        message: 'Topik dan catatan konsultasi bimbingan wajib diisi!',
        variant: 'warning',
        category: 'sistem',
      });
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WITA';

    tambahBimbinganAkademik({
      mahasiswaId: currentMhs.id,
      dosenPaId: currentDosenPa.id,
      semester: bimbinganSemester,
      tanggalKonsultasi: today,
      waktuKonsultasi: nowTime,
      kategori: bimbinganKategori,
      topik: bimbinganTopik.trim(),
      catatanMahasiswa: bimbinganCatatan.trim(),
      targetTindakLanjut: bimbinganTarget.trim() || undefined,
      metode: bimbinganMetode,
      dokumenLampiran: bimbinganLampiran.trim() || undefined,
    });

    setBimbinganToast({
      message: `Konsultasi bimbingan akademik berhasil diajukan ke Dosen PA (${currentDosenPa.nama}, ${currentDosenPa.gelar})!`,
      type: 'success',
    });
    setTimeout(() => setBimbinganToast(null), 5000);
    setIsBimbinganModalOpen(false);
    setBimbinganTopik('');
    setBimbinganCatatan('');
    setBimbinganTarget('');
    setBimbinganLampiran('');
  };

  const filteredBimbinganList = myBimbinganList.filter((b) => {
    if (filterBimbinganSemester !== 'all' && String(b.semester) !== filterBimbinganSemester) return false;
    if (filterBimbinganKategori !== 'all' && b.kategori !== filterBimbinganKategori) return false;
    return true;
  });

  const handleCetakKartuBimbingan = () => {
    printKartuBimbinganAkademik(currentMhs, currentDosenPa, myBimbinganList, myPerkembangan);
  };

  // Fitur Logbook Bimbingan Tesis State
  const [isLogbookModalOpen, setIsLogbookModalOpen] = useState(false);
  const [logbookMingguKe, setLogbookMingguKe] = useState<number>(myLogbookList.length + 1 || 1);
  const [logbookSemester, setLogbookSemester] = useState<1 | 2 | 3 | 4>(currentMhs.semester);
  const [logbookBabTarget, setLogbookBabTarget] = useState<BabTesis>('Bab I: Pendahuluan & Latar Belakang');
  const [logbookProgresPersen, setLogbookProgresPersen] = useState<number>(100);
  const [logbookKegiatan, setLogbookKegiatan] = useState('');
  const [logbookKendala, setLogbookKendala] = useState('');
  const [logbookRencanaMingguDepan, setLogbookRencanaMingguDepan] = useState('');
  const [logbookNamaDraftFile, setLogbookNamaDraftFile] = useState('');
  const [logbookUkuranDraftFile, setLogbookUkuranDraftFile] = useState('2.4 MB');
  const [logbookUrlDraftFile, setLogbookUrlDraftFile] = useState('');
  const [logbookVersiDraft, setLogbookVersiDraft] = useState('v1.0');
  const [logbookTargetPembimbing, setLogbookTargetPembimbing] = useState<'Pembimbing 1' | 'Pembimbing 2' | 'Kedua Pembimbing'>('Kedua Pembimbing');
  
  const [filterLogbookBab, setFilterLogbookBab] = useState<string>('all');
  const [filterLogbookStatus, setFilterLogbookStatus] = useState<string>('all');
  const [expandedLogbookId, setExpandedLogbookId] = useState<string | null>(null);
  const [komentarInputMap, setKomentarInputMap] = useState<{ [key: string]: string }>({});
  const [logbookToast, setLogbookToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const filteredLogbookList = myLogbookList.filter((log) => {
    if (filterLogbookBab !== 'all' && log.babTarget !== filterLogbookBab) return false;
    if (filterLogbookStatus !== 'all' && log.statusReview !== filterLogbookStatus) return false;
    return true;
  });

  const handleSimpanLogbookEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logbookKegiatan.trim() || !logbookRencanaMingguDepan.trim()) {
      showToast({
        title: 'Logbook Belum Lengkap',
        message: 'Deskripsi kegiatan mingguan dan rencana minggu depan wajib diisi!',
        variant: 'warning',
        category: 'tugas-akhir',
      });
      return;
    }

    const today = new Date().toISOString().split('T')[0];

    tambahLogbookTesis({
      mahasiswaId: currentMhs.id,
      tesisId: myTesis?.id,
      mingguKe: Number(logbookMingguKe),
      semester: logbookSemester,
      tanggal: today,
      babTarget: logbookBabTarget,
      progresPersen: Number(logbookProgresPersen),
      kegiatanDilakukan: logbookKegiatan.trim(),
      kendalaDihadapi: logbookKendala.trim() || undefined,
      rencanaMingguDepan: logbookRencanaMingguDepan.trim(),
      namaDraftFile: logbookNamaDraftFile.trim() || undefined,
      ukuranFile: logbookNamaDraftFile.trim() ? logbookUkuranDraftFile : undefined,
      urlDraftFile: logbookUrlDraftFile.trim() || undefined,
      versiDraft: logbookVersiDraft.trim() || undefined,
      targetPembimbing: logbookTargetPembimbing,
    });

    setLogbookToast({
      message: `Progres mingguan ke-${logbookMingguKe} (${logbookBabTarget}) berhasil disimpan dan dikirim ke dosen pembimbing!`,
      type: 'success',
    });
    setTimeout(() => setLogbookToast(null), 5000);
    setIsLogbookModalOpen(false);
    setLogbookKegiatan('');
    setLogbookKendala('');
    setLogbookRencanaMingguDepan('');
    setLogbookNamaDraftFile('');
    setLogbookUrlDraftFile('');
  };

  const handleKirimKomentarLogbook = (logbookId: string) => {
    const text = (komentarInputMap[logbookId] || '').trim();
    if (!text) return;

    tambahKomentarLogbook(logbookId, {
      penulisId: currentMhs.id,
      penulisNama: currentMhs.nama,
      penulisRole: 'mahasiswa',
      pesan: text,
    });

    setKomentarInputMap((prev) => ({ ...prev, [logbookId]: '' }));
    setLogbookToast({
      message: 'Tanggapan / komentar Anda berhasil dikirimkan ke dosen pembimbing!',
      type: 'info',
    });
    setTimeout(() => setLogbookToast(null), 4000);
  };

  const handleCetakLogbookTesis = () => {
    if (!myTesis) {
      showToast({
        title: 'Data Tesis Belum Terdaftar',
        message: 'Data tesis Anda belum terdaftar pada program studi.',
        variant: 'warning',
        category: 'tugas-akhir',
      });
      return;
    }
    printLogbookBimbinganTesis(currentMhs, myTesis, myPembimbing1, myPembimbing2, myLogbookList);
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert Notifikasi Bimbingan */}
      {bimbinganToast && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between shadow-lg transition animate-fadeIn ${
            bimbinganToast.type === 'success'
              ? 'bg-cyan-700 text-white'
              : bimbinganToast.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-teal-700 text-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="w-5 h-5 text-white flex-shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{bimbinganToast.message}</span>
          </div>
          <button
            onClick={() => setBimbinganToast(null)}
            className="p-1 rounded-lg hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Toast Alert Notifikasi Logbook Tesis */}
      {logbookToast && (
        <div
          className={`p-4 rounded-2xl flex items-center justify-between shadow-lg transition animate-fadeIn ${
            logbookToast.type === 'success'
              ? 'bg-teal-700 text-white'
              : logbookToast.type === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-cyan-700 text-white'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <CheckCircle className="w-5 h-5 text-white flex-shrink-0" />
            <span className="text-xs sm:text-sm font-bold">{logbookToast.message}</span>
          </div>
          <button
            onClick={() => setLogbookToast(null)}
            className="p-1 rounded-lg hover:bg-white/20 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}


      {/* ========================================================================= */}
      {/* REAL-TIME NOTIFICATION BANNER: PERIODE EDOM DIBUKA (DASHBOARD MAHASISWA) */}
      {/* ========================================================================= */}
      {edomStudentStats && (
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-500/15 via-emerald-500/10 to-teal-500/15 dark:from-amber-950/40 dark:via-emerald-950/30 dark:to-teal-950/40 border-2 border-amber-400/60 dark:border-amber-500/50 shadow-md transition-all animate-fadeIn space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 text-[11px] font-black tracking-wider uppercase border border-emerald-500/30 flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                  Notifikasi Real-Time: Periode EDOM Sedang Dibuka
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold border border-amber-500/30">
                  {edomStudentStats.period.tahunAkademik}
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500 animate-bounce" />
                Periode Pengisian EDOM Dibuka: {edomStudentStats.period.nama}
              </h2>

              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                Gugus Penjaminan Mutu Fakultas (GPMF) Pascasarjana UNIMEN telah membuka instrumen pengisian EDOM Tahun Akademik {edomStudentStats.period.tahunAkademik}. Kuesioner ini mengukur 4 pilar kompetensi dosen (Pedagogik, Profesional, Kepribadian, dan Sosial) secara anonim & objektif sebagai prasyarat resmi pelaporan kinerja akademik prodi.
              </p>
            </div>

            {/* Direct CTA Action Button to Evaluation Page */}
            <div className="flex-shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveMhsTab('evaluasi-edom')}
                className={`px-4 py-3 rounded-2xl font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer ${
                  edomStudentStats.isCompletedAll
                    ? 'bg-emerald-700 hover:bg-emerald-600 text-white'
                    : 'bg-gradient-to-r from-amber-500 via-emerald-600 to-teal-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 dark:text-white ring-2 ring-amber-400/50 hover:ring-amber-300'
                }`}
              >
                <Star className={`w-4 h-4 ${edomStudentStats.isCompletedAll ? 'text-emerald-200 fill-emerald-200' : 'text-amber-400 fill-amber-400'}`} />
                <span>
                  {edomStudentStats.isCompletedAll
                    ? 'Lihat Bukti Pengisian & Token EDOM'
                    : 'Buka Halaman Evaluasi (EDOM) Sekarang'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Metrics Footer */}
          <div className="pt-3 border-t border-amber-300/40 dark:border-amber-500/20 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>Batas Waktu: <strong>{edomStudentStats.period.tanggalSelesai || 'Sesuai Kalender'}</strong></span>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Dosen Diampu: <strong>{edomStudentStats.totalCourses} Mata Kuliah</strong></span>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Progres: <strong>{edomStudentStats.completedCount}/{edomStudentStats.totalCourses} Selesai</strong></span>
              </span>
            </div>

            {edomStudentStats.isCompletedAll ? (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 border border-emerald-500/30">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Seluruh Dosen Berhasil Dievaluasi
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center gap-1 border border-amber-500/30 animate-pulse">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                {edomStudentStats.remainingCount} Mata Kuliah Menunggu Evaluasi Anda
              </span>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* VISUALISASI PROGRESS BAR MELINGKAR (CIRCULAR SKS PROGRESSION TRACKER)    */}
      {/* ========================================================================= */}
      <CircularSksProgressCard
        currentMhs={currentMhs}
        perkembangan={myPerkembangan}
        mataKuliahList={mataKuliahList}
        onOpenTab={(tab) => setActiveMhsTab(tab)}
        onCetakTranskrip={handleCetakTranskrip}
      />

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setActiveMhsTab(tab as any)} />

      {/* Strict Student Sub Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          onClick={() => setActiveMhsTab('transkrip-nilai')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'transkrip-nilai'
              ? 'bg-gradient-to-r from-amber-500 via-emerald-600 to-teal-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4 text-amber-300" /> Transkrip & Capaian MK (PDF)
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-amber-400 text-slate-950">
            IPK {transkripSummary.ipkKumulatif.toFixed(2)}
          </span>
        </button>
        <button
          onClick={() => setActiveMhsTab('milestone-tesis')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'milestone-tesis'
              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Compass className="w-4 h-4 text-indigo-400" /> 1. Visual Tracking & Milestone Tesis
          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-400/30">
            Sidang 24 Okt
          </span>
        </button>
        <button
          onClick={() => setActiveMhsTab('logbook-tesis')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'logbook-tesis'
              ? 'bg-teal-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <FileSignature className="w-4 h-4 text-teal-400" /> 2. Logbook Bimbingan Tesis ({myLogbookList.length} Asistensi)
        </button>
        <button
          onClick={() => setActiveMhsTab('daftar-ujian')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'daftar-ujian'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4" /> 3. Pendaftaran Ujian Tugas Akhir (Tesis / Rekognisi)
        </button>
        <button
          onClick={() => setActiveMhsTab('bimbingan-pa')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'bimbingan-pa'
              ? 'bg-cyan-700 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <HeartHandshake className="w-4 h-4 text-cyan-500" /> 4. Pembimbingan Akademik (Dosen PA)
        </button>
        <button
          onClick={() => setActiveMhsTab('jadwal-kalender')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'jadwal-kalender'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" /> 5. Jadwal Kuliah & Kalender
        </button>
        <button
          onClick={() => setActiveMhsTab('presensi-saya')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'presensi-saya'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <CalendarCheck className="w-4 h-4" /> 6. Presensi Mandiri
        </button>
        <button
          onClick={() => setActiveMhsTab('unggah-tugas')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'unggah-tugas'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Upload className="w-4 h-4" /> 7. Tugas & Penilaian MK
        </button>
        <button
          onClick={() => setActiveMhsTab('rps-kuliah')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'rps-kuliah'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-4 h-4" /> 8. RPS Perkuliahan OBE
        </button>
        <button
          onClick={() => setActiveMhsTab('repositori-dokumen')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'repositori-dokumen'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Archive className="w-4 h-4 text-emerald-400" /> 9. Repositori Berkas Tesis & Rekognisi
        </button>
        <button
          onClick={() => setActiveMhsTab('evaluasi-edom')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'evaluasi-edom'
              ? 'bg-amber-500 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> 10. Evaluasi Dosen (EDOM)
          {edomStudentStats && (
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                edomStudentStats.isCompletedAll
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30'
                  : 'bg-amber-400 text-slate-950 animate-pulse'
              }`}
            >
              {edomStudentStats.isCompletedAll ? '✓ Lengkap' : `${edomStudentStats.remainingCount} Belum`}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveMhsTab('karya-publikasi-hki')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'karya-publikasi-hki'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4 text-emerald-400" /> 11. Publikasi Sinta 2/3 & Paten HKI
        </button>
        <button
          onClick={() => setActiveMhsTab('jurnal-akademik')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'jurnal-akademik'
              ? 'bg-teal-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <GitBranch className="w-4 h-4 text-teal-400" /> 12. Jurnal Akademik (Kontrol Versi)
        </button>
        <button
          onClick={() => setActiveMhsTab('survei-kepuasan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 ${
            activeMhsTab === 'survei-kepuasan'
              ? 'bg-emerald-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
          }`}
        >
          <ClipboardList className="w-4 h-4 text-emerald-400" /> 13. Survei Pelayanan &amp; Visi Keilmuan
        </button>
      </div>

      {/* TAB TRANSKRIP AKADEMIK & CAPAIAN MATA KULIAH (OBE) */}
      {activeMhsTab === 'transkrip-nilai' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Main Action Banner */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Akreditasi LAMDIK • Standar KKNI Level 8
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    Dokumen Administrasi Resmi
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                  <FileText className="w-6 h-6 text-emerald-600" />
                  Transkrip Akademik Sementara & Ringkasan Capaian Mata Kuliah
                </h2>
                <p className="text-xs text-slate-500 max-w-3xl">
                  Rekapitulasi resmi seluruh perolehan SKS, nilai huruf mutu, angka mutu, dan tingkat ketercapaian CPMK/CPL sesuai kurikulum Outcome-Based Education (OBE) S2 Pendidikan Dasar UNIMEN untuk keperluan administrasi akademik.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCetakTranskrip}
                  className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-emerald-600 to-teal-700 hover:from-amber-400 hover:to-teal-600 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-2 cursor-pointer border border-amber-300/40"
                  title="Cetak Transkrip Akademik Resmi Format PDF untuk Administrasi"
                >
                  <Printer className="w-4 h-4 text-amber-200" />
                  <span>Cetak Transkrip (PDF)</span>
                </button>
              </div>
            </div>

            {/* 4 Key Summary Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/60">
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                  Total SKS Lulus
                </span>
                <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                  {transkripSummary.totalSksLulus}{' '}
                  <span className="text-xs font-semibold text-emerald-600">/ {transkripSummary.targetTotalSks} SKS</span>
                </div>
                <span className="text-[10px] text-emerald-600/80 mt-0.5 block">
                  {((transkripSummary.totalSksLulus / transkripSummary.targetTotalSks) * 100).toFixed(1)}% Kurikulum Tuntas
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/60">
                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                  Indeks Prestasi Kumulatif
                </span>
                <div className="text-2xl font-black text-amber-800 dark:text-amber-300 mt-1">
                  {transkripSummary.ipkKumulatif.toFixed(2)}{' '}
                  <span className="text-xs font-semibold text-amber-600">/ 4.00</span>
                </div>
                <span className="text-[10px] text-amber-700/80 mt-0.5 block">
                  Total Mutu: {transkripSummary.totalBobotMutu.toFixed(2)}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-200/80 dark:border-teal-800/60">
                <span className="text-[10px] font-bold text-teal-700 dark:text-teal-400 uppercase tracking-wider block">
                  Capaian CPMK OBE
                </span>
                <div className="text-2xl font-black text-teal-700 dark:text-teal-300 mt-1">
                  {transkripSummary.rataRataCpmk.toFixed(1)}%
                </div>
                <span className="text-[10px] text-teal-600/80 mt-0.5 block">
                  Rata-rata Portofolio CPMK
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/60">
                <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block">
                  Predikat Akademik
                </span>
                <div className="text-sm font-black text-indigo-800 dark:text-indigo-300 mt-2 truncate" title={transkripSummary.predikatKelulusan}>
                  {transkripSummary.predikatKelulusan}
                </div>
                <span className="text-[10px] text-indigo-600/80 mt-1 block">
                  Status: {currentMhs.status || 'Aktif'}
                </span>
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> Semester:
              </span>
              {(['all', 1, 2, 3, 4] as const).map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setTranskripSemesterFilter(sem)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    transkripSemesterFilter === sem
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {sem === 'all' ? 'Semua Semester' : `Semester ${sem}`}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari kode atau nama mata kuliah..."
                value={transkripSearch}
                onChange={(e) => setTranskripSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Table of Courses grouped by Semester */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white font-black text-[11px] uppercase tracking-wider">
                    <th className="py-3 px-3 text-center w-12">No</th>
                    <th className="py-3 px-3 text-center w-24">Kode</th>
                    <th className="py-3 px-4">Nama Mata Kuliah & Deskripsi</th>
                    <th className="py-3 px-2 text-center w-14">SKS</th>
                    <th className="py-3 px-2 text-center w-16">Nilai</th>
                    <th className="py-3 px-2 text-center w-16">Huruf</th>
                    <th className="py-3 px-2 text-center w-16">Bobot</th>
                    <th className="py-3 px-3 text-center w-24">SKS x Mutu</th>
                    <th className="py-3 px-3 text-center w-24">CPMK OBE</th>
                    <th className="py-3 px-3 text-center w-24">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {[1, 2, 3, 4]
                    .filter((sem) => transkripSemesterFilter === 'all' || transkripSemesterFilter === sem)
                    .map((sem) => {
                      const semCourses = transkripCourses.filter((c) => {
                        if (c.semester !== sem) return false;
                        if (transkripSearch.trim()) {
                          const query = transkripSearch.toLowerCase();
                          return (
                            c.kode.toLowerCase().includes(query) ||
                            c.nama.toLowerCase().includes(query)
                          );
                        }
                        return true;
                      });

                      if (semCourses.length === 0) return null;

                      const semSksTaken = semCourses.reduce((sum, c) => sum + (c.statusKelulusan !== 'Belum Diambil' ? c.sks : 0), 0);
                      const semMutuTotal = semCourses.reduce((sum, c) => sum + (c.statusKelulusan !== 'Belum Diambil' ? c.bobotSks : 0), 0);
                      const semIps = semSksTaken > 0 ? (semMutuTotal / semSksTaken).toFixed(2) : '-';

                      return (
                        <React.Fragment key={`sem-group-${sem}`}>
                          {/* Semester Group Header Row */}
                          <tr className="bg-slate-100 dark:bg-slate-800/70 font-extrabold text-slate-800 dark:text-slate-200">
                            <td colSpan={10} className="py-2.5 px-4 border-y border-slate-200 dark:border-slate-700">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase">
                                    Semester {sem}
                                  </span>
                                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Total Beban: {semCourses.reduce((sum, c) => sum + c.sks, 0)} SKS
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-xs">
                                  <span className="text-slate-500">
                                    SKS Ditempuh: <strong className="text-slate-800 dark:text-slate-200">{semSksTaken} SKS</strong>
                                  </span>
                                  <span className="text-slate-500">
                                    IPS Semester: <strong className="text-emerald-600 dark:text-emerald-400">{semIps}</strong>
                                  </span>
                                </div>
                              </div>
                            </td>
                          </tr>

                          {/* Course Rows */}
                          {semCourses.map((c, idx) => (
                            <tr
                              key={c.kode}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition"
                            >
                              <td className="py-3 px-3 text-center text-slate-400 font-medium">{idx + 1}</td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                                {c.kode}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-bold text-slate-900 dark:text-white">{c.nama}</div>
                                <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                                  <span>{c.jenis || 'Mata Kuliah Keahlian S2'}</span>
                                  {c.cplCode && (
                                    <>
                                      <span>•</span>
                                      <span className="text-teal-600 dark:text-teal-400 font-medium">Target: {c.cplCode}</span>
                                    </>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-2 text-center font-black text-slate-800 dark:text-slate-200">
                                {c.sks}
                              </td>
                              <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                                {c.nilaiAngka > 0 ? c.nilaiAngka.toFixed(1) : '-'}
                              </td>
                              <td className="py-3 px-2 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md font-black text-xs ${
                                    c.hurufMutu === 'A'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : c.hurufMutu === 'A-'
                                      ? 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                                      : c.hurufMutu === 'B+'
                                      ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300'
                                      : c.hurufMutu === 'B'
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                  }`}
                                >
                                  {c.hurufMutu}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-center font-mono text-slate-700 dark:text-slate-300">
                                {c.angkaMutu > 0 ? c.angkaMutu.toFixed(2) : '-'}
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                                {c.bobotSks > 0 ? c.bobotSks.toFixed(2) : '-'}
                              </td>
                              <td className="py-3 px-3 text-center font-mono font-extrabold text-teal-600 dark:text-teal-400">
                                {c.capaianCpmkPercent > 0 ? `${c.capaianCpmkPercent.toFixed(1)}%` : '-'}
                              </td>
                              <td className="py-3 px-3 text-center">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                                    c.statusKelulusan === 'Lulus'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : c.statusKelulusan === 'Sedang Berjalan'
                                      ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-300 animate-pulse'
                                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                  }`}
                                >
                                  {c.statusKelulusan}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Bottom Official Validity Footnote & Print Button */}
            <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-slate-500 max-w-2xl space-y-1">
                <p className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Keabsahan Dokumen Administrasi Pascasarjana
                </p>
                <p className="text-[11px] leading-relaxed">
                  Transkrip akademik sementara ini sah digunakan untuk keperluan kelengkapan beasiswa, pendaftaran sidang tesis, verifikasi kepegawaian, maupun administrasi akademik resmi dengan validasi Kaprodi & Dosen Penasihat Akademik.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCetakTranskrip}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-emerald-600 to-teal-700 hover:from-amber-300 hover:to-teal-600 text-white font-black text-xs shadow-xl transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4 text-amber-200" />
                <span>Cetak Transkrip Resmi (PDF)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. JADWAL & INTEGRASI KALENDER */}
      {activeMhsTab === 'jadwal-kalender' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Jadwal Perkuliahan Semester {currentMhs.semester} Anda
              </h2>
              <p className="text-xs text-slate-500">
                Sinkronkan langsung jadwal perkuliahan ke Google Calendar atau unduh file kalender .ics.
              </p>
            </div>

            <button
              onClick={handleDownloadMyIcs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow transition"
            >
              <Download className="w-4 h-4" /> Unduh Kalender (.ics)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mySchedules.length > 0 ? (
              mySchedules.map((j) => {
                const mk = mataKuliahList.find((m) => m.kode === j.mataKuliahKode);
                const gcalLink = getGoogleCalendarLink(activeMeeting, mk?.nama || j.mataKuliahKode, j.mataKuliahKode);

                return (
                  <div
                    key={j.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          {j.mataKuliahKode}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500">
                          Semester {j.semester}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-2">
                        {mk?.nama || j.mataKuliahKode}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {mk?.sks} SKS • {mk?.jenis}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{j.hari}, {j.waktuMulai} - {j.waktuSelesai} WITA</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500" />
                          <span>{j.ruang}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <a
                        href={gcalLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" /> + Google Calendar
                      </a>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-3 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                Tidak ada jadwal kuliah kelas khusus untuk semester {currentMhs.semester}. Anda saat ini dalam fokus penyelesaian tugas akhir riset.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. PRESENSI MANDIRI MATA KULIAH */}
      {activeMhsTab === 'presensi-saya' && (
        <div className="space-y-4 max-w-2xl">
          <div className="pb-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Formulir Presensi Mandiri Perkuliahan
            </h2>
            <p className="text-xs text-slate-500">
              Pilih pertemuan kuliah dan masukkan 6-digit kode kehadiran yang diberikan oleh dosen pengampu di kelas.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Pilih Pertemuan Perkuliahan:
              </label>
              <select
                value={selectedPertemuanNo}
                onChange={(e) => setSelectedPertemuanNo(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                {pertemuanList.map((p) => (
                  <option key={p.nomorPertemuan} value={p.nomorPertemuan}>
                    Pertemuan {p.nomorPertemuan}: {p.topik} ({p.tanggal})
                  </option>
                ))}
              </select>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1">
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                [{selectedCourseForPresensi}] Pertemuan {activeMeeting.nomorPertemuan}
              </span>
              <p className="text-slate-500">
                {activeMeeting.tanggal} • {activeMeeting.waktuMulai} WITA • {activeMeeting.ruang}
              </p>
              <p className="text-slate-500">
                Status Kelas: <strong className="text-emerald-600">{activeMeeting.status}</strong>
              </p>
            </div>

            {myAttendanceRecord ? (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Anda telah terdata {myAttendanceRecord.status.toUpperCase()} pada pertemuan ini (Metode: {myAttendanceRecord.metode}).</span>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Method Selector Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPresensiMethodTab('qr-scan')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      presensiMethodTab === 'qr-scan'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan QR Code Dinamis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresensiMethodTab('pin-code')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      presensiMethodTab === 'pin-code'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <span>Input PIN 6-Digit</span>
                  </button>
                </div>

                {/* METHOD 1: DYNAMIC QR CODE SCANNER */}
                {presensiMethodTab === 'qr-scan' && (
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
                    <div className="relative w-44 h-44 mx-auto rounded-2xl bg-slate-950 border-2 border-dashed border-emerald-500/60 overflow-hidden flex flex-col items-center justify-center p-4">
                      {isSimulatingQrScan ? (
                        <div className="space-y-2 flex flex-col items-center justify-center">
                          <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                          <span className="text-[10px] text-emerald-400 font-bold animate-pulse">Memindai Token QR...</span>
                        </div>
                      ) : (
                        <div className="space-y-2 flex flex-col items-center justify-center">
                          <Camera className="w-10 h-10 text-emerald-400 animate-pulse" />
                          <span className="text-[10px] text-slate-400 font-medium">Arahkan ke QR Code di Proyektor Dosen</span>
                        </div>
                      )}
                      {/* Laser scanner line effect */}
                      {isSimulatingQrScan && (
                        <div className="absolute inset-x-0 h-1 bg-emerald-400 shadow-[0_0_12px_#10b981] animate-bounce" />
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500">
                      Pastikan QR Code di layar proyektor atau perangkat dosen berada dalam jangkauan kamera.
                    </p>

                    <button
                      type="button"
                      disabled={isSimulatingQrScan || activeMeeting.isLocked}
                      onClick={handleStudentScanDynamicQr}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>{isSimulatingQrScan ? 'Sedang Memindai...' : 'Pindai QR Code Dinamis Sekarang'}</span>
                    </button>
                  </div>
                )}

                {/* METHOD 2: PIN CODE INPUT */}
                {presensiMethodTab === 'pin-code' && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                        Masukkan Kode PIN 6-Digit dari Dosen:
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        placeholder="Contoh: 612984"
                        className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-black text-center text-lg tracking-widest text-slate-900 dark:text-white"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleStudentSubmitPresensi}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow transition cursor-pointer"
                    >
                      Kirim Kehadiran via PIN
                    </button>
                  </div>
                )}
              </div>
            )}

            {presensiMessage && (
              <p className="text-xs text-emerald-600 font-bold text-center mt-2">
                {presensiMessage}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 3. TUGAS & PENILAIAN MAHASISWA (UNGGAH TUGAS INDIVIDU, KELOMPOK, KUIS, UTS, UAS & LIHAT NILAI) */}
      {activeMhsTab === 'unggah-tugas' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-600" /> Pengunggahan & Penilaian Tugas / Ujian Mahasiswa
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Unggah berkas Tugas Individu, Tugas Kelompok, Kuis, UTS, dan UAS. Dosen pengampu akan mengevaluasi dan memberikan nilai secara langsung.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold font-mono">
                {mySubmissions.length} Berkas Terkirim
              </span>
            </div>
          </div>

          {/* Success Banner */}
          {uploadSuccessAlert && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-3 shadow-md animate-fadeIn">
              <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              <span>Berkas penilaian Anda berhasil diunggah! Dosen pengampu telah diberi notifikasi untuk melakukan evaluasi & penilaian.</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* SEKSI DOKUMEN TUGAS KULIAH DARI DOSEN PENGAMPU (6 ASESMEN) */}
          {/* ======================================================== */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 uppercase tracking-wider">
                    Sinkronisasi Dosen & Mahasiswa
                  </span>
                  <span className="text-xs text-slate-400 font-medium">6 Kategori Asesmen OBE</span>
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-teal-600" />
                  Berkas & Panduan Tugas Kuliah dari Dosen Pengampu
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unduh lembar soal, panduan penugasan, dan rubrik penilaian (Individu, Kelompok, UTS, UAS, Proyek, Praktik) yang diunggah oleh dosen pengampu mata kuliah Anda.
                </p>
              </div>

              {/* Status Ringkasan */}
              <div className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 tabular-nums">
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  {(dokumenTugasKuliahList || []).filter((d) => isInstrumenSoalUploadedByDosen(d)).length} Dokumen Tersedia
                </span>
              </div>
            </div>

            {/* Filter Tools */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Category Pills (6 Asesmen + Semua) */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 lg:pb-0">
                {(
                  [
                    { key: 'all', label: 'Semua Kategori' },
                    { key: 'Individu', label: 'Individu' },
                    { key: 'Kelompok', label: 'Kelompok' },
                    { key: 'UTS', label: 'UTS' },
                    { key: 'UAS', label: 'UAS' },
                    { key: 'Proyek', label: 'Proyek' },
                    { key: 'Praktik', label: 'Praktik' },
                  ] as const
                ).map((cat) => {
                  const isActive = dokFilterKategori === cat.key;
                  const uploadedDocs = (dokumenTugasKuliahList || []).filter((d) =>
                    isInstrumenSoalUploadedByDosen(d)
                  );
                  const count = cat.key === 'all'
                    ? uploadedDocs.length
                    : uploadedDocs.filter((d) => d.kategori === cat.key).length;
                  return (
                    <button
                      key={cat.key}
                      onClick={() => setDokFilterKategori(cat.key as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-teal-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                        isActive ? 'bg-white/25 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Course Selector & Search */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={dokFilterMk}
                  onChange={(e) => setDokFilterMk(e.target.value)}
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">Semua Mata Kuliah</option>
                  {myCourses.map((mk) => (
                    <option key={mk.kode} value={mk.kode}>
                      [{mk.kode}] {mk.nama}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={dokSearch}
                    onChange={(e) => setDokSearch(e.target.value)}
                    placeholder="Cari tugas / dosen..."
                    className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 w-44"
                  />
                </div>
              </div>
            </div>

            {/* Grid Kartu Dokumen Tugas Kuliah */}
            {(() => {
              const filteredDokumen = (dokumenTugasKuliahList || []).filter((d) => {
                const matchCourse = dokFilterMk === 'all' || d.mataKuliahKode === dokFilterMk;
                const matchCat = dokFilterKategori === 'all' || d.kategori === dokFilterKategori;
                const matchQuery =
                  dokSearch === '' ||
                  d.judul.toLowerCase().includes(dokSearch.toLowerCase()) ||
                  d.deskripsi.toLowerCase().includes(dokSearch.toLowerCase()) ||
                  (d.dosenNama && d.dosenNama.toLowerCase().includes(dokSearch.toLowerCase())) ||
                  d.mataKuliahKode.toLowerCase().includes(dokSearch.toLowerCase());
                return matchCourse && matchCat && matchQuery;
              });

              if (filteredDokumen.length === 0) {
                return (
                  <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                    <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      Tidak ada dokumen tugas yang cocok dengan filter yang dipilih.
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Dosen pengampu mata kuliah ini belum mengunggah dokumen soal untuk kriteria tersebut.
                    </p>
                  </div>
                );
              }

              const categoryBadgeColors: Record<KategoriTugasKuliah, string> = {
                Individu: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200',
                Kelompok: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border-purple-200',
                UTS: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200',
                UAS: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border-rose-200',
                Proyek: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200',
                Praktik: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200',
              };

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredDokumen.map((dok) => {
                    const mkInfo = mataKuliahList.find((m) => m.kode === dok.mataKuliahKode);
                    const cpmkDisplay = Array.isArray(dok.cpmkTarget) ? dok.cpmkTarget.join(', ') : (dok.cpmkTarget || '');
                    return (
                      <div
                        key={dok.id}
                        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-teal-400 dark:hover:border-teal-500 transition-all shadow-sm hover:shadow-md flex flex-col justify-between space-y-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                                categoryBadgeColors[dok.kategori] || 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {dok.kategori}
                            </span>
                            <span className="text-[10px] font-mono font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/80 px-2 py-0.5 rounded-md">
                              {dok.mataKuliahKode}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-xs font-black text-slate-900 dark:text-white line-clamp-2 leading-tight">
                              {dok.judul}
                            </h4>
                            <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                              {mkInfo?.nama || dok.mataKuliahKode} • {dok.dosenNama}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px] pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                            <div>
                              <span className="text-slate-400 block font-medium">Batas Waktu:</span>
                              <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                                {dok.tenggatWaktu || '15 Mei 2026'}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-400 block font-medium">Bobot Penilaian:</span>
                              <span className="font-bold text-teal-600 dark:text-teal-400">
                                {dok.bobotPersen ? `${dok.bobotPersen}% Nilai Akhir` : 'OBE Sesuai RPS'}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            {cpmkDisplay && (
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold truncate max-w-[150px]">
                                {cpmkDisplay}
                              </span>
                            )}
                            {dok.pertemuan && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold">
                                Pertemuan P{dok.pertemuan}
                              </span>
                            )}
                            <span className="text-slate-400 ml-auto">
                              Diunduh {dok.jumlahUnduhan || 0}x
                            </span>
                          </div>

                          <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">
                            {dok.deskripsi}
                          </div>
                        </div>

                        {/* Action Buttons (Upload-Gated) */}
                        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 space-y-1.5">
                          {isInstrumenSoalUploadedByDosen(dok) ? (
                            <>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDokumenTugas(dok)}
                                  className="flex-1 py-1.5 px-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                                  title={`Unduh ${dok.namaFile}`}
                                >
                                  <Download className="w-3 h-3" />
                                  <span className="truncate">Unduh Berkas</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setSelectedDokumenPreview(dok)}
                                  className="py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-[11px] border border-slate-200 dark:border-slate-700 transition flex items-center gap-1 cursor-pointer"
                                  title="Lihat petunjuk lengkap"
                                >
                                  <FileText className="w-3 h-3 text-slate-500" />
                                  <span>Petunjuk</span>
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handlePilihTugasUntukDikerjakan(dok)}
                                className="w-full py-1.5 px-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 font-bold text-[11px] border border-emerald-300 dark:border-emerald-800 transition flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <FileUp className="w-3 h-3 text-emerald-600" />
                                <span>Kirim Jawaban untuk Tugas Ini</span>
                              </button>
                            </>
                          ) : (
                            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 text-[11px] font-medium flex items-center justify-center gap-1.5 text-center">
                              <Lock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                              <span>Menunggu Dosen Mengunggah Instrumen Soal</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Modal Pratinjau Petunjuk Dokumen Tugas */}
          {selectedDokumenPreview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 w-full max-w-xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300 uppercase">
                        Kategori: {selectedDokumenPreview.kategori}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        [{selectedDokumenPreview.mataKuliahKode}]
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-1">
                      {selectedDokumenPreview.judul}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Dosen Pengampu: <strong>{selectedDokumenPreview.dosenNama}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDokumenPreview(null)}
                    className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">Bobot</span>
                    <span className="font-black text-teal-600 dark:text-teal-400">{selectedDokumenPreview.bobotPersen || 20}%</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">Target CPMK</span>
                    <span className="font-black text-slate-800 dark:text-slate-200 text-[11px] truncate block">
                      {Array.isArray(selectedDokumenPreview.cpmkTarget) ? selectedDokumenPreview.cpmkTarget.join(', ') : (selectedDokumenPreview.cpmkTarget || 'CPMK 1')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">Pertemuan</span>
                    <span className="font-black text-slate-800 dark:text-slate-200">P{selectedDokumenPreview.pertemuan || 1}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <span className="text-[10px] text-slate-400 block font-bold">Batas Waktu</span>
                    <span className="font-black text-amber-600 text-[11px] truncate block">{selectedDokumenPreview.tenggatWaktu || '15 Mei 2026'}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    Petunjuk Pengerjaan & Deskripsi Soal:
                  </label>
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed border border-slate-200 dark:border-slate-700">
                    {selectedDokumenPreview.deskripsi}
                  </div>
                </div>

                {isInstrumenSoalUploadedByDosen(selectedDokumenPreview) ? (
                  <div className="p-3 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-600 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200 block truncate max-w-[280px]">
                          {selectedDokumenPreview.namaFile}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {selectedDokumenPreview.ukuranFile || '2.4 MB'} • Diunggah {selectedDokumenPreview.tanggalUnggah}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadDokumenTugas(selectedDokumenPreview)}
                      className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Unduh Berkas
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Berkas instrumen soal belum diunggah oleh dosen pengampu sehingga belum dapat diunduh.</span>
                  </div>
                )}

                {selectedDokumenPreview.tautanEksternal && (
                  <div className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-blue-500" />
                    <span>Tautan Pendukung:</span>
                    <a
                      href={selectedDokumenPreview.tautanEksternal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline font-bold truncate max-w-[320px]"
                    >
                      {selectedDokumenPreview.tautanEksternal}
                    </a>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedDokumenPreview(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-200"
                  >
                    Tutup
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const doc = selectedDokumenPreview;
                      setSelectedDokumenPreview(null);
                      handlePilihTugasUntukDikerjakan(doc);
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <FileUp className="w-3.5 h-3.5" /> Kerjakan & Unggah Jawaban Ini
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Form Unggah Tugas Baru */}
          <div id="form-unggah-tugas" className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 scroll-mt-20">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <FileUp className="w-4 h-4 text-emerald-600" /> Unggah Tugas / Lembar Jawaban Ujian Baru
              </h3>
              <span className="text-[11px] text-slate-400 italic">Format: PDF / Word / ZIP / Link Google Drive</span>
            </div>

            <form onSubmit={handleSimpanUnggahTugas} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pilih Mata Kuliah:
                  </label>
                  <select
                    value={tugasMkKode}
                    onChange={(e) => setTugasMkKode(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    {myCourses.map((mk) => (
                      <option key={mk.kode} value={mk.kode}>
                        [{mk.kode}] {mk.nama} ({mk.sks} SKS)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenis Penilaian:
                  </label>
                  <select
                    value={tugasJenis}
                    onChange={(e) => setTugasJenis(e.target.value as JenisPenilaian)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    <option value="Tugas Individu">Tugas Individu</option>
                    <option value="Tugas Kelompok">Tugas Kelompok / Mini Riset</option>
                    <option value="Kuis">Kuis Formatif</option>
                    <option value="UTS">Ujian Tengah Semester (UTS)</option>
                    <option value="UAS">Ujian Akhir Semester (UAS)</option>
                    <option value="Proyek">Tugas Proyek (OBE Capstone / Problem-Based)</option>
                    <option value="Praktik">Tugas Praktik / Microteaching</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pertemuan (Untuk Tugas / Kuis):
                  </label>
                  <select
                    disabled={tugasJenis === 'UTS' || tugasJenis === 'UAS'}
                    value={tugasPertemuan}
                    onChange={(e) => setTugasPertemuan(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 disabled:opacity-50"
                  >
                    {Array.from({ length: 16 }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        Pertemuan Ke-{num} {num === 8 ? '(Jadwal UTS)' : num === 16 ? '(Jadwal UAS)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Tugas / Nama Pekerjaan: *
                </label>
                <input
                  type="text"
                  required
                  value={tugasJudul}
                  onChange={(e) => setTugasJudul(e.target.value)}
                  placeholder="Contoh: Analisis Kebutuhan Desain Pembelajaran IPA Tematik Berbasis Inkuiri"
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan / Ringkasan Deskripsi untuk Dosen (Opsional):
                </label>
                <textarea
                  rows={2}
                  value={tugasDeskripsi}
                  onChange={(e) => setTugasDeskripsi(e.target.value)}
                  placeholder="Tuliskan catatan singkat pengantar tugas atau anggota kelompok jika tugas kelompok..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Dokumen / File yang Diunggah:
                  </label>
                  <input
                    type="text"
                    value={tugasNamaFile}
                    onChange={(e) => setTugasNamaFile(e.target.value)}
                    placeholder={`Misal: Tugas_${tugasJenis}_${currentMhs.nim}.pdf`}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Otomatis digenerate jika dikosongkan.</span>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tautan Eksternal (Google Drive / GitHub / Video Presentasi):
                  </label>
                  <input
                    type="url"
                    value={tugasUrlEksternal}
                    onChange={(e) => setTugasUrlEksternal(e.target.value)}
                    placeholder="https://drive.google.com/file/d/..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-2"
                >
                  <Send className="w-4 h-4" /> Unggah Tugas / Ujian Sekarang
                </button>
              </div>
            </form>
          </div>

          {/* Daftar Riwayat & Nilai Tugas yang Diunggah */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-600" /> Riwayat Unggahan & Nilai Dosen Pengampu:
              </h3>

              {/* Filter Jenis */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                <button
                  onClick={() => setTugasFilterJenis('all')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'all' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Semua ({mySubmissions.length})
                </button>
                <button
                  onClick={() => setTugasFilterJenis('Tugas Individu')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'Tugas Individu' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Individu
                </button>
                <button
                  onClick={() => setTugasFilterJenis('Tugas Kelompok')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'Tugas Kelompok' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Kelompok
                </button>
                <button
                  onClick={() => setTugasFilterJenis('Kuis')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'Kuis' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Kuis
                </button>
                <button
                  onClick={() => setTugasFilterJenis('UTS')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'UTS' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  UTS
                </button>
                <button
                  onClick={() => setTugasFilterJenis('UAS')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                    tugasFilterJenis === 'UAS' ? 'bg-emerald-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  UAS
                </button>
              </div>
            </div>

            {filteredMySubmissions.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                Belum ada berkas tugas atau lembar ujian yang diunggah untuk kategori ini.
              </div>
            ) : (
              filteredMySubmissions.map((item) => {
                const mk = mataKuliahList.find((m) => m.kode === item.mataKuliahKode);
                const badgeColor =
                  item.jenisPenilaian === 'Tugas Individu'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    : item.jenisPenilaian === 'Tugas Kelompok'
                    ? 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                    : item.jenisPenilaian === 'Kuis'
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    : item.jenisPenilaian === 'UTS'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';

                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3 hover:shadow-md transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeColor}`}>
                            {item.jenisPenilaian}
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-500">
                            [{item.mataKuliahKode}] {mk?.nama || ''}
                          </span>
                          {item.pertemuan && (
                            <span className="text-xs text-slate-400 font-semibold">
                              • Pertemuan Ke-{item.pertemuan}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            • Diunggah: {item.tanggalUnggah} ({item.waktuUnggah})
                          </span>
                        </div>

                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          {item.judul}
                        </h4>

                        {item.deskripsi && (
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {item.deskripsi}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                          {item.namaFile && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                              <FileText className="w-3.5 h-3.5 text-rose-500" /> {item.namaFile} {item.ukuranFile && `(${item.ukuranFile})`}
                            </span>
                          )}
                          {item.tautanEksternal && (
                            <a
                              href={item.tautanEksternal}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Buka Tautan Eksternal
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Nilai Status */}
                      <div className="sm:text-right shrink-0">
                        {item.status === 'Sudah Dinilai' ? (
                          <div className="space-y-1">
                            <div className="inline-flex items-baseline gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
                              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold uppercase">Nilai:</span>
                              <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                                {item.nilaiAngka}
                              </span>
                              <span className="text-xs font-black text-emerald-800 dark:text-emerald-200">
                                ({item.hurufMutu})
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 block">
                              Dinilai oleh: {item.dosenPenilaiNama || 'Dosen Pengampu'}
                            </span>
                          </div>
                        ) : item.status === 'Perlu Revisi' ? (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> Perlu Revisi
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Penilaian
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Feedback / Notes from Lecturer */}
                    {item.catatanDosen && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs bg-emerald-50/50 dark:bg-emerald-950/30 p-3.5 rounded-xl border border-emerald-100 dark:border-emerald-900/50 space-y-2.5">
                        <div>
                          <span className="font-bold text-emerald-900 dark:text-emerald-200 block mb-0.5">
                            Umpan Balik & Catatan Evaluasi Dosen:
                          </span>
                          <p className="text-emerald-800 dark:text-emerald-300 italic">
                            "{item.catatanDosen}"
                          </p>
                        </div>

                        {item.feedbackKualitatif && (
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-emerald-200/40 dark:border-emerald-800/40 text-[11px]">
                            {item.feedbackKualitatif.kelebihan && (
                              <div className="p-2 rounded-lg bg-emerald-100/60 dark:bg-emerald-900/30 text-emerald-900 dark:text-emerald-200">
                                <strong className="block text-[10px] text-emerald-700 dark:text-emerald-400 uppercase font-black">Aspek Kekuatan:</strong>
                                <span>{item.feedbackKualitatif.kelebihan}</span>
                              </div>
                            )}
                            {item.feedbackKualitatif.kelemahan && (
                              <div className="p-2 rounded-lg bg-amber-100/60 dark:bg-amber-900/30 text-amber-900 dark:text-amber-200">
                                <strong className="block text-[10px] text-amber-700 dark:text-amber-400 uppercase font-black">Perlu Diperbaiki:</strong>
                                <span>{item.feedbackKualitatif.kelemahan}</span>
                              </div>
                            )}
                            {item.feedbackKualitatif.rekomendasiTindakLanjut && (
                              <div className="p-2 rounded-lg bg-blue-100/60 dark:bg-blue-900/30 text-blue-900 dark:text-blue-200">
                                <strong className="block text-[10px] text-blue-700 dark:text-blue-400 uppercase font-black">Rekomendasi Tindak Lanjut:</strong>
                                <span>{item.feedbackKualitatif.rekomendasiTindakLanjut}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Interactive Comment Section on Assignment Submission */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setExpandedTugasCommentId(expandedTugasCommentId === item.id ? null : item.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-teal-600" />
                              <span>Diskusi & Klarifikasi Tugas</span>
                              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-extrabold">
                                {(item.komentarList || []).length}
                              </span>
                            </button>
                            <span className="text-[11px] text-slate-400">
                              Klarifikasi langsung dengan dosen pengampu
                            </span>
                          </div>

                          {/* Expanded Comment Thread */}
                          {expandedTugasCommentId === item.id && (
                            <div className="mt-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3 animate-fadeIn">
                              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                {(item.komentarList || []).length === 0 ? (
                                  <p className="text-[11px] text-slate-400 italic text-center py-2">
                                    Belum ada komentar atau klarifikasi pada tugas ini. Anda dapat menulis pertanyaan atau catatan klarifikasi kepada dosen di bawah.
                                  </p>
                                ) : (
                                  item.komentarList!.map((kom) => {
                                    const isDosen = kom.penulisRole === 'dosen';
                                    const isKaprodi = kom.penulisRole === 'kaprodi';
                                    return (
                                      <div
                                        key={kom.id}
                                        className={`p-2.5 rounded-xl text-xs space-y-1 ${
                                          isDosen
                                            ? 'bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-200 ml-4'
                                            : isKaprodi
                                            ? 'bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 ml-4'
                                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 mr-4'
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

                              {/* Input box */}
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  const txt = (mhsCommentInputMap[item.id] || '').trim();
                                  if (!txt) return;
                                  tambahKomentarTugas(item.id, {
                                    penulisId: currentMhs.id,
                                    penulisNama: currentMhs.nama,
                                    penulisRole: 'mahasiswa',
                                    pesan: txt
                                  });
                                  setMhsCommentInputMap((prev) => ({ ...prev, [item.id]: '' }));
                                }}
                                className="flex items-center gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60"
                              >
                                <input
                                  type="text"
                                  value={mhsCommentInputMap[item.id] || ''}
                                  onChange={(e) => setMhsCommentInputMap({ ...mhsCommentInputMap, [item.id]: e.target.value })}
                                  placeholder="Tulis pertanyaan, klarifikasi, atau catatan tugas ke dosen..."
                                  className="flex-1 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                                />
                                <button
                                  type="submit"
                                  disabled={!((mhsCommentInputMap[item.id] || '').trim())}
                                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>Kirim</span>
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
        </div>
      )}

      {/* 4. RPS & SILABUS PERKULIAHAN OBE (LIHAT & UNDUH RESMI) */}
      {activeMhsTab === 'rps-kuliah' && (
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-xs font-bold border border-emerald-500/30">
                Kurikulum OBE KKNI Level 8 • Pascasarjana UNIMEN
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">
                Rencana Pembelajaran Semester (RPS) & Silabus Kuliah
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-2xl">
                Dokumen resmi RPS yang telah disusun oleh Dosen Pengampu dan divalidasi oleh Ketua Program Studi (Dr. Masnur, S.Pd., M.Pd.). Dapat langsung dilihat atau diunduh dalam format PDF resmi dengan kop surat universitas.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 text-center shrink-0">
              <span className="text-[10px] uppercase font-bold text-emerald-200 block">Mata Kuliah Semester Ini</span>
              <span className="text-2xl font-black text-white">{myCourses.length} MK</span>
              <span className="text-[11px] text-emerald-200/80 block mt-0.5">Tervalidasi & Siap Diunduh</span>
            </div>
          </div>

          {/* Grid Daftar RPS Mata Kuliah Mahasiswa */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myCourses.map((c) => {
              const pengampuList = c.dosenPengampuIds
                .map((id) => dosenList.find((d) => d.id === id))
                .filter(Boolean);
              const koord = dosenList.find((d) => d.id === c.koordinatorId);

              const isTervalidasi = c.statusValidasiRps === 'Tervalidasi Kaprodi';
              const isMenunggu = c.statusValidasiRps === 'Menunggu Validasi Kaprodi';
              const isRevisi = c.statusValidasiRps === 'Perlu Revisi';

              return (
                <div
                  key={c.kode}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400">
                            [{c.kode}]
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
                            {c.sks} SKS • Smt {c.semester}
                          </span>
                        </div>
                        <h3 className="text-base font-black text-slate-900 dark:text-white mt-1 leading-snug">
                          {c.nama}
                        </h3>
                        {c.konsentrasi && (
                          <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-800 dark:text-teal-300">
                            Konsentrasi: {c.konsentrasi}
                          </span>
                        )}
                      </div>

                      {/* Status Badge */}
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1 ${
                          isTervalidasi
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                            : isMenunggu
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 animate-pulse'
                            : isRevisi
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-300'
                        }`}
                      >
                        {isTervalidasi && <CheckCircle2 className="w-3 h-3" />}
                        {isMenunggu && <Clock className="w-3 h-3" />}
                        {isRevisi && <AlertCircle className="w-3 h-3" />}
                        {c.statusValidasiRps || 'Belum Diunggah'}
                      </span>
                    </div>

                    {/* Dosen Pengampu Info */}
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Dosen Pengampu:
                      </span>
                      <p className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {pengampuList.length > 0
                          ? pengampuList.map((d) => `${d?.nama}, ${d?.gelar}`).join('; ')
                          : koord ? `${koord.nama}, ${koord.gelar}` : 'Dosen Pengampu'}
                      </p>
                      {koord && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
                          Koordinator MK: {koord.nama}, {koord.gelar}
                        </span>
                      )}
                    </div>

                    {/* Rincian Berkas RPS (Upload-Gated) */}
                    {isRpsUploadedByDosen(c) && c.rpsFile ? (
                      <div className="text-xs space-y-1.5 p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                          <FileText className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="truncate">{c.rpsFile.namaFile}</span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Versi: <strong>{c.rpsFile.versiRps || '1.0'}</strong> • Diunggah: {c.rpsFile.tanggalUnggah} ({c.rpsFile.diunggahOlehNama || 'Dosen Pengampu'})
                        </p>
                        {c.catatanValidasiRps && (
                          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 italic pt-1 border-t border-emerald-200/50 dark:border-emerald-900/50">
                            <strong>Catatan Kaprodi:</strong> "{c.catatanValidasiRps}"
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                        <span>RPS belum diunggah oleh dosen pengampu — akses lihat & unduh terbuka setelah diunggah.</span>
                      </div>
                    )}

                    {/* Capaian Pembelajaran CPMK Ringkas */}
                    {c.cpmkList && c.cpmkList.length > 0 && (
                      <div className="text-xs">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                          Ketercapaian CPMK OBE:
                        </span>
                        <div className="space-y-1">
                          {c.cpmkList.slice(0, 2).map((cp) => (
                            <div key={cp.id} className="text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-1">
                              <span className="font-bold text-emerald-600 shrink-0">[{cp.kode}]:</span>
                              <span className="line-clamp-1">{cp.deskripsi}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Action Download / View Buttons (Upload-Gated) */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">
                      Format PDF Resmi UNIMEN
                    </span>

                    {isRpsUploadedByDosen(c) && c.rpsFile ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {c.rpsFile.fileDataUrl && (
                          <button
                            type="button"
                            onClick={() => downloadDataUrlFile(c.rpsFile!.fileDataUrl!, c.rpsFile!.namaFile)}
                            className="px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>File Asli</span>
                          </button>
                        )}
                        {(c.rpsFile.tautanRps || c.rpsFile.fileUrl) && (
                          <a
                            href={c.rpsFile.tautanRps || c.rpsFile.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1"
                          >
                            <ExternalLink className="w-3 h-3 text-slate-500" />
                            <span>Tautan Cloud</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => printRpsMataKuliahDocument(c, dosenList)}
                          className={`px-4 py-2 rounded-xl font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer ${
                            isTervalidasi
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20'
                              : 'bg-teal-600 hover:bg-teal-700 text-white'
                          }`}
                          title="Lihat atau unduh dokumen resmi RPS dalam format PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Lihat / Unduh RPS (PDF)</span>
                        </button>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 text-xs font-semibold">
                        <Lock className="w-3 h-3" />
                        <span>Terkunci (Belum Diunggah)</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. PENDAFTARAN UJIAN TUGAS AKHIR */}
      {activeMhsTab === 'daftar-ujian' && (
        <div className="space-y-4 max-w-3xl">
          <div className="pb-2">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Pendaftaran Ujian Tugas Akhir (Tesis & Rekognisi Artikel)
            </h2>
            <p className="text-xs text-slate-500">
              Daftarkan diri Anda untuk ujian seminar proposal, hasil, sidang tutup, atau ajukan rekognisi publikasi jurnal.
            </p>
          </div>

          {/* Switcher Tesis / Rekognisi */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              onClick={() => setPendaftaranJalur('tesis')}
              className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                pendaftaranJalur === 'tesis'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Award className="w-4 h-4" /> 1. Pendaftaran Jalur Tesis
            </button>
            <button
              onClick={() => setPendaftaranJalur('rekognisi')}
              className={`py-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                pendaftaranJalur === 'rekognisi'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <FileCheck className="w-4 h-4" /> 2. Pendaftaran Rekognisi Publikasi
            </button>
          </div>

          {pendaftaranJalur === 'tesis' ? (
            /* Formulir Pendaftaran Tesis */
            <form onSubmit={handleSubmitDaftarTesis} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pilih Tahapan Ujian Tesis:
                </label>
                <select
                  value={tahapTesis}
                  onChange={(e) => setTahapTesis(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="sempro">1. Seminar Proposal Tesis (MKPKP013218)</option>
                  <option value="semhas">2. Seminar Hasil dan Diseminasi Publikasi Ilmiah (MKPKP014220)</option>
                  <option value="tutup">3. Ujian Tutup / Sidang Tesis (MKPKP014619)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Tesis:
                </label>
                <textarea
                  rows={2}
                  required
                  value={judulTesisInput}
                  onChange={(e) => setJudulTesisInput(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              {tahapTesis === 'sempro' && (
                <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-purple-900 dark:text-purple-200">
                    <input
                      type="checkbox"
                      checked={persetujuanEtik}
                      onChange={(e) => setPersetujuanEtik(e.target.checked)}
                      className="rounded text-purple-600 focus:ring-purple-500"
                    />
                    Saya menyatakan proposal telah lolos persetujuan etik penelitian.
                  </label>
                </div>
              )}

              {tahapTesis === 'semhas' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Persentase Kemiripan Uji Turnitin (%):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={turnitinScore}
                    onChange={(e) => setTurnitinScore(Number(e.target.value))}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                  <span className="text-[10px] text-slate-400 block mt-0.5">Syarat kelulusan semhas maksimal 20.0%</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow transition"
              >
                Kirim Formulir Pendaftaran Ujian Tesis
              </button>
            </form>
          ) : (
            /* Formulir Pendaftaran Rekognisi Artikel */
            <form onSubmit={handleSubmitDaftarRekognisi} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Artikel yang Diterbitkan:
                </label>
                <textarea
                  rows={2}
                  required
                  value={judulArtikelInput}
                  onChange={(e) => setJudulArtikelInput(e.target.value)}
                  placeholder="Judul artikel ilmiah..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Jurnal Ilmiah:
                  </label>
                  <input
                    type="text"
                    required
                    value={namaJurnalInput}
                    onChange={(e) => setNamaJurnalInput(e.target.value)}
                    placeholder="Contoh: Jurnal Prima Edukasia"
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Indeks Akreditasi Jurnal:
                  </label>
                  <select
                    value={indeksJurnalInput}
                    onChange={(e) => setIndeksJurnalInput(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="Sinta 1">Sinta 1</option>
                    <option value="Sinta 2">Sinta 2</option>
                    <option value="Scopus Q1">Scopus Q1</option>
                    <option value="Scopus Q2">Scopus Q2</option>
                    <option value="Scopus Q3">Scopus Q3</option>
                    <option value="WoS / ESCI">WoS / ESCI</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nomor Surat LoA (Letter of Acceptance):
                  </label>
                  <input
                    type="text"
                    required
                    value={nomorLoaInput}
                    onChange={(e) => setNomorLoaInput(e.target.value)}
                    placeholder="Contoh: LOA/JPE-UNY/VIII/2026/041"
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tautan DOI / Publikasi Online (Opsional):
                  </label>
                  <input
                    type="text"
                    value={urlDoiInput}
                    onChange={(e) => setUrlDoiInput(e.target.value)}
                    placeholder="https://doi.org/..."
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow transition"
              >
                Kirim Pengajuan Rekognisi Artikel Ilmiah
              </button>
            </form>
          )}
        </div>
      )}

      {/* 6. PEMBIMBINGAN AKADEMIK & PERKEMBANGAN (DOSEN PA) */}

      {activeMhsTab === 'bimbingan-pa' && (
        <div className="space-y-6">
          {/* Header & Action Bar */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-cyan-900 via-teal-900 to-slate-900 text-white shadow-xl relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-56 h-56 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-cyan-500/30 text-cyan-200 text-xs font-black border border-cyan-400/40 flex items-center gap-1.5 shadow-sm">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-300" /> Terintegrasi Otomatis Dosen PA
                  </span>
                  <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-200 text-xs font-bold border border-teal-400/30">
                    Kurikulum Magister OBE 2025/2026+
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Pembimbingan Akademik & Monitoring Perkembangan
                </h2>
                <p className="text-xs sm:text-sm text-cyan-100/90 max-w-2xl leading-relaxed">
                  Layanan bimbingan terpadu dengan <strong>Dosen Penasihat Akademik (PA)</strong> untuk pengawalan rencana studi KRS, evaluasi capaian IPS/IPK, riset tesis/rekognisi, hingga kesiapan yudisium tepat waktu.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsBimbinganModalOpen(true)}
                  className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 text-slate-950 font-black text-xs shadow-lg transition flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-slate-950" /> Ajukan Konsultasi PA
                </button>
                <button
                  type="button"
                  onClick={handleCetakKartuBimbingan}
                  className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-cyan-300" /> Cetak Kartu Bimbingan (.PDF)
                </button>
              </div>
            </div>
          </div>

          {/* Dosen Penasihat Akademik (PA) Card */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-500 text-white flex items-center justify-center text-xl font-black shadow-md flex-shrink-0">
                  {currentDosenPa.nama.charAt(0)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 text-[10px] font-black uppercase tracking-wider">
                      Dosen Penasihat Akademik
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Aktif Terhubung
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                    {currentDosenPa.nama}, {currentDosenPa.gelar}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    NIDN: {currentDosenPa.nidn} • Bidang Kepakaran: {currentDosenPa.keahlian}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                {currentDosenPa.email && (
                  <a
                    href={`mailto:${currentDosenPa.email}`}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition"
                  >
                    <Mail className="w-3.5 h-3.5 text-cyan-500" /> {currentDosenPa.email}
                  </a>
                )}
                {currentDosenPa.telepon && (
                  <span className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-500" /> {currentDosenPa.telepon}
                  </span>
                )}
                <div className="px-3 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 font-bold">
                  Prodi S2 Pendidikan Dasar
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <Info className="w-4 h-4 text-cyan-500 flex-shrink-0" />
              <span>
                Dosen PA ditugaskan oleh program studi untuk memantau kelancaran studi Anda dari awal perkuliahan hingga yudisium. Setiap pengajuan bimbingan akan ternotifikasi langsung ke Dosen PA.
              </span>
            </div>
          </div>

          {/* Perkembangan Akademik & Progress Tracker */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  Perkembangan & Rekam Jejak Akademik Mahasiswa
                </h3>
                <p className="text-xs text-slate-500">
                  Ringkasan capaian SKS, IPK Kumulatif, dan tahapan studi program magister.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                Status: {myPerkembangan.statusStudi}
              </span>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                  IPK Kumulatif
                </span>
                <div className="text-2xl sm:text-3xl font-black text-cyan-600 dark:text-cyan-400 flex items-baseline gap-1">
                  {myPerkembangan.ipkKumulatif.toFixed(2)}
                  <span className="text-xs text-slate-400 font-normal">/ 4.00</span>
                </div>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-50 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300">
                  Predikat: {myPerkembangan.statusStudi}
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                    Beban SKS Lulus
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-teal-600 dark:text-teal-400 flex items-baseline gap-1">
                    {myPerkembangan.totalSksLulus}
                    <span className="text-xs text-slate-400 font-normal">/ {myPerkembangan.targetTotalSks} SKS</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 block">
                    Progres: {myPerkembangan.persentaseSelesai.toFixed(1)}% tuntas
                  </span>
                </div>

                {/* Mini Circular Progress Badge */}
                <div className="relative flex items-center justify-center shrink-0" title={`${myPerkembangan.persentaseSelesai.toFixed(1)}% tuntas`}>
                  <svg width="52" height="52" className="transform -rotate-90">
                    <circle
                      cx="26"
                      cy="26"
                      r="20"
                      stroke="currentColor"
                      strokeWidth="5"
                      fill="transparent"
                      className="text-slate-200 dark:text-slate-800"
                    />
                    <circle
                      cx="26"
                      cy="26"
                      r="20"
                      stroke="#0d9488"
                      strokeWidth="5"
                      strokeLinecap="round"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 20}
                      strokeDashoffset={2 * Math.PI * 20 - (Math.min(myPerkembangan.persentaseSelesai, 100) / 100) * (2 * Math.PI * 20)}
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <span className="absolute text-[10px] font-black text-teal-600 dark:text-teal-400">
                    {Math.round(myPerkembangan.persentaseSelesai)}%
                  </span>
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                  Rekomendasi SKS Dosen PA
                </span>
                <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
                  {myPerkembangan.rekomendasiSksSemesterDepan || 6} SKS
                </div>
                <span className="text-[10px] text-slate-500 block">
                  Batas studi semester berikutnya
                </span>
              </div>

              <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block uppercase">
                  Sesi Bimbingan
                </span>
                <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {myBimbinganList.length} Sesi
                </div>
                <span className="text-[10px] text-slate-500 block">
                  {myBimbinganList.filter((b) => b.status === 'Disetujui Dosen PA' || b.status === 'Selesai').length} telah diverifikasi PA
                </span>
              </div>
            </div>

            {/* Catatan Evaluasi PA Box */}
            {myPerkembangan.catatanEvaluasiPa && (
              <div className="p-4 rounded-2xl bg-cyan-50/60 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/60 flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-cyan-600 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-cyan-950 dark:text-cyan-200">
                      Catatan Evaluasi Periodik Dosen PA:
                    </span>
                    <span className="text-[10px] text-cyan-700 dark:text-cyan-400">
                      Update: {myPerkembangan.tanggalUpdateTerakhir || 'Terbaru'}
                    </span>
                  </div>
                  <p className="text-xs text-cyan-900 dark:text-cyan-300 italic">
                    "{myPerkembangan.catatanEvaluasiPa}"
                  </p>
                </div>
              </div>
            )}

            {/* Milestones Roadmap Progress */}
            <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-cyan-500" />
                Tahapan Roadmap Kelulusan Magister (S2) Pendidikan Dasar
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                {(myPerkembangan.milestones || []).map((m, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl border transition ${
                      m.status === 'Selesai'
                        ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                        : m.status === 'Berjalan'
                        ? 'bg-cyan-50/50 dark:bg-cyan-950/20 border-cyan-200 dark:border-cyan-800/50 ring-2 ring-cyan-500/20'
                        : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                        Semester {m.semester}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          m.status === 'Selesai'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                            : m.status === 'Berjalan'
                            ? 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300 animate-pulse'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>

                    <h5 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                      {m.tahap}
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {m.keterangan}
                    </p>
                    {m.tanggalSelesai && (
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-2">
                        ✓ Tuntas: {m.tanggalSelesai}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sesi & Riwayat Bimbingan Akademik */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  Riwayat & Pengajuan Konsultasi Bimbingan Akademik
                </h3>
                <p className="text-xs text-slate-500">
                  Daftar konsultasi bimbingan akademik Anda bersama Dosen Penasihat Akademik ({currentDosenPa.nama}, {currentDosenPa.gelar}).
                </p>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={filterBimbinganSemester}
                  onChange={(e) => setFilterBimbinganSemester(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">Semua Semester</option>
                  <option value="1">Semester 1</option>
                  <option value="2">Semester 2</option>
                  <option value="3">Semester 3</option>
                  <option value="4">Semester 4</option>
                </select>

                <select
                  value={filterBimbinganKategori}
                  onChange={(e) => setFilterBimbinganKategori(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  <option value="all">Semua Kategori</option>
                  <option value="Perencanaan KRS & SKS">Perencanaan KRS & SKS</option>
                  <option value="Evaluasi Hasil Studi & IPK">Evaluasi Hasil Studi & IPK</option>
                  <option value="Pemilihan Konsentrasi S2">Pemilihan Konsentrasi S2</option>
                  <option value="Kendala Perkuliahan & Solusi">Kendala Perkuliahan & Solusi</option>
                  <option value="Persiapan Proposal & Riset Tesis">Persiapan Proposal & Riset Tesis</option>
                  <option value="Diseminasi & Publikasi Rekognisi">Diseminasi & Publikasi Rekognisi</option>
                  <option value="Kesiapan Ujian & Kelulusan">Kesiapan Ujian & Kelulusan</option>
                </select>
              </div>
            </div>

            {/* List Riwayat */}
            {filteredBimbinganList.length === 0 ? (
              <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400 mx-auto flex items-center justify-center">
                  <BookmarkCheck className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-white">
                  Belum Ada Catatan Bimbingan Sesuai Filter
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Silakan ajukan konsultasi pertama Anda dengan Dosen PA untuk mendiskusikan rencana studi, KRS, atau riset tesis Anda.
                </p>
                <button
                  type="button"
                  onClick={() => setIsBimbinganModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold transition shadow"
                >
                  <PlusCircle className="w-4 h-4" /> Ajukan Bimbingan Baru
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBimbinganList.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 hover:border-cyan-400/50 transition"
                  >
                    {/* Header Item */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-extrabold">
                          Semester {item.semester}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 text-xs font-bold">
                          {item.kategori}
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {item.tanggalKonsultasi} {item.waktuKonsultasi && `• ${item.waktuKonsultasi}`}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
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
                              : 'bg-yellow-100 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-700'
                          }`}
                        >
                          {item.status === 'Disetujui Dosen PA' && <CheckCircle className="w-3.5 h-3.5" />}
                          {item.status === 'Diajukan' && <Clock className="w-3.5 h-3.5" />}
                          {item.status}
                        </span>

                        {item.status === 'Diajukan' && (
                          <button
                            type="button"
                            title="Hapus pengajuan ini"
                            onClick={() => {
                              if (window.confirm('Yakin ingin membatalkan pengajuan bimbingan ini?')) {
                                hapusBimbinganAkademik(item.id);
                              }
                            }}
                            className="p-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Topik & Catatan Mahasiswa */}
                    <div className="space-y-2">
                      <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {item.topik}
                      </h4>
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                        <span className="font-bold text-slate-500 dark:text-slate-400 block text-[11px]">
                          Catatan Konsultasi Mahasiswa:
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

                    {/* Verifikasi & Respon Dosen PA */}
                    {item.catatanDosenPa ? (
                      <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-xs font-black">
                              PA
                            </div>
                            <span className="text-xs font-black text-emerald-950 dark:text-emerald-200">
                              Feedback & Rekomendasi Dosen PA ({currentDosenPa.nama}, {currentDosenPa.gelar}):
                            </span>
                          </div>
                          {item.tanggalVerifikasi && (
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                              Diverifikasi: {item.tanggalVerifikasi}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed italic pl-8">
                          "{item.catatanDosenPa}"
                        </p>
                        {item.rekomendasiSksBerikutnya !== undefined && item.rekomendasiSksBerikutnya > 0 && (
                          <div className="pl-8 pt-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                            ★ Rekomendasi Beban Studi Berikutnya: <strong>{item.rekomendasiSksBerikutnya} SKS</strong>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                        <span>
                          Sesi ini telah diajukan dan sedang menunggu review serta persetujuan resmi dari <strong>Dosen PA ({currentDosenPa.nama})</strong>.
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 8. LOGBOOK BIMBINGAN TESIS (PROGRES MINGGUAN & UNGGAHAN DRAFT BAB) */}
      {activeMhsTab === 'logbook-tesis' && (
        <div className="space-y-6">
          {/* Header Banner Logbook Tesis */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 shadow-xl border border-indigo-800/40">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Logbook Bimbingan Tesis
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                    Tahap: {myTesis?.statusTahap || 'Penelitian & Penulisan Naskah'}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-slate-800/80 text-slate-300 text-xs font-bold border border-slate-700">
                    Semester {currentMhs.semester}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  Logbook Monitoring & Konsultasi Tesis Magister
                </h2>
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block mb-1">
                    Judul Riset Tesis:
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-100 italic leading-relaxed">
                    "{myTesis?.judulTesis || 'Integrasi Moderasi Beragama dalam Kurikulum PAI Berbasis Outcome-Based Education di Era Digital'}"
                  </p>
                </div>
              </div>

              {/* Dosen Pembimbing Summary Cards */}
              <div className="flex flex-col sm:flex-row gap-3 min-w-[320px]">
                <div className="flex-1 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-[10px] font-black uppercase text-indigo-200">Pembimbing Utama (1)</span>
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
                    {myPembimbing1.nama}, {myPembimbing1.gelar}
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                    NIDN: {myPembimbing1.nidn}
                  </div>
                </div>

                <div className="flex-1 p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    <span className="text-[10px] font-black uppercase text-indigo-200">Pembimbing Pendamping (2)</span>
                  </div>
                  <div className="text-xs font-extrabold text-white truncate">
                    {myPembimbing2.nama}, {myPembimbing2.gelar}
                  </div>
                  <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                    NIDN: {myPembimbing2.nidn}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* KPI Mini Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                <FileSignature className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Total Logbook</span>
                <div className="text-lg font-black text-slate-900 dark:text-white">
                  {myLogbookList.length} <span className="text-xs font-normal text-slate-500">Minggu</span>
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
                  {myLogbookList.filter((l) => l.statusReview === 'Disetujui Pembimbing' || l.statusReview === 'Selesai & Lanjut Bab Berikutnya').length} <span className="text-xs font-normal text-slate-500">Entri</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Menunggu / Revisi</span>
                <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                  {myLogbookList.filter((l) => l.statusReview === 'Menunggu Review' || l.statusReview === 'Revisi Diperlukan' || l.statusReview === 'Sedang Direview').length} <span className="text-xs font-normal text-slate-500">Entri</span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5">
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold block">Draft Bab Terakhir</span>
                <div className="text-xs font-black text-slate-900 dark:text-white truncate max-w-[140px]" title={myLogbookList[0]?.babTarget || 'Belum ada'}>
                  {myLogbookList[0]?.babTarget ? myLogbookList[0].babTarget.split(':')[0] : 'Bab I'}
                </div>
              </div>
            </div>
          </div>

          {/* Action Bar & Filter */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookmarkCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Riwayat & Progres Bimbingan Mingguan
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Catat kemajuan riset mingguan, unggah dokumen draft bab tesis, dan diskusikan feedback dengan dosen pembimbing.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCetakLogbookTesis}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  <Printer className="w-4 h-4 text-slate-500" /> Cetak Logbook (.PDF)
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogbookModalOpen(true)}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" /> + Catat Progres Mingguan
                </button>
              </div>
            </div>

            {/* Filter Section */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                <Filter className="w-3.5 h-3.5" /> Filter Logbook:
              </div>

              <select
                value={filterLogbookBab}
                onChange={(e) => setFilterLogbookBab(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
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

              <select
                value={filterLogbookStatus}
                onChange={(e) => setFilterLogbookStatus(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <option value="all">Semua Status Review</option>
                <option value="Disetujui Pembimbing">Disetujui Pembimbing</option>
                <option value="Selesai & Lanjut Bab Berikutnya">Selesai & Lanjut Bab</option>
                <option value="Menunggu Review">Menunggu Review</option>
                <option value="Sedang Direview">Sedang Direview</option>
                <option value="Revisi Diperlukan">Revisi Diperlukan</option>
              </select>

              {(filterLogbookBab !== 'all' || filterLogbookStatus !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterLogbookBab('all');
                    setFilterLogbookStatus('all');
                  }}
                  className="text-xs text-rose-500 hover:text-rose-600 font-bold underline cursor-pointer"
                >
                  Reset Filter
                </button>
              )}
            </div>
          </div>

          {/* Logbook Timeline & Cards List */}
          <div className="space-y-4">
            {filteredLogbookList.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 mx-auto flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <h4 className="text-base font-extrabold text-slate-800 dark:text-white">
                  Belum Ada Catatan Logbook Bimbingan
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Mulai catat progres bimbingan mingguan pertama Anda bersama Dosen Pembimbing Utama & Pendamping.
                </p>
                <button
                  type="button"
                  onClick={() => setIsLogbookModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-md hover:bg-indigo-700 transition cursor-pointer"
                >
                  + Catat Progres Mingguan Sekarang
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredLogbookList.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition space-y-5"
                  >
                    {/* Top Row: Week badge, Bab target, Date, Status */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="px-3 py-1 rounded-xl bg-indigo-600 text-white text-xs font-black shadow-sm">
                          Minggu Ke-{entry.mingguKe}
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-extrabold border border-slate-200 dark:border-slate-700">
                          {entry.babTarget}
                        </span>
                        <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                          <Calendar className="w-3.5 h-3.5" /> {entry.tanggal}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Target Pembimbing Badge */}
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold border border-indigo-200 dark:border-indigo-800">
                          Tujuan: {entry.targetPembimbing}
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

                    {/* Progress Bar of Target Chapter */}
                    <div>
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Progres Capaian Bab Target:</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-mono">{entry.progresPersen}%</span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            entry.progresPersen >= 100
                              ? 'bg-emerald-500'
                              : entry.progresPersen >= 70
                              ? 'bg-indigo-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, entry.progresPersen))}%` }}
                        />
                      </div>
                    </div>

                    {/* Content Details: Kegiatan, Kendala, Rencana Depan */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Kegiatan Mingguan */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <CheckSquare className="w-3.5 h-3.5 text-indigo-500" /> Progres Kegiatan Mingguan
                        </span>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {entry.kegiatanDilakukan}
                        </p>
                      </div>

                      {/* Kendala / Pertanyaan Riset */}
                      <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40 space-y-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Kendala / Hal yang Dikonsultasikan
                        </span>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed italic">
                          {entry.kendalaDihadapi || 'Tidak ada kendala spesifik yang dilaporkan.'}
                        </p>
                      </div>

                      {/* Rencana Minggu Depan */}
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-indigo-500" /> Rencana Kerja Minggu Depan
                        </span>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {entry.rencanaMingguDepan}
                        </p>
                      </div>
                    </div>

                    {/* Unggahan Draft Bab (Berkas Dokumen) */}
                    {entry.namaDraftFile && (
                      <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-indigo-600 text-white shadow-sm flex-shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-indigo-950 dark:text-indigo-200">
                                {entry.namaDraftFile}
                              </span>
                              {entry.versiDraft && (
                                <span className="px-2 py-0.5 rounded-md bg-indigo-200 dark:bg-indigo-800 text-indigo-900 dark:text-indigo-100 text-[10px] font-mono font-bold">
                                  {entry.versiDraft}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              Ukuran: {entry.ukuranFile || '2.4 MB'} • Diunggah saat pelaporan progres
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              showToast({
                                title: 'Mengunduh Draft Bab Tesis',
                                message: `Menyiapkan unduhan berkas ${entry.namaDraftFile}...`,
                                variant: 'info',
                                category: 'tugas-akhir',
                              });
                            }}
                            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" /> Unduh Draft
                          </button>
                          {entry.urlDraftFile && (
                            <a
                              href={entry.urlDraftFile}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Buka Google Docs
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Feedback & Review Dosen Pembimbing */}
                    {entry.feedbackDosen ? (
                      <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-emerald-600 text-white">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                            <span className="text-xs font-black text-emerald-950 dark:text-emerald-200">
                              Feedback Resmi: {entry.dosenReviewerNama || 'Dosen Pembimbing'} ({entry.dosenReviewerRole || 'Pembimbing 1'})
                            </span>
                          </div>
                          {entry.tanggalReview && (
                            <span className="text-[11px] text-emerald-800 dark:text-emerald-300 font-mono">
                              Tanggal Review: {entry.tanggalReview}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed italic pl-7">
                          "{entry.feedbackDosen}"
                        </p>

                        {entry.catatanRevisi && (
                          <div className="pl-7 pt-1 text-xs text-rose-700 dark:text-rose-300 font-medium">
                            <strong>Catatan Revisi:</strong> {entry.catatanRevisi}
                          </div>
                        )}

                        {entry.rekomendasiTindakLanjut && (
                          <div className="pl-7 pt-1 text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                            <strong>Rekomendasi Tindak Lanjut:</strong> {entry.rekomendasiTindakLanjut}
                          </div>
                        )}

                        {entry.parafDigital && (
                          <div className="pl-7 pt-2 flex items-center gap-2 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-200/80 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 flex items-center gap-1.5">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                              Tervalidasi & Diparaf Digital oleh {entry.dosenReviewerNama || 'Dosen Pembimbing'}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                        <span>
                          Entri logbook minggu ke-{entry.mingguKe} ini telah diajukan dan sedang menunggu review serta umpan balik dari <strong>{entry.targetPembimbing}</strong>.
                        </span>
                      </div>
                    )}

                    {/* Thread Diskusi & Kolom Komentar Feedback Interaktif */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setExpandedLogbookId(expandedLogbookId === entry.id ? null : entry.id)}
                          className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1.5 cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Diskusi & Komentar Bimbingan ({(entry.komentarList || []).length} tanggapan)
                          <span className="text-[10px] text-slate-400">
                            {expandedLogbookId === entry.id ? '▲ Tutup' : '▼ Lihat'}
                          </span>
                        </button>

                        {/* Hapus Action if status still Menunggu Review */}
                        {entry.statusReview === 'Menunggu Review' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(`Hapus catatan logbook minggu ke-${entry.mingguKe}?`)) {
                                hapusLogbookTesis(entry.id);
                              }
                            }}
                            className="text-[11px] text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Hapus Entri
                          </button>
                        )}
                      </div>

                      {/* Expanded Comments Thread */}
                      {expandedLogbookId === entry.id && (
                        <div className="pl-2 sm:pl-4 space-y-3 pt-2">
                          {/* List of comments */}
                          {(entry.komentarList || []).length === 0 ? (
                            <p className="text-xs text-slate-400 italic">
                              Belum ada tanggapan komentar. Anda dapat menuliskan pertanyaan atau catatan tambahan di bawah ini.
                            </p>
                          ) : (
                            <div className="space-y-2.5">
                              {(entry.komentarList || []).map((kom) => (
                                <div
                                  key={kom.id}
                                  className={`p-3 rounded-2xl text-xs space-y-1 ${
                                    kom.penulisRole === 'mahasiswa'
                                      ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 ml-4'
                                      : 'bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 mr-4'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                          kom.penulisRole === 'mahasiswa'
                                            ? 'bg-indigo-200 dark:bg-indigo-800 text-indigo-900 dark:text-indigo-100'
                                            : 'bg-emerald-200 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100'
                                        }`}
                                      >
                                        {kom.penulisRole === 'mahasiswa' ? 'Mahasiswa' : kom.dosenRole || 'Dosen Pembimbing'}
                                      </span>
                                      <span className="font-bold text-slate-800 dark:text-slate-200">
                                        {kom.penulisNama}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      {kom.tanggal} • {kom.waktu}
                                    </span>
                                  </div>
                                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed pt-0.5">
                                    {kom.pesan}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* New comment input */}
                          <div className="flex items-center gap-2 pt-1">
                            <input
                              type="text"
                              placeholder="Tuliskan pertanyaan, tanggapan, atau catatan ke pembimbing..."
                              value={komentarInputMap[entry.id] || ''}
                              onChange={(e) =>
                                setKomentarInputMap((prev) => ({
                                  ...prev,
                                  [entry.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleKirimKomentarLogbook(entry.id);
                                }
                              }}
                              className="flex-1 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleKirimKomentarLogbook(entry.id)}
                              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition flex items-center gap-1 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" /> Kirim
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 9. VISUAL TRACKING & MILESTONE MONITORING TESIS */}
      {activeMhsTab === 'milestone-tesis' && (
        <StudentThesisMilestoneTracker
          mahasiswaId={currentMhs.id}
          onNavigateToTab={(tab) => {
            if (tab === 'logbook') setActiveMhsTab('logbook-tesis');
            else if (tab === 'daftar-ujian') setActiveMhsTab('daftar-ujian');
          }}
        />
      )}

      {/* 10. REPOSITORI RESMI DOKUMEN DIGITAL TESIS & REKOGNISI */}
      {activeMhsTab === 'repositori-dokumen' && (
        <StudentDocumentRepositoryView
          targetMahasiswaId={currentMhs.id}
          title="Repositori Berkas Digital Tesis & Rekognisi Mahasiswa"
          description="Penyimpanan digital terakreditasi dan aman untuk naskah lengkap tesis (PDF), artikel rekognisi jurnal Sinta/Scopus, surat penerimaan (LoA), dan sertifikat kemiripan Turnitin."
        />
      )}

      {/* 10. EVALUASI DOSEN OLEH MAHASISWA (EDOM) SETIAP SEMESTER */}
      {activeMhsTab === 'evaluasi-edom' && <MahasiswaEdomView />}

      {/* 11. KARYA INOVATIF & PUBLIKASI MAHASISWA S2 (SINTA 2, SINTA 3 & PATEN HKI) */}
      {activeMhsTab === 'karya-publikasi-hki' && <MahasiswaKaryaPublikasiHkiDashboard />}

      {/* 12. JURNAL AKADEMIK (UNGGAH DRAFT TESIS & ARTIKEL BERKALA DENGAN KONTROL VERSI) */}
      {activeMhsTab === 'jurnal-akademik' && <JurnalAkademikModule role="mahasiswa" />}

      {/* 13. SURVEI PELAYANAN AKADEMIK & PEMAHAMAN VISI KEILMUAN PRODI */}
      {activeMhsTab === 'survei-kepuasan' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMhsSurveyInstrument('pelayanan')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                mhsSurveyInstrument === 'pelayanan'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Instrumen 3: Survei Pelayanan Akademik (23 Butir)
            </button>
            <button
              type="button"
              onClick={() => setMhsSurveyInstrument('visi')}
              className={`px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer ${
                mhsSurveyInstrument === 'visi'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Compass className="w-4 h-4" />
              Instrumen 2: Pemahaman Visi Keilmuan Prodi (17 Butir)
            </button>
          </div>

          {mhsSurveyInstrument === 'pelayanan' ? (
            <MahasiswaSurveiKepuasanView defaultKelompok="Mahasiswa" />
          ) : (
            <SurveiVisiKeilmuanView mode="fill" defaultStakeholder="Mahasiswa" />
          )}
        </div>
      )}

      {/* MODAL POPUP: AJUKAN KONSULTASI BIMBINGAN AKADEMIK (DOSEN PA) */}
      {isBimbinganModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-cyan-100 dark:bg-cyan-950 text-cyan-600 dark:text-cyan-400">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Ajukan Konsultasi Dosen Penasihat Akademik (PA)
                  </h3>
                  <span className="text-xs text-slate-500 block">
                    Dosen PA: <strong>{currentDosenPa.nama}, {currentDosenPa.gelar}</strong>
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBimbinganModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Info Box */}
            <div className="p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-800 text-xs flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400 flex-shrink-0 mt-0.5" />
              <div className="text-cyan-950 dark:text-cyan-200 leading-relaxed">
                Pengajuan ini akan terintegrasi otomatis ke portal Dosen Penasihat Akademik Anda. Dosen PA akan memverifikasi dan memberikan umpan balik rekomendasi studi serta SKS.
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSimpanPengajuanBimbingan} className="space-y-3.5 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Semester Perkuliahan <span className="text-rose-500">*</span>:
                  </label>
                  <select
                    value={bimbinganSemester}
                    onChange={(e) => setBimbinganSemester(Number(e.target.value) as 1 | 2 | 3 | 4)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value={1}>Semester 1 (Ganjil)</option>
                    <option value={2}>Semester 2 (Genap)</option>
                    <option value={3}>Semester 3 (Ganjil)</option>
                    <option value={4}>Semester 4 (Genap)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Metode Konsultasi <span className="text-rose-500">*</span>:
                  </label>
                  <select
                    value={bimbinganMetode}
                    onChange={(e) => setBimbinganMetode(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    <option value="Tatap Muka">Tatap Muka (Luring di Ruang PA)</option>
                    <option value="Daring (Online)">Daring (Online / Video Call)</option>
                    <option value="Hybrid">Hybrid (Kombinasi)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kategori Pembimbingan <span className="text-rose-500">*</span>:
                </label>
                <select
                  value={bimbinganKategori}
                  onChange={(e) => setBimbinganKategori(e.target.value as BimbinganCategory)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-cyan-900 dark:text-cyan-200"
                >
                  <option value="Perencanaan KRS & SKS">Perencanaan KRS & SKS</option>
                  <option value="Evaluasi Hasil Studi & IPK">Evaluasi Hasil Studi & IPK</option>
                  <option value="Pemilihan Konsentrasi S2">Pemilihan Konsentrasi S2 (IPA, Matematika, Bahasa, PKn)</option>
                  <option value="Kendala Perkuliahan & Solusi">Kendala Perkuliahan & Solusi Studi</option>
                  <option value="Persiapan Proposal & Riset Tesis">Persiapan Proposal & Riset Tesis</option>
                  <option value="Diseminasi & Publikasi Rekognisi">Diseminasi & Publikasi Rekognisi Jurnal Bereputasi</option>
                  <option value="Kesiapan Ujian & Kelulusan">Kesiapan Ujian Akhir, Beban 47 SKS & Kelulusan</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Topik Pokok Konsultasi <span className="text-rose-500">*</span>:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Konsultasi Pengambilan SKS Semester 2 dan Draf Proposal Tesis"
                  value={bimbinganTopik}
                  onChange={(e) => setBimbinganTopik(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan / Pokok Masalah yang Dikonsultasikan <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  rows={3}
                  required
                  value={bimbinganCatatan}
                  onChange={(e) => setBimbinganCatatan(e.target.value)}
                  placeholder="Jelaskan secara rinci progres studi, rencana akademik, atau kendala yang dihadapi untuk didiskusikan bersama Dosen PA..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Rencana Target / Tindak Lanjut Mahasiswa (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Menyiapkan instrumen riset dan mendaftar ujian Sempro bulan depan"
                  value={bimbinganTarget}
                  onChange={(e) => setBimbinganTarget(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Dokumen / Tautan Lampiran Pendukung (Opsional):
                </label>
                <input
                  type="text"
                  placeholder="Contoh: https://drive.google.com/file/d/draf-krs-proposal.pdf"
                  value={bimbinganLampiran}
                  onChange={(e) => setBimbinganLampiran(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsBimbinganModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Ajukan Konsultasi ke Dosen PA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL POPUP: CATAT PROGRES MINGGUAN & UNGGAH DRAFT BAB TESIS */}
      {isLogbookModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Catat Progres Mingguan & Unggah Draft Bab
                  </h3>
                  <span className="text-xs text-slate-500 block">
                    Bimbingan Tesis Terstruktur • Magister PAI Pascasarjana
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLogbookModalOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Banner Info Pembimbing */}
            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-xs flex items-start gap-3">
              <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
              <div className="text-indigo-950 dark:text-indigo-200 leading-relaxed">
                Entri logbook ini akan terkirim langsung ke dashboard <strong>{myPembimbing1.nama}</strong> (Pembimbing 1) dan <strong>{myPembimbing2.nama}</strong> (Pembimbing 2) untuk diberikan catatan evaluasi serta paraf verifikasi bimbingan mingguan.
              </div>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSimpanLogbookEntry} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Minggu Ke */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Minggu Ke <span className="text-rose-500">*</span>:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    required
                    value={logbookMingguKe}
                    onChange={(e) => setLogbookMingguKe(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  />
                </div>

                {/* Semester */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Semester <span className="text-rose-500">*</span>:
                  </label>
                  <select
                    value={logbookSemester}
                    onChange={(e) => setLogbookSemester(Number(e.target.value) as 1 | 2 | 3 | 4)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <option value={1}>Semester 1</option>
                    <option value={2}>Semester 2</option>
                    <option value={3}>Semester 3</option>
                    <option value={4}>Semester 4</option>
                  </select>
                </div>

                {/* Target Pembimbing */}
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Ditujukan Ke <span className="text-rose-500">*</span>:
                  </label>
                  <select
                    value={logbookTargetPembimbing}
                    onChange={(e) => setLogbookTargetPembimbing(e.target.value as 'Pembimbing 1' | 'Pembimbing 2' | 'Kedua Pembimbing')}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <option value="Kedua Pembimbing">Kedua Pembimbing (1 & 2)</option>
                    <option value="Pembimbing 1">Pembimbing 1 ({myPembimbing1.nama.split(' ')[0]})</option>
                    <option value="Pembimbing 2">Pembimbing 2 ({myPembimbing2.nama.split(' ')[0]})</option>
                  </select>
                </div>
              </div>

              {/* Bab Target */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Bab / Bagian Target Bimbingan <span className="text-rose-500">*</span>:
                </label>
                <select
                  required
                  value={logbookBabTarget}
                  onChange={(e) => setLogbookBabTarget(e.target.value as BabTesis)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold cursor-pointer"
                >
                  <option value="Bab I: Pendahuluan & Latar Belakang">Bab I: Pendahuluan & Latar Belakang Masalah</option>
                  <option value="Bab II: Kajian Pustaka & Kerangka Teori">Bab II: Kajian Pustaka, Teori & Hipotesis</option>
                  <option value="Bab III: Metode Penelitian & Instrumen">Bab III: Metodologi Penelitian & Instrumen Riset</option>
                  <option value="Bab IV: Hasil Penelitian & Analisis Data">Bab IV: Temuan Riset & Analisis Data Lapangan</option>
                  <option value="Bab V: Pembahasan & Temuan Riset">Bab V: Pembahasan & Integrasi Keilmuan PAI</option>
                  <option value="Bab VI: Penutup, Simpulan & Rekomendasi">Bab VI: Kesimpulan, Implikasi & Saran</option>
                  <option value="Instrumen Penelitian & Uji Validitas">Instrumen Penelitian & Uji Validitas / Expert Judgement</option>
                  <option value="Manuskrip Jurnal / Artikel Publikasi">Manuskrip Jurnal / Artikel Publikasi Internasional/Sinta</option>
                  <option value="Full Draft Tesis Lengkap">Full Draft Naskah Tesis Lengkap</option>
                </select>
              </div>

              {/* Slider Progres Capaian */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700 dark:text-slate-300">Estimasi Progres Bab Ini:</span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white font-mono">{logbookProgresPersen}% Selesai</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={logbookProgresPersen}
                  onChange={(e) => setLogbookProgresPersen(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              {/* Pencatatan Kegiatan Progres Mingguan */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pencatatan Progres Kegiatan Mingguan <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Contoh: Menyelesaikan draft Bab II sub-bab kerangka berpikir moderasi beragama, mereduksi kutipan jurnal bereputasi 5 tahun terakhir, dan mengintegrasikan ayat-ayat Al-Qur'an terkait."
                  value={logbookKegiatan}
                  onChange={(e) => setLogbookKegiatan(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              {/* Kendala & Catatan Khusus */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kendala / Pertanyaan Riset untuk Pembimbing (Opsional):
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Membutuhkan arahan pembimbing terkait pemilihan instrumen triangulasi data kualitatif pada bab metodologi riset."
                  value={logbookKendala}
                  onChange={(e) => setLogbookKendala(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              {/* Target Rencana Kerja Minggu Berikutnya */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Rencana Progres / Target Minggu Depan <span className="text-rose-500">*</span>:
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Contoh: Finalisasi instrumen pedoman wawancara mendalam dan menyusun draft Bab III rancangan penelitian."
                  value={logbookRencanaMingguDepan}
                  onChange={(e) => setLogbookRencanaMingguDepan(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              {/* Bagian Unggahan Draft Bab Dokumen */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/80 space-y-3">
                <span className="text-xs font-black text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5 uppercase tracking-wider">
                  <FileUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Unggahan Dokumen Draft Bab (Word / PDF)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Nama Berkas Draft:
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Draft_Bab2_KajianPustaka_Ahmad.docx"
                      value={logbookNamaDraftFile}
                      onChange={(e) => setLogbookNamaDraftFile(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                      Versi Draft:
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: v1.0 atau v2.1-Revisi"
                      value={logbookVersiDraft}
                      onChange={(e) => setLogbookVersiDraft(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                    />
                  </div>
                </div>

                {/* Quick File Preset buttons */}
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                    Pilih Cepat Contoh Dokumen Draft:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { name: `Draft_${logbookBabTarget.split(':')[0].replace(/ /g, '_')}_Naskah.docx`, size: '2.8 MB' },
                      { name: `Revisi_${logbookBabTarget.split(':')[0].replace(/ /g, '_')}_v2.docx`, size: '3.1 MB' },
                      { name: 'Naskah_Lengkap_Tesis_Draft_Akhir.pdf', size: '5.4 MB' },
                    ].map((f, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setLogbookNamaDraftFile(f.name);
                          setLogbookUkuranDraftFile(f.size);
                          setLogbookVersiDraft(`v1.${i}`);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:border-indigo-400 transition cursor-pointer"
                      >
                        📄 {f.name} ({f.size})
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Tautan Google Docs / Cloud Drive (Opsional):
                  </label>
                  <input
                    type="url"
                    placeholder="https://docs.google.com/document/d/..."
                    value={logbookUrlDraftFile}
                    onChange={(e) => setLogbookUrlDraftFile(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLogbookModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Simpan & Kirim ke Dosen Pembimbing
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
