import React, { useState, useMemo } from 'react';
import {
  Star,
  CheckCircle2,
  Clock,
  AlertCircle,
  HelpCircle,
  FileCheck2,
  Printer,
  ChevronRight,
  Sparkles,
  BookOpen,
  User,
  ShieldCheck,
  Send,
  Award,
  Calendar,
  Lock,
  Download
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../../context/AppContext';
import {
  EDOM_QUESTIONS,
  EDOM_DIMENSI_LAMDIK_META,
  calculateEdomScoreBreakdown,
  getEdomPredikat,
  getEdomKategoriInternal
} from '../../data/edomData';
import { EdomRatingValue, EdomSubmission } from '../../types/edom';
import { printPdfDocument, getKopSuratPascasarjana } from '../../utils/export';

export const MahasiswaEdomView: React.FC = () => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    edomPeriods,
    edomSubmissions,
    activeEdomPeriodId,
    submitEdom
  } = useApp();

  // Current logged in student
  const currentMhs = useMemo(() => {
    return (
      mahasiswaList.find((m) => m.id === activeUserId) ||
      mahasiswaList[0] || {
        id: 'mhs-1',
        nim: '2025092001',
        nama: 'Siti Nur Aisyah',
        semester: 2,
        konsentrasi: 'Pembelajaran IPA SD'
      }
    );
  }, [mahasiswaList, activeUserId]);

  // Active EDOM Period
  const activePeriod = useMemo(() => {
    return (
      edomPeriods.find((p) => p.id === activeEdomPeriodId) ||
      edomPeriods[0] || {
        id: 'sem-2026-2',
        nama: 'Semester Genap 2026/2027',
        tahunAkademik: '2026/2027',
        status: 'Buka',
        tanggalSelesai: '2026-11-30'
      }
    );
  }, [edomPeriods, activeEdomPeriodId]);

  // Enrolled courses for this student
  const enrolledCourses = useMemo(() => {
    const sem = currentMhs.semester || 2;
    let list = mataKuliahList.filter((m) => m.semester === sem);
    if (list.length === 0) {
      list = mataKuliahList.slice(0, 4);
    }
    return list;
  }, [mataKuliahList, currentMhs]);

  // Submissions for this student in the active period
  const mySubmissions = useMemo(() => {
    return edomSubmissions.filter(
      (s) => s.mahasiswaId === currentMhs.id && s.periodeId === activePeriod.id
    );
  }, [edomSubmissions, currentMhs.id, activePeriod.id]);

  // Progress Stats
  const progressStats = useMemo(() => {
    const total = enrolledCourses.length;
    const completed = enrolledCourses.filter((mk) =>
      mySubmissions.some((s) => s.mataKuliahKode === mk.kode)
    ).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, percent };
  }, [enrolledCourses, mySubmissions]);

  // State for filling questionnaire modal
  const [activeFillingCourse, setActiveFillingCourse] = useState<any | null>(null);
  const [kelasRombel, setKelasRombel] = useState('Kelas Reguler');
  const [ratings, setRatings] = useState<Record<string, EdomRatingValue>>({});
  const [masukanPositif, setMasukanPositif] = useState('');
  const [aspekPerbaikan, setAspekPerbaikan] = useState('');
  const [saranPerbaikan, setSaranPerbaikan] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for Bukti Pengisian Modal
  const [selectedProofSubmission, setSelectedProofSubmission] = useState<EdomSubmission | null>(null);

  // Handle open fill modal (21 items)
  const handleOpenFillModal = (mk: any) => {
    setActiveFillingCourse(mk);
    const initRatings: Record<string, EdomRatingValue> = {};
    EDOM_QUESTIONS.forEach((q) => {
      initRatings[q.id] = 5;
    });
    setRatings(initRatings);
    setKelasRombel('Kelas A / Reguler');
    setMasukanPositif('');
    setAspekPerbaikan('');
    setSaranPerbaikan('');
  };

  // Real-time score breakdown in fill modal
  const currentBreakdown = useMemo(() => {
    return calculateEdomScoreBreakdown(ratings);
  }, [ratings]);

  // Handle Submit EDOM
  const handleSubmitEdom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFillingCourse) return;

    setIsSubmitting(true);

    const targetDosenId = activeFillingCourse.dosenPengampuIds?.[0] || activeFillingCourse.koordinatorId;
    const dosen = dosenList.find(
      (d) => d.id === targetDosenId
    ) || {
      id: 'dos-1',
      nama: 'Dr. Masnur',
      gelar: 'S.Pd., M.Pd.',
      nidn: '0912058501'
    };

    const breakdown = calculateEdomScoreBreakdown(ratings);

    const submissionData = {
      periodeId: activePeriod.id,
      semesterNama: activePeriod.nama,
      mahasiswaId: currentMhs.id,
      mahasiswaNim: currentMhs.nim,
      mahasiswaNama: currentMhs.nama,
      dosenId: dosen.id,
      dosenNama: dosen.nama,
      dosenGelar: dosen.gelar,
      dosenNidn: dosen.nidn,
      mataKuliahKode: activeFillingCourse.kode,
      mataKuliahNama: activeFillingCourse.nama,
      kelasRombel: kelasRombel.trim() || 'Kelas Reguler',
      sks: activeFillingCourse.sks,
      ratings,
      skorPerDimensiLamdik: breakdown.skorPerDimensiLamdik,
      skorPedagogik: breakdown.skorPedagogik,
      skorProfesional: breakdown.skorProfesional,
      skorKepribadian: breakdown.skorKepribadian,
      skorSosial: breakdown.skorSosial,
      skorTotal: breakdown.skorTotal,
      validItemCount: breakdown.validItemCount,
      tbItemCount: breakdown.tbItemCount,
      persentaseCapaian: breakdown.persentaseCapaian,
      masukanPositif: masukanPositif.trim(),
      aspekPerbaikan: aspekPerbaikan.trim(),
      saranPerbaikan: saranPerbaikan.trim(),
      isAnonim: true
    };

    const res = submitEdom(submissionData);
    setIsSubmitting(false);
    setActiveFillingCourse(null);

    // Auto open proof
    const newSub: EdomSubmission = {
      ...submissionData,
      id: 'sub-' + Date.now(),
      tanggalPengisian: new Date().toISOString().replace('T', ' ').slice(0, 19),
      tokenValidasi: res.token
    };
    setSelectedProofSubmission(newSub);
  };

  // Print Proof to PDF
  const handlePrintProofPdf = (sub: EdomSubmission) => {
    const html = `
      ${getKopSuratPascasarjana()}
      <div style="text-align: center; margin-bottom: 20px;">
        <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; font-weight: bold;">
          BUKTI RESMI PENGISIAN EVALUASI DOSEN OLEH MAHASISWA (EDOM)
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 10pt; color: #0f766e; font-weight: bold;">
          INSTRUMEN 21 BUTIR / 6 DIMENSI SPMI GPMF PASCASARJANA UNIMEN
        </p>
        <div style="margin-top: 3px; font-size: 8.5pt; color: #475569;">
          Tahun Akademik: ${sub.semesterNama} • Program Studi Magister (S2) Pendidikan Dasar
        </div>
      </div>

      <div style="border: 2px solid #059669; border-radius: 8px; padding: 16px; margin-bottom: 20px; background: #f0fdf4;">
        <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px dashed #86efac; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <span style="font-size: 8pt; color: #166534; font-weight: bold; text-transform: uppercase;">Status Verifikasi Sistem</span>
            <h4 style="margin: 2px 0 0 0; color: #047857; font-size: 12pt;">TERCATAT &amp; TERVALIDASI</h4>
          </div>
          <div style="text-align: right;">
            <span style="font-size: 8pt; color: #64748b;">Kode Registrasi EDOM:</span>
            <div style="font-family: monospace; font-weight: bold; color: #0f172a; font-size: 10pt;">${sub.tokenValidasi}</div>
          </div>
        </div>

        <table style="width: 100%; font-size: 9pt; border-collapse: collapse;">
          <tr>
            <td style="width: 170px; color: #475569; padding: 4px 0;">NIM Mahasiswa:</td>
            <td style="font-weight: bold; color: #0f172a;">${sub.mahasiswaNim}</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Nama Mahasiswa:</td>
            <td style="font-weight: bold; color: #0f172a;">${sub.mahasiswaNama}</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Mata Kuliah &amp; Kelas:</td>
            <td style="color: #0f172a;"><strong>${sub.mataKuliahKode} - ${sub.mataKuliahNama}</strong> (${sub.sks} SKS · ${sub.kelasRombel || 'Reguler'})</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Dosen Pengampu:</td>
            <td style="color: #0f172a;"><strong>${sub.dosenNama}, ${sub.dosenGelar}</strong> (NIDN: ${sub.dosenNidn})</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Waktu Pengisian:</td>
            <td style="color: #0f172a;">${sub.tanggalPengisian} WITA</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Cakupan Butir Dinilai:</td>
            <td style="color: #0f172a;">${sub.validItemCount ?? 21} butir valid · ${sub.tbItemCount ?? 0} butir TB (dikecualikan dari pembagi)</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 4px 0;">Indeks Skor Diberikan:</td>
            <td style="color: #047857; font-weight: bold;">${sub.skorTotal.toFixed(2)} / 5.00 (${sub.persentaseCapaian ?? Math.round((sub.skorTotal / 5) * 1000) / 10}% · Kategori Internal: ${getEdomKategoriInternal(sub.skorTotal)})</td>
          </tr>
        </table>
      </div>

      <div style="font-size: 8pt; line-height: 1.5; color: #475569; margin-bottom: 24px; text-align: justify;">
        Bukti ini merupakan dokumen sah yang diterbitkan secara elektronik oleh Sistem Informasi Akademik Pascasarjana Universitas Muhammadiyah Enrekang sebagai bukti pemenuhan kewajiban pengisian Kuesioner Evaluasi Dosen oleh Mahasiswa (EDOM). Identitas responden dijaga kerahasiaannya; kategori interpretasi merupakan kategori internal SPMI prodi.
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 24px; page-break-inside: avoid;">
        <div style="text-align: center; width: 140px;">
          <div style="border: 1px solid #cbd5e1; padding: 8px; border-radius: 6px; display: inline-block;">
            <div style="font-size: 7pt; color: #64748b; margin-bottom: 4px;">Validasi Keaslian Dokumen</div>
            <div style="width: 80px; height: 80px; margin: 0 auto; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: center; font-size: 7pt; color: #0f766e; font-weight: bold;">
              QR RESMI<br />UNIMEN
            </div>
          </div>
        </div>

        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #475569;">Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br />Ketua Gugus Penjaminan Mutu (GPMF)</p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <div style="border: 1px dashed #0284c7; border-radius: 4px; padding: 2px 6px; font-size: 7pt; color: #0284c7; font-weight: bold;">
              TERVALIDASI SPMI GPMF
            </div>
          </div>
          <strong style="display: block; font-size: 9pt; color: #0f172a; text-decoration: underline;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong>
          <span style="display: block; font-size: 7.5pt; color: #64748b;">NIDN: 0920046501</span>
        </div>
      </div>
    `;

    printPdfDocument(
      `Bukti_EDOM_${sub.mahasiswaNim}_${sub.mataKuliahKode}`,
      html,
      'portrait',
      { hideDefaultHeader: true, hideDefaultSignatures: true }
    );
  };

  return (
    <div className="space-y-6">
      {/* Student EDOM Header Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>Portal Mahasiswa S2 Pendidikan Dasar</span>
              <span aria-hidden="true">·</span>
              <span>Instrumen EDOM LAMDIK (21 Butir · 6 Dimensi)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
              Kuesioner Evaluasi Dosen oleh Mahasiswa (EDOM)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Evaluasi mencakup 6 dimensi mutu pembelajaran magister dengan opsi <strong>TB (Tidak Berkenaan)</strong> bila suatu butir tidak dapat diamati. Identitas Anda dijaga kerahasiaannya (<strong>100% anonim bagi dosen pengampu</strong>).
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                Tersinkronisasi Real-Time ke Portal Kaprodi &amp; GPMF
              </span>
              <span className="text-slate-400">Hasil agregat tercatat di pangkalan data penjaminan mutu</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-bold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-teal-600" />
              {activePeriod.nama}
            </span>
          </div>
        </div>

        {/* Progress Tracker */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-transparent border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Progres Pengisian EDOM Semester Anda:</span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {progressStats.completed} dari {progressStats.total} Dosen ({progressStats.percent}%)
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {progressStats.percent === 100
                ? 'Selamat! Seluruh kuesioner dosen semester ini telah selesai diisi. Bukti EDOM resmi siap diunduh.'
                : 'Lengkapi seluruh evaluasi dosen pengampu untuk mengaktifkan akses cetak KHS dan pendaftaran ujian.'}
            </p>
          </div>

          <div className="w-full sm:w-56">
            <div className="w-full bg-slate-200 dark:bg-slate-700 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressStats.percent}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Course List & Lecturer Evaluation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {enrolledCourses.map((mk) => {
          const dosenId = mk.dosenPengampuIds?.[0] || mk.koordinatorId;
          const dosen = dosenList.find((d) => d.id === dosenId) || {
            id: 'dos-1',
            nama: 'Dr. Masnur',
            gelar: 'S.Pd., M.Pd.',
            nidn: '0912058501',
            keahlian: 'Kurikulum OBE'
          };

          const submission = mySubmissions.find((s) => s.mataKuliahKode === mk.kode);
          const isDone = Boolean(submission);

          return (
            <div
              key={mk.kode}
              className={`p-5 rounded-3xl border transition shadow-sm space-y-4 ${
                isDone
                  ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/80'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-teal-400'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-xs text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                      {mk.kode}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500">{mk.sks} SKS</span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500">Semester {mk.semester}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {mk.nama}
                  </h3>
                </div>

                {isDone ? (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Selesai Diisi
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center gap-1 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    Wajib Diisi
                  </span>
                )}
              </div>

              {/* Lecturer Info */}
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-700 text-white font-bold flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-xs text-slate-800 dark:text-slate-200 truncate">
                    {dosen.nama}, {dosen.gelar}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    NIDN: {dosen.nidn} · {dosen.keahlian}
                  </div>
                </div>
              </div>

              {/* Status & Actions */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                {isDone && submission ? (
                  <div className="text-xs text-slate-500">
                    Skor: <strong className="text-emerald-600">{submission.skorTotal.toFixed(2)}</strong> ({submission.persentaseCapaian ?? Math.round((submission.skorTotal / 5) * 1000) / 10}%)
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Respon Anonim Terjamin</span>
                  </div>
                )}

                {isDone && submission ? (
                  <button
                    type="button"
                    onClick={() => setSelectedProofSubmission(submission)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Lihat Bukti EDOM</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenFillModal(mk)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Star className="w-3.5 h-3.5 fill-white" />
                    <span>Isi Kuesioner EDOM (21 Butir)</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* QUESTIONNAIRE FILL MODAL */}
      {activeFillingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl p-6 sm:p-7 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span>Instrumen Baku EDOM (21 Butir · 6 Dimensi)</span>
                  <span aria-hidden="true">·</span>
                  <span>{activePeriod.nama}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-600 font-bold">100% Anonim</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  Evaluasi Dosen: {activeFillingCourse.nama}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dosen Pengampu: {activeFillingCourse.dosenPengampuNama || 'Dosen Pengampu Utama'} ({activeFillingCourse.kode})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveFillingCourse(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Instruction Callout */}
            <div className="p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs space-y-1.5 text-teal-900 dark:text-teal-200">
              <span className="font-bold flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-teal-600" />
                Petunjuk Pengisian Kuesioner EDOM:
              </span>
              <p className="leading-relaxed">
                Skala 1–5: <strong>1 (Sangat Tidak Baik/Tidak Sesuai)</strong>, <strong>2 (Tidak Baik)</strong>, <strong>3 (Cukup)</strong>, <strong>4 (Baik)</strong>, <strong>5 (Sangat Baik)</strong>. Pilih <strong>TB (Tidak Berkenaan)</strong> apabila suatu butir belum dapat diamati (opsi TB dikecualikan dari pembagi skor).
              </p>
            </div>

            {/* Live Score Preview Strip */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-slate-500">Estimasi Skor &amp; Cakupan Valid:</span>
                <div className="text-[10px] text-slate-400 mt-0.5">
                  Butir valid: {currentBreakdown.validItemCount}/21 · Opsi TB: {currentBreakdown.tbItemCount} · Kategori Internal SPMI (bukan ambang resmi LAMDIK)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-bold font-mono text-emerald-600 text-sm">
                  {currentBreakdown.skorTotal.toFixed(2)} / 5.00 ({currentBreakdown.persentaseCapaian}%)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {getEdomKategoriInternal(currentBreakdown.skorTotal)}
                </span>
              </div>
            </div>

            {/* Questions Form */}
            <form onSubmit={handleSubmitEdom} className="space-y-6">
              {/* Kelas / Rombel Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kelas / Rombel (Bagian A Instrumen)
                  </label>
                  <input
                    type="text"
                    value={kelasRombel}
                    onChange={(e) => setKelasRombel(e.target.value)}
                    placeholder="Contoh: Kelas A / Reguler 2025"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                  <span className="text-slate-500">Kode MK &amp; SKS</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-100">
                    {activeFillingCourse.kode} ({activeFillingCourse.sks} SKS)
                  </span>
                </div>
              </div>

              {/* Group by 6 Official LAMDIK Dimensions */}
              {EDOM_DIMENSI_LAMDIK_META.map((dim) => {
                const dimQuestions = EDOM_QUESTIONS.filter((q) => q.dimensiLamdik === dim.dimensi);
                const dimScore = currentBreakdown.skorPerDimensiLamdik[dim.dimensi] ?? 0;

                return (
                  <div key={dim.kode} className="space-y-3">
                    <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-wide flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                        <span>
                          {dim.kode}. {dim.dimensi} ({dim.jumlahButir} butir)
                        </span>
                      </h4>
                      <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-300">
                        {dimScore > 0 ? `${dimScore.toFixed(2)} / 5.00` : 'TB'}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {dimQuestions.map((q) => {
                        const currentVal = ratings[q.id] ?? 5;
                        const isTb = currentVal === 'TB';
                        const numericVal = typeof currentVal === 'number' ? currentVal : 0;

                        return (
                          <div
                            key={q.id}
                            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {q.nomor}. {q.pertanyaan}
                              </span>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                {q.indikator} · Pilar: {q.kompetensi}
                              </p>
                            </div>

                            {/* 5-Star + TB Selector */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {[1, 2, 3, 4, 5].map((val) => (
                                <button
                                  type="button"
                                  key={val}
                                  onClick={() =>
                                    setRatings((prev) => ({ ...prev, [q.id]: val as EdomRatingValue }))
                                  }
                                  className={`flex-1 min-w-[44px] py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border ${
                                    numericVal === val
                                      ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <Star
                                    className={`w-3 h-3 ${
                                      numericVal >= val ? 'fill-current' : 'text-slate-300'
                                    }`}
                                  />
                                  <span>{val}</span>
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setRatings((prev) => ({ ...prev, [q.id]: 'TB' }))
                                }
                                title="Tidak Berkenaan (tidak dihitung sebagai pembagi skor)"
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                                  isTb
                                    ? 'bg-slate-700 text-white border-slate-800 shadow-sm'
                                    : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                TB
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* 3 Official Open-Ended Feedback Fields */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                  Bagian G · Umpan Balik Kualitatif (3 Pertanyaan Terbuka)
                </h4>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    1. Hal yang paling membantu pembelajaran pada mata kuliah ini:
                  </label>
                  <textarea
                    rows={2}
                    value={masukanPositif}
                    onChange={(e) => setMasukanPositif(e.target.value)}
                    placeholder="Contoh: Studi kasus kontekstual SD, kejelasan RPS OBE, umpan balik konstruktif..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    2. Aspek yang paling perlu diperbaiki:
                  </label>
                  <textarea
                    rows={2}
                    value={aspekPerbaikan}
                    onChange={(e) => setAspekPerbaikan(e.target.value)}
                    placeholder="Contoh: Ketepatan waktu unggah bahan bacaan sebelum sesi tatap muka/LMS..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    3. Saran konkret untuk perbaikan pembelajaran:
                  </label>
                  <textarea
                    rows={2}
                    value={saranPerbaikan}
                    onChange={(e) => setSaranPerbaikan(e.target.value)}
                    placeholder="Contoh: Sediakan template rubrik proyek dan sesi review artikel mingguan..."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveFillingCourse(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || currentBreakdown.validItemCount === 0}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Kirim Evaluasi 21 Butir &amp; Simpan Bukti</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BUKTI PENGISIAN MODAL */}
      {selectedProofSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Bukti Resmi Pengisian EDOM
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Tervalidasi Sistem Penjaminan Mutu GPMF
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProofSubmission(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* Proof Card Content */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-300 dark:border-emerald-700 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-200 dark:border-emerald-800">
                <span className="font-mono text-[11px] text-emerald-800 dark:text-emerald-300 font-bold">
                  {selectedProofSubmission.tokenValidasi}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                  TERVERIFIKASI
                </span>
              </div>

              <div className="space-y-1.5 text-slate-700 dark:text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mahasiswa:</span>
                  <strong>{selectedProofSubmission.mahasiswaNama} ({selectedProofSubmission.mahasiswaNim})</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Mata Kuliah:</span>
                  <span className="text-right">
                    <strong>{selectedProofSubmission.mataKuliahNama}</strong> ({selectedProofSubmission.mataKuliahKode})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Kelas / Rombel:</span>
                  <span>{selectedProofSubmission.kelasRombel || 'Kelas Reguler'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dosen Pengampu:</span>
                  <strong>{selectedProofSubmission.dosenNama}, {selectedProofSubmission.dosenGelar}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Butir Valid / TB:</span>
                  <span>{selectedProofSubmission.validItemCount ?? 21} valid · {selectedProofSubmission.tbItemCount ?? 0} TB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Skor Total:</span>
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {selectedProofSubmission.skorTotal.toFixed(2)} / 5.00 ({getEdomKategoriInternal(selectedProofSubmission.skorTotal)})
                  </strong>
                </div>
              </div>

              {/* QR Code Validation */}
              <div className="pt-2 flex items-center justify-center gap-3">
                <div className="p-2 bg-white rounded-xl border border-emerald-200 shadow-sm">
                  <QRCodeSVG
                    value={`https://pasca.unimen.ac.id/verifikasi/edom/${selectedProofSubmission.tokenValidasi}`}
                    size={64}
                  />
                </div>
                <div className="text-[10px] text-slate-500 leading-tight">
                  Pindai QR untuk validasi keabsahan data evaluasi Tridharma dosen di pangkalan data GPMF.
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedProofSubmission(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handlePrintProofPdf(selectedProofSubmission)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak / Unduh PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
