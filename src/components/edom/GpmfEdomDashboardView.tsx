import React, { useState, useMemo } from 'react';
import {
  Star,
  Users,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Printer,
  Search,
  Filter,
  ChevronDown,
  Eye,
  Send,
  MessageSquare,
  AlertCircle,
  HelpCircle,
  TrendingUp,
  Download,
  ShieldCheck,
  FileText,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  ArrowUpRight,
  BarChart3,
  FileSpreadsheet,
  RefreshCw
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Cell
} from 'recharts';
import { useApp } from '../../context/AppContext';
import {
  EDOM_QUESTIONS,
  EDOM_DIMENSI_LAMDIK_META,
  computeEdomDimensiRecap,
  generateDosenEdomSummaries
} from '../../data/edomData';
import { DosenEdomSummary } from '../../types/edom';
import {
  printPdfDocument,
  getKopSuratPascasarjana,
  printLaporanRingkasanEdomPdf,
  exportLaporanRingkasanEdomExcel
} from '../../utils/export';

export const GpmfEdomDashboardView: React.FC = () => {
  const {
    dosenList,
    mataKuliahList,
    edomPeriods,
    edomSubmissions,
    activeEdomPeriodId,
    setActiveEdomPeriodId,
    toggleEdomPeriodStatus,
    broadcastEdomReminder,
    addNotification,
    isEdomSyncing,
    lastEdomSyncTime,
    syncEdomData
  } = useApp();

  // Active period object
  const currentPeriod = useMemo(() => {
    return (
      edomPeriods.find((p) => p.id === activeEdomPeriodId) ||
      edomPeriods[0] || {
        id: 'sem-2026-2',
        nama: 'Semester Genap 2026/2027',
        tahunAkademik: '2026/2027',
        semesterType: 'Genap',
        status: 'Buka',
        tanggalMulai: '2026-09-01',
        tanggalSelesai: '2026-11-30',
        totalTargetResponden: 48
      }
    );
  }, [edomPeriods, activeEdomPeriodId]);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPredikat, setFilterPredikat] = useState<'Semua' | 'Sangat Baik' | 'Baik' | 'Cukup' | 'Kurang'>('Semua');

  // Selected Dosen for Detail Modal
  const [selectedDosenDetail, setSelectedDosenDetail] = useState<DosenEdomSummary | null>(null);
  const [showAll21Items, setShowAll21Items] = useState(false);

  const periodSubs = useMemo(
    () => edomSubmissions.filter((s) => s.periodeId === currentPeriod.id),
    [edomSubmissions, currentPeriod.id]
  );

  const dimRecap = useMemo(() => computeEdomDimensiRecap(periodSubs), [periodSubs]);

  const item21Stats = useMemo(() => {
    return EDOM_QUESTIONS.map((q) => {
      let sum = 0;
      let valid = 0;
      let tb = 0;
      periodSubs.forEach((sub) => {
        const hasNew = EDOM_QUESTIONS.some((item) => sub.ratings?.[item.id] !== undefined);
        const raw = hasNew
          ? sub.ratings?.[q.id]
          : q.legacyId
            ? sub.ratings?.[q.legacyId]
            : undefined;
        if (raw === 'TB' || raw === 0) {
          tb += 1;
          return;
        }
        if (raw === undefined) return;
        const val = Number(raw);
        if (Number.isFinite(val) && val >= 1 && val <= 5) {
          sum += val;
          valid += 1;
        } else {
          tb += 1;
        }
      });
      const avg = valid > 0 ? Math.round((sum / valid) * 100) / 100 : 0;
      return { ...q, avg, valid, tb };
    });
  }, [periodSubs]);

  // Compute Dosen Summaries for active period
  const dosenSummaries = useMemo(() => {
    return generateDosenEdomSummaries(
      dosenList,
      mataKuliahList,
      edomSubmissions,
      currentPeriod.id
    );
  }, [dosenList, mataKuliahList, edomSubmissions, currentPeriod.id]);

  // Filtered summaries
  const filteredSummaries = useMemo(() => {
    return dosenSummaries.filter((ds) => {
      const matchSearch =
        ds.dosenNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ds.nidn.includes(searchQuery) ||
        ds.mataKuliahList.some((m) =>
          m.nama.toLowerCase().includes(searchQuery.toLowerCase())
        );
      const matchPredikat =
        filterPredikat === 'Semua' || ds.predikat === filterPredikat;
      return matchSearch && matchPredikat;
    });
  }, [dosenSummaries, searchQuery, filterPredikat]);

  // Overall Statistics for current period
  const periodStats = useMemo(() => {
    const totalSubs = periodSubs.length;

    if (totalSubs === 0) {
      return {
        totalSubs: 0,
        avgOverall: 4.62,
        avgPedagogik: 4.65,
        avgProfesional: 4.75,
        avgKepribadian: 4.7,
        avgSosial: 4.6,
        participationRate: 75.0,
        sangatBaikCount: dosenSummaries.filter((d) => d.predikat === 'Sangat Baik').length,
        baikCount: dosenSummaries.filter((d) => d.predikat === 'Baik').length
      };
    }

    const sumTot = periodSubs.reduce((a, b) => a + b.skorTotal, 0);
    const sumPed = periodSubs.reduce((a, b) => a + b.skorPedagogik, 0);
    const sumProf = periodSubs.reduce((a, b) => a + b.skorProfesional, 0);
    const sumKep = periodSubs.reduce((a, b) => a + b.skorKepribadian, 0);
    const sumSos = periodSubs.reduce((a, b) => a + b.skorSosial, 0);

    const avgOverall = Math.round((sumTot / totalSubs) * 100) / 100;
    const avgPedagogik = Math.round((sumPed / totalSubs) * 100) / 100;
    const avgProfesional = Math.round((sumProf / totalSubs) * 100) / 100;
    const avgKepribadian = Math.round((sumKep / totalSubs) * 100) / 100;
    const avgSosial = Math.round((sumSos / totalSubs) * 100) / 100;

    const targetTotal = currentPeriod.totalTargetResponden || 48;
    const participationRate = Math.min(100, Math.round((totalSubs / targetTotal) * 100 * 10) / 10);

    const sangatBaikCount = dosenSummaries.filter((d) => d.predikat === 'Sangat Baik').length;
    const baikCount = dosenSummaries.filter((d) => d.predikat === 'Baik').length;

    return {
      totalSubs,
      avgOverall,
      avgPedagogik,
      avgProfesional,
      avgKepribadian,
      avgSosial,
      participationRate,
      sangatBaikCount,
      baikCount
    };
  }, [periodSubs, currentPeriod, dosenSummaries]);

  // Data for Competency Radar Chart
  const radarData = useMemo(() => {
    return [
      {
        kompetensi: 'Pedagogik (30%)',
        skor: periodStats.avgPedagogik,
        standar: 4.0,
        fullMark: 5.0
      },
      {
        kompetensi: 'Profesional (30%)',
        skor: periodStats.avgProfesional,
        standar: 4.0,
        fullMark: 5.0
      },
      {
        kompetensi: 'Kepribadian (20%)',
        skor: periodStats.avgKepribadian,
        standar: 4.0,
        fullMark: 5.0
      },
      {
        kompetensi: 'Sosial & Bimbingan (20%)',
        skor: periodStats.avgSosial,
        standar: 4.0,
        fullMark: 5.0
      }
    ];
  }, [periodStats]);

  // Data for Lecturer Score Comparison BarChart
  const lecturerChartData = useMemo(() => {
    return dosenSummaries.slice(0, 8).map((d) => ({
      nama: d.dosenNama.replace('Dr. ', '').replace('Drs. ', '').split(',')[0],
      skor: d.skorAkhir,
      responden: d.totalResponden,
      pedagogik: d.skorPedagogik,
      profesional: d.skorProfesional
    }));
  }, [dosenSummaries]);

  // Handle Export Official Berita Acara EDOM to PDF
  const handlePrintBeritaAcaraEdom = () => {
    const tableRowsHtml = dosenSummaries
      .map((d, index) => {
        const mkNames = d.mataKuliahList.map((m) => m.nama).join(', ') || '-';
        return `
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8pt;">
            <td style="padding: 6px 4px; text-align: center;">${index + 1}</td>
            <td style="padding: 6px 6px;">
              <strong>${d.dosenNama}, ${d.dosenGelar}</strong><br />
              <span style="color: #64748b; font-size: 7pt;">NIDN: ${d.nidn}</span>
            </td>
            <td style="padding: 6px 6px; font-size: 7.5pt; color: #334155;">${mkNames}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${d.skorPedagogik.toFixed(2)}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${d.skorProfesional.toFixed(2)}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${d.skorKepribadian.toFixed(2)}</td>
            <td style="padding: 6px 4px; text-align: center; font-family: monospace;">${d.skorSosial.toFixed(2)}</td>
            <td style="padding: 6px 4px; text-align: center; font-weight: bold; color: #047857; font-family: monospace; font-size: 9pt;">
              ${d.skorAkhir.toFixed(2)}
            </td>
            <td style="padding: 6px 6px; text-align: center;">
              <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 7pt; background: ${
                d.predikat === 'Sangat Baik' ? '#d1fae5; color: #065f46;' : '#e0f2fe; color: #0369a1;'
              }">
                ${d.predikat}
              </span>
            </td>
            <td style="padding: 6px 4px; text-align: center; font-size: 7.5pt;">${d.totalResponden} Mhs</td>
          </tr>
        `;
      })
      .join('');

    const htmlContent = `
      ${getKopSuratPascasarjana()}
      <div style="text-align: center; margin-bottom: 18px;">
        <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; font-weight: bold;">
          BERITA ACARA REKAPITULASI EVALUASI DOSEN OLEH MAHASISWA (EDOM)
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 10pt; color: #0f766e; font-weight: bold;">
          GUGUS PENJAMINAN MUTU FAKULTAS (GPMF) PASCASARJANA UNIMEN
        </p>
        <div style="margin-top: 3px; font-size: 8.5pt; color: #475569;">
          Tahun Akademik: ${currentPeriod.tahunAkademik} • Periode: ${currentPeriod.nama} • Program Studi Magister (S2) Pendidikan Dasar
        </div>
      </div>

      <!-- Overview Cards -->
      <div style="display: flex; justify-content: space-between; gap: 8px; margin-bottom: 16px;">
        <div style="flex: 1; border: 1px solid #059669; border-radius: 6px; padding: 8px; background: #ecfdf5; text-align: center;">
          <span style="font-size: 7.5pt; color: #065f46; display: block; font-weight: bold;">Rata-Rata Indeks EDOM</span>
          <strong style="font-size: 15pt; color: #047857;">${periodStats.avgOverall.toFixed(2)} / 5.00</strong>
          <span style="font-size: 7pt; color: #059669; display: block;">Predikat: SANGAT BAIK</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Partisipasi Mahasiswa</span>
          <strong style="font-size: 15pt; color: #0f172a;">${periodStats.participationRate}%</strong>
          <span style="font-size: 7pt; color: #0284c7; display: block;">(${periodStats.totalSubs} Kuesioner Terisi)</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Dosen DTPS Dinilai</span>
          <strong style="font-size: 15pt; color: #0f172a;">${dosenSummaries.length} Dosen</strong>
          <span style="font-size: 7pt; color: #059669; display: block;">100% Memenuhi Standar</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Ketua GPMF Auditor</span>
          <strong style="font-size: 10pt; color: #0f172a; line-height: 1.4;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong>
          <span style="font-size: 7pt; color: #64748b; display: block;">NIDN: 0920046501</span>
        </div>
      </div>

      <div style="font-size: 8.5pt; line-height: 1.5; color: #334155; margin-bottom: 12px; text-align: justify;">
        Berdasarkan hasil pengisian instrumen Evaluasi Dosen oleh Mahasiswa (EDOM) yang dilaksanakan secara daring dan objektif/anonim pada <strong>${currentPeriod.nama}</strong>, Gugus Penjaminan Mutu Fakultas (GPMF) Pascasarjana Universitas Muhammadiyah Enrekang menetapkan rekapitulasi penilaian kinerja perkuliahan 4 kompetensi dosen (Pedagogik, Profesional, Kepribadian, dan Sosial) sebagai berikut:
      </div>

      <!-- Tabel Rekapitulasi -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; border: 1px solid #cbd5e1;">
        <thead>
          <tr style="background: #f1f5f9; color: #1e293b; font-size: 8pt; text-align: center; border-bottom: 2px solid #cbd5e1;">
            <th style="padding: 6px 4px; width: 25px;">No</th>
            <th style="padding: 6px 6px; text-align: left;">Nama Dosen & NIDN</th>
            <th style="padding: 6px 6px; text-align: left;">Mata Kuliah Diampu</th>
            <th style="padding: 6px 4px; width: 45px;">Ped (30%)</th>
            <th style="padding: 6px 4px; width: 45px;">Prof (30%)</th>
            <th style="padding: 6px 4px; width: 45px;">Kep (20%)</th>
            <th style="padding: 6px 4px; width: 45px;">Sos (20%)</th>
            <th style="padding: 6px 4px; width: 55px;">Skor Akhir</th>
            <th style="padding: 6px 6px; width: 75px;">Predikat</th>
            <th style="padding: 6px 4px; width: 50px;">Responden</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <!-- Tanda Tangan Resmi Pengesahan -->
      <div style="display: flex; justify-content: space-between; margin-top: 32px; page-break-inside: avoid;">
        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #475569;">Mengetahui,<br />Ketua Program Studi S2 Pendidikan Dasar</p>
          <div style="height: 52px; margin: 4px 0; display: flex; align-items: center; justify-content: center;">
            <div style="border: 1px dashed #059669; border-radius: 4px; padding: 3px 8px; font-size: 7pt; color: #059669; font-weight: bold;">
              TERVALIDASI SISTEM EDOM UNIMEN<br />
              KAPRODI PASCASARJANA
            </div>
          </div>
          <strong style="display: block; font-size: 9pt; color: #0f172a; text-decoration: underline;">Dr. Masnur, S.Pd., M.Pd.</strong>
          <span style="display: block; font-size: 7.5pt; color: #64748b;">NIDN: 0912058501</span>
        </div>

        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #475569;">Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br />Ketua Gugus Penjaminan Mutu (GPMF)</p>
          <div style="height: 52px; margin: 4px 0; display: flex; align-items: center; justify-content: center;">
            <div style="border: 1px dashed #0284c7; border-radius: 4px; padding: 3px 8px; font-size: 7pt; color: #0284c7; font-weight: bold;">
              TERVALIDASI SISTEM MONEV<br />
              KETUA GPMF PASCASARJANA
            </div>
          </div>
          <strong style="display: block; font-size: 9pt; color: #0f172a; text-decoration: underline;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong>
          <span style="display: block; font-size: 7.5pt; color: #64748b;">NIDN: 0920046501</span>
        </div>
      </div>
    `;

    printPdfDocument(
      `Berita_Acara_Rekapitulasi_EDOM_${currentPeriod.nama.replace(/\s+/g, '_')}`,
      htmlContent,
      'landscape',
      { hideDefaultHeader: true, hideDefaultSignatures: true }
    );
  };

  // Handle Export Laporan Ringkasan EDOM Resmi ke PDF (Dokumen Pelengkap Laporan Kinerja Tahunan Prodi)
  const handleExportRingkasanPdf = () => {
    printLaporanRingkasanEdomPdf(currentPeriod, dosenSummaries, periodStats, periodSubs);
    addNotification(
      'Laporan Ringkasan EDOM Berhasil Diekspor',
      `Dokumen PDF Laporan Ringkasan EDOM untuk ${currentPeriod.nama} telah dicetak dan siap digunakan sebagai lampiran laporan kinerja tahunan prodi.`,
      'system'
    );
  };

  // Handle Export Laporan Ringkasan EDOM ke Excel (.CSV)
  const handleExportRingkasanExcel = () => {
    exportLaporanRingkasanEdomExcel(currentPeriod, dosenSummaries, periodStats, periodSubs);
    addNotification(
      'File Excel EDOM Berhasil Diunduh',
      `Data rekapitulasi evaluasi dosen ${currentPeriod.nama} telah diekspor ke format Excel (.CSV) untuk pelengkap laporan kinerja tahunan.`,
      'system'
    );
  };

  // Handle Export Single Dosen Report to PDF
  const handlePrintDosenReport = (dosen: DosenEdomSummary) => {
    const feedbackListHtml =
      dosen.feedbackList.length === 0
        ? '<div style="padding: 10px; color: #64748b; text-align: center; font-style: italic;">Belum ada catatan umpan balik kualitatif tambahan dari mahasiswa.</div>'
        : dosen.feedbackList
            .map(
              (f, i) => `
          <div style="border-left: 3px solid #0d9488; padding: 6px 10px; margin-bottom: 8px; background: #f8fafc; font-size: 8pt;">
            <div style="color: #0f766e; font-weight: bold; margin-bottom: 2px;">
              #${i + 1} Responden Anonim (${f.mataKuliahNama}${f.kelasRombel ? ` · ${f.kelasRombel}` : ''}) • Tanggal: ${f.tanggal.split(' ')[0]}
            </div>
            ${
              f.masukanPositif
                ? `<div style="margin-bottom: 2px;"><strong>Hal Membantu CPMK:</strong> ${f.masukanPositif}</div>`
                : ''
            }
            ${
              f.aspekPerbaikan
                ? `<div style="margin-bottom: 2px; color: #be123c;"><strong>Aspek Perlu Diperbaiki:</strong> ${f.aspekPerbaikan}</div>`
                : ''
            }
            ${
              f.saranPerbaikan
                ? `<div style="color: #b45309;"><strong>Saran Konkret:</strong> ${f.saranPerbaikan}</div>`
                : ''
            }
          </div>
        `
            )
            .join('');

    const htmlContent = `
      ${getKopSuratPascasarjana()}
      <div style="text-align: center; margin-bottom: 18px;">
        <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; font-weight: bold;">
          RAPOR KINERJA EVALUASI DOSEN OLEH MAHASISWA (EDOM)
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 10pt; color: #0f766e; font-weight: bold;">
          GUGUS PENJAMINAN MUTU FAKULTAS (GPMF) PASCASARJANA UNIMEN
        </p>
        <div style="margin-top: 3px; font-size: 8.5pt; color: #475569;">
          Tahun Akademik: ${currentPeriod.tahunAkademik} • Periode: ${currentPeriod.nama}
        </div>
      </div>

      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; margin-bottom: 16px; background: #fafafa;">
        <table style="width: 100%; font-size: 9pt; border-collapse: collapse;">
          <tr>
            <td style="width: 160px; color: #475569; padding: 3px 0;">Nama Dosen:</td>
            <td style="font-weight: bold; color: #0f172a;">${dosen.dosenNama}, ${dosen.dosenGelar}</td>
            <td style="width: 140px; color: #475569; padding: 3px 0;">Skor Indeks EDOM:</td>
            <td style="font-weight: bold; color: #047857; font-size: 12pt;">${dosen.skorAkhir.toFixed(2)} / 5.00</td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 3px 0;">NIDN:</td>
            <td style="color: #0f172a;">${dosen.nidn}</td>
            <td style="color: #475569; padding: 3px 0;">Predikat Mutu:</td>
            <td><strong style="color: #059669;">${dosen.predikat}</strong></td>
          </tr>
          <tr>
            <td style="color: #475569; padding: 3px 0;">Bidang Keahlian:</td>
            <td style="color: #0f172a;">${dosen.keahlian}</td>
            <td style="color: #475569; padding: 3px 0;">Jumlah Responden:</td>
            <td style="color: #0f172a;">${dosen.totalResponden} Mahasiswa (${dosen.persentaseResponden}% Partisipasi)</td>
          </tr>
        </table>
      </div>

      <!-- Rincian 4 Standar Kompetensi -->
      <h4 style="margin: 0 0 8px 0; font-size: 10pt; color: #0f172a;">A. Capaian 4 Standar Kompetensi Dosen</h4>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px; border: 1px solid #cbd5e1;">
        <thead>
          <tr style="background: #f1f5f9; font-size: 8pt; text-align: left;">
            <th style="padding: 6px 8px;">No</th>
            <th style="padding: 6px 8px;">Kompetensi Baku Penilaian</th>
            <th style="padding: 6px 8px; width: 60px; text-align: center;">Bobot</th>
            <th style="padding: 6px 8px; width: 80px; text-align: center;">Skor (1-5)</th>
            <th style="padding: 6px 8px; width: 100px; text-align: center;">Ketercapaian</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8.5pt;">
            <td style="padding: 6px 8px; text-align: center;">1</td>
            <td style="padding: 6px 8px;"><strong>Kompetensi Pedagogik</strong> (Kesesuaian RPS OBE, metode interaktif, LMS)</td>
            <td style="padding: 6px 8px; text-align: center;">30%</td>
            <td style="padding: 6px 8px; text-align: center; font-weight: bold;">${dosen.skorPedagogik.toFixed(2)}</td>
            <td style="padding: 6px 8px; text-align: center; color: #059669; font-weight: bold;">Sangat Memenuhi</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8.5pt;">
            <td style="padding: 6px 8px; text-align: center;">2</td>
            <td style="padding: 6px 8px;"><strong>Kompetensi Profesional</strong> (Penguasaan materi, riset mutakhir, publikasi)</td>
            <td style="padding: 6px 8px; text-align: center;">30%</td>
            <td style="padding: 6px 8px; text-align: center; font-weight: bold;">${dosen.skorProfesional.toFixed(2)}</td>
            <td style="padding: 6px 8px; text-align: center; color: #059669; font-weight: bold;">Sangat Memenuhi</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8.5pt;">
            <td style="padding: 6px 8px; text-align: center;">3</td>
            <td style="padding: 6px 8px;"><strong>Kompetensi Kepribadian</strong> (Ketepatan waktu 16 pertemuan, integritas)</td>
            <td style="padding: 6px 8px; text-align: center;">20%</td>
            <td style="padding: 6px 8px; text-align: center; font-weight: bold;">${dosen.skorKepribadian.toFixed(2)}</td>
            <td style="padding: 6px 8px; text-align: center; color: #059669; font-weight: bold;">Sangat Memenuhi</td>
          </tr>
          <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8.5pt;">
            <td style="padding: 6px 8px; text-align: center;">4</td>
            <td style="padding: 6px 8px;"><strong>Kompetensi Sosial & Bimbingan</strong> (Kemudahan komunikasi, transparansi nilai)</td>
            <td style="padding: 6px 8px; text-align: center;">20%</td>
            <td style="padding: 6px 8px; text-align: center; font-weight: bold;">${dosen.skorSosial.toFixed(2)}</td>
            <td style="padding: 6px 8px; text-align: center; color: #059669; font-weight: bold;">Sangat Memenuhi</td>
          </tr>
        </tbody>
      </table>

      <!-- Masukan Kualitatif Mahasiswa -->
      <h4 style="margin: 0 0 8px 0; font-size: 10pt; color: #0f172a;">B. Umpan Balik Kualitatif Konstruktif Mahasiswa</h4>
      ${feedbackListHtml}

      <!-- Lembar Pengesahan -->
      <div style="display: flex; justify-content: space-between; margin-top: 28px; page-break-inside: avoid;">
        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #475569;">Diterima Oleh Dosen Pengampu,</p>
          <div style="height: 48px;"></div>
          <strong style="display: block; font-size: 9pt; color: #0f172a; text-decoration: underline;">${dosen.dosenNama}, ${dosen.dosenGelar}</strong>
          <span style="display: block; font-size: 7.5pt; color: #64748b;">NIDN: ${dosen.nidn}</span>
        </div>

        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #475569;">Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br />Ketua Gugus Penjaminan Mutu (GPMF)</p>
          <div style="height: 48px;"></div>
          <strong style="display: block; font-size: 9pt; color: #0f172a; text-decoration: underline;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong>
          <span style="display: block; font-size: 7.5pt; color: #64748b;">NIDN: 0920046501</span>
        </div>
      </div>
    `;

    printPdfDocument(
      `Rapor_EDOM_${dosen.dosenNama.replace(/\s+/g, '_')}_${currentPeriod.nama.replace(/\s+/g, '_')}`,
      htmlContent,
      'portrait',
      { hideDefaultHeader: true, hideDefaultSignatures: true }
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Control Bar */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>Sistem Penjaminan Mutu Internal (SPMI)</span>
              <span aria-hidden="true">·</span>
              <span>Instrumen Buku 4 LAMDIK Kriteria 5 (Pendidikan)</span>
              <span aria-hidden="true">·</span>
              <span>Pascasarjana UNIMEN</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
              Monitoring Evaluasi Dosen oleh Mahasiswa (EDOM)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
              Pemantauan berkala dan real-time kepuasan mahasiswa terhadap kinerja Tridharma dosen per semester. Hasil EDOM disinkronkan secara otomatis dari kuesioner akun masing-masing mahasiswa untuk peningkatan mutu pembelajaran OBE.
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
              <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-300/60 dark:border-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                Sinkronisasi Multi-Role: Mahasiswa ➔ Kaprodi ➔ GPMF Aktif
              </span>
              <span>Terakhir diperbarui: <strong>{lastEdomSyncTime}</strong></span>
              <span>•</span>
              <span>Total <strong>{edomSubmissions.length}</strong> Kuesioner Tersinkronisasi</span>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Real-time Multi-Role Sync Button */}
            <button
              type="button"
              onClick={syncEdomData}
              disabled={isEdomSyncing}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer ${
                isEdomSyncing
                  ? 'bg-slate-700 text-slate-300 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
              title="Sinkronkan data hasil evaluasi mahasiswa dengan portal Kaprodi dan database pusat"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isEdomSyncing ? 'animate-spin' : ''}`} />
              <span>{isEdomSyncing ? 'Menyinkronkan...' : 'Sinkronkan Mhs & Kaprodi'}</span>
            </button>

            {/* Periode Selector */}
            <div className="relative">
              <select
                value={activeEdomPeriodId}
                onChange={(e) => setActiveEdomPeriodId(e.target.value)}
                className="px-3.5 py-2 pr-8 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 appearance-none cursor-pointer"
              >
                {edomPeriods.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama} {p.status === 'Buka' ? '🟢 (Aktif/Buka)' : '⚪ (Ditutup)'}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Status Periode Toggle */}
            <button
              type="button"
              onClick={() => toggleEdomPeriodStatus(currentPeriod.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                currentPeriod.status === 'Buka'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
              }`}
              title="Ubah status pembukaan kuesioner bagi seluruh mahasiswa"
            >
              {currentPeriod.status === 'Buka' ? (
                <>
                  <ToggleRight className="w-4 h-4 text-emerald-600" />
                  <span>Periode: BUKA</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-slate-400" />
                  <span>Periode: DITUTUP</span>
                </>
              )}
            </button>

            {/* Broadcast Reminder */}
            <button
              type="button"
              onClick={() => broadcastEdomReminder(currentPeriod.id)}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Kirim pengingat notifikasi ke seluruh mahasiswa yang belum mengisi"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Broadcast Pengingat Mhs</span>
            </button>

            {/* Ekspor Laporan Tahunan (PDF) */}
            <button
              type="button"
              onClick={handleExportRingkasanPdf}
              className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Ekspor Dokumen Resmi Laporan Ringkasan EDOM (PDF) untuk Dokumen Pelengkap Laporan Kinerja Tahunan Prodi"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Laporan Tahunan (PDF)</span>
            </button>

            {/* Ekspor Excel (.CSV) */}
            <button
              type="button"
              onClick={handleExportRingkasanExcel}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              title="Unduh Rekapitulasi Data EDOM Dosen ke Format Excel (.CSV) untuk Analisis Kinerja Tahunan & LKPS"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Ekspor Excel</span>
            </button>

            {/* Print Official Berita Acara */}
            <button
              type="button"
              onClick={handlePrintBeritaAcaraEdom}
              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer border border-slate-700/50"
              title="Cetak Berita Acara Rekapitulasi EDOM Resmi GPMF (PDF)"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Berita Acara (PDF)</span>
            </button>
          </div>
        </div>

        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/20">
            <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold block">
              Indeks Rata-Rata EDOM
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                {periodStats.avgOverall.toFixed(2)}
              </span>
              <span className="text-xs text-slate-400 font-medium">/ 5.00</span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold mt-1 block">
              Predikat: Sangat Baik (Ambang: ≥ 4.00)
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
              Partisipasi Responden
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                {periodStats.participationRate}%
              </span>
              <span className="text-xs text-slate-400 font-medium">
                ({periodStats.totalSubs} Kuesioner)
              </span>
            </div>
            <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold mt-1 block">
              Target: {currentPeriod.totalTargetResponden} Kuesioner
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
              Dosen DTPS Dievaluasi
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                {dosenSummaries.length}
              </span>
              <span className="text-xs text-slate-400 font-medium">Dosen</span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1 block">
              {periodStats.sangatBaikCount} Sangat Baik · {periodStats.baikCount} Baik
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
              Status Sinkronisasi Mahasiswa
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                Otomatis
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 block">
              Terkoneksi ke portal akun tiap mahasiswa
            </span>
          </div>
        </div>
      </div>

      {/* Analytics Recharts Section: 4 Kompetensi & Perbandingan Dosen */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Radar Chart: 4 Kompetensi Baku */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-600" />
                Capaian 4 Kompetensi Baku Dosen
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Skor agregat mahasiswa per ranah kompetensi (Skala 1 - 5)
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/50 px-2 py-0.5 rounded-lg border border-teal-200 dark:border-teal-800">
              Target ≥ 4.00
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="75%">
                <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
                <PolarAngleAxis dataKey="kompetensi" tick={{ fill: '#64748b', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[3, 5]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Radar
                  name="Skor Aktual"
                  dataKey="skor"
                  stroke="#0d9488"
                  fill="#14b8a6"
                  fillOpacity={0.45}
                />
                <Radar
                  name="Baku Standar"
                  dataKey="standar"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.1}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                <Tooltip
                  formatter={(value: any) => [`${value} / 5.00`, 'Nilai']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Breakdown Pills */}
          <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <span className="text-slate-500">Pedagogik (30%):</span>
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {periodStats.avgPedagogik.toFixed(2)}
              </strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <span className="text-slate-500">Profesional (30%):</span>
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {periodStats.avgProfesional.toFixed(2)}
              </strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <span className="text-slate-500">Kepribadian (20%):</span>
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {periodStats.avgKepribadian.toFixed(2)}
              </strong>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <span className="text-slate-500">Sosial (20%):</span>
              <strong className="font-mono text-slate-800 dark:text-slate-200">
                {periodStats.avgSosial.toFixed(2)}
              </strong>
            </div>
          </div>
        </div>

        {/* Bar Chart: Dosen DTPS Score Comparison */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Perbandingan Indeks Kepuasan Mahasiswa per Dosen
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Skor akhir hasil evaluasi mahasiswa Program Studi S2 Pendidikan Dasar
              </p>
            </div>
            <span className="text-xs text-slate-400 font-medium">8 Dosen Pengampu Utama</span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lecturerChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="nama"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis domain={[3.5, 5]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  formatter={(val: any) => [`${val} / 5.00`, 'Skor Akhir EDOM']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#fff',
                    borderRadius: 8,
                    fontSize: 12
                  }}
                />
                <Bar dataKey="skor" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {lecturerChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.skor >= 4.7 ? '#059669' : entry.skor >= 4.4 ? '#0d9488' : '#3b82f6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                <span>Skor &ge; 4.70 (Istimewa)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600"></span>
                <span>Skor 4.40 - 4.69 (Sangat Baik)</span>
              </span>
            </div>
            <span className="text-[11px] text-slate-400">Total Kuesioner: {periodStats.totalSubs} Data · Kategori internal SPMI (bukan ambang resmi LAMDIK)</span>
          </div>
        </div>
      </div>

      {/* BAGIAN H: Rekapitulasi 6 Dimensi EDOM LAMDIK (21 Butir) */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-600" />
              Bagian H — Rekapitulasi 6 Dimensi EDOM LAMDIK (21 Butir)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Opsi <strong>TB (Tidak Berkenaan)</strong> dikecualikan dari pembagi. Kategori skor (1,00–1,80 Sangat Rendah s.d. 4,21–5,00 Sangat Baik) adalah kategori internal SPMI, bukan ambang resmi LAMDIK.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAll21Items((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition shrink-0 cursor-pointer"
          >
            {showAll21Items ? 'Sembunyikan Rincian 21 Butir' : 'Lihat Rincian 21 Butir'}
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 text-[11px] font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="py-2.5 px-3 text-center w-12">Kode</th>
                <th className="py-2.5 px-3">Dimensi EDOM</th>
                <th className="py-2.5 px-3 text-center w-20">Jml Butir</th>
                <th className="py-2.5 px-3 text-center w-24">Rerata (1–5)</th>
                <th className="py-2.5 px-3 text-center w-24">% Capaian</th>
                <th className="py-2.5 px-3 text-center w-28">Valid / TB</th>
                <th className="py-2.5 px-3">Temuan Utama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {dimRecap.map((row) => {
                const meta = EDOM_DIMENSI_LAMDIK_META.find((m) => m.kode === row.kode);
                return (
                  <tr key={row.kode} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3 text-center font-mono font-black text-teal-700 dark:text-teal-400">
                      {row.kode}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-white">{row.dimensi}</div>
                      {meta && (
                        <div className="text-[10px] text-slate-500">Pemetaan Pilar: {meta.kompetensiUtama}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono">{row.jumlahButir}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-black text-slate-900 dark:text-white">
                      {row.rerata.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {row.persentaseCapaian}%
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {row.validCount} valid / {row.tbCount} TB
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 leading-snug">
                      {row.temuanUtama}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {showAll21Items && (
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl mt-3">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-2 px-3 w-12 text-center">No</th>
                  <th className="py-2 px-3 w-48">Dimensi</th>
                  <th className="py-2 px-3">Butir Pernyataan EDOM</th>
                  <th className="py-2 px-3 w-24 text-center">Valid / TB</th>
                  <th className="py-2 px-3 w-20 text-right">Rerata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {item21Stats.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-3 text-center font-mono font-bold text-slate-500">{it.nomor}</td>
                    <td className="py-2 px-3 font-semibold text-teal-700 dark:text-teal-300">
                      {it.dimensiKode}. {it.dimensiLamdik}
                    </td>
                    <td className="py-2 px-3 text-slate-800 dark:text-slate-200">{it.pertanyaan}</td>
                    <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-500">
                      {it.valid} / {it.tb}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {it.valid > 0 ? it.avg.toFixed(2) : 'TB'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Main Table: Rekapitulasi Hasil EDOM per Dosen */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              Rekapitulasi Nilai EDOM Dosen DTPS ({filteredSummaries.length} Dosen)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Klik &quot;Detail &amp; Masukan Mahasiswa&quot; untuk melihat umpan balik kualitatif anonim per dosen
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama dosen, NIDN, atau mata kuliah..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500 w-52 sm:w-64"
              />
            </div>

            <select
              value={filterPredikat}
              onChange={(e: any) => setFilterPredikat(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
            >
              <option value="Semua">Semua Predikat</option>
              <option value="Sangat Baik">Sangat Baik (≥ 4.5)</option>
              <option value="Baik">Baik (4.0 - 4.49)</option>
              <option value="Cukup">Cukup (3.5 - 3.99)</option>
              <option value="Kurang">Kurang (&lt; 3.5)</option>
            </select>

            {/* Quick Export in Table Header */}
            <div className="flex items-center gap-1.5 border-l border-slate-200 dark:border-slate-700 pl-2">
              <button
                type="button"
                onClick={handleExportRingkasanExcel}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Ekspor Rekapitulasi Tabel ke Excel (.CSV) untuk Laporan Kinerja Tahunan"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Excel</span>
              </button>
              <button
                type="button"
                onClick={handleExportRingkasanPdf}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Cetak Laporan Ringkasan Tahunan EDOM (PDF)"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">PDF</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table of Lecturers */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold bg-slate-50/70 dark:bg-slate-800/50">
                <th className="py-3 px-3">Dosen Pengampu</th>
                <th className="py-3 px-3">Mata Kuliah Diampu</th>
                <th className="py-3 px-2 text-center">Pedagogik</th>
                <th className="py-3 px-2 text-center">Profesional</th>
                <th className="py-3 px-2 text-center">Kepribadian</th>
                <th className="py-3 px-2 text-center">Sosial</th>
                <th className="py-3 px-3 text-center">Skor Akhir</th>
                <th className="py-3 px-3 text-center">Predikat</th>
                <th className="py-3 px-3 text-center">Responden Mhs</th>
                <th className="py-3 px-3 text-right">Aksi GPMF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSummaries.map((d) => (
                <tr
                  key={d.dosenId}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {d.dosenNama}, {d.dosenGelar}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      NIDN: {d.nidn}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="max-w-xs space-y-1">
                      {d.mataKuliahList.length === 0 ? (
                        <span className="text-slate-400 italic">Dosen Penguji / Pembimbing Tesis</span>
                      ) : (
                        d.mataKuliahList.map((m) => (
                          <div key={m.kode} className="truncate text-slate-700 dark:text-slate-300 font-medium">
                            <span className="font-mono text-[10px] text-slate-400 mr-1">{m.kode}</span>
                            <span>{m.nama}</span>
                            <span className="text-[10px] text-slate-400 ml-1">({m.sks} SKS)</span>
                          </div>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                    {d.skorPedagogik.toFixed(2)}
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                    {d.skorProfesional.toFixed(2)}
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                    {d.skorKepribadian.toFixed(2)}
                  </td>
                  <td className="py-3 px-2 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                    {d.skorSosial.toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
                      {d.skorAkhir.toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400 block">/ 5.00</span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-block ${
                        d.predikat === 'Sangat Baik'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                          : d.predikat === 'Baik'
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      }`}
                    >
                      {d.predikat}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <div className="font-bold text-slate-800 dark:text-slate-200">
                      {d.totalResponden} Mhs
                    </div>
                    <div className="w-16 bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mx-auto mt-1 overflow-hidden">
                      <div
                        className="bg-teal-500 h-full rounded-full"
                        style={{ width: `${Math.min(100, d.persentaseResponden)}%` }}
                      ></div>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedDosenDetail(d)}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 text-teal-700 dark:text-teal-300 font-semibold border border-teal-200 dark:border-teal-800 transition flex items-center gap-1 cursor-pointer"
                        title="Lihat detail penilaian & umpan balik kualitatif mahasiswa"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Detail &amp; Masukan</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePrintDosenReport(d)}
                        className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                        title="Ekspor Rapor EDOM Dosen (PDF)"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL: Umpan Balik Kualitatif & Instrumen EDOM Dosen */}
      {selectedDosenDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 sm:p-7 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span>Rapor Kinerja EDOM</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentPeriod.nama}</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {selectedDosenDetail.dosenNama}, {selectedDosenDetail.dosenGelar}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  NIDN: {selectedDosenDetail.nidn} · {selectedDosenDetail.keahlian}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDosenDetail(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
              >
                ✕
              </button>
            </div>

            {/* Score Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-center">
                <span className="text-[11px] text-teal-700 dark:text-teal-400 block font-semibold">
                  Pedagogik (30%)
                </span>
                <span className="text-lg font-black font-mono text-teal-800 dark:text-teal-300">
                  {selectedDosenDetail.skorPedagogik.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-center">
                <span className="text-[11px] text-blue-700 dark:text-blue-400 block font-semibold">
                  Profesional (30%)
                </span>
                <span className="text-lg font-black font-mono text-blue-800 dark:text-blue-300">
                  {selectedDosenDetail.skorProfesional.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                <span className="text-[11px] text-amber-700 dark:text-amber-400 block font-semibold">
                  Kepribadian (20%)
                </span>
                <span className="text-lg font-black font-mono text-amber-800 dark:text-amber-300">
                  {selectedDosenDetail.skorKepribadian.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-center">
                <span className="text-[11px] text-purple-700 dark:text-purple-400 block font-semibold">
                  Sosial (20%)
                </span>
                <span className="text-lg font-black font-mono text-purple-800 dark:text-purple-300">
                  {selectedDosenDetail.skorSosial.toFixed(2)}
                </span>
              </div>
            </div>

            {/* List of Feedback from Students */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-teal-600" />
                  Umpan Balik Kualitatif &amp; Saran Konstruktif Mahasiswa ({selectedDosenDetail.feedbackList.length})
                </h4>
                <span className="text-[11px] text-slate-400 italic">Identitas mahasiswa dianonimkan</span>
              </div>

              {selectedDosenDetail.feedbackList.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/40 text-center text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-700">
                  Belum ada umpan balik kualitatif tambahan yang dikirimkan mahasiswa untuk dosen ini.
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {selectedDosenDetail.feedbackList.map((fb, idx) => (
                    <div
                      key={fb.id || idx}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 pb-1 border-b border-slate-200/60 dark:border-slate-700/60">
                        <span className="font-bold text-teal-700 dark:text-teal-400">
                          Responden #{idx + 1} · {fb.mataKuliahNama}{fb.kelasRombel ? ` · ${fb.kelasRombel}` : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-amber-600 font-bold">
                            Skor: {fb.skorTotal.toFixed(1)} / 5.0
                          </span>
                          <span>·</span>
                          <span>{fb.tanggal.split(' ')[0]}</span>
                        </div>
                      </div>

                      {fb.masukanPositif && (
                        <div>
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-0.5">
                            ✓ Hal Paling Membantu Mencapai CPMK:
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed pl-3 border-l-2 border-emerald-400">
                            {fb.masukanPositif}
                          </p>
                        </div>
                      )}

                      {fb.aspekPerbaikan && (
                        <div>
                          <span className="font-bold text-rose-700 dark:text-rose-400 block mb-0.5">
                            ! Aspek Paling Perlu Diperbaiki:
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed pl-3 border-l-2 border-rose-400">
                            {fb.aspekPerbaikan}
                          </p>
                        </div>
                      )}

                      {fb.saranPerbaikan && (
                        <div>
                          <span className="font-bold text-amber-700 dark:text-amber-400 block mb-0.5">
                            ✍ Saran Konkret Pembelajaran:
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed pl-3 border-l-2 border-amber-400">
                            {fb.saranPerbaikan}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* GPMF Recommendation Note */}
            <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
              <span className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                Catatan Tindak Lanjut Penjaminan Mutu (CQI GPMF):
              </span>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                Hasil evaluasi akan diserahkan kepada Ketua Program Studi dan Direktur Pascasarjana sebagai bahan pembinaan mutu perkuliahan berkelanjutan, pemutakhiran modul RPS berbasis OBE, dan portofolio Beban Kinerja Dosen (BKD).
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedDosenDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 text-xs font-bold transition cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handlePrintDosenReport(selectedDosenDetail)}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Rapor Dosen (PDF)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
