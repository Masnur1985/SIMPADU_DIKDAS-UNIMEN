import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LabelList,
  ReferenceLine
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Search,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  ExternalLink,
  ShieldCheck,
  Eye,
  X,
  CheckCheck,
  Lock
} from 'lucide-react';
import { computeLiveSpuReadiness } from '../../utils/spuSync';
import { useApp } from '../../context/AppContext';
import {
  DosenLuaranAkreditasiItem,
  MahasiswaKaryaAkreditasiItem,
  StatusValidasiLuaranAkreditasi
} from '../../types/akreditasi';
import {
  exportValidasiAkreditasiKaprodiCsv,
  printBeritaAcaraValidasiAkreditasiKaprodiPdf
} from '../../utils/export';

type SourceFilter = 'semua' | 'dosen' | 'mahasiswa';
type DomainFilter = 'semua' | 'penelitian' | 'pkm' | 'publikasi' | 'hki-paten';
type StatusFilter = 'semua' | StatusValidasiLuaranAkreditasi;
type CohortChartMode = 'karya' | 'gabungan';

interface CohortProgressChartDatum {
  tahun: string;
  angkatanLabel: string;
  statusAngkatan: string;
  totalMhs: number;
  totalDokumen: number;
  terverifikasi: number;
  menunggu: number;
  revisi: number;
  targetDokumen: number;
  persenValidasi: number;
  persenTarget: number;
  karyaCount: number;
  repoCount: number;
  jurnalCount: number;
}

const getCompletenessBarColor = (pct: number, totalDokumen: number): string => {
  if (totalDokumen === 0) return '#cbd5e1';
  if (pct >= 75) return '#059669';
  if (pct >= 40) return '#d97706';
  return '#e11d48';
};

const CohortProgressTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: CohortProgressChartDatum }>;
  mode: CohortChartMode;
}> = ({ active, payload, mode }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }
  const d = payload[0].payload;

  return (
    <div className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl shadow-xl p-3.5 text-xs min-w-[240px] space-y-2">
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-700/80">
        <div>
          <div className="font-bold text-white">Angkatan {d.tahun}</div>
          <div className="text-[11px] text-slate-400">
            {d.statusAngkatan} · {d.totalMhs} Mahasiswa
          </div>
        </div>
        <span className="font-mono font-bold text-emerald-400 tabular-nums text-sm">
          {d.persenValidasi}%
        </span>
      </div>

      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-300">Tervalidasi dari Berkas Masuk</span>
          <span className="font-mono font-semibold text-emerald-400">
            {d.terverifikasi} / {d.totalDokumen} ({d.persenValidasi}%)
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-300">Capaian Target SPU-4 Prodi</span>
          <span className="font-mono font-semibold text-sky-400">
            {d.terverifikasi} / {d.targetDokumen} ({d.persenTarget}%)
          </span>
        </div>
        <div className="flex justify-between gap-4 text-[11px] text-slate-400 pt-1">
          <span>Menunggu: {d.menunggu} berkas</span>
          <span>Revisi: {d.revisi} berkas</span>
        </div>
      </div>

      {mode === 'gabungan' && (
        <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
          <span>Karya Sinta/HKI: {d.karyaCount}</span>
          <span>Repositori: {d.repoCount}</span>
          <span>Jurnal Akademik: {d.jurnalCount}</span>
        </div>
      )}
    </div>
  );
};

interface UnifiedValidationRecord {
  uid: string;
  rawId: string;
  source: 'dosen' | 'mahasiswa';
  pengusulNama: string;
  pengusulIdentitas: string;
  angkatanAtauRole: string;
  kategoriLabel: string;
  domain: Exclude<DomainFilter, 'semua'>;
  judul: string;
  penerbitAtauSkema: string;
  tahun: string;
  nomorBukti: string;
  tautanBukti: string;
  namaFileBukti: string;
  elemenLabel: string;
  status: StatusValidasiLuaranAkreditasi;
  catatanVerifikasi?: string;
  tanggalInput: string;
  verifiedBy?: string;
  tanggalVerifikasi?: string;
  pelibatanInfo: string;
  dosenOriginal?: DosenLuaranAkreditasiItem;
  mahasiswaOriginal?: MahasiswaKaryaAkreditasiItem;
}

export const KaprodiValidasiAkreditasiDashboard: React.FC = () => {
  const {
    dosenLuaranList,
    mahasiswaKaryaList,
    dosenList,
    mahasiswaList,
    angkatanList,
    studentDocumentList,
    jurnalAkademikList,
    mataKuliahList,
    nilaiMahasiswaList,
    dokumenAkreditasiList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    pertemuanList,
    tesisList,
    rekognisiList,
    dokumenTugasKuliahList,
    verifyDosenLuaranAkreditasi,
    verifyMahasiswaKaryaAkreditasi,
    syncLuaranKeDataDukungAkreditasi,
    lastSyncTime
  } = useApp();

  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('semua');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('semua');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('semua');
  const [angkatanFilter, setAngkatanFilter] = useState<string>('semua');
  const [cohortChartMode, setCohortChartMode] = useState<CohortChartMode>('karya');
  const [searchQuery, setSearchQuery] = useState('');

  // Inspection / Review modal state
  const [selectedRecord, setSelectedRecord] = useState<UnifiedValidationRecord | null>(null);
  const [modalStatus, setModalStatus] = useState<StatusValidasiLuaranAkreditasi>('Terverifikasi Akreditasi');
  const [modalCatatan, setModalCatatan] = useState('');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const kaprodiVerifierName = 'Dr. Masnur, S.Pd., M.Pd. (Kaprodi S2 Dikdas)';

  // Combine Dosen and Mahasiswa accreditation data into unified real-time stream
  const unifiedRecords = useMemo<UnifiedValidationRecord[]>(() => {
    const dosenMapped: UnifiedValidationRecord[] = dosenLuaranList.map((d) => {
      let domain: Exclude<DomainFilter, 'semua'> = 'publikasi';
      if (d.kategori === 'Penelitian') domain = 'penelitian';
      else if (d.kategori === 'PKM') domain = 'pkm';
      else if (d.kategori === 'HKI' || d.kategori === 'Paten Sederhana') domain = 'hki-paten';

      return {
        uid: `dos-${d.id}`,
        rawId: d.id,
        source: 'dosen',
        pengusulNama: d.dosenNama,
        pengusulIdentitas: `NIDN ${d.dosenNidn}`,
        angkatanAtauRole: d.peranPenulis,
        kategoriLabel: d.kategori,
        domain,
        judul: d.judul,
        penerbitAtauSkema: `${d.skemaAtauPenerbit} (${d.indeksasiAtauJenis})`,
        tahun: d.tahun,
        nomorBukti: d.nomorKontrakAtauSertifikat,
        tautanBukti: d.tautanBukti,
        namaFileBukti: d.namaFileBukti,
        elemenLabel: `${d.kriteriaKode} / Elemen #${d.elemenAkreditasiNomor}`,
        status: d.statusValidasiAkreditasi,
        catatanVerifikasi: d.catatanVerifikasi,
        tanggalInput: d.tanggalInput,
        verifiedBy: d.verifiedBy,
        tanggalVerifikasi: d.tanggalVerifikasi,
        pelibatanInfo: d.pelibatanMahasiswa
          ? `${d.jumlahMahasiswaTerlibat} mahasiswa S2 terlibat`
          : 'Mandiri dosen',
        dosenOriginal: d
      };
    });

    const mhsMapped: UnifiedValidationRecord[] = mahasiswaKaryaList.map((m) => {
      const domain: Exclude<DomainFilter, 'semua'> =
        m.kategori === 'Paten HKI' || m.kategori === 'Hak Cipta Modul'
          ? 'hki-paten'
          : 'publikasi';

      return {
        uid: `mhs-${m.id}`,
        rawId: m.id,
        source: 'mahasiswa',
        pengusulNama: m.mahasiswaNama,
        pengusulIdentitas: `NIM ${m.mahasiswaNim}`,
        angkatanAtauRole: `Angkatan ${m.angkatan} / ${m.peranPenulis}`,
        kategoriLabel: m.kategori,
        domain,
        judul: m.judul,
        penerbitAtauSkema: `${m.namaJurnalAtauNomorPaten} (${m.statusPublikasi})`,
        tahun: m.tahunTerbit,
        nomorBukti: m.nomorDoiAtauSertifikatHki,
        tautanBukti: m.tautanBukti,
        namaFileBukti: m.namaFileBukti,
        elemenLabel: `K3 / Elemen #${m.elemenAkreditasiNomor} (SPU-4)`,
        status: m.statusValidasiAkreditasi,
        catatanVerifikasi: m.catatanVerifikasi,
        tanggalInput: m.tanggalInput,
        verifiedBy: m.verifiedBy,
        tanggalVerifikasi: m.tanggalVerifikasi,
        pelibatanInfo: m.dosenPembimbingPendampingNama
          ? `Pembimbing: ${m.dosenPembimbingPendampingNama}`
          : m.konsentrasi,
        mahasiswaOriginal: m
      };
    });

    return [...dosenMapped, ...mhsMapped].sort((a, b) =>
      b.tanggalInput.localeCompare(a.tanggalInput)
    );
  }, [dosenLuaranList, mahasiswaKaryaList]);

  // Real-time completeness metrics
  const metrics = useMemo(() => {
    const total = unifiedRecords.length;
    const verified = unifiedRecords.filter((r) => r.status === 'Terverifikasi Akreditasi').length;
    const pending = unifiedRecords.filter((r) => r.status === 'Menunggu Verifikasi').length;
    const revision = unifiedRecords.filter((r) => r.status === 'Perlu Dilengkapi').length;
    const pctComplete = total > 0 ? Math.round((verified / total) * 1000) / 10 : 0;

    // Penelitian & PKM Dosen
    const penelitianItems = dosenLuaranList.filter((d) => d.kategori === 'Penelitian');
    const pkmItems = dosenLuaranList.filter((d) => d.kategori === 'PKM');
    const penelitianPkmVerified = [...penelitianItems, ...pkmItems].filter(
      (d) => d.statusValidasiAkreditasi === 'Terverifikasi Akreditasi'
    ).length;

    // Publikasi (Dosen + Mahasiswa Sinta 2/3)
    const pubDosen = dosenLuaranList.filter((d) => d.kategori === 'Publikasi Ilmiah');
    const pubMhs = mahasiswaKaryaList.filter(
      (m) =>
        m.kategori === 'Jurnal Sinta 2' ||
        m.kategori === 'Jurnal Sinta 3' ||
        m.kategori === 'Jurnal Internasional'
    );
    const pubVerified = [...pubDosen, ...pubMhs].filter(
      (x) => x.statusValidasiAkreditasi === 'Terverifikasi Akreditasi'
    ).length;

    // HKI & Paten (Dosen HKI/Paten Sederhana + Mahasiswa Paten HKI/Hak Cipta)
    const hkiDosen = dosenLuaranList.filter(
      (d) => d.kategori === 'HKI' || d.kategori === 'Paten Sederhana'
    );
    const hkiMhs = mahasiswaKaryaList.filter(
      (m) => m.kategori === 'Paten HKI' || m.kategori === 'Hak Cipta Modul'
    );
    const hkiVerified = [...hkiDosen, ...hkiMhs].filter(
      (x) => x.statusValidasiAkreditasi === 'Terverifikasi Akreditasi'
    ).length;

    const spuReport = computeLiveSpuReadiness({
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
      dokumenTugasKuliahList
    });

    const spu4Item = spuReport.items.find((i) => i.id === 'spu-4');
    const spu5Item = spuReport.items.find((i) => i.id === 'spu-5');
    const spu4Pct = spu4Item?.nilaiAktualAngka ?? 0;
    const spu5Pct = spu5Item?.nilaiAktualAngka ?? 0;

    const dtpsSubmittedCount = new Set(dosenLuaranList.map((d) => d.dosenId)).size;
    const dosenBaseCount = Math.max(dosenList.length, 13);

    return {
      total,
      verified,
      pending,
      revision,
      pctComplete,
      penelitianCount: penelitianItems.length,
      pkmCount: pkmItems.length,
      penelitianPkmTotal: penelitianItems.length + pkmItems.length,
      penelitianPkmVerified,
      pubTotal: pubDosen.length + pubMhs.length,
      pubDosenCount: pubDosen.length,
      pubMhsCount: pubMhs.length,
      pubVerified,
      hkiTotal: hkiDosen.length + hkiMhs.length,
      hkiDosenCount: hkiDosen.length,
      hkiMhsCount: hkiMhs.length,
      hkiVerified,
      spu4Pct,
      spu5Pct,
      dtpsSubmittedCount,
      dosenBaseCount,
      spuReport
    };
  }, [
    unifiedRecords,
    dosenLuaranList,
    mahasiswaKaryaList,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    nilaiMahasiswaList,
    dokumenAkreditasiList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    pertemuanList,
    tesisList,
    jurnalAkademikList,
    rekognisiList,
    dokumenTugasKuliahList
  ]);

  // Recharts breakdown by accreditation domain
  const chartData = useMemo(() => {
    const buildBucket = (
      label: string,
      items: { statusValidasiAkreditasi: StatusValidasiLuaranAkreditasi }[]
    ) => ({
      kategori: label,
      Terverifikasi: items.filter((i) => i.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length,
      Menunggu: items.filter((i) => i.statusValidasiAkreditasi === 'Menunggu Verifikasi').length,
      Revisi: items.filter((i) => i.statusValidasiAkreditasi === 'Perlu Dilengkapi').length
    });

    return [
      buildBucket('Penelitian Dosen', dosenLuaranList.filter((d) => d.kategori === 'Penelitian')),
      buildBucket('PKM Dosen', dosenLuaranList.filter((d) => d.kategori === 'PKM')),
      buildBucket('Publikasi DTPS', dosenLuaranList.filter((d) => d.kategori === 'Publikasi Ilmiah')),
      buildBucket(
        'HKI & Paten Dosen',
        dosenLuaranList.filter((d) => d.kategori === 'HKI' || d.kategori === 'Paten Sederhana')
      ),
      buildBucket(
        'Publikasi Mhs Sinta',
        mahasiswaKaryaList.filter(
          (m) =>
            m.kategori === 'Jurnal Sinta 2' ||
            m.kategori === 'Jurnal Sinta 3' ||
            m.kategori === 'Jurnal Internasional'
        )
      ),
      buildBucket(
        'Paten & HKI Mhs',
        mahasiswaKaryaList.filter(
          (m) => m.kategori === 'Paten HKI' || m.kategori === 'Hak Cipta Modul'
        )
      )
    ];
  }, [dosenLuaranList, mahasiswaKaryaList]);

  // Cohort document completeness breakdown (supports SPU-4 Karya mode & Combined Student Docs mode)
  const cohortProgressData = useMemo<CohortProgressChartDatum[]>(() => {
    return angkatanList.map((ang) => {
      const mhsInCohort = mahasiswaList.filter((m) => m.angkatan === ang.tahun);
      const mhsIdsInCohort = new Set(mhsInCohort.map((m) => m.id));
      const karyaInCohort = mahasiswaKaryaList.filter((k) => k.angkatan === ang.tahun);
      const repoDocsInCohort = studentDocumentList.filter((d) => mhsIdsInCohort.has(d.mahasiswaId));
      const jurnalInCohort = jurnalAkademikList.filter(
        (j) => j.pemilikRole === 'mahasiswa' && j.angkatan === ang.tahun
      );

      const karyaVerified = karyaInCohort.filter(
        (k) => k.statusValidasiAkreditasi === 'Terverifikasi Akreditasi'
      ).length;
      const karyaPending = karyaInCohort.filter(
        (k) => k.statusValidasiAkreditasi === 'Menunggu Verifikasi'
      ).length;
      const karyaRevision = karyaInCohort.filter(
        (k) => k.statusValidasiAkreditasi === 'Perlu Dilengkapi'
      ).length;

      if (cohortChartMode === 'karya') {
        const totalDokumen = karyaInCohort.length;
        const terverifikasi = karyaVerified;
        const menunggu = karyaPending;
        const revisi = karyaRevision;
        const targetDokumen =
          ang.status === 'Mendatang' && mhsInCohort.length === 0
            ? 0
            : Math.max(1, Math.ceil(mhsInCohort.length * 0.25));
        const persenValidasi =
          totalDokumen > 0 ? Math.round((terverifikasi / totalDokumen) * 1000) / 10 : 0;
        const persenTarget =
          targetDokumen > 0
            ? Math.min(100, Math.round((terverifikasi / targetDokumen) * 1000) / 10)
            : 0;

        return {
          tahun: ang.tahun,
          angkatanLabel: `${ang.tahun}`,
          statusAngkatan: ang.status ?? 'Aktif',
          totalMhs: mhsInCohort.length,
          totalDokumen,
          terverifikasi,
          menunggu,
          revisi,
          targetDokumen,
          persenValidasi,
          persenTarget,
          karyaCount: karyaInCohort.length,
          repoCount: repoDocsInCohort.length,
          jurnalCount: jurnalInCohort.length
        };
      }

      const repoVerified = repoDocsInCohort.filter((d) => d.statusVerifikasi === 'Terverifikasi').length;
      const repoPending = repoDocsInCohort.filter((d) => d.statusVerifikasi === 'Menunggu Verifikasi').length;
      const repoRevision = repoDocsInCohort.filter((d) => d.statusVerifikasi === 'Revisi Diperlukan').length;

      const jurnalVerified = jurnalInCohort.filter(
        (j) =>
          j.statusTerakhir === 'Disetujui Pembimbing' ||
          j.statusTerakhir === 'Siap Publikasi / Ujian'
      ).length;
      const jurnalPending = jurnalInCohort.filter(
        (j) =>
          j.statusTerakhir === 'Diajukan Review Pembimbing' ||
          j.statusTerakhir === 'Dalam Penelaahan' ||
          j.statusTerakhir === 'Draf Pribadi'
      ).length;
      const jurnalRevision = jurnalInCohort.filter(
        (j) => j.statusTerakhir === 'Perlu Revisi'
      ).length;

      const totalDokumen =
        karyaInCohort.length + repoDocsInCohort.length + jurnalInCohort.length;
      const terverifikasi = karyaVerified + repoVerified + jurnalVerified;
      const menunggu = karyaPending + repoPending + jurnalPending;
      const revisi = karyaRevision + repoRevision + jurnalRevision;
      const targetDokumen =
        ang.status === 'Mendatang' && mhsInCohort.length === 0
          ? 0
          : Math.max(1, Math.ceil(mhsInCohort.length * 0.35));
      const persenValidasi =
        totalDokumen > 0 ? Math.round((terverifikasi / totalDokumen) * 1000) / 10 : 0;
      const persenTarget =
        targetDokumen > 0
          ? Math.min(100, Math.round((terverifikasi / targetDokumen) * 1000) / 10)
          : 0;

      return {
        tahun: ang.tahun,
        angkatanLabel: `${ang.tahun}`,
        statusAngkatan: ang.status ?? 'Aktif',
        totalMhs: mhsInCohort.length,
        totalDokumen,
        terverifikasi,
        menunggu,
        revisi,
        targetDokumen,
        persenValidasi,
        persenTarget,
        karyaCount: karyaInCohort.length,
        repoCount: repoDocsInCohort.length,
        jurnalCount: jurnalInCohort.length
      };
    });
  }, [angkatanList, mahasiswaList, mahasiswaKaryaList, studentDocumentList, jurnalAkademikList, cohortChartMode]);

  // Filtered table rows
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedRecords.filter((r) => {
      if (sourceFilter !== 'semua' && r.source !== sourceFilter) return false;
      if (domainFilter !== 'semua' && r.domain !== domainFilter) return false;
      if (statusFilter !== 'semua' && r.status !== statusFilter) return false;
      if (angkatanFilter !== 'semua') {
        if (r.source !== 'mahasiswa' || r.mahasiswaOriginal?.angkatan !== angkatanFilter) {
          return false;
        }
      }
      if (
        q &&
        !r.judul.toLowerCase().includes(q) &&
        !r.pengusulNama.toLowerCase().includes(q) &&
        !r.pengusulIdentitas.toLowerCase().includes(q) &&
        !r.nomorBukti.toLowerCase().includes(q) &&
        !r.penerbitAtauSkema.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [unifiedRecords, sourceFilter, domainFilter, statusFilter, angkatanFilter, searchQuery]);

  const handleQuickVerify = (rec: UnifiedValidationRecord) => {
    if (rec.source === 'dosen') {
      verifyDosenLuaranAkreditasi(
        rec.rawId,
        'Terverifikasi Akreditasi',
        kaprodiVerifierName,
        `Divalidasi oleh Kaprodi untuk kelengkapan data akreditasi ${rec.elemenLabel}.`
      );
    } else {
      verifyMahasiswaKaryaAkreditasi(
        rec.rawId,
        'Terverifikasi Akreditasi',
        kaprodiVerifierName,
        `Divalidasi oleh Kaprodi untuk pemenuhan SPU-4 (${rec.kategoriLabel}).`
      );
    }
    showToast(`Data "${rec.judul.slice(0, 42)}..." berhasil divalidasi & disinkronkan.`);
  };

  const handleOpenReviewModal = (rec: UnifiedValidationRecord) => {
    setSelectedRecord(rec);
    setModalStatus(rec.status);
    setModalCatatan(
      rec.catatanVerifikasi ||
        (rec.status === 'Menunggu Verifikasi'
          ? `Berkas bukti (${rec.namaFileBukti}) dan nomor registrasi (${rec.nomorBukti}) telah diperiksa sesuai standar LAMDIK.`
          : '')
    );
  };

  const handleSaveReviewModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecord) return;
    if (selectedRecord.source === 'dosen') {
      verifyDosenLuaranAkreditasi(
        selectedRecord.rawId,
        modalStatus,
        kaprodiVerifierName,
        modalCatatan.trim()
      );
    } else {
      verifyMahasiswaKaryaAkreditasi(
        selectedRecord.rawId,
        modalStatus,
        kaprodiVerifierName,
        modalCatatan.trim()
      );
    }
    showToast(
      `Status validasi "${selectedRecord.pengusulNama}" diperbarui ke "${modalStatus}".`
    );
    setSelectedRecord(null);
  };

  const handleVerifyAllPending = () => {
    const pendingList = unifiedRecords.filter((r) => r.status === 'Menunggu Verifikasi');
    if (pendingList.length === 0) return;

    pendingList.forEach((rec) => {
      if (rec.source === 'dosen') {
        verifyDosenLuaranAkreditasi(
          rec.rawId,
          'Terverifikasi Akreditasi',
          kaprodiVerifierName,
          `Validasi massal Kaprodi untuk ${rec.elemenLabel}.`
        );
      } else {
        verifyMahasiswaKaryaAkreditasi(
          rec.rawId,
          'Terverifikasi Akreditasi',
          kaprodiVerifierName,
          `Validasi massal Kaprodi untuk pemenuhan SPU-4 (${rec.kategoriLabel}).`
        );
      }
    });
    syncLuaranKeDataDukungAkreditasi(kaprodiVerifierName);
    showToast(
      `${pendingList.length} pengajuan menunggu verifikasi telah disahkan dan disinkronkan ke Data Dukung Akreditasi.`
    );
  };

  const handleSyncAll = () => {
    const res = syncLuaranKeDataDukungAkreditasi(kaprodiVerifierName);
    showToast(
      `Sinkronisasi real-time selesai (${res.timestamp}): ${res.dosenSynced} data dosen & ${res.mahasiswaSynced} karya mahasiswa terhubung.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Executive Action Bar */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Validasi Data Akreditasi LAMDIK</span>
              <span aria-hidden="true">/</span>
              <span>Kriteria 3, 7 & 8</span>
              <span aria-hidden="true">/</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                Sinkron terakhir {lastSyncTime}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Validasi Data Penelitian, Publikasi & HKI (Dosen dan Mahasiswa)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Pantau kelengkapan bukti fisik dosen DTPS maupun mahasiswa S2 secara real-time untuk kesiapan 5 Syarat Perlu Unggul (SPU-1 s.d. SPU-5).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {metrics.pending > 0 && (
              <button
                type="button"
                onClick={handleVerifyAllPending}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" />
                Validasi Semua Menunggu ({metrics.pending})
              </button>
            )}
            <button
              type="button"
              onClick={handleSyncAll}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center gap-2 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              Sinkronkan Real-Time
            </button>
            <button
              type="button"
              onClick={() =>
                exportValidasiAkreditasiKaprodiCsv(dosenLuaranList, mahasiswaKaryaList)
              }
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              CSV
            </button>
            <button
              type="button"
              onClick={() =>
                printBeritaAcaraValidasiAkreditasiKaprodiPdf(
                  dosenLuaranList,
                  mahasiswaKaryaList
                )
              }
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" />
              Berita Acara PDF
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kelengkapan Data Tervalidasi
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
              {metrics.pctComplete}%
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                ({metrics.verified} / {metrics.total} berkas)
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2.5 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(100, metrics.pctComplete)}%` }}
              />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
              {metrics.pending} menunggu · {metrics.revision} perlu revisi
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Penelitian & PKM Dosen (K7 / K8)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
              {metrics.penelitianPkmTotal}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                kegiatan
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
              {metrics.penelitianCount} Penelitian · {metrics.pkmCount} PKM Mitra
            </div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {metrics.penelitianPkmVerified} tervalidasi akreditasi
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Publikasi Ilmiah (SPU-4 & SPU-5)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
              {metrics.pubTotal}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                artikel
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
              {metrics.pubDosenCount} DTPS (Scopus/Sinta 2) · {metrics.pubMhsCount} Mhs (Sinta 2/3)
            </div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {metrics.pubVerified} artikel valid
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              HKI & Paten Sederhana (DJKI)
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1.5">
              {metrics.hkiTotal}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-2">
                sertifikat
              </span>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
              {metrics.hkiDosenCount} Dosen · {metrics.hkiMhsCount} Mahasiswa S2
            </div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
              {metrics.hkiVerified} sertifikat sahih
            </div>
          </div>
        </div>
      </section>

      {/* Recharts Breakdown & SPU Readiness Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sebaran Status Kelengkapan Per Kategori Data Dukung
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan real-time berkas terverifikasi, menunggu validasi, dan perlu revisi.
              </p>
            </div>
          </div>

          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 16, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="kategori"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                  height={48}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: '#f8fafc'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Terverifikasi" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Menunggu" stackId="a" fill="#d97706" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Revisi" stackId="a" fill="#e11d48" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SPU & Cohort Completeness Audit */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Kesiapan Syarat Perlu Unggul (SPU)
              </h3>
              <span className="text-xs font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {metrics.spuReport.fulfilledCount}/{metrics.spuReport.totalCount} SPU ({metrics.spuReport.readinessPct}%)
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tersinkron langsung dari data dosen DTPS, mahasiswa, RPS, EDOM, dan survei kepuasan.
            </p>

            <div className="space-y-3.5 mt-4">
              {metrics.spuReport.items.map((spu) => (
                <div key={spu.id}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700 dark:text-slate-200 truncate pr-2">
                      {spu.kode}: {spu.namaSingkat}
                    </span>
                    <span
                      className={`font-mono tabular-nums shrink-0 ${
                        spu.memenuhi5Tahun
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : spu.memenuhi3Tahun
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {spu.nilaiAktualLabel} · {spu.targetLabel}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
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
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2.5">
              Ringkasan Kesiapan Dokumen Mahasiswa
            </h4>
            <div className="space-y-2 text-xs">
              {cohortProgressData.map((c) => (
                <div
                  key={c.tahun}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/80 last:border-0"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Angkatan {c.tahun} ({c.totalMhs} mhs)
                  </span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    <strong>{c.persenValidasi}%</strong> ({c.terverifikasi}/{c.totalDokumen})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Monitor Sinkronisasi 5 Syarat Perlu Unggul (SPU-1 s.d. SPU-5) Mahasiswa & Dosen */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Monitor Kesiapan 5 Syarat Perlu Unggul (SPU-1 s.d. SPU-5) — Sinkron Data Mahasiswa & Dosen
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pemetaan real-time kontribusi dosen DTPS (SDM, RPS/asesmen, riset, publikasi, HKI) dan mahasiswa (karya Sinta 2/3, paten, kepuasan, nilai) terhadap baku mutu Unggul LAMDIK.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
              Status SPU:{' '}
              <strong className="text-emerald-700 dark:text-emerald-400">
                {metrics.spuReport.fulfilledCount} / {metrics.spuReport.totalCount} Terpenuhi ({metrics.spuReport.readinessPct}%)
              </strong>
            </div>
            <button
              type="button"
              onClick={handleSyncAll}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkronkan ke Data Dukung SPU
            </button>
          </div>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold">
                <th className="py-2.5 pr-4">Butir SPU</th>
                <th className="py-2.5 px-3">Kontribusi Data Dosen & Mahasiswa Tersinkron</th>
                <th className="py-2.5 px-3 text-right">Capaian / Target</th>
                <th className="py-2.5 px-3 text-center">Status Unggul</th>
                <th className="py-2.5 pl-3">Tindak Lanjut Kesenjangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {metrics.spuReport.items.map((spu) => (
                <tr key={spu.id} className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 min-w-[200px]">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {spu.kode} · {spu.namaSingkat}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {spu.kriteriaLabel} · Elemen #{spu.nomorElemen}
                    </div>
                  </td>
                  <td className="py-3 px-3 min-w-[260px] space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Dosen:</span>{' '}
                      {spu.detailDosenText}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">Mahasiswa:</span>{' '}
                      {spu.detailMahasiswaText}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="font-bold text-slate-900 dark:text-white">{spu.nilaiAktualLabel}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{spu.targetLabel}</div>
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span
                      className={`text-[11px] font-semibold ${
                        spu.memenuhi5Tahun
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : spu.memenuhi3Tahun
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {spu.statusLabel}
                    </span>
                  </td>
                  <td className="py-3 pl-3 min-w-[220px] text-[11px] text-slate-600 dark:text-slate-300">
                    {spu.tindakLanjutGap}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recharts Visualization: Persentase Progress Kelengkapan Dokumen Per Angkatan */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Persentase Progress Kelengkapan Dokumen Akreditasi Per Angkatan
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pemantauan persentase validasi berkas masuk dan capaian target minimal SPU-4 setiap angkatan secara real-time.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setCohortChartMode('karya')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                cohortChartMode === 'karya'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Karya Sinta & HKI (SPU-4)
            </button>
            <button
              type="button"
              onClick={() => setCohortChartMode('gabungan')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                cohortChartMode === 'gabungan'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Gabungan Dokumen & Naskah
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-5">
          {/* Recharts BarChart (0% - 100%) */}
          <div className="lg:col-span-2 h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cohortProgressData}
                margin={{ top: 24, right: 16, left: -8, bottom: 8 }}
                barGap={10}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="angkatanLabel"
                  tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(value) => `${value}%`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <ReferenceLine
                  y={75}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Ambang Siap Audit (75%)',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 11,
                    fontWeight: 600
                  }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  content={<CohortProgressTooltip mode={cohortChartMode} />}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar
                  dataKey="persenValidasi"
                  name="Tervalidasi dari Berkas Masuk (%)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                  background={{ fill: '#f1f5f9', radius: 6 }}
                >
                  {cohortProgressData.map((entry) => (
                    <Cell
                      key={`cell-validasi-${entry.tahun}`}
                      fill={getCompletenessBarColor(entry.persenValidasi, entry.totalDokumen)}
                    />
                  ))}
                  <LabelList
                    dataKey="persenValidasi"
                    position="top"
                    formatter={(value) => `${value ?? 0}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#334155' }}
                  />
                </Bar>
                <Bar
                  dataKey="persenTarget"
                  name="Capaian Target SPU-4 Angkatan (%)"
                  fill="#0284c7"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                  background={{ fill: '#f1f5f9', radius: 6 }}
                >
                  <LabelList
                    dataKey="persenTarget"
                    position="top"
                    formatter={(value) => `${value ?? 0}%`}
                    style={{ fontSize: 11, fontWeight: 700, fill: '#0369a1' }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Cohort Completeness Cards List */}
          <div className="space-y-3 flex flex-col justify-center">
            {cohortProgressData.map((c) => {
              const isSelected = angkatanFilter === c.tahun;
              const statusText =
                c.totalDokumen === 0
                  ? c.statusAngkatan === 'Mendatang'
                    ? 'Periode Mendatang'
                    : 'Belum Ada Unggahan'
                  : c.persenValidasi >= 75
                    ? 'Siap Audit LAMDIK'
                    : c.persenValidasi >= 40
                      ? 'Dalam Proses Verifikasi'
                      : 'Perlu Tindak Lanjut';
              const statusColor =
                c.totalDokumen === 0
                  ? 'text-slate-500 dark:text-slate-400'
                  : c.persenValidasi >= 75
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : c.persenValidasi >= 40
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-rose-700 dark:text-rose-400';

              return (
                <button
                  key={c.tahun}
                  type="button"
                  onClick={() =>
                    setAngkatanFilter((prev) => (prev === c.tahun ? 'semua' : c.tahun))
                  }
                  className={`w-full text-left p-3.5 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-500 dark:border-emerald-600'
                      : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        Angkatan {c.tahun}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {c.totalMhs} mahasiswa · Target {c.targetDokumen} berkas
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {c.persenValidasi}%
                      </div>
                      <div className={`text-[11px] font-semibold ${statusColor}`}>
                        {statusText}
                      </div>
                    </div>
                  </div>

                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mt-2.5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, c.persenValidasi)}%`,
                        backgroundColor: getCompletenessBarColor(c.persenValidasi, c.totalDokumen)
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mt-2 tabular-nums">
                    <span>
                      Valid: <strong className="text-slate-800 dark:text-slate-200">{c.terverifikasi}</strong> / {c.totalDokumen} berkas
                    </span>
                    <span className="font-mono text-sky-700 dark:text-sky-400">
                      Target SPU-4: {c.persenTarget}%
                    </span>
                  </div>
                </button>
              );
            })}
            {angkatanFilter !== 'semua' && (
              <button
                type="button"
                onClick={() => setAngkatanFilter('semua')}
                className="w-full py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Tampilkan Semua Angkatan di Tabel ({angkatanFilter} aktif)
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Unified Validation Queue & Table */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Interactive Segmented Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'semua', label: `Semua (${unifiedRecords.length})` },
                  { id: 'dosen', label: `Dosen (${dosenLuaranList.length})` },
                  { id: 'mahasiswa', label: `Mahasiswa (${mahasiswaKaryaList.length})` }
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSourceFilter(s.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    sourceFilter === s.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="inline-flex flex-wrap p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'semua', label: 'Semua Kategori' },
                  { id: 'penelitian', label: 'Penelitian' },
                  { id: 'pkm', label: 'PKM' },
                  { id: 'publikasi', label: 'Publikasi' },
                  { id: 'hki-paten', label: 'HKI & Paten' }
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDomainFilter(d.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    domainFilter === d.id
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search, Angkatan & Status Select */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={angkatanFilter}
              onChange={(e) => setAngkatanFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="semua">Semua Angkatan</option>
              {angkatanList.map((ang) => (
                <option key={ang.tahun} value={ang.tahun}>
                  Angkatan {ang.tahun}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="semua">Semua Status Validasi</option>
              <option value="Menunggu Verifikasi">Menunggu Verifikasi ({metrics.pending})</option>
              <option value="Terverifikasi Akreditasi">Terverifikasi Akreditasi ({metrics.verified})</option>
              <option value="Perlu Dilengkapi">Perlu Dilengkapi ({metrics.revision})</option>
            </select>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul, nama, NIM/NIDN, atau DOI..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          {filteredRecords.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Tidak ada data yang cocok dengan filter pencarian saat ini.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Sumber & Pengusul</th>
                  <th className="py-3 px-4">Kategori & Standar LAMDIK</th>
                  <th className="py-3 px-4">Judul & Skema / Jurnal</th>
                  <th className="py-3 px-4">Nomor Bukti & Lampiran</th>
                  <th className="py-3 px-4">Status Kelengkapan</th>
                  <th className="py-3 px-4 text-right">Validasi Kaprodi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRecords.map((rec) => (
                  <tr
                    key={rec.uid}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {rec.pengusulNama}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        {rec.source === 'dosen' ? 'Dosen DTPS' : 'Mahasiswa S2'} · {rec.pengusulIdentitas}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rec.angkatanAtauRole}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-teal-700 dark:text-teal-300">
                        {rec.kategoriLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        {rec.elemenLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Tahun {rec.tahun}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-md">
                      <div className="font-semibold text-slate-900 dark:text-white leading-snug">
                        {rec.judul}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                        {rec.penerbitAtauSkema}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rec.pelibatanInfo}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-[210px]">
                      <div className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 break-words">
                        {rec.nomorBukti}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {rec.namaFileBukti}
                      </div>
                      {rec.tautanBukti && rec.tautanBukti !== '#' && (
                        <a
                          href={rec.tautanBukti}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline mt-1"
                        >
                          Periksa Tautan <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {rec.status === 'Terverifikasi Akreditasi' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi Akreditasi
                        </span>
                      ) : rec.status === 'Perlu Dilengkapi' ? (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700 dark:text-rose-400">
                          <AlertTriangle className="w-3.5 h-3.5" /> Perlu Dilengkapi
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" /> Menunggu Verifikasi
                        </span>
                      )}
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        Input: {rec.tanggalInput}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                      {rec.status !== 'Terverifikasi Akreditasi' && (
                        <button
                          type="button"
                          onClick={() => handleQuickVerify(rec)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition cursor-pointer"
                        >
                          Validasi
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenReviewModal(rec)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center gap-1 transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> Tinjau
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Review & Notes Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Validasi Berkas Data Dukung Kaprodi
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {selectedRecord.kategoriLabel} · {selectedRecord.elemenLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecord(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReviewModal} className="p-6 space-y-4 text-xs">
              <div className="space-y-1">
                <div className="text-slate-500 dark:text-slate-400">Judul Karya / Kegiatan</div>
                <div className="font-bold text-slate-900 dark:text-white leading-snug">
                  {selectedRecord.judul}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Pengusul</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedRecord.pengusulNama}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Nomor Bukti / DJKI / DOI</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {selectedRecord.nomorBukti}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 dark:text-slate-400 block">Lampiran Berkas Fisik</span>
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {selectedRecord.namaFileBukti}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Keputusan Validasi Akreditasi
                </label>
                <select
                  value={modalStatus}
                  onChange={(e) => setModalStatus(e.target.value as StatusValidasiLuaranAkreditasi)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="Terverifikasi Akreditasi">Terverifikasi Akreditasi (Sahih)</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                  <option value="Perlu Dilengkapi">Perlu Dilengkapi (Minta Revisi Bukti)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Catatan Audit / Rekomendasi Kaprodi
                </label>
                <textarea
                  rows={3}
                  value={modalCatatan}
                  onChange={(e) => setModalCatatan(e.target.value)}
                  placeholder="Tuliskan catatan verifikasi atau kelengkapan berkas yang perlu diperbaiki..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedRecord(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Validasi & Sinkronkan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 dark:border-emerald-600 flex items-center gap-2.5 text-xs font-semibold max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
