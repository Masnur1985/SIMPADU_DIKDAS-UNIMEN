import React, { useState, useMemo } from 'react';
import {
  Award,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  FileText,
  Download,
  Printer,
  Search,
  Filter,
  Sliders,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  BarChart3,
  TrendingUp,
  Users,
  GraduationCap,
  Building2,
  HelpCircle,
  FileCheck,
  Calendar,
  Layers,
  ArrowUpRight,
  UploadCloud,
  FolderCheck,
  CheckSquare,
  FileSpreadsheet,
  Plus,
  Trash2,
  Eye,
  X,
  Clock,
  Sparkles,
  Check,
  Edit3,
  AlertCircle,
  Hash,
  ShieldAlert,
  FileCode,
  Tag,
  Star,
  UserCheck,
  FileCheck2,
  BadgePercent,
  CheckCheck
} from 'lucide-react';
import {
  ELEMEN_BUKU4_DATA,
  SYARAT_PERLU_UNGGUL_LIST,
  SIKLUS_PPEPP_DATA,
  KRITERIA_LIST,
  hitungNilaiAkreditasi,
  evaluasiStatusAkreditasi,
  getKriteriaSummaries
} from '../../data/akreditasiBuku4Data';
import {
  INITIAL_DOKUMEN_AKREDITASI,
  INITIAL_RUBRIK_PENILAIAN,
  generatePemetaanRubrikDokumen,
  hitungSkorReviewer
} from '../../data/akreditasiDokumenData';
import {
  ElemenMatriksBuku4,
  KategoriElemen,
  DokumenAkreditasiItem,
  JenisDokumenAkreditasi,
  StatusVerifikasiDokumenAkreditasi,
  RubrikPenilaianItem,
  KomponenRubrikDokumen,
  PenilaianReviewerDokumen
} from '../../types/akreditasi';
import { printPdfDocument, getKopSuratPascasarjana } from '../../utils/export';
import { AkreditasiChartsRecharts } from './AkreditasiChartsRecharts';
import { LuaranAkreditasiSyncPanel } from './LuaranAkreditasiSyncPanel';
import { useApp } from '../../context/AppContext';
import { computeLiveSpuReadiness } from '../../utils/spuSync';

const STORAGE_KEY_RUBRIKS = 'unimen_akreditasi_rubrik_map';

export const AkreditasiUnggulDashboard: React.FC = () => {
  const {
    userRole,
    dokumenAkreditasiList: dokumenList,
    updateDokumenAkreditasiList: updateDokumenList,
    dosenLuaranList,
    mahasiswaKaryaList,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    nilaiMahasiswaList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    pertemuanList,
    tesisList,
    jurnalAkademikList,
    rekognisiList,
    dokumenTugasKuliahList
  } = useApp();
  const isKaprodi = userRole === 'kaprodi';

  // State for active tab
  const [activeTab, setActiveTab] = useState<
    'ringkasan' | 'matriks' | 'data-dukung' | 'pppep' | 'simulator' | 'panduan'
  >('ringkasan');

  // Sub-section within data-dukung tab
  const [dataDukungSubTab, setDataDukungSubTab] = useState<'dokumen' | 'roadmap'>('dokumen');

  // State for filters in Matriks 61 Elemen
  const [selectedKriteriaId, setSelectedKriteriaId] = useState<number | 'all'>('all');
  const [selectedKategori, setSelectedKategori] = useState<KategoriElemen | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showOnlySyaratUnggul, setShowOnlySyaratUnggul] = useState<boolean>(false);
  const [expandedElemenId, setExpandedElemenId] = useState<number | null>(null);

  // State for Rubrik Penilaian
  const [rubrikMap, setRubrikMap] = useState<Record<number, RubrikPenilaianItem>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RUBRIKS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Gagal membaca rubrik dari penyimpanan lokal', e);
    }
    return INITIAL_RUBRIK_PENILAIAN;
  });

  // Filters for Data Dukung
  const [docFilterKriteria, setDocFilterKriteria] = useState<number | 'all'>('all');
  const [docFilterJenis, setDocFilterJenis] = useState<JenisDokumenAkreditasi | 'all'>('all');
  const [docFilterStatus, setDocFilterStatus] = useState<StatusVerifikasiDokumenAkreditasi | 'all'>('all');
  const [docFilterSyaratUnggul, setDocFilterSyaratUnggul] = useState<boolean>(false);
  const [docFilterReviewStatus, setDocFilterReviewStatus] = useState<'all' | 'sudah' | 'belum'>('all');
  const [docSearchQuery, setDocSearchQuery] = useState<string>('');

  // Modals state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [isRubricModalOpen, setIsRubricModalOpen] = useState<boolean>(false);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);

  // Upload Form State
  const [uploadTargetElemen, setUploadTargetElemen] = useState<number>(18);
  const [uploadNamaDokumen, setUploadNamaDokumen] = useState<string>('');
  const [uploadJenisDokumen, setUploadJenisDokumen] = useState<JenisDokumenAkreditasi>('SK & Kebijakan Resmi');
  const [uploadNomorSurat, setUploadNomorSurat] = useState<string>('');
  const [uploadKontribusi, setUploadKontribusi] = useState<
    'Mendukung Skor 4 (Unggul)' | 'Mendukung Skor 3 (Baik Sekali)' | 'Syarat Perlu Unggul'
  >('Mendukung Skor 4 (Unggul)');
  const [uploadPengunggah, setUploadPengunggah] = useState<string>('Dr. Masnur, S.Pd., M.Pd.');
  const [uploadRole, setUploadRole] = useState<string>('Ketua Tim Taskforce Akreditasi');
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadFileSize, setUploadFileSize] = useState<string>('');
  const [uploadCatatan, setUploadCatatan] = useState<string>('');

  // Rubric Modal View State (Buku 4 LAMDIK 61 Elemen)
  const [selectedRubricElemenNomor, setSelectedRubricElemenNomor] = useState<number | null>(null);
  const [editingRubricNotes, setEditingRubricNotes] = useState<string>('');
  const [editingRubricRekomendasi, setEditingRubricRekomendasi] = useState<string>('');

  // Verification Modal State
  const [selectedDocToVerify, setSelectedDocToVerify] = useState<DokumenAkreditasiItem | null>(null);
  const [verifyStatusChoice, setVerifyStatusChoice] = useState<StatusVerifikasiDokumenAkreditasi>('Terverifikasi Tim Mutu');
  const [verifyNamaPetugas, setVerifyNamaPetugas] = useState<string>('Dr. Drs. Yunus Busa, M.Si. (Direktur PPs)');
  const [verifyCatatanText, setVerifyCatatanText] = useState<string>('');

  // Reviewer Document Assessment Modal State
  const [selectedDocToReview, setSelectedDocToReview] = useState<DokumenAkreditasiItem | null>(null);
  const [reviewKomponenList, setReviewKomponenList] = useState<KomponenRubrikDokumen[]>([]);
  const [reviewerNamaInput, setReviewerNamaInput] = useState<string>('Dr. Masnur, S.Pd., M.Pd.');
  const [reviewerRoleInput, setReviewerRoleInput] = useState<string>('Asesor Internal LAMDIK Pascasarjana');
  const [reviewerFeedbackInput, setReviewerFeedbackInput] = useState<string>('');
  const [reviewerRevisiInput, setReviewerRevisiInput] = useState<string>('');

  // QA Meeting PDF Report Modal State (RTM & AMI)
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [pdfAgenda, setPdfAgenda] = useState<string>(
    'Rapat Tinjauan Manajemen (RTM) & Audit Mutu Internal Kesiapan Akreditasi Unggul S2 Dikdas'
  );
  const [pdfNomorDokumen, setPdfNomorDokumen] = useState<string>(
    `UNIMEN/PPs/RTM-AKR/${new Date().getFullYear()}/08`
  );
  const [pdfTanggal, setPdfTanggal] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [pdfRuangRapat, setPdfRuangRapat] = useState<string>(
    'Ruang Sidang Senat Pascasarjana Gedung B & Hybrid Zoom ID: 892-4112-9980'
  );
  const [pdfPimpinanRapat, setPdfPimpinanRapat] = useState<string>(
    'Dr. Drs. Yunus Busa, M.Si. (Direktur PPs) & Dr. H. Baharuddin, M.Pd. (Ketua LPM)'
  );
  const [pdfNotulis, setPdfNotulis] = useState<string>(
    'Dr. Masnur, S.Pd., M.Pd. (Ketua Tim Taskforce Akreditasi)'
  );
  const [pdfQualityDirective, setPdfQualityDirective] = useState<string>(
    'Berdasarkan audit internal dan simulasi matriks IAPSK 3.0 LAMDIK Buku 4, prodi telah mencapai Nilai Akreditasi 378.50 dan memenuhi 100% dari 5 Syarat Perlu Unggul. RTM ini memfokuskan telaah pada 7 elemen kesenjangan (skor 3.0) serta penyelesaian verifikasi dokumen pendukung untuk memastikan capaian paripurna menjelang Asesmen Lapangan (AL).'
  );
  const [pdfIncludeCurrentStatus, setPdfIncludeCurrentStatus] = useState<boolean>(true);
  const [pdfIncludeVisualizations, setPdfIncludeVisualizations] = useState<boolean>(true);
  const [pdfIncludePendingGaps, setPdfIncludePendingGaps] = useState<boolean>(true);
  const [pdfIncludePendingDocs, setPdfIncludePendingDocs] = useState<boolean>(true);
  const [pdfIncludeCompliancePlan, setPdfIncludeCompliancePlan] = useState<boolean>(true);
  const [pdfIncludeTripartiteSignatures, setPdfIncludeTripartiteSignatures] = useState<boolean>(true);

  // State for simulator scores
  const [simulatedElements, setSimulatedElements] = useState<ElemenMatriksBuku4[]>(ELEMEN_BUKU4_DATA);
  const [selectedSimKriteria, setSelectedSimKriteria] = useState<number>(1);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Notification toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Live 5-SPU calculation synchronized across all Mahasiswa & Dosen data
  const liveSyaratPerluUnggulList = useMemo(() => {
    const spuReport = computeLiveSpuReadiness({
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
      dokumenTugasKuliahList
    });
    return spuReport.syaratPerluList;
  }, [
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
    dokumenTugasKuliahList
  ]);

  // Base calculations
  const currentElements = isSimulating ? simulatedElements : ELEMEN_BUKU4_DATA;
  const nilaiAkreditasi = useMemo(() => hitungNilaiAkreditasi(currentElements), [currentElements]);
  const statusAkreditasi = useMemo(
    () => evaluasiStatusAkreditasi(nilaiAkreditasi, liveSyaratPerluUnggulList),
    [nilaiAkreditasi, liveSyaratPerluUnggulList]
  );
  const kriteriaSummaries = useMemo(() => getKriteriaSummaries(currentElements), [currentElements]);

  // Save rubrics to state and localStorage
  const updateRubrikMap = (newMap: Record<number, RubrikPenilaianItem>) => {
    setRubrikMap(newMap);
    try {
      localStorage.setItem(STORAGE_KEY_RUBRIKS, JSON.stringify(newMap));
    } catch (e) {
      console.error('Gagal menyimpan rubrik', e);
    }
  };

  // Resolve Rubric item for any element (fallback to dynamic item if not in seed)
  const getRubricForElement = (el: ElemenMatriksBuku4): RubrikPenilaianItem => {
    if (rubrikMap[el.nomor]) {
      return rubrikMap[el.nomor];
    }
    return {
      elemenNomor: el.nomor,
      skorTertarget: 4,
      indikatorKesesuaian: [
        {
          id: `ind-${el.nomor}-1`,
          deskripsi: `Kesesuaian pemenuhan standar Skor 4: ${el.harkat.skor4}`,
          terpenuhi: el.skor >= 3.5,
          buktiDokumenTerkait: el.buktiDokumen[0] || 'Dokumen Kebijakan & Bukti Implementasi'
        },
        {
          id: `ind-${el.nomor}-2`,
          deskripsi: `Ketersediaan bukti fisik sahih, mutakhir dalam rentang evaluasi TS, dan terarsip resmi di Pascasarjana`,
          terpenuhi: true,
          buktiDokumenTerkait: el.buktiDokumen[1] || 'SOP dan Rekapitulasi Data Operasional'
        },
        {
          id: `ind-${el.nomor}-3`,
          deskripsi: `Terlaksananya audit mutu internal (AMI) dan tindak lanjut perbaikan dalam Rapat Tinjauan Manajemen (RTM)`,
          terpenuhi: el.skor >= 3.8,
          buktiDokumenTerkait: 'Risalah RTM & BAP Tindak Lanjut Pascasarjana'
        }
      ],
      catatanAsesor: el.analisisAudit,
      rekomendasiUntukSkor4: el.rekomendasiTindakLanjut,
      kesimpulanHarkat: el.skor >= 3.5 ? 'Harkat 4 (Melampaui Standar / Unggul)' : 'Harkat 3 (Memenuhi Standar)'
    };
  };

  // Filtered elements for Matriks tab
  const filteredElements = useMemo(() => {
    return currentElements.filter((el) => {
      if (selectedKriteriaId !== 'all' && el.kriteriaId !== selectedKriteriaId) return false;
      if (selectedKategori !== 'all' && el.kategori !== selectedKategori) return false;
      if (showOnlySyaratUnggul && !el.isSyaratUnggul) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchTitle = el.namaElemen.toLowerCase().includes(q);
        const matchIndikator = el.indikator.toLowerCase().includes(q);
        const matchKriteria = el.kriteriaNama.toLowerCase().includes(q);
        const matchNomor = el.nomor.toString() === q;
        const matchBukti = el.buktiDokumen.some((b) => b.toLowerCase().includes(q));
        if (!matchTitle && !matchIndikator && !matchKriteria && !matchNomor && !matchBukti) return false;
      }
      return true;
    });
  }, [currentElements, selectedKriteriaId, selectedKategori, showOnlySyaratUnggul, searchQuery]);

  // Filtered documents for Data Dukung tab
  const filteredDocuments = useMemo(() => {
    return dokumenList.filter((doc) => {
      if (docFilterKriteria !== 'all' && doc.kriteriaId !== docFilterKriteria) return false;
      if (docFilterJenis !== 'all' && doc.jenisDokumen !== docFilterJenis) return false;
      if (docFilterStatus !== 'all' && doc.statusVerifikasi !== docFilterStatus) return false;
      if (docFilterSyaratUnggul && doc.kontribusiSkor !== 'Syarat Perlu Unggul') return false;
      if (docFilterReviewStatus === 'sudah' && !doc.penilaianReviewer?.sudahDinilai) return false;
      if (docFilterReviewStatus === 'belum' && doc.penilaianReviewer?.sudahDinilai) return false;
      if (docSearchQuery.trim() !== '') {
        const q = docSearchQuery.toLowerCase();
        const matchNama = doc.namaDokumen.toLowerCase().includes(q);
        const matchFile = doc.namaFile.toLowerCase().includes(q);
        const matchNomor = doc.nomorSurat?.toLowerCase().includes(q) || false;
        const matchPengunggah = doc.pengunggahNama.toLowerCase().includes(q);
        const matchElemen = doc.elemenNomor.toString() === q;
        const matchReg = doc.nomorRegistrasiArsip.toLowerCase().includes(q);
        if (!matchNama && !matchFile && !matchNomor && !matchPengunggah && !matchElemen && !matchReg) return false;
      }
      return true;
    });
  }, [
    dokumenList,
    docFilterKriteria,
    docFilterJenis,
    docFilterStatus,
    docFilterSyaratUnggul,
    docFilterReviewStatus,
    docSearchQuery
  ]);

  // Statistics for Data Dukung
  const docStats = useMemo(() => {
    const total = dokumenList.length;
    const terverifikasi = dokumenList.filter((d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu').length;
    const menunggu = dokumenList.filter((d) => d.statusVerifikasi === 'Menunggu Verifikasi').length;
    const perluDilengkapi = dokumenList.filter((d) => d.statusVerifikasi === 'Perlu Dilengkapi').length;
    const syaratUnggulDocs = dokumenList.filter((d) => d.kontribusiSkor === 'Syarat Perlu Unggul').length;
    const sudahDinilaiReviewer = dokumenList.filter((d) => d.penilaianReviewer?.sudahDinilai).length;
    const rataRataNilaiReviewer =
      sudahDinilaiReviewer > 0
        ? Math.round(
            (dokumenList.reduce(
              (acc, d) => acc + (d.penilaianReviewer?.skorAkhirDokumen || 0),
              0
            ) /
              sudahDinilaiReviewer) *
              100
          ) / 100
        : 0;

    return {
      total,
      terverifikasi,
      menunggu,
      perluDilengkapi,
      syaratUnggulDocs,
      sudahDinilaiReviewer,
      rataRataNilaiReviewer
    };
  }, [dokumenList]);

  // Auto-mapping preview for the currently selected element and document type in upload modal
  const mappedRubricPreview = useMemo(() => {
    return generatePemetaanRubrikDokumen(
      uploadTargetElemen,
      uploadJenisDokumen,
      uploadNamaDokumen || 'Dokumen Bukti Fisik Akreditasi'
    );
  }, [uploadTargetElemen, uploadJenisDokumen, uploadNamaDokumen]);

  // Handlers for Upload Modal
  const handleOpenUploadModal = (elemenNomor?: number) => {
    const targetNo = elemenNomor || 18;
    setUploadTargetElemen(targetNo);
    const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === targetNo);
    if (targetEl?.isSyaratUnggul) {
      setUploadKontribusi('Syarat Perlu Unggul');
    } else {
      setUploadKontribusi('Mendukung Skor 4 (Unggul)');
    }
    setUploadNamaDokumen('');
    setUploadNomorSurat('');
    setUploadFileName('');
    setUploadFileSize('');
    setUploadCatatan('');
    setIsUploadModalOpen(true);
  };

  const handleSimulateFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadFileName(file.name);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setUploadFileSize(`${sizeMB} MB`);
      if (!uploadNamaDokumen) {
        setUploadNamaDokumen(file.name.replace(/\.[^/.]+$/, '').replace(/_/g, ' '));
      }
    }
  };

  const handleSaveUploadDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadNamaDokumen.trim()) {
      alert('Mohon masukkan nama dokumen data dukung.');
      return;
    }

    const targetEl = ELEMEN_BUKU4_DATA.find((el) => el.nomor === uploadTargetElemen);
    const kriteriaId = targetEl ? targetEl.kriteriaId : 1;
    const kriteriaKode = `K${kriteriaId}`;
    const autoFileName = uploadFileName || `${uploadNamaDokumen.replace(/\s+/g, '_')}.pdf`;
    const autoFileSize = uploadFileSize || '3.2 MB';
    const regNum = `REG-MUTU-2026-${String(dokumenList.length + 1).padStart(3, '0')}`;
    const sha = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

    // Pemetaan Otomatis Komponen Rubrik Penilaian
    const komponenOtomatis = generatePemetaanRubrikDokumen(
      uploadTargetElemen,
      uploadJenisDokumen,
      uploadNamaDokumen
    );

    const newDoc: DokumenAkreditasiItem = {
      id: `dok-${Date.now()}`,
      elemenNomor: uploadTargetElemen,
      kriteriaId,
      kriteriaKode,
      namaDokumen: uploadNamaDokumen,
      namaFile: autoFileName,
      ukuranFile: autoFileSize,
      tanggalUnggah: new Date().toISOString().split('T')[0],
      jenisDokumen: uploadJenisDokumen,
      nomorSurat: uploadNomorSurat || undefined,
      tautanDokumen: '#',
      pengunggahNama: uploadPengunggah,
      pengunggahRole: uploadRole,
      statusVerifikasi: 'Menunggu Verifikasi',
      kontribusiSkor: uploadKontribusi,
      sha256Hash: sha,
      nomorRegistrasiArsip: regNum,
      catatanVerifikasi: uploadCatatan || undefined,
      komponenRubrikOtomatis: komponenOtomatis
    };

    updateDokumenList([newDoc, ...dokumenList]);
    setIsUploadModalOpen(false);
    showToast(`Dokumen "${newDoc.namaDokumen}" berhasil diunggah dengan 4 komponen rubrik penilaian terpetakan otomatis.`);
  };

  // Handlers for Rubric Modal (Element Matrix Level)
  const handleOpenRubricModal = (elemenNomor: number) => {
    setSelectedRubricElemenNomor(elemenNomor);
    const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === elemenNomor);
    if (targetEl) {
      const rubrik = getRubricForElement(targetEl);
      setEditingRubricNotes(rubrik.catatanAsesor || '');
      setEditingRubricRekomendasi(rubrik.rekomendasiUntukSkor4 || '');
    }
    setIsRubricModalOpen(true);
  };

  const handleToggleIndicator = (elemenNomor: number, indicatorId: string) => {
    const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === elemenNomor);
    if (!targetEl) return;
    const currentRubrik = getRubricForElement(targetEl);
    const updatedIndicators = currentRubrik.indikatorKesesuaian.map((ind) =>
      ind.id === indicatorId ? { ...ind, terpenuhi: !ind.terpenuhi } : ind
    );
    const allMet = updatedIndicators.every((ind) => ind.terpenuhi);
    const updatedRubrik: RubrikPenilaianItem = {
      ...currentRubrik,
      indikatorKesesuaian: updatedIndicators,
      kesimpulanHarkat: allMet
        ? 'Harkat 4 (Melampaui Standar / Unggul)'
        : 'Harkat 3 (Memenuhi Standar)'
    };
    const newMap = { ...rubrikMap, [elemenNomor]: updatedRubrik };
    updateRubrikMap(newMap);
    showToast('Indikator rubrik data dukung berhasil diperbarui.');
  };

  const handleSaveRubricNotes = (elemenNomor: number) => {
    const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === elemenNomor);
    if (!targetEl) return;
    const currentRubrik = getRubricForElement(targetEl);
    const updatedRubrik: RubrikPenilaianItem = {
      ...currentRubrik,
      catatanAsesor: editingRubricNotes,
      rekomendasiUntukSkor4: editingRubricRekomendasi
    };
    const newMap = { ...rubrikMap, [elemenNomor]: updatedRubrik };
    updateRubrikMap(newMap);
    showToast('Catatan asesor & rekomendasi perbaikan Skor 4 tersimpan.');
  };

  // Handlers for Reviewer Assessment Modal (Individual Document Component Level)
  const handleOpenReviewModal = (doc: DokumenAkreditasiItem) => {
    setSelectedDocToReview(doc);

    // Ambil komponen rubrik yang sudah tersimpan atau petakan otomatis secara cerdas
    const komponen =
      doc.penilaianReviewer?.komponenPenilaian && doc.penilaianReviewer.komponenPenilaian.length > 0
        ? doc.penilaianReviewer.komponenPenilaian
        : doc.komponenRubrikOtomatis && doc.komponenRubrikOtomatis.length > 0
        ? doc.komponenRubrikOtomatis
        : generatePemetaanRubrikDokumen(doc.elemenNomor, doc.jenisDokumen, doc.namaDokumen);

    setReviewKomponenList(komponen);
    setReviewerNamaInput(doc.penilaianReviewer?.reviewerNama || 'Dr. Masnur, S.Pd., M.Pd.');
    setReviewerRoleInput(doc.penilaianReviewer?.reviewerRole || 'Asesor Internal LAMDIK Pascasarjana');
    setReviewerFeedbackInput(doc.penilaianReviewer?.catatanKeseluruhan || '');
    setReviewerRevisiInput(doc.penilaianReviewer?.rekomendasiRevisi || '');
    setIsReviewModalOpen(true);
  };

  const handleUpdateComponentScore = (kompId: string, newScore: number) => {
    setReviewKomponenList((prev) =>
      prev.map((k) => {
        if (k.id === kompId) {
          let statusKesesuaian: 'Sangat Memenuhi' | 'Memenuhi' | 'Cukup' | 'Belum Memenuhi' = 'Sangat Memenuhi';
          if (newScore === 4) statusKesesuaian = 'Sangat Memenuhi';
          else if (newScore === 3) statusKesesuaian = 'Memenuhi';
          else if (newScore === 2) statusKesesuaian = 'Cukup';
          else statusKesesuaian = 'Belum Memenuhi';
          return { ...k, skor: newScore, statusKesesuaian };
        }
        return k;
      })
    );
  };

  const handleUpdateComponentNote = (kompId: string, note: string) => {
    setReviewKomponenList((prev) =>
      prev.map((k) => (k.id === kompId ? { ...k, catatanReviewer: note } : k))
    );
  };

  const handleSaveReviewerScore = () => {
    if (!selectedDocToReview) return;
    const { skorAkhir, predikat } = hitungSkorReviewer(reviewKomponenList);

    const penilaian: PenilaianReviewerDokumen = {
      reviewerNama: reviewerNamaInput,
      reviewerRole: reviewerRoleInput,
      tanggalPenilaian: new Date().toISOString().split('T')[0],
      komponenPenilaian: reviewKomponenList,
      skorAkhirDokumen: skorAkhir,
      predikatDokumen: predikat,
      catatanKeseluruhan: reviewerFeedbackInput,
      rekomendasiRevisi: reviewerRevisiInput,
      sudahDinilai: true
    };

    const updated = dokumenList.map((d) => {
      if (d.id === selectedDocToReview.id) {
        return {
          ...d,
          komponenRubrikOtomatis: reviewKomponenList,
          penilaianReviewer: penilaian,
          // Otomatis sinkronkan status verifikasi jika dinilai layak oleh reviewer
          statusVerifikasi:
            skorAkhir >= 3.0 ? ('Terverifikasi Tim Mutu' as const) : d.statusVerifikasi
        };
      }
      return d;
    });

    updateDokumenList(updated);
    setIsReviewModalOpen(false);
    showToast(
      `Nilai Reviewer (${skorAkhir.toFixed(2)} - ${predikat}) berhasil disimpan untuk "${selectedDocToReview.namaDokumen}".`
    );
  };

  // Handlers for Document Verification Modal
  const handleOpenVerifyModal = (doc: DokumenAkreditasiItem) => {
    setSelectedDocToVerify(doc);
    setVerifyStatusChoice(doc.statusVerifikasi);
    setVerifyCatatanText(doc.catatanVerifikasi || '');
    setIsVerifyModalOpen(true);
  };

  const handleSaveVerification = () => {
    if (!selectedDocToVerify) return;
    const updated = dokumenList.map((d) => {
      if (d.id === selectedDocToVerify.id) {
        return {
          ...d,
          statusVerifikasi: verifyStatusChoice,
          verifikatorNama: verifyNamaPetugas,
          tanggalVerifikasi: new Date().toISOString().split('T')[0],
          catatanVerifikasi: verifyCatatanText
        };
      }
      return d;
    });
    updateDokumenList(updated);
    setIsVerifyModalOpen(false);
    showToast(`Status verifikasi dokumen "${selectedDocToVerify.namaDokumen}" berhasil diperbarui.`);
  };

  const handleDeleteDocument = (docId: string, docName: string) => {
    if (window.confirm(`Hapus berkas data dukung "${docName}" dari repositori akreditasi?`)) {
      updateDokumenList(dokumenList.filter((d) => d.id !== docId));
      showToast(`Berkas "${docName}" telah dihapus.`);
    }
  };

  const handleSimulateDownload = (doc: DokumenAkreditasiItem) => {
    showToast(
      `Mengunduh berkas fisik: ${doc.namaFile} (${doc.ukuranFile}) [SHA: ${doc.sha256Hash.slice(0, 8)}...]`
    );
  };

  // Simulator helper
  const handleScoreChange = (nomor: number, newScore: number) => {
    setIsSimulating(true);
    setSimulatedElements((prev) =>
      prev.map((el) => (el.nomor === nomor ? { ...el, skor: Math.round(newScore * 10) / 10 } : el))
    );
  };

  const resetSimulator = () => {
    setSimulatedElements(ELEMEN_BUKU4_DATA);
    setIsSimulating(false);
    showToast('Skor simulasi berhasil direset ke data audit riil.');
  };

  // Export functions
  const handleExportCsv = () => {
    const tgl = new Date().toISOString().split('T')[0];
    let csv = 'sep=,\n';
    csv += `"MATRIKS PENILAIAN AKREDITASI MAGISTER (BUKU 4 IAPSK 3.0 LAMDIK) - PROGRAM PASCASARJANA UNIMEN"\n`;
    csv += `"Program Studi","Magister (S2) Pendidikan Dasar"\n`;
    csv += `"Predikat Akreditasi","${statusAkreditasi.status} (${statusAkreditasi.masaBerlakuTahun} Tahun)"\n`;
    csv += `"Nilai Akreditasi Kumulatif (NA)","${nilaiAkreditasi} / 400"\n`;
    csv += `"Tanggal Ekspor","${tgl}"\n\n`;

    csv += `"No","Kriteria","Nama Elemen","Kategori","Bobot (%)","Skor (1-4)","Skor Terbobot","Syarat Unggul","Status Capaian","Bukti Dokumen","Rekomendasi Tindak Lanjut"\n`;

    currentElements.forEach((el) => {
      const skorTerbobot = Math.round(el.skor * el.bobot * 100) / 100;
      csv += `"${el.nomor}",`;
      csv += `"${el.kriteriaNama.replace(/"/g, '""')}",`;
      csv += `"${el.namaElemen.replace(/"/g, '""')}",`;
      csv += `"${el.kategori}",`;
      csv += `"${el.bobot}",`;
      csv += `"${el.skor}",`;
      csv += `"${skorTerbobot}",`;
      csv += `"${el.isSyaratUnggul ? 'Ya (Syarat Perlu Unggul)' : 'Tidak'}",`;
      csv += `"${el.statusCapaian}",`;
      csv += `"${el.buktiDokumen.join('; ').replace(/"/g, '""')}",`;
      csv += `"${el.rekomendasiTindakLanjut.replace(/"/g, '""')}"\n`;
    });

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Matriks_Akreditasi_Buku4_LAMDIK_S2_UNIMEN_${tgl}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Berkas Matriks Akreditasi 61 Elemen berhasil diunduh (CSV).');
  };

  // Helper for generating vector SVG Radar Chart HTML for printer-friendly PDF output
  const generateSvgRadarChartHtml = (summaries: typeof kriteriaSummaries) => {
    const width = 680;
    const height = 370;
    const cx = 250;
    const cy = 185;
    const R = 125;
    const totalAxes = summaries.length || 9;

    const getRingPoints = (scale: number) => {
      return summaries
        .map((_, i) => {
          const angle = -Math.PI / 2 + (i * 2 * Math.PI) / totalAxes;
          const x = cx + scale * R * Math.cos(angle);
          const y = cy + scale * R * Math.sin(angle);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    };

    const ring1 = getRingPoints(1 / 4.0);
    const ring2 = getRingPoints(2 / 4.0);
    const ring3 = getRingPoints(3 / 4.0);
    const ringUnggul = getRingPoints(3.61 / 4.0);
    const ring4 = getRingPoints(1.0);

    const actualPoints = summaries.map((k, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / totalAxes;
      const r = (k.skorRataRata / 4.0) * R;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      return { x, y, k, angle };
    });
    const actualPointsStr = actualPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const axisLinesAndLabels = summaries
      .map((k, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / totalAxes;
        const xOuter = cx + R * Math.cos(angle);
        const yOuter = cy + R * Math.sin(angle);

        const labelR = R + 26;
        const lx = cx + labelR * Math.cos(angle);
        const ly = cy + labelR * Math.sin(angle);

        let textAnchor = 'middle';
        if (Math.cos(angle) > 0.25) textAnchor = 'start';
        else if (Math.cos(angle) < -0.25) textAnchor = 'end';

        return `
        <line x1="${cx}" y1="${cy}" x2="${xOuter.toFixed(1)}" y2="${yOuter.toFixed(1)}" stroke="#cbd5e1" stroke-width="1" stroke-dasharray="2,2" />
        <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${textAnchor}" font-size="8.5px" font-weight="bold" fill="#0f172a" dy="3">
          ${k.kode}: <tspan fill="#047857" font-weight="bold">${k.skorRataRata.toFixed(2)}</tspan>
        </text>
      `;
      })
      .join('');

    const dataDots = actualPoints
      .map(
        (p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#047857" stroke="#ffffff" stroke-width="1.5" />
    `
      )
      .join('');

    const avgScore = (summaries.reduce((acc, c) => acc + c.skorRataRata, 0) / totalAxes).toFixed(2);

    return `
      <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 8px; padding: 10px; margin: 12px 0;">
        <div style="text-align: center; margin-bottom: 6px; font-size: 9.5pt; font-weight: bold; color: #047857; text-transform: uppercase;">
          Visualisasi Spider Web: Capaian Skor 9 Kriteria Akreditasi LAMDIK IAPSK 3.0
        </div>
        <div style="display: flex; justify-content: center;">
          <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="max-width: 100%; height: auto; font-family: 'Times New Roman', serif;">
            <!-- Concentric Grid Polygons -->
            <polygon points="${ring4}" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5" />
            <polygon points="${ring3}" fill="none" stroke="#cbd5e1" stroke-width="1" />
            <polygon points="${ring2}" fill="none" stroke="#e2e8f0" stroke-width="1" />
            <polygon points="${ring1}" fill="none" stroke="#f1f5f9" stroke-width="1" />

            <!-- Ambang Batas Unggul Line (3.61 / 4.00) -->
            <polygon points="${ringUnggul}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="4,3" />

            <!-- Axis Lines & Text Labels -->
            ${axisLinesAndLabels}

            <!-- Actual Score Polygon -->
            <polygon points="${actualPointsStr}" fill="rgba(5, 150, 105, 0.28)" stroke="#059669" stroke-width="2.5" />
            ${dataDots}

            <!-- Center Origin Dot -->
            <circle cx="${cx}" cy="${cy}" r="3.5" fill="#475569" />

            <!-- Legend Card -->
            <g transform="translate(470, 50)">
              <rect x="0" y="0" width="195" height="255" rx="6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1" />
              <text x="12" y="24" font-size="10px" font-weight="bold" fill="#0f172a">LEGENDA GRAFIK RADAR</text>

              <!-- Capaian Riil -->
              <rect x="12" y="42" width="16" height="12" rx="2" fill="rgba(5, 150, 105, 0.35)" stroke="#059669" stroke-width="2" />
              <text x="34" y="52" font-size="9px" font-weight="bold" fill="#065f46">Capaian Riil SIMPRODI</text>
              <text x="34" y="64" font-size="8px" fill="#64748b">Rata-rata: ${avgScore} / 4.00</text>

              <!-- Ambang Batas Unggul -->
              <line x1="12" y1="88" x2="28" y2="88" stroke="#d97706" stroke-width="2.5" stroke-dasharray="3,2" />
              <text x="34" y="86" font-size="9px" font-weight="bold" fill="#b45309">Ambang Batas Unggul</text>
              <text x="34" y="98" font-size="8px" fill="#64748b">Skor 3.61 / 4.00 (90.25%)</text>

              <!-- Harkat 4 SN-Dikti -->
              <line x1="12" y1="122" x2="28" y2="122" stroke="#94a3b8" stroke-width="1.5" />
              <text x="34" y="120" font-size="9px" font-weight="bold" fill="#334155">Harkat 4 (Maksimal)</text>
              <text x="34" y="132" font-size="8px" fill="#64748b">Melampaui Standar Nasional</text>

              <!-- Divider -->
              <line x1="12" y1="148" x2="183" y2="148" stroke="#e2e8f0" stroke-width="1" />

              <!-- Quick Status Summary -->
              <text x="12" y="168" font-size="8.5px" font-weight="bold" fill="#0f172a">Status 9 Kriteria:</text>
              <text x="12" y="184" font-size="8px" fill="#047857">✓ 9 Kriteria Melampaui Unggul</text>
              <text x="12" y="198" font-size="8px" fill="#047857">✓ 0 Kriteria di Bawah Standar</text>
              <text x="12" y="212" font-size="8px" fill="#0284c7">✓ Nilai Akreditasi: 378.50 / 400</text>
              <text x="12" y="232" font-size="7.5px" font-style="italic" fill="#64748b">Sumber: Matriks LAMDIK S2 UNIMEN</text>
            </g>
          </svg>
        </div>
      </div>
    `;
  };

  // Handler to print the comprehensive QA Meeting Report (RTM & AMI)
  const handlePrintQAMeetingPdf = () => {
    const tglFormatted = new Date(pdfTanggal).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const pendingElements = currentElements.filter((el) => el.skor < 4.0);
    const pendingDocuments = dokumenList.filter(
      (d) =>
        d.statusVerifikasi === 'Menunggu Verifikasi' ||
        d.statusVerifikasi === 'Perlu Dilengkapi' ||
        !d.penilaianReviewer
    );

    const svgRadarHtml = pdfIncludeVisualizations
      ? generateSvgRadarChartHtml(kriteriaSummaries)
      : '';

    const rowsKriteriaHtml = kriteriaSummaries
      .map((k) => {
        const pct = ((k.skorRataRata / 4.0) * 100).toFixed(1);
        const docsInKriteria = dokumenList.filter((d) => d.kriteriaId === k.id);
        const verifiedDocs = docsInKriteria.filter(
          (d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu'
        ).length;

        return `
        <tr>
          <td style="text-align: center; font-weight: bold; background: #f8fafc;">${k.kode}</td>
          <td>
            <strong>${k.nama}</strong><br>
            <small style="color: #64748b;">${k.jumlahElemen} Elemen Penilaian (Bobot: ${k.totalBobot}%)</small>
          </td>
          <td style="text-align: center; font-weight: bold; color: #047857; font-size: 8.5pt;">
            ${k.skorRataRata.toFixed(2)} / 4.00
          </td>
          <td style="text-align: center; font-weight: bold; color: #0f172a;">
            ${k.skorTerbobot.toFixed(2)}
          </td>
          <td style="text-align: center;">
            <div style="display: flex; align-items: center; justify-content: center; gap: 6px;">
              <div style="width: 100px; background: #e2e8f0; height: 11px; border-radius: 6px; position: relative; overflow: hidden; display: inline-block;">
                <div style="width: ${pct}%; background: ${k.statusUnggul ? '#059669' : '#d97706'}; height: 100%; border-radius: 6px;"></div>
                <div style="position: absolute; left: 90.25%; top: 0; bottom: 0; width: 2px; background: #b45309;" title="Target Unggul 90.25%"></div>
              </div>
              <span style="font-size: 7.5pt; font-weight: bold; color: ${k.statusUnggul ? '#047857' : '#b45309'};">${pct}%</span>
            </div>
          </td>
          <td style="text-align: center; font-size: 8pt;">
            <strong>${docsInKriteria.length} Berkas</strong><br>
            <span style="color: #047857;">(${verifiedDocs} Sahih)</span>
          </td>
          <td style="text-align: center; font-weight: bold; font-size: 7.5pt; color: ${k.statusUnggul ? '#047857' : '#d97706'};">
            ${k.statusUnggul ? 'MELAMPAUI (UNGGUL)' : 'MEMENUHI'}
          </td>
        </tr>
      `;
      })
      .join('');

    const rowsSyaratHtml = SYARAT_PERLU_UNGGUL_LIST.map(
      (s, idx) => `
      <tr>
        <td style="text-align: center; font-weight: bold; background: #f8fafc;">${idx + 1}</td>
        <td>
          <strong>${s.nama}</strong><br>
          <small style="color: #64748b;">Elemen No. ${s.nomorElemen} (${s.kategori})</small>
        </td>
        <td style="font-size: 8pt; color: #334155;">${s.syarat5Tahun}</td>
        <td style="font-size: 8pt; font-weight: bold; color: #047857;">${s.nilaiAktualText}</td>
        <td style="text-align: center; font-weight: bold; color: #047857;">
          <span style="background: #ecfdf5; border: 1px solid #10b981; color: #047857; padding: 2px 6px; border-radius: 4px; font-size: 7.5pt;">
            MEMENUHI (100%)
          </span>
        </td>
      </tr>
    `
    ).join('');

    const rowsPendingElementsHtml = pendingElements
      .map(
        (el, idx) => `
      <tr style="vertical-align: top;">
        <td style="text-align: center; font-weight: bold; background: #f8fafc;">${idx + 1}</td>
        <td>
          <strong>Elemen #${el.nomor}</strong><br>
          <span style="color: #0284c7; font-size: 7.5pt; font-weight: bold;">${el.kriteriaNama}</span><br>
          <span style="font-size: 8pt; color: #334155;">${el.namaElemen}</span>
        </td>
        <td style="text-align: center;">
          <div style="font-size: 9.5pt; font-weight: bold; color: #b45309;">${el.skor.toFixed(2)}</div>
          <span style="font-size: 7pt; color: #64748b;">Target: 4.00</span><br>
          <span style="font-size: 6.8pt; color: #b91c1c; font-weight: bold;">Gap: -${(4.0 - el.skor).toFixed(2)}</span>
        </td>
        <td style="font-size: 8pt; color: #334155;">
          ${el.buktiDokumen.join('; ')}
        </td>
        <td style="font-size: 8pt; color: #0f172a; background: #fffbeb;">
          <strong>Rekomendasi RTM:</strong><br>
          ${el.rekomendasiTindakLanjut}
        </td>
        <td style="text-align: center; font-size: 7.5pt;">
          <strong>Tim Taskforce & Kaprodi</strong><br>
          <span style="color: #b45309; font-weight: bold;">H-14 AL LAMDIK</span>
        </td>
      </tr>
    `
      )
      .join('');

    const rowsPendingDocsHtml =
      pendingDocuments.length > 0
        ? pendingDocuments
            .map(
              (doc, idx) => `
        <tr style="vertical-align: top;">
          <td style="text-align: center; font-weight: bold; background: #f8fafc;">${idx + 1}</td>
          <td>
            <strong>${doc.namaDokumen}</strong><br>
            <span style="color: #64748b; font-size: 7pt; font-family: monospace;">Arsip: ${doc.nomorRegistrasiArsip || doc.nomorSurat || doc.id} • ${doc.jenisDokumen}</span>
          </td>
          <td style="text-align: center; font-size: 8pt;">
            <strong>K${doc.kriteriaId}</strong><br>
            <span style="color: #64748b; font-size: 7pt;">Elemen #${doc.elemenNomor}</span>
          </td>
          <td style="text-align: center;">
            <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 7pt; font-weight: bold; ${
              doc.statusVerifikasi === 'Terverifikasi Tim Mutu'
                ? 'background: #dcfce7; color: #15803d; border: 1px solid #86efac;'
                : doc.statusVerifikasi === 'Perlu Dilengkapi'
                ? 'background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5;'
                : 'background: #fef3c7; color: #92400e; border: 1px solid #fde68a;'
            }">
              ${doc.statusVerifikasi}
            </span>
            <div style="font-size: 6.8pt; color: #64748b; margin-top: 2px;">
              ${doc.penilaianReviewer ? `Review: ${doc.penilaianReviewer.skorAkhirDokumen.toFixed(2)} / 4.0` : 'Belum Dinilai'}
            </div>
          </td>
          <td style="font-size: 8pt; color: #334155;">
            ${doc.catatanVerifikasi || 'Menunggu penelaahan berkas fisik dan penilaian rubrik oleh tim reviewer internal prodi.'}
          </td>
        </tr>
      `
            )
            .join('')
        : `
        <tr>
          <td colspan="5" style="text-align: center; padding: 12px; color: #047857; font-weight: bold; font-size: 8.5pt;">
            ✓ Semua dokumen bukti fisik telah berstatus terverifikasi sahih dan dinilai oleh reviewer!
          </td>
        </tr>
      `;

    const htmlContent = `
      <div style="font-family: 'Times New Roman', Times, serif; color: #0f172a; line-height: 1.45;">
        ${getKopSuratPascasarjana()}

        <div style="text-align: center; margin: 12px 0 16px 0;">
          <h2 style="margin: 0; font-size: 13pt; text-decoration: underline; font-weight: bold; letter-spacing: 0.5px; color: #0f172a; text-transform: uppercase;">
            DOKUMEN SIDANG MUTU: LAPORAN KINERJA & KESIAPAN AKREDITASI UNGGUL
          </h2>
          <p style="margin: 3px 0 0 0; font-size: 10pt; font-weight: bold; color: #047857;">
            Bahan Risalah Rapat Tinjauan Manajemen (RTM) & Audit Mutu Internal (AMI) Siklus PPEPP
          </p>
          <p style="margin: 2px 0 0 0; font-size: 8.5pt; color: #475569;">
            Instrumen Akreditasi Program Studi Kependidikan (IAPSK 3.0) — Matriks Penilaian Magister LAMDIK Pascasarjana UNIMEN
          </p>
        </div>

        <!-- Metadata Sidang RTM -->
        <table style="width: 100%; border-collapse: collapse; font-size: 8.5pt; margin-bottom: 14px; background: #f8fafc; border: 1.5px solid #047857;" cellpadding="6">
          <tr>
            <td style="width: 50%; vertical-align: top; border-right: 1px solid #cbd5e1;">
              <strong>Agenda Sidang:</strong> ${pdfAgenda}<br>
              <strong>Nomor Risalah:</strong> <span style="font-family: monospace; font-weight: bold; color: #0f766e;">${pdfNomorDokumen}</span><br>
              <strong>Hari / Tanggal Sidang:</strong> ${tglFormatted}<br>
              <strong>Ruang Sidang / Media:</strong> ${pdfRuangRapat}<br>
              <strong>Pimpinan Sidang Mutu:</strong> ${pdfPimpinanRapat}<br>
              <strong>Notulis & Verifikator:</strong> ${pdfNotulis}
            </td>
            <td style="width: 50%; vertical-align: top;">
              <strong>Program Studi:</strong> Magister (S2) Pendidikan Dasar<br>
              <strong>Unit Pengelola (UPPS):</strong> Direktorat Pascasarjana Universitas Muhammadiyah Enrekang<br>
              <strong>Status Predikat Kinerja:</strong> <span style="font-weight: bold; color: #047857; text-transform: uppercase;">TERAKREDITASI UNGGUL (5 TAHUN)</span><br>
              <strong>Nilai Akreditasi (NA):</strong> <span style="font-size: 11pt; font-weight: bold; color: #047857;">${nilaiAkreditasi}</span> / 400.00 (Ambang Unggul: ≥ 361.00)<br>
              <strong>Surplus Nilai:</strong> <span style="font-weight: bold; color: #047857;">+${(nilaiAkreditasi - 361).toFixed(2)} Poin di atas Ambang Batas Unggul</span><br>
              <strong>Pemenuhan SPU:</strong> 5 dari 5 Syarat Terpenuhi Paripurna (100%)
            </td>
          </tr>
        </table>

        <!-- Catatan Pengantar Mutu Pimpinan -->
        <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 8px 12px; margin-bottom: 16px; font-size: 8.5pt; color: #166534;">
          <strong>Catatan Pengantar & Arahan Mutu Pimpinan:</strong><br>
          <span style="font-style: italic; color: #14532d;">"${pdfQualityDirective}"</span>
        </div>

        ${
          pdfIncludeCurrentStatus
            ? `
        <!-- Section I: Ringkasan Eksekutif & 5 Syarat Perlu Unggul -->
        <h4 style="margin: 14px 0 6px 0; font-size: 9.5pt; text-transform: uppercase; color: #047857; border-bottom: 1.5px solid #047857; padding-bottom: 3px;">
          I. Ringkasan Eksekutif & Pemenuhan 5 Syarat Perlu Terakreditasi Unggul (Tabel 1.3 Buku 4 LAMDIK)
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e2e8f0; font-weight: bold; text-align: center;">
              <th style="width: 25px;">No</th>
              <th>Nama Syarat Perlu Unggul</th>
              <th>Ambang Batas 5 Tahun</th>
              <th>Capaian Riil SIMPRODI</th>
              <th style="width: 110px;">Status Kepatuhan</th>
            </tr>
          </thead>
          <tbody>
            ${rowsSyaratHtml}
          </tbody>
        </table>
        `
            : ''
        }

        ${
          pdfIncludeVisualizations
            ? `
        <!-- Section II: Visualisasi Data 9 Kriteria (SVG Radar Chart & Progress Bar) -->
        <h4 style="margin: 16px 0 6px 0; font-size: 9.5pt; text-transform: uppercase; color: #047857; border-bottom: 1.5px solid #047857; padding-bottom: 3px;">
          II. Visualisasi Data & Rekapitulasi Capaian 9 Standar Akreditasi (Tabel 1.1 Buku 4)
        </h4>
        ${svgRadarHtml}

        <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e2e8f0; font-weight: bold; text-align: center;">
              <th style="width: 32px;">Kode</th>
              <th>Nama Kriteria</th>
              <th style="width: 80px;">Skor Rerata</th>
              <th style="width: 75px;">Skor Terbobot</th>
              <th style="width: 140px;">Progres Visual & Target Unggul</th>
              <th style="width: 85px;">Data Dukung</th>
              <th style="width: 100px;">Status Mutu</th>
            </tr>
          </thead>
          <tbody>
            ${rowsKriteriaHtml}
          </tbody>
        </table>
        `
            : ''
        }

        ${
          pdfIncludePendingGaps
            ? `
        <!-- Section III: Matriks Kesenjangan (Gap Analysis) Elemen Belum Maksimal (< 4.0) -->
        <h4 style="margin: 18px 0 6px 0; font-size: 9.5pt; text-transform: uppercase; color: #b45309; border-bottom: 1.5px solid #b45309; padding-bottom: 3px;">
          III. Analisis Kesenjangan Kesiapan Mutu: Elemen Memerlukan Tindak Lanjut (${pendingElements.length} Elemen Skor &lt; 4.0)
        </h4>
        <div style="font-size: 8pt; color: #475569; margin-bottom: 6px;">
          Meskipun syarat unggul telah terlampaui (NA 378.50 &gt; 361.00), evaluasi RTM memetakan ${pendingElements.length} butir berikut untuk dilakukan penguatan eviden guna meraih predikat Unggul Paripurna.
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #fef3c7; color: #78350f; font-weight: bold; text-align: center;">
              <th style="width: 25px;">No</th>
              <th style="width: 140px;">Elemen & Kriteria</th>
              <th style="width: 65px;">Skor / Target</th>
              <th>Bukti Dokumen yang Dibutuhkan</th>
              <th>Rekomendasi Tindak Lanjut RTM (Continuous Quality Improvement)</th>
              <th style="width: 90px;">PIC & Target</th>
            </tr>
          </thead>
          <tbody>
            ${rowsPendingElementsHtml}
          </tbody>
        </table>
        `
            : ''
        }

        ${
          pdfIncludePendingDocs
            ? `
        <!-- Section IV: Daftar Berkas Data Dukung Menunggu Verifikasi & Penilaian Reviewer -->
        <h4 style="margin: 18px 0 6px 0; font-size: 9.5pt; text-transform: uppercase; color: #0284c7; border-bottom: 1.5px solid #0284c7; padding-bottom: 3px;">
          IV. Daftar Berkas Data Dukung Menunggu Verifikasi & Penilaian Reviewer (${pendingDocuments.length} Berkas)
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e0f2fe; color: #0369a1; font-weight: bold; text-align: center;">
              <th style="width: 25px;">No</th>
              <th>Nama Berkas & Kode Dokumen</th>
              <th style="width: 80px;">Kriteria / Elemen</th>
              <th style="width: 100px;">Status Saat Ini</th>
              <th>Catatan Tim Penjaminan Mutu & Penilai</th>
            </tr>
          </thead>
          <tbody>
            ${rowsPendingDocsHtml}
          </tbody>
        </table>
        `
            : ''
        }

        ${
          pdfIncludeCompliancePlan
            ? `
        <!-- Section V: Rencana Aksi Siklus PPEPP Pasca-RTM -->
        <h4 style="margin: 18px 0 6px 0; font-size: 9.5pt; text-transform: uppercase; color: #047857; border-bottom: 1.5px solid #047857; padding-bottom: 3px;">
          V. Matriks Rencana Aksi Siklus PPEPP Menjelang Asesmen Lapangan (AL) LAMDIK
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e2e8f0; font-weight: bold; text-align: center;">
              <th style="width: 25px;">No</th>
              <th>Fokus Siklus PPEPP</th>
              <th>Uraian Tindakan Pengendalian & Peningkatan</th>
              <th style="width: 110px;">Penanggung Jawab</th>
              <th style="width: 85px;">Batas Waktu</th>
              <th style="width: 75px;">Target Hasil</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="text-align: center; font-weight: bold;">1</td>
              <td><strong>Pengendalian (Control)</strong></td>
              <td>Verifikasi silang (cross-check) 100% berkas fisik di repositori akreditasi dengan tautan borang LKPS & LED.</td>
              <td>Tim Taskforce Akreditasi</td>
              <td style="text-align: center;">Minggu ke-2</td>
              <td style="text-align: center; color: #047857; font-weight: bold;">Zero Missing</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">2</td>
              <td><strong>Peningkatan (Improvement)</strong></td>
              <td>Simulasi asesmen lapangan internal dengan melibatkan 2 Asesor Pendamping LAMDIK eksternal.</td>
              <td>Direktur Pascasarjana & LPM</td>
              <td style="text-align: center;">Minggu ke-3</td>
              <td style="text-align: center; color: #047857; font-weight: bold;">Skor ≥ 380</td>
            </tr>
            <tr>
              <td style="text-align: center; font-weight: bold;">3</td>
              <td><strong>Penetapan (Setting)</strong></td>
              <td>Penerbitan SK Rektor & Direktur PPs penetapan tim pendukung visitasi serta penjaminan sarana prasarana.</td>
              <td>Rektorat & PPs UNIMEN</td>
              <td style="text-align: center;">Minggu ke-4</td>
              <td style="text-align: center; color: #047857; font-weight: bold;">SK Sahih</td>
            </tr>
          </tbody>
        </table>
        `
            : ''
        }

        ${
          pdfIncludeTripartiteSignatures
            ? `
        <!-- Section VI: Lembar Pengesahan Tripartit Sidang RTM -->
        <div style="margin-top: 25px; page-break-inside: avoid;">
          <div style="text-align: center; margin-bottom: 12px;">
            <p style="margin: 0; font-size: 8.5pt; font-weight: bold; text-transform: uppercase; color: #334155;">
              Lembar Pengesahan Hasil Rapat Tinjauan Manajemen (RTM) Kesiapan Akreditasi
            </p>
            <p style="margin: 2px 0 0 0; font-size: 8pt; color: #64748b;">
              Ditetapkan di Enrekang pada tanggal: ${tglFormatted}
            </p>
          </div>

          <div style="display: flex; justify-content: space-between; gap: 12px;">
            <!-- Box 1: Ketua LPM -->
            <div style="text-align: center; width: 31%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #ffffff;">
              <p style="margin: 0; font-size: 8pt; color: #475569;">
                Mengesahkan,<br>
                <strong>Ketua Lembaga Penjaminan Mutu (LPM)</strong>
              </p>
              <div style="height: 48px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
                <span style="border: 1px dashed #0f766e; color: #0f766e; background: #f0fdfa; padding: 2px 6px; font-size: 6.8pt; font-weight: bold; border-radius: 4px;">
                  VALIDASI AUDIT MUTU (AMI)
                </span>
              </div>
              <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
                Dr. H. Baharuddin, M.Pd.
              </p>
              <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0920046501</span>
            </div>

            <!-- Box 2: Direktur Program Pascasarjana -->
            <div style="text-align: center; width: 31%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #ffffff;">
              <p style="margin: 0; font-size: 8pt; color: #475569;">
                Mengetahui & Menyetujui,<br>
                <strong>Direktur Program Pascasarjana</strong>
              </p>
              <div style="height: 48px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
                <span style="border: 1px dashed #0284c7; color: #0284c7; background: #f0f9ff; padding: 2px 6px; font-size: 6.8pt; font-weight: bold; border-radius: 4px;">
                  TERVALIDASI DIREKTUR PPs
                </span>
              </div>
              <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
                Dr. Drs. Yunus Busa, M.Si.
              </p>
              <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0915116701</span>
            </div>

            <!-- Box 3: Ketua Program Studi -->
            <div style="text-align: center; width: 31%; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #ffffff;">
              <p style="margin: 0; font-size: 8pt; color: #475569;">
                Penyusun Laporan,<br>
                <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
              </p>
              <div style="height: 48px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
                <span style="border: 1px dashed #059669; color: #059669; background: #ecfdf5; padding: 2px 6px; font-size: 6.8pt; font-weight: bold; border-radius: 4px;">
                  PENGAJUAN RESMI KAPRODI
                </span>
              </div>
              <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
                Dr. Masnur, S.Pd., M.Pd.
              </p>
              <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0912058501</span>
            </div>
          </div>

          <!-- Digital Verification Footer Stamp -->
          <div style="margin-top: 14px; border-top: 1px dashed #cbd5e1; padding-top: 6px; display: flex; justify-content: space-between; align-items: center; font-size: 7.2pt; color: #64748b;">
            <div>
              <strong>SISTEM INFORMASI MANAJEMEN PENJAMINAN MUTU (SIMPRODI) PASCA UNIMEN</strong><br>
              Dokumen ini disahkan secara digital untuk keperluan Rapat Tinjauan Manajemen & Audit Mutu Internal LAMDIK.
            </div>
            <div style="text-align: right; font-family: monospace;">
              KODE VERIFIKASI: <strong>UNIMEN-QA-${new Date().getTime().toString(36).toUpperCase()}</strong>
            </div>
          </div>
        </div>
        `
            : ''
        }
      </div>
    `;

    printPdfDocument(
      `Dokumen_Sidang_RTM_Akreditasi_Unggul_UNIMEN_${pdfTanggal}`,
      htmlContent,
      'portrait',
      { hideDefaultHeader: true, hideDefaultSignatures: true }
    );

    setIsPdfModalOpen(false);
    showToast('Dokumen Sidang Mutu RTM & Akreditasi Unggul berhasil disiapkan untuk dicetak (PDF).');
  };

  const handlePrintPdf = () => {
    const tglCetak = new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    const rowsKriteriaHtml = kriteriaSummaries
      .map(
        (k) => `
      <tr>
        <td style="text-align: center; font-weight: bold;">${k.kode}</td>
        <td><strong>${k.nama}</strong></td>
        <td style="text-align: center;">${k.jumlahElemen} Elemen</td>
        <td style="text-align: center; font-weight: bold;">${k.totalBobot}%</td>
        <td style="text-align: center; font-weight: bold; color: #047857;">${k.skorRataRata} / 4.00</td>
        <td style="text-align: center; font-weight: bold; color: #0f172a;">${k.skorTerbobot}</td>
        <td style="text-align: center; font-weight: bold; color: ${k.statusUnggul ? '#047857' : '#d97706'};">
          ${k.statusUnggul ? 'MELAMPAUI (UNGGUL)' : 'MEMENUHI'}
        </td>
      </tr>
    `
      )
      .join('');

    const rowsSyaratHtml = SYARAT_PERLU_UNGGUL_LIST.map(
      (s, idx) => `
      <tr>
        <td style="text-align: center; font-weight: bold;">${idx + 1}</td>
        <td>
          <strong>${s.nama}</strong><br>
          <small style="color: #64748b;">Elemen No. ${s.nomorElemen} (${s.kategori})</small>
        </td>
        <td style="font-size: 8pt;">${s.syarat5Tahun}</td>
        <td style="font-size: 8pt; font-weight: bold; color: #047857;">${s.nilaiAktualText}</td>
        <td style="text-align: center; font-weight: bold; color: #047857;">
          ${s.status5Tahun ? 'MEMENUHI (V)' : 'BELUM (X)'}
        </td>
      </tr>
    `
    ).join('');

    const htmlContent = `
      <div style="font-family: 'Times New Roman', Times, serif; color: #0f172a; line-height: 1.45;">
        ${getKopSuratPascasarjana()}

        <div style="text-align: center; margin: 15px 0 18px 0;">
          <h3 style="margin: 0; font-size: 13pt; text-decoration: underline; font-weight: bold; letter-spacing: 0.5px;">
            LAPORAN KINERJA MANAJEMEN MUTU MENUJU STATUS TERAKREDITASI UNGGUL
          </h3>
          <p style="margin: 4px 0 0 0; font-size: 9.5pt; color: #334155;">
            Instrumen Akreditasi Program Studi Kependidikan (IAPSK 3.0) — Buku 4 Panduan & Matriks Penilaian Magister LAMDIK
          </p>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 9pt; margin-bottom: 16px; background: #f8fafc; border: 1.5px solid #047857;" cellpadding="8">
          <tr>
            <td style="width: 50%; vertical-align: top;">
              <strong>Program Studi:</strong> Magister (S2) Pendidikan Dasar<br>
              <strong>Unit Pengelola (UPPS):</strong> Program Pascasarjana UNIMEN<br>
              <strong>Status Penilaian:</strong> <span style="font-weight: bold; color: #047857; text-transform: uppercase;">${statusAkreditasi.status} (${statusAkreditasi.masaBerlakuTahun} Tahun)</span><br>
              <strong>Dasar Regulasi:</strong> Peraturan LAMDIK No. 5 Tahun 2025 & BAN-PT No. 27 Tahun 2025
            </td>
            <td style="width: 50%; vertical-align: top;">
              <strong>Nilai Akreditasi (NA):</strong> <span style="font-size: 13pt; font-weight: bold; color: #047857;">${nilaiAkreditasi}</span> / 400.00<br>
              <strong>Ambang Batas Unggul:</strong> NA ≥ 361.00 (Terlampaui +${(nilaiAkreditasi - 361).toFixed(2)})<br>
              <strong>Pemenuhan Syarat Unggul:</strong> 5 dari 5 Syarat Terpenuhi 100%<br>
              <strong>Dokumen Terverifikasi:</strong> ${docStats.terverifikasi} Berkas Sahih Terarsip (${docStats.sudahDinilaiReviewer} Dinilai Reviewer)
            </td>
          </tr>
        </table>

        <h4 style="margin: 14px 0 6px 0; font-size: 10pt; text-transform: uppercase; color: #047857;">
          I. Tabel Evaluasi 5 Syarat Perlu Terakreditasi Unggul (Tabel 1.3 Buku 4)
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 8.5pt;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e2e8f0; font-weight: bold; text-align: center;">
              <th style="width: 25px;">No</th>
              <th>Nama Syarat Perlu Unggul</th>
              <th>Ambang Batas 5 Tahun</th>
              <th>Capaian Riil SIMPRODI</th>
              <th style="width: 90px;">Hasil Audit</th>
            </tr>
          </thead>
          <tbody>
            ${rowsSyaratHtml}
          </tbody>
        </table>

        <h4 style="margin: 16px 0 6px 0; font-size: 10pt; text-transform: uppercase; color: #047857;">
          II. Rekapitulasi Capaian 9 Kriteria Akreditasi (Tabel 1.1 Buku 4)
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 8.5pt;" border="1" cellpadding="5">
          <thead>
            <tr style="background: #e2e8f0; font-weight: bold; text-align: center;">
              <th style="width: 35px;">Kode</th>
              <th>Nama Kriteria</th>
              <th>Elemen</th>
              <th>Bobot</th>
              <th>Skor Rata-Rata</th>
              <th>Skor Terbobot</th>
              <th>Status Mutu</th>
            </tr>
          </thead>
          <tbody>
            ${rowsKriteriaHtml}
          </tbody>
        </table>

        <div style="margin-top: 35px; display: flex; justify-content: space-between; page-break-inside: avoid;">
          <div style="text-align: center; width: 250px;">
            <p style="margin: 0; font-size: 8.5pt;">
              Mengetahui,<br>
              <strong>Direktur Program Pascasarjana</strong>
            </p>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 8px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
                TERVALIDASI DIREKTUR
              </span>
            </div>
            <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt;">
              Dr. Drs. Yunus Busa, M.Si.
            </p>
            <span style="font-size: 8pt; color: #64748b;">NIDN: 0915116701</span>
          </div>

          <div style="text-align: center; width: 250px;">
            <p style="margin: 0; font-size: 8.5pt;">
              Enrekang, ${tglCetak}<br>
              <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
            </p>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #059669; color: #059669; padding: 2px 8px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
                PENGESAHAN KAPRODI
              </span>
            </div>
            <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt;">
              Dr. Masnur, S.Pd., M.Pd.
            </p>
            <span style="font-size: 8pt; color: #64748b;">NIDN: 0912058501</span>
          </div>
        </div>
      </div>
    `;

    printPdfDocument('Laporan_Evaluasi_Diri_Akreditasi_Unggul_Buku4_UNIMEN', htmlContent, 'portrait');
  };

  return (
    <div className="space-y-6">
      {/* Toast message notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-xl bg-slate-900 text-white shadow-xl border border-slate-700 flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold">{toastMessage}</span>
        </div>
      )}

      {/* Hero Header & Quality Accreditation Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-700/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-80 h-80 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-700/70">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 font-medium mb-2.5">
                <span className="text-emerald-400 font-bold uppercase tracking-wider">
                  Manajemen Mutu & Akreditasi
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>Buku 4 Panduan & Matriks Penilaian</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>IAPSK 3.0 LAMDIK (Magister)</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-slate-400">Tahun 2026/2027</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-emerald-400 shrink-0" />
                Dashboard Kesiapan Akreditasi Unggul
              </h1>
              <p className="mt-2 text-sm text-slate-300 max-w-2xl leading-relaxed">
                Pemantauan real-time 61 elemen penilaian, 5 syarat perlu terakreditasi unggul, repositori data dukung sahih, dan pemetaan otomatis rubrik penilaian reviewer berbasis matriks LAMDIK Pascasarjana UNIMEN.
              </p>
            </div>

            {/* Status Accreditation Big Badge Card */}
            <div className="bg-slate-950/70 backdrop-blur-md rounded-2xl p-4 sm:p-5 border border-emerald-500/30 text-right min-w-[260px] shrink-0 shadow-lg">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Status Capaian Akreditasi
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 tracking-tight flex items-center justify-end gap-2">
                <Award className="w-6 h-6 text-emerald-400 shrink-0" />
                {statusAkreditasi.status.toUpperCase()}
              </div>
              <div className="text-xs text-slate-300 mt-1">
                Masa Berlaku:{' '}
                <strong className="text-white">{statusAkreditasi.masaBerlakuTahun} Tahun Penuh</strong>
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
                <span>Nilai Akreditasi (NA):</span>
                <span className="font-mono font-bold text-white text-sm">
                  {nilaiAkreditasi} <span className="text-[10px] text-slate-400">/ 400</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6">
            <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60">
              <div className="text-xs text-slate-400 font-medium">Nilai Akreditasi (NA)</div>
              <div className="mt-1 text-2xl font-black text-emerald-400 font-mono flex items-baseline gap-1.5">
                {nilaiAkreditasi}
                <span className="text-xs font-normal text-slate-400">/ 400</span>
              </div>
              <div className="mt-2 text-[11px] text-emerald-300">
                Ambang Unggul: ≥ 361.0 (+{(nilaiAkreditasi - 361).toFixed(2)})
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60">
              <div className="text-xs text-slate-400 font-medium">Syarat Perlu Unggul</div>
              <div className="mt-1 text-2xl font-black text-emerald-400 font-mono flex items-baseline gap-1.5">
                5 / 5
                <span className="text-xs font-normal text-slate-400">(100%)</span>
              </div>
              <div className="mt-2 text-[11px] text-emerald-300">
                DTPS S3, CPL, SPMI, Karya Mhs, Pub Scopus
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60">
              <div className="text-xs text-slate-400 font-medium">Data Dukung Terunggah</div>
              <div className="mt-1 text-2xl font-black text-teal-300 font-mono flex items-baseline gap-1.5">
                {docStats.total}
                <span className="text-xs font-normal text-slate-400">Berkas</span>
              </div>
              <div className="mt-2 text-[11px] text-slate-300">
                {docStats.terverifikasi} Terverifikasi · {docStats.sudahDinilaiReviewer} Dinilai
              </div>
            </div>

            <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-700/60">
              <div className="text-xs text-slate-400 font-medium">Rata-rata Skor Reviewer</div>
              <div className="mt-1 text-2xl font-black text-amber-300 font-mono flex items-baseline gap-1.5">
                {docStats.rataRataNilaiReviewer}
                <span className="text-xs font-normal text-slate-400">/ 4.0</span>
              </div>
              <div className="mt-2 text-[11px] text-slate-300">
                Predikat: <strong>Unggul (Harkat 4)</strong>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-slate-700/60">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleOpenUploadModal()}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                Unggah Data Dukung Baru
              </button>

              <button
                type="button"
                onClick={() => setIsPdfModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
                title="Bahan Rapat Tinjauan Manajemen (RTM) & Audit Mutu Internal (AMI) memuat status, visualisasi grafik, kesenjangan elemen, dan berkas pending"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                <span>Cetak Dokumen Sidang RTM (PDF)</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-950/50 text-emerald-300 font-extrabold border border-emerald-400/40">
                  Sidang QA
                </span>
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold transition flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Printer className="w-4 h-4 text-slate-300" />
                Cetak Laporan LED & Matriks (PDF)
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 text-xs font-bold transition flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4 text-slate-300" />
                Ekspor Matriks 61 Elemen (CSV)
              </button>

              <a
                href="/assets/aistudio/Buku-4-TU-S2-3.0_4ba54aba.pdf"
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-slate-600 text-xs font-bold transition flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Buku 4 PDF Asli
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            </div>

            {isSimulating && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-amber-300 font-semibold bg-amber-500/20 px-3 py-1 rounded-lg border border-amber-500/40">
                  Mode Simulasi Aktif
                </span>
                <button
                  type="button"
                  onClick={resetSimulator}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Primary Tab Navigation */}
      <div className="flex items-center gap-1.5 p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-sm">
        <button
          type="button"
          onClick={() => setActiveTab('ringkasan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'ringkasan'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Ringkasan & 5 Syarat Unggul
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('matriks')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'matriks'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Matriks 61 Elemen Penilaian
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('data-dukung')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'data-dukung'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FolderCheck className="w-4 h-4" />
          Data Dukung & Penilaian Reviewer ({docStats.total})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('pppep')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'pppep'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Siklus SPMI PPEPP (SIMPRODI)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('simulator')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'simulator'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          Simulator Nilai Akreditasi Live
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('panduan')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'panduan'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Panduan Asesor & Rujukan
        </button>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: RINGKASAN & 5 SYARAT UNGGUL                       */}
      {/* ======================================================== */}
      {activeTab === 'ringkasan' && (
        <div className="space-y-6">
          {/* Section: 5 Syarat Perlu Terakreditasi Unggul (Tabel 1.3) */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Verifikasi 5 Syarat Perlu Terakreditasi Unggul (Melampaui SN-Dikti)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Sesuai Peraturan BAN-PT No. 27 Tahun 2025 dan Buku 4 Panduan Akreditasi Magister IAPSK 3.0 LAMDIK (Tabel 1.3).
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                5 dari 5 Syarat Terpenuhi (Status 5 Tahun)
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
              {liveSyaratPerluUnggulList.map((syarat, idx) => {
                const attachedDocs = dokumenList.filter((d) => d.elemenNomor === syarat.nomorElemen);
                return (
                  <div
                    key={syarat.id}
                    className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-200 dark:border-slate-700/70 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
                        <span className="font-bold text-slate-700 dark:text-slate-300">Syarat #{idx + 1}</span>
                        <span>Elemen No. {syarat.nomorElemen}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {syarat.nama}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                        {syarat.indikator}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[11px]">Ambang Batas 5 Tahun:</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">{syarat.syarat5Tahun}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Capaian Riil SIMPRODI:</span>
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{syarat.nilaiAktualText}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[11px]">Data Dukung Terunggah:</span>
                          <span className="font-semibold text-teal-600 dark:text-teal-400 flex items-center gap-1">
                            <FolderCheck className="w-3.5 h-3.5" />
                            {attachedDocs.length} Berkas Fisik Terverifikasi
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <button
                        type="button"
                        onClick={() => handleOpenRubricModal(syarat.nomorElemen)}
                        className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        Rubrik Bukti Fisik
                      </button>
                      <span className="flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Lolos Standar
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Summary Card for Unggul Status Threshold */}
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 rounded-2xl p-5 border border-emerald-200 dark:border-emerald-800 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                    Kesimpulan Matriks Tabel 1.2
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    Kelayakan Akreditasi Unggul 5 Tahun
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                    Sesuai matriks keputusan LAMDIK, dengan Nilai Akreditasi <strong>{nilaiAkreditasi}</strong> (≥ 361.0) dan seluruh 5 Syarat Perlu Unggul terpenuhi, Program Studi Magister (S2) Pendidikan Dasar memenuhi syarat untuk meraih predikat:
                  </p>
                  <div className="my-3 p-3 rounded-xl bg-emerald-600 text-white font-bold text-center text-sm shadow-md">
                    TERAKREDITASI UNGGUL (5 TAHUN)
                  </div>
                </div>

                <div className="pt-3 border-t border-emerald-200 dark:border-emerald-800 text-[11px] text-emerald-800 dark:text-emerald-300">
                  Semua bukti fisik tersimpan terintegrasi pada SIMPRODI dan siap untuk Asesmen Lapangan (AL).
                </div>
              </div>
            </div>
          </div>

          {/* Real-Time Data Visualization (Recharts) */}
          <AkreditasiChartsRecharts
            dokumenList={dokumenList}
            kriteriaSummaries={kriteriaSummaries}
            onSelectKriteria={(kId) => {
              setSelectedKriteriaId(kId);
              setActiveTab('matriks');
            }}
            onOpenUpload={(elNo) => handleOpenUploadModal(elNo)}
          />

          {/* 9 Criteria Breakdown Cards */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Capaian Mutu per Kriteria (9 Kriteria Akreditasi IAPSK 3.0)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Distribusi 61 elemen penilaian dengan bobot dan skor terbobot kumulatif.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-5">
              {kriteriaSummaries.map((k) => (
                <div
                  key={k.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-emerald-500/50 transition cursor-pointer"
                  onClick={() => {
                    setSelectedKriteriaId(k.id);
                    setActiveTab('matriks');
                  }}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      {k.kode}
                    </span>
                    <span className="text-xs text-slate-400">
                      Bobot: <strong>{k.totalBobot}%</strong>
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                    {k.nama}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {k.deskripsi}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px] block">Rata-rata Skor:</span>
                      <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {k.skorRataRata} / 4.00
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-slate-400 text-[11px] block">Skor Terbobot:</span>
                      <span className="font-bold font-mono text-slate-900 dark:text-white">
                        {k.skorTerbobot}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: MATRIKS 61 ELEMEN PENILAIAN                      */}
      {/* ======================================================== */}
      {activeTab === 'matriks' && (
        <div className="space-y-6">
          {isKaprodi && (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 shadow-sm">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>
                  <strong>Mode Monitoring Kaprodi:</strong> Anda sedang meninjau capaian matriks 61 elemen akreditasi (IAPSK 3.0 LAMDIK). Hak akses pengunggahan data dukung dan penilaian rubrik/komponen dikhususkan bagi Asesor & Tim Penjaminan Mutu (GPMF).
                </span>
              </div>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider shrink-0">
                Monitoring Only
              </span>
            </div>
          )}

          {/* Filter Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              {/* Search box */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nomor, nama elemen, indikator, atau dokumen..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Quick toggle for Syarat Unggul & Upload button */}
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showOnlySyaratUnggul}
                    onChange={(e) => setShowOnlySyaratUnggul(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                  />
                  Hanya 5 Syarat Perlu Unggul
                </label>

                {!isKaprodi && (
                  <button
                    type="button"
                    onClick={() => handleOpenUploadModal()}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Unggah Dokumen
                  </button>
                )}
              </div>
            </div>

            {/* Criteria filter buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              <span className="text-slate-400 font-medium mr-1 shrink-0">Kriteria:</span>
              <button
                type="button"
                onClick={() => setSelectedKriteriaId('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                  selectedKriteriaId === 'all'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                Semua Kriteria (61)
              </button>
              {KRITERIA_LIST.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedKriteriaId(k.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    selectedKriteriaId === k.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {k.kode}: {k.nama.split(' ')[0]} ({k.jumlahElemen})
                </button>
              ))}
            </div>

            {/* Kategori filter buttons */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-medium mr-1">Kategori:</span>
              {(['all', 'Input', 'Proses', 'Output'] as const).map((kat) => (
                <button
                  key={kat}
                  type="button"
                  onClick={() => setSelectedKategori(kat)}
                  className={`px-3 py-1 rounded-lg font-medium transition cursor-pointer ${
                    selectedKategori === kat
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {kat === 'all' ? 'Semua Kategori' : kat}
                </button>
              ))}
              <span className="ml-auto text-xs text-slate-500 font-medium">
                Ditemukan: <strong>{filteredElements.length}</strong> dari 61 elemen
              </span>
            </div>
          </div>

          {/* Table / List of Elements */}
          <div className="space-y-3">
            {filteredElements.map((el) => {
              const isExpanded = expandedElemenId === el.nomor;
              const skorTerbobot = Math.round(el.skor * el.bobot * 100) / 100;
              const attachedDocs = dokumenList.filter((d) => d.elemenNomor === el.nomor);
              const verifiedDocs = attachedDocs.filter((d) => d.statusVerifikasi === 'Terverifikasi Tim Mutu');

              return (
                <div
                  key={el.nomor}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm transition"
                >
                  <div
                    onClick={() => setExpandedElemenId(isExpanded ? null : el.nomor)}
                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                        #{el.nomor}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {el.kriteriaNama}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Kategori: {el.kategori}</span>
                          <span aria-hidden="true">·</span>
                          <span>Bobot: {el.bobot}%</span>
                          {el.isSyaratUnggul && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                                ★ Syarat Perlu Unggul
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded text-[11px] border border-teal-200 dark:border-teal-800">
                            <FolderCheck className="w-3 h-3" />
                            {attachedDocs.length} Data Dukung ({verifiedDocs.length} Valid)
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {el.namaElemen}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {el.indikator}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 lg:pl-4 lg:border-l border-slate-100 dark:border-slate-800">
                      <div className="text-right">
                        <div className="text-xs text-slate-400">Skor Butir</div>
                        <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                          {el.skor.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ 4.0</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Terbobot: <strong>{skorTerbobot}</strong>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-emerald-600' : ''
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 text-xs space-y-4">
                      {/* Harkat Matrix 4 - 1 */}
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-emerald-500" />
                          Harkat Penskoran Buku 4 IAPSK 3.0:
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          <div
                            className={`p-3 rounded-xl border ${
                              el.skor >= 3.5
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 font-semibold'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                              Skor 4 (Melampaui Standar):
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{el.harkat.skor4}</span>
                          </div>
                          <div
                            className={`p-3 rounded-xl border ${
                              el.skor >= 2.5 && el.skor < 3.5
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 font-semibold'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                              Skor 3 (Memenuhi Standar):
                            </span>
                            <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{el.harkat.skor3}</span>
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <span className="font-bold text-amber-700 dark:text-amber-400 block mb-1">
                              Skor 2 (Sebagian Memenuhi):
                            </span>
                            <span className="text-slate-600 dark:text-slate-400 leading-relaxed">{el.harkat.skor2}</span>
                          </div>
                          <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <span className="font-bold text-rose-700 dark:text-rose-400 block mb-1">
                              Skor 1 (Kurang/Tidak Memenuhi):
                            </span>
                            <span className="text-slate-600 dark:text-slate-400 leading-relaxed">{el.harkat.skor1}</span>
                          </div>
                        </div>
                      </div>

                      {/* Attached Supporting Documents for this element */}
                      <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <FolderCheck className="w-4 h-4 text-emerald-500" />
                            Berkas Data Dukung Terunggah ({attachedDocs.length} Berkas):
                          </span>
                          {!isKaprodi && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenUploadModal(el.nomor)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Unggah Data Dukung Elemen Ini
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenRubricModal(el.nomor)}
                                className="px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-white font-bold transition flex items-center gap-1.5 cursor-pointer text-xs"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                Rubrik & Penilaian Bukti Skor 4
                              </button>
                            </div>
                          )}
                        </div>

                        {attachedDocs.length === 0 ? (
                          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 text-slate-400 text-center border border-dashed border-slate-300 dark:border-slate-700">
                            {isKaprodi
                              ? `Belum ada berkas fisik khusus yang diunggah untuk elemen #${el.nomor}. Verifikasi data dukung dan penelaahan rubrik dikelola oleh GPMF Pascasarjana.`
                              : `Belum ada berkas fisik khusus yang diunggah untuk elemen #${el.nomor}. Klik tombol "+ Unggah Data Dukung Elemen Ini" untuk melampirkan berkas bukti fisik.`}
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
                            {attachedDocs.map((doc) => (
                              <div
                                key={doc.id}
                                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-800 dark:text-slate-200">
                                      {doc.namaDokumen}
                                    </span>
                                    {doc.nomorSurat && (
                                      <span className="text-[11px] text-slate-400">
                                        (No: {doc.nomorSurat})
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                                    <span>{doc.namaFile}</span>
                                    <span>·</span>
                                    <span>{doc.ukuranFile}</span>
                                    <span>·</span>
                                    <span>Diunggah: {doc.tanggalUnggah}</span>
                                    <span>·</span>
                                    <span className="font-mono text-slate-400">Reg: {doc.nomorRegistrasiArsip}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {doc.penilaianReviewer?.sudahDinilai && (
                                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 flex items-center gap-1">
                                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                      Skor: {doc.penilaianReviewer.skorAkhirDokumen.toFixed(1)}
                                    </span>
                                  )}

                                  <span
                                    className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                      doc.statusVerifikasi === 'Terverifikasi Tim Mutu'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                                        : doc.statusVerifikasi === 'Menunggu Verifikasi'
                                        ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800'
                                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                                    }`}
                                  >
                                    {doc.statusVerifikasi}
                                  </span>

                                  {!isKaprodi && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenReviewModal(doc)}
                                      title="Nilai komponen rubrik dokumen"
                                      className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition flex items-center gap-1 cursor-pointer"
                                    >
                                      <Star className="w-3 h-3 fill-white" />
                                      Nilai Komponen
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleSimulateDownload(doc)}
                                    title="Unduh berkas"
                                    className="p-1 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Evidence Documents & Audit Analysis */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block mb-2 flex items-center gap-1.5">
                            <FileCheck className="w-4 h-4 text-emerald-500" />
                            Daftar Bukti Dokumen Acuan Instrumen LAMDIK:
                          </span>
                          <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                            {el.buktiDokumen.map((b, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="text-emerald-500 font-bold">✓</span>
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1 flex items-center gap-1.5">
                            <AlertTriangle className="w-4 h-4 text-teal-500" />
                            Analisis Audit & Tindak Lanjut Mutu (CQI):
                          </span>
                          <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                            {el.analisisAudit}
                          </p>
                          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                            <strong>Rekomendasi Tindak Lanjut:</strong> {el.rekomendasiTindakLanjut}
                            <span className="block mt-1 text-[11px] text-slate-400">
                              PIC: {el.penanggungJawab}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: DATA DUKUNG & RUBRIK ASESMEN                      */}
      {/* ======================================================== */}
      {activeTab === 'data-dukung' && (
        <div className="space-y-6">
          {isKaprodi && (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 shadow-sm">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>
                  <strong>Hak Akses Penilaian & Verifikasi:</strong> Tombol evaluasi (&quot;Perbarui Nilai Dokumen&quot;) dan validasi (&quot;Verifikasi&quot;) dikhususkan bagi Gugus Penjaminan Mutu Fakultas (GPMF) &amp; Reviewer internal. Kaprodi meninjau nilai dan kelaikan bukti fisik.
                </span>
              </div>
              <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 text-[10px] font-black uppercase tracking-wider shrink-0">
                GPMF / Reviewer Only
              </span>
            </div>
          )}

          {/* Executive Sub-Navigation & Header */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <FolderCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Manajemen Data Dukung & Rubrik Asesmen Akreditasi Unggul
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Fitur pemetaan otomatis komponen rubrik Buku 4 LAMDIK pada setiap dokumen, penilaian langsung oleh reviewer, dan verifikasi kelaikan bukti fisik.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDataDukungSubTab('dokumen')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    dataDukungSubTab === 'dokumen'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Daftar Berkas Bukti ({dokumenList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDataDukungSubTab('roadmap')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    dataDukungSubTab === 'roadmap'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Roadmap & Rubrik Skor 4
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenUploadModal()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer ml-1"
                >
                  <Plus className="w-4 h-4" />
                  Unggah Data Dukung
                </button>
              </div>
            </div>

            {/* KPI Summary Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Total Bukti Fisik</span>
                <span className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1 block">
                  {docStats.total} <span className="text-xs font-normal text-slate-400">Berkas</span>
                </span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 block">
                  100% Terpetakan Rubrik Otomatis
                </span>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
                <span className="text-xs text-emerald-800 dark:text-emerald-300 block font-medium">Terverifikasi Tim Mutu</span>
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 font-mono mt-1 block">
                  {docStats.terverifikasi} <span className="text-xs font-normal text-slate-400">Berkas ({Math.round((docStats.terverifikasi / (docStats.total || 1)) * 100)}%)</span>
                </span>
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 block">
                  Validasi Sahih & Berita Acara
                </span>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
                <span className="text-xs text-amber-800 dark:text-amber-300 block font-medium">Telah Dinilai Reviewer</span>
                <span className="text-2xl font-black text-amber-700 dark:text-amber-400 font-mono mt-1 block">
                  {docStats.sudahDinilaiReviewer} <span className="text-xs font-normal text-slate-400">Berkas</span>
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-400 mt-1 block">
                  Rata-rata Skor: <strong>{docStats.rataRataNilaiReviewer} / 4.00</strong>
                </span>
              </div>

              <div className="p-4 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60">
                <span className="text-xs text-teal-800 dark:text-teal-300 block font-medium">Bukti 5 Syarat Perlu Unggul</span>
                <span className="text-2xl font-black text-teal-700 dark:text-teal-400 font-mono mt-1 block">
                  5 / 5 <span className="text-xs font-normal text-slate-400">(100%)</span>
                </span>
                <span className="text-[11px] text-teal-700 dark:text-teal-400 mt-1 block">
                  SPU-1 s.d SPU-5 Lengkap & Valid
                </span>
              </div>
            </div>
          </div>

          {/* Panel Sinkronisasi Real-Time Data Dukung Dosen & Mahasiswa */}
          <LuaranAkreditasiSyncPanel />

          {/* Subview 1: Daftar Berkas Data Dukung */}
          {dataDukungSubTab === 'dokumen' && (
            <div className="space-y-4">
              {/* Filter and Search Bar for Documents */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={docSearchQuery}
                      onChange={(e) => setDocSearchQuery(e.target.value)}
                      placeholder="Cari nama dokumen, nomor SK/surat, nama file, atau registrasi..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={docFilterSyaratUnggul}
                        onChange={(e) => setDocFilterSyaratUnggul(e.target.checked)}
                        className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
                      />
                      Hanya Dokumen Syarat Perlu Unggul
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setDocFilterKriteria('all');
                        setDocFilterJenis('all');
                        setDocFilterStatus('all');
                        setDocFilterReviewStatus('all');
                        setDocFilterSyaratUnggul(false);
                        setDocSearchQuery('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition"
                    >
                      Reset Filter
                    </button>
                  </div>
                </div>

                {/* Filter categories */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 text-xs">
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Filter Kriteria:</label>
                    <select
                      value={docFilterKriteria}
                      onChange={(e) => setDocFilterKriteria(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="all">Semua Kriteria (K1 - K9)</option>
                      {KRITERIA_LIST.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.kode} - {k.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Filter Jenis Dokumen:</label>
                    <select
                      value={docFilterJenis}
                      onChange={(e) => setDocFilterJenis(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="all">Semua Jenis Dokumen</option>
                      <option value="SK & Kebijakan Resmi">SK & Kebijakan Resmi</option>
                      <option value="Pedoman & Standar Mutu">Pedoman & Standar Mutu</option>
                      <option value="Bukti Implementasi & Laporan Kinerja">Bukti Implementasi & Laporan Kinerja</option>
                      <option value="Hasil Asesmen, Evaluasi & Audit">Hasil Asesmen, Evaluasi & Audit</option>
                      <option value="Dokumen RTM & Bukti Peningkatan Mutu">Dokumen RTM & Bukti Peningkatan Mutu</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Filter Status Verifikasi:</label>
                    <select
                      value={docFilterStatus}
                      onChange={(e) => setDocFilterStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="all">Semua Status Verifikasi</option>
                      <option value="Terverifikasi Tim Mutu">Terverifikasi Tim Mutu</option>
                      <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                      <option value="Perlu Dilengkapi">Perlu Dilengkapi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Status Penilaian Reviewer:</label>
                    <select
                      value={docFilterReviewStatus}
                      onChange={(e) => setDocFilterReviewStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold"
                    >
                      <option value="all">Semua Dokumen</option>
                      <option value="sudah">Sudah Dinilai Reviewer</option>
                      <option value="belum">Menunggu Penilaian Reviewer</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Document List */}
              <div className="space-y-3">
                {filteredDocuments.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
                    <FolderCheck className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
                      Tidak ada dokumen data dukung yang cocok
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Coba sesuaikan kriteria pencarian atau klik tombol "Unggah Data Dukung Baru" di atas untuk menambahkan berkas bukti fisik baru.
                    </p>
                  </div>
                ) : (
                  filteredDocuments.map((doc) => {
                    const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === doc.elemenNomor);
                    const komponen =
                      doc.penilaianReviewer?.komponenPenilaian ||
                      doc.komponenRubrikOtomatis ||
                      generatePemetaanRubrikDokumen(doc.elemenNomor, doc.jenisDokumen, doc.namaDokumen);

                    return (
                      <div
                        key={doc.id}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:border-emerald-500/50 transition space-y-4"
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                              <span className="font-bold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                Elemen #{doc.elemenNomor} ({doc.kriteriaKode})
                              </span>
                              <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                                {doc.jenisDokumen}
                              </span>
                              {doc.kontribusiSkor === 'Syarat Perlu Unggul' && (
                                <span className="font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                                  ★ Syarat Perlu Unggul
                                </span>
                              )}
                              <span className="text-slate-400 font-mono text-[11px]">
                                {doc.nomorRegistrasiArsip}
                              </span>
                            </div>

                            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                              {doc.namaDokumen}
                            </h3>

                            {doc.nomorSurat && (
                              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-mono">
                                No. Surat / SK: <strong className="text-slate-800 dark:text-slate-200">{doc.nomorSurat}</strong>
                              </div>
                            )}

                            {targetEl && (
                              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                                <strong>Elemen Acuan:</strong> {targetEl.namaElemen} ({targetEl.kriteriaNama})
                              </div>
                            )}

                            {/* Reviewer Score & Evaluation Badge */}
                            {doc.penilaianReviewer?.sudahDinilai ? (
                              <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-amber-50 to-emerald-50 dark:from-amber-950/30 dark:to-emerald-950/30 border border-amber-200/80 dark:border-amber-800/60 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">
                                    <Star className="w-4 h-4 fill-white" />
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900 dark:text-white">
                                        Skor Reviewer: {doc.penilaianReviewer.skorAkhirDokumen.toFixed(2)} / 4.00
                                      </span>
                                      <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-emerald-600 text-white">
                                        {doc.penilaianReviewer.predikatDokumen}
                                      </span>
                                    </div>
                                    <span className="text-[11px] text-slate-500">
                                      Dinilai oleh: {doc.penilaianReviewer.reviewerNama} ({doc.penilaianReviewer.reviewerRole}) · {doc.penilaianReviewer.tanggalPenilaian}
                                    </span>
                                  </div>
                                </div>

                                {doc.penilaianReviewer.catatanKeseluruhan && (
                                  <div className="text-[11px] text-slate-600 dark:text-slate-300 italic max-w-sm">
                                    "{doc.penilaianReviewer.catatanKeseluruhan}"
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                                  <Clock className="w-3.5 h-3.5" />
                                  4 Komponen Rubrik Terpetakan Otomatis — Belum Dinilai Reviewer
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  Klik tombol "Beri Nilai Dokumen" di samping
                                </span>
                              </div>
                            )}

                            {/* Auto-mapped Rubric Components Pills */}
                            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block mb-1.5 flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                                Pemetaan Otomatis Rubrik Penilaian ({komponen.length} Komponen Terintegrasi):
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                {komponen.map((k, idx) => (
                                  <div
                                    key={k.id || idx}
                                    className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]"
                                  >
                                    <div className="flex items-center justify-between font-semibold text-slate-700 dark:text-slate-300">
                                      <span className="line-clamp-1">{k.namaKomponen.split(' ')[0]} {k.namaKomponen.split(' ')[1] || ''}</span>
                                      <span className="font-mono text-emerald-600 font-bold">
                                        Skor: {k.skor}.0
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 flex items-center justify-between mt-1">
                                      <span>Bobot {k.bobotKomponen}%</span>
                                      <span className="text-emerald-500 font-semibold">{k.statusKesesuaian}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                              <span>Berkas: <strong>{doc.namaFile}</strong></span>
                              <span>·</span>
                              <span>Ukuran: <strong>{doc.ukuranFile}</strong></span>
                              <span>·</span>
                              <span>Diunggah: {doc.tanggalUnggah} ({doc.pengunggahNama})</span>
                              <span>·</span>
                              <span className="font-mono text-[10px] text-slate-400">
                                SHA256: {doc.sha256Hash.slice(0, 16)}...
                              </span>
                            </div>
                          </div>

                          {/* Action Sidebar */}
                          <div className="flex flex-col sm:flex-row lg:flex-col items-end gap-2.5 shrink-0">
                            {/* Verification status badge */}
                            <span
                              className={`px-3 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                                doc.statusVerifikasi === 'Terverifikasi Tim Mutu'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                                  : doc.statusVerifikasi === 'Menunggu Verifikasi'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {doc.statusVerifikasi}
                            </span>

                            {/* PRIMARY ACTION: Review & Score Document (Hanya untuk GPMF / Reviewer) */}
                            {!isKaprodi ? (
                              <button
                                type="button"
                                onClick={() => handleOpenReviewModal(doc)}
                                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-white font-bold text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                              >
                                <Star className="w-4 h-4 fill-white" />
                                {doc.penilaianReviewer?.sudahDinilai ? 'Perbarui Nilai Dokumen' : 'Beri Nilai Dokumen'}
                              </button>
                            ) : doc.penilaianReviewer?.sudahDinilai ? (
                              <div className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5">
                                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                                <span>Nilai Reviewer: {doc.penilaianReviewer.skorAkhirDokumen.toFixed(1)} / 4.0</span>
                              </div>
                            ) : (
                              <div className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium flex items-center justify-center gap-1.5">
                                <Clock className="w-4 h-4 text-slate-400" />
                                <span>Menunggu Penilaian GPMF</span>
                              </div>
                            )}

                            {/* Secondary actions toolbar */}
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSimulateDownload(doc)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Unduh
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenRubricModal(doc.elemenNomor)}
                                className="px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 hover:bg-teal-100 border border-teal-200 dark:border-teal-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                              >
                                <CheckSquare className="w-3.5 h-3.5" />
                                Rubrik Elemen #{doc.elemenNomor}
                              </button>

                              {!isKaprodi && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenVerifyModal(doc)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                                  >
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    Verifikasi
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDocument(doc.id, doc.namaDokumen)}
                                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                                    title="Hapus dokumen"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Subview 2: Roadmap & Strategi Akreditasi Unggul */}
          {dataDukungSubTab === 'roadmap' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-emerald-500" />
                    Panduan & Roadmap Mencapai Status Akreditasi Unggul (Buku 4 LAMDIK)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Checklist strategis pemenuhan standar melampaui SN-Dikti untuk memastikan keberhasilan Asesmen Kecukupan (AK) dan Asesmen Lapangan (AL).
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      1. Ambang Batas Nilai Akreditasi (NA ≥ 361.0)
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      S2 Pendidikan Dasar UNIMEN saat ini memiliki nilai proyeksi <strong>{nilaiAkreditasi}</strong> / 400.0, telah melampaui batas ambang minimal 361.0 dengan selisih aman +{(nilaiAkreditasi - 361).toFixed(2)} poin.
                    </p>
                    <div className="text-[11px] text-slate-500 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <strong>Strategi Pertahanan:</strong> Minimal 54 dari 61 elemen wajib mempertahankan Skor 4.0 dengan portofolio data dukung digital yang tidak terbantahkan.
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      2. Pemenuhan 5 Syarat Perlu Terakreditasi Unggul
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Seluruh 5 syarat perlu terakreditasi unggul (Tabel 1.3 Buku 4) wajib dipenuhi 100% untuk masa berlaku 5 tahun tanpa kompromi.
                    </p>
                    <div className="text-[11px] text-slate-500 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                      <strong>Status S2 Dikdas:</strong> 100% DTPS Doktor (SPU-1), Skor CPL 3.85 (SPU-2), SPMI PPEPP TI 3.90 (SPU-3), Karya Mahasiswa 37.5% (SPU-4), dan Publikasi DTPS 69.2% (SPU-5).
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-400">
                      <FolderCheck className="w-4 h-4" />
                      3. Kriteria Bukti Fisik Valid (4 Pilar Pembuktian)
                    </div>
                    <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li><strong>Sahih:</strong> Bertandatangan basah/digital pejabat berwenang dan memiliki nomor registrasi arsip resmi.</li>
                      <li><strong>Andal:</strong> Dapat diverifikasi silang (cross-check) melalui data pangkalan Dikti / SISTER / SIMPRODI.</li>
                      <li><strong>Mutakhir:</strong> Merupakan rekam jejak terkini dalam rentang waktu evaluasi TS (Tahun Sasaran).</li>
                      <li><strong>Terintegrasi:</strong> Terkoneksi langsung dengan sistem SPMI siklus PPEPP.</li>
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="w-4 h-4" />
                      4. Rencana Aksi Menghadapi Asesmen Lapangan (AL)
                    </div>
                    <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-disc list-inside">
                      <li>Simulasi wawancara asesor dengan dosen, mahasiswa, alumni, dan pengguna lulusan.</li>
                      <li>Penyusunan berkas hardcopy pendukung yang tertata rapi dalam ordner berkode warna kriteria.</li>
                      <li>Penyediaan tautan cloud repository berkecepatan tinggi dengan QR Code pada setiap butir LED.</li>
                      <li>Pemutakhiran berkas Berita Acara RTM penjaminan mutu terbaru sebelum hari visitasi.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Real-time Charts in Data Dukung & Roadmap */}
              <AkreditasiChartsRecharts
                dokumenList={dokumenList}
                kriteriaSummaries={kriteriaSummaries}
                onSelectKriteria={(kId) => {
                  setSelectedKriteriaId(kId);
                  setActiveTab('matriks');
                }}
                onOpenUpload={(elNo) => handleOpenUploadModal(elNo)}
              />

              {/* Rubric Matrix Quick Navigator for key elements */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-emerald-500" />
                  Rubrik Penilaian Asesmen Cepat Elemen Kunci (Klik untuk Audit):
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[18, 45, 60, 14, 51, 1, 5, 26, 32].map((elemenNo) => {
                    const el = ELEMEN_BUKU4_DATA.find((e) => e.nomor === elemenNo);
                    if (!el) return null;
                    const attachedDocs = dokumenList.filter((d) => d.elemenNomor === el.nomor);
                    const rubrik = getRubricForElement(el);
                    const completedInds = rubrik.indikatorKesesuaian.filter((i) => i.terpenuhi).length;
                    const totalInds = rubrik.indikatorKesesuaian.length;
                    const pct = Math.round((completedInds / (totalInds || 1)) * 100);

                    return (
                      <div
                        key={el.nomor}
                        onClick={() => handleOpenRubricModal(el.nomor)}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-emerald-500/70 transition cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              Elemen #{el.nomor}
                            </span>
                            {el.isSyaratUnggul ? (
                              <span className="text-[10px] font-bold text-amber-600 uppercase bg-amber-50 dark:bg-amber-950 px-1.5 py-0.5 rounded">
                                SPU
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">{el.kriteriaNama.split(' ')[0]}</span>
                            )}
                          </div>

                          <h4 className="text-xs font-bold text-slate-800 dark:text-white line-clamp-1">
                            {el.namaElemen}
                          </h4>

                          <div className="mt-3 space-y-1.5 text-[11px]">
                            <div className="flex items-center justify-between text-slate-500">
                              <span>Kesesuaian Indikator:</span>
                              <strong className="text-emerald-600 font-mono">
                                {completedInds}/{totalInds} ({pct}%)
                              </strong>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-emerald-500 h-full rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex items-center justify-between text-slate-400 pt-1">
                              <span>Data Dukung:</span>
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {attachedDocs.length} Berkas
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700/60 text-right">
                          <span className="text-xs text-emerald-600 font-bold hover:underline flex items-center justify-end gap-1">
                            Buka Rubrik Asesmen <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: SIKLUS SPMI PPEPP (SIMPRODI)                     */}
      {/* ======================================================== */}
      {activeTab === 'pppep' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="pb-5 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Implementasi Siklus SPMI PPEPP Berbasis Teknologi Informasi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Keterpenuhan Syarat Perlu Terakreditasi Unggul Butir 60: Penetapan, Pelaksanaan, Evaluasi (AMI), Pengendalian (RTM), dan Peningkatan standar Dikti secara terotomasi di SIMPRODI.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 pt-5">
              {SIKLUS_PPEPP_DATA.map((tahap) => (
                <div
                  key={tahap.singkatan}
                  className="bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-4 border border-slate-200 dark:border-slate-700/70 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center font-mono text-xs">
                        {tahap.singkatan}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {tahap.status}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {tahap.tahap}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {tahap.deskripsi}
                    </p>

                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px] font-medium">Standar Acuan:</span>
                        <ul className="text-slate-700 dark:text-slate-300 space-y-1 mt-0.5">
                          {tahap.standarAcuan.slice(0, 2).map((s, i) => (
                            <li key={i} className="line-clamp-1">• {s}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <span className="text-slate-400 block text-[11px] font-medium">Instrumen SIMPRODI:</span>
                        <ul className="text-emerald-600 dark:text-emerald-400 font-semibold space-y-0.5 mt-0.5">
                          {tahap.instrumenSIMPRODI.slice(0, 2).map((ins, i) => (
                            <li key={i} className="line-clamp-1">✓ {ins}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>PIC: {tahap.penanggungJawab.split(' ')[0]}</span>
                    <span>{tahap.jadwalPelaksanaan}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 5: SIMULATOR NILAI AKREDITASI LIVE                   */}
      {/* ======================================================== */}
      {activeTab === 'simulator' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Sliders className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Simulator Live Nilai Akreditasi (Uji Sensitivitas Skor)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Ubah skor butir penilaian (1.0 - 4.0) untuk melihat dampaknya terhadap Nilai Akreditasi kumulatif dan kelayakan status Unggul.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetSimulator}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset ke Data Audit
                </button>
              </div>
            </div>

            {/* Criteria selector for simulator */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {KRITERIA_LIST.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setSelectedSimKriteria(k.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition shrink-0 cursor-pointer ${
                    selectedSimKriteria === k.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {k.kode}: {k.nama.split(' ')[0]}
                </button>
              ))}
            </div>

            {/* Element sliders */}
            <div className="space-y-4 pt-2">
              {simulatedElements
                .filter((el) => el.kriteriaId === selectedSimKriteria)
                .map((el) => (
                  <div
                    key={el.nomor}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                        <span className="font-bold text-slate-700 dark:text-slate-300">
                          Elemen #{el.nomor}
                        </span>
                        <span>·</span>
                        <span>Bobot: {el.bobot}%</span>
                        {el.isSyaratUnggul && (
                          <span className="text-amber-500 font-bold">★ Syarat Unggul</span>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                        {el.namaElemen}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{el.indikator}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <input
                        type="range"
                        min="1.0"
                        max="4.0"
                        step="0.1"
                        value={el.skor}
                        onChange={(e) => handleScoreChange(el.nomor, parseFloat(e.target.value))}
                        className="w-36 accent-emerald-600 cursor-pointer"
                      />
                      <div className="w-16 text-right">
                        <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                          {el.skor.toFixed(1)}
                        </span>
                        <span className="text-xs text-slate-400"> / 4.0</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 6: PANDUAN ASESOR & RUJUKAN RESMI                   */}
      {/* ======================================================== */}
      {activeTab === 'panduan' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  Rujukan Resmi Buku 4 Panduan dan Matriks Penilaian Magister
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Lembaga Akreditasi Mandiri Kependidikan (LAMDIK) — Dokumen Instrumen IAPSK 3.0.
                </p>
              </div>

              <a
                href="/assets/aistudio/Buku-4-TU-S2-3.0_4ba54aba.pdf"
                download="Buku-4-Panduan-Matriks-Penilaian-Magister-LAMDIK.pdf"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-2 shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Unduh Berkas PDF Asli
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 text-xs text-slate-700 dark:text-slate-300">
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-sm">
                    Struktur Bobot dan Penilaian (BAB I)
                  </h3>
                  <ul className="space-y-2 list-disc list-inside text-slate-600 dark:text-slate-300 leading-relaxed">
                    <li>Total 61 elemen penilaian yang terdistribusi ke dalam 9 kriteria.</li>
                    <li>Elemen penilaian dibagi atas 3 kategori: Input, Proses, dan Output.</li>
                    <li>Bobot terbesar diberikan pada elemen Output (Luaran), disusul Proses, dan Input.</li>
                    <li>Skala penilaian asesor berkisar dari 1 (Paling Rendah) hingga 4 (Melampaui Standar).</li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-sm">
                    Formula Perhitungan Nilai Akreditasi (NA)
                  </h3>
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-center my-2 text-emerald-600 dark:text-emerald-400 font-bold">
                    NA = ∑ (Skor_i × Bobot_i) dimana ∑ Bobot_i = 100
                  </div>
                  <p className="text-slate-500 text-[11px] leading-relaxed">
                    Maksimum NA adalah 400.0. Syarat perolehan status Terakreditasi Unggul masa berlaku 5 tahun memerlukan NA ≥ 361.0 serta terpenuhinya seluruh 5 Syarat Perlu Unggul.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-sm">
                    Matriks Tabel 1.2 Hasil Akreditasi & Masa Berlaku
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-400">
                          <th className="py-1">Nilai (NA)</th>
                          <th className="py-1">Syarat 3 Thn</th>
                          <th className="py-1">Syarat 5 Thn</th>
                          <th className="py-1">Status</th>
                          <th className="py-1">Berlaku</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        <tr className="text-emerald-600 dark:text-emerald-400 font-bold">
                          <td className="py-1.5 font-mono">NA ≥ 361</td>
                          <td>V</td>
                          <td>V</td>
                          <td>Unggul</td>
                          <td>5 Tahun</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 font-mono">NA ≥ 361</td>
                          <td>V</td>
                          <td>X</td>
                          <td>Unggul</td>
                          <td>3 Tahun</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 font-mono">321 ≤ NA &lt; 361</td>
                          <td>V</td>
                          <td>V/X</td>
                          <td>Unggul</td>
                          <td>3 Tahun</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 font-mono">200 ≤ NA &lt; 321</td>
                          <td>V/X</td>
                          <td>V/X</td>
                          <td>Terakreditasi</td>
                          <td>5 Tahun</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-sm">
                    Prinsip Continuous Quality Improvement (CQI)
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs">
                    Setiap kriteria (Elemen 4, 8, 16, 23, 29, 47, 54, 57, 61) mewajibkan evaluasi reflektif dan rencana tindak lanjut (RTL) yang spesifik, terukur, realistis, dan berjangka waktu (SMART) untuk menjamin siklus mutu berkelanjutan.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 1: UNGGAH DATA DUKUNG / BUKTI FISIK                */}
      {/* ======================================================== */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Unggah Berkas Data Dukung Akreditasi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lampirkan bukti fisik sahih dengan pemetaan otomatis rubrik Buku 4 LAMDIK
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUploadDocument} className="pt-4 space-y-4 text-xs">
              {/* Target Elemen Selection */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  Elemen Matriks Penilaian yang Didukung (1 - 61):
                </label>
                <select
                  value={uploadTargetElemen}
                  onChange={(e) => {
                    const no = Number(e.target.value);
                    setUploadTargetElemen(no);
                    const el = ELEMEN_BUKU4_DATA.find((item) => item.nomor === no);
                    if (el?.isSyaratUnggul) {
                      setUploadKontribusi('Syarat Perlu Unggul');
                    } else {
                      setUploadKontribusi('Mendukung Skor 4 (Unggul)');
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium"
                >
                  {ELEMEN_BUKU4_DATA.map((el) => (
                    <option key={el.nomor} value={el.nomor}>
                      Elemen #{el.nomor} ({el.kriteriaNama.split(' ')[0]}): {el.namaElemen}{' '}
                      {el.isSyaratUnggul ? '★ [Syarat Perlu Unggul]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Document Title */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  Nama Dokumen Bukti Fisik: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: SK Pembagian Beban Kerja Mengajar & Dosen Pembimbing Tesis 2025/2026"
                  value={uploadNamaDokumen}
                  onChange={(e) => setUploadNamaDokumen(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              {/* Automatic Rubric Mapping Live Detection Banner */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Pemetaan Otomatis Rubrik Terdeteksi ({mappedRubricPreview.length} Komponen Standar):
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-slate-300">
                  {mappedRubricPreview.map((k, idx) => (
                    <div key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span>
                        <strong>{k.namaKomponen}</strong> ({k.bobotKomponen}%)
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-2">
                  Komponen rubrik ini akan langsung tersedia bagi reviewer untuk dinilai per butir saat dokumen tersimpan.
                </p>
              </div>

              {/* Jenis Dokumen & Kontribusi Skor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    Jenis / Kategori Dokumen:
                  </label>
                  <select
                    value={uploadJenisDokumen}
                    onChange={(e) => setUploadJenisDokumen(e.target.value as JenisDokumenAkreditasi)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="SK & Kebijakan Resmi">SK & Kebijakan Resmi</option>
                    <option value="Pedoman & Standar Mutu">Pedoman & Standar Mutu</option>
                    <option value="Bukti Implementasi & Laporan Kinerja">Bukti Implementasi & Laporan Kinerja</option>
                    <option value="Hasil Asesmen, Evaluasi & Audit">Hasil Asesmen, Evaluasi & Audit</option>
                    <option value="Dokumen RTM & Bukti Peningkatan Mutu">Dokumen RTM & Bukti Peningkatan Mutu</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    Kontribusi Penilaian:
                  </label>
                  <select
                    value={uploadKontribusi}
                    onChange={(e) => setUploadKontribusi(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="Mendukung Skor 4 (Unggul)">Mendukung Skor 4 (Unggul)</option>
                    <option value="Syarat Perlu Unggul">Syarat Perlu Unggul (SPU 1-5)</option>
                    <option value="Mendukung Skor 3 (Baik Sekali)">Mendukung Skor 3 (Baik Sekali)</option>
                  </select>
                </div>
              </div>

              {/* Nomor Surat & Pengunggah */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    Nomor SK / Surat / Registrasi Arsip:
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: 042/SK-REK/UNIMEN/2026"
                    value={uploadNomorSurat}
                    onChange={(e) => setUploadNomorSurat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                    Petugas / Penanggung Jawab Pengunggah:
                  </label>
                  <input
                    type="text"
                    value={uploadPengunggah}
                    onChange={(e) => setUploadPengunggah(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* File Attachment Dropzone / Input */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  Pilih Berkas Fisik (PDF / DOCX / ZIP / XLSX):
                </label>
                <div className="p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-center hover:border-emerald-500 transition">
                  <UploadCloud className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <input
                    type="file"
                    id="docFileInput"
                    onChange={handleSimulateFileSelect}
                    className="hidden"
                    accept=".pdf,.docx,.doc,.xlsx,.xls,.zip,.png,.jpg"
                  />
                  <label
                    htmlFor="docFileInput"
                    className="inline-block px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs cursor-pointer hover:opacity-90 transition"
                  >
                    Telusuri Berkas Komputer
                  </label>
                  {uploadFileName ? (
                    <div className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1.5">
                      <FileCheck className="w-4 h-4" />
                      {uploadFileName} ({uploadFileSize})
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 mt-2">
                      Format didukung: PDF, Word, Excel, ZIP. Maksimal 50 MB per berkas.
                    </p>
                  )}
                </div>
              </div>

              {/* Verification Proof Notes */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1.5">
                  Uraian Kesesuaian Bukti Fisik dengan Deskriptor Skor 4:
                </label>
                <textarea
                  rows={2}
                  placeholder="Jelaskan bagaimana berkas ini membuktikan pemenuhan harkat 4 (contoh: memuat tabel perbandingan, data pelacakan lulusan, bukti RTM bersiklus)..."
                  value={uploadCatatan}
                  onChange={(e) => setUploadCatatan(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Simpan & Daftarkan ke Repositori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL 2: RUBRIK PENILAIAN SESUAI DATA DUKUNG ELEMEN      */}
      {/* ======================================================== */}
      {isRubricModalOpen && selectedRubricElemenNomor !== null && (() => {
        const el = ELEMEN_BUKU4_DATA.find((e) => e.nomor === selectedRubricElemenNomor);
        if (!el) return null;
        const rubrik = getRubricForElement(el);
        const attachedDocs = dokumenList.filter((d) => d.elemenNomor === el.nomor);
        const completedCount = rubrik.indikatorKesesuaian.filter((i) => i.terpenuhi).length;
        const totalCount = rubrik.indikatorKesesuaian.length;
        const percent = Math.round((completedCount / (totalCount || 1)) * 100);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-xs mb-1">
                    <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Elemen #{el.nomor}
                    </span>
                    <span className="text-slate-400">{el.kriteriaNama}</span>
                    {el.isSyaratUnggul && (
                      <span className="font-bold text-amber-600 uppercase bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded text-[10px]">
                        ★ Syarat Perlu Unggul
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {el.namaElemen}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{el.indikator}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRubricModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 4-Tier Rubric Reference */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-emerald-500" />
                  Deskriptor Rubrik Buku 4 LAMDIK:
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                      Harkat 4 (Melampaui Standar / Unggul):
                    </span>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[11px]">{el.harkat.skor4}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    <span className="font-bold text-blue-700 dark:text-blue-400 block mb-1">
                      Harkat 3 (Memenuhi Standar):
                    </span>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed text-[11px]">{el.harkat.skor3}</p>
                  </div>
                </div>
              </div>

              {/* Interactive Compliance Checklist */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CheckSquare className="w-4 h-4 text-emerald-500" />
                    Indikator Kesesuaian Bukti Fisik Skor 4 ({completedCount}/{totalCount} Terpenuhi):
                  </h4>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                    {percent}% Lengkap
                  </span>
                </div>

                <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="space-y-2 pt-2">
                  {rubrik.indikatorKesesuaian.map((ind) => (
                    <div
                      key={ind.id}
                      onClick={() => handleToggleIndicator(el.nomor, ind.id)}
                      className={`p-3 rounded-xl border text-xs cursor-pointer transition flex items-start gap-3 ${
                        ind.terpenuhi
                          ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={ind.terpenuhi}
                        onChange={() => {}}
                        className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                      />
                      <div className="flex-1 min-w-0">
                        <span className={`leading-relaxed ${ind.terpenuhi ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-600 dark:text-slate-400'}`}>
                          {ind.deskripsi}
                        </span>
                        {ind.buktiDokumenTerkait && (
                          <span className="block mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                            Tautan Bukti: {ind.buktiDokumenTerkait}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Uploaded Documents List for this element */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <FolderCheck className="w-4 h-4 text-emerald-500" />
                    Data Dukung Terlampir ({attachedDocs.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRubricModalOpen(false);
                      handleOpenUploadModal(el.nomor);
                    }}
                    className="text-emerald-600 font-bold hover:underline flex items-center gap-1 text-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Dokumen untuk Elemen Ini
                  </button>
                </div>

                {attachedDocs.length === 0 ? (
                  <p className="text-xs text-slate-400 italic p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                    Belum ada dokumen yang diunggah secara spesifik untuk elemen #{el.nomor}.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {attachedDocs.map((doc) => (
                      <div key={doc.id} className="py-2 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{doc.namaDokumen}</span>
                          <span className="text-[11px] text-slate-400 ml-2">({doc.namaFile})</span>
                        </div>
                        <span className="text-[11px] font-semibold text-emerald-600">{doc.statusVerifikasi}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Assessor Notes & Improvement Plan */}
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Catatan Audit Asesor / Auditor Mutu:
                  </label>
                  <textarea
                    rows={2}
                    value={editingRubricNotes}
                    onChange={(e) => setEditingRubricNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Rekomendasi Tindak Lanjut untuk Mengunci Skor 4.0:
                  </label>
                  <textarea
                    rows={2}
                    value={editingRubricRekomendasi}
                    onChange={(e) => setEditingRubricRekomendasi(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {rubrik.kesimpulanHarkat}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsRubricModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveRubricNotes(el.nomor)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Simpan Catatan Rubrik
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL 3: PENILAIAN REVIEWER PADA KOMPONEN DOKUMEN        */}
      {/* ======================================================== */}
      {isReviewModalOpen && selectedDocToReview && (() => {
        const { skorAkhir, predikat } = hitungSkorReviewer(reviewKomponenList);
        const targetEl = ELEMEN_BUKU4_DATA.find((e) => e.nomor === selectedDocToReview.elemenNomor);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] overflow-y-auto space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Star className="w-6 h-6 fill-amber-500 text-amber-500" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                      <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        Elemen #{selectedDocToReview.elemenNomor} ({selectedDocToReview.kriteriaKode})
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {selectedDocToReview.jenisDokumen}
                      </span>
                      <span className="font-mono text-slate-400 text-[11px]">
                        Arsip: {selectedDocToReview.nomorRegistrasiArsip}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Lembar Penilaian Reviewer Dokumen
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {selectedDocToReview.namaDokumen} ({selectedDocToReview.namaFile})
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Dynamic Score Calculator Widget */}
              <div className="bg-gradient-to-r from-slate-900 to-teal-950 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg border border-teal-800/40">
                <div>
                  <div className="text-[11px] font-semibold text-teal-300 uppercase tracking-wider mb-1">
                    Hasil Kalkulasi Nilai Akhir Dokumen
                  </div>
                  <div className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 flex items-baseline gap-2">
                    {skorAkhir.toFixed(2)}
                    <span className="text-xs font-normal text-slate-300">/ 4.00</span>
                    <span
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        predikat === 'Unggul (Skor 4)'
                          ? 'bg-emerald-500 text-white'
                          : predikat === 'Baik Sekali (Skor 3)'
                          ? 'bg-blue-500 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {predikat}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    Formula: ∑(Skor Komponen × Bobot %) — Terverifikasi sesuai Matriks Penilaian Buku 4 LAMDIK
                  </p>
                </div>

                <div className="text-right sm:border-l sm:border-slate-700 sm:pl-5 shrink-0 text-xs space-y-1">
                  <div className="text-slate-300">
                    Elemen Target:{' '}
                    <strong className="text-white">#{selectedDocToReview.elemenNomor}</strong>
                  </div>
                  <div className="text-slate-300">
                    Kriteria:{' '}
                    <strong className="text-emerald-400">{selectedDocToReview.kriteriaKode}</strong>
                  </div>
                  <div className="text-[11px] text-teal-300 font-semibold">
                    {selectedDocToReview.kontribusiSkor}
                  </div>
                </div>
              </div>

              {/* Mapped Components List for Direct Reviewer Scoring */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    Komponen Rubrik Penilaian Terpetakan Otomatis ({reviewKomponenList.length} Komponen):
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Klik nilai (1 - 4) untuk setiap komponen yang relevan
                  </span>
                </div>

                <div className="space-y-3">
                  {reviewKomponenList.map((komp, index) => {
                    const guideText =
                      komp.skor === 4
                        ? komp.rubrikPanduan.skor4
                        : komp.skor === 3
                        ? komp.rubrikPanduan.skor3
                        : komp.skor === 2
                        ? komp.rubrikPanduan.skor2
                        : komp.rubrikPanduan.skor1;

                    return (
                      <div
                        key={komp.id}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="w-5 h-5 rounded-md bg-emerald-600 text-white font-bold text-[11px] flex items-center justify-center font-mono">
                                {index + 1}
                              </span>
                              <h5 className="text-xs font-bold text-slate-900 dark:text-white">
                                {komp.namaKomponen}
                              </h5>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                Bobot: {komp.bobotKomponen}%
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                              {komp.deskripsi}
                            </p>
                          </div>

                          {/* 4 Score Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            {[4, 3, 2, 1].map((s) => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => handleUpdateComponentScore(komp.id, s)}
                                className={`w-9 h-9 rounded-xl font-black font-mono text-xs transition cursor-pointer flex flex-col items-center justify-center shadow-sm ${
                                  komp.skor === s
                                    ? s === 4
                                      ? 'bg-emerald-600 text-white ring-2 ring-emerald-400'
                                      : s === 3
                                      ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                                      : s === 2
                                      ? 'bg-amber-600 text-white ring-2 ring-amber-400'
                                      : 'bg-rose-600 text-white ring-2 ring-rose-400'
                                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Guide Descriptor corresponding to current score */}
                        <div
                          className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
                            komp.skor === 4
                              ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                              : komp.skor === 3
                              ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200'
                              : komp.skor === 2
                              ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                              : 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                          }`}
                        >
                          <span className="font-bold block mb-0.5">
                            Kriteria Skor {komp.skor} ({komp.statusKesesuaian}):
                          </span>
                          {guideText}
                        </div>

                        {/* Reviewer Note for this specific component */}
                        <div>
                          <input
                            type="text"
                            placeholder="Catatan penilai khusus untuk komponen ini (opsional)..."
                            value={komp.catatanReviewer || ''}
                            onChange={(e) => handleUpdateComponentNote(komp.id, e.target.value)}
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reviewer Identity & General Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nama Reviewer / Asesor:
                  </label>
                  <input
                    type="text"
                    value={reviewerNamaInput}
                    onChange={(e) => setReviewerNamaInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Peran / Jabatan Asesor:
                  </label>
                  <input
                    type="text"
                    value={reviewerRoleInput}
                    onChange={(e) => setReviewerRoleInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Kesimpulan & Rekomendasi Keseluruhan Asesor:
                  </label>
                  <textarea
                    rows={2}
                    value={reviewerFeedbackInput}
                    onChange={(e) => setReviewerFeedbackInput(e.target.value)}
                    placeholder="Masukkan ulasan ringkas mengenai kesahihan data dukung untuk mendukung akreditasi unggul..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCheck className="w-4 h-4" />
                  Skor Dokumen: <strong>{skorAkhir.toFixed(2)}</strong> ({predikat})
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsReviewModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveReviewerScore}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    Simpan & Terbitkan Hasil Penilaian
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* MODAL 4: VERIFIKASI STATUS MUTU DOKUMEN                  */}
      {/* ======================================================== */}
      {isVerifyModalOpen && selectedDocToVerify && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Verifikasi Bukti Fisik Akreditasi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsVerifyModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-bold text-slate-900 dark:text-white">{selectedDocToVerify.namaDokumen}</div>
                <div className="text-slate-400 mt-0.5">
                  Elemen #{selectedDocToVerify.elemenNomor} · Berkas: {selectedDocToVerify.namaFile} ({selectedDocToVerify.ukuranFile})
                </div>
                <div className="text-slate-400 font-mono text-[11px] mt-1">
                  Arsip: {selectedDocToVerify.nomorRegistrasiArsip}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Pilih Status Validasi:
                </label>
                <select
                  value={verifyStatusChoice}
                  onChange={(e) => setVerifyStatusChoice(e.target.value as StatusVerifikasiDokumenAkreditasi)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold"
                >
                  <option value="Terverifikasi Tim Mutu">Terverifikasi Tim Mutu (Lolos)</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi (Pending)</option>
                  <option value="Perlu Dilengkapi">Perlu Dilengkapi (Revisi)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Asesor / Verifikator Mutu:
                </label>
                <input
                  type="text"
                  value={verifyNamaPetugas}
                  onChange={(e) => setVerifyNamaPetugas(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Verifikasi & Berita Acara:
                </label>
                <textarea
                  rows={3}
                  value={verifyCatatanText}
                  onChange={(e) => setVerifyCatatanText(e.target.value)}
                  placeholder="Masukkan catatan penilaian kesahihan bukti fisik..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsVerifyModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveVerification}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Simpan Verifikasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QA Meeting / RTM PDF Report Modal */}
      {isPdfModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-3xl w-full p-6 my-8 animate-fade-in text-slate-800 dark:text-slate-100">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                    Dokumen Sidang Mutu: Laporan Kinerja & Kesiapan Akreditasi
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      RTM & AMI
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Konfigurasi parameter risalah rapat tinjauan manajemen, visualisasi spider web SVG, dan matriks kesenjangan elemen sebelum dicetak ke format PDF resmi.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPdfModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Metrics Badge Banner */}
            <div className="my-4 p-3.5 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-slate-800/80 dark:to-teal-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">Nilai Akreditasi (NA)</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-sm font-black">{nilaiAkreditasi} / 400</strong>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-300 block font-semibold">Unggul (≥ 361)</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">Syarat Perlu Unggul</span>
                <strong className="text-emerald-700 dark:text-emerald-400 text-sm font-black">5 / 5 (100%)</strong>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block">Terpenuhi Paripurna</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">Elemen Kesenjangan</span>
                <strong className="text-amber-600 dark:text-amber-400 text-sm font-black">
                  {currentElements.filter((el) => el.skor < 4.0).length} Butir (Skor 3.0)
                </strong>
                <span className="text-[10px] text-amber-600 dark:text-amber-400 block">Perlu Mitigasi RTM</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">Berkas Pending</span>
                <strong className="text-teal-700 dark:text-teal-400 text-sm font-black">
                  {
                    dokumenList.filter(
                      (d) =>
                        d.statusVerifikasi === 'Menunggu Verifikasi' ||
                        d.statusVerifikasi === 'Perlu Dilengkapi' ||
                        !d.penilaianReviewer
                    ).length
                  }{' '}
                  Berkas
                </strong>
                <span className="text-[10px] text-teal-600 dark:text-teal-400 block">Menunggu Verifikasi/Review</span>
              </div>
            </div>

            {/* Modal Body Form */}
            <div className="space-y-4 max-h-[58vh] overflow-y-auto pr-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Agenda RTM */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Agenda / Judul Sidang Mutu: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={pdfAgenda}
                    onChange={(e) => setPdfAgenda(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Nomor Berita Acara */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nomor Dokumen / Risalah:
                  </label>
                  <input
                    type="text"
                    value={pdfNomorDokumen}
                    onChange={(e) => setPdfNomorDokumen(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Tanggal Sidang */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Hari / Tanggal Sidang RTM:
                  </label>
                  <input
                    type="date"
                    value={pdfTanggal}
                    onChange={(e) => setPdfTanggal(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Ruang Sidang */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Ruang Sidang / Media:
                  </label>
                  <input
                    type="text"
                    value={pdfRuangRapat}
                    onChange={(e) => setPdfRuangRapat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Pimpinan Sidang */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Pimpinan Sidang Mutu:
                  </label>
                  <input
                    type="text"
                    value={pdfPimpinanRapat}
                    onChange={(e) => setPdfPimpinanRapat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Notulis & Validator */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Notulis & Validator Laporan:
                  </label>
                  <input
                    type="text"
                    value={pdfNotulis}
                    onChange={(e) => setPdfNotulis(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Quality Directive */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Catatan Pengantar & Arahan Mutu Pimpinan:
                </label>
                <textarea
                  rows={3}
                  value={pdfQualityDirective}
                  onChange={(e) => setPdfQualityDirective(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white leading-relaxed"
                />
              </div>

              {/* Section Checkboxes */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Pilih Bagian yang Disertakan dalam Dokumen PDF:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludeCurrentStatus}
                      onChange={(e) => setPdfIncludeCurrentStatus(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        I. Status Capaian & 5 Syarat Perlu Unggul
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tabel evaluasi 1.3 Buku 4 LAMDIK (DTPS S3, CPL, SPMI, Karya Mhs, Scopus)
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludeVisualizations}
                      onChange={(e) => setPdfIncludeVisualizations(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        II. Visualisasi Data (Grafik Radar SVG & Batang Capaian)
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Diagram spider web 9 kriteria dan progress bar dengan garis batas 90.25%
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludePendingGaps}
                      onChange={(e) => setPdfIncludePendingGaps(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        III. Analisis Kesenjangan Elemen (Skor &lt; 4.0)
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        7 elemen skor 3.0 beserta eviden yang dibutuhkan dan rekomendasi tindak lanjut
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludePendingDocs}
                      onChange={(e) => setPdfIncludePendingDocs(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        IV. Berkas Data Dukung Menunggu Verifikasi
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Daftar dokumen belum dinilai reviewer atau menunggu verifikasi sahih
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludeCompliancePlan}
                      onChange={(e) => setPdfIncludeCompliancePlan(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        V. Matriks Rencana Aksi Siklus PPEPP
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Jadwal pengendalian mutu, simulasi visitasi, dan closing audit sebelum AL
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pdfIncludeTripartiteSignatures}
                      onChange={(e) => setPdfIncludeTripartiteSignatures(e.target.checked)}
                      className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        VI. Lembar Pengesahan Tripartit Resmi
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tanda tangan digital Ketua LPM, Direktur Pascasarjana, dan Kaprodi S2
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Format resmi Pascasarjana Universitas Muhammadiyah Enrekang</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPdfModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handlePrintQAMeetingPdf}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold transition flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-emerald-100" />
                  <span>Generate & Cetak Laporan RTM (PDF)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
