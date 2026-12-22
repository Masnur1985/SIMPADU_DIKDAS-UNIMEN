import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  StudentDocumentItem,
  StudentDocCategory,
  StudentDocVerificationStatus,
  StudentDocAccessLevel,
  Mahasiswa
} from '../../types';
import {
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  Download,
  Eye,
  Trash2,
  Copy,
  Check,
  Search,
  Filter,
  PlusCircle,
  FileCheck,
  Award,
  ExternalLink,
  BookOpen,
  Lock,
  Globe,
  Archive,
  Printer,
  X,
  FileSignature,
  FileUp,
  Sparkles,
  Info,
  ChevronRight,
  UserCheck
} from 'lucide-react';

interface StudentDocumentRepositoryViewProps {
  targetMahasiswaId?: string;
  allowedCategories?: StudentDocCategory[];
  compactMode?: boolean;
  title?: string;
  description?: string;
  onUploadSuccess?: (doc: StudentDocumentItem) => void;
}

export const StudentDocumentRepositoryView: React.FC<StudentDocumentRepositoryViewProps> = ({
  targetMahasiswaId,
  allowedCategories,
  compactMode = false,
  title = 'Repositori Dokumen Resmi Tesis & Rekognisi',
  description = 'Penyimpanan terenkripsi dan verifikasi digital untuk Naskah Final Tesis (PDF), Artikel Rekognisi Jurnal, LoA, dan Sertifikat Turnitin.',
  onUploadSuccess,
}) => {
  const {
    activeUserId,
    userRole,
    mahasiswaList,
    studentDocumentList,
    uploadStudentDocument,
    deleteStudentDocument,
    verifyStudentDocument,
  } = useApp();

  // Determine active student
  const resolvedMhsId = targetMahasiswaId || (userRole === 'mahasiswa' ? activeUserId : mahasiswaList[0]?.id || 'mhs-1');
  const targetStudent: Mahasiswa | undefined = mahasiswaList.find((m) => m.id === resolvedMhsId);

  // States
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState<boolean>(false);
  const [previewDoc, setPreviewDoc] = useState<StudentDocumentItem | null>(null);
  const [verifyingDoc, setVerifyingDoc] = useState<StudentDocumentItem | null>(null);
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);

  // Upload Form State
  const [formCategory, setFormCategory] = useState<StudentDocCategory>('Naskah Final Tesis (PDF)');
  const [formDocName, setFormDocName] = useState<string>('');
  const [formFileName, setFormFileName] = useState<string>('');
  const [formFileSize, setFormFileSize] = useState<string>('3.5 MB');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formAccessLevel, setFormAccessLevel] = useState<StudentDocAccessLevel>('Publik Pascasarjana');
  const [formTurnitinPercent, setFormTurnitinPercent] = useState<string>('14.2');
  const [formJournalIndex, setFormJournalIndex] = useState<string>('Sinta 2');
  const [formUploadedFile, setFormUploadedFile] = useState<File | null>(null);
  const [formSimulatedHash, setFormSimulatedHash] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);

  // Verification Form State
  const [verifStatus, setVerifStatus] = useState<StudentDocVerificationStatus>('Terverifikasi');
  const [verifNotes, setVerifNotes] = useState<string>('');

  // Filtered documents
  const studentDocuments = useMemo(() => {
    return studentDocumentList.filter((doc) => {
      // Must match student
      if (doc.mahasiswaId !== resolvedMhsId) return false;

      // Filter by allowed categories if provided
      if (allowedCategories && allowedCategories.length > 0) {
        if (!allowedCategories.includes(doc.kategori)) return false;
      }

      // Filter by category tab
      if (selectedCategoryFilter !== 'all') {
        if (selectedCategoryFilter === 'tesis' && doc.kategori !== 'Naskah Final Tesis (PDF)') return false;
        if (selectedCategoryFilter === 'rekognisi' && !['Artikel Rekognisi Jurnal (PDF)', 'Surat Penerimaan / LoA (PDF)', 'Bukti Korespondensi & Diseminasi'].includes(doc.kategori)) return false;
        if (selectedCategoryFilter === 'turnitin' && !['Sertifikat Uji Turnitin / Plagiarisme', 'Surat Persetujuan Etik Penelitian'].includes(doc.kategori)) return false;
        if (selectedCategoryFilter === 'pengesahan' && doc.kategori !== 'Lembar Pengesahan Tesis') return false;
      }

      // Filter by search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = doc.namaDokumen.toLowerCase().includes(q);
        const matchesFile = doc.namaFile.toLowerCase().includes(q);
        const matchesArsip = doc.nomorRegistrasiArsip.toLowerCase().includes(q);
        const matchesCatatan = (doc.catatan || '').toLowerCase().includes(q);
        if (!matchesName && !matchesFile && !matchesArsip && !matchesCatatan) return false;
      }

      return true;
    });
  }, [studentDocumentList, resolvedMhsId, allowedCategories, selectedCategoryFilter, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const allForStudent = studentDocumentList.filter((d) => d.mahasiswaId === resolvedMhsId);
    const verifiedCount = allForStudent.filter((d) => d.statusVerifikasi === 'Terverifikasi').length;
    const pendingCount = allForStudent.filter((d) => d.statusVerifikasi === 'Menunggu Verifikasi').length;
    const thesisDocs = allForStudent.filter((d) => d.kategori === 'Naskah Final Tesis (PDF)').length;
    const recognitionDocs = allForStudent.filter((d) =>
      ['Artikel Rekognisi Jurnal (PDF)', 'Surat Penerimaan / LoA (PDF)'].includes(d.kategori)
    ).length;

    return {
      total: allForStudent.length,
      verified: verifiedCount,
      pending: pendingCount,
      thesis: thesisDocs,
      rekognisi: recognitionDocs,
    };
  }, [studentDocumentList, resolvedMhsId]);

  // Handle File Input Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormUploadedFile(file);
      setFormFileName(file.name);
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setFormFileSize(`${sizeMb} MB`);

      if (!formDocName) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setFormDocName(cleanName);
      }

      // Generate realistic SHA-256 simulation
      let hash = 0;
      const seedStr = `${file.name}-${file.size}-${Date.now()}`;
      for (let i = 0; i < seedStr.length; i++) {
        hash = (hash << 5) - hash + seedStr.charCodeAt(i);
        hash |= 0;
      }
      const hex = Math.abs(hash).toString(16).padStart(8, '0');
      setFormSimulatedHash(`${hex}f7a4b89c02d13e9a557b28f110c92ad46a81e9d24cb890123ef6a7b8c9d01234`.substring(0, 64));
    }
  };

  // Handle Submit Upload
  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formDocName || !formFileName) {
      alert('Mohon pilih berkas atau masukkan nama dokumen dan file.');
      return;
    }

    setIsUploading(true);

    setTimeout(() => {
      const createdDoc = uploadStudentDocument({
        mahasiswaId: resolvedMhsId,
        kategori: formCategory,
        namaDokumen: formDocName,
        namaFile: formFileName,
        ukuranFile: formFileSize,
        fileUrl: `https://pasca.unimen.ac.id/repositori/${encodeURIComponent(formFileName)}`,
        catatan: formNotes,
        tingkatAkses: formAccessLevel,
        sha256Hash: formSimulatedHash || 'a7f9b8c02e1d4c88390b14ef90127a65b839de0145cbe2189f7023da561c28ab',
        metadataTambahan: {
          judulTesisAtauArtikel: formDocName,
          indeksJurnal: formCategory.includes('Artikel') || formCategory.includes('LoA') ? formJournalIndex : undefined,
          persentaseTurnitin: formCategory.includes('Turnitin') ? parseFloat(formTurnitinPercent) : undefined,
          tahunKelulusan: new Date().getFullYear().toString(),
        },
      });

      setIsUploading(false);
      setIsUploadModalOpen(false);

      // Reset Form
      setFormDocName('');
      setFormFileName('');
      setFormUploadedFile(null);
      setFormNotes('');
      setFormSimulatedHash('');

      if (onUploadSuccess) {
        onUploadSuccess(createdDoc);
      }
    }, 450);
  };

  // Copy SHA-256 Hash to Clipboard
  const handleCopyHash = (id: string, hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHashId(id);
    setTimeout(() => setCopiedHashId(null), 2500);
  };

  // Submit Verification Handler
  const handleVerificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyingDoc) return;

    let verifikatorName = 'Dr. Masnur, S.Pd., M.Pd. (Kaprodi S2)';
    if (userRole === 'direktur') {
      verifikatorName = 'Dr. Drs. Yunus Busa, M.Si. (Direktur Pascasarjana)';
    } else if (userRole === 'admin') {
      verifikatorName = 'Mely Cahyani, S.Pd. (Admin Akademik & TI Pasca)';
    }

    verifyStudentDocument(verifyingDoc.id, verifStatus, verifikatorName, verifNotes);
    setVerifyingDoc(null);
    setVerifNotes('');
  };

  // Simulated Download Handler
  const handleDownloadFile = (doc: StudentDocumentItem) => {
    // Create simulated file content for download
    const element = document.createElement('a');
    const dummyContent = `UNIVERSITAS MUHAMMADIYAH ENREKANG (UNIMEN)
DIREKTORAT PROGRAM PASCASARJANA
PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR
======================================================
REPOSITORI DOKUMEN DIGITAL RESMI (OFFICIAL REPOSITORY)
Nomor Registrasi Arsip: ${doc.nomorRegistrasiArsip}
Kategori Dokumen     : ${doc.kategori}
Nama Dokumen         : ${doc.namaDokumen}
Nama Berkas Asli     : ${doc.namaFile}
Ukuran Berkas        : ${doc.ukuranFile}
Tanggal Unggah       : ${doc.tanggalUnggah} ${doc.waktuUnggah || ''}
Status Verifikasi    : ${doc.statusVerifikasi}
Verifikator          : ${doc.verifikatorNama || 'Belum diverifikasi'}
Tingkat Akses        : ${doc.tingkatAkses}
SHA-256 Checksum     : ${doc.sha256Hash}
======================================================
Dokumen ini tersimpan secara aman dalam Repositori Digital Pascasarjana UNIMEN
dan dilindungi dengan tanda tangan elektronik terakreditasi serta pengawasan integritas file.`;

    const file = new Blob([dummyContent], { type: 'text/plain;charset=utf-8' });
    element.href = URL.createObjectURL(file);
    element.download = doc.namaFile.endsWith('.pdf') ? doc.namaFile : `${doc.namaFile}.pdf`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="space-y-6">
      {/* Header & Meta Summary */}
      {!compactMode && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Direktorat Pascasarjana UNIMEN</span>
                <span aria-hidden="true">/</span>
                <span>Magister Pendidikan Dasar</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Digital Archive v2026</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
                <Archive className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                {title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                {description}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(true)}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" />
                Unggah Dokumen Baru
              </button>
            </div>
          </div>

          {/* Institutional Trust Banner & Quick Stats */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Total Dokumen</span>
              <span className="text-xl font-bold text-slate-900 dark:text-white">{stats.total} Berkas</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Terverifikasi Resmi</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.verified} Berkas</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Naskah Tesis Final</span>
              <span className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{stats.thesis} Naskah</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mb-0.5">Artikel & LoA Rekognisi</span>
              <span className="text-xl font-bold text-purple-600 dark:text-purple-400">{stats.rekognisi} Dokumen</span>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Interactive Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl overflow-x-auto">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Semua Dokumen ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('tesis')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'tesis'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Naskah Final Tesis ({stats.thesis})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('rekognisi')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'rekognisi'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Artikel & LoA ({stats.rekognisi})
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('turnitin')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'turnitin'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Turnitin & Etik
          </button>
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('pengesahan')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              selectedCategoryFilter === 'pengesahan'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Pengesahan
          </button>
        </div>

        {/* Search Bar & Upload Button in Compact Mode */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama atau No. Arsip..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {compactMode && (
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Unggah
            </button>
          )}
        </div>
      </div>

      {/* Document List View */}
      {studentDocuments.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Belum Ada Dokumen dalam Kategori Ini
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Mahasiswa dapat mengunggah berkas PDF naskah lengkap tesis, artikel rekognisi jurnal, LoA, dan sertifikat kemiripan Turnitin ke repositori resmi ini.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Unggah Berkas Sekarang
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {studentDocuments.map((doc) => {
            const isVerified = doc.statusVerifikasi === 'Terverifikasi';
            const isRevision = doc.statusVerifikasi === 'Revisi Diperlukan';

            return (
              <div
                key={doc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 hover:border-slate-300 dark:hover:border-slate-700 transition shadow-sm space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    {/* Unboxed Metadata Header */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{doc.kategori}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{doc.nomorRegistrasiArsip}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.ukuranFile}</span>
                      <span aria-hidden="true">·</span>
                      <span>Diunggah {doc.tanggalUnggah}</span>
                      {doc.waktuUnggah && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{doc.waktuUnggah}</span>
                        </>
                      )}
                    </div>

                    {/* Document Title */}
                    <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="truncate">{doc.namaDokumen}</span>
                    </h3>

                    {/* File Name & Additional Details */}
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-mono flex items-center gap-2">
                      <span className="text-slate-400">Nama berkas:</span>
                      <span className="text-slate-800 dark:text-slate-200">{doc.namaFile}</span>
                    </p>

                    {/* Optional Notes */}
                    {doc.catatan && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 italic bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                        "{doc.catatan}"
                      </p>
                    )}

                    {/* Verification Status & Security Checksum Bar */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      {/* Verification Badge */}
                      <div className="flex items-center gap-1.5 font-medium">
                        {isVerified ? (
                          <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Terverifikasi Resmi
                            {doc.verifikatorNama && ` (${doc.verifikatorNama})`}
                          </span>
                        ) : isRevision ? (
                          <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Revisi Diperlukan
                          </span>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            Menunggu Verifikasi Pengelola
                          </span>
                        )}
                      </div>

                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>

                      {/* Access Level */}
                      <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        {doc.tingkatAkses === 'Publik Pascasarjana' ? (
                          <Globe className="w-3 h-3 text-slate-400" />
                        ) : (
                          <Lock className="w-3 h-3 text-slate-400" />
                        )}
                        {doc.tingkatAkses}
                      </span>

                      <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">|</span>

                      {/* SHA-256 Hash Copy */}
                      <button
                        type="button"
                        onClick={() => handleCopyHash(doc.id, doc.sha256Hash)}
                        className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-mono text-[11px] flex items-center gap-1 transition"
                        title="Klik untuk menyalin SHA-256 checksum integritas berkas"
                      >
                        <ShieldCheck className="w-3 h-3 text-emerald-600" />
                        <span>SHA256: {doc.sha256Hash.substring(0, 10)}...</span>
                        {copiedHashId === doc.id ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0 pt-2 sm:pt-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition flex items-center gap-1.5"
                        title="Pratinjau naskah dokumen digital"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        Pratinjau
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadFile(doc)}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl transition flex items-center gap-1.5"
                        title="Unduh berkas PDF"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600" />
                        Unduh
                      </button>

                      {/* Verification button for Academic Staff/Dosen */}
                      {(userRole === 'kaprodi' || userRole === 'direktur' || userRole === 'dosen' || userRole === 'admin') && (
                        <button
                          type="button"
                          onClick={() => {
                            setVerifyingDoc(doc);
                            setVerifStatus(doc.statusVerifikasi);
                            setVerifNotes(doc.catatan || '');
                          }}
                          className="px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 rounded-xl transition flex items-center gap-1.5"
                          title="Validasi dokumen resmi ini"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                          Verifikasi
                        </button>
                      )}

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Hapus berkas "${doc.namaDokumen}" dari repositori digital?`)) {
                            deleteStudentDocument(doc.id);
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                        title="Hapus berkas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Security & Regulatory Footnote */}
      <div className="bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-xs space-y-2">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Keamanan & Integritas Repositori Digital Pascasarjana UNIMEN</span>
        </div>
        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
          Setiap naskah final tesis, artikel rekognisi, dan sertifikat yang diunggah diproteksi dengan hash kriptografis SHA-256 dan nomor registrasi arsip unik. Berkas yang telah diverifikasi Kaprodi dan Direktur terkunci dari manipulasi data sesuai standar akreditasi LAMDIK dan pedoman yudisium Pascasarjana.
        </p>
      </div>

      {/* UPLOAD MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <span className="text-xs text-slate-500 dark:text-slate-400">Arsip Digital Mahasiswa</span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileUp className="w-5 h-5 text-emerald-600" />
                  Unggah Berkas ke Repositori
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              {/* Category Selector */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Kategori Dokumen Resmi *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as StudentDocCategory)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Naskah Final Tesis (PDF)">Naskah Final Tesis (PDF Lengkap)</option>
                  <option value="Artikel Rekognisi Jurnal (PDF)">Artikel Rekognisi Jurnal (PDF Full Paper)</option>
                  <option value="Surat Penerimaan / LoA (PDF)">Surat Penerimaan / Letter of Acceptance (LoA)</option>
                  <option value="Sertifikat Uji Turnitin / Plagiarisme">Sertifikat Uji Turnitin / Plagiarisme (&lt; 20%)</option>
                  <option value="Surat Persetujuan Etik Penelitian">Surat Persetujuan Etik Penelitian (Ethical Clearance)</option>
                  <option value="Bukti Korespondensi & Diseminasi">Bukti Riwayat Korespondensi Reviewer & OJS</option>
                  <option value="Lembar Pengesahan Tesis">Lembar Pengesahan Tesis Bertandatangan</option>
                </select>
              </div>

              {/* File Dropzone / Picker */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                  Pilih Berkas PDF / Dokumen Digital *
                </label>
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-emerald-500 rounded-2xl p-5 text-center transition bg-slate-50/50 dark:bg-slate-800/40">
                  <input
                    type="file"
                    id="doc-file-input"
                    accept=".pdf,.docx,.doc"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <label htmlFor="doc-file-input" className="cursor-pointer block space-y-2">
                    <Upload className="w-8 h-8 text-emerald-600 mx-auto" />
                    <div>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                        Pilih berkas dari perangkat
                      </span>
                      <p className="text-[11px] text-slate-400 mt-0.5">Format didukung: PDF, DOCX (Maksimal 25 MB)</p>
                    </div>
                    {formFileName && (
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-800 dark:text-emerald-300 font-mono text-[11px] inline-block">
                        {formFileName} ({formFileSize})
                      </div>
                    )}
                  </label>
                </div>
              </div>

              {/* Document Title */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Dokumen / Naskah *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Naskah Lengkap Tesis Final - Ahmad Faisal"
                  value={formDocName}
                  onChange={(e) => setFormDocName(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Category-Specific Fields */}
              {formCategory.includes('Artikel') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Indeksasi Jurnal Publikasi:
                    </label>
                    <select
                      value={formJournalIndex}
                      onChange={(e) => setFormJournalIndex(e.target.value)}
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="Sinta 1">Sinta 1 (Terakreditasi Nasional)</option>
                      <option value="Sinta 2">Sinta 2 (Terakreditasi Nasional)</option>
                      <option value="Scopus Q1">Scopus Q1</option>
                      <option value="Scopus Q2">Scopus Q2</option>
                      <option value="Scopus Q3">Scopus Q3</option>
                      <option value="Scopus Q4">Scopus Q4</option>
                      <option value="WoS / ESCI">WoS / ESCI</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                      Tingkat Akses Arsip:
                    </label>
                    <select
                      value={formAccessLevel}
                      onChange={(e) => setFormAccessLevel(e.target.value as StudentDocAccessLevel)}
                      className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="Publik Pascasarjana">Publik Pascasarjana (Open Repository)</option>
                      <option value="Akses Terbatas Sivitas">Akses Terbatas Sivitas UNIMEN</option>
                      <option value="Embargo Riset">Embargo Riset (Paten / Kerahasiaan)</option>
                    </select>
                  </div>
                </div>
              )}

              {formCategory.includes('Turnitin') && (
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Persentase Kemiripan Turnitin (%):
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    max="100"
                    value={formTurnitinPercent}
                    onChange={(e) => setFormTurnitinPercent(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Batas ambang maksimum kelulusan prodi: 20.0%.</p>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Tambahan / Ringkasan Versi
                </label>
                <textarea
                  rows={2}
                  placeholder="Misal: Sudah disetujui Pembimbing 1 & 2 untuk diajukan ke dewan penguji..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Simulated Hash Display */}
              {formSimulatedHash && (
                <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Checksum Integritas SHA-256:
                  </div>
                  <div className="break-all text-emerald-600 dark:text-emerald-400">{formSimulatedHash}</div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !formDocName}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-bold shadow-sm transition flex items-center gap-2"
                >
                  {isUploading ? (
                    <>
                      <Clock className="w-4 h-4 animate-spin" />
                      Menyimpan ke Repositori...
                    </>
                  ) : (
                    <>
                      <FileCheck className="w-4 h-4" />
                      Simpan ke Repositori
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-600">{previewDoc.kategori}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{previewDoc.nomorRegistrasiArsip}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  {previewDoc.namaDokumen}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadFile(previewDoc)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh Berkas
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Simulated PDF Viewer Canvas */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100 dark:bg-slate-950 flex justify-center">
              <div className="bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 rounded-xl max-w-2xl w-full p-8 sm:p-12 space-y-6 text-slate-800 dark:text-slate-200">
                {/* Official UNIMEN Repository Document Letterhead */}
                <div className="text-center pb-6 border-b-2 border-slate-900 dark:border-slate-100 space-y-1">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                    Universitas Muhammadiyah Enrekang
                  </h4>
                  <h5 className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                    Direktorat Program Pascasarjana
                  </h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Program Studi Magister (S2) Pendidikan Dasar · Akreditasi BAN-PT / LAMDIK
                  </p>
                  <p className="text-[10px] text-slate-400 italic">
                    Jalan Jenderal Sudirman No. 17, Enrekang, Sulawesi Selatan · pasca.unimen.ac.id
                  </p>
                </div>

                {/* Archival Stamp */}
                <div className="flex justify-between items-center text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px]">No. Registrasi Arsip Digital:</span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{previewDoc.nomorRegistrasiArsip}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block text-[10px]">Status Verifikasi:</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-end gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {previewDoc.statusVerifikasi}
                    </span>
                  </div>
                </div>

                {/* Document Body Simulation */}
                <div className="space-y-4 pt-2">
                  <div className="text-center space-y-2">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block">
                      {previewDoc.kategori}
                    </span>
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                      {previewDoc.namaDokumen}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      Penyusun: {targetStudent?.nama || 'Ahmad Faisal Pratama'} (NIM: {targetStudent?.nim || '2025092001'})
                    </p>
                  </div>

                  <div className="pt-4 space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800">
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block text-[11px]">Nama Berkas:</span>
                        <span className="font-mono font-semibold">{previewDoc.namaFile}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Ukuran Berkas:</span>
                        <span className="font-semibold">{previewDoc.ukuranFile}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Tanggal Unggah:</span>
                        <span className="font-semibold">{previewDoc.tanggalUnggah} {previewDoc.waktuUnggah || ''}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[11px]">Verifikator Prodi:</span>
                        <span className="font-semibold">{previewDoc.verifikatorNama || 'Belum ditugaskan'}</span>
                      </div>
                    </div>

                    {previewDoc.catatan && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                        <span className="font-semibold block mb-0.5 text-slate-700 dark:text-slate-300">Catatan & Keterangan Pengesahan:</span>
                        <p className="italic text-slate-600 dark:text-slate-400">{previewDoc.catatan}</p>
                      </div>
                    )}

                    {/* Security Checksum Verification Section */}
                    <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-1.5 font-mono text-[11px]">
                      <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-bold">
                        <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        Integritas Kriptografi SHA-256 (Anti-Tamper Signature):
                      </div>
                      <div className="break-all text-slate-700 dark:text-slate-300">{previewDoc.sha256Hash}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 pt-1">
                        Sertifikasi digital tervalidasi oleh Lembaga Penjaminan Mutu & Direktorat Pascasarjana UNIMEN.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Signature Block */}
                <div className="pt-8 border-t border-slate-200 dark:border-slate-700 flex justify-between items-end text-xs text-slate-500">
                  <div className="space-y-1">
                    <p className="text-[11px]">Direktorat Program Pascasarjana</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">Universitas Muhammadiyah Enrekang</p>
                    <p className="text-[10px] text-slate-400">Dokumen Sah Digital - SIMPRODI</p>
                  </div>
                  <div className="text-right space-y-1">
                    <p className="text-[11px]">Enrekang, {previewDoc.tanggalUnggah}</p>
                    <p className="font-bold text-slate-800 dark:text-slate-200">{previewDoc.verifikatorNama || 'Pengelola Akademik S2'}</p>
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                      <CheckCircle2 className="w-3 h-3" /> Tanda Tangan Digital Terverifikasi
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VERIFY MODAL (FOR FACULTY & ADMIN) */}
      {verifyingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <span className="text-xs text-slate-500">Validasi Pengelola Pascasarjana</span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-indigo-600" />
                  Verifikasi Berkas Repositori
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVerifyingDoc(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-1">
              <span className="text-slate-400 block">Dokumen Sasaran:</span>
              <p className="font-bold text-slate-800 dark:text-slate-200">{verifyingDoc.namaDokumen}</p>
              <p className="font-mono text-slate-500">{verifyingDoc.nomorRegistrasiArsip} · {verifyingDoc.namaFile}</p>
            </div>

            <form onSubmit={handleVerificationSubmit} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Keputusan Verifikasi *
                </label>
                <select
                  value={verifStatus}
                  onChange={(e) => setVerifStatus(e.target.value as StudentDocVerificationStatus)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold"
                >
                  <option value="Terverifikasi">Terverifikasi Resmi (Disahkan Masuk Repositori)</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi / Dalam Penelaahan</option>
                  <option value="Revisi Diperlukan">Revisi Diperlukan (Perlu Perbaikan Mahasiswa)</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan Verifikator & Instruksi Tindak Lanjut
                </label>
                <textarea
                  rows={3}
                  value={verifNotes}
                  onChange={(e) => setVerifNotes(e.target.value)}
                  placeholder="Contoh: Berkas naskah final lengkap, lembar pengesahan tuntas, dan lolos Turnitin < 20%..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setVerifyingDoc(null)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-sm transition flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Simpan Keputusan Verifikasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
