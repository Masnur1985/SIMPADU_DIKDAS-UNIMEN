import React, { useState, useMemo } from 'react';
import {
  FlaskConical,
  HeartHandshake,
  BookOpen,
  ShieldCheck,
  Award,
  Plus,
  Search,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  Edit3,
  Trash2,
  Eye,
  X,
  Upload,
  Users,
  Sparkles,
  FileText
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  DosenLuaranAkreditasiItem,
  KategoriLuaranDosen
} from '../../types/akreditasi';
import { mapKategoriDosenToElemen } from '../../data/akreditasiLuaranSeed';
import {
  exportLuaranDosenCsv,
  printPortofolioLuaranDosenPdf
} from '../../utils/export';

const KATEGORI_DOSEN_OPTIONS: KategoriLuaranDosen[] = [
  'Penelitian',
  'PKM',
  'Publikasi Ilmiah',
  'HKI',
  'Paten Sederhana'
];

export const DosenPenelitianPkmHkiDashboard: React.FC = () => {
  const {
    activeUserId,
    dosenList,
    mahasiswaList,
    dosenLuaranList,
    addDosenLuaran,
    updateDosenLuaran,
    deleteDosenLuaran,
    syncLuaranKeDataDukungAkreditasi,
    lastSyncTime
  } = useApp();

  const currentDosen = useMemo(
    () => dosenList.find((d) => d.id === activeUserId) || dosenList[0],
    [dosenList, activeUserId]
  );

  const [viewScope, setViewScope] = useState<'mine' | 'all'>('mine');
  const [selectedKategori, setSelectedKategori] = useState<KategoriLuaranDosen | 'Semua'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTahun, setFilterTahun] = useState<string>('Semua');

  // Toast Feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Add / Edit Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DosenLuaranAkreditasiItem | null>(null);
  const [detailItem, setDetailItem] = useState<DosenLuaranAkreditasiItem | null>(null);

  // Form Fields
  const [formKategori, setFormKategori] = useState<KategoriLuaranDosen>('Publikasi Ilmiah');
  const [formJudul, setFormJudul] = useState('');
  const [formSkema, setFormSkema] = useState('');
  const [formIndeksasi, setFormIndeksasi] = useState('Sinta 2 (Terakreditasi Dikti)');
  const [formTahun, setFormTahun] = useState('2026');
  const [formPeran, setFormPeran] = useState<DosenLuaranAkreditasiItem['peranPenulis']>('Ketua / Penulis Pertama');
  const [formSumberDana, setFormSumberDana] = useState<DosenLuaranAkreditasiItem['sumberDana']>('Internal PT');
  const [formNominalDana, setFormNominalDana] = useState<string>('25000000');
  const [formPelibatanMhs, setFormPelibatanMhs] = useState<boolean>(true);
  const [formJumlahMhs, setFormJumlahMhs] = useState<number>(2);
  const [formNamaMhsText, setFormNamaMhsText] = useState<string>('');
  const [formNomorBukti, setFormNomorBukti] = useState('');
  const [formTautan, setFormTautan] = useState('');
  const [formNamaFile, setFormNamaFile] = useState('');
  const [formUkuranFile, setFormUkuranFile] = useState('2.1 MB');
  const [formElemen, setFormElemen] = useState<number>(51);

  const applyKategoriPreset = (kat: KategoriLuaranDosen) => {
    setFormKategori(kat);
    const mapped = mapKategoriDosenToElemen(kat);
    setFormElemen(mapped.elemenNomor);
    if (kat === 'Penelitian') {
      setFormIndeksasi('Hibah Penelitian Terapan / Dasar');
      setFormPeran('Ketua / Penulis Pertama');
    } else if (kat === 'PKM') {
      setFormIndeksasi('PkM Terintegrasi Hasil Riset');
      setFormPeran('Ketua / Penulis Pertama');
    } else if (kat === 'Publikasi Ilmiah') {
      setFormIndeksasi('Sinta 2 (Terakreditasi Dikti)');
      setFormPeran('Ketua / Penulis Pertama');
    } else if (kat === 'HKI') {
      setFormIndeksasi('Hak Cipta Modul / Instrumen / Buku');
      setFormPeran('Inventor Utama');
    } else {
      setFormIndeksasi('Paten Sederhana (DJKI Kemenkumham RI)');
      setFormPeran('Inventor Utama');
    }
  };

  const handleOpenAddModal = () => {
    setEditingItem(null);
    applyKategoriPreset('Publikasi Ilmiah');
    setFormJudul('');
    setFormSkema('');
    setFormTahun('2026');
    setFormSumberDana('Internal PT');
    setFormNominalDana('25000000');
    setFormPelibatanMhs(true);
    setFormJumlahMhs(2);
    setFormNamaMhsText('');
    setFormNomorBukti('');
    setFormTautan('');
    setFormNamaFile('');
    setFormUkuranFile('2.1 MB');
    setIsFormOpen(true);
  };

  const handleOpenEditModal = (item: DosenLuaranAkreditasiItem) => {
    setEditingItem(item);
    setFormKategori(item.kategori);
    setFormJudul(item.judul);
    setFormSkema(item.skemaAtauPenerbit);
    setFormIndeksasi(item.indeksasiAtauJenis);
    setFormTahun(item.tahun);
    setFormPeran(item.peranPenulis);
    setFormSumberDana(item.sumberDana);
    setFormNominalDana(item.nominalDanaRp ? String(item.nominalDanaRp) : '0');
    setFormPelibatanMhs(item.pelibatanMahasiswa);
    setFormJumlahMhs(item.jumlahMahasiswaTerlibat);
    setFormNamaMhsText((item.namaMahasiswaTerlibat || []).join(', '));
    setFormNomorBukti(item.nomorKontrakAtauSertifikat);
    setFormTautan(item.tautanBukti);
    setFormNamaFile(item.namaFileBukti);
    setFormUkuranFile(item.ukuranFileBukti || '2.0 MB');
    setFormElemen(item.elemenAkreditasiNomor);
    setIsFormOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormNamaFile(file.name);
    const mb = (file.size / (1024 * 1024)).toFixed(2);
    setFormUkuranFile(`${Number(mb) < 0.1 ? '0.1' : mb} MB`);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formJudul.trim() || !formSkema.trim()) return;

    const mapped = mapKategoriDosenToElemen(formKategori);
    const finalElemen = formElemen || mapped.elemenNomor;
    const kriteriaKode: 'K7' | 'K8' =
      finalElemen === 55 || finalElemen === 56 || formKategori === 'PKM' ? 'K8' : 'K7';

    const mhsNames = formNamaMhsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      dosenId: editingItem ? editingItem.dosenId : currentDosen.id,
      dosenNama: editingItem
        ? editingItem.dosenNama
        : `${currentDosen.nama}, ${currentDosen.gelar}`,
      dosenNidn: editingItem ? editingItem.dosenNidn : currentDosen.nidn,
      kategori: formKategori,
      judul: formJudul.trim(),
      skemaAtauPenerbit: formSkema.trim(),
      indeksasiAtauJenis: formIndeksasi.trim() || formKategori,
      tahun: formTahun,
      peranPenulis: formPeran,
      pelibatanMahasiswa: formPelibatanMhs,
      jumlahMahasiswaTerlibat: formPelibatanMhs ? Number(formJumlahMhs) || 1 : 0,
      namaMahasiswaTerlibat: formPelibatanMhs ? mhsNames : [],
      sumberDana: formSumberDana,
      nominalDanaRp: Number(formNominalDana) || 0,
      nomorKontrakAtauSertifikat: formNomorBukti.trim() || `SK-SIMPRODI-${Date.now().toString().slice(-5)}`,
      tautanBukti: formTautan.trim() || 'https://sinta.kemdikbud.go.id',
      namaFileBukti:
        formNamaFile.trim() ||
        `Bukti_${formKategori.replace(/\s+/g, '_')}_${currentDosen.nidn}_${formTahun}.pdf`,
      ukuranFileBukti: formUkuranFile || '2.0 MB',
      elemenAkreditasiNomor: finalElemen,
      kriteriaKode
    };

    if (editingItem) {
      updateDosenLuaran(editingItem.id, payload);
      showToast('Data luaran dosen diperbarui dan disinkronkan ke Data Dukung Akreditasi LAMDIK.');
    } else {
      addDosenLuaran(payload);
      showToast(`Luaran ${formKategori} berhasil disimpan & disinkronkan otomatis ke Data Dukung Akreditasi.`);
    }
    setIsFormOpen(false);
  };

  const handleManualSync = () => {
    const res = syncLuaranKeDataDukungAkreditasi(`${currentDosen.nama}, ${currentDosen.gelar}`);
    showToast(
      `Sinkronisasi selesai: ${res.dosenSynced} luaran dosen & ${res.totalSyncedDocs} total berkas aktif di Data Dukung Akreditasi.`
    );
  };

  // Base scoped items
  const scopedItems = useMemo(() => {
    return dosenLuaranList.filter((item) =>
      viewScope === 'mine' ? item.dosenId === currentDosen.id : true
    );
  }, [dosenLuaranList, viewScope, currentDosen.id]);

  // Filtered items
  const filteredItems = useMemo(() => {
    return scopedItems.filter((item) => {
      const matchKat = selectedKategori === 'Semua' || item.kategori === selectedKategori;
      const matchYear = filterTahun === 'Semua' || item.tahun === filterTahun;
      const q = searchQuery.toLowerCase();
      const matchQuery =
        !q ||
        item.judul.toLowerCase().includes(q) ||
        item.dosenNama.toLowerCase().includes(q) ||
        item.skemaAtauPenerbit.toLowerCase().includes(q) ||
        item.nomorKontrakAtauSertifikat.toLowerCase().includes(q);
      return matchKat && matchYear && matchQuery;
    });
  }, [scopedItems, selectedKategori, filterTahun, searchQuery]);

  // KPI metrics
  const stats = useMemo(() => {
    const total = scopedItems.length;
    const penelitian = scopedItems.filter((i) => i.kategori === 'Penelitian').length;
    const pkm = scopedItems.filter((i) => i.kategori === 'PKM').length;
    const publikasi = scopedItems.filter((i) => i.kategori === 'Publikasi Ilmiah').length;
    const hkiPaten = scopedItems.filter(
      (i) => i.kategori === 'HKI' || i.kategori === 'Paten Sederhana'
    ).length;
    const verified = scopedItems.filter(
      (i) => i.statusValidasiAkreditasi === 'Terverifikasi Akreditasi'
    ).length;
    const withStudent = scopedItems.filter((i) => i.pelibatanMahasiswa).length;
    const pctMhs = total > 0 ? Math.round((withStudent / total) * 100) : 0;

    // Prodi SPU-5 live DTPS coverage calculation
    const dtpsWithPubOrHki = new Set(
      dosenLuaranList
        .filter(
          (i) =>
            i.kategori === 'Publikasi Ilmiah' ||
            i.kategori === 'HKI' ||
            i.kategori === 'Paten Sederhana'
        )
        .map((i) => i.dosenId)
    ).size;

    return {
      total,
      penelitian,
      pkm,
      publikasi,
      hkiPaten,
      verified,
      pctMhs,
      dtpsWithPubOrHki
    };
  }, [scopedItems, dosenLuaranList]);

  const getKategoriBadgeClass = (kat: KategoriLuaranDosen) => {
    switch (kat) {
      case 'Penelitian':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800';
      case 'PKM':
        return 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800';
      case 'Publikasi Ilmiah':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'HKI':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      case 'Paten Sederhana':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                LAMDIK Kriteria 7 & Kriteria 8 • SPU-5
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Tersinkron Data Dukung Akreditasi ({lastSyncTime})
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Penginputan Data Penelitian, PKM, Publikasi, HKI & Paten Sederhana (Dosen)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl">
              Setiap luaran Tridharma oleh <strong>{currentDosen.nama}, {currentDosen.gelar}</strong> (NIDN {currentDosen.nidn}) otomatis dipetakan ke Elemen #49–#51 (Penelitian & SPU-5 Publikasi DTPS) dan Elemen #55–#56 (PkM & Pelibatan Mahasiswa) pada Repositori Data Dukung Akreditasi GPMF/Kaprodi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleManualSync}
              className="px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sinkronkan Akreditasi
            </button>
            <button
              type="button"
              onClick={() =>
                exportLuaranDosenCsv(
                  filteredItems,
                  viewScope === 'mine' ? currentDosen.nama : 'Semua_DTPS'
                )
              }
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> CSV
            </button>
            <button
              type="button"
              onClick={() =>
                printPortofolioLuaranDosenPdf(
                  filteredItems,
                  viewScope === 'mine'
                    ? `${currentDosen.nama}, ${currentDosen.gelar}`
                    : 'Seluruh DTPS S2 Pendidikan Dasar'
                )
              }
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-rose-600" /> Cetak PDF
            </button>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Input Luaran Baru
            </button>
          </div>
        </div>

        {/* KPI Cards Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              Total Portofolio ({viewScope === 'mine' ? 'Saya' : 'Prodi'})
            </span>
            <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-1">
              {stats.total} <span className="text-xs font-medium text-slate-400">Item</span>
            </div>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
              {stats.verified} Terverifikasi Mutu
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60">
            <span className="text-[11px] font-semibold text-blue-800 dark:text-blue-300 flex items-center gap-1">
              <FlaskConical className="w-3.5 h-3.5" /> Penelitian (K7)
            </span>
            <div className="text-2xl font-black text-blue-700 dark:text-blue-300 tabular-nums mt-1">
              {stats.penelitian}
            </div>
            <span className="text-[11px] text-blue-700 dark:text-blue-400">
              Elemen #49 & #50
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60">
            <span className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-1">
              <HeartHandshake className="w-3.5 h-3.5" /> PKM Mitra (K8)
            </span>
            <div className="text-2xl font-black text-rose-700 dark:text-rose-300 tabular-nums mt-1">
              {stats.pkm}
            </div>
            <span className="text-[11px] text-rose-700 dark:text-rose-400">
              Elemen #55 & #56
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60">
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Publikasi (SPU-5)
            </span>
            <div className="text-2xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
              {stats.publikasi}
            </div>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
              {stats.dtpsWithPubOrHki} DTPS Aktif Terdata
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60">
            <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> HKI & Paten Sederhana
            </span>
            <div className="text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums mt-1">
              {stats.hkiPaten}
            </div>
            <span className="text-[11px] text-amber-700 dark:text-amber-400">
              {stats.pctMhs}% Libatkan Mahasiswa S2
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Scope Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Semua', ...KATEGORI_DOSEN_OPTIONS] as const).map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setSelectedKategori(kat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedKategori === kat
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {kat}
              </button>
            ))}
          </div>

          {/* Scope Toggle */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewScope('mine')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewScope === 'mine'
                    ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Luaran Saya
              </button>
              <button
                type="button"
                onClick={() => setViewScope('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewScope === 'all'
                    ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Semua DTPS Prodi ({dosenLuaranList.length})
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
          <div className="md:col-span-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul penelitian, PKM, nama jurnal, nomor kontrak, atau nomor sertifikat DJKI..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <div>
            <select
              value={filterTahun}
              onChange={(e) => setFilterTahun(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="Semua">Semua Tahun (2024–2027)</option>
              <option value="2027">Tahun 2027</option>
              <option value="2026">Tahun 2026</option>
              <option value="2025">Tahun 2025</option>
              <option value="2024">Tahun 2024</option>
            </select>
          </div>
        </div>
      </div>

      {/* List / Table of Luaran */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Belum ada data pada filter ini
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tambahkan data Penelitian, PKM, Publikasi Ilmiah, HKI, atau Paten Sederhana untuk sinkronisasi otomatis ke Data Dukung Akreditasi.
            </p>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Data Luaran Sekarang
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Kategori & LAMDIK</th>
                  <th className="py-3 px-4">Judul & Skema / Penerbit</th>
                  <th className="py-3 px-4">Pelibatan Mhs & Dana</th>
                  <th className="py-3 px-4">Bukti / DOI / DJKI</th>
                  <th className="py-3 px-4">Status Akreditasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredItems.map((item) => {
                  const isOwn = item.dosenId === currentDosen.id;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors align-top"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-bold border ${getKategoriBadgeClass(
                            item.kategori
                          )}`}
                        >
                          {item.kategori}
                        </span>
                        <div className="mt-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 font-mono">
                          {item.kriteriaKode} • Elemen #{item.elemenAkreditasiNomor}
                        </div>
                        <div className="text-[10px] text-slate-400">Tahun {item.tahun}</div>
                      </td>

                      <td className="py-3.5 px-4 max-w-md">
                        <div className="font-bold text-slate-900 dark:text-white leading-snug">
                          {item.judul}
                        </div>
                        <div className="text-[11px] text-teal-700 dark:text-teal-400 font-semibold mt-1">
                          {item.skemaAtauPenerbit} • {item.indeksasiAtauJenis}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.dosenNama} ({item.peranPenulis})
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1 text-slate-700 dark:text-slate-200 font-semibold">
                          <Users className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                          {item.pelibatanMahasiswa
                            ? `${item.jumlahMahasiswaTerlibat} Mhs S2`
                            : 'Mandiri Dosen'}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {item.sumberDana}
                        </div>
                        {item.nominalDanaRp && item.nominalDanaRp > 0 ? (
                          <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 tabular-nums">
                            Rp {item.nominalDanaRp.toLocaleString('id-ID')}
                          </div>
                        ) : null}
                      </td>

                      <td className="py-3.5 px-4 max-w-[200px]">
                        <div className="font-mono text-[11px] font-bold text-slate-800 dark:text-slate-200 break-words">
                          {item.nomorKontrakAtauSertifikat}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.namaFileBukti}
                        </div>
                        {item.tautanBukti && item.tautanBukti !== '#' && (
                          <a
                            href={item.tautanBukti}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-teal-600 dark:text-teal-400 hover:underline mt-1 font-semibold"
                          >
                            Buka Tautan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[11px]">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Terverifikasi Mutu
                          </span>
                        ) : item.statusValidasiAkreditasi === 'Perlu Dilengkapi' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[11px]">
                            <AlertTriangle className="w-3.5 h-3.5" /> Perlu Dilengkapi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold text-[11px]">
                            <Clock className="w-3.5 h-3.5" /> Menunggu Verifikasi
                          </span>
                        )}
                        <div className="text-[10px] text-slate-400 mt-1">
                          Input: {item.tanggalInput}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailItem(item)}
                            title="Lihat Detail"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {isOwn && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(item)}
                                title="Edit Data"
                                className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  deleteDosenLuaran(item.id);
                                  showToast('Item luaran dihapus dan disinkronkan ulang.');
                                }}
                                title="Hapus Data"
                                className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl my-8 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  {editingItem ? 'Perbarui Data Luaran Dosen' : 'Input Luaran Baru (Tersinkron Akreditasi LAMDIK)'}
                </h3>
                <p className="text-xs text-teal-100 mt-0.5">
                  Penelitian, PKM, Publikasi Ilmiah, HKI, atau Paten Sederhana
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg hover:bg-white/20 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              {/* Kategori Selector */}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Kategori Luaran Tridharma *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {KATEGORI_DOSEN_OPTIONS.map((kat) => (
                    <button
                      key={kat}
                      type="button"
                      onClick={() => applyKategoriPreset(kat)}
                      className={`py-2 px-2.5 rounded-xl font-bold border text-center transition cursor-pointer ${
                        formKategori === kat
                          ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {kat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Judul {formKategori} *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formJudul}
                  onChange={(e) => setFormJudul(e.target.value)}
                  placeholder="Tuliskan judul lengkap penelitian, PKM, artikel jurnal, hak cipta, atau invensi paten sederhana..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {formKategori === 'Publikasi Ilmiah'
                      ? 'Nama Jurnal / Prosiding *'
                      : formKategori === 'HKI' || formKategori === 'Paten Sederhana'
                      ? 'Instansi Penerbit / Sentra HKI *'
                      : 'Skema / Lembaga Pemberi Hibah *'}
                  </label>
                  <input
                    required
                    type="text"
                    value={formSkema}
                    onChange={(e) => setFormSkema(e.target.value)}
                    placeholder={
                      formKategori === 'Publikasi Ilmiah'
                        ? 'Contoh: Jurnal Prima Edukasia / Scopus Q2'
                        : 'Contoh: Hibah BIMA Kemendikbud / DJKI RI'
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Indeksasi / Jenis Spesifik *
                  </label>
                  <input
                    required
                    type="text"
                    value={formIndeksasi}
                    onChange={(e) => setFormIndeksasi(e.target.value)}
                    placeholder="Contoh: Sinta 2 / Scopus Q2 / Paten Sederhana"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tahun Pelaksanaan / Terbit *
                  </label>
                  <select
                    value={formTahun}
                    onChange={(e) => setFormTahun(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="2027">2027</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Peran Dosen *
                  </label>
                  <select
                    value={formPeran}
                    onChange={(e) => setFormPeran(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Ketua / Penulis Pertama">Ketua / Penulis Pertama</option>
                    <option value="Corresponding Author">Corresponding Author</option>
                    <option value="Inventor Utama">Inventor Utama</option>
                    <option value="Anggota">Anggota</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Target Elemen LAMDIK
                  </label>
                  <select
                    value={formElemen}
                    onChange={(e) => setFormElemen(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value={49}>K7 • El.#49 Produktivitas Penelitian</option>
                    <option value={50}>K7 • El.#50 Pelibatan Mhs Penelitian</option>
                    <option value={51}>K7 • El.#51 Publikasi DTPS (SPU-5)</option>
                    <option value={55}>K8 • El.#55 Produktivitas PkM DTPS</option>
                    <option value={56}>K8 • El.#56 Pelibatan Mhs dalam PkM</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Sumber Pendanaan
                  </label>
                  <select
                    value={formSumberDana}
                    onChange={(e) => setFormSumberDana(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  >
                    <option value="Dalam Negeri / Kemendikbudristek">Dalam Negeri / Kemendikbudristek</option>
                    <option value="Luar Negeri">Luar Negeri / Mitra Internasional</option>
                    <option value="Internal PT">Internal PT (LPPM / Pascasarjana UNIMEN)</option>
                    <option value="Mandiri">Mandiri</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Nominal Hibah / Insentif (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={formNominalDana}
                    onChange={(e) => setFormNominalDana(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              {/* Pelibatan Mahasiswa */}
              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-bold text-emerald-900 dark:text-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formPelibatanMhs}
                      onChange={(e) => setFormPelibatanMhs(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 rounded"
                    />
                    Melibatkan Mahasiswa S2 Pendidikan Dasar (Syarat LAMDIK Elemen #50 & #56)
                  </label>
                  {formPelibatanMhs && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                        Jumlah Mahasiswa:
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={formJumlahMhs}
                        onChange={(e) => setFormJumlahMhs(Number(e.target.value))}
                        className="w-16 px-2 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 text-center font-bold"
                      />
                    </div>
                  )}
                </div>
                {formPelibatanMhs && (
                  <input
                    type="text"
                    value={formNamaMhsText}
                    onChange={(e) => setFormNamaMhsText(e.target.value)}
                    placeholder={`Nama mahasiswa terlibat (misal: ${mahasiswaList.slice(0, 2).map((m) => m.nama).join(', ')})`}
                    className="w-full px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    No. Kontrak / DOI / Sertifikat HKI / Paten *
                  </label>
                  <input
                    required
                    type="text"
                    value={formNomorBukti}
                    onChange={(e) => setFormNomorBukti(e.target.value)}
                    placeholder="Contoh: DOI 10.21831/... atau EC002026..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tautan Bukti (URL Jurnal / PDKI / BIMA)
                  </label>
                  <input
                    type="url"
                    value={formTautan}
                    onChange={(e) => setFormTautan(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* File Upload Metadata */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <Upload className="w-4 h-4 text-teal-600" /> Lampiran Berkas Bukti Fisik (PDF/LoA/Sertifikat)
                  </span>
                  <label className="px-3 py-1 rounded-lg bg-teal-600 text-white font-bold text-[11px] cursor-pointer hover:bg-teal-700 transition">
                    Pilih File PDF
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.jpg,.png"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={formNamaFile}
                  onChange={(e) => setFormNamaFile(e.target.value)}
                  placeholder="Nama file bukti (otomatis terisi saat memilih file atau isi manual)"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {editingItem ? 'Simpan & Sinkronkan' : 'Simpan & Sinkronkan ke Akreditasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-lg font-bold border ${getKategoriBadgeClass(
                    detailItem.kategori
                  )}`}
                >
                  {detailItem.kategori} • {detailItem.kriteriaKode} Elemen #{detailItem.elemenAkreditasiNomor}
                </span>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mt-2 leading-snug">
                  {detailItem.judul}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <span className="text-slate-400 block">Dosen DTPS:</span>
                <span className="font-bold text-slate-900 dark:text-white">{detailItem.dosenNama}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Skema / Penerbit:</span>
                <span className="font-bold text-slate-900 dark:text-white">{detailItem.skemaAtauPenerbit}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Nomor Bukti / DJKI / DOI:</span>
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                  {detailItem.nomorKontrakAtauSertifikat}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Status Data Dukung:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {detailItem.statusValidasiAkreditasi}
                </span>
              </div>
            </div>

            {detailItem.catatanVerifikasi && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                <strong>Catatan Tim Mutu / GPMF:</strong> {detailItem.catatanVerifikasi}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold max-w-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
