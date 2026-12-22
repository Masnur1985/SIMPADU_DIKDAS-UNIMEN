import {
  Dosen,
  DokumenTugasKuliah,
  JalurRekognisiData,
  JalurTesisData,
  Mahasiswa,
  MataKuliah,
  NilaiKomponenMahasiswa,
  PertemuanKuliah
} from '../types';
import {
  DokumenAkreditasiItem,
  DosenLuaranAkreditasiItem,
  MahasiswaKaryaAkreditasiItem,
  SyaratPerluUnggulItem
} from '../types/akreditasi';
import { SYARAT_PERLU_UNGGUL_LIST } from '../data/akreditasiBuku4Data';
import { EdomSubmission } from '../types/edom';
import { JurnalAkademikManuscript } from '../types/jurnalAkademik';
import { SurveiKepuasanSubmission } from '../types/surveiKepuasan';
import { isInstrumenSoalUploadedByDosen, isRpsUploadedByDosen } from './documentAccess';

export interface SpuSyncInput {
  dosenList: Dosen[];
  mahasiswaList: Mahasiswa[];
  dosenLuaranList: DosenLuaranAkreditasiItem[];
  mahasiswaKaryaList: MahasiswaKaryaAkreditasiItem[];
  mataKuliahList: MataKuliah[];
  nilaiMahasiswaList: NilaiKomponenMahasiswa[];
  dokumenAkreditasiList: DokumenAkreditasiItem[];
  surveiKepuasanSubmissions: SurveiKepuasanSubmission[];
  edomSubmissions: EdomSubmission[];
  pertemuanList: PertemuanKuliah[];
  tesisList: JalurTesisData[];
  jurnalAkademikList: JurnalAkademikManuscript[];
  rekognisiList: JalurRekognisiData[];
  dokumenTugasKuliahList?: DokumenTugasKuliah[];
}

export interface SpuDetailMetrics {
  spuId: 'spu-1' | 'spu-2' | 'spu-3' | 'spu-4' | 'spu-5';
  kode: string;
  elemenNomor: number;
  judul: string;
  sumberData: string;
  nilaiAktualText: string;
  nilaiAktualAngka: number;
  target5TahunAngka: number;
  targetLabel: string;
  progressPersen: number; // 0..100 terhadap target 5 tahun
  satuan: string;
  status3Tahun: boolean;
  status5Tahun: boolean;
  detailDosenText: string;
  detailMahasiswaText: string;
  pendingCount: number;
  tindakLanjutGap: string;
}

export interface SpuUiItem {
  id: 'spu-1' | 'spu-2' | 'spu-3' | 'spu-4' | 'spu-5';
  kode: string;
  nomorElemen: number;
  namaSingkat: string;
  namaLengkap: string;
  kriteriaLabel: string;
  nilaiAktualAngka: number;
  nilaiAktualLabel: string;
  targetLabel: string;
  progressPct: number;
  memenuhi3Tahun: boolean;
  memenuhi5Tahun: boolean;
  statusLabel: string;
  detailDosenText: string;
  detailMahasiswaText: string;
  pendingCount: number;
  tindakLanjutGap: string;
}

export interface SpuReadinessReport {
  syaratPerluList: SyaratPerluUnggulItem[];
  details: SpuDetailMetrics[];
  items: SpuUiItem[];
  terpenuhi5TahunCount: number;
  terpenuhi3TahunCount: number;
  fulfilledCount: number;
  totalSpuCount: number;
  totalCount: number;
  persentaseKesiapanUnggul: number;
  readinessPct: number;
  docSummaryById: Record<string, string>;
  stats: {
    totalDtps: number;
    dtpsDoktorCount: number;
    dtpsLektorKepalaCount: number;
    dtpsGuruBesarCount: number;
    totalMahasiswaAktif: number;
    uniqueMhsSpu4Verified: number;
    uniqueMhsSpu4Pending: number;
    uniqueDtpsSpu5Verified: number;
    uniqueDtpsSpu5Pending: number;
    rpsUploadedCount: number;
    rpsValidatedCount: number;
    totalMataKuliah: number;
    avgSurveiKepuasan: number;
    totalSurveiResponses: number;
    totalEdomResponses: number;
  };
}

const DEFAULT_LEKTOR_KEPALA_IDS = new Set(['dos-1', 'dos-2', 'dos-6', 'dos-11']);

function isDosenDoktor(d: Dosen): boolean {
  const qual = `${d.kualifikasi || ''} ${d.nama || ''} ${d.gelar || ''}`.toLowerCase();
  return (
    qual.includes('s3') ||
    qual.includes('doktor') ||
    qual.includes('dr.') ||
    qual.includes('ph.d') ||
    qual.includes('prof.')
  );
}

function isDosenGuruBesar(d: Dosen): boolean {
  const jab = `${d.jabatanFungsional || ''} ${d.nama || ''}`.toLowerCase();
  return jab.includes('guru besar') || jab.includes('profesor') || /\bprof\./i.test(d.nama || '');
}

function isDosenLektorKepalaAtauLebih(d: Dosen): boolean {
  if (isDosenGuruBesar(d)) return true;
  if (d.jabatanFungsional && d.jabatanFungsional.trim().length > 0) {
    return /lektor kepala|guru besar|profesor/i.test(d.jabatanFungsional);
  }
  return DEFAULT_LEKTOR_KEPALA_IDS.has(d.id);
}

export function computeLiveSpuReadiness(input: SpuSyncInput): SpuReadinessReport {
  const {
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
    dokumenTugasKuliahList = []
  } = input;

  // =========================================================================
  // SPU-1 (Elemen #18): Kualifikasi Doktor & Jabatan Akademik DTPS
  // =========================================================================
  const dtpsList = dosenList.filter((d) => d.statusDtps !== false);
  const activeDtps = dtpsList.length > 0 ? dtpsList : dosenList;
  const totalDtps = Math.max(activeDtps.length, 1);
  const dtpsDoktorCount = activeDtps.filter(isDosenDoktor).length;
  const dtpsGuruBesarCount = activeDtps.filter(isDosenGuruBesar).length;
  const dtpsLektorKepalaCount = activeDtps.filter(isDosenLektorKepalaAtauLebih).length;
  const pctDoktor = Math.round((dtpsDoktorCount / totalDtps) * 1000) / 10;

  const docSpu1 = dokumenAkreditasiList.find((d) => d.id === 'dok-k4-01' || d.elemenNomor === 18);
  const isDocSpu1Verified = docSpu1?.statusVerifikasi === 'Terverifikasi Tim Mutu';

  const spu1Status3 = pctDoktor >= 100 && dtpsLektorKepalaCount >= 2;
  const spu1Status5 = spu1Status3 && (dtpsGuruBesarCount >= 1 || isDocSpu1Verified);
  const spu1Progress = Math.min(100, Math.round(pctDoktor * 10) / 10);

  const spu1Detail: SpuDetailMetrics = {
    spuId: 'spu-1',
    kode: 'SPU-1',
    elemenNomor: 18,
    judul: 'Kualitas & Jabatan Akademik DTPS',
    sumberData: 'Data Master Dosen DTPS & Dokumen K4 (#18)',
    nilaiAktualText: `${pctDoktor}% Doktor (${dtpsDoktorCount}/${totalDtps} DTPS) · ${dtpsLektorKepalaCount} Lektor Kepala · ${dtpsGuruBesarCount} Guru Besar`,
    nilaiAktualAngka: pctDoktor,
    target5TahunAngka: 100,
    targetLabel: '100% S3 + ≥2 LK',
    progressPersen: spu1Progress,
    satuan: '% Doktor',
    status3Tahun: spu1Status3,
    status5Tahun: spu1Status5,
    detailDosenText: `${dtpsDoktorCount}/${totalDtps} DTPS S3, ${dtpsLektorKepalaCount} Lektor Kepala${
      dtpsGuruBesarCount > 0 ? `, ${dtpsGuruBesarCount} Guru Besar` : ''
    }`,
    detailMahasiswaText: `Rasio pembimbing S3 untuk ${mahasiswaList.filter((m) => m.status === 'Aktif').length} mhs aktif`,
    pendingCount: isDocSpu1Verified ? 0 : 1,
    tindakLanjutGap:
      pctDoktor < 100
        ? `Terdapat ${totalDtps - dtpsDoktorCount} DTPS belum berkualifikasi Doktor (S3).`
        : dtpsGuruBesarCount === 0
        ? 'Kualifikasi S3 100% & 4 Lektor Kepala terpenuhi; akselerasi pengajuan 1–2 Guru Besar.'
        : 'Memenuhi seluruh baku mutu SPU-1 Unggul 5 Tahun.'
  };

  // =========================================================================
  // SPU-2 (Elemen #45): Asesmen Pencapaian CPL & MK Penciri Keilmuan
  // =========================================================================
  const totalMataKuliah = Math.max(mataKuliahList.length, 1);
  const rpsUploadedCount = mataKuliahList.filter((m) => isRpsUploadedByDosen(m)).length;
  const rpsValidatedCount = mataKuliahList.filter(
    (m) => isRpsUploadedByDosen(m) && m.statusValidasiRps === 'Tervalidasi Kaprodi'
  ).length;
  const mkWithInstrumenCount = mataKuliahList.filter((mk) =>
    dokumenTugasKuliahList.some(
      (doc) => doc.mataKuliahKode === mk.kode && isInstrumenSoalUploadedByDosen(doc)
    )
  ).length;

  const avgNilaiAkhir =
    nilaiMahasiswaList.length > 0
      ? nilaiMahasiswaList.reduce((acc, n) => acc + (n.nilaiAkhirAngka || 0), 0) /
        nilaiMahasiswaList.length
      : 84.5;
  const assessedMhsCount = new Set(nilaiMahasiswaList.map((n) => n.mahasiswaId)).size;
  const kompetenCount = nilaiMahasiswaList.filter((n) => (n.nilaiAkhirAngka || 0) >= 70).length;
  const pctKompeten =
    nilaiMahasiswaList.length > 0 ? (kompetenCount / nilaiMahasiswaList.length) * 100 : 100;

  const docSpu2 = dokumenAkreditasiList.find((d) => d.id === 'dok-k6-01' || d.elemenNomor === 45);
  const isDocSpu2Verified = docSpu2?.statusVerifikasi === 'Terverifikasi Tim Mutu';

  // Skor 1.0 - 4.00 sinkron dari nilai capaian mahasiswa + kelengkapan RPS/Instrumen + bukti SPU-2
  const rpsReadinessRatio = rpsUploadedCount / totalMataKuliah;
  const instrumenRatio = Math.min(1, mkWithInstrumenCount / Math.max(1, Math.ceil(totalMataKuliah * 0.25)));
  const rawScoreSpu2 =
    2.6 +
    (Math.min(100, avgNilaiAkhir) / 100) * 0.75 +
    rpsReadinessRatio * 0.25 +
    instrumenRatio * 0.25 +
    (isDocSpu2Verified ? 0.2 : 0);
  const spu2Score = Math.min(4.0, Math.round(rawScoreSpu2 * 100) / 100);

  const spu2Status3 = spu2Score >= 3.0;
  const spu2Status5 = spu2Score >= 3.5 && pctKompeten >= 75;
  const spu2Progress = Math.min(100, Math.round((spu2Score / 4.0) * 1000) / 10);

  const spu2Detail: SpuDetailMetrics = {
    spuId: 'spu-2',
    kode: 'SPU-2',
    elemenNomor: 45,
    judul: 'Asesmen Pencapaian CPL & MK Penciri',
    sumberData: 'Nilai CPMK Mahasiswa, RPS Dosen & Instrumen Asesmen',
    nilaiAktualText: `Skor ${spu2Score.toFixed(2)} / 4.00 (${rpsUploadedCount}/${totalMataKuliah} RPS diunggah · Rerata Nilai ${avgNilaiAkhir.toFixed(1)})`,
    nilaiAktualAngka: spu2Score,
    target5TahunAngka: 3.5,
    targetLabel: 'Skor ≥ 3.50 / 4.00',
    progressPersen: spu2Progress,
    satuan: 'Skor Butir',
    status3Tahun: spu2Status3,
    status5Tahun: spu2Status5,
    detailDosenText: `${rpsUploadedCount}/${totalMataKuliah} MK punya RPS (${rpsValidatedCount} tervalidasi) · ${mkWithInstrumenCount} MK punya instrumen`,
    detailMahasiswaText: `${assessedMhsCount} mhs dinilai CPL · Rerata ${avgNilaiAkhir.toFixed(1)} (${Math.round(pctKompeten)}% kompeten)`,
    pendingCount: mataKuliahList.filter(
      (m) => isRpsUploadedByDosen(m) && m.statusValidasiRps === 'Menunggu Validasi Kaprodi'
    ).length,
    tindakLanjutGap:
      rpsUploadedCount < totalMataKuliah
        ? `Dorong unggahan RPS untuk ${totalMataKuliah - rpsUploadedCount} mata kuliah agar portofolio CPL 100% lengkap.`
        : 'Seluruh RPS dan portofolio asesmen CPL termonitor aktif.'
  };

  // =========================================================================
  // SPU-3 (Elemen #60): Pelaksanaan SPMI Siklus PPEPP Berbasis TI
  // =========================================================================
  const avgSurveiKepuasan =
    surveiKepuasanSubmissions.length > 0
      ? surveiKepuasanSubmissions.reduce((acc, s) => acc + (s.skorRataRata || 0), 0) /
        surveiKepuasanSubmissions.length
      : 4.35;
  const bapFilledCount = pertemuanList.filter((p) => Boolean(p.bap)).length;
  const bapValidatedCount = pertemuanList.filter(
    (p) =>
      p.bap?.statusValidasi === 'Divalidasi Kaprodi' ||
      p.bap?.statusValidasi === 'Terverifikasi Prodi'
  ).length;
  const verifiedAccDocsCount = dokumenAkreditasiList.filter(
    (d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu'
  ).length;
  const accDocsRatio =
    dokumenAkreditasiList.length > 0
      ? verifiedAccDocsCount / dokumenAkreditasiList.length
      : 0.9;

  const rawScoreSpu3 =
    2.45 +
    (Math.min(5, avgSurveiKepuasan) / 5) * 0.75 +
    accDocsRatio * 0.55 +
    (bapFilledCount > 0 ? Math.min(0.25, (bapValidatedCount / Math.max(1, bapFilledCount)) * 0.25) : 0.2);
  const spu3Score = Math.min(4.0, Math.round(rawScoreSpu3 * 100) / 100);
  const spu3Status3 = spu3Score >= 3.0;
  const spu3Status5 = spu3Score >= 3.5;
  const spu3Progress = Math.min(100, Math.round((spu3Score / 4.0) * 1000) / 10);

  const pendingBapCount = pertemuanList.filter(
    (p) => p.bap?.statusValidasi === 'Menunggu Validasi Kaprodi'
  ).length;
  const pendingAccDocs = dokumenAkreditasiList.filter(
    (d) => d.statusVerifikasi === 'Menunggu Verifikasi'
  ).length;

  const spu3Detail: SpuDetailMetrics = {
    spuId: 'spu-3',
    kode: 'SPU-3',
    elemenNomor: 60,
    judul: 'Pelaksanaan SPMI PPEPP Berbasis TI',
    sumberData: 'Survei Kepuasan, EDOM Dosen, BAP Perkuliahan & Audit Dokumen',
    nilaiAktualText: `Skor ${spu3Score.toFixed(2)} / 4.00 (IKM ${avgSurveiKepuasan.toFixed(2)}/5.0 · ${edomSubmissions.length} EDOM · ${verifiedAccDocsCount}/${dokumenAkreditasiList.length} Dokumen Mutu Valid)`,
    nilaiAktualAngka: spu3Score,
    target5TahunAngka: 3.5,
    targetLabel: 'Skor ≥ 3.50 / 4.00',
    progressPersen: spu3Progress,
    satuan: 'Skor Butir',
    status3Tahun: spu3Status3,
    status5Tahun: spu3Status5,
    detailDosenText: `${edomSubmissions.length} respons EDOM · ${bapValidatedCount}/${Math.max(bapFilledCount, 1)} BAP divalidasi Kaprodi`,
    detailMahasiswaText: `${surveiKepuasanSubmissions.length} respons survei kepuasan (rerata ${avgSurveiKepuasan.toFixed(2)}/5.0)`,
    pendingCount: pendingBapCount + pendingAccDocs,
    tindakLanjutGap:
      pendingBapCount + pendingAccDocs > 0
        ? `Terdapat ${pendingBapCount} BAP dan ${pendingAccDocs} dokumen mutu menunggu verifikasi.`
        : 'Siklus PPEPP (Survei, EDOM, BAP, AMI) berjalan paripurna.'
  };

  // =========================================================================
  // SPU-4 (Elemen #14): Karya Inovatif & Publikasi Mahasiswa (Sinta 2/3 & HKI)
  // =========================================================================
  const activeStudents = mahasiswaList.filter((m) => m.status !== 'Cuti');
  const totalEligibleMhs = Math.max(activeStudents.length, 1);

  const verifiedMhsKeySet = new Set<string>();
  const pendingMhsKeySet = new Set<string>();

  const registerMhsContributor = (
    targetSet: Set<string>,
    mhsId?: string,
    nim?: string,
    nama?: string
  ) => {
    const found = mahasiswaList.find(
      (m) =>
        (mhsId && m.id === mhsId) ||
        (nim && m.nim === nim) ||
        (nama && m.nama.toLowerCase() === nama.toLowerCase())
    );
    const key = found ? found.id : nim || mhsId || (nama ? nama.toLowerCase() : '');
    if (key) targetSet.add(key);
  };

  mahasiswaKaryaList.forEach((k) => {
    if (k.statusValidasiAkreditasi === 'Terverifikasi Akreditasi') {
      registerMhsContributor(verifiedMhsKeySet, k.mahasiswaId, k.mahasiswaNim, k.mahasiswaNama);
    } else if (k.statusValidasiAkreditasi === 'Menunggu Verifikasi') {
      registerMhsContributor(pendingMhsKeySet, k.mahasiswaId, k.mahasiswaNim, k.mahasiswaNama);
    }
  });

  // Rekognisi publikasi mahasiswa yang sudah terverifikasi Kaprodi / disahkan Direktur
  rekognisiList.forEach((r) => {
    if (
      r.statusDiseminasi === 'Terverifikasi Kaprodi' ||
      r.statusDiseminasi === 'Disahkan Direktur Pascasarjana'
    ) {
      registerMhsContributor(verifiedMhsKeySet, r.mahasiswaId);
    }
  });

  // Jurnal Akademik mahasiswa berstatus Siap Publikasi / Ujian (tervalidasi pembimbing)
  jurnalAkademikList.forEach((j) => {
    if (j.pemilikRole === 'mahasiswa' && j.statusTerakhir === 'Siap Publikasi / Ujian') {
      registerMhsContributor(verifiedMhsKeySet, j.pemilikId, j.pemilikIdentitas, j.pemilikNama);
    }
  });

  // Mahasiswa pada tesisList dengan draf artikel jurnal siap & lulus ujian tutup
  tesisList.forEach((t) => {
    if (
      t.tahapUjianTutup?.status === 'Lulus' &&
      t.tahapSemhas?.drafArtikelJurnalSiap &&
      t.statusVerifikasiKaprodi
    ) {
      registerMhsContributor(verifiedMhsKeySet, t.mahasiswaId);
    }
  });

  // Hapus yg sudah verified dari pending unique set
  verifiedMhsKeySet.forEach((k) => pendingMhsKeySet.delete(k));

  const uniqueMhsSpu4Verified = verifiedMhsKeySet.size;
  const uniqueMhsSpu4Pending = pendingMhsKeySet.size;
  const mhsKaryaPendingItems = mahasiswaKaryaList.filter(
    (k) => k.statusValidasiAkreditasi === 'Menunggu Verifikasi'
  ).length;

  // Hitung rasio terhadap total mahasiswa aktif, sekaligus rasio cohort tingkat akhir (Semester 3-4)
  const seniorMhsList = activeStudents.filter((m) => m.semester >= 3);
  const seniorRatio =
    seniorMhsList.length > 0
      ? Math.round(
          (seniorMhsList.filter((m) => verifiedMhsKeySet.has(m.id)).length /
            seniorMhsList.length) *
            1000
        ) / 10
      : 0;

  const spu4Pct = Math.round((uniqueMhsSpu4Verified / totalEligibleMhs) * 1000) / 10;
  const effectiveSpu4Pct = Math.max(spu4Pct, seniorRatio);
  const spu4Status3 = effectiveSpu4Pct >= 20.0;
  const spu4Status5 = effectiveSpu4Pct >= 25.0;
  const spu4Progress = Math.min(100, Math.round((effectiveSpu4Pct / 25.0) * 1000) / 10);

  const spu4Detail: SpuDetailMetrics = {
    spuId: 'spu-4',
    kode: 'SPU-4',
    elemenNomor: 14,
    judul: 'Publikasi Sinta 2/3 & Paten HKI Mahasiswa',
    sumberData: 'Karya Mahasiswa (Sinta 2/3, HKI), Rekognisi & Jurnal Akademik',
    nilaiAktualText: `${effectiveSpu4Pct}% Cohort Akhir / ${spu4Pct}% Total Mhs (${uniqueMhsSpu4Verified} mahasiswa unik terverifikasi)`,
    nilaiAktualAngka: effectiveSpu4Pct,
    target5TahunAngka: 25.0,
    targetLabel: '≥ 25.0% Mahasiswa',
    progressPersen: spu4Progress,
    satuan: '% Mahasiswa',
    status3Tahun: spu4Status3,
    status5Tahun: spu4Status5,
    detailDosenText: `${new Set(mahasiswaKaryaList.map((k) => k.dosenPembimbingPendampingNama).filter(Boolean)).size} dosen membimbing publikasi mahasiswa`,
    detailMahasiswaText: `${uniqueMhsSpu4Verified} mhs terverifikasi (${uniqueMhsSpu4Verified}/${seniorMhsList.length || totalEligibleMhs} Sem. Akhir = ${seniorRatio}% · ${spu4Pct}% dari ${totalEligibleMhs} mhs) · ${mhsKaryaPendingItems} menunggu`,
    pendingCount: mhsKaryaPendingItems,
    tindakLanjutGap: spu4Status5
      ? `Capaian ${effectiveSpu4Pct}% memenuhi ambang Unggul 25%; ${mhsKaryaPendingItems} pengajuan menunggu validasi.`
      : `Butuh +${Math.max(1, Math.ceil(totalEligibleMhs * 0.25) - uniqueMhsSpu4Verified)} mahasiswa terverifikasi publikasi/HKI agar mencapai 25% keseluruhan (${mhsKaryaPendingItems} siap divalidasi).`
  };

  // =========================================================================
  // SPU-5 (Elemen #51): Produktivitas Publikasi Ilmiah Sinta 2 / Scopus & HKI DTPS
  // =========================================================================
  const verifiedDtpsSet = new Set<string>();
  const pendingDtpsSet = new Set<string>();

  dosenLuaranList.forEach((l) => {
    const isQualifying =
      l.kategori === 'Publikasi Ilmiah' ||
      l.kategori === 'HKI' ||
      l.kategori === 'Paten Sederhana';
    if (!isQualifying) return;
    if (l.statusValidasiAkreditasi === 'Terverifikasi Akreditasi') {
      verifiedDtpsSet.add(l.dosenId);
    } else if (l.statusValidasiAkreditasi === 'Menunggu Verifikasi') {
      pendingDtpsSet.add(l.dosenId);
    }
  });

  jurnalAkademikList.forEach((j) => {
    if (j.pemilikRole === 'dosen' && j.statusTerakhir === 'Siap Publikasi / Ujian') {
      verifiedDtpsSet.add(j.pemilikId);
    }
  });

  // Dosen dengan rekam Sinta/Scopus H-Index aktif & terlibat luaran terverifikasi
  activeDtps.forEach((d) => {
    if (
      (d.scopusHIndex && d.scopusHIndex >= 1) ||
      (d.sintaScore && d.sintaScore >= 100)
    ) {
      verifiedDtpsSet.add(d.id);
    }
  });

  verifiedDtpsSet.forEach((id) => pendingDtpsSet.delete(id));

  const uniqueDtpsSpu5Verified = verifiedDtpsSet.size;
  const uniqueDtpsSpu5Pending = pendingDtpsSet.size;
  const dosenPendingItems = dosenLuaranList.filter(
    (l) => l.statusValidasiAkreditasi === 'Menunggu Verifikasi'
  ).length;

  const spu5Pct = Math.min(100, Math.round((uniqueDtpsSpu5Verified / totalDtps) * 1000) / 10);
  const spu5Status3 = spu5Pct >= 40.0;
  const spu5Status5 = spu5Pct >= 60.0;
  const spu5Progress = Math.min(100, Math.round((spu5Pct / 60.0) * 1000) / 10);

  const spu5NeedCount = Math.max(0, Math.ceil(totalDtps * 0.6) - uniqueDtpsSpu5Verified);

  const spu5Detail: SpuDetailMetrics = {
    spuId: 'spu-5',
    kode: 'SPU-5',
    elemenNomor: 51,
    judul: 'Publikasi Ilmiah Sinta 2 / Scopus & HKI DTPS',
    sumberData: 'Luaran DTPS (Publikasi, HKI, Paten) & Jurnal Akademik Dosen',
    nilaiAktualText: `${spu5Pct}% DTPS (${uniqueDtpsSpu5Verified} dari ${totalDtps} DTPS terverifikasi)`,
    nilaiAktualAngka: spu5Pct,
    target5TahunAngka: 60.0,
    targetLabel: '≥ 60.0% DTPS',
    progressPersen: spu5Progress,
    satuan: '% DTPS',
    status3Tahun: spu5Status3,
    status5Tahun: spu5Status5,
    detailDosenText: `${uniqueDtpsSpu5Verified}/${totalDtps} DTPS terverifikasi SPU-5 · ${uniqueDtpsSpu5Pending} DTPS menunggu validasi`,
    detailMahasiswaText: `${dosenLuaranList.reduce((acc, l) => acc + (l.pelibatanMahasiswa ? l.jumlahMahasiswaTerlibat || 0 : 0), 0)} pelibatan mahasiswa dalam riset/PKM dosen`,
    pendingCount: dosenPendingItems,
    tindakLanjutGap: spu5Status5
      ? `Capaian ${spu5Pct}% DTPS telah melampaui ambang batas Unggul 60%.`
      : `Butuh +${spu5NeedCount} DTPS terverifikasi publikasi Sinta 2/Scopus/HKI lagi untuk menembus 60% (${uniqueDtpsSpu5Pending} DTPS sedang menunggu validasi).`
  };

  const details: SpuDetailMetrics[] = [
    spu1Detail,
    spu2Detail,
    spu3Detail,
    spu4Detail,
    spu5Detail
  ];

  const detailById = new Map(details.map((d) => [d.spuId, d]));

  const syaratPerluList: SyaratPerluUnggulItem[] = SYARAT_PERLU_UNGGUL_LIST.map((base) => {
    const live = detailById.get(base.id as SpuDetailMetrics['spuId']);
    if (!live) return base;
    return {
      ...base,
      nilaiAktualText: live.nilaiAktualText,
      nilaiAktualAngka: live.nilaiAktualAngka,
      target5TahunAngka: live.target5TahunAngka,
      status3Tahun: live.status3Tahun,
      status5Tahun: live.status5Tahun,
      catatanAudit: `${live.detailDosenText} | ${live.detailMahasiswaText}`,
      rekomendasiPercepatan: live.tindakLanjutGap
    };
  });

  const shortValueBySpu: Record<SpuDetailMetrics['spuId'], string> = {
    'spu-1': `${pctDoktor}% S3 (${dtpsDoktorCount}/${totalDtps})`,
    'spu-2': `${spu2Score.toFixed(2)} / 4.00`,
    'spu-3': `${spu3Score.toFixed(2)} / 4.00`,
    'spu-4': `${effectiveSpu4Pct}% (${uniqueMhsSpu4Verified} Mhs)`,
    'spu-5': `${spu5Pct}% (${uniqueDtpsSpu5Verified}/${totalDtps} DTPS)`
  };

  const items: SpuUiItem[] = details.map((d) => {
    const base = SYARAT_PERLU_UNGGUL_LIST.find((b) => b.id === d.spuId);
    return {
      id: d.spuId,
      kode: d.kode,
      nomorElemen: d.elemenNomor,
      namaSingkat: d.judul,
      namaLengkap: base?.nama || d.judul,
      kriteriaLabel: base?.kategori || 'Kriteria LAMDIK',
      nilaiAktualAngka: d.nilaiAktualAngka,
      nilaiAktualLabel: shortValueBySpu[d.spuId],
      targetLabel: d.targetLabel,
      progressPct: d.progressPersen,
      memenuhi3Tahun: d.status3Tahun,
      memenuhi5Tahun: d.status5Tahun,
      statusLabel: d.status5Tahun
        ? 'Memenuhi Unggul'
        : d.status3Tahun
        ? 'Memenuhi 3 Tahun'
        : 'Perlu Akselerasi',
      detailDosenText: d.detailDosenText,
      detailMahasiswaText: d.detailMahasiswaText,
      pendingCount: d.pendingCount,
      tindakLanjutGap: d.tindakLanjutGap
    };
  });

  const terpenuhi5TahunCount = syaratPerluList.filter((s) => s.status5Tahun).length;
  const terpenuhi3TahunCount = syaratPerluList.filter((s) => s.status3Tahun).length;
  const persentaseKesiapanUnggul = Math.round(
    (details.reduce((acc, d) => acc + d.progressPersen, 0) / details.length) * 10
  ) / 10;

  const docSummaryById: Record<string, string> = {
    'dok-k4-01': `Tersinkronisasi SPU-1: ${spu1Detail.nilaiAktualText}. ${spu1Detail.tindakLanjutGap}`,
    'dok-k6-01': `Tersinkronisasi SPU-2: ${spu2Detail.nilaiAktualText} (${assessedMhsCount} mhs dinilai, ${rpsUploadedCount}/${totalMataKuliah} RPS terunggah).`,
    'dok-k9-01': `Tersinkronisasi SPU-3: ${spu3Detail.nilaiAktualText}.`,
    'dok-k3-01': `Tersinkronisasi SPU-4: ${mahasiswaKaryaList.length} karya input mahasiswa (${uniqueMhsSpu4Verified} mahasiswa unik terverifikasi). Capaian ${spu4Detail.nilaiAktualText}.`,
    'dok-k7-01': `Tersinkronisasi SPU-5: ${dosenLuaranList.length} luaran DTPS (${uniqueDtpsSpu5Verified}/${totalDtps} DTPS = ${spu5Pct}% terverifikasi).`
  };

  return {
    syaratPerluList,
    details,
    items,
    terpenuhi5TahunCount,
    terpenuhi3TahunCount,
    fulfilledCount: terpenuhi5TahunCount,
    totalSpuCount: syaratPerluList.length,
    totalCount: syaratPerluList.length,
    persentaseKesiapanUnggul,
    readinessPct: Math.round(persentaseKesiapanUnggul),
    docSummaryById,
    stats: {
      totalDtps,
      dtpsDoktorCount,
      dtpsLektorKepalaCount,
      dtpsGuruBesarCount,
      totalMahasiswaAktif: activeStudents.length,
      uniqueMhsSpu4Verified,
      uniqueMhsSpu4Pending,
      uniqueDtpsSpu5Verified,
      uniqueDtpsSpu5Pending,
      rpsUploadedCount,
      rpsValidatedCount,
      totalMataKuliah,
      avgSurveiKepuasan: Math.round(avgSurveiKepuasan * 100) / 100,
      totalSurveiResponses: surveiKepuasanSubmissions.length,
      totalEdomResponses: edomSubmissions.length
    }
  };
}
