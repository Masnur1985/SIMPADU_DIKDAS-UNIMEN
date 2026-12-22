import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  UnggahanTugasMahasiswa,
  JenisPenilaian,
  FeedbackKualitatif,
  RubrikItem
} from '../types';
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  Award,
  Filter,
  Search,
  MessageSquare,
  Sparkles,
  BookOpen,
  User,
  Calendar,
  Send,
  Eye,
  Edit3,
  ThumbsUp,
  AlertTriangle,
  Lightbulb,
  FileCheck,
  Layers,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  BarChart2,
  TrendingUp,
  PieChart,
  Info,
  HelpCircle
} from 'lucide-react';
import { printPdfDocument } from '../utils/export';

interface UnifiedGradingInterfaceProps {
  initialCourseKode?: string;
  allowRoleSwitchPreview?: boolean;
}

export const UnifiedGradingInterface: React.FC<UnifiedGradingInterfaceProps> = ({
  initialCourseKode,
  allowRoleSwitchPreview = true
}) => {
  const {
    userRole,
    activeUserId,
    dosenList,
    mahasiswaList,
    mataKuliahList,
    selectedCourseKode,
    setSelectedCourseKode,
    unggahanTugasList,
    tambahUnggahanTugas,
    nilaiUnggahanTugas
  } = useApp();

  // Current identity
  const currentDosen = dosenList.find((d) => d.id === activeUserId) || dosenList[0];
  const currentMhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];

  // Effective course
  const effectiveCourseKode = initialCourseKode || selectedCourseKode || mataKuliahList[0]?.kode || 'MKPKP011301';
  const activeCourse = mataKuliahList.find((m) => m.kode === effectiveCourseKode) || mataKuliahList[0];

  // Perspective mode: If user is dosen/kaprodi/admin, default to 'lecturer'. If mahasiswa, default to 'student'.
  const isLecturerRole = userRole === 'dosen' || userRole === 'kaprodi' || userRole === 'admin' || userRole === 'direktur';
  const [viewPerspective, setViewPerspective] = useState<'student' | 'lecturer'>(
    isLecturerRole ? 'lecturer' : 'student'
  );

  // Filters & Search
  const [filterJenis, setFilterJenis] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterPertemuan, setFilterPertemuan] = useState<string>('all');

  // Student upload form state
  const [uploadMkKode, setUploadMkKode] = useState<string>(effectiveCourseKode);
  const [uploadJenis, setUploadJenis] = useState<JenisPenilaian>('Tugas Individu');
  const [uploadPertemuan, setUploadPertemuan] = useState<number>(3);
  const [uploadJudul, setUploadJudul] = useState<string>('');
  const [uploadDeskripsi, setUploadDeskripsi] = useState<string>('');
  const [uploadNamaFile, setUploadNamaFile] = useState<string>('');
  const [uploadTautanEksternal, setUploadTautanEksternal] = useState<string>('');
  const [uploadAlertSuccess, setUploadAlertSuccess] = useState<boolean>(false);
  const [isUploadFormExpanded, setIsUploadFormExpanded] = useState<boolean>(false);

  // Detailed view & Grading modal state
  const [selectedTugasDetail, setSelectedTugasDetail] = useState<UnggahanTugasMahasiswa | null>(null);
  const [isGradingModalOpen, setIsGradingModalOpen] = useState<boolean>(false);
  const [targetTugasToGrade, setTargetTugasToGrade] = useState<UnggahanTugasMahasiswa | null>(null);

  // Lecturer Grading inputs: Numeric + Qualitative Feedback
  const [gradeNilaiAngka, setGradeNilaiAngka] = useState<number>(88);
  const [gradeStatus, setGradeStatus] = useState<'Sudah Dinilai' | 'Perlu Revisi'>('Sudah Dinilai');
  const [gradeCatatanUmum, setGradeCatatanUmum] = useState<string>('');
  
  // Structured qualitative feedback
  const [feedbackKelebihan, setFeedbackKelebihan] = useState<string>('');
  const [feedbackKelemahan, setFeedbackKelemahan] = useState<string>('');
  const [feedbackRekomendasi, setFeedbackRekomendasi] = useState<string>('');
  const [feedbackOrisinalitas, setFeedbackOrisinalitas] = useState<string>('');
  const [feedbackMetodologi, setFeedbackMetodologi] = useState<string>('');

  // Rubric items state
  const [rubrikScores, setRubrikScores] = useState<RubrikItem[]>([
    { aspek: 'Kedalaman Teori & Paradigma Pedagogik', bobotPersen: 30, skor: 88, deskripsi: 'Analisis konsep teoretis & kerangka literatur' },
    { aspek: 'Kualitas Analisis & Sintesis Kritis', bobotPersen: 30, skor: 86, deskripsi: 'Kemampuan sintesis gagasan kontekstual di SD' },
    { aspek: 'Struktur Sistematika, Format & Sitasi', bobotPersen: 20, skor: 90, deskripsi: 'Kepatuhan format APA 7th & tata tulis ilmiah' },
    { aspek: 'Ketercapaian Indikator CPMK', bobotPersen: 20, skor: 88, deskripsi: 'Pencapaian capaian pembelajaran mata kuliah' },
  ]);

  // Recalculate weighted rubric score
  const handleUpdateRubrikScore = (index: number, newScore: number) => {
    const nextRubrik = [...rubrikScores];
    nextRubrik[index].skor = newScore;
    setRubrikScores(nextRubrik);

    const totalWeighted = nextRubrik.reduce((acc, curr) => acc + (curr.skor * (curr.bobotPersen / 100)), 0);
    setGradeNilaiAngka(Math.round(totalWeighted * 10) / 10);
  };

  // Open grading modal for a specific submission
  const handleOpenGradeModal = (tugas: UnggahanTugasMahasiswa) => {
    setTargetTugasToGrade(tugas);
    setGradeNilaiAngka(tugas.nilaiAngka || 85);
    setGradeStatus((tugas.status as any) || 'Sudah Dinilai');
    setGradeCatatanUmum(tugas.catatanDosen || '');

    // Qualitative feedback
    setFeedbackKelebihan(tugas.feedbackKualitatif?.kelebihan || 'Argumentasi konseptual dipaparkan secara lugas dengan referensi terkini.');
    setFeedbackKelemahan(tugas.feedbackKualitatif?.kelemahan || 'Perlu memperkuat elaborasi implementasi praktis di ruang kelas SD.');
    setFeedbackRekomendasi(tugas.feedbackKualitatif?.rekomendasiTindakLanjut || 'Tinjau kembali instrumen refleksi dan tautkan dengan sintaks pembelajaran aktif.');
    setFeedbackOrisinalitas(tugas.feedbackKualitatif?.aspekOrisinalitas || 'Indeks kemiripan aman (< 15%), gagasan orisinal.');
    setFeedbackMetodologi(tugas.feedbackKualitatif?.aspekMetodologi || 'Pendekatan analisis kualitatif deskriptif tepat sasaran.');

    if (tugas.rubrikPenilaian && tugas.rubrikPenilaian.length > 0) {
      setRubrikScores(tugas.rubrikPenilaian);
    }
    setIsGradingModalOpen(true);
  };

  // Submit Lecturer Grade & Qualitative Feedback
  const handleSaveLecturerGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetTugasToGrade) return;

    const feedbackKualitatif: FeedbackKualitatif = {
      kelebihan: feedbackKelebihan.trim() || undefined,
      kelemahan: feedbackKelemahan.trim() || undefined,
      rekomendasiTindakLanjut: feedbackRekomendasi.trim() || undefined,
      aspekOrisinalitas: feedbackOrisinalitas.trim() || undefined,
      aspekMetodologi: feedbackMetodologi.trim() || undefined,
    };

    nilaiUnggahanTugas(
      targetTugasToGrade.id,
      gradeNilaiAngka,
      gradeCatatanUmum.trim() || 'Telah dievaluasi oleh dosen pengampu mata kuliah.',
      currentDosen.id,
      currentDosen.nama,
      gradeStatus,
      rubrikScores,
      feedbackKualitatif
    );

    setIsGradingModalOpen(false);
    setTargetTugasToGrade(null);
  };

  // Student upload submission handler
  const handleStudentUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadJudul.trim()) {
      alert('Judul tugas atau pekerjaan wajib diisi!');
      return;
    }

    tambahUnggahanTugas({
      mataKuliahKode: uploadMkKode,
      mahasiswaId: currentMhs.id,
      jenisPenilaian: uploadJenis,
      pertemuan: (uploadJenis === 'Tugas Individu' || uploadJenis === 'Tugas Kelompok' || uploadJenis === 'Kuis') ? uploadPertemuan : undefined,
      judul: uploadJudul.trim(),
      deskripsi: uploadDeskripsi.trim() || undefined,
      namaFile: uploadNamaFile.trim() || `${uploadJenis.replace(/\s+/g, '_')}_${currentMhs.nim}.pdf`,
      ukuranFile: '2.4 MB',
      tautanEksternal: uploadTautanEksternal.trim() || undefined,
    });

    setUploadJudul('');
    setUploadDeskripsi('');
    setUploadNamaFile('');
    setUploadTautanEksternal('');
    setIsUploadFormExpanded(false);
    setUploadAlertSuccess(true);
    setTimeout(() => setUploadAlertSuccess(false), 5000);
  };

  // Filter submissions list
  const allSubmissions = unggahanTugasList || [];
  const filteredSubmissions = allSubmissions.filter((item) => {
    // In student view: only show submissions belonging to current student
    if (viewPerspective === 'student' && item.mahasiswaId !== currentMhs.id) {
      return false;
    }

    // In lecturer view: filter by active course
    if (viewPerspective === 'lecturer' && item.mataKuliahKode !== effectiveCourseKode) {
      return false;
    }

    // Assessment type filter
    if (filterJenis !== 'all' && item.jenisPenilaian !== filterJenis) {
      return false;
    }

    // Status filter
    if (filterStatus !== 'all' && item.status !== filterStatus) {
      return false;
    }

    // Pertemuan filter
    if (filterPertemuan !== 'all' && String(item.pertemuan) !== filterPertemuan) {
      return false;
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const mhs = mahasiswaList.find((m) => m.id === item.mahasiswaId);
      const matchTitle = item.judul.toLowerCase().includes(q);
      const matchMhs = mhs ? mhs.nama.toLowerCase().includes(q) || mhs.nim.includes(q) : false;
      const matchDesc = item.deskripsi ? item.deskripsi.toLowerCase().includes(q) : false;
      if (!matchTitle && !matchMhs && !matchDesc) return false;
    }

    return true;
  });

  // Export summary print
  const handlePrintSummary = () => {
    const html = `
      <div class="doc-title">
        <h4>REKAPITULASI PENILAIAN TUGAS & UJIAN MAHASISWA</h4>
        <p>Mata Kuliah: <strong>[${activeCourse.kode}] ${activeCourse.nama}</strong></p>
        <span>Program Studi Magister (S2) Pendidikan Dasar • Pascasarjana UNIMEN</span>
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>No</th>
            <th>NIM</th>
            <th>Nama Mahasiswa</th>
            <th>Jenis Penilaian</th>
            <th>Judul Tugas / Lembar Ujian</th>
            <th>Nilai</th>
            <th>Mutu</th>
            <th>Status</th>
            <th>Catatan Kualitatif Dosen</th>
          </tr>
        </thead>
        <tbody>
          ${filteredSubmissions.map((t, idx) => {
            const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
            return `
              <tr>
                <td style="text-align: center;">${idx + 1}</td>
                <td style="text-align: center;">${mhs?.nim || '-'}</td>
                <td><strong>${mhs?.nama || '-'}</strong></td>
                <td>${t.jenisPenilaian}</td>
                <td>${t.judul}</td>
                <td style="text-align: center; font-weight: bold;">${t.nilaiAngka !== undefined ? t.nilaiAngka : '-'}</td>
                <td style="text-align: center; font-weight: bold;">${t.hurufMutu || '-'}</td>
                <td>${t.status}</td>
                <td><em>${t.catatanDosen || '-'}</em></td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
    printPdfDocument(`Rekap_Penilaian_Tugas_${activeCourse.kode}`, html);
  };

  // Summary counts
  const totalSubmissions = filteredSubmissions.length;
  const gradedCount = filteredSubmissions.filter((x) => x.status === 'Sudah Dinilai').length;
  const pendingCount = filteredSubmissions.filter((x) => x.status === 'Menunggu Penilaian').length;
  const revisionCount = filteredSubmissions.filter((x) => x.status === 'Perlu Revisi').length;

  // VISUAL DASHBOARD SUMMARY: Class average trends and grade distributions per assignment type
  const [isVisualAnalyticsOpen, setIsVisualAnalyticsOpen] = useState<boolean>(true);
  const [selectedAnalyticsType, setSelectedAnalyticsType] = useState<JenisPenilaian | 'Semua'>('Semua');

  const courseSubmissions = allSubmissions.filter((s) => s.mataKuliahKode === effectiveCourseKode);
  const assignmentCategories: JenisPenilaian[] = ['Tugas Individu', 'Tugas Kelompok', 'Kuis', 'UTS', 'UAS'];

  // Aggregate stats per category
  const categoryStats = assignmentCategories.map((cat) => {
    const items = courseSubmissions.filter((s) => s.jenisPenilaian === cat);
    const graded = items.filter((s) => s.status === 'Sudah Dinilai' && s.nilaiAngka !== undefined);
    const avg = graded.length > 0
      ? Math.round((graded.reduce((acc, curr) => acc + (curr.nilaiAngka || 0), 0) / graded.length) * 10) / 10
      : 0;

    const highest = graded.length > 0 ? Math.max(...graded.map((s) => s.nilaiAngka || 0)) : 0;
    const lowest = graded.length > 0 ? Math.min(...graded.map((s) => s.nilaiAngka || 0)) : 0;

    // Distribution: A (>=85), B+ (80-84.9), B (70-79.9), <70
    const gradeA = graded.filter((s) => (s.nilaiAngka || 0) >= 85).length;
    const gradeBPlus = graded.filter((s) => (s.nilaiAngka || 0) >= 80 && (s.nilaiAngka || 0) < 85).length;
    const gradeB = graded.filter((s) => (s.nilaiAngka || 0) >= 70 && (s.nilaiAngka || 0) < 80).length;
    const gradeBelowB = graded.filter((s) => (s.nilaiAngka || 0) < 70).length;

    return {
      category: cat,
      totalCount: items.length,
      gradedCount: graded.length,
      pendingCount: items.filter((s) => s.status === 'Menunggu Penilaian').length,
      revisionCount: items.filter((s) => s.status === 'Perlu Revisi').length,
      average: avg,
      highest,
      lowest,
      distribution: {
        A: gradeA,
        BPlus: gradeBPlus,
        B: gradeB,
        belowB: gradeBelowB
      }
    };
  });

  // Overall class average across all evaluated tasks
  const allGradedInCourse = courseSubmissions.filter((s) => s.status === 'Sudah Dinilai' && s.nilaiAngka !== undefined);
  const overallClassAverage = allGradedInCourse.length > 0
    ? Math.round((allGradedInCourse.reduce((acc, curr) => acc + (curr.nilaiAngka || 0), 0) / allGradedInCourse.length) * 10) / 10
    : 0;

  // Active category stats for deep-dive
  const activeDetailedStats = selectedAnalyticsType === 'Semua'
    ? {
        category: 'Semua Kategori Asesmen',
        totalCount: courseSubmissions.length,
        gradedCount: allGradedInCourse.length,
        average: overallClassAverage,
        highest: allGradedInCourse.length > 0 ? Math.max(...allGradedInCourse.map((s) => s.nilaiAngka || 0)) : 0,
        lowest: allGradedInCourse.length > 0 ? Math.min(...allGradedInCourse.map((s) => s.nilaiAngka || 0)) : 0,
        distribution: {
          A: allGradedInCourse.filter((s) => (s.nilaiAngka || 0) >= 85).length,
          BPlus: allGradedInCourse.filter((s) => (s.nilaiAngka || 0) >= 80 && (s.nilaiAngka || 0) < 85).length,
          B: allGradedInCourse.filter((s) => (s.nilaiAngka || 0) >= 70 && (s.nilaiAngka || 0) < 80).length,
          belowB: allGradedInCourse.filter((s) => (s.nilaiAngka || 0) < 70).length
        }
      }
    : categoryStats.find((c) => c.category === selectedAnalyticsType) || categoryStats[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-teal-800 via-emerald-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-700/60 text-teal-200 text-xs font-bold border border-teal-500/30">
              Antarmuka Penilaian Terpadu (Unified Grading)
            </span>
            <span className="px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-mono">
              OBE KKNI Level 8 • 5 Kategori Asesmen
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">
            Penyerahan & Penilaian Tugas Mahasiswa Terpadu
          </h1>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-2xl">
            Satu portal lengkap untuk pengunggahan berkas oleh mahasiswa (Tugas Individu, Kelompok, Kuis, UTS, UAS) serta pemberian nilai angka dan umpan balik kualitatif komprehensif oleh dosen pengampu.
          </p>
        </div>

        {/* Perspective Switcher for flexible viewing */}
        {allowRoleSwitchPreview && (
          <div className="bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shrink-0">
            <span className="text-[10px] text-teal-200 uppercase font-bold block mb-1 text-center">
              Mode Tampilan Antarmuka:
            </span>
            <div className="grid grid-cols-2 gap-1 bg-black/20 p-1 rounded-xl">
              <button
                onClick={() => setViewPerspective('student')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  viewPerspective === 'student'
                    ? 'bg-emerald-500 text-white shadow'
                    : 'text-teal-200 hover:text-white'
                }`}
              >
                <User className="w-3.5 h-3.5" /> Mahasiswa
              </button>
              <button
                onClick={() => setViewPerspective('lecturer')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                  viewPerspective === 'lecturer'
                    ? 'bg-teal-500 text-white shadow'
                    : 'text-teal-200 hover:text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" /> Dosen Pengampu
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Success Alert */}
      {uploadAlertSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-3 shadow-md animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>Berkas tugas berhasil diunggah! Dosen pengampu telah menerima notifikasi dan siap memberikan umpan balik kualitatif serta nilai angka.</span>
        </div>
      )}

      {/* Top Controls: Course Selector, Metrics & Actions */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Course Selector Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm md:col-span-2 flex flex-col justify-between">
          <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1">
            Mata Kuliah Aktif:
          </label>
          <select
            value={effectiveCourseKode}
            onChange={(e) => setSelectedCourseKode(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500"
          >
            {mataKuliahList.map((m) => (
              <option key={m.kode} value={m.kode}>
                [{m.kode}] {m.nama} • Semester {m.semester} ({m.sks} SKS)
              </option>
            ))}
          </select>
          <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
            <span>Dosen Pengampu: <strong>{currentDosen.nama}</strong></span>
            <span className="font-mono text-teal-600 font-bold">{activeCourse.kode}</span>
          </div>
        </div>

        {/* Submission Stat Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Total Berkas Terdata
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white">
              {totalSubmissions}
            </span>
            <span className="text-xs text-emerald-600 font-bold">
              {gradedCount} Dinilai
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all"
              style={{ width: `${totalSubmissions > 0 ? (gradedCount / totalSubmissions) * 100 : 0}%` }}
            />
          </div>
        </div>

        {/* Pending & Revision Stat */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Perlu Penanganan
          </span>
          <div className="flex items-center gap-3 mt-2">
            <div className="flex-1">
              <span className="text-xl font-black text-amber-600 dark:text-amber-400 block">
                {pendingCount}
              </span>
              <span className="text-[10px] text-slate-400">Menunggu</span>
            </div>
            <div className="flex-1 border-l border-slate-100 dark:border-slate-800 pl-3">
              <span className="text-xl font-black text-rose-600 dark:text-rose-400 block">
                {revisionCount}
              </span>
              <span className="text-[10px] text-slate-400">Revisi</span>
            </div>
          </div>
          <button
            onClick={handlePrintSummary}
            className="mt-2 w-full py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center justify-center gap-1.5"
          >
            <Printer className="w-3 h-3 text-teal-600" /> Cetak Rekap PDF
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* VISUAL DASHBOARD SUMMARY: CLASS AVERAGE TRENDS & GRADE DISTRIBUTIONS     */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                <BarChart2 className="w-4 h-4" />
              </span>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Dashboard Analisis Nilai Kelas & Distribusi Capaian
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau tren rata-rata kelas, sebaran mutu (A, B+, B), serta gap performa untuk setiap jenis asesmen ({activeCourse.nama}).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsVisualAnalyticsOpen(!isVisualAnalyticsOpen)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5"
            >
              {isVisualAnalyticsOpen ? (
                <>Sembunyikan Grafik <ChevronUp className="w-4 h-4" /></>
              ) : (
                <>Tampilkan Analisis <ChevronDown className="w-4 h-4" /></>
              )}
            </button>
          </div>
        </div>

        {isVisualAnalyticsOpen && (
          <div className="space-y-6 animate-fadeIn">
            {/* Quick Category Metric Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {/* Overall Pill */}
              <div
                onClick={() => setSelectedAnalyticsType('Semua')}
                className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                  selectedAnalyticsType === 'Semua'
                    ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 shadow-sm ring-1 ring-teal-500'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                  <span>Semua Tugas</span>
                  <span className="w-2 h-2 rounded-full bg-teal-500" />
                </div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-xl font-black text-slate-900 dark:text-white">
                    {overallClassAverage || '-'}
                  </span>
                  <span className="text-[10px] font-bold text-teal-600">Rerata</span>
                </div>
                <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                  {allGradedInCourse.length} dari {courseSubmissions.length} dinilai
                </span>
              </div>

              {/* Individual Category Cards */}
              {categoryStats.map((stat) => {
                const isSelected = selectedAnalyticsType === stat.category;
                const dotColor =
                  stat.category === 'Tugas Individu'
                    ? 'bg-blue-500'
                    : stat.category === 'Tugas Kelompok'
                    ? 'bg-purple-500'
                    : stat.category === 'Kuis'
                    ? 'bg-amber-500'
                    : stat.category === 'UTS'
                    ? 'bg-rose-500'
                    : 'bg-emerald-500';

                return (
                  <div
                    key={stat.category}
                    onClick={() => setSelectedAnalyticsType(stat.category)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 shadow-sm ring-1 ring-teal-500'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase">
                      <span className="truncate">{stat.category.replace('Tugas ', '')}</span>
                      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-xl font-black text-slate-900 dark:text-white">
                        {stat.average || '-'}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {stat.average >= 85 ? 'A' : stat.average >= 80 ? 'B+' : stat.average >= 70 ? 'B' : '-'}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                      {stat.gradedCount}/{stat.totalCount} dinilai
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Visual Charts: 2-Column Grid (Trend Comparison & Grade Distribution) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Visual Average Trend Chart by Assignment Type (7 cols) */}
              <div className="lg:col-span-7 p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                      <TrendingUp className="w-4 h-4 text-teal-600" />
                      Komparasi Rata-Rata Capaian Tiap Jenis Penilaian
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Ambang Batas Minimum Kelulusan Magister (B = 70.0) • Batas Pujian (A = 85.0)
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    Target OBE &gt; 80.0
                  </span>
                </div>

                {/* SVG & HTML Visual Bar Chart */}
                <div className="space-y-3 pt-2">
                  {categoryStats.map((item) => {
                    const pct = Math.min(100, Math.max(0, item.average));
                    const isPassed = item.average >= 70;
                    const barColor =
                      item.category === 'Tugas Individu'
                        ? 'from-blue-600 to-cyan-500'
                        : item.category === 'Tugas Kelompok'
                        ? 'from-purple-600 to-indigo-500'
                        : item.category === 'Kuis'
                        ? 'from-amber-600 to-orange-500'
                        : item.category === 'UTS'
                        ? 'from-rose-600 to-pink-500'
                        : 'from-emerald-600 to-teal-500';

                    return (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                            <span>{item.category}</span>
                            <span className="text-[10px] text-slate-400 font-normal">
                              ({item.gradedCount} mhs dinilai)
                            </span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400">
                              Min: {item.lowest || '-'} • Max: {item.highest || '-'}
                            </span>
                            <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                              {item.average ? item.average.toFixed(1) : '-'}
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar with 70 threshold marker */}
                        <div className="relative h-4 w-full bg-slate-200 dark:bg-slate-700/80 rounded-full overflow-hidden">
                          {/* 70% guideline indicator */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-400 dark:bg-slate-400 z-10"
                            style={{ left: '70%' }}
                            title="Batas Minimum Nilai B (70)"
                          />
                          {/* 85% guideline indicator */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-emerald-400 z-10"
                            style={{ left: '85%' }}
                            title="Batas Nilai A (85)"
                          />

                          {/* Progress fill */}
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Graph Legends */}
                <div className="flex flex-wrap items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-[11px] text-slate-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Garis 70 (B)
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Garis 85 (A)
                    </span>
                  </div>
                  <span className="italic">
                    Rerata Keseluruhan: <strong>{overallClassAverage} / 100</strong>
                  </span>
                </div>
              </div>

              {/* Right Column: Grade Distribution (A, B+, B, <70) & Performance Breakdown (5 cols) */}
              <div className="lg:col-span-5 p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
                      <PieChart className="w-4 h-4 text-purple-600" />
                      Distribusi Huruf Mutu ({activeDetailedStats.category})
                    </h3>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Sebaran ketercapaian mahasiswa berdasarkan kriteria kelulusan akademik.
                  </p>

                  {/* Distribution Grid Cards */}
                  <div className="grid grid-cols-2 gap-2.5 mt-3">
                    {/* Nilai A */}
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">Nilai A</span>
                        <span className="text-[10px] text-emerald-600 font-bold">&ge; 85.0</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                          {activeDetailedStats.distribution.A}
                        </span>
                        <span className="text-[10px] text-slate-500">Mahasiswa</span>
                      </div>
                      <div className="w-full bg-emerald-200 dark:bg-emerald-900 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full rounded-full"
                          style={{
                            width: `${activeDetailedStats.gradedCount > 0 ? (activeDetailedStats.distribution.A / activeDetailedStats.gradedCount) * 100 : 0}%`
                          }}
                        />
                      </div>
                    </div>

                    {/* Nilai B+ */}
                    <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-teal-800 dark:text-teal-300">Nilai B+</span>
                        <span className="text-[10px] text-teal-600 font-bold">80 - 84.9</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-black text-teal-700 dark:text-teal-300">
                          {activeDetailedStats.distribution.BPlus}
                        </span>
                        <span className="text-[10px] text-slate-500">Mahasiswa</span>
                      </div>
                      <div className="w-full bg-teal-200 dark:bg-teal-900 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-teal-600 h-full rounded-full"
                          style={{
                            width: `${activeDetailedStats.gradedCount > 0 ? (activeDetailedStats.distribution.BPlus / activeDetailedStats.gradedCount) * 100 : 0}%`
                          }}
                        />
                      </div>
                    </div>

                    {/* Nilai B */}
                    <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-blue-800 dark:text-blue-300">Nilai B</span>
                        <span className="text-[10px] text-blue-600 font-bold">70 - 79.9</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-black text-blue-700 dark:text-blue-300">
                          {activeDetailedStats.distribution.B}
                        </span>
                        <span className="text-[10px] text-slate-500">Mahasiswa</span>
                      </div>
                      <div className="w-full bg-blue-200 dark:bg-blue-900 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full"
                          style={{
                            width: `${activeDetailedStats.gradedCount > 0 ? (activeDetailedStats.distribution.B / activeDetailedStats.gradedCount) * 100 : 0}%`
                          }}
                        />
                      </div>
                    </div>

                    {/* Nilai Kurang (< 70) */}
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-rose-800 dark:text-rose-300">Perlu Revisi</span>
                        <span className="text-[10px] text-rose-600 font-bold">&lt; 70.0</span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between">
                        <span className="text-2xl font-black text-rose-700 dark:text-rose-300">
                          {activeDetailedStats.distribution.belowB}
                        </span>
                        <span className="text-[10px] text-slate-500">Mahasiswa</span>
                      </div>
                      <div className="w-full bg-rose-200 dark:bg-rose-900 h-1 rounded-full mt-1.5 overflow-hidden">
                        <div
                          className="bg-rose-600 h-full rounded-full"
                          style={{
                            width: `${activeDetailedStats.gradedCount > 0 ? (activeDetailedStats.distribution.belowB / activeDetailedStats.gradedCount) * 100 : 0}%`
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lecturer Diagnostic Insight Box */}
                <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-teal-800 dark:text-teal-200 font-bold">
                    <Lightbulb className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>Catatan Monitoring Dosen Pengampu:</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activeDetailedStats.average >= 85
                      ? 'Kinerja kelas sangat memuaskan, capaian CPMK dominan berada pada rentang sangat baik (A). Mahasiswa siap diarahkan ke penulisan draf publikasi.'
                      : activeDetailedStats.average >= 75
                      ? 'Sebagian besar mahasiswa telah memenuhi batas lulus OBE (B/B+). Berikan penguatan kualitatif pada sistematika metodologi dan studi kasus.'
                      : 'Perlu bimbingan remedial pada tugas yang belum memenuhi standar (di bawah 70) dengan memanfaatkan umpan balik kualitatif.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STUDENT PERSPECTIVE: Upload Form Drawer */}
      {viewPerspective === 'student' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-600" />
                Unggah Berkas Tugas / Lembar Ujian Mahasiswa
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih mata kuliah dan jenis penilaian (Individu, Kelompok, Kuis, UTS, UAS).
              </p>
            </div>

            <button
              onClick={() => setIsUploadFormExpanded(!isUploadFormExpanded)}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100 transition"
            >
              {isUploadFormExpanded ? (
                <>Tutup Form <ChevronUp className="w-4 h-4" /></>
              ) : (
                <>Buka Form Unggah <ChevronDown className="w-4 h-4" /></>
              )}
            </button>
          </div>

          {isUploadFormExpanded && (
            <form onSubmit={handleStudentUpload} className="space-y-4 pt-1 animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Mata Kuliah:
                  </label>
                  <select
                    value={uploadMkKode}
                    onChange={(e) => setUploadMkKode(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                  >
                    {mataKuliahList.map((mk) => (
                      <option key={mk.kode} value={mk.kode}>
                        [{mk.kode}] {mk.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Jenis Penilaian:
                  </label>
                  <select
                    value={uploadJenis}
                    onChange={(e) => setUploadJenis(e.target.value as JenisPenilaian)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    <option value="Tugas Individu">Tugas Individu</option>
                    <option value="Tugas Kelompok">Tugas Kelompok / Mini Riset</option>
                    <option value="Kuis">Kuis</option>
                    <option value="UTS">Ujian Tengah Semester (UTS)</option>
                    <option value="UAS">Ujian Akhir Semester (UAS)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Pertemuan (Untuk Tugas & Kuis):
                  </label>
                  <select
                    disabled={uploadJenis === 'UTS' || uploadJenis === 'UAS'}
                    value={uploadPertemuan}
                    onChange={(e) => setUploadPertemuan(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold disabled:opacity-50"
                  >
                    {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        Pertemuan {n} {n === 8 ? '(Jadwal UTS)' : n === 16 ? '(Jadwal UAS)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Tugas / Lembar Ujian: *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Analisis Kebutuhan Desain Pembelajaran IPA Terpadu Etnosains"
                  value={uploadJudul}
                  onChange={(e) => setUploadJudul(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Ringkasan / Catatan Pengantar Mahasiswa:
                </label>
                <textarea
                  rows={2}
                  placeholder="Jelaskan secara ringkas isi tugas atau anggota kelompok jika tugas kelompok..."
                  value={uploadDeskripsi}
                  onChange={(e) => setUploadDeskripsi(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Dokumen / File:
                  </label>
                  <input
                    type="text"
                    placeholder={`Misal: ${uploadJenis.replace(/\s+/g, '_')}_${currentMhs.nim}.pdf`}
                    value={uploadNamaFile}
                    onChange={(e) => setUploadNamaFile(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Tautan Eksternal (Google Drive / GitHub / YouTube):
                  </label>
                  <input
                    type="url"
                    placeholder="https://drive.google.com/file/d/..."
                    value={uploadTautanEksternal}
                    onChange={(e) => setUploadTautanEksternal(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center gap-2"
                >
                  <Send className="w-4 h-4" /> Unggah Tugas Sekarang
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3 justify-between">
          {/* Assessment Type Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {['all', 'Tugas Individu', 'Tugas Kelompok', 'Kuis', 'UTS', 'UAS'].map((jenis) => (
              <button
                key={jenis}
                onClick={() => setFilterJenis(jenis)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  filterJenis === jenis
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {jenis === 'all' ? 'Semua Jenis' : jenis}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari judul, nama mahasiswa, NIM..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* Secondary Filter Row: Status & Pertemuan */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <span className="font-bold text-slate-400 text-[11px] uppercase tracking-wider">Status:</span>
          {['all', 'Menunggu Penilaian', 'Sudah Dinilai', 'Perlu Revisi'].map((st) => (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                filterStatus === st
                  ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st === 'all' ? 'Semua Status' : st}
            </button>
          ))}

          <span className="font-bold text-slate-400 text-[11px] uppercase tracking-wider ml-auto">Pertemuan:</span>
          <select
            value={filterPertemuan}
            onChange={(e) => setFilterPertemuan(e.target.value)}
            className="p-1 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold"
          >
            <option value="all">Semua Pertemuan</option>
            {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={String(n)}>P{n}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Submission List */}
      <div className="space-y-4">
        {filteredSubmissions.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Tidak ada berkas tugas yang sesuai dengan kriteria filter.
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Coba sesuaikan pilihan filter jenis penilaian, status kelulusan, atau cari judul lainnya.
            </p>
          </div>
        ) : (
          filteredSubmissions.map((item) => {
            const mhs = mahasiswaList.find((m) => m.id === item.mahasiswaId);
            const badgeTypeColor =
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
                className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition space-y-4"
              >
                {/* Header row: Meta badges, title & score status */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeTypeColor}`}>
                        {item.jenisPenilaian}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-500">
                        [{item.mataKuliahKode}]
                      </span>
                      {item.pertemuan && (
                        <span className="text-xs text-slate-400 font-semibold">
                          • Pertemuan Ke-{item.pertemuan}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        • Diunggah {item.tanggalUnggah} ({item.waktuUnggah})
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.judul}
                    </h3>

                    {item.deskripsi && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {item.deskripsi}
                      </p>
                    )}

                    {/* Student metadata */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-500">
                      <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                        <User className="w-3.5 h-3.5 text-teal-600" /> {mhs?.nama || 'Mahasiswa'}
                      </span>
                      <span className="font-mono text-slate-400">NIM: {mhs?.nim}</span>
                      <span>Konsentrasi: {mhs?.konsentrasi}</span>
                    </div>
                  </div>

                  {/* Right side: Numeric Score & Actions */}
                  <div className="flex flex-col sm:items-end justify-between gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800">
                    {item.status === 'Sudah Dinilai' ? (
                      <div className="sm:text-right space-y-1">
                        <div className="inline-flex items-baseline gap-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3.5 py-1.5 rounded-2xl">
                          <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold uppercase">Nilai Akhir:</span>
                          <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                            {item.nilaiAngka}
                          </span>
                          <span className="text-xs font-black text-emerald-800 dark:text-emerald-200">
                            ({item.hurufMutu})
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          Dinilai oleh: {item.dosenPenilaiNama || currentDosen.nama}
                        </span>
                      </div>
                    ) : item.status === 'Perlu Revisi' ? (
                      <span className="px-3 py-1 rounded-xl text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Perlu Revisi / Ujian Ulang
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-xl text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1 animate-pulse">
                        <Clock className="w-3.5 h-3.5" /> Menunggu Penilaian Dosen
                      </span>
                    )}

                    {/* Action buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedTugasDetail(item)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-teal-600" /> Detail Ulasan
                      </button>

                      {/* Lecturer grading button */}
                      {viewPerspective === 'lecturer' && (
                        <button
                          onClick={() => handleOpenGradeModal(item)}
                          className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition ${
                            item.status === 'Sudah Dinilai'
                              ? 'bg-teal-700 hover:bg-teal-800 text-white'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {item.status === 'Sudah Dinilai' ? 'Edit Nilai & Ulasan' : 'Beri Nilai & Ulasan'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Uploaded File Pill & External Links */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {item.namaFile && (
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs border border-slate-200 dark:border-slate-700">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      <span className="font-mono">{item.namaFile}</span>
                      {item.ukuranFile && <span className="text-slate-400 text-[10px]">({item.ukuranFile})</span>}
                    </div>
                  )}

                  {item.tautanEksternal && (
                    <a
                      href={item.tautanEksternal}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-xs font-semibold hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Tautan Berkas / Video
                    </a>
                  )}
                </div>

                {/* Qualitative Feedback Showcase Banner */}
                {item.catatanDosen && (
                  <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-teal-600" />
                        Catatan Evaluasi Kualitatif Dosen ({item.dosenPenilaiNama || 'Dosen Pengampu'}):
                      </span>
                      {item.tanggalDinilai && (
                        <span className="text-[10px] text-slate-400">
                          {item.tanggalDinilai}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 italic">
                      "{item.catatanDosen}"
                    </p>

                    {/* Structured qualitative aspects preview if exists */}
                    {item.feedbackKualitatif && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-[11px] border-t border-slate-200/60 dark:border-slate-700/60">
                        {item.feedbackKualitatif.kelebihan && (
                          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300">
                            <strong className="block text-[10px] uppercase text-emerald-600">Kelebihan / Kekuatan:</strong>
                            <span>{item.feedbackKualitatif.kelebihan}</span>
                          </div>
                        )}
                        {item.feedbackKualitatif.kelemahan && (
                          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300">
                            <strong className="block text-[10px] uppercase text-amber-600">Perlu Ditingkatkan:</strong>
                            <span>{item.feedbackKualitatif.kelemahan}</span>
                          </div>
                        )}
                        {item.feedbackKualitatif.rekomendasiTindakLanjut && (
                          <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-800 dark:text-blue-300">
                            <strong className="block text-[10px] uppercase text-blue-600">Rekomendasi Tindak Lanjut:</strong>
                            <span>{item.feedbackKualitatif.rekomendasiTindakLanjut}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* MODAL 1: DETAIL ULASAN & PREVIEW KUALITATIF */}
      {selectedTugasDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {selectedTugasDetail.jenisPenilaian}
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                  Rincian Penyerahan & Evaluasi Kualitatif
                </h3>
              </div>
              <button
                onClick={() => setSelectedTugasDetail(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Task Info */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                {selectedTugasDetail.judul}
              </h4>
              {selectedTugasDetail.deskripsi && (
                <p className="text-slate-600 dark:text-slate-400">
                  {selectedTugasDetail.deskripsi}
                </p>
              )}
              <div className="flex flex-wrap gap-4 pt-1 text-[11px] text-slate-500">
                <span>Mata Kuliah: <strong>{selectedTugasDetail.mataKuliahKode}</strong></span>
                {selectedTugasDetail.pertemuan && <span>Pertemuan: <strong>{selectedTugasDetail.pertemuan}</strong></span>}
                <span>Waktu Unggah: <strong>{selectedTugasDetail.tanggalUnggah} {selectedTugasDetail.waktuUnggah}</strong></span>
              </div>
            </div>

            {/* Score & Qualitative Breakdown */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <div>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-bold block">
                    Nilai Angka & Huruf Mutu
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-2xl font-black text-emerald-800 dark:text-emerald-200">
                      {selectedTugasDetail.nilaiAngka !== undefined ? selectedTugasDetail.nilaiAngka : 'Belum Dinilai'}
                    </span>
                    {selectedTugasDetail.hurufMutu && (
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        (Huruf: {selectedTugasDetail.hurufMutu})
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 block">Status Penilaian:</span>
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                    {selectedTugasDetail.status}
                  </span>
                </div>
              </div>

              {/* General Feedback */}
              {selectedTugasDetail.catatanDosen && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    Catatan Umum Dosen ({selectedTugasDetail.dosenPenilaiNama || 'Dosen Pengampu'}):
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 italic">
                    "{selectedTugasDetail.catatanDosen}"
                  </p>
                </div>
              )}

              {/* Detailed Qualitative Cards */}
              {selectedTugasDetail.feedbackKualitatif && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
                    Ulasan Kualitatif Komprehensif:
                  </span>
                  
                  {selectedTugasDetail.feedbackKualitatif.kelebihan && (
                    <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs">
                      <strong className="text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 mb-1">
                        <ThumbsUp className="w-3.5 h-3.5" /> Aspek Kelebihan & Kekuatan:
                      </strong>
                      <p className="text-slate-700 dark:text-slate-300">
                        {selectedTugasDetail.feedbackKualitatif.kelebihan}
                      </p>
                    </div>
                  )}

                  {selectedTugasDetail.feedbackKualitatif.kelemahan && (
                    <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs">
                      <strong className="text-amber-800 dark:text-amber-300 flex items-center gap-1.5 mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Aspek Kelemahan & Hal yang Perlu Ditingkatkan:
                      </strong>
                      <p className="text-slate-700 dark:text-slate-300">
                        {selectedTugasDetail.feedbackKualitatif.kelemahan}
                      </p>
                    </div>
                  )}

                  {selectedTugasDetail.feedbackKualitatif.rekomendasiTindakLanjut && (
                    <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-xs">
                      <strong className="text-blue-800 dark:text-blue-300 flex items-center gap-1.5 mb-1">
                        <Lightbulb className="w-3.5 h-3.5" /> Saran & Rekomendasi Tindak Lanjut:
                      </strong>
                      <p className="text-slate-700 dark:text-slate-300">
                        {selectedTugasDetail.feedbackKualitatif.rekomendasiTindakLanjut}
                      </p>
                    </div>
                  )}

                  {selectedTugasDetail.feedbackKualitatif.aspekOrisinalitas && (
                    <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-xs">
                      <strong className="text-purple-800 dark:text-purple-300 flex items-center gap-1.5 mb-1">
                        <FileCheck className="w-3.5 h-3.5" /> Orisinalitas & Ketepatan Sitasi Ilmiah:
                      </strong>
                      <p className="text-slate-700 dark:text-slate-300">
                        {selectedTugasDetail.feedbackKualitatif.aspekOrisinalitas}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Rubric Breakdown if exists */}
              {selectedTugasDetail.rubrikPenilaian && selectedTugasDetail.rubrikPenilaian.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
                    Penilaian Rubrik Asesmen:
                  </span>
                  <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                        <tr>
                          <th className="p-2.5">Kriteria Asesmen</th>
                          <th className="p-2.5 text-center">Bobot</th>
                          <th className="p-2.5 text-center">Skor (0-100)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {selectedTugasDetail.rubrikPenilaian.map((r, i) => (
                          <tr key={i}>
                            <td className="p-2.5 font-medium">{r.aspek}</td>
                            <td className="p-2.5 text-center">{r.bobotPersen}%</td>
                            <td className="p-2.5 text-center font-bold text-teal-600">{r.skor}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => setSelectedTugasDetail(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
              >
                Tutup Ulasan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: DOSEN MEMBERIKAN NILAI ANGKA & UMPAN BALIK KUALITATIF */}
      {isGradingModalOpen && targetTugasToGrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-2xl my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  {targetTugasToGrade.jenisPenilaian}
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1">
                  Penilaian Angka & Umpan Balik Kualitatif Dosen
                </h3>
                <p className="text-xs text-slate-500">
                  Evaluasi holistik: berikan skor numerik berbasis rubrik dan masukkan ulasan kualitatif untuk bimbingan mahasiswa.
                </p>
              </div>
              <button
                onClick={() => setIsGradingModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Target Submission Info */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 text-xs space-y-1">
              <span className="font-bold text-slate-900 dark:text-white block">
                {targetTugasToGrade.judul}
              </span>
              <p className="text-slate-500">
                Mahasiswa: <strong>{mahasiswaList.find((m) => m.id === targetTugasToGrade.mahasiswaId)?.nama}</strong> • Pertemuan {targetTugasToGrade.pertemuan || '-'}
              </p>
            </div>

            <form onSubmit={handleSaveLecturerGrade} className="space-y-4">
              {/* Rubric Score Adjuster */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  1. Penilaian Kriteria Rubrik Baku:
                </label>
                <div className="space-y-2">
                  {rubrikScores.map((rubrik, idx) => (
                    <div key={idx} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex-1">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block">
                          {rubrik.aspek} ({rubrik.bobotPersen}%)
                        </span>
                        {rubrik.deskripsi && <span className="text-[10px] text-slate-400">{rubrik.deskripsi}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={50}
                          max={100}
                          value={rubrik.skor}
                          onChange={(e) => handleUpdateRubrikScore(idx, Number(e.target.value))}
                          className="w-24 sm:w-32 accent-teal-600"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={rubrik.skor}
                          onChange={(e) => handleUpdateRubrikScore(idx, Number(e.target.value))}
                          className="w-14 p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-bold text-teal-600 text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Score & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800">
                <div>
                  <label className="text-xs font-bold text-teal-900 dark:text-teal-200 block mb-1">
                    Nilai Angka Akhir (0 - 100):
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={gradeNilaiAngka}
                    onChange={(e) => setGradeNilaiAngka(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-lg font-black text-teal-700 dark:text-teal-300"
                  />
                  <span className="text-[10px] text-teal-700/80 mt-1 block">
                    Huruf Mutu: <strong>{gradeNilaiAngka >= 85 ? 'A (Sangat Baik)' : gradeNilaiAngka >= 80 ? 'B+ (Baik Sekali)' : gradeNilaiAngka >= 70 ? 'B (Baik)' : 'C/D'}</strong>
                  </span>
                </div>

                <div>
                  <label className="text-xs font-bold text-teal-900 dark:text-teal-200 block mb-1">
                    Status Kelulusan Tugas:
                  </label>
                  <select
                    value={gradeStatus}
                    onChange={(e) => setGradeStatus(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="Sudah Dinilai">Sudah Dinilai (Diterima)</option>
                    <option value="Perlu Revisi">Perlu Revisi (Beri Kesempatan Ulang)</option>
                  </select>
                </div>
              </div>

              {/* Qualitative Feedback Sections */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                  2. Umpan Balik Kualitatif (Qualitative Feedback):
                </label>

                {/* Ringkasan Umum */}
                <div>
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400 block mb-1">
                    Ringkasan Evaluasi / Pesan Utama Dosen:
                  </span>
                  <textarea
                    rows={2}
                    required
                    value={gradeCatatanUmum}
                    onChange={(e) => setGradeCatatanUmum(e.target.value)}
                    placeholder="Tuliskan catatan apresiasi umum, evaluasi menyeluruh, dan rekomendasi pokok..."
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>

                {/* Structured Qualitative: Kelebihan & Kelemahan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                      Kekuatan & Aspek Positif:
                    </span>
                    <textarea
                      rows={2}
                      value={feedbackKelebihan}
                      onChange={(e) => setFeedbackKelebihan(e.target.value)}
                      placeholder="Apa yang menonjol dari analisis mahasiswa..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 block mb-1">
                      Aspek yang Perlu Diperbaiki:
                    </span>
                    <textarea
                      rows={2}
                      value={feedbackKelemahan}
                      onChange={(e) => setFeedbackKelemahan(e.target.value)}
                      placeholder="Kelemahan teori, rujukan, atau alur logika..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                </div>

                {/* Rekomendasi Tindak Lanjut & Orisinalitas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-blue-700 dark:text-blue-400 block mb-1">
                      Rekomendasi Tindak Lanjut:
                    </span>
                    <textarea
                      rows={2}
                      value={feedbackRekomendasi}
                      onChange={(e) => setFeedbackRekomendasi(e.target.value)}
                      placeholder="Langkah nyata yang disarankan untuk perbaikan berikutnya..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 block mb-1">
                      Catatan Orisinalitas & Metodologi:
                    </span>
                    <textarea
                      rows={2}
                      value={feedbackOrisinalitas}
                      onChange={(e) => setFeedbackOrisinalitas(e.target.value)}
                      placeholder="Review orisinalitas, sitasi APA 7, dan metodologi..."
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Footer actions */}
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGradingModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Simpan Nilai & Ulasan Kualitatif
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
