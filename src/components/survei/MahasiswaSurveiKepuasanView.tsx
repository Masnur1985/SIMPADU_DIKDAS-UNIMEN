import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Printer,
  Send,
  ShieldCheck,
  Clock,
  Info
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  FREKUENSI_PENGGUNAAN_OPTIONS,
  KELOMPOK_RESPONDEN_PELAYANAN,
  LAYANAN_AKADEMIK_OPTIONS,
  SURVEI_DIMENSI_META,
  SURVEI_KEPUASAN_QUESTIONS,
  calculateSurveiScores,
  getKategoriInterpretasiInternal
} from '../../data/surveiKepuasanSeed';
import {
  FrekuensiPenggunaanLayanan,
  KelompokRespondenPelayanan,
  SurveiDimensiLayanan
} from '../../types/surveiKepuasan';
import { printBuktiSurveiKepuasanMahasiswaPdf } from '../../utils/export';

const LIKERT_OPTIONS: Array<{ val: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { val: 1, label: '1 · Sangat Tidak Puas' },
  { val: 2, label: '2 · Tidak Puas' },
  { val: 3, label: '3 · Cukup' },
  { val: 4, label: '4 · Puas' },
  { val: 5, label: '5 · Sangat Puas' }
];

interface MahasiswaSurveiKepuasanViewProps {
  defaultKelompok?: KelompokRespondenPelayanan;
  embeddedMode?: boolean;
}

export const MahasiswaSurveiKepuasanView: React.FC<MahasiswaSurveiKepuasanViewProps> = ({
  defaultKelompok = 'Mahasiswa',
  embeddedMode = false
}) => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    adminProfile,
    surveiKepuasanPeriods,
    surveiKepuasanSubmissions,
    activeSurveiPeriodId,
    submitSurveiKepuasan
  } = useApp();

  const [kelompokResponden, setKelompokResponden] =
    useState<KelompokRespondenPelayanan>(defaultKelompok);
  const [alumniNama, setAlumniNama] = useState('');
  const [alumniIdentitas, setAlumniIdentitas] = useState('Alumni 2024');

  const resolvedIdentity = useMemo(() => {
    if (kelompokResponden === 'Mahasiswa') {
      const mhs =
        mahasiswaList.find((m) => m.id === activeUserId) ||
        mahasiswaList[0] || {
          id: 'mhs-25-01',
          nim: '732586122023',
          nama: 'Pirman',
          angkatan: '2025/2025',
          semester: 4,
          konsentrasi: 'Pembelajaran IPS SD'
        };
      return {
        id: mhs.id,
        nim: mhs.nim,
        nama: mhs.nama,
        angkatan: mhs.angkatan || '2025/2025',
        semester: mhs.semester || 2,
        konsentrasi: mhs.konsentrasi || 'Pendidikan Dasar'
      };
    }
    if (kelompokResponden === 'Dosen') {
      const d = dosenList.find((x) => x.id === activeUserId) || dosenList[0];
      return {
        id: d?.id || 'dos-1',
        nim: d?.nidn || '0912058501',
        nama: d ? `${d.nama}${d.gelar ? `, ${d.gelar}` : ''}` : 'Dosen Pengampu',
        angkatan: 'Dosen DTPS',
        semester: 0,
        konsentrasi: d?.keahlian || 'Pendidikan Dasar'
      };
    }
    if (kelompokResponden === 'Tendik') {
      return {
        id: activeUserId || 'adm-1',
        nim: adminProfile.nip || 'TENDIK-01',
        nama: adminProfile.nama || 'Staf Akademik',
        angkatan: 'Tenaga Kependidikan',
        semester: 0,
        konsentrasi: adminProfile.jabatan || 'Administrasi Pascasarjana'
      };
    }
    return {
      id: `ext-alumni-${(alumniIdentitas || 'umum').replace(/\s+/g, '-').toLowerCase()}`,
      nim: alumniIdentitas.trim() || 'Alumni Prodi',
      nama: alumniNama.trim() || 'Alumni S2 Pendidikan Dasar',
      angkatan: alumniIdentitas.trim() || 'Alumni',
      semester: 0,
      konsentrasi: 'Alumni S2 Dikdas'
    };
  }, [kelompokResponden, mahasiswaList, dosenList, adminProfile, activeUserId, alumniNama, alumniIdentitas]);

  const activePeriod = useMemo(() => {
    return (
      surveiKepuasanPeriods.find((p) => p.id === activeSurveiPeriodId && p.status === 'Buka') ||
      surveiKepuasanPeriods.find((p) => p.status === 'Buka') ||
      surveiKepuasanPeriods[0]
    );
  }, [surveiKepuasanPeriods, activeSurveiPeriodId]);

  const mySubmissions = useMemo(() => {
    return surveiKepuasanSubmissions.filter(
      (s) =>
        s.mahasiswaId === resolvedIdentity.id &&
        (s.kelompokResponden || 'Mahasiswa') === kelompokResponden
    );
  }, [surveiKepuasanSubmissions, resolvedIdentity.id, kelompokResponden]);

  const currentPeriodSubmission = useMemo(() => {
    if (!activePeriod || kelompokResponden === 'Alumni') return null;
    return mySubmissions.find((s) => s.periodeId === activePeriod.id) || null;
  }, [mySubmissions, activePeriod, kelompokResponden]);

  // Bagian A: Layanan yang digunakan & frekuensi
  const [layananDigunakan, setLayananDigunakan] = useState<string[]>([
    'Informasi akademik',
    'Jadwal/perkuliahan',
    'Bimbingan akademik/tesis',
    'LMS/teknologi'
  ]);
  const [frekuensiPenggunaan, setFrekuensiPenggunaan] =
    useState<FrekuensiPenggunaanLayanan>('Sering');

  // Bagian B: 23 Butir Kinerja (1..5 atau 'TB') + Opsional Harapan (1..5)
  const [ratings, setRatings] = useState<Record<string, number | 'TB'>>(() => {
    const initial: Record<string, number | 'TB'> = {};
    SURVEI_KEPUASAN_QUESTIONS.forEach((q) => {
      initial[q.id] = 4;
    });
    return initial;
  });
  const [includeHarapan, setIncludeHarapan] = useState(false);
  const [harapanRatings, setHarapanRatings] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    SURVEI_KEPUASAN_QUESTIONS.forEach((q) => {
      initial[q.id] = 5;
    });
    return initial;
  });

  // Bagian C: 4 Pertanyaan Terbuka
  const [aspekPositif, setAspekPositif] = useState('');
  const [saranPerbaikan, setSaranPerbaikan] = useState('');
  const [harapanPerubahan, setHarapanPerubahan] = useState('');
  const [saluranBelumTersedia, setSaluranBelumTersedia] = useState('');
  const [dimensiPrioritas, setDimensiPrioritas] = useState<SurveiDimensiLayanan>(
    'Daya tanggap'
  );
  const [isAnonim, setIsAnonim] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [lastSubmittedToken, setLastSubmittedToken] = useState<string | null>(null);

  const liveScores = useMemo(
    () => calculateSurveiScores(ratings, harapanRatings, includeHarapan),
    [ratings, harapanRatings, includeHarapan]
  );

  const kategoriInternal = useMemo(
    () => getKategoriInterpretasiInternal(liveScores.skorRataRata),
    [liveScores.skorRataRata]
  );

  const toggleLayanan = (item: string) => {
    setLayananDigunakan((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleFrekuensiChange = (nextFrek: FrekuensiPenggunaanLayanan) => {
    setFrekuensiPenggunaan(nextFrek);
    if (nextFrek === 'Tidak menggunakan') {
      const tbAll: Record<string, number | 'TB'> = {};
      SURVEI_KEPUASAN_QUESTIONS.forEach((q) => {
        tbAll[q.id] = 'TB';
      });
      setRatings(tbAll);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeriod || activePeriod.status !== 'Buka') return;

    const result = submitSurveiKepuasan({
      periodeId: activePeriod.id,
      periodeNama: activePeriod.nama,
      kelompokResponden,
      layananDigunakan,
      frekuensiPenggunaan,
      mahasiswaId:
        kelompokResponden === 'Alumni'
          ? `ext-alumni-${Date.now()}`
          : resolvedIdentity.id,
      mahasiswaNim: resolvedIdentity.nim,
      mahasiswaNama: resolvedIdentity.nama,
      angkatan: resolvedIdentity.angkatan,
      semester: resolvedIdentity.semester,
      konsentrasi: resolvedIdentity.konsentrasi,
      ratings,
      harapanRatings: includeHarapan ? harapanRatings : undefined,
      includeHarapan,
      skorPerDimensi: liveScores.skorPerDimensi,
      harapanPerDimensi: liveScores.harapanPerDimensi,
      gapPerDimensi: liveScores.gapPerDimensi,
      validCountTotal: liveScores.validCountTotal,
      tbCountTotal: liveScores.tbCountTotal,
      skorRataRata: liveScores.skorRataRata,
      indeksKepuasanPersen: liveScores.indeksKepuasanPersen,
      aspekPositif: aspekPositif.trim() || 'Pelayanan akademik berjalan baik.',
      saranPerbaikan:
        saranPerbaikan.trim() ||
        'Terus tingkatkan kecepatan respons dan informasi perkembangan layanan.',
      harapanPerubahan: harapanPerubahan.trim(),
      saluranBelumTersedia: saluranBelumTersedia.trim(),
      dimensiPrioritasPerbaikan: dimensiPrioritas,
      isAnonim
    });

    setLastSubmittedToken(result.token);
    setToastMsg(result.message);
    setTimeout(() => setToastMsg(null), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      {!embeddedMode && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Instrumen 3 — Survei Pelayanan Akademik</span>
                <span aria-hidden="true">/</span>
                <span>23 Butir · 6 Dimensi</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {activePeriod
                    ? `${activePeriod.kodeSiklus} (${activePeriod.status})`
                    : 'Periode Nonaktif'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Survei Pelayanan Akademik Program Studi S2 Pendidikan Dasar
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Penilaian layanan akademik mencakup 6 dimensi: Keandalan &amp; ketepatan, Daya tanggap, Kepastian &amp; kompetensi, Empati &amp; aksesibilitas, Sarana/sistem/informasi, serta Kepuasan &amp; kepercayaan. Gunakan opsi <strong>TB (Tidak Berkenaan)</strong> jika tidak mengalami butir terkait.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 min-w-[240px]">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Status Periode Aktif
              </div>
              {currentPeriodSubmission ? (
                <div className="mt-1 space-y-1">
                  <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Sudah Mengisi ({currentPeriodSubmission.indeksKepuasanPersen}%)
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Token: {currentPeriodSubmission.tokenValidasi}
                  </div>
                </div>
              ) : activePeriod?.status === 'Buka' ? (
                <div className="mt-1 space-y-1">
                  <div className="text-sm font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    Menunggu Pengisian Anda
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    Batas akhir: {activePeriod.tanggalSelesai}
                  </div>
                </div>
              ) : (
                <div className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Tidak ada periode survei dibuka saat ini
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Active Period Completion Card or Interactive Form */}
      {activePeriod?.status === 'Buka' && (
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
          {currentPeriodSubmission ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Partisipasi Anda pada {activePeriod.nama} Telah Tercatat
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300">
                  Indeks kinerja layanan: <strong>{currentPeriodSubmission.indeksKepuasanPersen}%</strong> ({currentPeriodSubmission.skorRataRata.toFixed(2)} / 5.00 · Valid {currentPeriodSubmission.validCountTotal ?? 23} / TB {currentPeriodSubmission.tbCountTotal ?? 0}) · Tersinkronisasi ke dasbor Kaprodi &amp; GPMF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => printBuktiSurveiKepuasanMahasiswaPdf(currentPeriodSubmission)}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak Bukti Partisipasi PDF
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {lastSubmittedToken && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>
                    Respons tersimpan dengan token validasi <strong>{lastSubmittedToken}</strong>.
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ClipboardList className="w-4 h-4 text-emerald-600" />
                    {activePeriod.nama}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Skala 1 (Sangat Tidak Puas) s.d. 5 (Sangat Puas), atau pilih <strong>TB</strong> jika layanan tidak berkenaan.
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pratinjau Kinerja ({liveScores.validCountTotal} valid · {liveScores.tbCountTotal} TB)
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {liveScores.validCountTotal > 0
                      ? `${liveScores.indeksKepuasanPersen}% (${liveScores.skorRataRata.toFixed(2)} / 5.00)`
                      : 'Semua TB'}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Kategori internal SPMI: <strong>{kategoriInternal}</strong> (bukan ambang resmi LAMDIK)
                  </div>
                </div>
              </div>

              {/* Bagian A: Identitas Responden, Layanan yang Digunakan, dan Frekuensi */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4 text-xs">
                <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Bagian A — Identitas Responden &amp; Cakupan Penggunaan Layanan
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Kelompok Responden
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {KELOMPOK_RESPONDEN_PELAYANAN.map((grp) => (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => setKelompokResponden(grp)}
                          className={`px-3 py-2 rounded-lg font-semibold border transition cursor-pointer ${
                            kelompokResponden === grp
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {grp}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Frekuensi Penggunaan Layanan Akademik Prodi
                    </label>
                    <select
                      value={frekuensiPenggunaan}
                      onChange={(e) =>
                        handleFrekuensiChange(e.target.value as FrekuensiPenggunaanLayanan)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                    >
                      {FREKUENSI_PENGGUNAAN_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {kelompokResponden === 'Alumni' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Nama Responden Alumni (Opsional)
                      </label>
                      <input
                        type="text"
                        value={alumniNama}
                        onChange={(e) => setAlumniNama(e.target.value)}
                        placeholder="Contoh: Rahmawati, M.Pd."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Tahun Lulus / Angkatan
                      </label>
                      <input
                        type="text"
                        value={alumniIdentitas}
                        onChange={(e) => setAlumniIdentitas(e.target.value)}
                        placeholder="Alumni 2024"
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Layanan Akademik yang Pernah Digunakan (Boleh pilih lebih dari satu)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LAYANAN_AKADEMIK_OPTIONS.map((srv) => {
                      const active = layananDigunakan.includes(srv);
                      return (
                        <button
                          key={srv}
                          type="button"
                          onClick={() => toggleLayanan(srv)}
                          className={`px-3 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                            active
                              ? 'bg-teal-600 border-teal-600 text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400'
                          }`}
                        >
                          {active ? '✓ ' : ''}
                          {srv}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {frekuensiPenggunaan === 'Tidak menggunakan' && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Anda memilih <strong>Tidak menggunakan</strong>. Seluruh butir otomatis disetel ke <strong>TB (Tidak Berkenaan)</strong> sehingga tidak memengaruhi pembagi indeks kepuasan; Anda tetap dapat mengisi masukan saluran layanan di Bagian C.
                    </span>
                  </div>
                )}

                {/* Modul Opsional Analisis Harapan / Gap */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={includeHarapan}
                      onChange={(e) => setIncludeHarapan(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Aktifkan Modul Opsional Tingkat Harapan (Analisis Gap = Kinerja − Harapan)
                  </label>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Nilai Harapan/Gap dilaporkan terpisah dari indeks kepuasan.
                  </span>
                </div>
              </div>

              {/* 6 Dimensions (23 items) */}
              <div className="space-y-6">
                {SURVEI_DIMENSI_META.map((dim) => {
                  const qs = SURVEI_KEPUASAN_QUESTIONS.filter((q) => q.dimensi === dim.dimensi);
                  const dimSkor = liveScores.skorPerDimensi[dim.dimensi] ?? 0;
                  const dimGap =
                    includeHarapan && liveScores.gapPerDimensi
                      ? liveScores.gapPerDimensi[dim.dimensi]
                      : undefined;

                  return (
                    <div
                      key={dim.kode}
                      className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200/80 dark:border-slate-700">
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {dim.dimensi} ({dim.jumlahButir} Butir)
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {dim.deskripsi}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-mono font-bold text-teal-700 dark:text-teal-300 tabular-nums block">
                            Rata-rata: {dimSkor > 0 ? `${dimSkor.toFixed(2)} / 5.00` : 'TB'}
                          </span>
                          {dimGap !== undefined && dimSkor > 0 && (
                            <span
                              className={`text-[10px] font-mono font-semibold ${
                                dimGap >= 0 ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              Gap (K−H): {dimGap >= 0 ? `+${dimGap.toFixed(2)}` : dimGap.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        {qs.map((q) => {
                          const currentVal = ratings[q.id];
                          return (
                            <div key={q.id} className="space-y-2 pb-3 border-b last:border-b-0 border-slate-200/50 dark:border-slate-700/40">
                              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                                {q.nomor}. {q.pertanyaan}
                              </div>

                              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                {LIKERT_OPTIONS.map((opt) => {
                                  const selected = currentVal === opt.val;
                                  return (
                                    <button
                                      key={opt.val}
                                      type="button"
                                      onClick={() =>
                                        setRatings((prev) => ({ ...prev, [q.id]: opt.val }))
                                      }
                                      className={`px-2 py-2 rounded-lg text-[11px] font-semibold border text-center transition cursor-pointer ${
                                        selected
                                          ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setRatings((prev) => ({ ...prev, [q.id]: 'TB' }))
                                  }
                                  className={`px-2 py-2 rounded-lg text-[11px] font-bold border text-center transition cursor-pointer ${
                                    currentVal === 'TB'
                                      ? 'bg-slate-700 border-slate-700 text-white shadow-sm'
                                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-500'
                                  }`}
                                  title="Tidak Berkenaan / Tidak pernah mengalami layanan ini"
                                >
                                  TB · Tidak Berkenaan
                                </button>
                              </div>

                              {includeHarapan && currentVal !== 'TB' && (
                                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                                    Tingkat Harapan (1–5):
                                  </span>
                                  {([1, 2, 3, 4, 5] as const).map((hv) => (
                                    <button
                                      key={hv}
                                      type="button"
                                      onClick={() =>
                                        setHarapanRatings((prev) => ({ ...prev, [q.id]: hv }))
                                      }
                                      className={`w-7 h-7 rounded-md font-mono font-bold border transition cursor-pointer ${
                                        harapanRatings[q.id] === hv
                                          ? 'bg-indigo-600 border-indigo-600 text-white'
                                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {hv}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bagian C: 4 Pertanyaan Terbuka */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px]">
                  Bagian C — Pertanyaan Terbuka Layanan Akademik (4 Butir)
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      1. Layanan akademik apa yang paling memuaskan selama periode ini? Mengapa?
                    </label>
                    <textarea
                      rows={3}
                      value={aspekPositif}
                      onChange={(e) => setAspekPositif(e.target.value)}
                      placeholder="Tuliskan layanan akademik, bimbingan, atau fasilitas yang paling memuaskan..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      2. Layanan apa yang paling perlu diperbaiki, dan apa kendala utama yang Anda alami?
                    </label>
                    <textarea
                      rows={3}
                      value={saranPerbaikan}
                      onChange={(e) => setSaranPerbaikan(e.target.value)}
                      placeholder="Jelaskan kendala atau hambatan layanan yang Anda temui..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      3. Perubahan konkret apa yang paling Anda harapkan pada periode berikutnya?
                    </label>
                    <textarea
                      rows={2}
                      value={harapanPerubahan}
                      onChange={(e) => setHarapanPerubahan(e.target.value)}
                      placeholder="Contoh: SLA surat penelitian maks. 2 hari kerja atau piket helpdesk hari Sabtu..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      4. Adakah saluran layanan atau informasi yang menurut Anda belum tersedia atau belum diketahui?
                    </label>
                    <textarea
                      rows={2}
                      value={saluranBelumTersedia}
                      onChange={(e) => setSaluranBelumTersedia(e.target.value)}
                      placeholder="Contoh: Pelacakan status pengajuan surat pengantar riset secara daring..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Dimensi Prioritas Perbaikan Prodi
                    </label>
                    <select
                      value={dimensiPrioritas}
                      onChange={(e) =>
                        setDimensiPrioritas(e.target.value as SurveiDimensiLayanan)
                      }
                      className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                    >
                      {SURVEI_DIMENSI_META.map((m) => (
                        <option key={m.kode} value={m.dimensi}>
                          {m.dimensi}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="inline-flex items-center gap-2 pt-4 cursor-pointer text-slate-700 dark:text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={isAnonim}
                      onChange={(e) => setIsAnonim(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    Sembunyikan nama saya pada laporan publik (Mode Anonim)
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                  Kirim Survei Pelayanan (23 Butir)
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Submission History */}
      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Riwayat Partisipasi Survei Pelayanan ({kelompokResponden})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Pantau bukti partisipasi serta status tindak lanjut Kaprodi atas saran perbaikan Anda.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          {mySubmissions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada riwayat pengisian survei pelayanan akademik pada kelompok {kelompokResponden}.
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Periode &amp; Token Validasi</th>
                  <th className="py-3 px-4">Indeks Kinerja</th>
                  <th className="py-3 px-4">Saran &amp; Respon Kaprodi</th>
                  <th className="py-3 px-4">Status Tindak Lanjut</th>
                  <th className="py-3 px-4 text-right">Bukti</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {mySubmissions.map((sub) => (
                  <tr
                    key={sub.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {sub.periodeNama}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {sub.tokenValidasi} · {sub.tanggalPengisian.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {sub.indeksKepuasanPersen}% ({sub.skorRataRata.toFixed(2)}/5)
                      <div className="text-[10px] text-slate-500 font-normal">
                        Valid: {sub.validCountTotal ?? 23} · TB: {sub.tbCountTotal ?? 0}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-md space-y-1">
                      <div className="text-slate-700 dark:text-slate-300">{sub.saranPerbaikan}</div>
                      {sub.harapanPerubahan && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Harapan: {sub.harapanPerubahan}
                        </div>
                      )}
                      {sub.catatanTindakLanjutKaprodi && (
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                          Respon Kaprodi: {sub.catatanTindakLanjutKaprodi}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-semibold text-slate-700 dark:text-slate-200">
                      {sub.statusTindakLanjut}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => printBuktiSurveiKepuasanMahasiswaPdf(sub)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-600" />
                        Cetak PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 dark:bg-emerald-700 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 dark:border-emerald-600 flex items-center gap-2.5 text-xs font-semibold max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-white shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
