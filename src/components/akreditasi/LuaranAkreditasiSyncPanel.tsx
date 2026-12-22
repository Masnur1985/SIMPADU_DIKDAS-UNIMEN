import React, { useState, useMemo } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Award,
  BookOpen,
  FlaskConical,
  HeartHandshake,
  ShieldCheck,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const LuaranAkreditasiSyncPanel: React.FC = () => {
  const {
    userRole,
    dosenLuaranList,
    mahasiswaKaryaList,
    verifyDosenLuaranAkreditasi,
    verifyMahasiswaKaryaAkreditasi,
    syncLuaranKeDataDukungAkreditasi,
    lastSyncTime
  } = useApp();

  const [activeSource, setActiveSource] = useState<'dosen' | 'mahasiswa'>('dosen');
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Menunggu Verifikasi' | 'Terverifikasi Akreditasi'>('Semua');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const canVerify = userRole === 'gpmf' || userRole === 'admin' || userRole === 'direktur' || userRole === 'kaprodi';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const verifierLabel =
    userRole === 'gpmf'
      ? 'Nurwafiqah Amirah Budi, S.Pd., M.Pd. (Ketua GPMF)'
      : userRole === 'direktur'
      ? 'Dr. Drs. Yunus Busa, M.Si. (Direktur PPs)'
      : userRole === 'admin'
      ? 'Admin Mutu & Taskforce SIMPRODI'
      : 'Dr. Masnur, S.Pd., M.Pd. (Kaprodi)';

  const summary = useMemo(() => {
    const dTotal = dosenLuaranList.length;
    const dVerified = dosenLuaranList.filter((i) => i.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length;
    const dPending = dosenLuaranList.filter((i) => i.statusValidasiAkreditasi === 'Menunggu Verifikasi').length;

    const mTotal = mahasiswaKaryaList.length;
    const mVerified = mahasiswaKaryaList.filter((i) => i.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length;
    const mPending = mahasiswaKaryaList.filter((i) => i.statusValidasiAkreditasi === 'Menunggu Verifikasi').length;

    return { dTotal, dVerified, dPending, mTotal, mVerified, mPending };
  }, [dosenLuaranList, mahasiswaKaryaList]);

  const filteredDosen = useMemo(
    () =>
      dosenLuaranList.filter(
        (i) => filterStatus === 'Semua' || i.statusValidasiAkreditasi === filterStatus
      ),
    [dosenLuaranList, filterStatus]
  );

  const filteredMahasiswa = useMemo(
    () =>
      mahasiswaKaryaList.filter(
        (i) => filterStatus === 'Semua' || i.statusValidasiAkreditasi === filterStatus
      ),
    [mahasiswaKaryaList, filterStatus]
  );

  const handleSyncNow = () => {
    const res = syncLuaranKeDataDukungAkreditasi(verifierLabel);
    showToast(
      `Sinkronisasi selesai (${res.timestamp}): ${res.dosenSynced} luaran Dosen & ${res.mahasiswaSynced} karya Mahasiswa aktif di Data Dukung.`
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-5 shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              Sinkronisasi Real-Time SPU-4 & SPU-5
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Pembaruan terakhir: {lastSyncTime}
            </span>
          </div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1.5 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Integrasi Input Luaran Dosen (K7/K8) & Publikasi/HKI Mahasiswa S2 (SPU-4)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Verifikasi pengajuan langsung dari role Dosen & Mahasiswa agar otomatis terhitung pada kelengkapan Data Dukung Akreditasi LAMDIK.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Sinkronkan Semua ke Data Dukung
        </button>
      </div>

      {/* Quick Switcher & Counters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveSource('dosen')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
              activeSource === 'dosen'
                ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Luaran Dosen: Penelitian, PKM, Publikasi, HKI & Paten ({summary.dTotal})
            {summary.dPending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-black">
                {summary.dPending} Baru
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSource('mahasiswa')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
              activeSource === 'mahasiswa'
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            Karya Mahasiswa S2: Sinta 2, Sinta 3 & Paten HKI ({summary.mTotal})
            {summary.mPending > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-500 text-white font-black">
                {summary.mPending} Baru
              </span>
            )}
          </button>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as any)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <option value="Semua">Semua Status Validasi</option>
          <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
          <option value="Terverifikasi Akreditasi">Terverifikasi Akreditasi</option>
        </select>
      </div>

      {/* Sync Table */}
      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
        {activeSource === 'dosen' ? (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Kategori & LAMDIK</th>
                <th className="py-2.5 px-3">Judul & Dosen DTPS</th>
                <th className="py-2.5 px-3">No. Kontrak / DOI / DJKI</th>
                <th className="py-2.5 px-3">Status</th>
                {canVerify && <th className="py-2.5 px-3 text-right">Verifikasi Akreditasi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredDosen.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-bold text-teal-700 dark:text-teal-300 block">
                      {item.kategori}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {item.kriteriaKode} • Elemen #{item.elemenAkreditasiNomor}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 max-w-md">
                    <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                      {item.judul}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.dosenNama} • {item.skemaAtauPenerbit} ({item.tahun})
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {item.nomorKontrakAtauSertifikat}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {item.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" /> Terverifikasi
                      </span>
                    ) : item.statusValidasiAkreditasi === 'Perlu Dilengkapi' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[11px]">
                        <AlertTriangle className="w-3 h-3" /> Perlu Dilengkapi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold text-[11px]">
                        <Clock className="w-3 h-3" /> Menunggu Verifikasi
                      </span>
                    )}
                  </td>
                  {canVerify && (
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                      {item.statusValidasiAkreditasi !== 'Terverifikasi Akreditasi' && (
                        <button
                          type="button"
                          onClick={() => {
                            verifyDosenLuaranAkreditasi(
                              item.id,
                              'Terverifikasi Akreditasi',
                              verifierLabel,
                              `Diverifikasi sahih untuk Data Dukung ${item.kriteriaKode} Elemen #${item.elemenAkreditasiNomor}.`
                            );
                            showToast(`Luaran "${item.judul.slice(0, 36)}..." diverifikasi.`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Verifikasi
                        </button>
                      )}
                      {item.statusValidasiAkreditasi !== 'Perlu Dilengkapi' && (
                        <button
                          type="button"
                          onClick={() => {
                            verifyDosenLuaranAkreditasi(
                              item.id,
                              'Perlu Dilengkapi',
                              verifierLabel,
                              'Mohon lengkapi lampiran kontrak/sertifikat atau tautan DOI aktif.'
                            );
                            showToast('Status diubah menjadi Perlu Dilengkapi.');
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-100 hover:text-rose-700 font-semibold text-[11px] cursor-pointer"
                        >
                          Minta Revisi
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3">Kategori SPU-4</th>
                <th className="py-2.5 px-3">Judul Karya & Mahasiswa S2</th>
                <th className="py-2.5 px-3">DOI / Sertifikat DJKI</th>
                <th className="py-2.5 px-3">Status</th>
                {canVerify && <th className="py-2.5 px-3 text-right">Verifikasi SPU-4</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredMahasiswa.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300 block">
                      {item.kategori}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      SPU-4 • Elemen #{item.elemenAkreditasiNomor}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 max-w-md">
                    <div className="font-bold text-slate-900 dark:text-white line-clamp-1">
                      {item.judul}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.mahasiswaNama} (NIM {item.mahasiswaNim}) • {item.peranPenulis} • {item.statusPublikasi}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                    {item.nomorDoiAtauSertifikatHki}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    {item.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" /> Terverifikasi
                      </span>
                    ) : item.statusValidasiAkreditasi === 'Perlu Dilengkapi' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-bold text-[11px]">
                        <AlertTriangle className="w-3 h-3" /> Perlu Dilengkapi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold text-[11px]">
                        <Clock className="w-3 h-3" /> Menunggu Verifikasi
                      </span>
                    )}
                  </td>
                  {canVerify && (
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                      {item.statusValidasiAkreditasi !== 'Terverifikasi Akreditasi' && (
                        <button
                          type="button"
                          onClick={() => {
                            verifyMahasiswaKaryaAkreditasi(
                              item.id,
                              'Terverifikasi Akreditasi',
                              verifierLabel,
                              `Valid mendukung SPU-4 Elemen #14 (${item.kategori} oleh ${item.mahasiswaNama}).`
                            );
                            showToast(`Karya "${item.mahasiswaNama}" diverifikasi untuk SPU-4.`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Verifikasi
                        </button>
                      )}
                      {item.statusValidasiAkreditasi !== 'Perlu Dilengkapi' && (
                        <button
                          type="button"
                          onClick={() => {
                            verifyMahasiswaKaryaAkreditasi(
                              item.id,
                              'Perlu Dilengkapi',
                              verifierLabel,
                              'Mohon unggah ulang bukti LoA/PDF terbitan Sinta 2/3 atau sertifikat HKI DJKI.'
                            );
                            showToast('Status diubah menjadi Perlu Dilengkapi.');
                          }}
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-rose-100 hover:text-rose-700 font-semibold text-[11px] cursor-pointer"
                        >
                          Minta Revisi
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {toastMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
