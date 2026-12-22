import React, { useMemo, useState } from 'react';
import {
  GitBranch,
  GitCommit,
  GitCompare,
  Upload,
  FileText,
  Download,
  RotateCcw,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  MessageSquare,
  Send,
  FileSpreadsheet,
  Printer,
  ChevronRight,
  X,
  ArrowUpRight,
  ExternalLink,
  Trash2,
  Eye,
  BookOpen
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  FrekuensiUnggahBerkala,
  JurnalAkademikManuscript,
  JurnalVersionSnapshot,
  StatusReviewJurnal,
  TipeNaskahJurnal
} from '../../types/jurnalAkademik';
import {
  exportJurnalAkademikCsv,
  printRiwayatVersiJurnalPdf
} from '../../utils/export';

interface JurnalAkademikModuleProps {
  role: 'mahasiswa' | 'dosen';
}

interface DiffLine {
  type: 'added' | 'removed' | 'same';
  text: string;
}

function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = (oldText || '').split('\n');
  const b = (newText || '').split('\n');
  const m = a.length;
  const n = b.length;

  // LCS matrix for clean scholarly paragraph/line comparison
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ type: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'removed', text: a[i] });
      i++;
    } else {
      lines.push({ type: 'added', text: b[j] });
      j++;
    }
  }
  while (i < m) {
    lines.push({ type: 'removed', text: a[i++] });
  }
  while (j < n) {
    lines.push({ type: 'added', text: b[j++] });
  }
  return lines;
}

function suggestNextVersion(currentTag: string, mode: 'minor' | 'major'): string {
  const match = currentTag.match(/v?(\d+)\.(\d+)/i);
  if (!match) return mode === 'major' ? 'v2.0' : 'v1.1';
  const major = parseInt(match[1], 10);
  const minor = parseInt(match[2], 10);
  if (mode === 'major') return `v${major + 1}.0`;
  return `v${major}.${minor + 1}`;
}

function getStatusColorClass(status: StatusReviewJurnal): string {
  switch (status) {
    case 'Disetujui Pembimbing':
    case 'Siap Publikasi / Ujian':
      return 'text-emerald-700 dark:text-emerald-400';
    case 'Diajukan Review Pembimbing':
    case 'Dalam Penelaahan':
      return 'text-amber-700 dark:text-amber-400';
    case 'Perlu Revisi':
      return 'text-rose-700 dark:text-rose-400';
    default:
      return 'text-slate-600 dark:text-slate-400';
  }
}

export const JurnalAkademikModule: React.FC<JurnalAkademikModuleProps> = ({ role }) => {
  const {
    activeUserId,
    mahasiswaList,
    dosenList,
    tesisList,
    jurnalAkademikList,
    createJurnalManuscript,
    uploadJurnalVersion,
    restoreJurnalVersion,
    reviewJurnalVersion,
    addJurnalKomentar,
    deleteJurnalManuscript,
  } = useApp();

  const currentMhs = mahasiswaList.find((m) => m.id === activeUserId) || mahasiswaList[0];
  const currentDosen = dosenList.find((d) => d.id === activeUserId) || dosenList[0];

  const actorId = role === 'mahasiswa' ? currentMhs.id : currentDosen.id;
  const actorNama =
    role === 'mahasiswa'
      ? currentMhs.nama
      : `${currentDosen.nama}${currentDosen.gelar ? `, ${currentDosen.gelar}` : ''}`;

  // Dosen mode: 'bimbingan' vs 'pribadi'
  const [dosenScope, setDosenScope] = useState<'bimbingan' | 'pribadi'>('bimbingan');
  const [showAllProdiStudents, setShowAllProdiStudents] = useState<boolean>(false);

  // Filters
  const [filterTipe, setFilterTipe] = useState<'all' | TipeNaskahJurnal>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | StatusReviewJurnal>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Manuscript & Center Workspace Tab ('timeline' | 'diff' | 'diskusi')
  const [selectedManuscriptId, setSelectedManuscriptId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<'timeline' | 'diff' | 'diskusi'>('timeline');

  // Diff comparison state
  const [diffBaseVersionId, setDiffBaseVersionId] = useState<string>('');
  const [diffTargetVersionId, setDiffTargetVersionId] = useState<string>('');

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isUploadVersionModalOpen, setIsUploadVersionModalOpen] = useState(false);
  const [reviewModalTarget, setReviewModalTarget] = useState<{
    manuscriptId: string;
    version: JurnalVersionSnapshot;
  } | null>(null);
  const [confirmRollbackTarget, setConfirmRollbackTarget] = useState<{
    manuscriptId: string;
    version: JurnalVersionSnapshot;
  } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Toast feedback
  const [notice, setNotice] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 5000);
  };

  // Filtered Manuscripts for active role
  const scopedManuscripts = useMemo(() => {
    return jurnalAkademikList.filter((m) => {
      if (role === 'mahasiswa') {
        return m.pemilikRole === 'mahasiswa' && m.pemilikId === currentMhs.id;
      }
      if (dosenScope === 'pribadi') {
        return m.pemilikRole === 'dosen' && m.pemilikId === currentDosen.id;
      }
      // Dosen -> bimbingan mahasiswa
      if (m.pemilikRole !== 'mahasiswa') return false;
      if (showAllProdiStudents) return true;
      return m.pembimbingIds.includes(currentDosen.id);
    });
  }, [jurnalAkademikList, role, currentMhs.id, dosenScope, currentDosen.id, showAllProdiStudents]);

  const filteredManuscripts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedManuscripts.filter((m) => {
      if (filterTipe !== 'all' && m.tipeNaskah !== filterTipe) return false;
      if (filterStatus !== 'all' && m.statusTerakhir !== filterStatus) return false;
      if (q) {
        const match =
          m.judul.toLowerCase().includes(q) ||
          m.pemilikNama.toLowerCase().includes(q) ||
          m.pemilikIdentitas.toLowerCase().includes(q) ||
          m.targetJurnalAtauTahap.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [scopedManuscripts, filterTipe, filterStatus, searchQuery]);

  const activeManuscript = useMemo(() => {
    if (selectedManuscriptId) {
      const found = filteredManuscripts.find((m) => m.id === selectedManuscriptId);
      if (found) return found;
    }
    return filteredManuscripts[0] || null;
  }, [filteredManuscripts, selectedManuscriptId]);

  // Keep Diff selectors initialized whenever activeManuscript changes
  const resolvedDiffPair = useMemo(() => {
    if (!activeManuscript || activeManuscript.versions.length === 0) {
      return { base: null, target: null };
    }
    const vers = activeManuscript.versions;
    const defaultTarget = vers[vers.length - 1];
    const defaultBase = vers.length >= 2 ? vers[vers.length - 2] : vers[0];

    const base = vers.find((v) => v.id === diffBaseVersionId) || defaultBase;
    const target = vers.find((v) => v.id === diffTargetVersionId) || defaultTarget;
    return { base, target };
  }, [activeManuscript, diffBaseVersionId, diffTargetVersionId]);

  const diffLines = useMemo(() => {
    if (!resolvedDiffPair.base || !resolvedDiffPair.target) return [];
    return computeLineDiff(
      resolvedDiffPair.base.kontenRingkasan,
      resolvedDiffPair.target.kontenRingkasan
    );
  }, [resolvedDiffPair]);

  // Summary metrics
  const stats = useMemo(() => {
    const totalNaskah = scopedManuscripts.length;
    const totalVersi = scopedManuscripts.reduce((sum, m) => sum + m.versions.length, 0);
    const perluReview = scopedManuscripts.filter(
      (m) =>
        m.statusTerakhir === 'Diajukan Review Pembimbing' ||
        m.statusTerakhir === 'Dalam Penelaahan'
    ).length;
    const disetujui = scopedManuscripts.filter(
      (m) =>
        m.statusTerakhir === 'Disetujui Pembimbing' ||
        m.statusTerakhir === 'Siap Publikasi / Ujian'
    ).length;
    return { totalNaskah, totalVersi, perluReview, disetujui };
  }, [scopedManuscripts]);

  // =========================================================================
  // FORM STATES: CREATE NEW MANUSCRIPT (v1.0)
  // =========================================================================
  const myTesis = tesisList.find((t) => t.mahasiswaId === currentMhs.id);
  const [newTipe, setNewTipe] = useState<TipeNaskahJurnal>('Draft Tesis');
  const [newJudul, setNewJudul] = useState('');
  const [newAbstrak, setNewAbstrak] = useState('');
  const [newTarget, setNewTarget] = useState('');
  const [newFrekuensi, setNewFrekuensi] = useState<FrekuensiUnggahBerkala>('Mingguan');
  const [newTahap, setNewTahap] = useState('Bab I (Pendahuluan & Rumusan Masalah)');
  const [newNamaFile, setNewNamaFile] = useState('');
  const [newUkuranFile, setNewUkuranFile] = useState('1.4 MB');
  const [newFileDataUrl, setNewFileDataUrl] = useState<string | undefined>(undefined);
  const [newTautanEksternal, setNewTautanEksternal] = useState('');
  const [newChangelog, setNewChangelog] = useState('Unggahan naskah awal versi v1.0 untuk pencatatan kontrol versi.');
  const [newKontenRingkasan, setNewKontenRingkasan] = useState('');
  const [newJumlahKata, setNewJumlahKata] = useState<number>(3200);
  const [newJumlahHalaman, setNewJumlahHalaman] = useState<number>(15);
  const [newTurnitin, setNewTurnitin] = useState<string>('14.5');
  const [newStatusAwal, setNewStatusAwal] = useState<StatusReviewJurnal>(
    role === 'mahasiswa' ? 'Diajukan Review Pembimbing' : 'Draf Pribadi'
  );

  // =========================================================================
  // FORM STATES: UPLOAD NEW PERIODIC VERSION
  // =========================================================================
  const [bumpMode, setBumpMode] = useState<'minor' | 'major'>('minor');
  const [upVersionTag, setUpVersionTag] = useState('');
  const [upTahap, setUpTahap] = useState('');
  const [upNamaFile, setUpNamaFile] = useState('');
  const [upUkuranFile, setUpUkuranFile] = useState('1.8 MB');
  const [upFileDataUrl, setUpFileDataUrl] = useState<string | undefined>(undefined);
  const [upTautanEksternal, setUpTautanEksternal] = useState('');
  const [upChangelog, setUpChangelog] = useState('');
  const [upKontenRingkasan, setUpKontenRingkasan] = useState('');
  const [upJumlahKata, setUpJumlahKata] = useState<number>(4000);
  const [upJumlahHalaman, setUpJumlahHalaman] = useState<number>(18);
  const [upTurnitin, setUpTurnitin] = useState<string>('12.0');
  const [upStatusUnggah, setUpStatusUnggah] = useState<StatusReviewJurnal>(
    role === 'mahasiswa' ? 'Diajukan Review Pembimbing' : 'Draf Pribadi'
  );

  // =========================================================================
  // FORM STATES: REVIEW & DISKUSI
  // =========================================================================
  const [revStatus, setRevStatus] = useState<StatusReviewJurnal>('Disetujui Pembimbing');
  const [revCatatan, setRevCatatan] = useState('');
  const [komentarInput, setKomentarInput] = useState('');

  // Handle browser File reading (stores DataURL up to 1.5MB safely for localStorage)
  const handleFileInputChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'create' | 'upload'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = file.size / 1024;
    const sizeLabel =
      sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(sizeKb))} KB`;

    if (target === 'create') {
      setNewNamaFile(file.name);
      setNewUkuranFile(sizeLabel);
    } else {
      setUpNamaFile(file.name);
      setUpUkuranFile(sizeLabel);
    }

    if (file.size <= 1.5 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          if (target === 'create') setNewFileDataUrl(reader.result);
          else setUpFileDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      if (target === 'create') setNewFileDataUrl(undefined);
      else setUpFileDataUrl(undefined);
    }
  };

  const handleDownloadSnapshotFile = (
    manuscript: JurnalAkademikManuscript,
    version: JurnalVersionSnapshot
  ) => {
    if (version.fileDataUrl) {
      const a = document.createElement('a');
      a.href = version.fileDataUrl;
      a.download = version.namaFile;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast(`Berkas "${version.namaFile}" (${version.versionTag}) berhasil diunduh.`);
      return;
    }

    // Generate clean scholarly text snapshot if file is a reference seed
    const content = [
      `REKAM ARSIP JURNAL AKADEMIK - SIMPRODI S2 PENDIDIKAN DASAR UNIMEN`,
      `==================================================================`,
      `Judul         : ${manuscript.judul}`,
      `Tipe Naskah   : ${manuscript.tipeNaskah}`,
      `Penulis       : ${manuscript.pemilikNama} (${manuscript.pemilikIdentitas})`,
      `Target        : ${manuscript.targetJurnalAtauTahap}`,
      `Versi         : ${version.versionTag} (Commit #${version.commitHash})`,
      `Tanggal Unggah: ${version.tanggalLabel} ${version.waktuLabel}`,
      `Tahap         : ${version.tahap}`,
      `Nama File Asli: ${version.namaFile} (${version.ukuranFile})`,
      `Metrik        : ${version.jumlahKata} kata | ${version.jumlahHalaman} halaman | Turnitin ${version.persenKemiripanTurnitin ?? '-'}%`,
      `Status Review : ${version.statusSaatUnggah}`,
      ``,
      `LOG PERUBAHAN VERSI:`,
      version.ringkasanPerubahan,
      ``,
      `RINGKASAN / EKSERPT ISI NASKAH (${version.versionTag}):`,
      version.kontenRingkasan || manuscript.abstrakSingkat,
      version.catatanReviewer ? `\nCATATAN REVIEWER (${version.reviewerNama}):\n${version.catatanReviewer}` : '',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${version.namaFile.replace(/\.[^.]+$/, '')}_${version.versionTag}_Ringkasan.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Snapshot naskah ${version.versionTag} (${version.namaFile}) diunduh.`);
  };

  const handleOpenCreateModal = () => {
    setNewTipe('Draft Tesis');
    setNewJudul(role === 'mahasiswa' && myTesis?.judulTesis ? myTesis.judulTesis : '');
    setNewAbstrak('');
    setNewTarget(role === 'mahasiswa' ? 'Sidang Ujian Tutup / Sinta 2' : 'Jurnal Sinta 2 / Scopus');
    setNewFrekuensi('Mingguan');
    setNewTahap(role === 'mahasiswa' ? 'Bab I - III (Draft Awal)' : 'Outline & Naskah Awal (IMRAD)');
    setNewNamaFile('');
    setNewUkuranFile('1.4 MB');
    setNewFileDataUrl(undefined);
    setNewTautanEksternal('');
    setNewChangelog('Inisialisasi repositori versi naskah (v1.0).');
    setNewKontenRingkasan('BAB I / ABSTRACT\nTuliskan ringkasan substansi versi awal di sini agar sistem dapat membandingkan perubahan antar-versi secara otomatis.');
    setNewJumlahKata(3200);
    setNewJumlahHalaman(14);
    setNewTurnitin('14.0');
    setNewStatusAwal(role === 'mahasiswa' ? 'Diajukan Review Pembimbing' : 'Draf Pribadi');
    setIsCreateModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJudul.trim() || !newChangelog.trim()) return;

    const pembimbingIds =
      role === 'mahasiswa'
        ? [
            myTesis?.pembimbing1Id || currentMhs.pembimbing1Id,
            myTesis?.pembimbing2Id || currentMhs.pembimbing2Id,
          ].filter(Boolean)
        : [];
    const pembimbingNames = pembimbingIds.map((id) => {
      const d = dosenList.find((x) => x.id === id);
      return d ? `${d.nama}, ${d.gelar}` : id;
    });

    const created = createJurnalManuscript({
      pemilikId: actorId,
      pemilikNama: actorNama,
      pemilikRole: role,
      pemilikIdentitas: role === 'mahasiswa' ? currentMhs.nim : currentDosen.nidn,
      angkatan: role === 'mahasiswa' ? currentMhs.angkatan : undefined,
      konsentrasi: role === 'mahasiswa' ? currentMhs.konsentrasi : currentDosen.keahlian,
      tipeNaskah: newTipe,
      judul: newJudul.trim(),
      abstrakSingkat: newAbstrak.trim() || newChangelog.trim(),
      targetJurnalAtauTahap: newTarget.trim() || 'Sidang Tesis / Publikasi Jurnal',
      pembimbingIds,
      pembimbingNames,
      frekuensiUnggahBerkala: newFrekuensi,
      initialVersion: {
        tahap: newTahap.trim(),
        namaFile:
          newNamaFile.trim() ||
          `${newTipe.replace(/\s+/g, '_')}_${actorNama.replace(/\s+/g, '_')}_v1.0.pdf`,
        ukuranFile: newUkuranFile,
        fileDataUrl: newFileDataUrl,
        tautanEksternal: newTautanEksternal.trim() || undefined,
        ringkasanPerubahan: newChangelog.trim(),
        kontenRingkasan: newKontenRingkasan.trim() || newAbstrak.trim() || newJudul.trim(),
        jumlahKata: Number(newJumlahKata) || 1000,
        jumlahHalaman: Number(newJumlahHalaman) || 5,
        persenKemiripanTurnitin: newTurnitin ? Number(newTurnitin) : undefined,
        statusSaatUnggah: newStatusAwal,
      },
    });

    setSelectedManuscriptId(created.id);
    setIsCreateModalOpen(false);
    showToast(`Naskah "${created.judul}" berhasil dibuat dengan versi awal v1.0.`);
  };

  const handleOpenUploadVersion = (manuscript: JurnalAkademikManuscript) => {
    const latest = manuscript.versions[manuscript.versions.length - 1];
    setBumpMode('minor');
    setUpVersionTag(suggestNextVersion(manuscript.currentVersionTag, 'minor'));
    setUpTahap(latest?.tahap || 'Revisi Berkala');
    setUpNamaFile('');
    setUpUkuranFile(latest?.ukuranFile || '2.0 MB');
    setUpFileDataUrl(undefined);
    setUpTautanEksternal(latest?.tautanEksternal || '');
    setUpChangelog('');
    setUpKontenRingkasan(latest?.kontenRingkasan || manuscript.abstrakSingkat);
    setUpJumlahKata((latest?.jumlahKata || 3000) + 450);
    setUpJumlahHalaman((latest?.jumlahHalaman || 12) + 2);
    setUpTurnitin(
      latest?.persenKemiripanTurnitin !== undefined
        ? Math.max(2, Number((latest.persenKemiripanTurnitin - 1.5).toFixed(1))).toString()
        : '11.5'
    );
    setUpStatusUnggah(role === 'mahasiswa' ? 'Diajukan Review Pembimbing' : 'Draf Pribadi');
    setIsUploadVersionModalOpen(true);
  };

  const handleUploadVersionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeManuscript || !upVersionTag.trim() || !upChangelog.trim()) return;

    const latest = activeManuscript.versions[activeManuscript.versions.length - 1];
    const snap = uploadJurnalVersion(activeManuscript.id, {
      versionTag: upVersionTag.trim(),
      authorId: actorId,
      authorNama: actorNama,
      authorRole: role,
      tahap: upTahap.trim() || 'Pembaruan Berkala',
      namaFile:
        upNamaFile.trim() ||
        `${activeManuscript.tipeNaskah.replace(/\s+/g, '_')}_${upVersionTag.trim()}.pdf`,
      ukuranFile: upUkuranFile,
      fileDataUrl: upFileDataUrl,
      tautanEksternal: upTautanEksternal.trim() || undefined,
      ringkasanPerubahan: upChangelog.trim(),
      kontenRingkasan: upKontenRingkasan.trim() || latest?.kontenRingkasan || '',
      jumlahKata: Number(upJumlahKata) || latest?.jumlahKata || 1500,
      jumlahHalaman: Number(upJumlahHalaman) || latest?.jumlahHalaman || 8,
      persenKemiripanTurnitin: upTurnitin ? Number(upTurnitin) : undefined,
      statusSaatUnggah: upStatusUnggah,
    });

    if (snap && latest) {
      setDiffBaseVersionId(latest.id);
      setDiffTargetVersionId(snap.id);
    }
    setIsUploadVersionModalOpen(false);
    showToast(`Versi ${upVersionTag.trim()} berhasil diunggah dan tercatat dalam riwayat kontrol versi.`);
  };

  const handleConfirmRollback = () => {
    if (!confirmRollbackTarget) return;
    const m = jurnalAkademikList.find((x) => x.id === confirmRollbackTarget.manuscriptId);
    if (!m) return;
    const nextTag = suggestNextVersion(m.currentVersionTag, 'minor');
    const restored = restoreJurnalVersion(
      m.id,
      confirmRollbackTarget.version.id,
      nextTag,
      actorId,
      actorNama,
      role
    );
    if (restored) {
      showToast(
        `Versi ${confirmRollbackTarget.version.versionTag} dipulihkan secara non-destruktif sebagai ${restored.versionTag}.`
      );
    }
    setConfirmRollbackTarget(null);
  };

  const handleOpenReviewModal = (manuscriptId: string, version: JurnalVersionSnapshot) => {
    setReviewModalTarget({ manuscriptId, version });
    setRevStatus(
      version.statusSaatUnggah === 'Diajukan Review Pembimbing'
        ? 'Disetujui Pembimbing'
        : version.statusSaatUnggah
    );
    setRevCatatan(version.catatanReviewer || '');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalTarget) return;
    reviewJurnalVersion(
      reviewModalTarget.manuscriptId,
      reviewModalTarget.version.id,
      revStatus,
      revCatatan.trim() || `Ditelaah oleh ${actorNama} dengan status ${revStatus}.`,
      actorId,
      actorNama
    );
    setReviewModalTarget(null);
    showToast(`Hasil review versi ${reviewModalTarget.version.versionTag} berhasil disimpan dan disinkronkan.`);
  };

  const handleSubmitKomentar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeManuscript || !komentarInput.trim()) return;
    addJurnalKomentar(activeManuscript.id, {
      versionTag: activeManuscript.currentVersionTag,
      penulisId: actorId,
      penulisNama: actorNama,
      penulisRole: role,
      pesan: komentarInput.trim(),
    });
    setKomentarInput('');
    showToast('Catatan diskusi terkirim ke lini masa naskah.');
  };

  const canModifyActiveManuscript =
    activeManuscript !== null &&
    activeManuscript.pemilikRole === role &&
    activeManuscript.pemilikId === actorId;

  const canReviewActiveManuscript = role === 'dosen' && dosenScope === 'bimbingan';

  return (
    <div className="space-y-6">
      {/* Notification Toast */}
      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Workspace */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Jurnal Akademik</span>
              <span aria-hidden="true">·</span>
              <span>Kontrol Versi Berkala</span>
              <span aria-hidden="true">·</span>
              <span>
                {role === 'mahasiswa'
                  ? `${currentMhs.nama} (${currentMhs.nim})`
                  : `${currentDosen.nama}, ${currentDosen.gelar}`}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Jurnal Akademik &amp; Kontrol Versi Naskah
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {role === 'mahasiswa'
                ? 'Unggah draft tesis dan manuskrip artikel ilmiah secara berkala dengan pencatatan riwayat versi, perbandingan revisi antar-versi, serta umpan balik langsung dari dosen pembimbing.'
                : 'Pantau unggahan berkala draft tesis/artikel mahasiswa bimbingan beserta kontrol versinya, sekaligus kelola repositori versi manuskrip penelitian dan publikasi Anda.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportJurnalAkademikCsv(filteredManuscripts)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Ekspor CSV</span>
            </button>
            {activeManuscript && (
              <button
                type="button"
                onClick={() => printRiwayatVersiJurnalPdf(activeManuscript)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-teal-600" />
                <span>Cetak Log PDF</span>
              </button>
            )}
            {(role === 'mahasiswa' || dosenScope === 'pribadi') && (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Naskah Baru (v1.0)</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Total Naskah Terpantau</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
              {stats.totalNaskah}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Total Snapshot Versi</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400 mt-0.5 block">
              {stats.totalVersi}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Menunggu Penelaahan</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-0.5 block">
              {stats.perluReview}
            </span>
          </div>
          <div>
            <span className="text-xs text-slate-500 dark:text-slate-400 block">Disetujui / Siap Publikasi</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5 block">
              {stats.disetujui}
            </span>
          </div>
        </div>
      </div>

      {/* Role Switch & Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {role === 'dosen' && (
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setDosenScope('bimbingan');
                  setSelectedManuscriptId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  dosenScope === 'bimbingan'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Naskah Mahasiswa Bimbingan
              </button>
              <button
                type="button"
                onClick={() => {
                  setDosenScope('pribadi');
                  setSelectedManuscriptId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  dosenScope === 'pribadi'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Draft Artikel &amp; Riset Saya
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            {(['all', 'Draft Tesis', 'Artikel Jurnal Ilmiah'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTipe(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  filterTipe === t
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                {t === 'all' ? 'Semua Tipe' : t}
              </button>
            ))}
          </div>

          {role === 'dosen' && dosenScope === 'bimbingan' && (
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 px-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showAllProdiStudents}
                onChange={(e) => setShowAllProdiStudents(e.target.checked)}
                className="rounded text-teal-600 focus:ring-teal-500"
              />
              <span>Tampilkan seluruh mahasiswa prodi</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Status</option>
            <option value="Draf Pribadi">Draf Pribadi</option>
            <option value="Diajukan Review Pembimbing">Diajukan Review Pembimbing</option>
            <option value="Dalam Penelaahan">Dalam Penelaahan</option>
            <option value="Perlu Revisi">Perlu Revisi</option>
            <option value="Disetujui Pembimbing">Disetujui Pembimbing</option>
            <option value="Siap Publikasi / Ujian">Siap Publikasi / Ujian</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, penulis, target..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Main Split Workspace: Manuscript List (Left) + Version Control Detail (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List Column */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredManuscripts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada naskah pada tampilan ini.
              </div>
              {(role === 'mahasiswa' || dosenScope === 'pribadi') && (
                <button
                  type="button"
                  onClick={handleOpenCreateModal}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition cursor-pointer"
                >
                  + Buat Naskah v1.0 Pertama
                </button>
              )}
            </div>
          ) : (
            filteredManuscripts.map((m) => {
              const isSelected = activeManuscript?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedManuscriptId(m.id);
                    setDiffBaseVersionId('');
                    setDiffTargetVersionId('');
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                    isSelected
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-400 dark:border-teal-600'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {m.tipeNaskah} · <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">{m.currentVersionTag}</span> ({m.versions.length} versi)
                    </span>
                    <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-teal-600' : 'text-slate-400'}`} />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1.5 line-clamp-2 leading-snug">
                    {m.judul}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 mt-2">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{m.pemilikNama}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${getStatusColorClass(m.statusTerakhir)}`}>
                      {m.statusTerakhir}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Detail & Version Control Workspace */}
        <div className="lg:col-span-8">
          {activeManuscript ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              {/* Manuscript Header */}
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{activeManuscript.tipeNaskah}</span>
                      <span aria-hidden="true">·</span>
                      <span>Jadwal Unggah: {activeManuscript.frekuensiUnggahBerkala}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${getStatusColorClass(activeManuscript.statusTerakhir)}`}>
                        {activeManuscript.statusTerakhir}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {activeManuscript.judul}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {activeManuscript.abstrakSingkat}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {canModifyActiveManuscript && (
                      <button
                        type="button"
                        onClick={() => handleOpenUploadVersion(activeManuscript)}
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Unggah Versi Baru</span>
                      </button>
                    )}
                    {canReviewActiveManuscript && activeManuscript.versions.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenReviewModal(
                            activeManuscript.id,
                            activeManuscript.versions[activeManuscript.versions.length - 1]
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Tinjau Versi Terbaru</span>
                      </button>
                    )}
                    {canModifyActiveManuscript && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeManuscript.id)}
                        title="Hapus naskah"
                        className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:border-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Metadata strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-400 block">Penulis</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {activeManuscript.pemilikNama}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500 block">
                      {activeManuscript.pemilikIdentitas}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Target</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {activeManuscript.targetJurnalAtauTahap}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Versi Aktif</span>
                    <span className="font-mono font-bold text-teal-700 dark:text-teal-400">
                      {activeManuscript.currentVersionTag}
                    </span>
                    <span className="text-[11px] text-slate-500 block tabular-nums">
                      {activeManuscript.versions.length} rilis tercatat
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Pembimbing / Penelaah</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300 line-clamp-2">
                      {activeManuscript.pembimbingNames.length > 0
                        ? activeManuscript.pembimbingNames.join('; ')
                        : 'Mandiri / Tim Peneliti'}
                    </span>
                  </div>
                </div>

                {/* Delete confirmation bar */}
                {confirmDeleteId === activeManuscript.id && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 text-xs">
                    <span className="text-rose-800 dark:text-rose-200 font-medium">
                      Hapus seluruh riwayat kontrol versi untuk naskah ini?
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteJurnalManuscript(activeManuscript.id);
                          setConfirmDeleteId(null);
                          setSelectedManuscriptId(null);
                          showToast('Naskah beserta riwayat versinya berhasil dihapus.');
                        }}
                        className="px-3 py-1 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                      >
                        Ya, Hapus
                      </button>
                    </div>
                  </div>
                )}

                {/* Inner Workspace View Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('timeline')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      workspaceTab === 'timeline'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>Riwayat Versi ({activeManuscript.versions.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('diff')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      workspaceTab === 'diff'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <GitCompare className="w-3.5 h-3.5" />
                    <span>Bandingkan Versi (Diff)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceTab('diskusi')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      workspaceTab === 'diskusi'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Diskusi &amp; Catatan ({activeManuscript.komentarList.length})</span>
                  </button>
                </div>
              </div>

              {/* TAB 1: VERSION TIMELINE */}
              {workspaceTab === 'timeline' && (
                <div className="p-6 space-y-4">
                  {/* Rollback confirmation banner */}
                  {confirmRollbackTarget && (
                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="text-amber-900 dark:text-amber-200">
                        <strong>Pulihkan snapshot {confirmRollbackTarget.version.versionTag}?</strong>{' '}
                        Sistem akan membuat versi baru berikutnya secara non-destruktif tanpa menghapus riwayat versi saat ini.
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmRollbackTarget(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmRollback}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold cursor-pointer"
                        >
                          Ya, Pulihkan Versi
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[...activeManuscript.versions].reverse().map((v, idx, arr) => {
                      const prevVer = idx < arr.length - 1 ? arr[idx + 1] : null;
                      const wordDelta = prevVer ? v.jumlahKata - prevVer.jumlahKata : null;
                      const isCurrent = v.id === activeManuscript.currentVersionId;

                      return (
                        <div key={v.id} className="py-4 first:pt-0 last:pb-0 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 dark:text-white">
                                  <GitCommit className="w-3.5 h-3.5 text-teal-600" />
                                  {v.versionTag}
                                </span>
                                <span className="font-mono text-[11px] text-slate-400">
                                  #{v.commitHash}
                                </span>
                                {isCurrent && (
                                  <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                                    · Versi Aktif
                                  </span>
                                )}
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                                  {v.tanggalLabel}, {v.waktuLabel}
                                </span>
                                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                                <span className={`font-semibold ${getStatusColorClass(v.statusSaatUnggah)}`}>
                                  {v.statusSaatUnggah}
                                </span>
                              </div>

                              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                                {v.tahap}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {v.ringkasanPerubahan}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDownloadSnapshotFile(activeManuscript, v)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-teal-600" />
                                <span>Unduh</span>
                              </button>

                              {prevVer && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDiffBaseVersionId(prevVer.id);
                                    setDiffTargetVersionId(v.id);
                                    setWorkspaceTab('diff');
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                                >
                                  <GitCompare className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Diff</span>
                                </button>
                              )}

                              {canModifyActiveManuscript && !isCurrent && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmRollbackTarget({
                                      manuscriptId: activeManuscript.id,
                                      version: v,
                                    })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-amber-600" />
                                  <span>Pulihkan</span>
                                </button>
                              )}

                              {canReviewActiveManuscript && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenReviewModal(activeManuscript.id, v)}
                                  className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Tinjau
                                </button>
                              )}
                            </div>
                          </div>

                          {/* File & Quantitative Version Telemetry */}
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-300">
                              <FileText className="w-3.5 h-3.5 text-slate-400" />
                              {v.namaFile} ({v.ukuranFile})
                            </span>
                            <span className="font-mono tabular-nums">
                              {v.jumlahKata.toLocaleString('id-ID')} kata
                              {wordDelta !== null && (
                                <span
                                  className={`ml-1 ${
                                    wordDelta >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  ({wordDelta >= 0 ? `+${wordDelta}` : wordDelta})
                                </span>
                              )}
                            </span>
                            <span className="font-mono tabular-nums">{v.jumlahHalaman} hlm</span>
                            {v.persenKemiripanTurnitin !== undefined && (
                              <span
                                className={`font-mono tabular-nums ${
                                  v.persenKemiripanTurnitin <= 15
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                Turnitin: {v.persenKemiripanTurnitin}%
                              </span>
                            )}
                            {v.tautanEksternal && (
                              <a
                                href={v.tautanEksternal}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline"
                              >
                                <span>Tautan Cloud</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>

                          {v.catatanReviewer && (
                            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                              <div className="font-semibold text-slate-900 dark:text-white mb-0.5">
                                Catatan Penelaah — {v.reviewerNama || 'Dosen Pembimbing'} ({v.tanggalReview || v.tanggalLabel})
                              </div>
                              <p className="leading-relaxed">{v.catatanReviewer}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 2: VERSION DIFF COMPARISON */}
              {workspaceTab === 'diff' && (
                <div className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Versi Pembanding (Dasar / Lama):
                      </label>
                      <select
                        value={resolvedDiffPair.base?.id || ''}
                        onChange={(e) => setDiffBaseVersionId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      >
                        {activeManuscript.versions.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.versionTag} (#{v.commitHash}) — {v.tanggalLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block mb-1">
                        Versi Target (Revisi / Baru):
                      </label>
                      <select
                        value={resolvedDiffPair.target?.id || ''}
                        onChange={(e) => setDiffTargetVersionId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono"
                      >
                        {activeManuscript.versions.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.versionTag} (#{v.commitHash}) — {v.tanggalLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {resolvedDiffPair.base && resolvedDiffPair.target && (
                    <>
                      {/* Quantitative Delta Summary */}
                      <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                        <div>
                          <span className="text-slate-500 block">Perubahan Jumlah Kata</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {resolvedDiffPair.base.jumlahKata.toLocaleString('id-ID')} →{' '}
                            {resolvedDiffPair.target.jumlahKata.toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Perubahan Halaman</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {resolvedDiffPair.base.jumlahHalaman} → {resolvedDiffPair.target.jumlahHalaman} hlm
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Similaritas Turnitin</span>
                          <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                            {resolvedDiffPair.base.persenKemiripanTurnitin ?? '-'}% →{' '}
                            {resolvedDiffPair.target.persenKemiripanTurnitin ?? '-'}%
                          </span>
                        </div>
                      </div>

                      {/* Line-by-line Diff Output */}
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] font-mono text-slate-600 dark:text-slate-300">
                          <span>
                            {resolvedDiffPair.base.versionTag} ↔ {resolvedDiffPair.target.versionTag} (Ringkasan Substansi Naskah)
                          </span>
                          <span>
                            +{diffLines.filter((l) => l.type === 'added').length} baris · -
                            {diffLines.filter((l) => l.type === 'removed').length} baris
                          </span>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-950 font-mono text-xs space-y-1 overflow-x-auto">
                          {diffLines.map((line, i) => (
                            <div
                              key={i}
                              className={`px-2 py-1 rounded ${
                                line.type === 'added'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                                  : line.type === 'removed'
                                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 line-through'
                                  : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              <span className="inline-block w-4 select-none opacity-60">
                                {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                              </span>
                              <span>{line.text || ' '}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* TAB 3: DISCUSSION THREAD */}
              {workspaceTab === 'diskusi' && (
                <div className="p-6 space-y-4">
                  {activeManuscript.komentarList.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      Belum ada catatan diskusi pada naskah ini. Mulai diskusi dengan pembimbing atau penulis di bawah ini.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {activeManuscript.komentarList.map((k) => (
                        <div
                          key={k.id}
                          className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {k.penulisNama}{' '}
                              <span className="font-normal text-slate-500">
                                ({k.penulisRole === 'dosen' ? 'Dosen' : 'Mahasiswa'}) · <span className="font-mono">{k.versionTag}</span>
                              </span>
                            </span>
                            <span className="text-[11px] font-mono text-slate-400">
                              {k.tanggal} {k.waktu}
                            </span>
                          </div>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{k.pesan}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleSubmitKomentar} className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={komentarInput}
                      onChange={(e) => setKomentarInput(e.target.value)}
                      placeholder={`Tulis catatan diskusi untuk versi ${activeManuscript.currentVersionTag}...`}
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim Catatan</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              Pilih salah satu naskah di sebelah kiri untuk melihat riwayat kontrol versi dan membandingkan perubahan.
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: BUAT NASKAH BARU (v1.0) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Buat Repositori Naskah Baru (Versi Awal v1.0)
                </h3>
                <p className="text-xs text-slate-500">
                  Setiap unggahan berikutnya pada naskah ini akan otomatis direkam dalam riwayat versi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tipe Naskah
                  </label>
                  <select
                    value={newTipe}
                    onChange={(e) => setNewTipe(e.target.value as TipeNaskahJurnal)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Draft Tesis">Draft Tesis</option>
                    <option value="Artikel Jurnal Ilmiah">Artikel Jurnal Ilmiah</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Ritme Unggahan Berkala
                  </label>
                  <select
                    value={newFrekuensi}
                    onChange={(e) => setNewFrekuensi(e.target.value as FrekuensiUnggahBerkala)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Mingguan">Mingguan</option>
                    <option value="Dua Mingguan">Dua Mingguan</option>
                    <option value="Per Bab / Tonggak">Per Bab / Tonggak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Judul Draft Tesis / Artikel Jurnal *
                </label>
                <input
                  type="text"
                  required
                  value={newJudul}
                  onChange={(e) => setNewJudul(e.target.value)}
                  placeholder="Masukkan judul lengkap naskah akademik..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Target Jurnal / Tahap Ujian
                  </label>
                  <input
                    type="text"
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value)}
                    placeholder="Contoh: Jurnal Prima Edukasia (Sinta 2)"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahap Awal (v1.0)
                  </label>
                  <input
                    type="text"
                    value={newTahap}
                    onChange={(e) => setNewTahap(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Abstrak / Deskripsi Singkat Naskah
                </label>
                <textarea
                  rows={2}
                  value={newAbstrak}
                  onChange={(e) => setNewAbstrak(e.target.value)}
                  placeholder="Ringkasan fokus kajian, metode, dan target luaran..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Pilih Berkas Lokal (.pdf, .docx, .txt)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.md"
                      onChange={(e) => handleFileInputChange(e, 'create')}
                      className="w-full text-xs text-slate-600 dark:text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Nama Berkas v1.0
                    </label>
                    <input
                      type="text"
                      value={newNamaFile}
                      onChange={(e) => setNewNamaFile(e.target.value)}
                      placeholder="Otomatis dari file atau isi manual..."
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Jumlah Kata
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={newJumlahKata}
                      onChange={(e) => setNewJumlahKata(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Jumlah Halaman
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={newJumlahHalaman}
                      onChange={(e) => setNewJumlahHalaman(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Turnitin (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={newTurnitin}
                      onChange={(e) => setNewTurnitin(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Ekserpt Substansi Naskah (Untuk Perbandingan Diff Antar-Versi)
                </label>
                <textarea
                  rows={4}
                  value={newKontenRingkasan}
                  onChange={(e) => setNewKontenRingkasan(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Log Rilis Awal (v1.0) *
                  </label>
                  <input
                    type="text"
                    required
                    value={newChangelog}
                    onChange={(e) => setNewChangelog(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Status Awal
                  </label>
                  <select
                    value={newStatusAwal}
                    onChange={(e) => setNewStatusAwal(e.target.value as StatusReviewJurnal)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="Draf Pribadi">Draf Pribadi</option>
                    <option value="Diajukan Review Pembimbing">Diajukan Review Pembimbing</option>
                    {role === 'dosen' && (
                      <option value="Dalam Penelaahan">Dalam Penelaahan (Submitted Jurnal)</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold cursor-pointer"
                >
                  Simpan &amp; Terbitkan v1.0
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: UNGGAH VERSI BERKALA BARU */}
      {isUploadVersionModalOpen && activeManuscript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Unggah Versi Berkala Baru
                </h3>
                <p className="text-xs text-slate-500">
                  Versi aktif saat ini: <span className="font-mono font-bold text-teal-700 dark:text-teal-400">{activeManuscript.currentVersionTag}</span> · {activeManuscript.judul}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadVersionModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadVersionSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tipe Kenaikan Versi
                  </label>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setBumpMode('minor');
                        setUpVersionTag(suggestNextVersion(activeManuscript.currentVersionTag, 'minor'));
                      }}
                      className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        bumpMode === 'minor'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      Revisi Minor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBumpMode('major');
                        setUpVersionTag(suggestNextVersion(activeManuscript.currentVersionTag, 'major'));
                      }}
                      className={`flex-1 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        bumpMode === 'major'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-500'
                      }`}
                    >
                      Bab / Mayor
                    </button>
                  </div>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tag Versi Baru *
                  </label>
                  <input
                    type="text"
                    required
                    value={upVersionTag}
                    onChange={(e) => setUpVersionTag(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                    Tahap Progres
                  </label>
                  <input
                    type="text"
                    value={upTahap}
                    onChange={(e) => setUpTahap(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Unggah Berkas Versi Terbaru
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.md"
                      onChange={(e) => handleFileInputChange(e, 'upload')}
                      className="w-full text-xs text-slate-600 dark:text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Nama Berkas
                    </label>
                    <input
                      type="text"
                      value={upNamaFile}
                      onChange={(e) => setUpNamaFile(e.target.value)}
                      placeholder={`${activeManuscript.tipeNaskah.replace(/\s+/g, '_')}_${upVersionTag}.pdf`}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Total Kata
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={upJumlahKata}
                      onChange={(e) => setUpJumlahKata(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Total Halaman
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={upJumlahHalaman}
                      onChange={(e) => setUpJumlahHalaman(Number(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      Turnitin (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={upTurnitin}
                      onChange={(e) => setUpTurnitin(e.target.value)}
                      className="w-full p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Ringkasan Perubahan (Changelog) *
                </label>
                <input
                  type="text"
                  required
                  value={upChangelog}
                  onChange={(e) => setUpChangelog(e.target.value)}
                  placeholder="Contoh: Melengkapi analisis uji N-Gain di Bab IV & memangkas parafrase Bab II..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Ekserpt Substansi Terbaru (Otomatis dibandingkan pada tab Diff)
                </label>
                <textarea
                  rows={5}
                  value={upKontenRingkasan}
                  onChange={(e) => setUpKontenRingkasan(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs leading-relaxed"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Status Pengiriman
                </label>
                <select
                  value={upStatusUnggah}
                  onChange={(e) => setUpStatusUnggah(e.target.value as StatusReviewJurnal)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="Draf Pribadi">Simpan sebagai Draf Pribadi</option>
                  <option value="Diajukan Review Pembimbing">Ajukan Review ke Pembimbing</option>
                  {role === 'dosen' && (
                    <>
                      <option value="Dalam Penelaahan">Dalam Penelaahan Mitra Bestari</option>
                      <option value="Siap Publikasi / Ujian">Siap Publikasi / Camera-Ready</option>
                    </>
                  )}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsUploadVersionModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold cursor-pointer"
                >
                  Unggah &amp; Catat Versi {upVersionTag}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: REVIEW VERSI NASKAH (KHUSUS DOSEN PEMBIMBING) */}
      {reviewModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Penelaahan Versi {reviewModalTarget.version.versionTag}
                </h3>
                <p className="text-xs text-slate-500">
                  Commit #{reviewModalTarget.version.commitHash} · {reviewModalTarget.version.tahap}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Keputusan Penelaahan Pembimbing
                </label>
                <select
                  value={revStatus}
                  onChange={(e) => setRevStatus(e.target.value as StatusReviewJurnal)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="Dalam Penelaahan">Dalam Penelaahan</option>
                  <option value="Perlu Revisi">Perlu Revisi</option>
                  <option value="Disetujui Pembimbing">Disetujui Pembimbing</option>
                  <option value="Siap Publikasi / Ujian">Siap Publikasi / Ujian</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Catatan &amp; Arahan Revisi Resmi
                </label>
                <textarea
                  rows={4}
                  required
                  value={revCatatan}
                  onChange={(e) => setRevCatatan(e.target.value)}
                  placeholder="Tuliskan catatan metodologi, kelengkapan sitasi, atau persetujuan untuk tahap berikutnya..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 leading-relaxed"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold cursor-pointer"
                >
                  Simpan Hasil Penelaahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
