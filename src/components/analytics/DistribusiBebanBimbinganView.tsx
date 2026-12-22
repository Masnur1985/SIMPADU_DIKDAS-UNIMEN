import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Dosen } from '../../types';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  LabelList
} from 'recharts';
import {
  Scale,
  Users,
  Award,
  CheckCircle2,
  AlertTriangle,
  Info,
  TrendingUp,
  Filter,
  Search,
  ArrowUpDown,
  Sparkles,
  BookOpen,
  UserCheck,
  ChevronRight,
  ShieldCheck,
  PieChart as PieIcon,
  BarChart2,
  Layers,
  ArrowRight
} from 'lucide-react';

interface LecturerWorkloadData {
  dosen: Dosen;
  dosenId: string;
  nama: string;
  namaSingkat: string;
  gelar: string;
  nidn: string;
  keahlian: string;
  pembimbing1: number;
  pembimbing2: number;
  totalBimbingan: number;
  penguji: number;
  totalTugas: number;
  skorBebanKerja: number; // Pembimbing 1 = 1.0, Pembimbing 2 = 0.75, Penguji = 0.4
  utilisasiPersen: number;
  statusKeadilan: 'overload' | 'optimal' | 'available' | 'unassigned';
  statusLabel: string;
  statusColor: string;
  mahasiswaBimbinganList: Array<{
    id: string;
    nama: string;
    nim: string;
    judul: string;
    peran: 'Pembimbing 1' | 'Pembimbing 2' | 'Penguji';
    tahap: string;
    jalur: 'Tesis' | 'Rekognisi';
  }>;
}

export const DistribusiBebanBimbinganView: React.FC = () => {
  const {
    dosenList,
    tesisList,
    rekognisiList,
    mahasiswaList,
    assignPembimbingPengujiTesis,
    addNotification
  } = useApp();

  // Filter & UI States
  const [viewMode, setChartViewMode] = useState<'stacked-bar' | 'pie-cluster' | 'utilization-rate'>('stacked-bar');
  const [statusFilter, setStatusFilter] = useState<'all' | 'overload' | 'optimal' | 'available' | 'unassigned'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'beban-desc' | 'beban-asc' | 'nama-asc'>('beban-desc');
  const [selectedLecturerDetail, setSelectedLecturerDetail] = useState<LecturerWorkloadData | null>(null);

  // Quick Assignment Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [targetLecturerForAssign, setTargetLecturerForAssign] = useState<Dosen | null>(null);
  const [selectedTesisId, setSelectedTesisId] = useState<string>('');
  const [assignRole, setAssignRole] = useState<'pembimbing1' | 'pembimbing2' | 'penguji1' | 'penguji2'>('pembimbing1');

  // SPMI Guidelines
  const KUOTA_IDEAL = 3;      // Standar mutu bimbingan ideal per semester
  const KUOTA_MAKSIMAL = 5;   // Batas atas kapasitas bimbingan dosen per semester

  // Calculate Workload for each lecturer
  const workloadList = useMemo<LecturerWorkloadData[]>(() => {
    return dosenList.map((dosen) => {
      let p1Count = 0;
      let p2Count = 0;
      let pengujiCount = 0;
      const mhsList: LecturerWorkloadData['mahasiswaBimbinganList'] = [];

      // Check in tesisList
      tesisList.forEach((t) => {
        const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
        const mhsNama = mhs?.nama || 'Mahasiswa';
        const mhsNim = mhs?.nim || '-';

        if (t.pembimbing1Id === dosen.id) {
          p1Count++;
          mhsList.push({
            id: t.id,
            nama: mhsNama,
            nim: mhsNim,
            judul: t.judulTesis,
            peran: 'Pembimbing 1',
            tahap: t.statusTahap || 'Proposal',
            jalur: 'Tesis'
          });
        }
        if (t.pembimbing2Id === dosen.id) {
          p2Count++;
          mhsList.push({
            id: t.id,
            nama: mhsNama,
            nim: mhsNim,
            judul: t.judulTesis,
            peran: 'Pembimbing 2',
            tahap: t.statusTahap || 'Proposal',
            jalur: 'Tesis'
          });
        }
        if (t.penguji1Id === dosen.id || t.penguji2Id === dosen.id) {
          pengujiCount++;
          mhsList.push({
            id: t.id,
            nama: mhsNama,
            nim: mhsNim,
            judul: t.judulTesis,
            peran: 'Penguji',
            tahap: t.statusTahap || 'Proposal',
            jalur: 'Tesis'
          });
        }
      });

      // Check in rekognisiList
      rekognisiList.forEach((r) => {
        const mhs = mahasiswaList.find((m) => m.id === r.mahasiswaId);
        const mhsNama = mhs?.nama || 'Mahasiswa';
        const mhsNim = mhs?.nim || '-';

        if (r.pembimbing1Id === dosen.id) {
          p1Count++;
          mhsList.push({
            id: r.id,
            nama: mhsNama,
            nim: mhsNim,
            judul: r.judulArtikel,
            peran: 'Pembimbing 1',
            tahap: r.statusDiseminasi,
            jalur: 'Rekognisi'
          });
        }
        if (r.pembimbing2Id === dosen.id) {
          p2Count++;
          mhsList.push({
            id: r.id,
            nama: mhsNama,
            nim: mhsNim,
            judul: r.judulArtikel,
            peran: 'Pembimbing 2',
            tahap: r.statusDiseminasi,
            jalur: 'Rekognisi'
          });
        }
      });

      const totalBimbingan = p1Count + p2Count;
      const totalTugas = totalBimbingan + pengujiCount;
      const skorBebanKerja = Number((p1Count * 1.0 + p2Count * 0.75 + pengujiCount * 0.4).toFixed(2));
      const utilisasiPersen = Math.min(100, Math.round((totalBimbingan / KUOTA_MAKSIMAL) * 100));

      // Determine fairness status based on SPMI standards
      let statusKeadilan: LecturerWorkloadData['statusKeadilan'] = 'optimal';
      let statusLabel = 'Optimal & Seimbang';
      let statusColor = 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';

      if (totalBimbingan > KUOTA_MAKSIMAL) {
        statusKeadilan = 'overload';
        statusLabel = 'Kelebihan Beban (Overload)';
        statusColor = 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800';
      } else if (totalBimbingan >= KUOTA_IDEAL) {
        statusKeadilan = 'optimal';
        statusLabel = 'Optimal & Seimbang';
        statusColor = 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800';
      } else if (totalBimbingan > 0 && totalBimbingan < KUOTA_IDEAL) {
        statusKeadilan = 'available';
        statusLabel = 'Kapasitas Tersedia (Bisa Ditugaskan)';
        statusColor = 'text-sky-600 bg-sky-50 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800';
      } else {
        statusKeadilan = 'unassigned';
        statusLabel = 'Belum Ada Bimbingan (Prioritas)';
        statusColor = 'text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800';
      }

      // Compact display name for X-Axis
      let namaSingkat = dosen.nama.replace(/^(Dr\.|Prof\.|H\.|Drs\.|Hj\.)\s*/g, '');
      if (dosen.nama.includes('Prof.')) {
        namaSingkat = 'Prof. ' + namaSingkat.split(' ')[0];
      } else if (dosen.nama.includes('Dr.')) {
        namaSingkat = 'Dr. ' + namaSingkat.split(' ')[0];
      } else {
        namaSingkat = namaSingkat.split(' ')[0];
      }

      return {
        dosen,
        dosenId: dosen.id,
        nama: dosen.nama,
        namaSingkat,
        gelar: dosen.gelar,
        nidn: dosen.nidn,
        keahlian: dosen.keahlian || 'Pendidikan Dasar',
        pembimbing1: p1Count,
        pembimbing2: p2Count,
        totalBimbingan,
        penguji: pengujiCount,
        totalTugas,
        skorBebanKerja,
        utilisasiPersen,
        statusKeadilan,
        statusLabel,
        statusColor,
        mahasiswaBimbinganList: mhsList
      };
    });
  }, [dosenList, tesisList, rekognisiList, mahasiswaList]);

  // Overall Fairness & Distribution Metrics
  const summaryMetrics = useMemo(() => {
    const totalDosen = workloadList.length;
    const totalMahasiswaTesis = tesisList.length + rekognisiList.length;
    const totalP1 = workloadList.reduce((acc, cur) => acc + cur.pembimbing1, 0);
    const totalP2 = workloadList.reduce((acc, cur) => acc + cur.pembimbing2, 0);
    const totalPenguji = workloadList.reduce((acc, cur) => acc + cur.penguji, 0);

    const bimbinganCounts = workloadList.map((w) => w.totalBimbingan);
    const avgBimbingan = totalDosen > 0 ? (bimbinganCounts.reduce((a, b) => a + b, 0) / totalDosen).toFixed(1) : '0';
    const maxBimbingan = Math.max(...bimbinganCounts, 0);
    const minBimbingan = Math.min(...bimbinganCounts, 0);

    const overloadCount = workloadList.filter((w) => w.statusKeadilan === 'overload').length;
    const optimalCount = workloadList.filter((w) => w.statusKeadilan === 'optimal').length;
    const availableCount = workloadList.filter((w) => w.statusKeadilan === 'available').length;
    const unassignedCount = workloadList.filter((w) => w.statusKeadilan === 'unassigned').length;

    // Equity / Fairness Ratio
    const standardDeviation = Math.sqrt(
      bimbinganCounts.reduce((acc, val) => acc + Math.pow(val - Number(avgBimbingan), 2), 0) / totalDosen
    );
    const fairnessIndex = Math.max(70, Math.min(99, Math.round(100 - standardDeviation * 12)));

    return {
      totalDosen,
      totalMahasiswaTesis,
      totalP1,
      totalP2,
      totalPenguji,
      avgBimbingan,
      maxBimbingan,
      minBimbingan,
      overloadCount,
      optimalCount,
      availableCount,
      unassignedCount,
      fairnessIndex
    };
  }, [workloadList, tesisList, rekognisiList]);

  // Filtered and Sorted Workload Data
  const displayedLecturers = useMemo(() => {
    return workloadList
      .filter((item) => {
        if (statusFilter !== 'all' && item.statusKeadilan !== statusFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchNama = item.nama.toLowerCase().includes(q);
          const matchNidn = item.nidn.includes(q);
          const matchKeahlian = item.keahlian.toLowerCase().includes(q);
          if (!matchNama && !matchNidn && !matchKeahlian) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'beban-desc') return b.totalBimbingan - a.totalBimbingan || b.totalTugas - a.totalTugas;
        if (sortBy === 'beban-asc') return a.totalBimbingan - b.totalBimbingan || a.totalTugas - b.totalTugas;
        if (sortBy === 'nama-asc') return a.nama.localeCompare(b.nama);
        return 0;
      });
  }, [workloadList, statusFilter, searchQuery, sortBy]);

  // Recommended Priority Lecturers for New Assignment (Fair Redistribution)
  const priorityLecturersForAssignment = useMemo(() => {
    return workloadList
      .filter((w) => w.statusKeadilan === 'unassigned' || w.statusKeadilan === 'available')
      .sort((a, b) => a.totalBimbingan - b.totalBimbingan || a.totalTugas - b.totalTugas)
      .slice(0, 4);
  }, [workloadList]);

  // Pie chart data for cluster distribution
  const clusterPieData = useMemo(() => {
    return [
      { name: 'Optimal & Seimbang (2-4 Mhs)', value: summaryMetrics.optimalCount, color: '#10b981' },
      { name: 'Kapasitas Tersedia (1 Mhs)', value: summaryMetrics.availableCount, color: '#0284c7' },
      { name: 'Belum Ada Bimbingan (0 Mhs)', value: summaryMetrics.unassignedCount, color: '#6366f1' },
      { name: 'Kelebihan Beban (> 5 Mhs)', value: summaryMetrics.overloadCount, color: '#f43f5e' }
    ].filter((item) => item.value > 0);
  }, [summaryMetrics]);

  // Custom Recharts Tooltip for Stacked Bar Chart
  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data: LecturerWorkloadData = payload[0].payload;
      return (
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl border border-slate-700/80 text-xs min-w-[280px] z-50">
          <div className="border-b border-slate-800 pb-2.5 mb-2.5">
            <span className="font-extrabold text-sm text-white block">
              {data.nama}, {data.gelar}
            </span>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] text-emerald-400 font-mono">NIDN: {data.nidn}</span>
              <span className="text-slate-500">•</span>
              <span className="text-[11px] text-slate-300">{data.keahlian}</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                Pembimbing 1 (Utama):
              </span>
              <strong className="text-emerald-400 font-mono text-sm">{data.pembimbing1} Mhs</strong>
            </div>

            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                Pembimbing 2 (Pendamping):
              </span>
              <strong className="text-sky-400 font-mono text-sm">{data.pembimbing2} Mhs</strong>
            </div>

            <div className="flex justify-between items-center text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500"></span>
                Dewan Penguji Ujian:
              </span>
              <strong className="text-purple-400 font-mono text-sm">{data.penguji} Mhs</strong>
            </div>

            <div className="pt-2 border-t border-slate-800 flex justify-between items-center font-bold">
              <span>Total Beban Bimbingan:</span>
              <span className={`text-sm ${data.totalBimbingan > KUOTA_MAKSIMAL ? 'text-rose-400' : 'text-white'}`}>
                {data.totalBimbingan} Mahasiswa
              </span>
            </div>

            <div className="flex justify-between items-center text-[11px] text-slate-400">
              <span>Skor Bobot SKS:</span>
              <span className="font-mono text-slate-200">{data.skorBebanKerja} Poin</span>
            </div>

            <div className="mt-2 pt-2 border-t border-slate-800">
              <span className="text-[10px] text-slate-400 block mb-1">Status Keadilan Beban:</span>
              <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                data.statusKeadilan === 'optimal'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : data.statusKeadilan === 'overload'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-sky-500/20 text-sky-300'
              }`}>
                {data.statusLabel}
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  // Handle Quick Assign Execution
  const handleExecuteQuickAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetLecturerForAssign || !selectedTesisId) {
      alert('Pilih mahasiswa tugas akhir yang akan ditugaskan!');
      return;
    }

    const t = tesisList.find((x) => x.id === selectedTesisId);
    if (!t) return;

    let newP1 = t.pembimbing1Id;
    let newP2 = t.pembimbing2Id;
    let newPeng1 = t.penguji1Id || '';
    let newPeng2 = t.penguji2Id || '';

    if (assignRole === 'pembimbing1') newP1 = targetLecturerForAssign.id;
    if (assignRole === 'pembimbing2') newP2 = targetLecturerForAssign.id;
    if (assignRole === 'penguji1') newPeng1 = targetLecturerForAssign.id;
    if (assignRole === 'penguji2') newPeng2 = targetLecturerForAssign.id;

    assignPembimbingPengujiTesis(t.id, newP1, newP2, newPeng1, newPeng2);
    addNotification(
      'Redistribusi Beban Berhasil',
      `Dosen ${targetLecturerForAssign.nama} berhasil ditugaskan sebagai ${assignRole} pada tesis mahasiswa.`,
      'thesis'
    );
    setIsAssignModalOpen(false);
    setSelectedTesisId('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Banner & Executive Overview */}
      <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 text-white shadow-xl border border-slate-800 relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-emerald-400" />
                Audit Pemerataan & Keadilan Beban Pembimbingan
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700">
                Standar Mutu SPMI Pascasarjana
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs font-bold">
                Indeks Keadilan: {summaryMetrics.fairnessIndex}% (Terdistribusi Adil)
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
              Visualisasi Distribusi Beban Bimbingan Tesis Dosen
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
              Memantau pembagian tugas antara Pembimbing 1 (Utama), Pembimbing 2 (Pendamping), dan Dewan Penguji untuk mencegah kelebihan beban (*overload*), mengeliminasi monopoli bimbingan, serta menjamin durasi telaah draf mahasiswa selalu memenuhi standar SLA.
            </p>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-950/80 border border-slate-800 rounded-2xl shrink-0">
            <button
              type="button"
              onClick={() => setChartViewMode('stacked-bar')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'stacked-bar'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Grafik Batang Bertumpuk</span>
            </button>

            <button
              type="button"
              onClick={() => setChartViewMode('pie-cluster')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'pie-cluster'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PieIcon className="w-3.5 h-3.5" />
              <span>Klaster Status Keadilan</span>
            </button>
          </div>
        </div>

        {/* Executive Metric Cards Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6 mt-6 border-t border-slate-800/80">
          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Dosen S2
            </span>
            <div className="text-xl font-black text-white mt-1">
              {summaryMetrics.totalDosen} Dosen
            </div>
            <span className="text-[10px] text-slate-400">Homebase Pascasarjana</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
              Rerata Bimbingan
            </span>
            <div className="text-xl font-black text-emerald-400 mt-1">
              {summaryMetrics.avgBimbingan} Mhs
            </div>
            <span className="text-[10px] text-emerald-400/80">Standar SPMI: 3 - 5 Mhs</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400 block">
              Beban Optimal (2-4 Mhs)
            </span>
            <div className="text-xl font-black text-teal-400 mt-1">
              {summaryMetrics.optimalCount} Dosen
            </div>
            <span className="text-[10px] text-teal-300/80 font-medium">Beban Kerja Ideal</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block">
              Kapasitas Tersedia
            </span>
            <div className="text-xl font-black text-sky-400 mt-1">
              {summaryMetrics.availableCount + summaryMetrics.unassignedCount} Dosen
            </div>
            <span className="text-[10px] text-sky-300 font-semibold">Siap Ditugaskan Baru</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block">
              Overload (&gt; 5 Mhs)
            </span>
            <div className="text-xl font-black text-rose-400 mt-1">
              {summaryMetrics.overloadCount} Dosen
            </div>
            <span className="text-[10px] text-rose-400 font-bold">
              {summaryMetrics.overloadCount === 0 ? '✓ Beban Terkendali' : 'Perlu Redistribusi'}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400 block">
              Pemerataan Tugas
            </span>
            <div className="text-xl font-black text-purple-400 mt-1">
              {summaryMetrics.fairnessIndex}%
            </div>
            <span className="text-[10px] text-purple-300 font-semibold">Taraf Mutu Sangat Baik</span>
          </div>
        </div>
      </div>

      {/* 2. RECHARTS DATA VISUALIZATION CARD */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              {viewMode === 'stacked-bar' && <BarChart2 className="w-5 h-5 text-emerald-600" />}
              {viewMode === 'pie-cluster' && <PieIcon className="w-5 h-5 text-teal-600" />}
              {viewMode === 'stacked-bar' && 'Komposisi Beban Pembimbing 1, Pembimbing 2 & Penguji per Dosen'}
              {viewMode === 'pie-cluster' && 'Proporsi Dosen Berdasarkan Klaster Kapasitas & Beban Kerja'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Garis panduan merah menandai batas kuota maksimal (5 mahasiswa), garis hijau menandai kuota ideal (3 mahasiswa).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <span className="w-3 h-3 rounded bg-emerald-600"></span> Pembimbing 1
              <span className="w-3 h-3 rounded bg-sky-600 ml-2"></span> Pembimbing 2
              <span className="w-3 h-3 rounded bg-purple-600 ml-2"></span> Penguji
            </div>
          </div>
        </div>

        {/* View Mode 1: Recharts Stacked Bar Chart */}
        {viewMode === 'stacked-bar' && (
          <div className="h-[400px] w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={displayedLecturers}
                margin={{ top: 20, right: 30, left: 10, bottom: 60 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.25} />
                <XAxis
                  dataKey="namaSingkat"
                  angle={-35}
                  textAnchor="end"
                  interval={0}
                  tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }}
                  height={65}
                />
                <YAxis
                  allowDecimals={false}
                  domain={[0, Math.max(6, summaryMetrics.maxBimbingan + 2)]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{
                    value: 'Jumlah Mahasiswa Bimbingan',
                    angle: -90,
                    position: 'insideLeft',
                    fontSize: 11,
                    fill: '#64748b'
                  }}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Legend verticalAlign="top" height={36} />

                {/* Reference Line: Kuota Maksimal 5 Mhs */}
                <ReferenceLine
                  y={KUOTA_MAKSIMAL}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                  label={{
                    value: 'Batas Kuota Maksimal (5 Mhs)',
                    fill: '#f43f5e',
                    fontSize: 11,
                    position: 'insideTopRight',
                    fontWeight: 700
                  }}
                />

                {/* Reference Line: Kuota Ideal 3 Mhs */}
                <ReferenceLine
                  y={KUOTA_IDEAL}
                  stroke="#10b981"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  label={{
                    value: 'Batas Ideal (3 Mhs)',
                    fill: '#10b981',
                    fontSize: 10,
                    position: 'insideBottomRight',
                    fontWeight: 600
                  }}
                />

                <Bar
                  dataKey="pembimbing1"
                  name="Pembimbing 1 (Utama)"
                  stackId="workload"
                  fill="#059669"
                />
                <Bar
                  dataKey="pembimbing2"
                  name="Pembimbing 2 (Pendamping)"
                  stackId="workload"
                  fill="#0284c7"
                />
                <Bar
                  dataKey="penguji"
                  name="Dewan Penguji (Sempro/Semhas/Sidang)"
                  stackId="workload"
                  fill="#7c3aed"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* View Mode 2: Recharts Donut / Pie Chart */}
        {viewMode === 'pie-cluster' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-2">
            <div className="md:col-span-6 h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={clusterPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={120}
                    paddingAngle={4}
                    dataKey="value"
                    label={({ name, percent }) => `${((percent || 0) * 100).toFixed(0)}%`}
                  >
                    {clusterPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, name: any) => [`${value} Dosen (${Math.round((Number(value) / summaryMetrics.totalDosen) * 100)}%)`, name]}
                  />
                  <Legend verticalAlign="bottom" height={40} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="md:col-span-6 space-y-3.5">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Analisis Keseimbangan Pembagian Tugas Akademik:
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Pemerataan tugas pembimbingan tesis menjamin seluruh dosen dapat berkontribusi aktif secara proporsional sesuai kepakaran masing-masing.
              </p>

              <div className="space-y-2">
                {clusterPieData.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{item.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-extrabold text-slate-900 dark:text-white">{item.value} Dosen</span>
                      <span className="text-[11px] text-slate-500 block">
                        {Math.round((item.value / summaryMetrics.totalDosen) * 100)}% dari total
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. REKOMENDASI ALOKASI CERDAS KAPRODI */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-emerald-50 via-teal-50/60 to-cyan-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/40 border border-emerald-200 dark:border-emerald-800 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-emerald-600 text-white shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Rekomendasi Cerdas Alokasi Pembimbing Tesis Berikutnya
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Dosen prioritas dengan beban terendah yang memiliki kuota penuh untuk mahasiswa proposal baru:
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700">
            Penyeimbang Otomatis
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {priorityLecturersForAssignment.map((item) => (
            <div
              key={item.dosenId}
              className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-800/80 shadow-sm space-y-2.5 hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                  {item.nama}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300">
                  {item.totalBimbingan} Bimbingan
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-1 font-medium">
                Keahlian: {item.keahlian}
              </p>
              <div className="text-[10px] text-slate-600 dark:text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>P1: {item.pembimbing1} • P2: {item.pembimbing2}</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  Sisa Kuota: {KUOTA_MAKSIMAL - item.totalBimbingan}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetLecturerForAssign(item.dosen);
                  setIsAssignModalOpen(true);
                }}
                className="w-full py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Tugaskan ke Mahasiswa</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 4. TABEL AUDIT DETAIL DISTRIBUSI BEBAN KERJA */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden space-y-4 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-600" />
              Tabel Audit Rapor Beban Pembimbingan & Pengujian Dosen
            </h3>
            <p className="text-xs text-slate-500">
              Menampilkan {displayedLecturers.length} dari {workloadList.length} dosen pascasarjana dengan rincian peran dan persentase kuota.
            </p>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari dosen atau NIDN..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
            </div>

            <select
              value={statusFilter}
              onChange={(e: any) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Status Beban</option>
              <option value="optimal">Optimal & Seimbang (2-4 Mhs)</option>
              <option value="available">Kapasitas Tersedia (1 Mhs)</option>
              <option value="unassigned">Belum Ada Bimbingan (0 Mhs)</option>
              <option value="overload">Kelebihan Beban (&gt; 5 Mhs)</option>
            </select>

            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
            >
              <option value="beban-desc">Beban Tertinggi &rarr; Terendah</option>
              <option value="beban-asc">Beban Terendah &rarr; Tertinggi (Prioritas)</option>
              <option value="nama-asc">Nama Dosen A-Z</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-bold">
                <th className="py-3 px-3.5 text-center w-12">No</th>
                <th className="py-3 px-4 min-w-[220px]">Dosen Pembimbing & NIDN</th>
                <th className="py-3 px-3 text-center min-w-[90px]">Pembimbing 1</th>
                <th className="py-3 px-3 text-center min-w-[90px]">Pembimbing 2</th>
                <th className="py-3 px-3 text-center min-w-[80px]">Penguji</th>
                <th className="py-3 px-3.5 text-center min-w-[110px]">Total Bimbingan</th>
                <th className="py-3 px-4 min-w-[140px]">Utilisasi Kuota (Maks 5)</th>
                <th className="py-3 px-3.5 text-center min-w-[150px]">Status Keadilan</th>
                <th className="py-3 px-3.5 text-center min-w-[120px]">Aksi Penugasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedLecturers.map((item, idx) => (
                <tr key={item.dosenId} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                  <td className="py-3.5 px-3.5 text-center font-bold text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-extrabold text-slate-900 dark:text-white">
                      {item.nama}, {item.gelar}
                    </div>
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                      NIDN: {item.nidn}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Keahlian: {item.keahlian}
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                    {item.pembimbing1} Mhs
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-sky-600 dark:text-sky-400">
                    {item.pembimbing2} Mhs
                  </td>
                  <td className="py-3.5 px-3 text-center font-bold text-purple-600 dark:text-purple-400">
                    {item.penguji} Mhs
                  </td>
                  <td className="py-3.5 px-3.5 text-center">
                    <span className="font-black text-sm text-slate-900 dark:text-white">
                      {item.totalBimbingan}
                    </span>
                    <span className="text-[10px] text-slate-400 block">Mahasiswa</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold text-slate-600 dark:text-slate-400">
                        <span>{item.totalBimbingan} / {KUOTA_MAKSIMAL}</span>
                        <span>{item.utilisasiPersen}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            item.totalBimbingan > KUOTA_MAKSIMAL
                              ? 'bg-rose-500'
                              : item.totalBimbingan >= KUOTA_IDEAL
                              ? 'bg-emerald-500'
                              : item.totalBimbingan > 0
                              ? 'bg-sky-500'
                              : 'bg-indigo-400'
                          }`}
                          style={{ width: `${item.utilisasiPersen}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3.5 text-center">
                    <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border ${item.statusColor}`}>
                      {item.statusLabel}
                    </span>
                  </td>
                  <td className="py-3.5 px-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetLecturerForAssign(item.dosen);
                        setIsAssignModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white text-slate-700 dark:text-slate-300 font-bold text-[10px] transition cursor-pointer"
                      title={`Tugaskan mahasiswa tesis baru ke ${item.nama}`}
                    >
                      Tugaskan Mhs
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. MODAL PENUGASAN CEPAT DOSEN (FAST ASSIGNMENT & LOAD BALANCING) */}
      {isAssignModalOpen && targetLecturerForAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
                  <UserCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Penugasan Mahasiswa ke Dosen
                  </h3>
                  <p className="text-xs text-slate-500">
                    Alokasikan mahasiswa tesis untuk pemerataan beban bimbingan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
              <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold uppercase tracking-wider block">
                Dosen Terpilih:
              </span>
              <strong className="text-sm font-extrabold text-slate-900 dark:text-white block">
                {targetLecturerForAssign.nama}, {targetLecturerForAssign.gelar}
              </strong>
              <div className="text-slate-600 dark:text-slate-400 text-[11px]">
                NIDN: {targetLecturerForAssign.nidn} • Keahlian: {targetLecturerForAssign.keahlian || 'Pendidikan Dasar'}
              </div>
            </div>

            <form onSubmit={handleExecuteQuickAssign} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Pilih Mahasiswa Tesis: <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={selectedTesisId}
                  onChange={(e) => setSelectedTesisId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="">-- Pilih Mahasiswa Tesis --</option>
                  {tesisList.map((t) => {
                    const m = mahasiswaList.find((mhs) => mhs.id === t.mahasiswaId);
                    return (
                      <option key={t.id} value={t.id}>
                        {m?.nama} ({m?.nim}) - {t.judulTesis.substring(0, 45)}...
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Peran yang Ditugaskan: <span className="text-rose-500">*</span>
                </label>
                <select
                  value={assignRole}
                  onChange={(e: any) => setAssignRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option value="pembimbing1">Pembimbing 1 (Utama)</option>
                  <option value="pembimbing2">Pembimbing 2 (Pendamping)</option>
                  <option value="penguji1">Dewan Penguji 1</option>
                  <option value="penguji2">Dewan Penguji 2</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition cursor-pointer"
                >
                  Simpan & Perbarui Beban Dosen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
