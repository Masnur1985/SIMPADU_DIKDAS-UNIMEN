import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  RefreshCw,
  HardDriveDownload,
  UploadCloud,
  CheckCircle2,
  Copy,
  Laptop,
  Smartphone,
  Tablet,
  X,
  Cloud,
  Database,
  FileUp,
} from 'lucide-react';

interface SyncModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SyncModal: React.FC<SyncModalProps> = ({ isOpen, onClose }) => {
  const {
    lastSyncTime,
    cloudSyncConnected,
    exportDatabaseJson,
    importDatabaseJson,
    sinkronisasiSemuaDatabase,
    showToast,
    mataKuliahList,
    mahasiswaList,
    edomSubmissions,
    surveiKepuasanSubmissions,
    surveiVisiSubmissions,
    ppeppDokumenList,
  } = useApp();

  const [importJsonText, setImportJsonText] = useState('');
  const [copySuccess, setCopySuccess] = useState(false);
  const [activeDevice, setActiveDevice] = useState<'laptop' | 'tablet' | 'smartphone'>('laptop');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleCopyBackup = async () => {
    try {
      const json = exportDatabaseJson();
      await navigator.clipboard.writeText(json);
      setCopySuccess(true);
      showToast({
        title: 'JSON Cadangan Disalin',
        message: 'Snapshot lengkap seluruh modul SIMPRODI disalin ke papan klip.',
        variant: 'info',
        category: 'sistem',
      });
      setTimeout(() => setCopySuccess(false), 2500);
    } catch {
      showToast({
        title: 'Gagal Menyalin Otomatis',
        message: 'Silakan gunakan tombol Unduh File JSON untuk menyimpan cadangan.',
        variant: 'warning',
        category: 'sistem',
      });
    }
  };

  const handleDownloadBackupFile = () => {
    const json = exportDatabaseJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `SIMPRODI_S2_Backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast({
      title: 'Berkas Cadangan Diunduh',
      message: 'File JSON cadangan lengkap SIMPRODI berhasil dibuat.',
      variant: 'success',
      category: 'ekspor',
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setImportJsonText(content);
      showToast({
        title: 'Berkas JSON Dimuat',
        message: `File "${file.name}" siap diterapkan ke sistem.`,
        variant: 'info',
        category: 'sistem',
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImport = () => {
    if (!importJsonText.trim()) {
      showToast({
        title: 'Data JSON Kosong',
        message: 'Tempelkan teks JSON backup atau pilih berkas .json terlebih dahulu.',
        variant: 'warning',
        category: 'sistem',
      });
      return;
    }
    const success = importDatabaseJson(importJsonText);
    if (success) {
      setImportJsonText('');
      onClose();
    } else {
      showToast({
        title: 'Format JSON Tidak Valid',
        message: 'Pastikan struktur file berasal dari ekspor cadangan SIMPRODI.',
        variant: 'error',
        category: 'sistem',
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 border border-slate-200 dark:border-slate-700 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
          aria-label="Tutup modal sinkronisasi"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Sinkronisasi Data Antarperangkat & Cloud
            </h3>
            <p className="text-xs text-slate-500">
              Penyelarasan penyimpanan lokal, antar-tab, dan Cloud Firestore SIMPRODI S2 Dikdas
            </p>
          </div>
        </div>

        {/* Sync Status Banner */}
        <div className="mt-5 p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {cloudSyncConnected ? (
              <Cloud className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Database className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {cloudSyncConnected
                    ? 'Cloud Firestore + Lokal Tersinkron'
                    : 'Penyimpanan Lokal & Antar-Tab Aktif'}
                </span>
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                Terakhir diperbarui: {lastSyncTime}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sinkronisasiSemuaDatabase();
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sinkronkan Semua Database</span>
          </button>
        </div>

        {/* Summary Snapshot */}
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-5 gap-2 text-center">
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2">
            <p className="text-xs font-extrabold text-slate-800 dark:text-white">{mataKuliahList.length}</p>
            <p className="text-[10px] text-slate-500">MK & RPS</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2">
            <p className="text-xs font-extrabold text-slate-800 dark:text-white">{mahasiswaList.length}</p>
            <p className="text-[10px] text-slate-500">Mahasiswa</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2">
            <p className="text-xs font-extrabold text-slate-800 dark:text-white">{edomSubmissions.length}</p>
            <p className="text-[10px] text-slate-500">Respon EDOM</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2">
            <p className="text-xs font-extrabold text-slate-800 dark:text-white">
              {surveiKepuasanSubmissions.length + surveiVisiSubmissions.length}
            </p>
            <p className="text-[10px] text-slate-500">Survei Mutu</p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2 col-span-3 sm:col-span-1">
            <p className="text-xs font-extrabold text-slate-800 dark:text-white">{ppeppDokumenList.length}</p>
            <p className="text-[10px] text-slate-500">Dok. PPEPP</p>
          </div>
        </div>

        {/* Device Mode Preview */}
        <div className="mt-4">
          <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Profil Perangkat Akses:
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => setActiveDevice('laptop')}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                activeDevice === 'laptop'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Laptop className="w-4 h-4" />
              <span className="text-[11px]">Laptop / PC</span>
            </button>
            <button
              onClick={() => setActiveDevice('tablet')}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                activeDevice === 'tablet'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Tablet className="w-4 h-4" />
              <span className="text-[11px]">Tablet</span>
            </button>
            <button
              onClick={() => setActiveDevice('smartphone')}
              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition ${
                activeDevice === 'smartphone'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span className="text-[11px]">Smartphone</span>
            </button>
          </div>
        </div>

        {/* Backup & Import Tools */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Cadangan & Pemulihan Snapshot JSON:
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyBackup}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center gap-1"
              >
                <Copy className="w-3 h-3" />
                {copySuccess ? 'Tersalin!' : 'Salin JSON'}
              </button>
              <button
                onClick={handleDownloadBackupFile}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center gap-1"
              >
                <HardDriveDownload className="w-3 h-3" />
                Unduh File
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-[11px] font-bold transition flex items-center gap-1"
              >
                <FileUp className="w-3 h-3" />
                Muat File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>

          <div>
            <textarea
              rows={3}
              value={importJsonText}
              onChange={(e) => setImportJsonText(e.target.value)}
              placeholder="Tempel data JSON cadangan atau klik Muat File untuk sinkronisasi antarperangkat..."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-mono text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="flex justify-end">
            <button
              onClick={handleImport}
              className="px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold transition flex items-center gap-1.5"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Terapkan Sinkronisasi Perangkat
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

