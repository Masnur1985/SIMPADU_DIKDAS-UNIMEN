import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mahasiswa,
  Dosen,
  JalurTesisData,
  BabTesis,
  LogbookTesisEntry,
  DefenseSlot
} from '../../types';
import {
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Award,
  BookOpen,
  FileText,
  FileSignature,
  FileCheck,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Download,
  Printer,
  ChevronRight,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Sparkles,
  Info,
  Layers,
  ArrowRight,
  UserCheck,
  ShieldCheck,
  Edit3,
  Send,
  X,
  Target,
  Compass,
  FileUp,
  CheckSquare,
  Square,
  Share2,
  BookmarkCheck,
  Building2,
  Video,
  Archive
} from 'lucide-react';
import { downloadIcsFile } from '../../utils/calendar';
import { StudentDocumentRepositoryView } from '../repository/StudentDocumentRepositoryView';

interface StudentThesisMilestoneTrackerProps {
  mahasiswaId?: string;
  onNavigateToTab?: (tab: string) => void;
}

interface ChapterProgressItem {
  id: string;
  bab: BabTesis;
  nomor: number;
  judulBab: string;
  deskripsi: string;
  progresPersen: number;
  status: 'Belum Dimulai' | 'Draf Awal' | 'Sedang Bimbingan' | 'Revisi Diperlukan' | 'Disetujui Pembimbing 1' | 'Disetujui Pembimbing 2' | 'Acc Selesai';
  targetKata?: number;
  halamanEstimasi?: number;
  namaDraftFile?: string;
  ukuranFile?: string;
  urlDraftFile?: string;
  versiDraft?: string;
  tanggalUpdateTerakhir?: string;
  parafPembimbing1?: boolean;
  parafPembimbing2?: boolean;
  catatanRevisiTerakhir?: string;
}

interface RevisionChecklistItem {
  id: string;
  babTarget: string;
  dosenNama: string;
  dosenRole: 'Pembimbing 1' | 'Pembimbing 2' | 'Tim Penguji Sempro' | 'Tim Penguji Semhas' | 'Tim Penguji Sidang';
  tanggal: string;
  isiFeedback: string;
  poinRevisi: string;
  kategori: 'Metodologi' | 'Kajian Teori' | 'Instrumen Riset' | 'Turnitin & Sitasi' | 'Pembahasan Hasil' | 'Tata Tulis';
  selesai: boolean;
  tanggalDiselesaikan?: string;
  catatanMahasiswa?: string;
}

export const StudentThesisMilestoneTracker: React.FC<StudentThesisMilestoneTrackerProps> = ({
  mahasiswaId,
  onNavigateToTab
}) => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    tesisList,
    logbookTesisList,
    defenseSlotList,
    updateLogbookTesis,
    tambahLogbookTesis,
    studentDocumentList
  } = useApp();

  // Active student resolution
  const targetId = mahasiswaId || activeUserId;
  const currentMhs: Mahasiswa =
    mahasiswaList.find((m) => m.id === targetId) ||
    mahasiswaList[0];

  const myStudentDocuments = (studentDocumentList || []).filter((d) => d.mahasiswaId === currentMhs.id);

  // Active thesis resolution
  const myTesis: JalurTesisData =
    tesisList.find((t) => t.mahasiswaId === currentMhs.id) || {
      id: `tesis-${currentMhs.id}`,
      mahasiswaId: currentMhs.id,
      judulTesis: 'Pengembangan Modul Pembelajaran Sains Berbasis Inkuiri Terbimbing dan Etnosains Enrekang untuk Meningkatkan Literasi Sains Siswa SD',
      konsentrasi: currentMhs.konsentrasi || 'Pembelajaran IPA SD',
      pembimbing1Id: currentMhs.pembimbing1Id || 'dos-1',
      pembimbing2Id: currentMhs.pembimbing2Id || 'dos-25',
      turnitinSimilarity: 14.2,
      statusTahap: 'Seminar Hasil Lulus / Persiapan Sidang Tesis',
      tahapSempro: {
        status: 'Lulus',
        tanggalSeminar: '2026-06-12',
        skorProposalR2: 88,
        skorPresentasiR6: 90,
        skorSikapR8: 92,
        nilaiAkhirSempro: 89.4,
        suratPersetujuanEtik: true,
        catatanRevisi: 'Pertajam instrumen diagnostik etnosains pada materi perubahan wujud benda.',
      },
      tahapSemhas: {
        status: 'Lulus',
        tanggalSeminar: '2026-08-25',
        skorSubstansiR6: 92,
        skorNaskahR7: 90,
        skorSikapR8: 94,
        nilaiAkhirSemhas: 91.6,
        ujiKemiripanTurnitinPersen: 14.2,
        drafArtikelJurnalSiap: true,
        catatanRevisi: 'Sempurnakan pembahasan efektivitas N-Gain uji coba lapangan kelompok luas.',
      },
      tahapUjianTutup: {
        status: 'Terjadwal',
        tanggalUjian: '2026-10-24',
        skorPelaksanaanRiset: 93,
        skorNaskahTesis: 92,
        skorUjianTesis: 91,
        nilaiAkhirTesis: 92.1,
        hurufMutu: 'A',
        nomorSkKelulusan: 'SK-YUDISIUM/084/UNIMEN-PASCA/2026',
        catatanTimPenguji: 'Siap diujikan pada Sidang Tesis Capstone Magister.',
      },
      statusVerifikasiKaprodi: true,
      statusValidasiDirektur: true,
    };

  // Dosen Pembimbing resolution
  const pembimbing1 = dosenList.find((d) => d.id === myTesis.pembimbing1Id) || dosenList[0];
  const pembimbing2 = dosenList.find((d) => d.id === myTesis.pembimbing2Id) || dosenList[7] || dosenList[1];

  // Associated defense slot from Kaprodi scheduling module
  const myDefenseSlot: DefenseSlot | undefined = (defenseSlotList || []).find(
    (s) => s.mahasiswaId === currentMhs.id
  );

  // Examiner name lookups
  const defenseKetuaNama = myDefenseSlot?.pembimbing1Id
    ? dosenList.find((d) => d.id === myDefenseSlot.pembimbing1Id)?.nama || pembimbing1.nama
    : pembimbing1.nama;
  const defenseSekretarisNama = myDefenseSlot?.pembimbing2Id
    ? dosenList.find((d) => d.id === myDefenseSlot.pembimbing2Id)?.nama || pembimbing2.nama
    : pembimbing2.nama;
  const defensePenguji1Nama = myDefenseSlot?.penguji1Id
    ? dosenList.find((d) => d.id === myDefenseSlot.penguji1Id)?.nama || 'Prof. Dr. Andi Ibrahim, M.Pd.'
    : 'Prof. Dr. Andi Ibrahim, M.Pd.';
  const defensePenguji2Nama = myDefenseSlot?.penguji2Id
    ? dosenList.find((d) => d.id === myDefenseSlot.penguji2Id)?.nama || 'Dr. Hj. Nurfadilah, M.Pd.'
    : 'Dr. Hj. Nurfadilah, M.Pd.';

  // Associated logbooks
  const myLogbooks = (logbookTesisList || []).filter((l) => l.mahasiswaId === currentMhs.id);

  // Active tracker tab
  const [trackerTab, setTrackerTab] = useState<'overview' | 'chapters' | 'seminars' | 'feedbacks' | 'repository'>('overview');

  // Chapter filter state
  const [chapterFilter, setChapterFilter] = useState<'all' | 'completed' | 'in-progress' | 'revision'>('all');

  // Feedback filter state
  const [feedbackFilter, setFeedbackFilter] = useState<'all' | 'pembimbing1' | 'pembimbing2' | 'penguji' | 'pending'>('all');

  // Interactive Chapter Progress Edit Modal State
  const [editingChapter, setEditingChapter] = useState<ChapterProgressItem | null>(null);
  const [editProgresPersen, setEditProgresPersen] = useState<number>(0);
  const [editStatus, setEditStatus] = useState<ChapterProgressItem['status']>('Sedang Bimbingan');
  const [editDraftName, setEditDraftName] = useState<string>('');
  const [editDraftVersion, setEditDraftVersion] = useState<string>('v1.0');
  const [editCatatan, setEditCatatan] = useState<string>('');
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Local state for interactive revisions checklist
  const [revisionList, setRevisionList] = useState<RevisionChecklistItem[]>([
    {
      id: 'rev-1',
      babTarget: 'Bab I: Pendahuluan & Latar Belakang',
      dosenNama: pembimbing1.nama + ', ' + pembimbing1.gelar,
      dosenRole: 'Pembimbing 1',
      tanggal: '2026-03-12',
      isiFeedback: 'Latar belakang masalah sudah berbasis data riil lapangan. Novelty etnosains Bambapuang sudah terlihat.',
      poinRevisi: 'Perbaiki konsistensi istilah etnosains dan tambahkan 3 rujukan jurnal Scopus/Sinta 2 terkait literasi sains.',
      kategori: 'Kajian Teori',
      selesai: true,
      tanggalDiselesaikan: '2026-03-18',
      catatanMahasiswa: 'Sudah ditambahkan 3 artikel Scopus Q2 (Jurnal Pendidikan IPA) dan istilah etnosains diseragamkan.'
    },
    {
      id: 'rev-2',
      babTarget: 'Bab II: Kajian Pustaka & Kerangka Teori',
      dosenNama: pembimbing2.nama + ', ' + pembimbing2.gelar,
      dosenRole: 'Pembimbing 2',
      tanggal: '2026-04-05',
      isiFeedback: 'Kerangka berpikir sudah runtut dan logis.',
      poinRevisi: 'Tambahkan tabel matriks penelitian relevan terdahulu agar posisi kebaruan (novelty) terlihat kontras.',
      kategori: 'Kajian Teori',
      selesai: true,
      tanggalDiselesaikan: '2026-04-12',
      catatanMahasiswa: 'Tabel matriks 8 penelitian relevan telah disematkan pada subbab 2.4.'
    },
    {
      id: 'rev-3',
      babTarget: 'Bab III: Metodologi Penelitian & Instrumen',
      dosenNama: 'Tim Penguji Seminar Proposal (MKPKP013218)',
      dosenRole: 'Tim Penguji Sempro',
      tanggal: '2026-06-12',
      isiFeedback: 'Rancangan ADDIE sangat sistematis. Lembar validasi instrumen perlu uji keterbacaan.',
      poinRevisi: 'Lakukan uji coba keterbacaan soal tes literasi sains pada kelompok kecil (12 siswa) sebelum pengujian luas.',
      kategori: 'Instrumen Riset',
      selesai: true,
      tanggalDiselesaikan: '2026-06-25',
      catatanMahasiswa: 'Uji keterbacaan tuntas di SDN 1 Enrekang dengan reliabilitas Alpha Cronbach 0.86.'
    },
    {
      id: 'rev-4',
      babTarget: 'Bab IV: Hasil Penelitian & Pembahasan',
      dosenNama: pembimbing1.nama + ', ' + pembimbing1.gelar,
      dosenRole: 'Pembimbing 1',
      tanggal: '2026-07-24',
      isiFeedback: 'Data hasil uji coba dan perhitungan N-Gain sudah akurat (0.72 - Tinggi). Dialog kritis pembahasan perlu diperdalam.',
      poinRevisi: 'Tulis ulang paragraf pembahasan halaman 114-120 dengan memasukkan ulasan mendalam mengapa pendekatan etnosains efektif meningkatkan rasa ingin tahu siswa menurut teori konstruktivisme.',
      kategori: 'Pembahasan Hasil',
      selesai: true,
      tanggalDiselesaikan: '2026-08-10',
      catatanMahasiswa: 'Paragraf pembahasan diperluas dengan mensintesis teori Vygotsky dan 4 artikel etnosains internasional.'
    },
    {
      id: 'rev-5',
      babTarget: 'Bab IV: Hasil Penelitian & Pembahasan',
      dosenNama: 'Tim Penguji Seminar Hasil & Diseminasi (MKPKP014220)',
      dosenRole: 'Tim Penguji Semhas',
      tanggal: '2026-08-25',
      isiFeedback: 'Substansi riset memuaskan (Skor 91.6). Turnitin lolos 14.2%.',
      poinRevisi: 'Sempurnakan pembahasan komparatif N-Gain antar kelas perlakuan dan siapkan lampiran surat izin penelitian dinas.',
      kategori: 'Pembahasan Hasil',
      selesai: true,
      tanggalDiselesaikan: '2026-09-02',
      catatanMahasiswa: 'Tabel komparasi N-Gain kelompok kontrol vs eksperimen ditambahkan pada lampiran 14.'
    },
    {
      id: 'rev-6',
      babTarget: 'Naskah Lengkap Tesis (Bab I - V)',
      dosenNama: pembimbing1.nama + ', ' + pembimbing1.gelar,
      dosenRole: 'Pembimbing 1',
      tanggal: '2026-10-10',
      isiFeedback: 'Kesiapan naskah 95% menjelang Sidang Ujian Tutup Capstone.',
      poinRevisi: 'Cek kesesuaian format daftar pustaka APA Style edisi ke-7 dan pastikan nomor halaman angka romawi dan arab konsisten.',
      kategori: 'Tata Tulis',
      selesai: false,
      catatanMahasiswa: 'Sedang memeriksa ulang 65 rujukan di Mendeley agar format APA 7th 100% konsisten.'
    }
  ]);

  // Dynamic Chapter Progress items
  const [chapters, setChapters] = useState<ChapterProgressItem[]>([
    {
      id: 'bab-1',
      bab: 'Bab I: Pendahuluan & Latar Belakang',
      nomor: 1,
      judulBab: 'Pendahuluan & Latar Belakang Masalah',
      deskripsi: 'Latar belakang empiris etnosains Enrekang, identifikasi & batasan masalah, rumusan masalah, serta tujuan dan spesifikasi produk modul.',
      progresPersen: 100,
      status: 'Acc Selesai',
      targetKata: 4500,
      halamanEstimasi: 18,
      namaDraftFile: 'Draft_Bab_1_Pendahuluan_AhmadFaisal_Final.docx',
      ukuranFile: '1.4 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/bab1-ahmad-faisal-final.docx',
      versiDraft: 'v2.0-ACC',
      tanggalUpdateTerakhir: '2026-03-18',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Tuntas dan telah disetujui untuk maju seminar proposal.'
    },
    {
      id: 'bab-2',
      bab: 'Bab II: Kajian Pustaka & Kerangka Teori',
      nomor: 2,
      judulBab: 'Kajian Pustaka & Kerangka Berpikir',
      deskripsi: 'Kajian teori inkuiri terbimbing, indikator literasi sains, tinjauan etnosains lokal Gunung Bambapuang, matriks riset terdahulu, dan bagan alur kerangka berpikir.',
      progresPersen: 100,
      status: 'Acc Selesai',
      targetKata: 7500,
      halamanEstimasi: 32,
      namaDraftFile: 'Draft_Bab_2_KajianTeori_AhmadFaisal_Final.docx',
      ukuranFile: '2.8 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/bab2-kajian-teori-ahmad-final.docx',
      versiDraft: 'v2.1-ACC',
      tanggalUpdateTerakhir: '2026-04-12',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Matriks 8 penelitian relevan dan bagan alur sudah disetujui kedua pembimbing.'
    },
    {
      id: 'bab-3',
      bab: 'Bab III: Metodologi Penelitian & Instrumen',
      nomor: 3,
      judulBab: 'Metodologi Penelitian & Prosedur Riset',
      deskripsi: 'Model pengembangan ADDIE, subjek uji coba terbatas dan luas di Enrekang, instrumen lembar validasi pakar, tes literasi sains HOTS, dan formula analisis N-Gain.',
      progresPersen: 100,
      status: 'Acc Selesai',
      targetKata: 5000,
      halamanEstimasi: 24,
      namaDraftFile: 'Draft_Bab_3_Metodologi_Instrumen_Final.pdf',
      ukuranFile: '3.1 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/bab3-metodologi-addie-final.pdf',
      versiDraft: 'v2.2-ACC',
      tanggalUpdateTerakhir: '2026-06-25',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Instrumen riset telah divalidasi 3 pakar dan lolos uji etik penelitian.'
    },
    {
      id: 'bab-4',
      bab: 'Bab IV: Hasil Penelitian & Pembahasan',
      nomor: 4,
      judulBab: 'Hasil Penelitian, Analisis Data & Pembahasan',
      deskripsi: 'Data kelayakan modul (91.5%), hasil pretest & posttest, perhitungan N-Gain (0.72 - Kategori Tinggi), uji hipotesis, dan pembahasan dialog kritis etnosains.',
      progresPersen: 95,
      status: 'Acc Selesai',
      targetKata: 9500,
      halamanEstimasi: 42,
      namaDraftFile: 'Draft_Bab_4_AnalisisHasil_NGain_AhmadFaisal_v3.docx',
      ukuranFile: '4.5 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/bab4-hasil-riset-ahmad-v3.docx',
      versiDraft: 'v3.0-RevisiSemhas',
      tanggalUpdateTerakhir: '2026-09-02',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Revisi Semhas tuntas. Pembahasan N-Gain kelompok luas telah diintegrasikan dengan teori konstruktivisme.'
    },
    {
      id: 'bab-5',
      bab: 'Bab V: Kesimpulan, Implikasi & Saran',
      nomor: 5,
      judulBab: 'Kesimpulan, Implikasi Riset & Rekomendasi',
      deskripsi: 'Sintesis kesimpulan produk modul etnosains, implikasi teoritis bagi kurikulum OBE, implikasi praktis bagi guru SD, serta rekomendasi riset lanjutan.',
      progresPersen: 90,
      status: 'Sedang Bimbingan',
      targetKata: 2500,
      halamanEstimasi: 12,
      namaDraftFile: 'Draft_Bab_5_Kesimpulan_Saran_v2.docx',
      ukuranFile: '1.1 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/bab5-kesimpulan-saran-v2.docx',
      versiDraft: 'v2.0',
      tanggalUpdateTerakhir: '2026-10-05',
      parafPembimbing1: true,
      parafPembimbing2: false,
      catatanRevisiTerakhir: 'Pembimbing 1 menyetujui draf kesimpulan. Menunggu review akhir Pembimbing 2.'
    },
    {
      id: 'bab-full',
      bab: 'Naskah Lengkap Tesis (Bab I - V)',
      nomor: 6,
      judulBab: 'Naskah Lengkap Tesis & Lampiran Instrumen',
      deskripsi: 'Penyatuan Bab I s.d Bab V, lembar persetujuan dewan penguji, daftar pustaka APA 7th, lembar persetujuan etik, dan rekapitulasi data penelitian mentah.',
      progresPersen: 92,
      status: 'Revisi Diperlukan',
      targetKata: 29000,
      halamanEstimasi: 128,
      namaDraftFile: 'Naskah_Lengkap_Tesis_AhmadFaisal_SiapSidang.pdf',
      ukuranFile: '8.4 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/naskah-lengkap-ahmad-faisal-2026.pdf',
      versiDraft: 'v3.1-PraSidang',
      tanggalUpdateTerakhir: '2026-10-12',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Sedang memeriksa ulang kerapian daftar pustaka format APA 7th style.'
    },
    {
      id: 'bab-artikel',
      bab: 'Draf Artikel Ilmiah / Rekognisi Jurnal',
      nomor: 7,
      judulBab: 'Artikel Publikasi Ilmiah Jurnal Bereputasi',
      deskripsi: 'Naskah ringkas diseminasi (6.200 kata) disesuaikan dengan template author guidelines Jurnal Pendidikan Dasar (Terakreditasi Sinta 2 / Scopus).',
      progresPersen: 90,
      status: 'Acc Selesai',
      targetKata: 6500,
      halamanEstimasi: 16,
      namaDraftFile: 'Artikel_Jurnal_Etnosains_Enrekang_AhmadFaisal.docx',
      ukuranFile: '2.1 MB',
      urlDraftFile: 'https://pasca.unimen.ac.id/tesis/draft/artikel-jurnal-ahmad-faisal.docx',
      versiDraft: 'v2.0-SiapSubmit',
      tanggalUpdateTerakhir: '2026-09-15',
      parafPembimbing1: true,
      parafPembimbing2: true,
      catatanRevisiTerakhir: 'Draf artikel disetujui pembimbing dan siap disubmit ke portal jurnal OJS.'
    }
  ]);

  // Overall calculations
  const totalChapters = chapters.length;
  const completedChapters = chapters.filter((c) => c.status === 'Acc Selesai' || c.progresPersen === 100).length;
  const avgChapterProgress = Math.round(
    chapters.reduce((sum, c) => sum + c.progresPersen, 0) / totalChapters
  );

  const totalRevisions = revisionList.length;
  const completedRevisions = revisionList.filter((r) => r.selesai).length;
  const pendingRevisions = totalRevisions - completedRevisions;

  // Milestone Stages definition
  const milestones = [
    {
      id: 'ms-1',
      nomor: 1,
      kode: 'MKPKP011302',
      judul: 'Pengajuan Judul & Dosen Pembimbing',
      tanggal: '15 Februari 2026',
      status: 'Selesai' as const,
      deskripsi: 'Persetujuan judul tesis berbasis etnosains Enrekang dan penerbitan SK Dosen Pembimbing 1 & 2 dari Direktur Pascasarjana.',
      persyaratan: ['KRS Semester Aktif', 'Lulus MKPKP011302 Metodologi Penelitian Kuantitatif dan Kualitatif', 'Persetujuan Dosen PA'],
      skor: 100,
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'ms-2',
      nomor: 2,
      kode: 'MKPKP013218',
      judul: 'Seminar Proposal Tesis (Sempro)',
      tanggal: myTesis.tahapSempro?.tanggalSeminar || '12 Juni 2026',
      status: myTesis.tahapSempro?.status === 'Lulus' ? ('Selesai' as const) : ('Berjalan' as const),
      deskripsi: 'Ujian kelayakan draf Bab I - III di hadapan 4 dewan penguji dan perbaikan saran metodologi.',
      persyaratan: ['Draf Bab I-III Acc', 'Persetujuan Kedua Pembimbing', 'Surat Izin Sempro'],
      skor: myTesis.tahapSempro?.nilaiAkhirSempro || 89.4,
      hurufMutu: 'A',
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'ms-3',
      nomor: 3,
      kode: 'ETIK-01',
      judul: 'Uji Etik Penelitian & Pengambilan Data Lapangan',
      tanggal: '15 Juli 2026',
      status: 'Selesai' as const,
      deskripsi: 'Validasi instrumen riset oleh pakar ahli, penerbitan surat lolos kaji etik riset, dan uji coba lapangan di 3 SD mitra.',
      persyaratan: ['Surat Rekomendasi Kaji Etik', 'Validasi Pakar > 80%', 'Surat Izin Penelitian Kesbangpol/Dinas'],
      skor: 91.5,
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'ms-4',
      nomor: 4,
      kode: 'MKPKP014220',
      judul: 'Seminar Hasil dan Diseminasi Publikasi Ilmiah',
      tanggal: myTesis.tahapSemhas?.tanggalSeminar || '25 Agustus 2026',
      status: myTesis.tahapSemhas?.status === 'Lulus' ? ('Selesai' as const) : ('Berjalan' as const),
      deskripsi: 'Pertanggungjawaban temuan riset Bab IV & V, perhitungan N-Gain literasi sains, dan verifikasi luaran artikel.',
      persyaratan: ['Draf Bab IV-V Acc', 'Uji Turnitin < 20%', 'Draf Artikel Jurnal Siap'],
      skor: myTesis.tahapSemhas?.nilaiAkhirSemhas || 91.6,
      hurufMutu: 'A',
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'ms-5',
      nomor: 5,
      kode: 'SPMI-02',
      judul: 'Uji Kemiripan Turnitin & Diseminasi Publikasi',
      tanggal: '15 September 2026',
      status: 'Selesai' as const,
      deskripsi: 'Uji originalitas naskah bebas plagiasi dengan similarity score 14.2% (Standar SPMI UNIMEN < 20%) dan finalisasi draf artikel.',
      persyaratan: ['Similarity Turnitin < 20%', 'Surat Bebas Plagiasi', 'Draf Artikel Siap Submit'],
      skor: 14.2,
      unit: '% Similarity',
      badgeColor: 'bg-emerald-500'
    },
    {
      id: 'ms-6',
      nomor: 6,
      kode: 'MKPKP014619',
      judul: 'Sidang Tesis / Ujian Tutup Magister (6 SKS)',
      tanggal: myDefenseSlot?.tanggal || myTesis.tahapUjianTutup?.tanggalUjian || '24 Oktober 2026',
      waktu: myDefenseSlot ? `${myDefenseSlot.waktuMulai} - ${myDefenseSlot.waktuSelesai} WITA` : '09:00 - 11:30 WITA',
      ruangan: myDefenseSlot?.ruang || 'Ruang Sidang Pascasarjana Utama',
      status: myTesis.tahapUjianTutup?.status === 'Terjadwal' ? ('Terjadwal' as const) : ('Menunggu Jadwal' as const),
      deskripsi: 'Ujian komprehensif naskah lengkap tesis di hadapan Majelis Dewan Penguji Ahli untuk penetapan kelulusan Magister Pendidikan (M.Pd.).',
      persyaratan: ['Lulus Sempro & Semhas', 'Naskah Lengkap Tesis Disetujui', 'Bebas Tanggungan Akademik', 'SK Penguji Terbit'],
      dewanPenguji: [
        { jabatan: 'Ketua Penguji', nama: defenseKetuaNama },
        { jabatan: 'Sekretaris Penguji', nama: defenseSekretarisNama },
        { jabatan: 'Anggota Penguji 1', nama: defensePenguji1Nama },
        { jabatan: 'Anggota Penguji 2', nama: defensePenguji2Nama }
      ],
      badgeColor: 'bg-purple-600'
    },
    {
      id: 'ms-7',
      nomor: 7,
      kode: 'PASCA-07',
      judul: 'Revisi Pasca Sidang & Penjilidan Hardcover',
      tanggal: '30 Oktober 2026 (Target)',
      status: 'Belum Dimulai' as const,
      deskripsi: 'Penyempurnaan naskah sesuai Berita Acara Ujian Tutup, pengesahan dewan penguji, dan penyerahan hardcover perpustakaan.',
      persyaratan: ['Berita Acara Sidang', 'Tanda Tangan Pengesahan 4 Penguji', 'Bebas Pinjam Perpustakaan'],
      badgeColor: 'bg-slate-400'
    },
    {
      id: 'ms-8',
      nomor: 8,
      kode: 'YUD-01',
      judul: 'Yudisium & Penerbitan Ijazah Magister (M.Pd.)',
      tanggal: '10 November 2026 (Target)',
      status: 'Belum Dimulai' as const,
      deskripsi: 'Rapat Senat Yudisium Pascasarjana, penetapan yudisium kelulusan Cumlaude, dan penyerahan SK Kelulusan.',
      persyaratan: ['Lulus Beban 47 SKS', 'IPK >= 3.75', 'Publikasi LoA Terbit'],
      badgeColor: 'bg-slate-400'
    }
  ];

  // Overall milestone progress percentage
  const overallMilestonePercent = Math.round(
    (milestones.filter((m) => m.status === 'Selesai').length / milestones.length) * 100 + 10 // bonus for scheduled defense
  );

  // Toggle revision checklist item
  const handleToggleRevision = (id: string) => {
    setRevisionList((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const nextStatus = !r.selesai;
          return {
            ...r,
            selesai: nextStatus,
            tanggalDiselesaikan: nextStatus ? new Date().toISOString().split('T')[0] : undefined
          };
        }
        return r;
      })
    );
    setShowNotification('Status butir revisi berhasil diperbarui.');
    setTimeout(() => setShowNotification(null), 3000);
  };

  // Open chapter editing modal
  const handleOpenEditChapter = (chapter: ChapterProgressItem) => {
    setEditingChapter(chapter);
    setEditProgresPersen(chapter.progresPersen);
    setEditStatus(chapter.status);
    setEditDraftName(chapter.namaDraftFile || '');
    setEditDraftVersion(chapter.versiDraft || 'v1.0');
    setEditCatatan(chapter.catatanRevisiTerakhir || '');
  };

  // Save chapter edit
  const handleSaveChapterEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter) return;

    setChapters((prev) =>
      prev.map((c) => {
        if (c.id === editingChapter.id) {
          return {
            ...c,
            progresPersen: editProgresPersen,
            status: editStatus,
            namaDraftFile: editDraftName,
            versiDraft: editDraftVersion,
            catatanRevisiTerakhir: editCatatan,
            tanggalUpdateTerakhir: new Date().toISOString().split('T')[0]
          };
        }
        return c;
      })
    );

    setEditingChapter(null);
    setShowNotification(`Progres ${editingChapter.bab.split(':')[0]} berhasil diperbarui!`);
    setTimeout(() => setShowNotification(null), 3000);
  };

  // Export / Print Progress Sheet
  const handlePrintMilestoneReport = () => {
    window.print();
  };

  // Download Defense ICS Calendar
  const handleDownloadDefenseIcs = () => {
    const defenseDate = myDefenseSlot?.tanggal || myTesis.tahapUjianTutup?.tanggalUjian || '2026-10-24';
    const startTime = myDefenseSlot?.waktuMulai || '09:00';
    const endTime = myDefenseSlot?.waktuSelesai || '11:30';
    const room = myDefenseSlot?.ruang || 'Ruang Sidang Pascasarjana Utama';

    const cleanDate = defenseDate.replace(/-/g, '');
    const cleanStart = startTime.replace(/:/g, '') + '00';
    const cleanEnd = endTime.replace(/:/g, '') + '00';

    const icsData = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//SIMPRODI S2 PENDIDIKAN DASAR UNIMEN//ID',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:Sidang Tesis Magister UNIMEN',
      'X-WR-TIMEZONE:Asia/Makassar',
      'BEGIN:VEVENT',
      `UID:defense-${currentMhs.nim}-${cleanDate}@unimen.ac.id`,
      `DTSTAMP:${cleanDate}T000000Z`,
      `DTSTART:${cleanDate}T${cleanStart}Z`,
      `DTEND:${cleanDate}T${cleanEnd}Z`,
      `SUMMARY:[SIDANG TESIS] Ujian Tutup Capstone S2 - ${currentMhs.nama}`,
      `DESCRIPTION:Judul Tesis: "${myTesis.judulTesis}"\\nMahasiswa: ${currentMhs.nama} (NIM: ${currentMhs.nim})\\nPembimbing 1: ${pembimbing1.nama}\\nPembimbing 2: ${pembimbing2.nama}\\nRuangan: ${room}`,
      `LOCATION:${room}, Gedung Pascasarjana Universitas Muhammadiyah Enrekang`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-PT1H',
      'ACTION:DISPLAY',
      `DESCRIPTION:PENGINGAT: Sidang Tesis Magister Anda dimulai dalam 1 jam di ${room}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    downloadIcsFile(`Jadwal_Sidang_Tesis_${currentMhs.nim}.ics`, icsData);
  };

  // Google Calendar link for defense
  const googleCalendarDefenseLink = useMemo(() => {
    const defenseDate = myDefenseSlot?.tanggal || myTesis.tahapUjianTutup?.tanggalUjian || '2026-10-24';
    const startTime = myDefenseSlot?.waktuMulai || '09:00';
    const endTime = myDefenseSlot?.waktuSelesai || '11:30';
    const room = myDefenseSlot?.ruang || 'Ruang Sidang Pascasarjana Utama';

    const cleanDate = defenseDate.replace(/-/g, '');
    const cleanStart = startTime.replace(/:/g, '') + '00';
    const cleanEnd = endTime.replace(/:/g, '') + '00';

    const title = encodeURIComponent(`[SIDANG TESIS] Ujian Tutup Capstone S2: ${currentMhs.nama}`);
    const details = encodeURIComponent(
      `Judul Tesis: "${myTesis.judulTesis}"\nNIM: ${currentMhs.nim}\nKonsentrasi: ${myTesis.konsentrasi}\nPembimbing 1: ${pembimbing1.nama}\nPembimbing 2: ${pembimbing2.nama}\nProgram Studi S2 Pendidikan Dasar Universitas Muhammadiyah Enrekang`
    );
    const location = encodeURIComponent(`${room}, Pascasarjana Universitas Muhammadiyah Enrekang`);
    const dates = `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`;

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
  }, [myDefenseSlot, myTesis, currentMhs, pembimbing1, pembimbing2]);

  // Filtered chapters
  const filteredChapters = useMemo(() => {
    if (chapterFilter === 'completed') {
      return chapters.filter((c) => c.status === 'Acc Selesai' || c.progresPersen === 100);
    }
    if (chapterFilter === 'in-progress') {
      return chapters.filter((c) => c.status === 'Sedang Bimbingan' || c.status === 'Draf Awal');
    }
    if (chapterFilter === 'revision') {
      return chapters.filter((c) => c.status === 'Revisi Diperlukan');
    }
    return chapters;
  }, [chapters, chapterFilter]);

  // Filtered revisions
  const filteredRevisions = useMemo(() => {
    if (feedbackFilter === 'pembimbing1') {
      return revisionList.filter((r) => r.dosenRole === 'Pembimbing 1');
    }
    if (feedbackFilter === 'pembimbing2') {
      return revisionList.filter((r) => r.dosenRole === 'Pembimbing 2');
    }
    if (feedbackFilter === 'penguji') {
      return revisionList.filter((r) => r.dosenRole.includes('Penguji'));
    }
    if (feedbackFilter === 'pending') {
      return revisionList.filter((r) => !r.selesai);
    }
    return revisionList;
  }, [revisionList, feedbackFilter]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {showNotification && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl border border-slate-700 animate-slideUp">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{showNotification}</span>
        </div>
      )}

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-8 shadow-xl border border-indigo-900/50">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-6">
          {/* Top badges */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-indigo-400" /> Visual Milestone Tracker
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                Tahap: {myTesis.statusTahap || 'Persiapan Sidang Tesis (MKPKP014619)'}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-800/80 text-slate-300 text-xs font-bold border border-slate-700">
                Semester {currentMhs.semester} • Konsentrasi {myTesis.konsentrasi}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrintMilestoneReport}
                className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 backdrop-blur-md transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" /> Cetak Lembar Progres
              </button>
            </div>
          </div>

          {/* Title and Student Identity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
            <div className="lg:col-span-2 space-y-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block">
                Judul Tesis Mahasiswa:
              </span>
              <h1 className="text-lg sm:text-xl md:text-2xl font-black text-white leading-snug tracking-tight italic">
                "{myTesis.judulTesis}"
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <div>
                  Nama Mahasiswa: <strong className="text-white font-semibold">{currentMhs.nama}</strong>
                </div>
                <div className="hidden sm:inline text-slate-600">•</div>
                <div>
                  NIM: <span className="font-mono text-indigo-300 font-bold">{currentMhs.nim}</span>
                </div>
                <div className="hidden sm:inline text-slate-600">•</div>
                <div>
                  Similarity Turnitin:{' '}
                  <span className="font-mono font-bold text-emerald-400">
                    {myTesis.turnitinSimilarity || 14.2}% (Aman &lt; 20%)
                  </span>
                </div>
              </div>
            </div>

            {/* Overall Progress Gauge Widget */}
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-200">
                  Total Ketercapaian Tesis
                </span>
                <span className="text-lg font-black font-mono text-emerald-400">
                  {overallMilestonePercent}%
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-800/80 rounded-full h-3 p-0.5 overflow-hidden border border-white/10">
                <div
                  className="bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-400 h-2 rounded-full transition-all duration-700 shadow-sm"
                  style={{ width: `${Math.min(overallMilestonePercent, 100)}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-white/10">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Bab Selesai</span>
                  <strong className="text-xs text-white font-bold">{completedChapters} / {totalChapters}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Revisi Tuntas</span>
                  <strong className="text-xs text-emerald-300 font-bold">{completedRevisions} / {totalRevisions}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Status Sidang</span>
                  <strong className="text-xs text-purple-300 font-bold">Terjadwal</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Dosen Pembimbing Cards Snippet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    Pembimbing Utama (1)
                  </span>
                </div>
                <div className="text-xs font-extrabold text-white truncate">
                  {pembimbing1.nama}, {pembimbing1.gelar}
                </div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                  NIDN: {pembimbing1.nidn} • Keahlian: {(pembimbing1.keahlian || '').split(',')[0]}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
                ACC Naskah
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-cyan-300">
                    Pembimbing Pendamping (2)
                  </span>
                </div>
                <div className="text-xs font-extrabold text-white truncate">
                  {pembimbing2.nama}, {pembimbing2.gelar}
                </div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                  NIDN: {pembimbing2.nidn} • Keahlian: {(pembimbing2.keahlian || '').split(',')[0]}
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 text-[10px] font-bold border border-cyan-500/30">
                ACC Naskah
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Immediate Next Action Alert Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-slate-900 border border-purple-200 dark:border-purple-800/50 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-3 rounded-2xl bg-purple-600 text-white shadow-md flex-shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-purple-200 dark:bg-purple-900 text-purple-900 dark:text-purple-200 text-[10px] font-black uppercase">
                Agenda Terdekat
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Ujian Tutup Tesis (MKPKP014619)
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
              Sidang Tesis Terjadwal: Sabtu, 24 Oktober 2026 (09:00 - 11:30 WITA)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1 text-purple-700 dark:text-purple-300 font-semibold">
                <MapPin className="w-3.5 h-3.5" /> Ruang Sidang Pascasarjana Utama (Luring)
              </span>
              <span>•</span>
              <span className="text-slate-500 dark:text-slate-400">
                Majelis Dewan Penguji Lengkap (4 Penguji Ditugaskan Kaprodi)
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <a
            href={googleCalendarDefenseLink}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" /> Simpan di Google Calendar
          </a>
          <button
            type="button"
            onClick={handleDownloadDefenseIcs}
            className="p-2 rounded-xl border border-purple-200 dark:border-purple-800 hover:bg-white dark:hover:bg-slate-800 text-purple-700 dark:text-purple-300 text-xs font-bold transition cursor-pointer shadow-sm"
            title="Unduh berkas kalender .ics"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Feature Subtabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTrackerTab('overview')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            trackerTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Compass className="w-4 h-4" /> 1. Alur & Pipeline Milestone Tesis
        </button>

        <button
          type="button"
          onClick={() => setTrackerTab('chapters')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            trackerTab === 'chapters'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BookOpen className="w-4 h-4" /> 2. Progres Bab Tesis (Bab I - V)
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-white/20 text-white">
            {completedChapters}/{totalChapters}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTrackerTab('seminars')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            trackerTab === 'seminars'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CalendarCheck className="w-4 h-4" /> 3. Jadwal & Agenda Seminar/Sidang
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-500/20 text-purple-200 border border-purple-400/30">
            Sidang 24 Okt
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTrackerTab('feedbacks')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            trackerTab === 'feedbacks'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MessageCircle className="w-4 h-4" /> 4. Status Umpan Balik & Matriks Revisi
          {pendingRevisions > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white">
              {pendingRevisions} Pending
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTrackerTab('repository')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            trackerTab === 'repository'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Archive className="w-4 h-4 text-emerald-400" /> 5. Repositori Dokumen Final & Rekognisi
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-400/30">
            {myStudentDocuments.length} Berkas
          </span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & PIPELINE MILESTONES */}
      {trackerTab === 'overview' && (
        <div className="space-y-6">
          {/* Stepper Pipeline Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  Roadmap Milestone Penyelesaian Tesis Magister
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Pantau seluruh tahapan formal dari pengajuan judul riset, seminar proposal, seminar hasil, hingga sidang tutup dan yudisium.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                  <CheckCircle className="w-4 h-4" /> 5 Tahap Lulus
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-bold">
                  <Clock className="w-4 h-4" /> 1 Terjadwal
                </span>
                <span className="text-slate-300">•</span>
                <span className="flex items-center gap-1.5 text-slate-400 font-semibold">
                  2 Sisa Tahap
                </span>
              </div>
            </div>

            {/* Stepper Visual Timeline */}
            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-indigo-500 before:to-slate-200 dark:before:to-slate-700">
              {milestones.map((m) => {
                const isSelesai = m.status === 'Selesai';
                const isTerjadwal = m.status === 'Terjadwal';
                const isBerjalan = m.status === 'Berjalan';

                return (
                  <div key={m.id} className="relative group">
                    {/* Step Icon Pin */}
                    <div
                      className={`absolute -left-6 sm:-left-8 top-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shadow-md border-2 ${
                        isSelesai
                          ? 'bg-emerald-500 text-white border-white dark:border-slate-900'
                          : isTerjadwal
                          ? 'bg-purple-600 text-white border-purple-200 animate-pulse'
                          : isBerjalan
                          ? 'bg-amber-500 text-white border-amber-200'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-500 border-white dark:border-slate-900'
                      }`}
                    >
                      {isSelesai ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : isTerjadwal ? (
                        <Award className="w-4 h-4" />
                      ) : (
                        m.nomor
                      )}
                    </div>

                    {/* Step Content Box */}
                    <div
                      className={`p-5 rounded-2xl border transition-all ${
                        isTerjadwal
                          ? 'bg-purple-50/70 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800 shadow-md ring-2 ring-purple-400/20'
                          : isSelesai
                          ? 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                          : 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-70'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black font-mono uppercase ${
                              isSelesai
                                ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                                : isTerjadwal
                                ? 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            Tahap {m.nomor} • {m.kode}
                          </span>
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" /> {m.tanggal}
                          </span>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto ${
                            isSelesai
                              ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300'
                              : isTerjadwal
                              ? 'bg-purple-600 text-white'
                              : isBerjalan
                              ? 'bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-300'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isSelesai && <CheckCircle className="w-3.5 h-3.5" />}
                          {isTerjadwal && <Sparkles className="w-3.5 h-3.5" />}
                          {m.status}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                        {m.judul}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {m.deskripsi}
                      </p>

                      {/* Skor or special details */}
                      {m.skor !== undefined && (
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                              Hasil Evaluasi:
                            </span>
                            <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono font-bold text-xs border border-emerald-200 dark:border-emerald-800">
                              Nilai: {m.skor} {m.unit || ''} {m.hurufMutu ? `(${m.hurufMutu})` : ''}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {m.persyaratan.map((p, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-medium"
                              >
                                ✓ {p}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Defense slot card embedded if this is stage 6 */}
                      {m.dewanPenguji && isTerjadwal && (
                        <div className="mt-4 p-4 rounded-xl bg-purple-100/70 dark:bg-purple-900/40 border border-purple-200 dark:border-purple-800 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black uppercase tracking-wider text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
                              <Award className="w-4 h-4 text-purple-700 dark:text-purple-300" />
                              Dewan Penguji yang Ditugaskan Kaprodi
                            </span>
                            <span className="text-xs font-bold text-purple-800 dark:text-purple-200">
                              {m.waktu} • {m.ruangan}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                            {m.dewanPenguji.map((p, idx) => (
                              <div
                                key={idx}
                                className="p-2.5 rounded-lg bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/80 shadow-xs"
                              >
                                <span className="text-[10px] font-bold text-purple-600 dark:text-purple-300 block uppercase">
                                  {p.jabatan}
                                </span>
                                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate mt-0.5">
                                  {p.nama}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROGRES BAB TESIS (BAB I - V) */}
      {trackerTab === 'chapters' && (
        <div className="space-y-6">
          {/* Header Action & Filter Bar */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Matriks Pemantauan Bab Tesis & Draf Dokumen
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pantau progres penulisan tiap bab, dokumen draf terunggah, status persetujuan pembimbing 1 & 2, serta perbarui mandiri.
              </p>
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChapterFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  chapterFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Semua ({chapters.length})
              </button>
              <button
                type="button"
                onClick={() => setChapterFilter('completed')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  chapterFilter === 'completed'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                ACC Selesai ({completedChapters})
              </button>
              <button
                type="button"
                onClick={() => setChapterFilter('in-progress')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  chapterFilter === 'in-progress'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Sedang Bimbingan ({chapters.filter((c) => c.status === 'Sedang Bimbingan').length})
              </button>
              <button
                type="button"
                onClick={() => setChapterFilter('revision')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  chapterFilter === 'revision'
                    ? 'bg-amber-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Perlu Revisi ({chapters.filter((c) => c.status === 'Revisi Diperlukan').length})
              </button>
            </div>
          </div>

          {/* Chapters Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredChapters.map((ch) => {
              const isAcc = ch.status === 'Acc Selesai' || ch.progresPersen === 100;
              const isRevision = ch.status === 'Revisi Diperlukan';

              return (
                <div
                  key={ch.id}
                  className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border transition-all hover:shadow-md flex flex-col justify-between space-y-4 ${
                    isAcc
                      ? 'border-emerald-200 dark:border-emerald-900/60 shadow-xs'
                      : isRevision
                      ? 'border-amber-300 dark:border-amber-800 shadow-xs ring-1 ring-amber-300/30'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Top row */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs font-black font-mono">
                        {ch.bab.split(':')[0]}
                      </span>

                      <span
                        className={`px-3 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                          isAcc
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                            : isRevision
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                            : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {isAcc && <CheckCircle className="w-3 h-3" />}
                        {isRevision && <AlertCircle className="w-3 h-3" />}
                        {ch.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {ch.judulBab}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2">
                        {ch.deskripsi}
                      </p>
                    </div>

                    {/* Progress Bar with Percentage */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-500 dark:text-slate-400">Tingkat Ketuntasan</span>
                        <span
                          className={`font-mono font-black ${
                            ch.progresPersen === 100
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-indigo-600 dark:text-indigo-400'
                          }`}
                        >
                          {ch.progresPersen}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
                        <div
                          className={`h-2.5 rounded-full transition-all duration-500 ${
                            ch.progresPersen === 100
                              ? 'bg-emerald-500'
                              : ch.progresPersen >= 80
                              ? 'bg-indigo-500'
                              : 'bg-amber-500'
                          }`}
                          style={{ width: `${ch.progresPersen}%` }}
                        />
                      </div>
                    </div>

                    {/* File Attachment & Version */}
                    {ch.namaDraftFile && (
                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                          <div className="truncate">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate font-mono">
                              {ch.namaDraftFile}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Versi: {ch.versiDraft || 'v1.0'} • Ukuran: {ch.ukuranFile || '2.4 MB'}
                            </span>
                          </div>
                        </div>

                        {ch.urlDraftFile && (
                          <a
                            href={ch.urlDraftFile}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-700 hover:bg-indigo-50 text-indigo-600 dark:text-indigo-300 transition"
                            title="Unduh draf naskah bab"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Dosen Signatures / Paraf Status */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            ch.parafPembimbing1 ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        <span className="text-slate-500">
                          P1: <strong>{ch.parafPembimbing1 ? 'ACC ✓' : 'Review'}</strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            ch.parafPembimbing2 ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                        />
                        <span className="text-slate-500">
                          P2: <strong>{ch.parafPembimbing2 ? 'ACC ✓' : 'Review'}</strong>
                        </span>
                      </div>

                      <span className="text-[10px] text-slate-400 font-mono">
                        {ch.tanggalUpdateTerakhir}
                      </span>
                    </div>

                    {/* Revision Note Snippet if any */}
                    {ch.catatanRevisiTerakhir && (
                      <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200 italic">
                        "{ch.catatanRevisiTerakhir}"
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleOpenEditChapter(ch)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-indigo-500" /> Perbarui Progres Bab
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTrackerTab('feedbacks');
                        setFeedbackFilter('all');
                      }}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      Lihat Feedback <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: JADWAL & AGENDA SEMINAR/SIDANG */}
      {trackerTab === 'seminars' && (
        <div className="space-y-6">
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Jadwal & Agenda Seminar Tesis (Sempro, Semhas & Sidang Tutup)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pantau tanggal pelaksanaan seminar, ruangan, sesi waktu, hasil dewan penguji, serta sinkronkan ke Google Calendar.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={googleCalendarDefenseLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Calendar className="w-4 h-4" /> Sinkronkan Sidang ke Kalender
              </a>
            </div>
          </div>

          {/* 3 Main Defense Events Timeline */}
          <div className="space-y-4">
            {/* 1. SEMINAR PROPOSAL */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase font-mono">
                      Tahap 1 • MKPKP013218
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                      Seminar Proposal Tesis (Sempro)
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                    LULUS (Skor: {myTesis.tahapSempro?.nilaiAkhirSempro || 89.4} / A)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Tanggal Pelaksanaan:</span>
                  <strong className="text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-500" />
                    {myTesis.tahapSempro?.tanggalSeminar || '12 Juni 2026'}
                  </strong>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Lokasi & Mode Ujian:</span>
                  <strong className="text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-500" />
                    Ruang Seminar 2 (Tatap Muka)
                  </strong>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Persetujuan Etik Riset:</span>
                  <strong className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    Surat Kaji Etik Terbit & Sah
                  </strong>
                </div>
              </div>

              {myTesis.tahapSempro?.catatanRevisi && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs">
                  <strong className="text-emerald-900 dark:text-emerald-200 block mb-0.5">
                    Catatan Dewan Penguji Sempro:
                  </strong>
                  <p className="text-emerald-800 dark:text-emerald-300 italic">
                    "{myTesis.tahapSempro.catatanRevisi}"
                  </p>
                </div>
              )}
            </div>

            {/* 2. SEMINAR HASIL */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-300 text-[10px] font-black uppercase font-mono">
                      Tahap 2 • MKPKP014220
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                      Seminar Hasil Penelitian (Semhas)
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-black">
                    LULUS (Skor: {myTesis.tahapSemhas?.nilaiAkhirSemhas || 91.6} / A)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Tanggal Pelaksanaan:</span>
                  <strong className="text-slate-800 dark:text-slate-200 font-bold flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-emerald-500" />
                    {myTesis.tahapSemhas?.tanggalSeminar || '25 Agustus 2026'}
                  </strong>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Uji Kemiripan Turnitin:</span>
                  <strong className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    {myTesis.tahapSemhas?.ujiKemiripanTurnitinPersen || 14.2}% (Standar SPMI &lt; 20%)
                  </strong>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-slate-400 block font-semibold mb-0.5">Draf Publikasi Ilmiah:</span>
                  <strong className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4" />
                    Siap Disubmit ke Sinta 2
                  </strong>
                </div>
              </div>

              {myTesis.tahapSemhas?.catatanRevisi && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs">
                  <strong className="text-emerald-900 dark:text-emerald-200 block mb-0.5">
                    Catatan Dewan Penguji Semhas:
                  </strong>
                  <p className="text-emerald-800 dark:text-emerald-300 italic">
                    "{myTesis.tahapSemhas.catatanRevisi}"
                  </p>
                </div>
              )}
            </div>

            {/* 3. SIDANG TESIS / UJIAN TUTUP (MKPKP014619) */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-purple-950/30 dark:via-slate-900 dark:to-indigo-950/20 border-2 border-purple-300 dark:border-purple-800 shadow-md space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-100 dark:border-purple-800/60">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-2xl bg-purple-600 text-white shadow-md">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="px-2 py-0.5 rounded-md bg-purple-200 dark:bg-purple-900 text-purple-900 dark:text-purple-200 text-[10px] font-black uppercase font-mono">
                      Tahap 3 • Tesis MKPKP014619 (6 SKS · Ujian Akhir)
                    </span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                      Sidang Tesis / Ujian Tutup Magister
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-full bg-purple-600 text-white text-xs font-black shadow-sm flex items-center gap-1.5 animate-pulse">
                    <Clock className="w-3.5 h-3.5" /> Terjadwal Resmi
                  </span>
                </div>
              </div>

              {/* Defense Slot Highlights */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/80 shadow-xs">
                  <span className="text-[11px] text-purple-600 dark:text-purple-300 font-bold block mb-1">
                    Hari & Tanggal:
                  </span>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-purple-600" />
                    {myDefenseSlot?.tanggal || myTesis.tahapUjianTutup?.tanggalUjian || '2026-10-24'}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Sabtu Pagi</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/80 shadow-xs">
                  <span className="text-[11px] text-purple-600 dark:text-purple-300 font-bold block mb-1">
                    Sesi & Waktu:
                  </span>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-purple-600" />
                    {myDefenseSlot?.waktuMulai || '09:00'} - {myDefenseSlot?.waktuSelesai || '11:30'} WITA
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Sesi 1 (Durasi: 150 menit)</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/80 shadow-xs">
                  <span className="text-[11px] text-purple-600 dark:text-purple-300 font-bold block mb-1">
                    Ruangan Sidang:
                  </span>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-1.5 truncate">
                    <Building2 className="w-4 h-4 text-purple-600 flex-shrink-0" />
                    <span className="truncate">{myDefenseSlot?.ruang || 'Ruang Sidang Utama'}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Lantai 2 Pascasarjana</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-800/80 shadow-xs">
                  <span className="text-[11px] text-purple-600 dark:text-purple-300 font-bold block mb-1">
                    Mode Pelaksanaan:
                  </span>
                  <div className="font-extrabold text-slate-900 dark:text-white text-sm flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600" />
                    Luring (Tatap Muka)
                  </div>
                  <span className="text-[10px] text-emerald-600 font-bold mt-0.5 block">
                    Berkas 4 Rangkap Siap
                  </span>
                </div>
              </div>

              {/* Dewan Penguji Board */}
              <div className="space-y-2 pt-1">
                <span className="text-xs font-black uppercase tracking-wider text-purple-900 dark:text-purple-200 block">
                  Majelis Dewan Penguji yang Bertugas:
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-800">
                    <span className="text-[10px] font-bold text-purple-600 uppercase block">Ketua Penguji</span>
                    <strong className="text-xs font-black text-slate-900 dark:text-white block truncate mt-0.5">
                      {defenseKetuaNama}
                    </strong>
                    <span className="text-[10px] text-slate-400">Pembimbing Utama</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-800">
                    <span className="text-[10px] font-bold text-purple-600 uppercase block">Sekretaris Penguji</span>
                    <strong className="text-xs font-black text-slate-900 dark:text-white block truncate mt-0.5">
                      {defenseSekretarisNama}
                    </strong>
                    <span className="text-[10px] text-slate-400">Pembimbing Pendamping</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-800">
                    <span className="text-[10px] font-bold text-purple-600 uppercase block">Penguji Utama (1)</span>
                    <strong className="text-xs font-black text-slate-900 dark:text-white block truncate mt-0.5">
                      {defensePenguji1Nama}
                    </strong>
                    <span className="text-[10px] text-emerald-600 font-bold">Keahlian IPA SD (98%)</span>
                  </div>

                  <div className="p-3 rounded-xl bg-white dark:bg-slate-800 border border-purple-100 dark:border-purple-800">
                    <span className="text-[10px] font-bold text-purple-600 uppercase block">Penguji Ahli (2)</span>
                    <strong className="text-xs font-black text-slate-900 dark:text-white block truncate mt-0.5">
                      {defensePenguji2Nama}
                    </strong>
                    <span className="text-[10px] text-emerald-600 font-bold">Metodologi Riset (95%)</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-purple-100 dark:border-purple-800/60">
                <div className="flex items-center gap-2">
                  <a
                    href={googleCalendarDefenseLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Tambah ke Google Calendar
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadDefenseIcs}
                    className="px-3.5 py-2 rounded-xl border border-purple-300 dark:border-purple-700 hover:bg-white dark:hover:bg-slate-800 text-purple-700 dark:text-purple-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Berkas .ics
                  </button>
                </div>

                <div className="text-xs text-purple-900 dark:text-purple-300 font-semibold italic">
                  *Harap hadir 30 menit sebelum sesi dimulai dengan berpakaian sipil lengkap (PSL).
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: STATUS UMPAN BALIK & MATRIKS REVISI */}
      {trackerTab === 'feedbacks' && (
        <div className="space-y-6">
          {/* Header Action & Filter Bar */}
          <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                Matriks Resolusi Umpan Balik & Catatan Revisi Tesis
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pantau feedback pembimbing dan penguji seminar, tandai butir revisi yang telah diselesaikan, dan simpan catatan tindak lanjut.
              </p>
            </div>

            {/* Filter buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFeedbackFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  feedbackFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Semua ({revisionList.length})
              </button>
              <button
                type="button"
                onClick={() => setFeedbackFilter('pending')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  feedbackFilter === 'pending'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Belum Tuntas ({pendingRevisions})
              </button>
              <button
                type="button"
                onClick={() => setFeedbackFilter('pembimbing1')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  feedbackFilter === 'pembimbing1'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Pembimbing 1
              </button>
              <button
                type="button"
                onClick={() => setFeedbackFilter('pembimbing2')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  feedbackFilter === 'pembimbing2'
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Pembimbing 2
              </button>
              <button
                type="button"
                onClick={() => setFeedbackFilter('penguji')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  feedbackFilter === 'penguji'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Tim Penguji
              </button>
            </div>
          </div>

          {/* KPI Mini Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] text-slate-400 font-semibold block">Total Butir Masukan</span>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                {totalRevisions} <span className="text-xs font-normal text-slate-500">Poin</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold block">Telah Diselesaikan</span>
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                {completedRevisions} <span className="text-xs font-normal text-slate-500">Poin</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] text-rose-500 font-semibold block">Revisi Berjalan</span>
              <div className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5">
                {pendingRevisions} <span className="text-xs font-normal text-slate-500">Poin</span>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold block">Kesesuaian SPMI</span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                96.4% <span className="text-xs font-normal text-slate-500">Tuntas</span>
              </div>
            </div>
          </div>

          {/* Revision Items Checklist */}
          <div className="space-y-3">
            {filteredRevisions.map((rev) => (
              <div
                key={rev.id}
                className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border transition-all ${
                  rev.selesai
                    ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/20'
                    : 'border-rose-200 dark:border-rose-900/50 ring-1 ring-rose-300/30 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleRevision(rev.id)}
                      className={`mt-0.5 p-1 rounded-lg transition cursor-pointer flex-shrink-0 ${
                        rev.selesai
                          ? 'text-emerald-600 hover:text-emerald-700'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                      title={rev.selesai ? 'Tandai belum tuntas' : 'Tandai sudah tuntas'}
                    >
                      {rev.selesai ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </button>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-black font-mono">
                          {rev.babTarget}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold">
                          Kategori: {rev.kategori}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {rev.tanggal}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        Pemberi Masukan:{' '}
                        <span className="text-indigo-600 dark:text-indigo-400">
                          {rev.dosenNama} ({rev.dosenRole})
                        </span>
                      </div>

                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                          Komentar / Feedback Dosen:
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 italic">
                          "{rev.isiFeedback}"
                        </p>

                        <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                          <strong className="text-rose-700 dark:text-rose-400">
                            Poin Wajib Revisi:
                          </strong>{' '}
                          <span className="text-slate-800 dark:text-slate-200 font-medium">
                            {rev.poinRevisi}
                          </span>
                        </div>
                      </div>

                      {/* Mahasiswa's resolution notes */}
                      {rev.catatanMahasiswa && (
                        <div className="p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 uppercase flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Tindakan Resolusi Mahasiswa:
                            </span>
                            {rev.tanggalDiselesaikan && (
                              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono">
                                Diselesaikan: {rev.tanggalDiselesaikan}
                              </span>
                            )}
                          </div>
                          <p className="text-emerald-900 dark:text-emerald-200 font-medium">
                            {rev.catatanMahasiswa}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold flex-shrink-0 ${
                      rev.selesai
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {rev.selesai ? 'Tuntas' : 'Perlu Revisi'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: SECURE REPOSITORY DOKUMEN TESIS & REKOGNISI */}
      {trackerTab === 'repository' && (
        <div className="space-y-4">
          <StudentDocumentRepositoryView
            targetMahasiswaId={currentMhs.id}
            title="Repositori Berkas Resmi Tesis & Rekognisi"
            description="Unggah dan simpan berkas naskah lengkap tesis (PDF), artikel rekognisi jurnal terakreditasi, surat penerimaan (LoA), serta sertifikat Turnitin bertanda tangan elektronik."
          />
        </div>
      )}

      {/* EDIT CHAPTER PROGRESS MODAL */}
      {editingChapter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    Perbarui Progres {editingChapter.bab.split(':')[0]}
                  </h3>
                  <span className="text-xs text-slate-500 block truncate max-w-xs">
                    {editingChapter.judulBab}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingChapter(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveChapterEdit} className="space-y-4 pt-1">
              {/* Progress Slider */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Persentase Ketuntasan Bab:
                  </label>
                  <span className="text-sm font-mono font-black text-indigo-600 dark:text-indigo-400">
                    {editProgresPersen}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={editProgresPersen}
                  onChange={(e) => setEditProgresPersen(Number(e.target.value))}
                  className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-1">
                  <span>0% (Mulai)</span>
                  <span>50% (Draf)</span>
                  <span>100% (Acc Selesai)</span>
                </div>
              </div>

              {/* Status Selector */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Bimbingan Bab:
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
                >
                  <option value="Draf Awal">1. Draf Awal (Drafting)</option>
                  <option value="Sedang Bimbingan">2. Sedang Bimbingan Aktif</option>
                  <option value="Revisi Diperlukan">3. Revisi Diperlukan</option>
                  <option value="Disetujui Pembimbing 1">4. Disetujui Pembimbing 1</option>
                  <option value="Disetujui Pembimbing 2">5. Disetujui Pembimbing 2</option>
                  <option value="Acc Selesai">6. ACC Selesai (Kedua Pembimbing)</option>
                </select>
              </div>

              {/* Draft file and version */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Nama Dokumen Draft:
                  </label>
                  <input
                    type="text"
                    value={editDraftName}
                    onChange={(e) => setEditDraftName(e.target.value)}
                    placeholder="Contoh: Draft_Bab3_Metodologi_v2.docx"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Label Versi Dokumen:
                  </label>
                  <input
                    type="text"
                    value={editDraftVersion}
                    onChange={(e) => setEditDraftVersion(e.target.value)}
                    placeholder="Contoh: v2.1-Revisi"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Kemajuan / Rencana Perbaikan:
                </label>
                <textarea
                  rows={3}
                  value={editCatatan}
                  onChange={(e) => setEditCatatan(e.target.value)}
                  placeholder="Tuliskan catatan progres atau respon atas catatan pembimbing..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs leading-relaxed"
                />
              </div>

              {/* Action buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingChapter(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-lg transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Simpan Pembaruan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
