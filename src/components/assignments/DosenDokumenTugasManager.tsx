import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { DokumenTugasKuliah, KategoriTugasKuliah, MataKuliah } from '../../types';
import {
  FileText,
  Upload,
  Download,
  Eye,
  Edit2,
  Trash2,
  PlusCircle,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Clock,
  Award,
  BookOpen,
  Users,
  Layers,
  FileCheck,
  AlertCircle,
  ExternalLink,
  Sparkles,
  Printer,
  X,
  FileSpreadsheet,
  Check,
  Lock
} from 'lucide-react';
import {
  hasInstrumenFilePayload,
  isInstrumenSoalUploadedByDosen,
  downloadDataUrlFile
} from '../../utils/documentAccess';

interface DosenDokumenTugasManagerProps {
  currentDosenId: string;
  selectedCourseKode?: string;
  onSelectCourseKode?: (kode: string) => void;
}

export const DosenDokumenTugasManager: React.FC<DosenDokumenTugasManagerProps> = ({
  currentDosenId,
  selectedCourseKode,
  onSelectCourseKode
}) => {
  const {
    dosenList,
    mataKuliahList,
    dokumenTugasKuliahList,
    tambahDokumenTugasKuliah,
    updateDokumenTugasKuliah,
    hapusDokumenTugasKuliah,
    catatUnduhanDokumenTugas,
    unggahanTugasList,
  } = useApp();

  const currentDosen = dosenList.find((d) => d.id === currentDosenId) || dosenList[0];

  // Assigned courses for this lecturer
  const myAssignedCourses = useMemo(() => {
    return mataKuliahList.filter(
      (m) =>
        (m.dosenPengampuIds || []).includes(currentDosen.id) ||
        m.koordinatorId === currentDosen.id
    );
  }, [mataKuliahList, currentDosen.id]);

  const [activeCourseFilter, setActiveCourseFilter] = useState<string>(
    selectedCourseKode || myAssignedCourses[0]?.kode || 'all'
  );
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | KategoriTugasKuliah>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for Upload / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [formCourseKode, setFormCourseKode] = useState<string>(myAssignedCourses[0]?.kode || 'MKPKP011301');
  const [formKategori, setFormKategori] = useState<KategoriTugasKuliah>('Individu');
  const [formJudul, setFormJudul] = useState('');
  const [formDeskripsi, setFormDeskripsi] = useState('');
  const [formPertemuan, setFormPertemuan] = useState<number>(3);
  const [formTenggatWaktu, setFormTenggatWaktu] = useState<string>('2026-11-20T23:59');
  const [formBobotPersen, setFormBobotPersen] = useState<number>(15);
  const [formCpmkTarget, setFormCpmkTarget] = useState<string>('CPMK-1, CPMK-2');
  const [formNamaFile, setFormNamaFile] = useState<string>('');
  const [formUkuranFile, setFormUkuranFile] = useState<string>('');
  const [formFileData, setFormFileData] = useState<string>('');
  const [formExistingFileUrl, setFormExistingFileUrl] = useState<string>('');
  const [formTautanEksternal, setFormTautanEksternal] = useState<string>('');
  const [formStatus, setFormStatus] = useState<'Aktif' | 'Draft'>('Aktif');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<DokumenTugasKuliah | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Filtered documents
  const filteredDocs = useMemo(() => {
    return dokumenTugasKuliahList.filter((doc) => {
      const matchCourse = activeCourseFilter === 'all' || doc.mataKuliahKode === activeCourseFilter;
      const matchCategory = selectedCategoryFilter === 'all' || doc.kategori === selectedCategoryFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        doc.judul.toLowerCase().includes(q) ||
        doc.deskripsi.toLowerCase().includes(q) ||
        doc.namaFile.toLowerCase().includes(q) ||
        doc.mataKuliahNama.toLowerCase().includes(q);
      return matchCourse && matchCategory && matchSearch;
    });
  }, [dokumenTugasKuliahList, activeCourseFilter, selectedCategoryFilter, searchQuery]);

  // Assessment coverage categories
  const categoriesList: KategoriTugasKuliah[] = ['Individu', 'Kelompok', 'UTS', 'UAS', 'Proyek', 'Praktik'];

  const categoryCoverage = useMemo(() => {
    const targetCourse = activeCourseFilter === 'all' ? myAssignedCourses[0]?.kode : activeCourseFilter;
    const courseDocs = dokumenTugasKuliahList.filter(
      (d) => d.mataKuliahKode === targetCourse && isInstrumenSoalUploadedByDosen(d)
    );
    const covered = categoriesList.filter((cat) => courseDocs.some((d) => d.kategori === cat));
    return {
      coveredCount: covered.length,
      totalCount: categoriesList.length,
      isComplete: covered.length === categoriesList.length,
      coveredList: covered
    };
  }, [dokumenTugasKuliahList, activeCourseFilter, myAssignedCourses]);

  const handleOpenAddModal = (presetCategory?: KategoriTugasKuliah) => {
    setEditingDocId(null);
    const defaultCourse = activeCourseFilter !== 'all' ? activeCourseFilter : (myAssignedCourses[0]?.kode || 'MKPKP011301');
    setFormCourseKode(defaultCourse);
    setFormKategori(presetCategory || 'Individu');
    setFormJudul('');
    setFormDeskripsi('');
    setFormPertemuan(presetCategory === 'UTS' ? 8 : presetCategory === 'UAS' ? 16 : 4);
    setFormTenggatWaktu('2026-11-25T23:59');
    setFormBobotPersen(presetCategory === 'UTS' || presetCategory === 'UAS' ? 25 : 15);
    setFormCpmkTarget('CPMK-1, CPMK-2');
    setFormNamaFile('');
    setFormUkuranFile('');
    setFormFileData('');
    setFormExistingFileUrl('');
    setFormTautanEksternal('');
    setFormStatus('Aktif');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (doc: DokumenTugasKuliah) => {
    setEditingDocId(doc.id);
    setFormCourseKode(doc.mataKuliahKode);
    setFormKategori(doc.kategori);
    setFormJudul(doc.judul);
    setFormDeskripsi(doc.deskripsi);
    setFormPertemuan(doc.pertemuan || 4);
    setFormTenggatWaktu(doc.tenggatWaktu || '2026-11-25T23:59');
    setFormBobotPersen(doc.bobotPersen || 15);
    setFormCpmkTarget((doc.cpmkTarget || []).join(', '));
    setFormNamaFile(doc.namaFile || '');
    setFormUkuranFile(doc.ukuranFile || '');
    setFormFileData(doc.fileData || '');
    setFormExistingFileUrl(doc.fileUrl || '');
    setFormTautanEksternal(doc.tautanEksternal || '');
    setFormStatus(doc.status === 'Ditutup' ? 'Aktif' : doc.status);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormNamaFile(file.name);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setFormUkuranFile(`${sizeMB} MB`);

      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        setFormFileData(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formJudul.trim()) {
      setFormError('Judul instrumen soal / panduan tugas wajib diisi.');
      return;
    }

    const hasUploadedPayload = Boolean(
      (formFileData && formNamaFile.trim()) ||
        formTautanEksternal.trim() ||
        (formExistingFileUrl && formNamaFile.trim())
    );

    if (formStatus === 'Aktif' && !hasUploadedPayload) {
      setFormError('Untuk status Aktif (dapat dilihat & diunduh user), Anda wajib mengunggah berkas instrumen soal atau menyertakan tautan berkas. Pilih "Draft" jika baru menyimpan rancangan.');
      return;
    }

    const course = mataKuliahList.find((m) => m.kode === formCourseKode) || myAssignedCourses[0];
    const cpmks = formCpmkTarget
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const finalNamaFile = formNamaFile.trim();
    const finalUkuranFile = formUkuranFile.trim() || (finalNamaFile ? '1.8 MB' : '');
    const cleanTautan = formTautanEksternal.trim() || undefined;
    const cleanFileUrl = formExistingFileUrl || cleanTautan;

    if (editingDocId) {
      updateDokumenTugasKuliah(editingDocId, {
        mataKuliahKode: formCourseKode,
        mataKuliahNama: course?.nama || 'Mata Kuliah Pascasarjana',
        kategori: formKategori,
        judul: formJudul.trim(),
        deskripsi: formDeskripsi.trim(),
        pertemuan: Number(formPertemuan),
        tenggatWaktu: formTenggatWaktu,
        bobotPersen: Number(formBobotPersen),
        cpmkTarget: cpmks,
        namaFile: finalNamaFile,
        ukuranFile: finalUkuranFile,
        fileData: formFileData || undefined,
        fileUrl: cleanFileUrl,
        tautanEksternal: cleanTautan,
        status: formStatus
      });
      setActionNotice(
        formStatus === 'Aktif'
          ? `Dokumen instrumen "${formJudul}" berhasil diperbarui dan dapat diunduh user.`
          : `Rancangan "${formJudul}" disimpan sebagai Draft (terkunci sampai berkas diunggah).`
      );
    } else {
      tambahDokumenTugasKuliah({
        mataKuliahKode: formCourseKode,
        mataKuliahNama: course?.nama || 'Mata Kuliah Pascasarjana',
        dosenId: currentDosen.id,
        dosenNama: `${currentDosen.nama}, ${currentDosen.gelar}`,
        dosenNidn: currentDosen.nidn,
        kategori: formKategori,
        judul: formJudul.trim(),
        deskripsi: formDeskripsi.trim(),
        pertemuan: Number(formPertemuan),
        tenggatWaktu: formTenggatWaktu,
        bobotPersen: Number(formBobotPersen),
        cpmkTarget: cpmks,
        namaFile: finalNamaFile,
        ukuranFile: finalUkuranFile,
        fileData: formFileData || undefined,
        fileUrl: cleanFileUrl,
        tautanEksternal: cleanTautan,
        status: formStatus
      });
      setActionNotice(
        formStatus === 'Aktif'
          ? `Dokumen instrumen kategori ${formKategori} berhasil diunggah dan disinkronkan ke mahasiswa & Kaprodi.`
          : `Slot instrumen "${formJudul}" disimpan sebagai Draft (belum dapat dilihat/diunduh sebelum diunggah).`
      );
    }

    setFormError(null);
    setIsModalOpen(false);
    setTimeout(() => setActionNotice(null), 4500);
  };

  const handleDeleteConfirmed = (doc: DokumenTugasKuliah) => {
    hapusDokumenTugasKuliah(doc.id);
    setConfirmDeleteId(null);
    setActionNotice('Dokumen tugas berhasil dihapus.');
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleDownloadDoc = (doc: DokumenTugasKuliah) => {
    if (!hasInstrumenFilePayload(doc)) {
      setActionNotice(`Berkas instrumen "${doc.judul}" belum diunggah sehingga belum tersedia untuk diunduh.`);
      setTimeout(() => setActionNotice(null), 4000);
      return;
    }
    catatUnduhanDokumenTugas(doc.id);
    if (doc.fileData && doc.fileData.startsWith('data:')) {
      downloadDataUrlFile(doc.fileData, doc.namaFile);
    } else if (doc.fileUrl || doc.tautanEksternal) {
      const targetUrl = doc.fileUrl || doc.tautanEksternal || '';
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      // Create clean text representation as downloadable document
      const docContent = `========================================================================
UNIVERSITAS MUHAMMADIYAH ENREKANG - DIREKTORAT PASCASARJANA
PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR
========================================================================
DOKUMEN RESMI PENUGASAN PERKULIAHAN BERBASIS OUTCOME-BASED EDUCATION (OBE)
------------------------------------------------------------------------
Mata Kuliah     : [${doc.mataKuliahKode}] ${doc.mataKuliahNama}
Dosen Pengampu  : ${doc.dosenNama} (NIDN: ${doc.dosenNidn || '-'})
Kategori Asesmen: ${doc.kategori.toUpperCase()}
Pertemuan Ke    : ${doc.pertemuan ? `Pertemuan ${doc.pertemuan}` : '-'}
Bobot Nilai     : ${doc.bobotPersen ? `${doc.bobotPersen}%` : '-'}
Tenggat Waktu   : ${doc.tenggatWaktu.replace('T', ' ')} WITA
Capaian CPMK    : ${(doc.cpmkTarget || []).join(', ') || 'CPMK Mata Kuliah'}
------------------------------------------------------------------------
JUDUL PENUGASAN:
${doc.judul}

PETUNJUK & INSTRUKSI PENGERJAAN:
${doc.deskripsi}

KETENTUAN PENGUMPULAN:
1. Naskah jawaban / laporan diunggah melalui Portal Mahasiswa SIMPRODI S2 Dikdas.
2. Format file: PDF/Word/Excel sesuai petunjuk dosen pengampu.
3. Kepatuhan integritas akademik: similarity Turnitin maksimal 20%.

Diterbitkan secara digital oleh Dosen Pengampu Pascasarjana UNIMEN.
Tanggal Unggah: ${doc.tanggalUnggah} (${doc.waktuUnggah})
========================================================================`;

      const blob = new Blob([docContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.namaFile.endsWith('.txt') ? doc.namaFile : `${doc.namaFile}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const getCategoryTheme = (cat: KategoriTugasKuliah) => {
    switch (cat) {
      case 'Individu':
        return {
          pill: 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
          badge: 'bg-blue-500 text-white',
          border: 'hover:border-blue-400 dark:hover:border-blue-600',
          label: 'Tugas Individu'
        };
      case 'Kelompok':
        return {
          pill: 'bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
          badge: 'bg-indigo-500 text-white',
          border: 'hover:border-indigo-400 dark:hover:border-indigo-600',
          label: 'Tugas Kelompok'
        };
      case 'UTS':
        return {
          pill: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
          badge: 'bg-amber-500 text-white',
          border: 'hover:border-amber-400 dark:hover:border-amber-600',
          label: 'Ujian Tengah Semester (UTS)'
        };
      case 'UAS':
        return {
          pill: 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
          badge: 'bg-rose-500 text-white',
          border: 'hover:border-rose-400 dark:hover:border-rose-600',
          label: 'Ujian Akhir Semester (UAS)'
        };
      case 'Proyek':
        return {
          pill: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
          badge: 'bg-emerald-500 text-white',
          border: 'hover:border-emerald-400 dark:hover:border-emerald-600',
          label: 'Tugas Proyek (PjBL)'
        };
      case 'Praktik':
        return {
          pill: 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border-purple-200 dark:border-purple-800',
          badge: 'bg-purple-500 text-white',
          border: 'hover:border-purple-400 dark:hover:border-purple-600',
          label: 'Praktik / Praktikum'
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Notice Alert */}
      {actionNotice && (
        <div className="p-4 rounded-2xl bg-teal-500/15 border border-teal-500/40 text-teal-900 dark:text-teal-200 text-xs font-bold flex items-center justify-between gap-3 shadow-md animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-teal-700 dark:text-teal-300 hover:opacity-75">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner & Upload CTA */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-teal-800 via-emerald-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-700/60 text-teal-200 text-xs font-bold border border-teal-500/30">
              Modul Dokumen Asesmen Perkuliahan OBE
            </span>
            <span className="text-xs text-teal-200 font-mono">Dosen: {currentDosen.nama}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black mt-2 tracking-tight">
            Unggah Dokumen Tugas & Soal Ujian Kuliah
          </h2>
          <p className="text-xs sm:text-sm text-teal-100/90 mt-1 max-w-2xl">
            Sediakan dokumen panduan, lembar soal, dan modul untuk 6 komponen asesmen (<strong>Individu, Kelompok, UTS, UAS, Proyek, Praktik</strong>). Berkas dapat diunduh mahasiswa serta terverifikasi langsung oleh Kaprodi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            className="px-4 py-2.5 rounded-2xl bg-white text-teal-900 font-extrabold text-xs shadow-lg hover:bg-teal-50 transition flex items-center gap-2 cursor-pointer active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-teal-600" />
            <span>+ Unggah Dokumen Tugas Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Cards: Kelengkapan 6 Kategori Asesmen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Dokumen</span>
            <span className="text-lg font-black text-slate-900 dark:text-white">
              {filteredDocs.length} Dokumen
            </span>
            <span className="text-[10px] text-slate-500 block">Tersedia untuk Mahasiswa</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 shrink-0">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Kelengkapan 6 Asesmen</span>
            <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {categoryCoverage.coveredCount} / {categoryCoverage.totalCount} Kategori
            </span>
            <span className="text-[10px] text-slate-500 block">
              {categoryCoverage.isComplete ? '100% Lengkap (OBE)' : 'Perlu Tambah Kategori'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Total Unduhan</span>
            <span className="text-lg font-black text-blue-600 dark:text-blue-400">
              {filteredDocs.reduce((sum, d) => sum + (d.jumlahUnduhan || 0), 0)} Kali
            </span>
            <span className="text-[10px] text-slate-500 block">Diunduh Mahasiswa</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Respon Mahasiswa</span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-400">
              {unggahanTugasList.filter((u) => myAssignedCourses.some((c) => c.kode === u.mataKuliahKode)).length} Tugas Masuk
            </span>
            <span className="text-[10px] text-slate-500 block">Portofolio Tugas Terkumpul</span>
          </div>
        </div>
      </div>

      {/* Filter Toolbar: Course, Category, & Search */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Course Selector Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 shrink-0">Mata Kuliah:</span>
            <select
              value={activeCourseFilter}
              onChange={(e) => {
                setActiveCourseFilter(e.target.value);
                if (onSelectCourseKode && e.target.value !== 'all') {
                  onSelectCourseKode(e.target.value);
                }
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Semua Mata Kuliah Diampu ({myAssignedCourses.length})</option>
              {myAssignedCourses.map((c) => (
                <option key={c.kode} value={c.kode}>
                  [{c.kode}] {c.nama} ({c.sks} SKS)
                </option>
              ))}
            </select>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari judul tugas, soal, atau berkas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        {/* 6 Assessment Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSelectedCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
              selectedCategoryFilter === 'all'
                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Semua Asesmen ({dokumenTugasKuliahList.length})
          </button>
          {categoriesList.map((cat) => {
            const count = dokumenTugasKuliahList.filter(
              (d) =>
                d.kategori === cat &&
                (activeCourseFilter === 'all' || d.mataKuliahKode === activeCourseFilter)
            ).length;
            const theme = getCategoryTheme(cat);

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap flex items-center gap-1.5 ${
                  selectedCategoryFilter === cat
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                <span>{cat}</span>
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 text-current font-mono">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Documents Grid */}
      {filteredDocs.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <Upload className="w-10 h-10 mx-auto text-slate-400 opacity-60" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            Belum ada dokumen tugas terunggah
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Unggah naskah soal, modul praktik, panduan tugas individu, kelompok, UTS, UAS, atau proyek untuk memfasilitasi mahasiswa mengunduh dan mengerjakan tugas perkuliahan.
          </p>
          <button
            type="button"
            onClick={() => handleOpenAddModal(selectedCategoryFilter !== 'all' ? selectedCategoryFilter : 'Individu')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> Unggah Dokumen Tugas Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => {
            const theme = getCategoryTheme(doc.kategori);
            const studentSubmissionsCount = unggahanTugasList.filter(
              (u) =>
                u.mataKuliahKode === doc.mataKuliahKode &&
                (u.jenisPenilaian.toLowerCase().includes(doc.kategori.toLowerCase()) ||
                  (doc.kategori === 'Individu' && u.jenisPenilaian === 'Tugas Individu') ||
                  (doc.kategori === 'Kelompok' && u.jenisPenilaian === 'Tugas Kelompok') ||
                  (doc.kategori === 'UTS' && u.jenisPenilaian === 'UTS') ||
                  (doc.kategori === 'UAS' && u.jenisPenilaian === 'UAS'))
            ).length;

            return (
              <div
                key={doc.id}
                className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm transition-all duration-200 flex flex-col justify-between ${theme.border}`}
              >
                <div>
                  {/* Category Pill, Pertemuan, & Course */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${theme.pill}`}>
                        {theme.label}
                      </span>
                      {doc.pertemuan && (
                        <span className="text-[11px] text-slate-500 font-semibold">
                          • Sesi Pertemuan {doc.pertemuan}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      [{doc.mataKuliahKode}]
                    </span>
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-2.5 leading-snug">
                    {doc.judul}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {doc.deskripsi}
                  </p>

                  {/* Metadata Chips: Deadline, Bobot, File info */}
                  <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Batas: {doc.tenggatWaktu ? doc.tenggatWaktu.replace('T', ' ') : '-'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-teal-500" />
                      <span>Bobot: <strong>{doc.bobotPersen || 15}%</strong> Nilai Akhir</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      {hasInstrumenFilePayload(doc) ? (
                        <span className="font-mono truncate">{doc.namaFile} ({doc.ukuranFile})</span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">Belum ada berkas terunggah</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Download className="w-3.5 h-3.5 text-blue-500" />
                      <span>Diunduh: <strong>{doc.jumlahUnduhan || 0}</strong> kali</span>
                    </div>
                  </div>

                  {/* Student Submission Stats */}
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs">
                    <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-teal-600" /> Mahasiswa Mengumpulkan:
                    </span>
                    <span className="font-bold text-teal-700 dark:text-teal-300">
                      {studentSubmissionsCount} Jawaban Masuk
                    </span>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {hasInstrumenFilePayload(doc) && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc(doc)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1 cursor-pointer"
                        title="Lihat Rincian & Petunjuk Tugas"
                      >
                        <Eye className="w-3.5 h-3.5" /> Pratinjau
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(doc)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition flex items-center gap-1 cursor-pointer"
                      title="Edit Dokumen Tugas"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> {hasInstrumenFilePayload(doc) ? 'Edit' : 'Unggah Berkas'}
                    </button>
                    {confirmDeleteId === doc.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteConfirmed(doc)}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-600 text-white cursor-pointer"
                        >
                          Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(doc.id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                        title="Hapus Dokumen Tugas"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {hasInstrumenFilePayload(doc) ? (
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(doc)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                      title="Unduh File Dokumen Tugas"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Unduh Berkas</span>
                    </button>
                  ) : (
                    <span className="px-3 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center gap-1">
                      <Lock className="w-3 h-3" />
                      <span>Terkunci ({doc.status})</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Upload / Edit Dokumen Tugas */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {editingDocId ? 'Edit Dokumen Tugas / Soal Ujian' : 'Unggah Dokumen Tugas / Soal Baru'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sediakan panduan tugas untuk 6 komponen asesmen perkuliahan magister berbasis OBE.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveForm} className="flex-1 overflow-y-auto p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Course Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mata Kuliah Diampu <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formCourseKode}
                    onChange={(e) => setFormCourseKode(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    {myAssignedCourses.map((c) => (
                      <option key={c.kode} value={c.kode}>
                        [{c.kode}] {c.nama} ({c.sks} SKS)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori Asesmen <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formKategori}
                    onChange={(e) => setFormKategori(e.target.value as KategoriTugasKuliah)}
                    required
                    className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="Individu">1. Tugas Individu (Mandiri)</option>
                    <option value="Kelompok">2. Tugas Kelompok (Kolaboratif)</option>
                    <option value="UTS">3. Ujian Tengah Semester (UTS)</option>
                    <option value="UAS">4. Ujian Akhir Semester (UAS)</option>
                    <option value="Proyek">5. Tugas Proyek (PjBL / Capstone)</option>
                    <option value="Praktik">6. Praktik / Praktikum Lapangan</option>
                  </select>
                </div>
              </div>

              {/* Judul Tugas */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Judul Tugas / Naskah Soal <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Panduan Tugas Kelompok: Analisis KOSP Sekolah Penggerak"
                  value={formJudul}
                  onChange={(e) => setFormJudul(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Deskripsi & Petunjuk */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Deskripsi & Petunjuk Pengerjaan Mahasiswa <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Jelaskan instruksi pengerjaan, format berkas yang diharapkan, kriteria penilaian, dan langkah-langkah tugas..."
                  value={formDeskripsi}
                  onChange={(e) => setFormDeskripsi(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Grid 3 Kolom: Pertemuan, Tenggat, Bobot */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Pertemuan Ke- (1 - 16)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={formPertemuan}
                    onChange={(e) => setFormPertemuan(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Bobot Nilai (%)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={formBobotPersen}
                    onChange={(e) => setFormBobotPersen(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tenggat Pengumpulan
                  </label>
                  <input
                    type="datetime-local"
                    value={formTenggatWaktu}
                    onChange={(e) => setFormTenggatWaktu(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              {/* Target CPMK */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Target Capaian CPMK
                </label>
                <input
                  type="text"
                  placeholder="Contoh: CPMK-1, CPMK-2, CPMK-3"
                  value={formCpmkTarget}
                  onChange={(e) => setFormCpmkTarget(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Upload Berkas Dokumen (PDF, Word, Excel, ZIP) */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Unggah Berkas Naskah Soal / Panduan Tugas (PDF / Word / Excel / ZIP)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip"
                  onChange={handleFileChange}
                  className="block w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-600 file:text-white hover:file:bg-teal-700 cursor-pointer"
                />
                {formNamaFile && (
                  <div className="text-xs font-mono text-teal-700 dark:text-teal-300 pt-1 flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-500" />
                    <span>Berkas Terpilih: <strong>{formNamaFile}</strong> ({formUkuranFile})</span>
                  </div>
                )}
                <p className="text-[11px] text-slate-400">
                  Format yang didukung: PDF, Microsoft Word (.docx), Excel (.xlsx), PowerPoint (.pptx). Ukuran maksimal 25 MB.
                </p>
              </div>

              {/* Tautan Eksternal (Opsional) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tautan Tambahan (Opsional - Google Drive / Cloud Folder)
                </label>
                <input
                  type="url"
                  placeholder="https://drive.google.com/drive/folders/..."
                  value={formTautanEksternal}
                  onChange={(e) => setFormTautanEksternal(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Status */}
              <div className="flex items-center gap-3 pt-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Status Dokumen:</label>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Aktif"
                    checked={formStatus === 'Aktif'}
                    onChange={() => setFormStatus('Aktif')}
                    className="text-teal-600"
                  />
                  <span>Aktif (Dapat diunduh Mahasiswa)</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    value="Draft"
                    checked={formStatus === 'Draft'}
                    onChange={() => setFormStatus('Draft')}
                    className="text-teal-600"
                  />
                  <span>Draft (Simpan sementara)</span>
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow-md transition flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingDocId ? 'Simpan Perubahan' : 'Unggah & Sinkronkan Dokumen'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Pratinjau Dokumen Asesmen Perkuliahan
                  </h3>
                  <span className="text-xs text-slate-500 font-mono">[{previewDoc.mataKuliahKode}] {previewDoc.mataKuliahNama}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider text-[10px]">
                    Kategori Asesmen: {previewDoc.kategori}
                  </span>
                  <span className="font-bold text-slate-500">
                    Bobot: {previewDoc.bobotPersen || 15}%
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {previewDoc.judul}
                </h4>
                <p className="text-slate-600 dark:text-slate-400 whitespace-pre-line leading-relaxed">
                  {previewDoc.deskripsi}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block font-bold uppercase text-[9px]">Dosen Pengampu:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{previewDoc.dosenNama}</span>
                  <span className="text-slate-500 font-mono block">NIDN: {previewDoc.dosenNidn}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400 block font-bold uppercase text-[9px]">Batas Waktu:</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">{previewDoc.tenggatWaktu.replace('T', ' ')} WITA</span>
                  <span className="text-slate-500 block">Sesi Pertemuan {previewDoc.pertemuan || 4}</span>
                </div>
              </div>

              {hasInstrumenFilePayload(previewDoc) ? (
                <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-teal-800 dark:text-teal-300 font-bold uppercase block">Berkas Terlampir:</span>
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{previewDoc.namaFile} ({previewDoc.ukuranFile})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(previewDoc)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white shadow transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh Berkas
                  </button>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Berkas instrumen soal belum diunggah. Mahasiswa dan Kaprodi hanya bisa melihat/mengunduh setelah berkas diunggah.</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Tutup Pratinjau
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
