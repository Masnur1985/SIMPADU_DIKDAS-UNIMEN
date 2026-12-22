import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList
} from 'recharts';
import {
  Compass,
  CheckCircle2,
  Send,
  FileSpreadsheet,
  Printer,
  Lock,
  Unlock,
  Plus,
  X,
  Award,
  Search
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  KELOMPOK_STAKEHOLDER_VISI_OPTIONS,
  LAMA_KETERLIBATAN_OPTIONS,
  SURVEI_VISI_QUESTIONS,
  VISI_DIMENSI_META,
  VISI_KEILMUAN_PRODI_VERBATIM,
  VISI_RUBRIK_PENGODEAN,
  calculateVisiScores,
  suggestVisiCodingLevel
} from '../../data/surveiVisiSeed';
import {
  KelompokStakeholderVisi,
  LamaKeterlibatanProdi,
  SurveiVisiSubmission,
  VisiCodingLevel
} from '../../types/surveiVisi';
import { exportSurveiVisiCsv, printLaporanSurveiVisiPdf } from '../../utils/export';

interface SurveiVisiKeilmuanViewProps {
  mode?: 'fill' | 'manage' | 'both';
  defaultStakeholder?: KelompokStakeholderVisi;
}

const LIKERT_VISI = [
  { val: 1, label: '1 · STS' },
  { val: 2, label: '2 · TS' },
  { val: 3, label: '3 · CS' },
  { val: 4, label: '4 · S' },
  { val: 5, label: '5 · SS' }
];

const RUBRIK_LEVEL_COLORS: Record<VisiCodingLevel, string> = {
  0: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
  1: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  2: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  3: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
};

export const SurveiVisiKeilmuanView: React.FC<SurveiVisiKeilmuanViewProps> = ({
  mode = 'both',
  defaultStakeholder = 'Mahasiswa'
}) => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    adminProfile,
    surveiVisiPeriods,
    surveiVisiSubmissions,
    activeVisiPeriodId,
    submitSurveiVisi,
    updateVisiCodingLevel,
    createVisiPeriod,
    toggleVisiPeriodStatus
  } = useApp();

  const [subView, setSubView] = useState<'manage' | 'fill'>(
    mode === 'fill' ? 'fill' : 'manage'
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    activeVisiPeriodId || surveiVisiPeriods[0]?.id || 'semua'
  );
  const [filterKelompok, setFilterKelompok] = useState<string>('semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Fill Form State
  const [kelompokStakeholder, setKelompokStakeholder] =
    useState<KelompokStakeholderVisi>(defaultStakeholder);
  const [lamaKeterlibatan, setLamaKeterlibatan] =
    useState<LamaKeterlibatanProdi>('1–3 tahun');
  const [customNama, setCustomNama] = useState('');
  const [customInstansi, setCustomInstansi] = useState('');
  const [isAnonim, setIsAnonim] = useState(false);

  const [ratings, setRatings] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    SURVEI_VISI_QUESTIONS.forEach((q) => {
      init[q.id] = 4;
    });
    return init;
  });

  const [intiVisi, setIntiVisi] = useState('');
  const [kekhasanKontribusi, setKekhasanKontribusi] = useState('');
  const [contohImplementasi, setContohImplementasi] = useState('');
  const [saranSosialisasi, setSaranSosialisasi] = useState('');
  const [lastSubmitted, setLastSubmitted] = useState<SurveiVisiSubmission | null>(null);

  // Coding override modal state
  const [codingTarget, setCodingTarget] = useState<SurveiVisiSubmission | null>(null);
  const [codingLevelInput, setCodingLevelInput] = useState<VisiCodingLevel>(2);
  const [codingCatatanInput, setCodingCatatanInput] = useState('');

  // New Period Modal
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [newPeriodeNama, setNewPeriodeNama] = useState('Survei Pemahaman Visi Keilmuan TA 2027/2028');
  const [newPeriodeKode, setNewPeriodeKode] = useState('VK-2027-1');
  const [newPeriodeTa, setNewPeriodeTa] = useState('2027/2028');
  const [newPeriodeMulai, setNewPeriodeMulai] = useState('2027-02-01');
  const [newPeriodeSelesai, setNewPeriodeSelesai] = useState('2027-04-30');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  const resolvedUserMeta = useMemo(() => {
    if (kelompokStakeholder === 'Mahasiswa') {
      const mhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];
      return {
        id: mhs?.id || 'mhs-1',
        nama: mhs?.nama || 'Mahasiswa S2 Dikdas',
        instansi: mhs?.nim || 'NIM Mahasiswa'
      };
    }
    if (kelompokStakeholder === 'Dosen') {
      const d = dosenList.find((x) => x.id === activeUserId) || dosenList[0];
      return {
        id: d?.id || 'dos-1',
        nama: d ? `${d.nama}${d.gelar ? `, ${d.gelar}` : ''}` : 'Dosen DTPS',
        instansi: d?.nidn || 'NIDN Dosen'
      };
    }
    if (kelompokStakeholder === 'Tenaga Kependidikan') {
      return {
        id: activeUserId || 'adm-1',
        nama: adminProfile.nama || 'Tenaga Kependidikan',
        instansi: adminProfile.jabatan || 'Staf Akademik Pascasarjana'
      };
    }
    return {
      id: `ext-${kelompokStakeholder.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      nama: customNama.trim() || `${kelompokStakeholder} Prodi`,
      instansi: customInstansi.trim() || kelompokStakeholder
    };
  }, [kelompokStakeholder, mahasiswaList, dosenList, adminProfile, activeUserId, customNama, customInstansi]);

  const activePeriodForFill = useMemo(() => {
    return (
      surveiVisiPeriods.find((p) => p.id === activeVisiPeriodId && p.status === 'Buka') ||
      surveiVisiPeriods.find((p) => p.status === 'Buka') ||
      surveiVisiPeriods[0]
    );
  }, [surveiVisiPeriods, activeVisiPeriodId]);

  const selectedPeriodObj = useMemo(() => {
    if (selectedPeriodId === 'semua') return undefined;
    return surveiVisiPeriods.find((p) => p.id === selectedPeriodId) || surveiVisiPeriods[0];
  }, [surveiVisiPeriods, selectedPeriodId]);

  const scopedSubmissions = useMemo(() => {
    return surveiVisiSubmissions.filter((s) => {
      if (selectedPeriodId !== 'semua' && s.periodeId !== selectedPeriodId) return false;
      if (filterKelompok !== 'semua' && s.kelompokStakeholder !== filterKelompok) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hit =
          s.respondenNama.toLowerCase().includes(q) ||
          (s.instansiAtauNim || '').toLowerCase().includes(q) ||
          s.kelompokStakeholder.toLowerCase().includes(q) ||
          s.openResponses.intiVisi.toLowerCase().includes(q) ||
          s.openResponses.saranSosialisasi.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [surveiVisiSubmissions, selectedPeriodId, filterKelompok, searchQuery]);

  // All submissions in selected period (unfiltered by search/group) for stakeholder table
  const periodAllSubmissions = useMemo(() => {
    if (selectedPeriodId === 'semua') return surveiVisiSubmissions;
    return surveiVisiSubmissions.filter((s) => s.periodeId === selectedPeriodId);
  }, [surveiVisiSubmissions, selectedPeriodId]);

  const stakeholderRecapRows = useMemo(() => {
    const groups: Array<Exclude<KelompokStakeholderVisi, 'Lainnya'> | 'Lainnya'> = [
      'Mahasiswa',
      'Dosen',
      'Tenaga Kependidikan',
      'Alumni',
      'Pengguna Lulusan',
      'Mitra Sekolah',
      'Lainnya'
    ];
    return groups.map((g) => {
      const subs = periodAllSubmissions.filter((s) => s.kelompokStakeholder === g);
      const pop =
        g === 'Lainnya'
          ? subs.length
          : selectedPeriodObj?.populasiTargetPerKelompok?.[g] ?? Math.max(subs.length, 5);
      const rate = pop > 0 ? Math.round((subs.length / pop) * 1000) / 10 : 0;
      const rerata =
        subs.length > 0
          ? Math.round((subs.reduce((a, s) => a + s.skorRataRata, 0) / subs.length) * 100) / 100
          : 0;
      const lvl23Count = subs.filter((s) => s.codingLevel >= 2).length;
      const pctLvl23 = subs.length > 0 ? Math.round((lvl23Count / subs.length) * 1000) / 10 : 0;
      const temuan =
        subs.length === 0
          ? 'Belum ada respons untuk kelompok ini.'
          : pctLvl23 >= 80
            ? 'Pemahaman baik (Level 2–3); lanjutkan penguatan implementasi pada RPS/riset/kemitraan.'
            : 'Perlu sosialisasi terstruktur & contoh implementasi spesifik bagi kelompok ini.';
      return {
        kelompok: g,
        populasi: pop,
        responden: subs.length,
        responseRate: rate,
        rerata,
        lvl23Count,
        pctLvl23,
        temuan
      };
    });
  }, [periodAllSubmissions, selectedPeriodObj]);

  const dimensiChartData = useMemo(() => {
    const n = scopedSubmissions.length;
    return VISI_DIMENSI_META.map((m) => {
      const avg =
        n > 0
          ? Math.round(
              (scopedSubmissions.reduce((a, s) => a + (s.skorPerDimensi[m.dimensi] || 0), 0) / n) *
                100
            ) / 100
          : 0;
      const pct = Math.round((avg / 5) * 1000) / 10;
      return {
        kode: m.kode,
        shortLabel: m.shortLabel,
        dimensi: m.dimensi,
        avg,
        pct
      };
    });
  }, [scopedSubmissions]);

  const rubrikDistData = useMemo(() => {
    const n = Math.max(1, scopedSubmissions.length);
    return VISI_RUBRIK_PENGODEAN.map((r) => {
      const count = scopedSubmissions.filter((s) => s.codingLevel === r.level).length;
      return {
        label: `Level ${r.level}`,
        fullLabel: r.label,
        count,
        persen: Math.round((count / n) * 1000) / 10
      };
    });
  }, [scopedSubmissions]);

  const liveFillScores = useMemo(() => calculateVisiScores(ratings), [ratings]);
  const liveSuggestedLevel = useMemo(
    () =>
      suggestVisiCodingLevel({
        intiVisi,
        kekhasanKontribusi,
        contohImplementasi,
        saranSosialisasi
      }),
    [intiVisi, kekhasanKontribusi, contohImplementasi, saranSosialisasi]
  );

  const handleSubmitVisi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeriodForFill || activePeriodForFill.status !== 'Buka') return;

    const res = submitSurveiVisi({
      periodeId: activePeriodForFill.id,
      periodeNama: activePeriodForFill.nama,
      kelompokStakeholder,
      lamaKeterlibatan,
      respondenId: resolvedUserMeta.id,
      respondenNama: resolvedUserMeta.nama,
      instansiAtauNim: resolvedUserMeta.instansi,
      ratings,
      skorPerDimensi: liveFillScores.skorPerDimensi,
      skorRataRata: liveFillScores.skorRataRata,
      persentaseCapaian: liveFillScores.persentaseCapaian,
      openResponses: {
        intiVisi: intiVisi.trim() || '-',
        kekhasanKontribusi: kekhasanKontribusi.trim() || '-',
        contohImplementasi: contohImplementasi.trim() || '-',
        saranSosialisasi: saranSosialisasi.trim() || '-'
      },
      isAnonim
    });

    setLastSubmitted(res.submission);
    showToast(res.message);
  };

  const handleCreatePeriod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPeriodeNama.trim()) return;
    const created = createVisiPeriod({
      nama: newPeriodeNama.trim(),
      kodeSiklus: newPeriodeKode.trim(),
      tahunAkademik: newPeriodeTa.trim(),
      status: 'Buka',
      tanggalMulai: newPeriodeMulai,
      tanggalSelesai: newPeriodeSelesai,
      populasiTargetPerKelompok: {
        Mahasiswa: 48,
        Dosen: 16,
        'Tenaga Kependidikan': 5,
        Alumni: 18,
        'Pengguna Lulusan': 10,
        'Mitra Sekolah': 12
      }
    });
    setSelectedPeriodId(created.id);
    setIsPeriodModalOpen(false);
    showToast(`Periode "${created.nama}" berhasil dibuka.`);
  };

  const overallRerata = useMemo(() => {
    if (scopedSubmissions.length === 0) return 0;
    return (
      Math.round(
        (scopedSubmissions.reduce((a, s) => a + s.skorRataRata, 0) / scopedSubmissions.length) * 100
      ) / 100
    );
  }, [scopedSubmissions]);

  const pctLevel23Overall = useMemo(() => {
    if (scopedSubmissions.length === 0) return 0;
    const c = scopedSubmissions.filter((s) => s.codingLevel >= 2).length;
    return Math.round((c / scopedSubmissions.length) * 1000) / 10;
  }, [scopedSubmissions]);

  return (
    <div className="space-y-6">
      {/* Official Verbatim Vision Banner */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Instrumen 2 — LAMDIK &amp; SPMI</span>
              <span aria-hidden="true">/</span>
              <span>17 Butir · 5 Dimensi · 7 Kelompok Stakeholder</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <Compass className="w-5 h-5 text-emerald-600" />
              Survei Pemahaman Stakeholder Mengenai Visi Keilmuan Prodi
            </h2>
          </div>

          {mode === 'both' && (
            <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
              <button
                type="button"
                onClick={() => setSubView('manage')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  subView === 'manage'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Analisis &amp; Rubrik Pengodean ({periodAllSubmissions.length})
              </button>
              <button
                type="button"
                onClick={() => setSubView('fill')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                  subView === 'fill'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Isi Kuesioner Visi (17 Butir)
              </button>
            </div>
          )}
        </div>

        <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-1">
            Rumusan Resmi Visi Keilmuan Program Studi Magister (S2) Pendidikan Dasar
          </div>
          <p className="text-xs sm:text-sm font-medium text-emerald-950 dark:text-emerald-100 leading-relaxed italic">
            &ldquo;{VISI_KEILMUAN_PRODI_VERBATIM}&rdquo;
          </p>
        </div>
      </section>

      {/* FILL FORM MODE */}
      {(mode === 'fill' || subView === 'fill') && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          {lastSubmitted && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Kuesioner Pemahaman Visi Keilmuan Berhasil Dikirim!
                </div>
                <div className="text-emerald-800 dark:text-emerald-300">
                  Token: <strong className="font-mono">{lastSubmitted.tokenValidasi}</strong> · Skor Persepsi:{' '}
                  <strong>{lastSubmitted.skorRataRata.toFixed(2)} / 5.00</strong> ({lastSubmitted.persentaseCapaian}%) · Estimasi Rubrik Pemahaman:{' '}
                  <strong>Level {lastSubmitted.codingLevel}</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastSubmitted(null)}
                className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 font-semibold cursor-pointer shrink-0"
              >
                Isi Lagi / Responden Lain
              </button>
            </div>
          )}

          {activePeriodForFill?.status !== 'Buka' ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Tidak ada periode Survei Pemahaman Visi Keilmuan yang sedang dibuka saat ini.
            </div>
          ) : (
            <form onSubmit={handleSubmitVisi} className="space-y-6">
              {/* Bagian A: Profil Stakeholder */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
                <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Bagian A — Profil Stakeholder &amp; Keterlibatan
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Kelompok Stakeholder
                    </label>
                    <select
                      value={kelompokStakeholder}
                      onChange={(e) =>
                        setKelompokStakeholder(e.target.value as KelompokStakeholderVisi)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                    >
                      {KELOMPOK_STAKEHOLDER_VISI_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Lama Keterlibatan dengan Program Studi
                    </label>
                    <select
                      value={lamaKeterlibatan}
                      onChange={(e) =>
                        setLamaKeterlibatan(e.target.value as LamaKeterlibatanProdi)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                    >
                      {LAMA_KETERLIBATAN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {!['Mahasiswa', 'Dosen', 'Tenaga Kependidikan'].includes(kelompokStakeholder) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Nama Responden (Opsional)
                      </label>
                      <input
                        type="text"
                        value={customNama}
                        onChange={(e) => setCustomNama(e.target.value)}
                        placeholder={`Nama ${kelompokStakeholder}`}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Instansi / Lembaga / Sekolah Mitra
                      </label>
                      <input
                        type="text"
                        value={customInstansi}
                        onChange={(e) => setCustomInstansi(e.target.value)}
                        placeholder="Contoh: SD Muhammadiyah / Dinas Pendidikan"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Bagian B: 17 Butir dalam 5 Dimensi */}
              <div className="space-y-5">
                {VISI_DIMENSI_META.map((dim) => {
                  const qs = SURVEI_VISI_QUESTIONS.filter((q) => q.dimensi === dim.dimensi);
                  const dimSkor = liveFillScores.skorPerDimensi[dim.dimensi] ?? 0;
                  return (
                    <div
                      key={dim.kode}
                      className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/70 dark:border-slate-700">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {dim.kode}. {dim.dimensi} (Butir {dim.butirRange})
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {dim.caraAnalisis}
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          Rerata: {dimSkor.toFixed(2)} / 5.00
                        </span>
                      </div>

                      <div className="space-y-3">
                        {qs.map((q) => (
                          <div key={q.id} className="space-y-1.5">
                            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {q.nomor}. {q.pertanyaan}
                            </div>
                            <div className="grid grid-cols-5 gap-2">
                              {LIKERT_VISI.map((opt) => (
                                <button
                                  key={opt.val}
                                  type="button"
                                  onClick={() =>
                                    setRatings((prev) => ({ ...prev, [q.id]: opt.val }))
                                  }
                                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                                    ratings[q.id] === opt.val
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bagian C: 4 Pertanyaan Terbuka Pemahaman Substansi */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                    Bagian C — Pertanyaan Terbuka Pengukuran Pemahaman Substansi (4 Butir)
                  </div>
                  <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                    Pratinjau Level Rubrik (0–3): Level {liveSuggestedLevel}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      1. Dengan kata-kata Anda sendiri, apa inti visi keilmuan Program Studi?
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={intiVisi}
                      onChange={(e) => setIntiVisi(e.target.value)}
                      placeholder="Uraikan inti visi keilmuan dengan bahasa Anda sendiri..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      2. Menurut Anda, apa kekhasan/kontribusi utama Program Studi bagi pengembangan Pendidikan Dasar?
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={kekhasanKontribusi}
                      onChange={(e) => setKekhasanKontribusi(e.target.value)}
                      placeholder="Contoh: inovasi pembelajaran inklusif, kearifan lokal, multidisipliner, Islam berkemajuan..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      3. Berikan satu contoh bagaimana visi keilmuan tampak dalam pembelajaran, penelitian, PkM, atau layanan prodi.
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={contohImplementasi}
                      onChange={(e) => setContohImplementasi(e.target.value)}
                      placeholder="Tuliskan contoh nyata di kelas, tesis, PkM mitra sekolah, atau layanan..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      4. Apa yang perlu dilakukan Program Studi agar visi keilmuan lebih dipahami dan diimplementasikan stakeholder?
                    </label>
                    <textarea
                      rows={2}
                      value={saranSosialisasi}
                      onChange={(e) => setSaranSosialisasi(e.target.value)}
                      placeholder="Tuliskan saran strategi sosialisasi atau internalisasi..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                  <input
                    type="checkbox"
                    checked={isAnonim}
                    onChange={(e) => setIsAnonim(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  Tampilkan sebagai responden anonim pada laporan publik
                </label>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Kirim Survei Pemahaman Visi ({liveFillScores.skorRataRata.toFixed(2)}/5)
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* MANAGE & ANALYTICS MODE */}
      {(mode === 'manage' || (mode === 'both' && subView === 'manage')) && (
        <>
          {/* Controls & KPI Strip */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedPeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="semua">Semua Periode Survei Visi</option>
                  {surveiVisiPeriods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nama} [{p.status}]
                    </option>
                  ))}
                </select>

                <select
                  value={filterKelompok}
                  onChange={(e) => setFilterKelompok(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="semua">Semua Kelompok Stakeholder</option>
                  {KELOMPOK_STAKEHOLDER_VISI_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPeriodModalOpen(true)}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Periode Visi
                </button>
                {selectedPeriodObj && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleVisiPeriodStatus(selectedPeriodObj.id);
                      showToast(
                        `Status periode "${selectedPeriodObj.nama}" diubah.`
                      );
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {selectedPeriodObj.status === 'Buka' ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Tutup Periode
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                        Buka Kembali
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    exportSurveiVisiCsv(
                      scopedSubmissions,
                      selectedPeriodObj?.nama || 'Semua_Periode'
                    )
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printLaporanSurveiVisiPdf(scopedSubmissions, selectedPeriodObj)
                  }
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-rose-600" />
                  Laporan PDF
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500">Total Responden Tersaring</div>
                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 font-mono">
                  {scopedSubmissions.length} Stakeholder
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  7 kelompok sasaran (internal &amp; eksternal)
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500">Rerata Persepsi Visi (Skala 1–5)</div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
                  {overallRerata.toFixed(2)} / 5.00
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Kategori internal SPMI prodi (bukan ambang resmi LAMDIK)
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
                <div className="text-xs text-slate-500">
                  Pemahaman Substansi &amp; Implementasi (Level 2–3)
                </div>
                <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1 font-mono">
                  {pctLevel23Overall}%
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Berdasarkan pengodean jawaban terbuka (Rubrik Level 0–3)
                </div>
              </div>
            </div>
          </section>

          {/* Charts Row: 5 Dimensions + Rubrik Level 0-3 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Capaian 5 Dimensi Instrumen Pemahaman Visi Keilmuan (17 Butir)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Memisahkan pengetahuan, persepsi pemahaman, relevansi, internalisasi, dan pelibatan stakeholder.
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dimensiChartData} margin={{ top: 18, right: 10, left: -16, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="shortLabel" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(val: any) => [`${val} / 5.00`, 'Rerata Dimensi']}
                    />
                    <Bar dataKey="avg" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {dimensiChartData.map((d) => (
                        <Cell
                          key={d.kode}
                          fill={d.avg >= 4.21 ? '#059669' : d.avg >= 3.41 ? '#0d9488' : '#d97706'}
                        />
                      ))}
                      <LabelList dataKey="avg" position="top" style={{ fontSize: 11, fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Distribusi Rubrik Pengodean Jawaban Terbuka (Level 0–3)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
                Triangulasi kemampuan responden menjelaskan inti visi dengan kata-kata sendiri.
              </p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rubrikDistData} margin={{ top: 18, right: 10, left: -18, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => [`${val} Responden`, 'Jumlah']} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44}>
                      <Cell fill="#e11d48" />
                      <Cell fill="#d97706" />
                      <Cell fill="#0d9488" />
                      <Cell fill="#059669" />
                      <LabelList dataKey="count" position="top" style={{ fontSize: 11, fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Stakeholder Rekap Table (Exact template from PDF p. 7) */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Rekapitulasi Pemahaman Visi Keilmuan per Kelompok Stakeholder
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Menghitung Populasi, Jumlah Responden, Response Rate, Rerata Skala (1–5), dan % Level 2–3 pada rubrik jawaban terbuka.
              </p>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Kelompok Stakeholder</th>
                    <th className="py-3 px-3 text-center">Populasi</th>
                    <th className="py-3 px-3 text-center">Responden</th>
                    <th className="py-3 px-3 text-center">Response Rate</th>
                    <th className="py-3 px-3 text-center">Rerata Skala (1–5)</th>
                    <th className="py-3 px-3 text-center">% Level 2–3</th>
                    <th className="py-3 px-4">Temuan / Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stakeholderRecapRows.map((row) => (
                    <tr key={row.kelompok} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {row.kelompok}
                      </td>
                      <td className="py-3 px-3 text-center font-mono">{row.populasi}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold">{row.responden}</td>
                      <td className="py-3 px-3 text-center font-mono">{row.responseRate}%</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {row.responden > 0 ? row.rerata.toFixed(2) : '-'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold">
                        {row.responden > 0 ? `${row.pctLvl23}% (${row.lvl23Count}/${row.responden})` : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300 leading-snug">
                        {row.temuan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Rubrik Reference + Verifikasi Pengodean Jawaban Terbuka */}
          <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pengodean Jawaban Terbuka (Rubrik Level 0–3) &amp; Masukan Stakeholder
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tinjau pemahaman autentik responden dan verifikasi skor Level 0–3 untuk akurasi analisis.
                </p>
              </div>
              <div className="relative min-w-[230px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari responden, inti visi, saran..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Compact Rubrik Guide */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[11px]">
              {VISI_RUBRIK_PENGODEAN.map((r) => (
                <div
                  key={r.level}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1"
                >
                  <div className="font-bold text-slate-900 dark:text-white">{r.label}</div>
                  <div className="text-slate-600 dark:text-slate-300 leading-snug">{r.kriteria}</div>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Responden &amp; Keterlibatan</th>
                    <th className="py-3 px-4">Jawaban Terbuka (Inti Visi, Kekhasan, Contoh, Saran)</th>
                    <th className="py-3 px-3 text-center">Skor Skala</th>
                    <th className="py-3 px-3 text-center">Rubrik Level</th>
                    <th className="py-3 px-4 text-right">Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {scopedSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {sub.isAnonim ? `${sub.kelompokStakeholder} Anonim` : sub.respondenNama}
                        </div>
                        <div className="text-[11px] text-teal-700 dark:text-teal-400 font-semibold">
                          {sub.kelompokStakeholder} · {sub.lamaKeterlibatan}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {sub.instansiAtauNim || '-'} · {sub.tokenValidasi}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-lg space-y-1">
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Inti Visi:</strong>{' '}
                          <span className="text-slate-600 dark:text-slate-300">{sub.openResponses.intiVisi}</span>
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Kekhasan:</strong>{' '}
                          <span className="text-slate-600 dark:text-slate-300">{sub.openResponses.kekhasanKontribusi}</span>
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Implementasi:</strong>{' '}
                          <span className="text-slate-600 dark:text-slate-300">{sub.openResponses.contohImplementasi}</span>
                        </div>
                        <div>
                          <strong className="text-slate-800 dark:text-slate-200">Saran Sosialisasi:</strong>{' '}
                          <span className="text-slate-600 dark:text-slate-300">{sub.openResponses.saranSosialisasi}</span>
                        </div>
                        {sub.catatanPengode && (
                          <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium pt-0.5">
                            Catatan Pengode: {sub.catatanPengode}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold">
                        {sub.skorRataRata.toFixed(2)}
                        <div className="text-[10px] text-slate-400">{sub.persentaseCapaian}%</div>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            RUBRIK_LEVEL_COLORS[sub.codingLevel]
                          }`}
                        >
                          Level {sub.codingLevel}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-1">{sub.codingStatus}</div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setCodingTarget(sub);
                            setCodingLevelInput(sub.codingLevel);
                            setCodingCatatanInput(sub.catatanPengode || '');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                          Kodekan
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Coding Modal */}
      {codingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Verifikasi Rubrik Pengodean Jawaban Terbuka
                </h3>
                <p className="text-[11px] text-slate-500 font-mono">{codingTarget.tokenValidasi}</p>
              </div>
              <button
                type="button"
                onClick={() => setCodingTarget(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700">
              <div>
                <strong>Inti Visi:</strong> {codingTarget.openResponses.intiVisi}
              </div>
              <div>
                <strong>Kekhasan:</strong> {codingTarget.openResponses.kekhasanKontribusi}
              </div>
              <div>
                <strong>Implementasi:</strong> {codingTarget.openResponses.contohImplementasi}
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1.5">Pilih Level Pemahaman (0–3)</label>
              <div className="space-y-1.5">
                {VISI_RUBRIK_PENGODEAN.map((r) => (
                  <label
                    key={r.level}
                    className={`flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer ${
                      codingLevelInput === r.level
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="codingLevel"
                      checked={codingLevelInput === r.level}
                      onChange={() => setCodingLevelInput(r.level)}
                    />
                    <div>
                      <div className="font-bold">{r.label}</div>
                      <div className="text-[11px] text-slate-500">{r.kriteria}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Catatan Pengode (Opsional)</label>
              <input
                type="text"
                value={codingCatatanInput}
                onChange={(e) => setCodingCatatanInput(e.target.value)}
                placeholder="Alasan penyesuaian level rubrik..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCodingTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  updateVisiCodingLevel(
                    codingTarget.id,
                    codingLevelInput,
                    codingCatatanInput.trim() || undefined
                  );
                  setCodingTarget(null);
                  showToast('Level rubrik jawaban terbuka berhasil diverifikasi.');
                }}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                Simpan Verifikasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Period Modal */}
      {isPeriodModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Buat Periode Survei Visi Keilmuan
              </h3>
              <button
                type="button"
                onClick={() => setIsPeriodModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePeriod} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Nama Periode</label>
                <input
                  type="text"
                  required
                  value={newPeriodeNama}
                  onChange={(e) => setNewPeriodeNama(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Kode Siklus</label>
                  <input
                    type="text"
                    required
                    value={newPeriodeKode}
                    onChange={(e) => setNewPeriodeKode(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Tahun Akademik</label>
                  <input
                    type="text"
                    required
                    value={newPeriodeTa}
                    onChange={(e) => setNewPeriodeTa(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Mulai</label>
                  <input
                    type="date"
                    required
                    value={newPeriodeMulai}
                    onChange={(e) => setNewPeriodeMulai(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Selesai</label>
                  <input
                    type="date"
                    required
                    value={newPeriodeSelesai}
                    onChange={(e) => setNewPeriodeSelesai(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPeriodModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer"
                >
                  Simpan &amp; Buka
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
