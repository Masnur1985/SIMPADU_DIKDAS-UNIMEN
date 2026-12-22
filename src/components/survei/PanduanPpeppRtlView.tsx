import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileCheck2,
  FileSpreadsheet,
  FolderCheck,
  Layers,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CATATAN_METODOLOGIS_SURVEI,
  PAKET_BUKTI_AKREDITASI,
  PPEPP_SOP_STAGES,
  PPEPP_STAGES_META
} from '../../data/surveiVisiSeed';
import {
  PpeppDokumenItem,
  PpeppDokumenStatus,
  PpeppTahap,
  SurveiRtlInstrumen,
  SurveiRtlItem,
  SurveiRtlStatus
} from '../../types/surveiVisi';
import {
  exportAllPpeppDocumentsCsv,
  exportPpeppStageCsv,
  printMatriksRtlDanPengesahanPdf,
  printPaketLengkapPpeppPdf,
  printPpeppStagePdf,
  PpeppExportBundleParams
} from '../../utils/export';

const INSTRUMEN_FILTER_OPTIONS: Array<'Semua' | SurveiRtlInstrumen> = [
  'Semua',
  'EDOM',
  'Visi Keilmuan Prodi',
  'Pelayanan Akademik'
];

const RTL_STATUS_BADGE_CLASS: Record<SurveiRtlStatus, string> = {
  Direncanakan: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  'Dalam Pelaksanaan':
    'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
  'Selesai & Dievaluasi':
    'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
};

const PPEPP_STATUS_BADGE_CLASS: Record<PpeppDokumenStatus, string> = {
  Direncanakan:
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  Berjalan:
    'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
  'Perlu Perbaikan':
    'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
  Terpenuhi:
    'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
  'Selesai & Ditingkatkan':
    'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
};

const isPpeppDocSelesai = (status: PpeppDokumenStatus) =>
  status === 'Terpenuhi' || status === 'Selesai & Ditingkatkan';

export const PanduanPpeppRtlView: React.FC = () => {
  const {
    surveiRtlList,
    addSurveiRtl,
    updateSurveiRtl,
    deleteSurveiRtl,
    dokumenPengesahanSurvei,
    updateDokumenPengesahanSurvei,
    ppeppDokumenList,
    addPpeppDokumen,
    updatePpeppDokumen,
    deletePpeppDokumen,
    mataKuliahList,
    edomSubmissions,
    surveiVisiSubmissions,
    surveiKepuasanSubmissions,
    showToast
  } = useApp();

  const [activeTahapFilter, setActiveTahapFilter] = useState<'Semua' | PpeppTahap>('Semua');
  const [ppeppSearchQuery, setPpeppSearchQuery] = useState('');
  const [instrumenFilter, setInstrumenFilter] = useState<'Semua' | SurveiRtlInstrumen>('Semua');
  const [checkedBukti, setCheckedBukti] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem('simprodi_paket_bukti_akreditasi_v1');
      return raw ? JSON.parse(raw) : { 0: true, 1: true, 2: true, 3: true, 4: true };
    } catch {
      return { 0: true, 1: true, 2: true, 3: true, 4: true };
    }
  });

  // Add/Edit PPEPP Document Modal State
  const [isDocModalOpen, setIsDocModalOpen] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [docTahap, setDocTahap] = useState<PpeppTahap>('Penetapan');
  const [docKode, setDocKode] = useState('');
  const [docNama, setDocNama] = useState('');
  const [docStandar, setDocStandar] = useState('Standar Pendidikan & CPL OBE');
  const [docIndikator, setDocIndikator] = useState('');
  const [docTarget, setDocTarget] = useState('');
  const [docRealisasi, setDocRealisasi] = useState('');
  const [docPeriode, setDocPeriode] = useState('TA 2026/2027');
  const [docPic, setDocPic] = useState('Ketua Program Studi S2 Pendidikan Dasar');
  const [docStatus, setDocStatus] = useState<PpeppDokumenStatus>('Terpenuhi');
  const [docLokasiBukti, setDocLokasiBukti] = useState('');
  const [docCatatan, setDocCatatan] = useState('');
  const [confirmDeleteDocId, setConfirmDeleteDocId] = useState<string | null>(null);

  // Add/Edit RTL Modal State
  const [isRtlModalOpen, setIsRtlModalOpen] = useState(false);
  const [editingRtlId, setEditingRtlId] = useState<string | null>(null);
  const [formInstrumen, setFormInstrumen] = useState<SurveiRtlInstrumen>('Pelayanan Akademik');
  const [formPeriode, setFormPeriode] = useState('TA 2026/2027');
  const [formTemuan, setFormTemuan] = useState('');
  const [formTarget, setFormTarget] = useState('');
  const [formAktual, setFormAktual] = useState('');
  const [formAkar, setFormAkar] = useState('');
  const [formTindakan, setFormTindakan] = useState('');
  const [formPic, setFormPic] = useState('');
  const [formTenggat, setFormTenggat] = useState('2026-12-20');
  const [formIndikator, setFormIndikator] = useState('');
  const [formBukti, setFormBukti] = useState('');
  const [formStatus, setFormStatus] = useState<SurveiRtlStatus>('Direncanakan');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Pengesahan Form State
  const [disusunOleh, setDisusunOleh] = useState(dokumenPengesahanSurvei.disusunOleh);
  const [diperiksaOleh, setDiperiksaOleh] = useState(dokumenPengesahanSurvei.diperiksaOleh);
  const [disahkanOleh, setDisahkanOleh] = useState(dokumenPengesahanSurvei.disahkanOleh);
  const [nomorDokumen, setNomorDokumen] = useState(dokumenPengesahanSurvei.nomorDokumen);
  const [tanggalBerlaku, setTanggalBerlaku] = useState(dokumenPengesahanSurvei.tanggalBerlaku);
  const [revisi, setRevisi] = useState(dokumenPengesahanSurvei.revisi);

  const exportBundle: PpeppExportBundleParams = useMemo(
    () => ({
      ppeppDokumenList,
      surveiRtlList,
      pengesahan: {
        disusunOleh,
        diperiksaOleh,
        disahkanOleh,
        nomorDokumen,
        tanggalBerlaku,
        revisi
      },
      mataKuliahList,
      edomSubmissions,
      visiSubmissions: surveiVisiSubmissions,
      pelayananSubmissions: surveiKepuasanSubmissions
    }),
    [
      ppeppDokumenList,
      surveiRtlList,
      disusunOleh,
      diperiksaOleh,
      disahkanOleh,
      nomorDokumen,
      tanggalBerlaku,
      revisi,
      mataKuliahList,
      edomSubmissions,
      surveiVisiSubmissions,
      surveiKepuasanSubmissions
    ]
  );

  const filteredPpeppDocs = useMemo(() => {
    const q = ppeppSearchQuery.trim().toLowerCase();
    return ppeppDokumenList.filter((d) => {
      const matchTahap = activeTahapFilter === 'Semua' || d.tahap === activeTahapFilter;
      const matchQuery =
        !q ||
        d.kodeDokumen.toLowerCase().includes(q) ||
        d.namaDokumen.toLowerCase().includes(q) ||
        d.standarTerkait.toLowerCase().includes(q) ||
        d.pic.toLowerCase().includes(q);
      return matchTahap && matchQuery;
    });
  }, [ppeppDokumenList, activeTahapFilter, ppeppSearchQuery]);

  const filteredRtl = useMemo(() => {
    return surveiRtlList.filter(
      (r) => instrumenFilter === 'Semua' || r.instrumen === instrumenFilter
    );
  }, [surveiRtlList, instrumenFilter]);

  const totalDonePpepp = useMemo(
    () => ppeppDokumenList.filter((d) => isPpeppDocSelesai(d.status)).length,
    [ppeppDokumenList]
  );

  const toggleBukti = (idx: number) => {
    setCheckedBukti((prev) => {
      const next = { ...prev, [idx]: !prev[idx] };
      localStorage.setItem('simprodi_paket_bukti_akreditasi_v1', JSON.stringify(next));
      return next;
    });
  };

  const openAddDocModal = (defaultTahap: PpeppTahap = 'Penetapan') => {
    setEditingDocId(null);
    setDocTahap(defaultTahap);
    const stageCode = PPEPP_STAGES_META.find((m) => m.tahap === defaultTahap)?.kode || 'P1';
    setDocKode(`SPMI-${stageCode}/${String(ppeppDokumenList.length + 1).padStart(2, '0')}`);
    setDocNama('');
    setDocStandar('Standar Pendidikan & CPL OBE');
    setDocIndikator('');
    setDocTarget('');
    setDocRealisasi('');
    setDocPeriode('TA 2026/2027');
    setDocPic('Ketua Program Studi & GPMF');
    setDocStatus('Berjalan');
    setDocLokasiBukti('');
    setDocCatatan('');
    setIsDocModalOpen(true);
  };

  const openEditDocModal = (item: PpeppDokumenItem) => {
    setEditingDocId(item.id);
    setDocTahap(item.tahap);
    setDocKode(item.kodeDokumen);
    setDocNama(item.namaDokumen);
    setDocStandar(item.standarTerkait);
    setDocIndikator(item.indikatorMutu);
    setDocTarget(item.targetCapaian);
    setDocRealisasi(item.realisasiCapaian);
    setDocPeriode(item.periode);
    setDocPic(item.pic);
    setDocStatus(item.status);
    setDocLokasiBukti(item.tautanAtauLokasiBukti);
    setDocCatatan(item.catatanVerifikasi || '');
    setIsDocModalOpen(true);
  };

  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      tahap: docTahap,
      kodeDokumen: docKode.trim() || `SPMI-${Date.now().toString().slice(-4)}`,
      namaDokumen: docNama.trim(),
      standarTerkait: docStandar.trim() || 'Standar Pendidikan S2',
      indikatorMutu: docIndikator.trim() || 'Pemenuhan standar mutu akademik S2',
      targetCapaian: docTarget.trim() || '100% tercapai sesuai target SPMI',
      realisasiCapaian: docRealisasi.trim() || 'Dalam pemantauan pelaksanaan',
      pic: docPic.trim() || 'Ketua Program Studi',
      periode: docPeriode.trim() || 'TA 2026/2027',
      tautanAtauLokasiBukti: docLokasiBukti.trim() || 'Arsip Digital SIMPRODI',
      status: docStatus,
      catatanVerifikasi: docCatatan.trim() || undefined
    };

    if (editingDocId) {
      updatePpeppDokumen(editingDocId, payload);
      showToast({
        title: 'Dokumen PPEPP Diperbarui',
        message: `${payload.kodeDokumen} (${payload.tahap}) berhasil disimpan.`,
        variant: 'success',
        category: 'sistem'
      });
    } else {
      addPpeppDokumen(payload);
      showToast({
        title: 'Dokumen PPEPP Ditambahkan',
        message: `${payload.kodeDokumen} berhasil ditambahkan ke tahap ${payload.tahap}.`,
        variant: 'success',
        category: 'sistem'
      });
    }
    setIsDocModalOpen(false);
  };

  const openAddModal = () => {
    setEditingRtlId(null);
    setFormInstrumen('Pelayanan Akademik');
    setFormPeriode('Ganjil 2026/2027');
    setFormTemuan('');
    setFormTarget('');
    setFormAktual('');
    setFormAkar('');
    setFormTindakan('');
    setFormPic('Ketua Program Studi & Admin TU');
    setFormTenggat('2026-12-20');
    setFormIndikator('');
    setFormBukti('');
    setFormStatus('Direncanakan');
    setIsRtlModalOpen(true);
  };

  const openEditModal = (item: SurveiRtlItem) => {
    setEditingRtlId(item.id);
    setFormInstrumen(item.instrumen);
    setFormPeriode(item.periodeLabel);
    setFormTemuan(item.temuanIndikator);
    setFormTarget(item.targetInternal);
    setFormAktual(item.hasilAktual);
    setFormAkar(item.analisisAkarMasalah);
    setFormTindakan(item.tindakanKorektif);
    setFormPic(item.pic);
    setFormTenggat(item.tenggat);
    setFormIndikator(item.indikatorEfektivitas);
    setFormBukti(item.bukti);
    setFormStatus(item.status);
    setIsRtlModalOpen(true);
  };

  const handleSaveRtl = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      instrumen: formInstrumen,
      periodeLabel: formPeriode.trim() || 'TA 2026/2027',
      temuanIndikator: formTemuan.trim(),
      targetInternal: formTarget.trim(),
      hasilAktual: formAktual.trim(),
      analisisAkarMasalah: formAkar.trim(),
      tindakanKorektif: formTindakan.trim(),
      pic: formPic.trim(),
      tenggat: formTenggat,
      indikatorEfektivitas: formIndikator.trim(),
      bukti: formBukti.trim(),
      status: formStatus
    };
    if (editingRtlId) {
      updateSurveiRtl(editingRtlId, payload);
      showToast({
        title: 'Matriks RTL Diperbarui',
        message: 'Item Matriks RTL SPMI berhasil diperbarui.',
        variant: 'success',
        category: 'sistem'
      });
    } else {
      addSurveiRtl(payload);
      showToast({
        title: 'Matriks RTL Ditambahkan',
        message: 'Item baru berhasil ditambahkan ke Matriks RTL.',
        variant: 'success',
        category: 'sistem'
      });
    }
    setIsRtlModalOpen(false);
  };

  const handleSavePengesahan = (e: React.FormEvent) => {
    e.preventDefault();
    updateDokumenPengesahanSurvei({
      disusunOleh: disusunOleh.trim(),
      diperiksaOleh: diperiksaOleh.trim(),
      disahkanOleh: disahkanOleh.trim(),
      nomorDokumen: nomorDokumen.trim(),
      tanggalBerlaku,
      revisi: revisi.trim()
    });
    showToast({
      title: 'Pengesahan Disimpan',
      message: 'Pengendalian dokumen SPMI siklus PPEPP berhasil diperbarui.',
      variant: 'success',
      category: 'sistem'
    });
  };

  const readyBuktiCount = PAKET_BUKTI_AKREDITASI.filter((_, i) => checkedBukti[i]).length;
  const activeStageMeta = PPEPP_STAGES_META.find((m) => m.tahap === activeTahapFilter);

  return (
    <div className="space-y-6">
      {/* Header & Ekspor Lengkap Siklus PPEPP */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>Penjaminan Mutu Internal (SPMI)</span>
              <span aria-hidden="true">/</span>
              <span>Siklus PPEPP Lengkap &amp; Akreditasi LAMDIK</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 text-emerald-600" />
              Pengelolaan Mutu Siklus PPEPP, Matriks RTL &amp; Ekspor Dokumen
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
              Pusat kendali 5 tahapan PPEPP (Penetapan, Pelaksanaan, Evaluasi, Pengendalian, Peningkatan) beserta ekspor PDF/CSV seluruh dokumen mutu prodi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openAddDocModal(activeTahapFilter === 'Semua' ? 'Penetapan' : activeTahapFilter)}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Dokumen PPEPP
            </button>
            <button
              type="button"
              onClick={() => {
                printPaketLengkapPpeppPdf(exportBundle);
                showToast({
                  title: 'Menyiapkan Paket PDF PPEPP',
                  message: 'Dokumen induk lengkap 5 tahap PPEPP dibuka di jendela cetak.',
                  variant: 'info',
                  category: 'sistem'
                });
              }}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Ekspor Semua Dokumen PPEPP (PDF)
            </button>
            <button
              type="button"
              onClick={() => {
                exportAllPpeppDocumentsCsv(exportBundle);
                showToast({
                  title: 'CSV Paket PPEPP Diunduh',
                  message: 'Seluruh dokumen PPEPP, RTL, dan status RPS berhasil diekspor ke CSV.',
                  variant: 'success',
                  category: 'sistem'
                });
              }}
              className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Ekspor Semua Dokumen PPEPP (CSV)
            </button>
            <button
              type="button"
              onClick={() =>
                printMatriksRtlDanPengesahanPdf(surveiRtlList, {
                  disusunOleh,
                  diperiksaOleh,
                  disahkanOleh,
                  nomorDokumen,
                  tanggalBerlaku,
                  revisi
                })
              }
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-rose-600" />
              Cetak Matriks RTL &amp; Pengesahan
            </button>
          </div>
        </div>

        {/* 5 Tahap Siklus PPEPP Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setActiveTahapFilter('Semua')}
            className={`text-left p-3 rounded-xl border transition cursor-pointer ${
              activeTahapFilter === 'Semua'
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-emerald-700 dark:border-emerald-600'
                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
              <span>Siklus Utuh</span>
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div className="mt-1 text-sm font-black">Semua Tahap</div>
            <div className="mt-1 text-xs font-mono tabular-nums">
              {totalDonePpepp}/{ppeppDokumenList.length} Tervalidasi
            </div>
          </button>

          {PPEPP_STAGES_META.map((meta) => {
            const docs = ppeppDokumenList.filter((d) => d.tahap === meta.tahap);
            const done = docs.filter((d) => isPpeppDocSelesai(d.status)).length;
            const pct = docs.length > 0 ? Math.round((done / docs.length) * 100) : 0;
            const isSelected = activeTahapFilter === meta.tahap;

            return (
              <button
                key={meta.tahap}
                type="button"
                onClick={() => setActiveTahapFilter(meta.tahap)}
                className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider opacity-80">
                  <span>{meta.kode}</span>
                  <span className="font-mono tabular-nums">{pct}%</span>
                </div>
                <div className="mt-1 text-sm font-black">{meta.tahap}</div>
                <div className="mt-1 text-[11px] font-mono tabular-nums opacity-90">
                  {done}/{docs.length} Dokumen
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Stage Detail & Per-Stage Export Bar */}
        {activeStageMeta && (
          <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-emerald-900 dark:text-emerald-200">
                Tahap {activeStageMeta.kode}: {activeStageMeta.tahap} — {activeStageMeta.judulLengkap}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                {activeStageMeta.ringkasan} · <strong>Keluaran Wajib:</strong> {activeStageMeta.keluaranWajib}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => printPpeppStagePdf(activeStageMeta.tahap, exportBundle)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Ekspor Tahap {activeStageMeta.tahap} (PDF)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPpeppStageCsv(activeStageMeta.tahap, exportBundle);
                  showToast({
                    title: `CSV ${activeStageMeta.tahap} Diunduh`,
                    message: `Dokumen tahap ${activeStageMeta.tahap} berhasil diekspor ke CSV.`,
                    variant: 'success',
                    category: 'sistem'
                  });
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor Tahap {activeStageMeta.tahap} (CSV)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Repositori Dokumen Siklus PPEPP */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderCheck className="w-4 h-4 text-emerald-600" />
              Daftar Dokumen &amp; Bukti Pelaksanaan Siklus PPEPP ({filteredPpeppDocs.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola dokumen penetapan standar, pelaksanaan perkuliahan/RPS, evaluasi EDOM/survei, pengendalian RTL, dan peningkatan standar mutu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={ppeppSearchQuery}
              onChange={(e) => setPpeppSearchQuery(e.target.value)}
              placeholder="Cari kode, judul, atau standar..."
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-3">Kode &amp; Tahap</th>
                <th className="py-3 px-3">Nama Dokumen &amp; Lokasi Bukti</th>
                <th className="py-3 px-3">Standar &amp; Indikator Mutu</th>
                <th className="py-3 px-3">Target &amp; Realisasi</th>
                <th className="py-3 px-3">PIC &amp; Periode</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredPpeppDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-mono font-bold text-slate-900 dark:text-white">{doc.kodeDokumen}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {doc.tahap}
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-sm">
                    <div className="font-bold text-slate-900 dark:text-white">{doc.namaDokumen}</div>
                    <div className="text-[10px] font-mono text-slate-500 mt-1">
                      Bukti: {doc.tautanAtauLokasiBukti} · Update: {doc.tanggalUpdate}
                    </div>
                    {doc.catatanVerifikasi && (
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 leading-snug">
                        Catatan: {doc.catatanVerifikasi}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-3 max-w-[210px]">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{doc.standarTerkait}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{doc.indikatorMutu}</div>
                  </td>
                  <td className="py-3 px-3 max-w-[190px]">
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      <strong>Target:</strong> {doc.targetCapaian}
                    </div>
                    <div className="text-[11px] text-slate-800 dark:text-slate-200 mt-0.5">
                      <strong>Realisasi:</strong> {doc.realisasiCapaian}
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{doc.pic}</div>
                    <div className="text-[10px] font-mono text-teal-700 dark:text-teal-400">
                      {doc.periode}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${PPEPP_STATUS_BADGE_CLASS[doc.status]}`}>
                      {doc.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditDocModal(doc)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit Dokumen PPEPP"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-teal-600" />
                      </button>
                      {confirmDeleteDocId === doc.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            deletePpeppDokumen(doc.id);
                            setConfirmDeleteDocId(null);
                            showToast({
                              title: 'Dokumen Dihapus',
                              message: `${doc.kodeDokumen} dihapus dari daftar PPEPP.`,
                              variant: 'info',
                              category: 'sistem'
                            });
                          }}
                          className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Hapus?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDocId(doc.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 cursor-pointer"
                          title="Hapus Dokumen PPEPP"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPpeppDocs.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Tidak ada dokumen PPEPP yang cocok dengan filter saat ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matriks RTL Lintas Instrumen */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Matriks Rencana Tindak Lanjut (RTL) Lintas Instrumen (Tahap Pengendalian &amp; Peningkatan)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Menampilkan {filteredRtl.length} dari {surveiRtlList.length} item tindak lanjut SPMI.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddModal}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah RTL
            </button>
            <div className="flex flex-wrap items-center gap-1.5">
              {INSTRUMEN_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setInstrumenFilter(opt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    instrumenFilter === opt
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-3">Instrumen</th>
                <th className="py-3 px-3">Temuan / Indikator</th>
                <th className="py-3 px-3">Target Internal</th>
                <th className="py-3 px-3">Hasil Aktual</th>
                <th className="py-3 px-3">Akar Masalah</th>
                <th className="py-3 px-3">Tindakan Korektif</th>
                <th className="py-3 px-3">PIC &amp; Tenggat</th>
                <th className="py-3 px-3">Efektivitas &amp; Bukti</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRtl.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-bold text-slate-900 dark:text-white">{r.instrumen}</div>
                    <div className="text-[10px] text-slate-500">{r.periodeLabel}</div>
                  </td>
                  <td className="py-3 px-3 max-w-[200px] text-slate-700 dark:text-slate-300">
                    {r.temuanIndikator}
                  </td>
                  <td className="py-3 px-3 max-w-[140px] text-slate-600 dark:text-slate-400">
                    {r.targetInternal}
                  </td>
                  <td className="py-3 px-3 max-w-[160px] text-slate-700 dark:text-slate-300">
                    {r.hasilAktual}
                  </td>
                  <td className="py-3 px-3 max-w-[180px] text-slate-600 dark:text-slate-400">
                    {r.analisisAkarMasalah}
                  </td>
                  <td className="py-3 px-3 max-w-[200px] font-medium text-slate-800 dark:text-slate-200">
                    {r.tindakanKorektif}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{r.pic}</div>
                    <div className="text-[10px] font-mono text-teal-700 dark:text-teal-400">
                      {r.tenggat}
                    </div>
                  </td>
                  <td className="py-3 px-3 max-w-[180px] space-y-1">
                    <div className="text-slate-700 dark:text-slate-300">{r.indikatorEfektivitas}</div>
                    <div className="text-[10px] text-slate-500">Bukti: {r.bukti}</div>
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        RTL_STATUS_BADGE_CLASS[r.status]
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit RTL"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-teal-600" />
                      </button>
                      {confirmDeleteId === r.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteSurveiRtl(r.id);
                            setConfirmDeleteId(null);
                            showToast({
                              title: 'Item RTL Dihapus',
                              message: 'Item RTL berhasil dihapus dari matriks.',
                              variant: 'info',
                              category: 'sistem'
                            });
                          }}
                          className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Hapus?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(r.id)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 cursor-pointer"
                          title="Hapus RTL"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SOP PPEPP & 9-Item Paket Bukti Akreditasi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            SOP Ringkas Pelaksanaan Siklus PPEPP
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold">
                  <th className="py-2.5 px-3 w-28">Tahap PPEPP</th>
                  <th className="py-2.5 px-3">Aktivitas Minimum</th>
                  <th className="py-2.5 px-3">Dokumen Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {PPEPP_SOP_STAGES.map((s) => (
                  <tr key={s.tahap} className="align-top">
                    <td className="py-2.5 px-3 font-bold text-emerald-700 dark:text-emerald-400">
                      {s.tahap}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                      {s.aktivitasMinimum}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">
                      {s.dokumenBukti}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-2 space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Catatan Metodologis Kunci (6 Butir)
            </div>
            <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400 list-disc pl-4">
              {CATATAN_METODOLOGIS_SURVEI.map((c, idx) => (
                <li key={idx}>{c}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-teal-600" />
                Paket Bukti Pendukung Akreditasi LAMDIK ({readyBuktiCount}/{PAKET_BUKTI_AKREDITASI.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Centang kesiapan dokumen untuk persiapan asesmen kecukupan dan asesmen lapangan.
            </p>
          </div>

          <div className="space-y-2">
            {PAKET_BUKTI_AKREDITASI.map((item, idx) => (
              <label
                key={idx}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                  checkedBukti[idx]
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={!!checkedBukti[idx]}
                  onChange={() => toggleBukti(idx)}
                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-slate-700 dark:text-slate-300 leading-snug">
                  <strong>{idx + 1}.</strong> {item}
                </span>
              </label>
            ))}
          </div>

          {/* Section 5: Pengesahan & Pengendalian Dokumen */}
          <form
            onSubmit={handleSavePengesahan}
            className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 text-xs"
          >
            <div className="font-bold text-slate-900 dark:text-white">
              Bagian 5 — Pengesahan &amp; Pengendalian Dokumen SPMI Siklus PPEPP
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Nomor Dokumen
                </label>
                <input
                  type="text"
                  value={nomorDokumen}
                  onChange={(e) => setNomorDokumen(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Tanggal Berlaku
                </label>
                <input
                  type="date"
                  value={tanggalBerlaku}
                  onChange={(e) => setTanggalBerlaku(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Revisi
                </label>
                <input
                  type="text"
                  value={revisi}
                  onChange={(e) => setRevisi(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Disusun oleh
                </label>
                <input
                  type="text"
                  value={disusunOleh}
                  onChange={(e) => setDisusunOleh(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Diperiksa oleh
                </label>
                <input
                  type="text"
                  value={diperiksaOleh}
                  onChange={(e) => setDiperiksaOleh(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Disahkan oleh
                </label>
                <input
                  type="text"
                  value={disahkanOleh}
                  onChange={(e) => setDisahkanOleh(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Simpan Pengesahan Dokumen
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Add/Edit PPEPP Document Modal */}
      {isDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingDocId ? 'Edit Dokumen Siklus PPEPP' : 'Tambah Dokumen Siklus PPEPP'}
              </h3>
              <button
                type="button"
                onClick={() => setIsDocModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDoc} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Tahap PPEPP</label>
                  <select
                    value={docTahap}
                    onChange={(e) => setDocTahap(e.target.value as PpeppTahap)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    {PPEPP_STAGES_META.map((m) => (
                      <option key={m.tahap} value={m.tahap}>
                        {m.kode} · {m.tahap}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Kode Dokumen</label>
                  <input
                    type="text"
                    required
                    value={docKode}
                    onChange={(e) => setDocKode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={docStatus}
                    onChange={(e) => setDocStatus(e.target.value as PpeppDokumenStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Direncanakan">Direncanakan</option>
                    <option value="Berjalan">Berjalan</option>
                    <option value="Terpenuhi">Terpenuhi</option>
                    <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                    <option value="Selesai & Ditingkatkan">Selesai &amp; Ditingkatkan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Nama Dokumen Mutu</label>
                <input
                  type="text"
                  required
                  value={docNama}
                  onChange={(e) => setDocNama(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Standar SPMI / Kriteria LAMDIK</label>
                  <input
                    type="text"
                    required
                    value={docStandar}
                    onChange={(e) => setDocStandar(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Indikator Mutu</label>
                  <input
                    type="text"
                    required
                    value={docIndikator}
                    onChange={(e) => setDocIndikator(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Target Capaian</label>
                  <input
                    type="text"
                    required
                    value={docTarget}
                    onChange={(e) => setDocTarget(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Realisasi Capaian</label>
                  <input
                    type="text"
                    required
                    value={docRealisasi}
                    onChange={(e) => setDocRealisasi(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Periode</label>
                  <input
                    type="text"
                    required
                    value={docPeriode}
                    onChange={(e) => setDocPeriode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Penanggung Jawab (PIC)</label>
                  <input
                    type="text"
                    required
                    value={docPic}
                    onChange={(e) => setDocPic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Tautan / Lokasi Bukti Modul SIMPRODI</label>
                <input
                  type="text"
                  value={docLokasiBukti}
                  onChange={(e) => setDocLokasiBukti(e.target.value)}
                  placeholder="Contoh: Modul Kurikulum & Asesmen RPS (SIMPRODI)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Catatan Verifikasi Mutu (Opsional)</label>
                <textarea
                  rows={2}
                  value={docCatatan}
                  onChange={(e) => setDocCatatan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Dokumen PPEPP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit RTL Modal */}
      {isRtlModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingRtlId ? 'Edit Item Matriks RTL' : 'Tambah Item Matriks RTL Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsRtlModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRtl} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Instrumen</label>
                  <select
                    value={formInstrumen}
                    onChange={(e) => setFormInstrumen(e.target.value as SurveiRtlInstrumen)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="EDOM">EDOM</option>
                    <option value="Visi Keilmuan Prodi">Visi Keilmuan Prodi</option>
                    <option value="Pelayanan Akademik">Pelayanan Akademik</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Periode</label>
                  <input
                    type="text"
                    required
                    value={formPeriode}
                    onChange={(e) => setFormPeriode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as SurveiRtlStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Direncanakan">Direncanakan</option>
                    <option value="Dalam Pelaksanaan">Dalam Pelaksanaan</option>
                    <option value="Selesai & Dievaluasi">Selesai &amp; Dievaluasi</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Temuan / Indikator</label>
                <textarea
                  rows={2}
                  required
                  value={formTemuan}
                  onChange={(e) => setFormTemuan(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Target Internal SPMI</label>
                  <input
                    type="text"
                    required
                    value={formTarget}
                    onChange={(e) => setFormTarget(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Hasil Aktual</label>
                  <input
                    type="text"
                    required
                    value={formAktual}
                    onChange={(e) => setFormAktual(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Analisis Akar Masalah</label>
                  <textarea
                    rows={2}
                    required
                    value={formAkar}
                    onChange={(e) => setFormAkar(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tindakan Korektif / Perbaikan</label>
                  <textarea
                    rows={2}
                    required
                    value={formTindakan}
                    onChange={(e) => setFormTindakan(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">PIC</label>
                  <input
                    type="text"
                    required
                    value={formPic}
                    onChange={(e) => setFormPic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tenggat</label>
                  <input
                    type="date"
                    required
                    value={formTenggat}
                    onChange={(e) => setFormTenggat(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Indikator Efektivitas</label>
                  <input
                    type="text"
                    required
                    value={formIndikator}
                    onChange={(e) => setFormIndikator(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Bukti Pelaksanaan</label>
                  <input
                    type="text"
                    required
                    value={formBukti}
                    onChange={(e) => setFormBukti(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsRtlModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan RTL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
