import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FileText,
  Printer,
  RotateCcw,
  Save,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  MataKuliah,
  RpsBobotKomponen,
  RpsCpmkMapping,
  RpsPertemuanIndikator,
} from '../../types';
import { useApp } from '../../context/AppContext';
import {
  getCourseCpmkMeta,
  getCourseIndikatorPertemuan,
  getCourseLecturersLabel,
  getCourseRpsWeights,
  normalizeCplCode,
  normalizeCpmkCode,
} from '../../utils/rpsCpmkCalculator';
import { printRpsMataKuliahDocument } from '../../utils/export';

interface RpsAiIndicatorPanelProps {
  course: MataKuliah;
  canEdit?: boolean;
  onOpenUploadRpsModal?: () => void;
}

export const RpsAiIndicatorPanel: React.FC<RpsAiIndicatorPanelProps> = ({
  course,
  canEdit = true,
  onOpenUploadRpsModal,
}) => {
  const { dosenList, saveCourseRpsAnalysis, showToast } = useApp();

  const lecturersLabel = useMemo(
    () => getCourseLecturersLabel(course, dosenList),
    [course, dosenList]
  );

  const [weights, setWeights] = useState<RpsBobotKomponen>(() => getCourseRpsWeights(course));
  const [indikatorList, setIndikatorList] = useState<RpsPertemuanIndikator[]>(() =>
    getCourseIndikatorPertemuan(course)
  );
  const [cpmkMap, setCpmkMap] = useState<RpsCpmkMapping[]>(() => {
    const meta = getCourseCpmkMeta(course);
    return meta.map((m) => ({
      cpmkKode: m.cpmkKode,
      cplKode: m.cplKode,
      bobotPersen: m.bobotPersen,
      komponenSumber: m.komponenSumber,
    }));
  });
  const [ringkasan, setRingkasan] = useState<string>(
    course.rpsAiMetadata?.ringkasanPenyelarasan || ''
  );
  const [sumberFileName, setSumberFileName] = useState<string>(
    course.rpsAiMetadata?.sumberFile || course.rpsFile?.namaFile || ''
  );
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedFileDataUrl, setUploadedFileDataUrl] = useState<string>('');
  const [rpsTextInput, setRpsTextInput] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [editingRow, setEditingRow] = useState<number | null>(null);
  const [modelUsed, setModelUsed] = useState<string>(
    course.rpsAiMetadata?.modelUsed || 'manual-editor'
  );
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Sync state when course changes
  useEffect(() => {
    setWeights(getCourseRpsWeights(course));
    setIndikatorList(getCourseIndikatorPertemuan(course));
    const meta = getCourseCpmkMeta(course);
    setCpmkMap(
      meta.map((m) => ({
        cpmkKode: m.cpmkKode,
        cplKode: m.cplKode,
        bobotPersen: m.bobotPersen,
        komponenSumber: m.komponenSumber,
      }))
    );
    setRingkasan(course.rpsAiMetadata?.ringkasanPenyelarasan || '');
    setSumberFileName(course.rpsAiMetadata?.sumberFile || course.rpsFile?.namaFile || '');
    setModelUsed(course.rpsAiMetadata?.modelUsed || 'manual-editor');
    setUploadedFileName('');
    setUploadedFileDataUrl('');
    setRpsTextInput('');
    setAiError(null);
    setEditingRow(null);
    setHasUnsavedChanges(false);
  }, [course]);

  const totalComponentWeight = useMemo(
    () =>
      Number(weights.partisipasi || 0) +
      Number(weights.tugas1 || 0) +
      Number(weights.uts || 0) +
      Number(weights.tugas2 || 0) +
      Number(weights.proyekT3 || 0) +
      Number(weights.uas || 0),
    [weights]
  );

  const totalMeetingWeight = useMemo(
    () =>
      Math.round(
        indikatorList.reduce((acc, item) => acc + Number(item.bobotPersen || 0), 0) * 10
      ) / 10,
    [indikatorList]
  );

  // Compute live CPMK coverage summary from meeting indicators
  const cpmkLiveSummary = useMemo(() => {
    const meta = getCourseCpmkMeta({
      ...course,
      bobotPenilaianRps: weights,
      cpmkBobotMap: cpmkMap,
      rpsIndikatorPertemuan: indikatorList,
    });
    return meta.map((cm) => {
      const matched = indikatorList.filter(
        (ind) => normalizeCpmkCode(ind.cpmkKode) === normalizeCpmkCode(cm.cpmkKode)
      );
      const sumMeetingPct =
        Math.round(matched.reduce((a, b) => a + Number(b.bobotPersen || 0), 0) * 10) / 10;
      return {
        ...cm,
        meetingCount: matched.length,
        meetingBobotSum: sumMeetingPct,
      };
    });
  }, [course, weights, cpmkMap, indikatorList]);

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiError(null);
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      if (typeof evt.target?.result === 'string') {
        setUploadedFileDataUrl(evt.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyzeWithAi = async () => {
    setAiError(null);
    const effectiveFileDataUrl = uploadedFileDataUrl || course.rpsFile?.fileDataUrl || '';
    const effectiveFileName =
      uploadedFileName || course.rpsFile?.namaFile || `RPS_${course.kode}.pdf`;

    if (!effectiveFileDataUrl && rpsTextInput.trim().length < 20) {
      setAiError(
        'Unggah dokumen RPS (PDF/DOCX/TXT/Gambar) atau tempelkan ringkasan materi pertemuan RPS minimal 20 karakter sebelum menjalankan analisis AI.'
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/ai/analyze-rps-cpmk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseKode: course.kode,
          courseNama: course.nama,
          sks: course.sks,
          semester: course.semester,
          dosenPengampuNama: lecturersLabel,
          cplTerkait: course.cplTerkait,
          cpmkList: course.cpmkList,
          fileName: effectiveFileName,
          fileDataUrl: effectiveFileDataUrl || undefined,
          rpsText: rpsTextInput.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || `Analisis AI gagal (HTTP ${response.status}).`);
      }

      if (data.bobotKomponenDisarankan) {
        setWeights(data.bobotKomponenDisarankan);
      }
      if (Array.isArray(data.rekomendasiCpmkWeights) && data.rekomendasiCpmkWeights.length > 0) {
        setCpmkMap(
          data.rekomendasiCpmkWeights.map((m: RpsCpmkMapping) => ({
            cpmkKode: m.cpmkKode,
            cplKode: normalizeCplCode(m.cplKode),
            bobotPersen: Number(m.bobotPersen || 0),
            komponenSumber: m.komponenSumber || '',
          }))
        );
      }
      if (Array.isArray(data.indikatorPertemuan) && data.indikatorPertemuan.length > 0) {
        setIndikatorList(data.indikatorPertemuan);
      }
      setRingkasan(data.ringkasanPenyelarasan || '');
      setModelUsed(data.modelUsed || 'gemini-4-hydrogen');
      setSumberFileName(effectiveFileName);
      setHasUnsavedChanges(true);

      showToast({
        title: 'Analisis AI Indikator RPS Selesai',
        message: `${data.indikatorPertemuan?.length || 16} indikator pertemuan P1–P16 berhasil dipetakan ke CPL/CPMK [${course.kode}]. Tinjau lalu klik Simpan.`,
        variant: 'success',
        category: 'sistem',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI RPS.';
      setAiError(msg);
      showToast({
        title: 'Analisis AI RPS Gagal',
        message: msg,
        variant: 'error',
        category: 'sistem',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUpdateMeetingField = (
    pertemuanKe: number,
    field: keyof RpsPertemuanIndikator,
    value: string | number
  ) => {
    setIndikatorList((prev) =>
      prev.map((item) =>
        item.pertemuanKe === pertemuanKe ? { ...item, [field]: value } : item
      )
    );
    setHasUnsavedChanges(true);
  };

  const handleBalanceWeightsTo100 = () => {
    const sum = totalComponentWeight;
    if (sum <= 0) return;
    const p = Math.round((weights.partisipasi / sum) * 100);
    const t1 = Math.round((weights.tugas1 / sum) * 100);
    const uts = Math.round((weights.uts / sum) * 100);
    const t2 = Math.round((weights.tugas2 / sum) * 100);
    const t3 = Math.round((weights.proyekT3 / sum) * 100);
    const uas = Math.max(0, 100 - (p + t1 + uts + t2 + t3));
    setWeights({ partisipasi: p, tugas1: t1, uts, tugas2: t2, proyekT3: t3, uas });
    setHasUnsavedChanges(true);
  };

  const handleResetDefault = () => {
    const freshCourse: MataKuliah = {
      ...course,
      bobotPenilaianRps: undefined,
      cpmkBobotMap: undefined,
      rpsIndikatorPertemuan: undefined,
    };
    setWeights(getCourseRpsWeights(freshCourse));
    setIndikatorList(getCourseIndikatorPertemuan(freshCourse));
    const meta = getCourseCpmkMeta(freshCourse);
    setCpmkMap(
      meta.map((m) => ({
        cpmkKode: m.cpmkKode,
        cplKode: m.cplKode,
        bobotPersen: m.bobotPersen,
        komponenSumber: m.komponenSumber,
      }))
    );
    setRingkasan('');
    setModelUsed('manual-reset');
    setHasUnsavedChanges(true);
  };

  const handleSave = () => {
    if (Math.round(totalComponentWeight) !== 100) {
      showToast({
        title: 'Total Bobot Harus 100%',
        message: `Total bobot 6 komponen saat ini ${totalComponentWeight}%. Klik Seimbangkan 100% atau sesuaikan angkanya terlebih dahulu.`,
        variant: 'warning',
        category: 'sistem',
      });
      return;
    }

    // Recompute CPMK weights cleanly from cpmkMap
    const mapSum = cpmkMap.reduce((a, b) => a + Number(b.bobotPersen || 0), 0);
    const normalizedCpmkMap =
      cpmkMap.length > 0 && mapSum > 0
        ? cpmkMap.map((m, idx) => ({
            ...m,
            bobotPersen:
              idx === cpmkMap.length - 1
                ? Math.max(
                    0,
                    100 -
                      cpmkMap
                        .slice(0, -1)
                        .reduce((acc, prev) => acc + Math.round((prev.bobotPersen / mapSum) * 100), 0)
                  )
                : Math.round((m.bobotPersen / mapSum) * 100),
          }))
        : cpmkMap;

    saveCourseRpsAnalysis(course.kode, {
      ringkasanPenyelarasan:
        ringkasan ||
        `Pengukuran CPL & CPMK [${course.kode}] ${course.nama} diselaraskan dengan RPS dosen pengampu (${lecturersLabel}).`,
      modelUsed,
      sumberFile: sumberFileName || course.rpsFile?.namaFile || `RPS_${course.kode}`,
      bobotPenilaianRps: weights,
      cpmkBobotMap: normalizedCpmkMap,
      indikatorPertemuan: indikatorList,
    });
    setHasUnsavedChanges(false);
    setEditingRow(null);
  };

  return (
    <div className="space-y-5">
      {/* Header Control Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                {course.kode}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Semester {course.semester} · {course.sks} SKS · Pengampu: <strong className="text-slate-700 dark:text-slate-200">{lecturersLabel}</strong>
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600" />
              Pemetaan Indikator CPL/CPMK Per Pertemuan (P1–P16) &amp; Bobot RPS Dosen
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Setiap mata kuliah diukur berdasarkan CPMK, CPL terkait, bobot komponen, serta indikator pertemuan dari RPS dosen pengampu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenUploadRpsModal && canEdit && (
              <button
                type="button"
                onClick={onOpenUploadRpsModal}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-teal-600" />
                Unggah Berkas RPS
              </button>
            )}
            <button
              type="button"
              onClick={() => printRpsMataKuliahDocument(course, dosenList)}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
              Cetak RPS OBE
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={handleSave}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition ${
                  hasUnsavedChanges
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
                    : 'bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                {hasUnsavedChanges ? 'Simpan Perubahan Indikator & Bobot' : 'Simpan Indikator RPS'}
              </button>
            )}
          </div>
        </div>

        {/* AI RPS Analysis Workbench */}
        {canEdit && (
          <div className="rounded-xl border border-teal-200 dark:border-teal-900/60 bg-teal-50/40 dark:bg-teal-950/20 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                  Analisis AI Indikator Pengukuran CPL/CPMK dari Dokumen RPS
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  Gunakan berkas RPS yang sudah diunggah dosen, pilih file RPS baru (PDF/DOCX/TXT/Gambar), atau tempelkan rincian materi pertemuan untuk memetakan indikator P1–P16 secara otomatis.
                </p>
              </div>
              {course.rpsFile?.namaFile && (
                <div className="text-[11px] px-2.5 py-1 rounded border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 font-medium inline-flex items-center gap-1.5 shrink-0">
                  <FileText className="w-3.5 h-3.5" />
                  <span>RPS Tersimpan: {course.rpsFile.namaFile}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-5 space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Pilih Berkas RPS untuk Dianalisis AI (Opsional jika RPS sudah terunggah / pakai teks)
                </label>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
                  onChange={handleLocalFileChange}
                  className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-600 file:text-white hover:file:bg-teal-700 cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-1"
                />
                {uploadedFileName && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                    Berkas siap dianalisis: {uploadedFileName}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7 space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Catatan / Ringkasan Rencana Pertemuan &amp; Penilaian RPS Dosen (Tambahan atau Alternatif)
                </label>
                <textarea
                  rows={2}
                  value={rpsTextInput}
                  onChange={(e) => {
                    setRpsTextInput(e.target.value);
                    setAiError(null);
                  }}
                  placeholder={`Contoh: Pertemuan 1-4 membahas teori ${course.nama} (CPMK-1), P5-7 analisis artikel SD, P8 UTS, P9-14 perancangan instrumen/unit, P15 presentasi, P16 UAS...`}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            {aiError && (
              <div className="p-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {course.rpsAiMetadata?.analyzedAt ? (
                  <span>
                    Terakhir diperbarui: <strong className="font-mono">{course.rpsAiMetadata.analyzedAt}</strong> ({course.rpsAiMetadata.modelUsed})
                  </span>
                ) : (
                  <span>Indikator default diturunkan dari CPL &amp; CPMK resmi mata kuliah {course.kode}.</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Default MK
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleAnalyzeWithAi}
                  className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isAnalyzing
                    ? 'Menganalisis RPS & Indikator CPMK...'
                    : 'Analisis Indikator CPL/CPMK per Pertemuan (AI)'}
                </button>
              </div>
            </div>
          </div>
        )}

        {ringkasan && (
          <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 text-xs text-emerald-900 dark:text-emerald-200">
            <span className="font-bold">Ringkasan Penyelarasan RPS: </span>
            {ringkasan}
          </div>
        )}
      </div>

      {/* Bobot 6 Komponen Evaluasi RPS + Peta CPMK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Bobot 6 Komponen RPS ({course.kode})
              </h4>
              <p className="text-[11px] text-slate-500">Digunakan langsung pada kalkulasi nilai akhir &amp; portofolio.</p>
            </div>
            <span
              className={`font-mono tabular-nums text-xs font-bold px-2 py-0.5 rounded border ${
                Math.round(totalComponentWeight) === 100
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
              }`}
            >
              Total: {totalComponentWeight}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {(
              [
                ['partisipasi', 'Partisipasi'],
                ['tugas1', 'Tugas 1 (T1)'],
                ['uts', 'UTS (P8)'],
                ['tugas2', 'Tugas 2 (T2)'],
                ['proyekT3', 'Proyek (T3)'],
                ['uas', 'UAS (P16)'],
              ] as Array<[keyof RpsBobotKomponen, string]>
            ).map(([key, label]) => (
              <div
                key={key}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
              >
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  {label} (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canEdit}
                  value={weights[key]}
                  onChange={(e) => {
                    setWeights((prev) => ({ ...prev, [key]: Math.max(0, Number(e.target.value)) }));
                    setHasUnsavedChanges(true);
                  }}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums font-bold text-slate-900 dark:text-white"
                />
              </div>
            ))}
          </div>

          {canEdit && Math.round(totalComponentWeight) !== 100 && (
            <button
              type="button"
              onClick={handleBalanceWeightsTo100}
              className="w-full py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer"
            >
              Seimbangkan Otomatis ke 100%
            </button>
          )}
        </div>

        {/* Distribusi CPMK Mata Kuliah Ini */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Peta Pengukuran CPMK &amp; CPL ({cpmkLiveSummary.length} CPMK Resmi)
              </h4>
              <p className="text-[11px] text-slate-500">
                Terpetakan pada {indikatorList.length} pertemuan RPS (Total bobot pertemuan: <span className="font-mono font-bold">{totalMeetingWeight}%</span>)
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {cpmkLiveSummary.map((cm) => (
              <div
                key={cm.id}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {cm.cpmkKode}
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono tabular-nums">
                    <span className="px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                      {cm.cplKode} · {cm.level}
                    </span>
                    <span className="px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 font-bold">
                      Bobot {cm.bobotPersen}%
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 line-clamp-2 leading-snug">
                  {cm.deskripsi}
                </p>
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                  <span>{cm.meetingCount} sesi pertemuan ({cm.subCpmkRange})</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                    P-Bobot: {cm.meetingBobotSum}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel 16 Pertemuan Indikator CPL/CPMK */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Matriks Indikator Pengukuran CPL/CPMK Setiap Pertemuan (P1–P16)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {canEdit
                ? 'Klik tombol Edit pada baris pertemuan untuk menyesuaikan indikator, metode penilaian, atau rubrik dosen.'
                : 'Daftar acuan indikator capaian pembelajaran per pertemuan sesuai RPS dosen pengampu.'}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
            <span className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200">
              {indikatorList.length}/16 Pertemuan
            </span>
            <span className="px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
              Σ Bobot: {totalMeetingWeight}%
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-3 w-12 text-center">P</th>
                <th className="py-2.5 px-3 min-w-[180px]">Topik Materi &amp; Sub-CPMK</th>
                <th className="py-2.5 px-3 w-36">CPL / CPMK / Bloom</th>
                <th className="py-2.5 px-3 min-w-[230px]">Indikator Pengukuran Kinerja</th>
                <th className="py-2.5 px-3 min-w-[180px]">Metode &amp; Kriteria Rubrik</th>
                <th className="py-2.5 px-3 w-20 text-center">Bobot</th>
                {canEdit && <th className="py-2.5 px-3 w-20 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {indikatorList.map((row) => {
                const isEditing = editingRow === row.pertemuanKe;
                return (
                  <tr
                    key={row.pertemuanKe}
                    className={`align-top transition ${
                      row.pertemuanKe === 8 || row.pertemuanKe === 16
                        ? 'bg-emerald-50/30 dark:bg-emerald-950/10'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                      <div>P{row.pertemuanKe}</div>
                      {row.isAiGenerated && (
                        <span className="inline-block mt-1 px-1 py-0.5 text-[9px] rounded border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                          AI
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-1">
                      {isEditing ? (
                        <>
                          <input
                            type="text"
                            value={row.topikMateri}
                            onChange={(e) =>
                              handleUpdateMeetingField(row.pertemuanKe, 'topikMateri', e.target.value)
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                          />
                          <textarea
                            rows={2}
                            value={row.subCpmk}
                            onChange={(e) =>
                              handleUpdateMeetingField(row.pertemuanKe, 'subCpmk', e.target.value)
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          />
                        </>
                      ) : (
                        <>
                          <div className="font-semibold text-slate-900 dark:text-white leading-snug">
                            {row.topikMateri}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                            {row.subCpmk}
                          </div>
                        </>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-1">
                      {isEditing ? (
                        <div className="space-y-1">
                          <select
                            value={row.cpmkKode}
                            onChange={(e) =>
                              handleUpdateMeetingField(row.pertemuanKe, 'cpmkKode', e.target.value)
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          >
                            {course.cpmkList.map((c) => (
                              <option key={c.id} value={c.kode}>
                                {c.kode}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={row.cplKode}
                            onChange={(e) =>
                              handleUpdateMeetingField(row.pertemuanKe, 'cplKode', e.target.value)
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          />
                          <input
                            type="text"
                            value={row.taksonomiBloom}
                            onChange={(e) =>
                              handleUpdateMeetingField(
                                row.pertemuanKe,
                                'taksonomiBloom',
                                e.target.value
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          />
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-block font-mono text-[11px] font-bold px-1.5 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                            {row.cpmkKode}
                          </span>
                          <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                            {row.cplKode}
                          </div>
                          <div className="text-[10px] text-slate-500">{row.taksonomiBloom}</div>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      {isEditing ? (
                        <textarea
                          rows={3}
                          value={row.indikatorPengukuran}
                          onChange={(e) =>
                            handleUpdateMeetingField(
                              row.pertemuanKe,
                              'indikatorPengukuran',
                              e.target.value
                            )
                          }
                          className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                        />
                      ) : (
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {row.indikatorPengukuran}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-1">
                      {isEditing ? (
                        <>
                          <input
                            type="text"
                            value={row.metodePenilaian}
                            onChange={(e) =>
                              handleUpdateMeetingField(
                                row.pertemuanKe,
                                'metodePenilaian',
                                e.target.value
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold"
                          />
                          <textarea
                            rows={2}
                            value={row.kriteriaRubrik}
                            onChange={(e) =>
                              handleUpdateMeetingField(
                                row.pertemuanKe,
                                'kriteriaRubrik',
                                e.target.value
                              )
                            }
                            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                          />
                        </>
                      ) : (
                        <>
                          <div className="font-semibold text-slate-800 dark:text-slate-200">
                            {row.metodePenilaian}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                            {row.kriteriaRubrik}
                          </div>
                        </>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center font-mono tabular-nums">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.5"
                          min={0}
                          max={100}
                          value={row.bobotPersen}
                          onChange={(e) =>
                            handleUpdateMeetingField(
                              row.pertemuanKe,
                              'bobotPersen',
                              Math.max(0, Number(e.target.value))
                            )
                          }
                          className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-center font-bold"
                        />
                      ) : (
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {row.bobotPersen}%
                        </span>
                      )}
                    </td>

                    {canEdit && (
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingRow(isEditing ? null : row.pertemuanKe)
                          }
                          className={`px-2.5 py-1 rounded border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            isEditing
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {isEditing ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Selesai
                            </>
                          ) : (
                            <>
                              <Edit3 className="w-3 h-3" /> Edit
                            </>
                          )}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
