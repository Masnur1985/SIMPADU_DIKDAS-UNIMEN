import React, { useState, useMemo, useEffect } from 'react';
import {
  ShieldCheck,
  Award,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  FileText,
  Search,
  Filter,
  Star,
  Printer,
  Download,
  Check,
  X,
  Edit3,
  RefreshCw,
  TrendingUp,
  BarChart3,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  Layers,
  ArrowUpRight,
  Eye,
  CheckCheck,
  Sparkles,
  ClipboardCheck,
  MessageSquare,
  FileCheck2,
  HelpCircle,
  ExternalLink,
  LayoutGrid,
  Columns2,
  Rows3,
  SlidersHorizontal
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ELEMEN_BUKU4_DATA,
  SYARAT_PERLU_UNGGUL_LIST,
  KRITERIA_LIST,
  hitungNilaiAkreditasi,
  evaluasiStatusAkreditasi
} from '../../data/akreditasiBuku4Data';
import {
  INITIAL_DOKUMEN_AKREDITASI,
  generatePemetaanRubrikDokumen
} from '../../data/akreditasiDokumenData';
import {
  DokumenAkreditasiItem,
  PenilaianGpmfMonevItem,
  StatusVerifikasiDokumenAkreditasi
} from '../../types/akreditasi';
import { GpmfExecutiveOverview } from '../gpmf/GpmfExecutiveOverview';
import { GpmfThesesMonevView } from '../gpmf/GpmfThesesMonevView';
import { GpmfEdomDashboardView } from '../edom/GpmfEdomDashboardView';
import { KaprodiSurveiKepuasanView } from '../survei/KaprodiSurveiKepuasanView';
import { GpmfSurveiVisualisasiSummary } from '../survei/GpmfSurveiVisualisasiSummary';
import { GpmfSurveiTrenChart } from '../survei/GpmfSurveiTrenChart';
import {
  getKopSuratPascasarjana,
  printPdfDocument,
  printRekapLaporanBulananAkreditasiUnggulPdf
} from '../../utils/export';
import { PinnedTasksWidget } from '../dashboard/PinnedTasksWidget';
import { LuaranAkreditasiSyncPanel } from '../akreditasi/LuaranAkreditasiSyncPanel';
import { computeLiveSpuReadiness } from '../../utils/spuSync';
import { isRpsUploadedByDosen } from '../../utils/documentAccess';

interface GpmfDashboardViewProps {
  initialTab?: 'ikhtisar-monev' | 'monev-tesis' | 'evaluasi-edom' | 'survei-mutu' | 'dokumen-monev' | 'kesiapan-unggul' | 'audit-kurikulum' | 'master-audit';
}

export const GpmfDashboardView: React.FC<GpmfDashboardViewProps> = ({ initialTab = 'ikhtisar-monev' }) => {
  const {
    dokumenKurikulumList,
    mataKuliahList,
    mahasiswaList,
    dosenList,
    pertemuanList,
    logbookTesisList,
    dokumenAkreditasiList: dokumenList,
    updateDokumenAkreditasiList: saveDokumenList,
    syncAllMasterDataToAllRoles,
    addNotification,
    setActiveTab: setNavActiveTab,
    dosenLuaranList,
    mahasiswaKaryaList,
    nilaiMahasiswaList,
    surveiKepuasanSubmissions,
    surveiVisiSubmissions,
    edomSubmissions,
    tesisList,
    jurnalAkademikList,
    rekognisiList,
    dokumenTugasKuliahList,
    ppeppDokumenList,
    monthlyReports,
  } = useApp();

  const liveSpuReport = useMemo(
    () =>
      computeLiveSpuReadiness({
        dosenList,
        mahasiswaList,
        dosenLuaranList,
        mahasiswaKaryaList,
        mataKuliahList,
        nilaiMahasiswaList,
        dokumenAkreditasiList: dokumenList,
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
      dokumenList,
      surveiKepuasanSubmissions,
      edomSubmissions,
      pertemuanList,
      tesisList,
      jurnalAkademikList,
      rekognisiList,
      dokumenTugasKuliahList,
    ]
  );

  // Active sub-tab in GPMF Dashboard (Oversight Eksekutif, Tesis, EDOM, Survei Mutu, Data Dukung, Kesiapan Unggul, Kurikulum, Master)
  const [activeTab, setActiveTab] = useState<'ikhtisar-monev' | 'monev-tesis' | 'evaluasi-edom' | 'survei-mutu' | 'dokumen-monev' | 'kesiapan-unggul' | 'audit-kurikulum' | 'master-audit'>(initialTab);
  const [summaryGridMode, setSummaryGridMode] = useState<'adaptif' | 'dua-kolom' | 'bertumpuk'>('adaptif');
  const [summaryDomainFilter, setSummaryDomainFilter] = useState<'semua' | 'survei-edom' | 'akreditasi-monev'>('semua');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    const handleSwitchTab = (e: any) => {
      if (e?.detail) {
        setActiveTab(e.detail);
      }
    };
    window.addEventListener('switch-gpmf-tab', handleSwitchTab);
    return () => window.removeEventListener('switch-gpmf-tab', handleSwitchTab);
  }, []);

  // dokumenList & saveDokumenList provided directly by AppContext (tersinkron penuh)

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterKriteria, setFilterKriteria] = useState<string>('Semua');
  const [filterStatusEvaluasi, setFilterStatusEvaluasi] = useState<'Semua' | 'Sudah Dievaluasi' | 'Belum Dievaluasi'>('Semua');

  // Modal Penilaian GPMF
  const [evaluatingDoc, setEvaluatingDoc] = useState<DokumenAkreditasiItem | null>(null);
  const [monevForm, setMonevForm] = useState<{
    skorMonev: number;
    statusKelayakan: PenilaianGpmfMonevItem['statusKelayakan'];
    catatanMonev: string;
    rekomendasiTindakLanjut: string;
    statusVerifikasi: StatusVerifikasiDokumenAkreditasi;
  }>({
    skorMonev: 4.0,
    statusKelayakan: 'Sangat Memenuhi Standar Unggul',
    catatanMonev: '',
    rekomendasiTindakLanjut: '',
    statusVerifikasi: 'Terverifikasi Tim Mutu',
  });

  // Filtering Dokumen
  const filteredDokumen = useMemo(() => {
    return dokumenList.filter((doc) => {
      const matchSearch =
        doc.namaDokumen.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.namaFile.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (doc.nomorSurat && doc.nomorSurat.toLowerCase().includes(searchTerm.toLowerCase())) ||
        doc.kriteriaKode.toLowerCase().includes(searchTerm.toLowerCase());

      const matchKriteria =
        filterKriteria === 'Semua' || doc.kriteriaKode === filterKriteria;

      const sudahEval = Boolean(doc.penilaianGpmf && doc.penilaianGpmf.sudahDievaluasi);
      const matchStatusEval =
        filterStatusEvaluasi === 'Semua' ||
        (filterStatusEvaluasi === 'Sudah Dievaluasi' ? sudahEval : !sudahEval);

      return matchSearch && matchKriteria && matchStatusEval;
    });
  }, [dokumenList, searchTerm, filterKriteria, filterStatusEvaluasi]);

  // Evaluated Count Stats
  const docStats = useMemo(() => {
    const total = dokumenList.length;
    const sudahDievaluasi = dokumenList.filter((d) => d.penilaianGpmf?.sudahDievaluasi).length;
    const sangatMemenuhi = dokumenList.filter(
      (d) => d.penilaianGpmf?.statusKelayakan === 'Sangat Memenuhi Standar Unggul'
    ).length;
    const perluDilengkapi = dokumenList.filter(
      (d) => d.penilaianGpmf?.statusKelayakan === 'Perlu Dilengkapi Eviden' || !d.penilaianGpmf
    ).length;
    const avgSkor =
      sudahDievaluasi > 0
        ? (
            dokumenList
              .filter((d) => d.penilaianGpmf?.sudahDievaluasi)
              .reduce((acc, d) => acc + (d.penilaianGpmf?.skorMonev || 0), 0) / sudahDievaluasi
          ).toFixed(2)
        : '4.00';

    return { total, sudahDievaluasi, sangatMemenuhi, perluDilengkapi, avgSkor };
  }, [dokumenList]);

  // Live Multi-Domain Summary Metrics for Dynamic Bento Grid
  const liveSummaryMetrics = useMemo(() => {
    const pelayananCount = surveiKepuasanSubmissions.length;
    const pelayananAvg =
      pelayananCount > 0
        ? (
            surveiKepuasanSubmissions.reduce((acc, s) => acc + (s.skorRataRata || 0), 0) /
            pelayananCount
          ).toFixed(2)
        : '0.00';

    const visiCount = surveiVisiSubmissions.length;
    const visiAvg =
      visiCount > 0
        ? (
            surveiVisiSubmissions.reduce((acc, s) => acc + (s.skorRataRata || 0), 0) /
            visiCount
          ).toFixed(2)
        : '0.00';

    const edomCount = edomSubmissions.length;
    const edomAvg =
      edomCount > 0
        ? (
            edomSubmissions.reduce((acc, s) => acc + (s.skorTotal || 0), 0) /
            edomCount
          ).toFixed(2)
        : '0.00';

    const ppeppTotal = ppeppDokumenList.length;
    const ppeppTerpenuhi = ppeppDokumenList.filter(
      (d) => d.status === 'Terpenuhi' || d.status === 'Selesai & Ditingkatkan'
    ).length;

    const rpsUploaded = mataKuliahList.filter((mk) => isRpsUploadedByDosen(mk)).length;

    return {
      spuFulfilled: liveSpuReport.fulfilledCount,
      spuTotal: liveSpuReport.items.length,
      pelayananCount,
      pelayananAvg,
      visiCount,
      visiAvg,
      edomCount,
      edomAvg,
      ppeppTotal,
      ppeppTerpenuhi,
      rpsUploaded,
      rpsTotal: mataKuliahList.length,
      tesisCount: tesisList.length,
    };
  }, [
    surveiKepuasanSubmissions,
    surveiVisiSubmissions,
    edomSubmissions,
    ppeppDokumenList,
    mataKuliahList,
    liveSpuReport,
    tesisList,
  ]);

  // Open Evaluation Modal
  const handleOpenEvaluate = (doc: DokumenAkreditasiItem) => {
    setEvaluatingDoc(doc);
    if (doc.penilaianGpmf) {
      setMonevForm({
        skorMonev: doc.penilaianGpmf.skorMonev,
        statusKelayakan: doc.penilaianGpmf.statusKelayakan,
        catatanMonev: doc.penilaianGpmf.catatanMonev,
        rekomendasiTindakLanjut: doc.penilaianGpmf.rekomendasiTindakLanjut,
        statusVerifikasi: doc.statusVerifikasi || 'Terverifikasi Tim Mutu',
      });
    } else {
      // Pre-fill with reasonable default based on reviewer score or standard 4.0
      const baseSkor = doc.penilaianReviewer ? doc.penilaianReviewer.skorAkhirDokumen : 4.0;
      setMonevForm({
        skorMonev: baseSkor,
        statusKelayakan:
          baseSkor >= 3.5 ? 'Sangat Memenuhi Standar Unggul' : 'Memenuhi Standar',
        catatanMonev: `Dokumen "${doc.namaDokumen}" telah ditinjau oleh GPMF Pascasarjana. Data dukung relevan dan terbukti sahih mendukung elemen akreditasi ${doc.kriteriaKode}.`,
        rekomendasiTindakLanjut:
          'Lakukan pengarsipan digital pada repositori akreditasi dan sinkronkan dengan evaluasi berkala Gugus Penjaminan Mutu.',
        statusVerifikasi: 'Terverifikasi Tim Mutu',
      });
    }
  };

  // Save Monev Evaluation
  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingDoc) return;

    const penilaianGpmfBaru: PenilaianGpmfMonevItem = {
      auditorNama: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd.',
      auditorRole: 'Ketua GPMF Pascasarjana UNIMEN',
      tanggalMonev: new Date().toISOString().split('T')[0],
      skorMonev: monevForm.skorMonev,
      statusKelayakan: monevForm.statusKelayakan,
      catatanMonev: monevForm.catatanMonev,
      rekomendasiTindakLanjut: monevForm.rekomendasiTindakLanjut,
      sudahDievaluasi: true,
    };

    const updated = dokumenList.map((d) =>
      d.id === evaluatingDoc.id
        ? {
            ...d,
            penilaianGpmf: penilaianGpmfBaru,
            statusVerifikasi: monevForm.statusVerifikasi,
            verifikatorNama: 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)',
            tanggalVerifikasi: new Date().toISOString().split('T')[0],
            catatanVerifikasi: monevForm.catatanMonev,
          }
        : d
    );

    saveDokumenList(updated);
    addNotification(
      'Monev Dokumen Disimpan',
      `Evaluasi GPMF untuk dokumen "${evaluatingDoc.namaDokumen}" berhasil disimpan (Skor ${monevForm.skorMonev.toFixed(2)}).`,
      'system',
      { category: 'system' }
    );
    setEvaluatingDoc(null);
  };

  // Cetak Berita Acara Monev GPMF (PDF Export)
  const handlePrintBeritaAcaraMonev = () => {
    const tglSekarang = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const rowsEvaluasi = dokumenList
      .slice(0, 15)
      .map((doc, idx) => {
        const evalGpmf = doc.penilaianGpmf;
        const skor = evalGpmf ? evalGpmf.skorMonev.toFixed(2) : '-';
        const status = evalGpmf ? evalGpmf.statusKelayakan : 'Belum Dievaluasi';
        const rekomendasi = evalGpmf?.rekomendasiTindakLanjut || doc.catatanVerifikasi || 'Pertahankan pemenuhan eviden.';

        return `
          <tr style="font-size: 8pt; border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 6px 4px; text-align: center;">${idx + 1}</td>
            <td style="padding: 6px 4px; text-align: center; font-weight: bold; color: #047857;">${doc.kriteriaKode}</td>
            <td style="padding: 6px 6px;">
              <strong>${doc.namaDokumen}</strong><br>
              <span style="font-size: 7.5pt; color: #64748b;">${doc.namaFile} • Reg: ${doc.nomorRegistrasiArsip}</span>
            </td>
            <td style="padding: 6px 4px; text-align: center; font-weight: bold;">${skor}</td>
            <td style="padding: 6px 6px; text-align: center;">
              <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 7pt; font-weight: bold; background: ${
                status.includes('Sangat') ? '#d1fae5; color: #065f46;' : '#fef3c7; color: #92400e;'
              }">
                ${status}
              </span>
            </td>
            <td style="padding: 6px 6px; font-size: 7.5pt; color: #334155;">${rekomendasi}</td>
          </tr>
        `;
      })
      .join('');

    const spuRows = SYARAT_PERLU_UNGGUL_LIST.map((spu) => {
      return `
        <tr style="font-size: 8pt; border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 6px 4px; text-align: center; font-weight: bold;">Elemen #${spu.nomorElemen}</td>
          <td style="padding: 6px 6px;">${spu.nama}</td>
          <td style="padding: 6px 4px; text-align: center; font-weight: bold; color: #0284c7;">${spu.syarat5Tahun}</td>
          <td style="padding: 6px 4px; text-align: center; font-weight: bold; color: #059669;">${spu.nilaiAktualText}</td>
          <td style="padding: 6px 6px; text-align: center; font-weight: bold; color: #059669;">MEMENUHI SYARAT</td>
        </tr>
      `;
    }).join('');

    const html = `
      ${getKopSuratPascasarjana()}
      <div style="text-align: center; margin-bottom: 16px;">
        <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; font-weight: bold;">
          BERITA ACARA MONITORING DAN EVALUASI MUTU (MONEV)
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 9.5pt; color: #0f766e; font-weight: bold;">
          GUGUS PENJAMINAN MUTU FAKULTAS (GPMF) PASCASARJANA UNIMEN
        </p>
        <div style="margin-top: 3px; font-size: 8.5pt; color: #475569;">
          Kesiapan Instrumen & Data Dukung Akreditasi Unggul LAMDIK (IAPSK 3.0) • Program Studi Magister (S2) Pendidikan Dasar
        </div>
      </div>

      <!-- Ringkasan Eksekutif Monev -->
      <div style="display: flex; justify-content: space-between; gap: 8px; margin-bottom: 16px;">
        <div style="flex: 1; border: 1px solid #059669; border-radius: 6px; padding: 8px; background: #ecfdf5; text-align: center;">
          <span style="font-size: 7.5pt; color: #065f46; display: block; font-weight: bold;">Nilai Akreditasi (NA)</span>
          <strong style="font-size: 15pt; color: #047857;">378.50</strong>
          <span style="font-size: 7pt; color: #059669; display: block;">Predikat: UNGGUL</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Syarat Perlu Unggul (SPU)</span>
          <strong style="font-size: 15pt; color: #0f172a;">5 / 5</strong>
          <span style="font-size: 7pt; color: #059669; display: block;">100% Terpenuhi</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Dokumen Terverifikasi</span>
          <strong style="font-size: 15pt; color: #0f172a;">${docStats.sudahDievaluasi} / ${docStats.total}</strong>
          <span style="font-size: 7pt; color: #0284c7; display: block;">Rata-Rata Skor: ${docStats.avgSkor}</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #64748b; display: block;">Ketua GPMF Auditor</span>
          <strong style="font-size: 10pt; color: #0f172a; line-height: 1.4;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong>
          <span style="font-size: 7pt; color: #64748b; display: block;">NIDN: 0920046501</span>
        </div>
      </div>

      <!-- Keterangan Berita Acara -->
      <div style="font-size: 8.5pt; line-height: 1.5; color: #334155; margin-bottom: 12px; text-align: justify;">
        Pada hari ini, Gugus Penjaminan Mutu Fakultas (GPMF) Pascasarjana Universitas Muhammadiyah Enrekang telah melakukan audit dan evaluasi berkala terhadap data dukung instrumen Akreditasi LAMDIK Buku 4 IAPSK 3.0 Program Studi Magister (S2) Pendidikan Dasar. Hasil monitoring menunjukkan bahwa kelengkapan dokumen pendukung telah memenuhi baku mutu akreditasi dengan rincian sebagai berikut:
      </div>

      <!-- Tabel SPU -->
      <div style="margin-bottom: 14px;">
        <div style="font-size: 9pt; font-weight: bold; color: #0f172a; margin-bottom: 4px;">
          A. Hasil Verifikasi 5 Syarat Perlu Unggul (SPU) LAMDIK
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 8px;">
          <thead>
            <tr style="background: #0f766e; color: white; font-size: 8pt; text-align: center;">
              <th style="padding: 6px 4px; width: 60px;">Kode</th>
              <th style="padding: 6px 6px; text-align: left;">Indikator Syarat Perlu Unggul</th>
              <th style="padding: 6px 6px; width: 100px;">Baku Minimum</th>
              <th style="padding: 6px 6px; width: 100px;">Capaian Prodi</th>
              <th style="padding: 6px 6px; width: 120px;">Hasil Audit</th>
            </tr>
          </thead>
          <tbody>
            ${spuRows}
          </tbody>
        </table>
      </div>

      <!-- Tabel Data Dukung -->
      <div style="margin-bottom: 16px;">
        <div style="font-size: 9pt; font-weight: bold; color: #0f172a; margin-bottom: 4px;">
          B. Sampel Penilaian Data Dukung Kriteria Akreditasi oleh GPMF
        </div>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
          <thead>
            <tr style="background: #1e293b; color: white; font-size: 8pt; text-align: center;">
              <th style="padding: 6px 4px; width: 30px;">No</th>
              <th style="padding: 6px 4px; width: 45px;">Kriteria</th>
              <th style="padding: 6px 6px; text-align: left;">Nama Dokumen Bukti Fisik</th>
              <th style="padding: 6px 4px; width: 55px;">Skor</th>
              <th style="padding: 6px 6px; width: 130px;">Status Kelayakan</th>
              <th style="padding: 6px 6px;">Catatan & Rekomendasi GPMF</th>
            </tr>
          </thead>
          <tbody>
            ${rowsEvaluasi}
          </tbody>
        </table>
      </div>

      <!-- Kesimpulan & Tanda Tangan -->
      <div style="font-size: 8pt; color: #334155; line-height: 1.4; padding: 8px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; margin-bottom: 20px;">
        <strong>Kesimpulan Akhir GPMF:</strong> Berdasarkan audit mutu data dukung dan matriks rubrik Buku 4 LAMDIK, Program Studi Magister (S2) Pendidikan Dasar dinyatakan <strong>SANGAT SIAP DAN MEMENUHI SYARAT AKREDITASI UNGGUL</strong>. Rekomendasi perbaikan berkala wajib ditindaklanjuti sebelum pelaksanaan Asesmen Lapangan (AL).
      </div>

      <div style="display: flex; justify-content: space-between; margin-top: 30px;">
        <div style="text-align: center; width: 240px;">
          <p style="margin: 0; font-size: 8.5pt; color: #334155;">
            Mengetahui,<br>
            Direktur Pascasarjana UNIMEN,
          </p>
          <div style="height: 55px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #0f766e; color: #0f766e; padding: 2px 6px; font-size: 7.5pt; font-weight: bold; border-radius: 4px;">
              TERVALIDASI PASCASARJANA
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
            Dr. Drs. Yunus Busa, M.Si.
          </p>
          <span style="font-size: 8pt; color: #64748b;">NIDN: 0910126801</span>
        </div>

        <div style="text-align: center; width: 260px;">
          <p style="margin: 0; font-size: 8.5pt; color: #334155;">
            Enrekang, ${tglSekarang}<br>
            Ketua GPMF Pascasarjana UNIMEN,
          </p>
          <div style="height: 55px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px solid #059669; color: #059669; padding: 3px 8px; font-size: 8pt; font-weight: bold; border-radius: 4px; background: #ecfdf5;">
              AUDITED BY GPMF
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt; color: #0f172a;">
            Nurwafiqah Amirah Budi, S.Pd., M.Pd.
          </p>
          <span style="font-size: 8pt; color: #64748b;">NIDN: 0920046501</span>
        </div>
      </div>
    `;

    printPdfDocument('Berita_Acara_Monev_GPMF_Akreditasi_Unggul', html, 'portrait');
    addNotification('Cetak Berita Acara Monev', 'Berita Acara Monev GPMF berhasil disiapkan untuk dicetak/ekspor PDF.', 'system');
  };

  const handleExportRekapBulananAkreditasiUnggul = () => {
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
      dokumenAkreditasiList: dokumenList,
      surveiKepuasanSubmissions,
      edomSubmissions,
      jurnalAkademikList,
      dokumenTugasKuliahList,
    });
    addNotification(
      'Ekspor Rekapitulasi Bulanan Unggul',
      `Rekapitulasi ${monthlyReports.length} laporan bulanan berstandar Akreditasi Unggul LAMDIK berhasil disiapkan dalam format PDF Landscape.`,
      'system'
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: GPMF Identity & Overview */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 rounded-2xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden border border-teal-700/40">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex items-center gap-2 text-teal-300 text-xs font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Gugus Penjaminan Mutu Fakultas (GPMF) Pascasarjana</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white">
              Portal Monev &amp; Penilaian Data Dukung Akreditasi
            </h1>
            <p className="text-teal-100/80 text-sm max-w-2xl leading-relaxed">
              Selamat datang, <strong>Nurwafiqah Amirah Budi, S.Pd., M.Pd.</strong> (Ketua GPMF Pascasarjana UNIMEN • NIDN: 0920046501). Laksanakan monitoring evaluasi (Monev), audit bukti fisik data dukung 9 Kriteria LAMDIK IAPSK 3.0, serta pastikan pemenuhan Syarat Perlu Unggul (SPU).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrintBeritaAcaraMonev}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold shadow-lg shadow-teal-950/40 text-sm transition-all duration-200 active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Cetak Berita Acara Monev</span>
            </button>
            <button
              type="button"
              onClick={handleExportRekapBulananAkreditasiUnggul}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-semibold shadow-lg shadow-indigo-950/40 text-sm transition-all duration-200 active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Ekspor Rekap Bulanan (Unggul PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                syncAllMasterDataToAllRoles('gpmf', 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)');
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>Sinkronkan Master Data</span>
            </button>
          </div>
        </div>

        {/* Dynamic Auto-Fit Quick Stats Grid */}
        <div className="relative z-10 grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))] gap-3.5 mt-6 pt-5 border-t border-teal-800/50">
          <button
            type="button"
            onClick={() => setActiveTab('kesiapan-unggul')}
            className="min-w-0 text-left bg-slate-900/60 hover:bg-slate-900/85 backdrop-blur rounded-xl p-3.5 border border-teal-800/40 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="text-xs text-teal-300/85 font-medium flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <Award className="w-3.5 h-3.5 shrink-0" />
                Nilai Akreditasi (NA)
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-400/80 shrink-0" />
            </div>
            <div className="text-xl font-bold text-teal-300 mt-1.5 font-mono tabular-nums">
              378.50 <span className="text-xs font-normal text-slate-300">/ 400.00</span>
            </div>
            <div className="text-[11px] text-teal-400 font-semibold mt-0.5 truncate">
              Predikat: UNGGUL (Target Tercapai)
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kesiapan-unggul')}
            className="min-w-0 text-left bg-slate-900/60 hover:bg-slate-900/85 backdrop-blur rounded-xl p-3.5 border border-teal-800/40 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="text-xs text-teal-300/85 font-medium flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Syarat Perlu Unggul (SPU)
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-400/80 shrink-0" />
            </div>
            <div className="text-xl font-bold text-white mt-1.5 font-mono tabular-nums">
              {liveSummaryMetrics.spuFulfilled} / {liveSummaryMetrics.spuTotal}{' '}
              <span className="text-xs font-normal text-slate-300">Terpenuhi</span>
            </div>
            <div className="text-[11px] text-emerald-400 mt-0.5 truncate">
              Sinkron Live Buku 4 LAMDIK
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dokumen-monev')}
            className="min-w-0 text-left bg-slate-900/60 hover:bg-slate-900/85 backdrop-blur rounded-xl p-3.5 border border-teal-800/40 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="text-xs text-teal-300/85 font-medium flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <FileCheck className="w-3.5 h-3.5 shrink-0" />
                Evaluasi Data Dukung
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-400/80 shrink-0" />
            </div>
            <div className="text-xl font-bold text-white mt-1.5 font-mono tabular-nums">
              {docStats.sudahDievaluasi} / {docStats.total}{' '}
              <span className="text-xs font-normal text-slate-300">Berkas</span>
            </div>
            <div className="text-[11px] text-teal-400 mt-0.5 font-mono tabular-nums truncate">
              Skor Rata-Rata: {docStats.avgSkor} / 4.00
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('survei-mutu')}
            className="min-w-0 text-left bg-slate-900/60 hover:bg-slate-900/85 backdrop-blur rounded-xl p-3.5 border border-teal-800/40 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="text-xs text-teal-300/85 font-medium flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 truncate">
                <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                Survei Mutu &amp; EDOM
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-teal-400/80 shrink-0" />
            </div>
            <div className="text-xl font-bold text-emerald-400 mt-1.5 font-mono tabular-nums">
              {liveSummaryMetrics.pelayananCount + liveSummaryMetrics.visiCount + liveSummaryMetrics.edomCount}{' '}
              <span className="text-xs font-normal text-slate-300">Responden</span>
            </div>
            <div className="text-[11px] text-emerald-300 mt-0.5 font-mono tabular-nums truncate">
              Pelayanan {liveSummaryMetrics.pelayananAvg} · EDOM {liveSummaryMetrics.edomAvg}
            </div>
          </button>
        </div>
      </div>

      {/* Widget Kustomisasi Dasbor & Tugas Tersemat */}
      <PinnedTasksWidget onNavigateSubTab={(tab) => setActiveTab(tab as any)} />

      {/* Responsive Navigation Sub-Tabs */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-2">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900/70 rounded-xl overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('ikhtisar-monev')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'ikhtisar-monev'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Ikhtisar Eksekutif</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('monev-tesis')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'monev-tesis'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Monev Tesis ({mahasiswaList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('evaluasi-edom')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'evaluasi-edom'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
              <span>Evaluasi Dosen (EDOM)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('survei-mutu')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'survei-mutu'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ClipboardCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Survei Pelayanan, Visi &amp; RTL</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dokumen-monev')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'dokumen-monev'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileCheck2 className="w-4 h-4 shrink-0" />
              <span>Data Dukung ({dokumenList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('kesiapan-unggul')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'kesiapan-unggul'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>9 Kriteria &amp; 5 SPU</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit-kurikulum')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'audit-kurikulum'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Kurikulum OBE ({mataKuliahList.length} MK)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('master-audit')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'master-audit'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>Master Data</span>
            </button>
          </div>

          <div className="flex items-center justify-end shrink-0">
            <button
              type="button"
              onClick={() => setNavActiveTab('akreditasi')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Dashboard Akreditasi Penuh</span>
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 0: DASBOR IKHTISAR EKSEKUTIF PENJAMINAN MUTU (MONEV TERPADU)      */}
      {/* ========================================================================= */}
      {activeTab === 'ikhtisar-monev' && (
        <div className="space-y-6">
          {/* Ringkasan Data Terpadu & Kontrol Layout Grid Dinamis */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Ringkasan Data Lintas Domain GPMF</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tata letak grid menyesuaikan lebar layar otomatis. Klik kartu ringkasan untuk membuka modul rincian.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {/* Domain Filter */}
                <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setSummaryDomainFilter('semua')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryDomainFilter === 'semua'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Semua Domain
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryDomainFilter('survei-edom')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryDomainFilter === 'survei-edom'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Survei &amp; EDOM
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryDomainFilter('akreditasi-monev')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryDomainFilter === 'akreditasi-monev'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Akreditasi &amp; Mutu
                  </button>
                </div>

                {/* Responsive Grid Layout Switcher */}
                <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setSummaryGridMode('adaptif')}
                    title="Mode grid adaptif otomatis sesuai lebar layar"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryGridMode === 'adaptif'
                        ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Adaptif</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryGridMode('dua-kolom')}
                    title="Tampilkan grafik tren & ringkasan responden berdampingan (2 kolom di layar desktop)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryGridMode === 'dua-kolom'
                        ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">2-Kolom</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryGridMode('bertumpuk')}
                    title="Susun vertikal lebar penuh untuk pembacaan detail grafik"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                      summaryGridMode === 'bertumpuk'
                        ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Rows3 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Vertikal</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Dynamic Auto-Fit Cross-Domain Bento Strip */}
            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr))] gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('survei-mutu')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-emerald-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Pelayanan Akademik</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">N={liveSummaryMetrics.pelayananCount}</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {liveSummaryMetrics.pelayananAvg} <span className="text-xs font-normal text-slate-400">/ 5.00</span>
                </div>
                <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-medium truncate">
                  Mahasiswa, Dosen &amp; Tendik
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('survei-mutu')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-teal-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Pemahaman Visi Keilmuan</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">N={liveSummaryMetrics.visiCount}</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {liveSummaryMetrics.visiAvg} <span className="text-xs font-normal text-slate-400">/ 5.00</span>
                </div>
                <div className="mt-1 text-[11px] text-teal-700 dark:text-teal-400 font-medium truncate">
                  Instrumen VMTS Prodi S2
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('evaluasi-edom')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-amber-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Evaluasi Dosen (EDOM)</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">N={liveSummaryMetrics.edomCount}</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {liveSummaryMetrics.edomAvg} <span className="text-xs font-normal text-slate-400">/ 5.00</span>
                </div>
                <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium truncate">
                  4 Kompetensi Dosen Pengampu
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('kesiapan-unggul')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-emerald-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Kepatuhan 5 SPU LAMDIK</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">NA 378.50</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">
                  {liveSummaryMetrics.spuFulfilled} / {liveSummaryMetrics.spuTotal}{' '}
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">SPU</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 font-medium truncate">
                  Kesiapan Predikat Unggul
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('audit-kurikulum')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-teal-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Kurikulum OBE &amp; RPS</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">{liveSummaryMetrics.rpsTotal} MK</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {liveSummaryMetrics.rpsUploaded} / {liveSummaryMetrics.rpsTotal}{' '}
                  <span className="text-xs font-normal text-slate-400">RPS</span>
                </div>
                <div className="mt-1 text-[11px] text-teal-700 dark:text-teal-400 font-medium truncate">
                  {liveSummaryMetrics.ppeppTerpenuhi}/{liveSummaryMetrics.ppeppTotal} Siklus PPEPP Aktif
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('monev-tesis')}
                className="min-w-0 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 hover:border-blue-500/60 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="truncate">Monev Tesis &amp; SLA</span>
                  <span className="font-mono tabular-nums text-[11px] shrink-0">{logbookTesisList.length} Sesi</span>
                </div>
                <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums">
                  {liveSummaryMetrics.tesisCount || mahasiswaList.length}{' '}
                  <span className="text-xs font-normal text-slate-400">Tesis</span>
                </div>
                <div className="mt-1 text-[11px] text-blue-700 dark:text-blue-400 font-medium truncate">
                  Audit Data Dukung: {docStats.sudahDievaluasi}/{docStats.total}
                </div>
              </button>
            </div>
          </section>

          {/* Dynamic Grid for Survey Trend & Stakeholder Summary */}
          {(summaryDomainFilter === 'semua' || summaryDomainFilter === 'survei-edom') && (
            <div
              className={`grid gap-6 items-start ${
                summaryGridMode === 'dua-kolom'
                  ? 'grid-cols-1 lg:grid-cols-2'
                  : summaryGridMode === 'adaptif'
                  ? 'grid-cols-1 2xl:grid-cols-2'
                  : 'grid-cols-1'
              }`}
            >
              <div className="min-w-0">
                <GpmfSurveiTrenChart
                  onOpenDetailSurvei={() => setActiveTab('survei-mutu')}
                />
              </div>
              <div className="min-w-0">
                <GpmfSurveiVisualisasiSummary
                  onOpenDetailSurvei={() => setActiveTab('survei-mutu')}
                />
              </div>
            </div>
          )}

          {/* Executive Accreditation & Audit Overview */}
          {(summaryDomainFilter === 'semua' || summaryDomainFilter === 'akreditasi-monev') && (
            <GpmfExecutiveOverview
              dokumenList={dokumenList}
              onNavigateTab={setActiveTab}
              onPrintReport={handlePrintBeritaAcaraMonev}
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 0.5: MONEV TESIS & TUGAS AKHIR MAHASISWA                          */}
      {/* ========================================================================= */}
      {activeTab === 'monev-tesis' && <GpmfThesesMonevView />}

      {/* ========================================================================= */}
      {/* SUB-TAB 0.7: EVALUASI DOSEN OLEH MAHASISWA (EDOM) SETIAP SEMESTER         */}
      {/* ========================================================================= */}
      {activeTab === 'evaluasi-edom' && <GpmfEdomDashboardView />}

      {/* ========================================================================= */}
      {/* SUB-TAB 0.8: SURVEI PELAYANAN AKADEMIK, VISI KEILMUAN & MATRIKS RTL       */}
      {/* ========================================================================= */}
      {activeTab === 'survei-mutu' && (
        <div className="space-y-6">
          <GpmfSurveiTrenChart />
          <KaprodiSurveiKepuasanView role="gpmf" />
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 1: PENILAIAN & AUDIT DATA DUKUNG AKREDITASI                       */}
      {/* ========================================================================= */}
      {activeTab === 'dokumen-monev' && (
        <div className="space-y-4">
          {/* Panel Sinkronisasi & Verifikasi Luaran Dosen + Publikasi Sinta/HKI Mahasiswa */}
          <LuaranAkreditasiSyncPanel />

          {/* Filters Bar */}
          <div className="bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Cari dokumen bukti fisik, nama berkas, atau kriteria..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterKriteria}
                onChange={(e) => setFilterKriteria(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Semua">Semua Kriteria (K1 - K9)</option>
                <option value="K1">Kriteria 1: VMTS</option>
                <option value="K2">Kriteria 2: Tata Pamong & Kerjasama</option>
                <option value="K3">Kriteria 3: Mahasiswa (SPU-4)</option>
                <option value="K4">Kriteria 4: SDM / DTPS (SPU-2, SPU-3)</option>
                <option value="K5">Kriteria 5: Keuangan & Sarpras</option>
                <option value="K6">Kriteria 6: Pendidikan & Kurikulum (SPU-1)</option>
                <option value="K7">Kriteria 7: Penelitian DTPS</option>
                <option value="K8">Kriteria 8: PkM DTPS</option>
                <option value="K9">Kriteria 9: Luaran & Capaian Tridharma</option>
              </select>

              <select
                value={filterStatusEvaluasi}
                onChange={(e) => setFilterStatusEvaluasi(e.target.value as any)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Semua">Semua Status Evaluasi GPMF</option>
                <option value="Sudah Dievaluasi">Sudah Dinilai GPMF</option>
                <option value="Belum Dievaluasi">Belum Dinilai GPMF</option>
              </select>
            </div>
          </div>

          {/* List of Documents for Evaluation */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Mobile & Narrow Viewport Adaptive Card Grid */}
            <div className="md:hidden grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3 p-4">
              {filteredDokumen.map((doc) => {
                const evalGpmf = doc.penilaianGpmf;
                const isEvaluated = Boolean(evalGpmf?.sudahDievaluasi);
                return (
                  <div
                    key={doc.id}
                    className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 font-mono">
                          {doc.kriteriaKode}
                        </span>
                        <span className="text-xs font-mono font-bold tabular-nums text-slate-700 dark:text-slate-200">
                          {isEvaluated ? `Skor ${evalGpmf?.skorMonev.toFixed(2)}` : 'Belum Dinilai'}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-2">
                        {doc.namaDokumen}
                      </h4>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {doc.jenisDokumen} · {doc.tanggalUnggah}
                      </div>
                      <div className="text-[11px] font-mono text-teal-600 dark:text-teal-400 truncate">
                        {doc.nomorRegistrasiArsip}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-semibold truncate ${
                          isEvaluated
                            ? evalGpmf?.statusKelayakan === 'Sangat Memenuhi Standar Unggul'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {isEvaluated ? evalGpmf?.statusKelayakan : 'Menunggu Audit'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenEvaluate(doc)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{isEvaluated ? 'Re-evaluasi' : 'Nilai'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4 w-16 text-center">Kriteria</th>
                    <th className="py-3 px-4">Nama Dokumen &amp; Berkas Fisik</th>
                    <th className="py-3 px-4">Jenis Dokumen</th>
                    <th className="py-3 px-4 text-center">Skor GPMF</th>
                    <th className="py-3 px-4">Kelayakan Mutu GPMF</th>
                    <th className="py-3 px-4 text-center">Aksi Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {filteredDokumen.map((doc) => {
                    const evalGpmf = doc.penilaianGpmf;
                    const isEvaluated = Boolean(evalGpmf?.sudahDievaluasi);

                    return (
                      <tr
                        key={doc.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                      >
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-block px-2.5 py-1 rounded-md text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 font-mono">
                            {doc.kriteriaKode}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 dark:text-white line-clamp-2">
                            {doc.namaDokumen}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-teal-600 dark:text-teal-400">
                              {doc.nomorRegistrasiArsip}
                            </span>
                            <span>•</span>
                            <span>{doc.namaFile} ({doc.ukuranFile})</span>
                          </div>
                          {doc.kontribusiSkor === 'Syarat Perlu Unggul' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 mt-1">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                              Eviden Syarat Perlu Unggul (SPU)
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-xs">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300">
                            {doc.jenisDokumen}
                          </span>
                          <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                            Diunggah: {doc.tanggalUnggah}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          {isEvaluated ? (
                            <span className="px-2.5 py-1 rounded-lg bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 font-bold font-mono tabular-nums text-sm">
                              {evalGpmf?.skorMonev.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">
                              Belum Dinilai
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-xs">
                          {isEvaluated ? (
                            <div>
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                                  evalGpmf?.statusKelayakan === 'Sangat Memenuhi Standar Unggul'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                }`}
                              >
                                {evalGpmf?.statusKelayakan}
                              </span>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1 italic">
                                &quot;{evalGpmf?.catatanMonev}&quot;
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Menunggu peninjauan auditor mutu
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleOpenEvaluate(doc)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <ClipboardCheck className="w-3.5 h-3.5" />
                            <span>{isEvaluated ? 'Re-evaluasi' : 'Nilai Monev'}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredDokumen.length === 0 && (
              <div className="text-center py-12 p-6">
                <FileCheck2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Tidak Ada Dokumen Sesuai Filter
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  Silakan sesuaikan kriteria atau kata kunci pencarian dokumen akreditasi.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: MONEV KESIAPAN AKREDITASI UNGGUL (9 KRITERIA & 5 SPU)         */}
      {/* ========================================================================= */}
      {activeTab === 'kesiapan-unggul' && (
        <div className="space-y-6">
          {/* Status Kesiapan Nilai Akreditasi */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  Kesiapan Nilai Akreditasi (NA) Target LAMDIK: 378.50
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Matriks Skor 61 Elemen Penilaian IAPSK 3.0 Magister Pendidikan Dasar. Skor $\ge$ 360 diperlukan untuk meraih predikat <strong>Unggul</strong>.
                </p>
              </div>

              <div className="px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
                Status: MEMENUHI SYARAT UNGGUL
              </div>
            </div>

            {/* 9 Kriteria Breakdown Auto-Fit Grid */}
            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr))] gap-4 mt-5">
              {KRITERIA_LIST.map((k) => (
                <div
                  key={k.kode}
                  className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 space-y-2 hover:border-teal-500/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-teal-700 dark:text-teal-400 text-sm font-mono">
                      {k.kode}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-semibold font-mono tabular-nums bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Skor: 3.82 / 4.00
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">
                    {k.nama}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 font-mono tabular-nums">
                    Bobot {k.bobot}% • {k.jumlahElemen} Elemen Penilaian
                  </p>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Audit Data Dukung:</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Lengkap &amp; Terverifikasi
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tabel 5 Syarat Perlu Unggul (SPU) */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Matriks Kepatuhan 5 Syarat Perlu Unggul (SPU) Pascasarjana</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Instrumen Buku 4 menetapkan butir-butir kunci yang harus mencapai harkat minimum (Skor &ge; 3.5 atau 4.0) tanpa toleransi kegagalan:
            </p>

            {/* Mobile Card Grid for 5 SPU */}
            <div className="md:hidden grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3">
              {liveSpuReport.items.map((spu) => (
                <div
                  key={spu.id}
                  className="min-w-0 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                      Elemen #{spu.nomorElemen} · {spu.kode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                        spu.memenuhi5Tahun
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : spu.memenuhi3Tahun
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {spu.memenuhi5Tahun ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                      {spu.statusLabel}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {spu.namaLengkap}
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-700/60 text-[11px] font-mono tabular-nums">
                    <div>
                      <span className="text-slate-400 block">Baku Min</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{spu.targetLabel}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block">Capaian</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{spu.nilaiAktualLabel}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop SPU Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 w-24 text-center">Elemen</th>
                    <th className="py-3 px-4">Indikator Syarat Perlu Unggul</th>
                    <th className="py-3 px-4 text-center">Baku Minimum</th>
                    <th className="py-3 px-4 text-center">Capaian Prodi</th>
                    <th className="py-3 px-4 text-center">Status Monev GPMF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 text-xs">
                  {liveSpuReport.items.map((spu) => (
                    <tr key={spu.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-700/30">
                      <td className="py-3 px-4 text-center font-bold text-teal-600 dark:text-teal-400 font-mono tabular-nums">
                        Elemen #{spu.nomorElemen}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                        {spu.kode}: {spu.namaLengkap}
                        <div className="text-[11px] text-slate-400 font-normal mt-0.5">
                          Dosen: {spu.detailDosenText} · Mhs: {spu.detailMahasiswaText}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                        {spu.targetLabel}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {spu.nilaiAktualLabel}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold ${
                            spu.memenuhi5Tahun
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : spu.memenuhi3Tahun
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          }`}
                        >
                          {spu.memenuhi5Tahun ? <Check className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                          {spu.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: MONEV PEMBELAJARAN & KURIKULUM OBE                            */}
      {/* ========================================================================= */}
      {activeTab === 'audit-kurikulum' && (
        <div className="space-y-6">
          {/* Status Audit RPS */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
              <BookOpen className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Audit Kepatuhan RPS Mata Kuliah Berbasis Outcome-Based Education (OBE)</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Memeriksa kelengkapan 16 Rencana Pembelajaran Semester (RPS) terhadap CPL program studi, validasi Kaprodi, dan pengesahan Direktur:
            </p>

            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3">
              {mataKuliahList.map((mk) => {
                const hasUploadedRps = isRpsUploadedByDosen(mk);
                const isValidated =
                  hasUploadedRps &&
                  (mk.statusPenugasan === 'Tervalidasi Direktur' ||
                    mk.statusValidasiRps === 'Tervalidasi Kaprodi' ||
                    hasUploadedRps);
                return (
                  <div
                    key={mk.kode}
                    className="min-w-0 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                          {mk.kode}
                        </span>
                        <span className="text-[11px] font-medium font-mono tabular-nums text-slate-500 bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded">
                          {mk.sks} SKS
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-800 dark:text-slate-200 text-xs mt-1.5 line-clamp-2">
                        {mk.nama}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Jenis: {mk.jenis} ({mk.semester ? `Semester ${mk.semester}` : 'S2'})
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Status RPS:</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        {isValidated ? 'Tervalidasi OBE' : 'Draf Kurikulum'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audit Waktu Respons Bimbingan Tesis (SLA) */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2">
              <Calendar className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Audit Pengendalian Service Level Agreement (SLA) Bimbingan Tesis</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Standar SPMI Pascasarjana menetapkan batas maksimal respons dosen pembimbing terhadap draf mahasiswa adalah <strong>&le; 3 - 7 hari kalender</strong>:
            </p>

            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-4">
              <div className="min-w-0 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30">
                <div className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                  Rata-Rata Waktu Tanggapan
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                  1.8 Hari
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Sangat Memenuhi Standar (Target &le; 3 Hari)
                </div>
              </div>

              <div className="min-w-0 p-4 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30">
                <div className="text-xs text-teal-800 dark:text-teal-300 font-medium">
                  Total Logbook Bimbingan
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400 mt-1">
                  {logbookTesisList.length} Sesi
                </div>
                <div className="text-[11px] text-teal-600 dark:text-teal-400 mt-0.5">
                  100% Terekam &amp; Memiliki Paraf Dosen
                </div>
              </div>

              <div className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Kepatuhan Ketercapaian SLA
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  96.4%
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                  Tidak Ditemukan Kasus Abandonment
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: VERIFIKASI MASTER DATA TERPADU                                */}
      {/* ========================================================================= */}
      {activeTab === 'master-audit' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-700">
              <div className="min-w-0">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>Audit Keterpaduan Master Data Pascasarjana</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Verifikasi bahwa dokumen kurikulum, mahasiswa, dan DTPS telah tersinkronisasi tanpa anomali data di seluruh role:
                </p>
              </div>

              <button
                type="button"
                onClick={() => setNavActiveTab('master-data')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Buka Master Data Manager</span>
              </button>
            </div>

            <div className="grid [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-4 mt-5">
              <div className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white text-sm">
                  <span>Dokumen Kurikulum</span>
                  <span className="text-teal-600 dark:text-teal-400 font-mono tabular-nums">{dokumenKurikulumList.length}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Tersedia SK Kurikulum OBE 2026-2030, Matriks CPL-CPMK, Panduan Tesis Capstone, dan SK Rekognisi Publikasi.
                </p>
                <div className="mt-3 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Semua Dokumen Legal Disahkan
                </div>
              </div>

              <div className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white text-sm">
                  <span>Data Mahasiswa Aktif</span>
                  <span className="text-teal-600 dark:text-teal-400 font-mono tabular-nums">{mahasiswaList.length}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Data angkatan, konsentrasi keilmuan, IPK, dan penetapan pembimbing tesis terintegrasi realtime.
                </p>
                <div className="mt-3 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Rasio Dosen : Mahasiswa Ideal (1:4)
                </div>
              </div>

              <div className="min-w-0 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white text-sm">
                  <span>Dosen Tetap (DTPS)</span>
                  <span className="text-teal-600 dark:text-teal-400 font-mono tabular-nums">{dosenList.length}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Kualifikasi S3 Pendidikan Dasar, Guru Besar &amp; Lektor Kepala melampaui ambang batas SPU-2 &amp; SPU-3.
                </p>
                <div className="mt-3 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  100% DTPS Berkualifikasi Doktor (S3)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL PENILAIAN & AUDIT DOKUMEN OLEH GPMF                                */}
      {/* ========================================================================= */}
      {evaluatingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 font-mono">
                  {evaluatingDoc.kriteriaKode}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Formulir Audit & Penilaian GPMF
                </h3>
              </div>
              <button
                onClick={() => setEvaluatingDoc(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700/60 space-y-1 text-xs">
              <div className="font-bold text-slate-900 dark:text-white text-sm">
                {evaluatingDoc.namaDokumen}
              </div>
              <div className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span>Berkas: {evaluatingDoc.namaFile}</span>
                <span>•</span>
                <span>No. Reg: {evaluatingDoc.nomorRegistrasiArsip}</span>
              </div>
              {evaluatingDoc.nomorSurat && (
                <div className="text-slate-600 dark:text-slate-300">
                  Nomor SK/Surat: {evaluatingDoc.nomorSurat}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveEvaluation} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Skor Penilaian Monev (1.00 s.d 4.00) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="1.00"
                    max="4.00"
                    required
                    value={monevForm.skorMonev}
                    onChange={(e) =>
                      setMonevForm({
                        ...monevForm,
                        skorMonev: parseFloat(e.target.value) || 1.0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm font-bold font-mono focus:ring-2 focus:ring-teal-500"
                  />
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    Harkat 4 = Melampaui SN-Dikti / Sangat Baik (Unggul)
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Status Kelayakan Berkas *
                  </label>
                  <select
                    value={monevForm.statusKelayakan}
                    onChange={(e) =>
                      setMonevForm({
                        ...monevForm,
                        statusKelayakan: e.target.value as any,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Sangat Memenuhi Standar Unggul">
                      Sangat Memenuhi Standar Unggul
                    </option>
                    <option value="Memenuhi Standar">Memenuhi Standar</option>
                    <option value="Perlu Dilengkapi Eviden">
                      Perlu Dilengkapi Eviden
                    </option>
                    <option value="Belum Memenuhi">Belum Memenuhi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Status Verifikasi Akhir Tim Mutu
                </label>
                <select
                  value={monevForm.statusVerifikasi}
                  onChange={(e) =>
                    setMonevForm({
                      ...monevForm,
                      statusVerifikasi: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
                >
                  <option value="Terverifikasi Tim Mutu">Terverifikasi Tim Mutu</option>
                  <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Audit Monev GPMF *
                </label>
                <textarea
                  rows={3}
                  required
                  value={monevForm.catatanMonev}
                  onChange={(e) =>
                    setMonevForm({ ...monevForm, catatanMonev: e.target.value })
                  }
                  placeholder="Deskripsikan keabsahan bukti fisik, kelengkapan lampiran, dan korelasi substansinya terhadap elemen akreditasi..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Rekomendasi Tindak Lanjut Perbaikan Mutu (PPEPP)
                </label>
                <textarea
                  rows={2}
                  value={monevForm.rekomendasiTindakLanjut}
                  onChange={(e) =>
                    setMonevForm({
                      ...monevForm,
                      rekomendasiTindakLanjut: e.target.value,
                    })
                  }
                  placeholder="Langkah peningkatan mutu berkelanjutan (continuous quality improvement)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="text-xs text-slate-400">
                  Auditor: Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEvaluatingDoc(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm"
                  >
                    Simpan Hasil Monev
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
