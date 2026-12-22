import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useApp } from '../../context/AppContext';
import { MataKuliah, PertemuanKuliah, Dosen } from '../../types';
import {
  QrCode,
  RefreshCw,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Clock,
  Users,
  ShieldCheck,
  Download,
  Printer,
  Sparkles,
  Lock,
  Unlock,
  X,
  Volume2,
  VolumeX,
  Smartphone,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface DynamicClassQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: MataKuliah;
  pertemuan: PertemuanKuliah;
  dosen: Dosen;
}

export const DynamicClassQrModal: React.FC<DynamicClassQrModalProps> = ({
  isOpen,
  onClose,
  course,
  pertemuan,
  dosen
}) => {
  const {
    mahasiswaList,
    updatePresensi,
    toggleLockPertemuan,
    generateNewKodePresensi,
    addNotification,
    showToast
  } = useApp();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [rotationSeconds, setRotationSeconds] = useState(45);
  const [timeLeft, setTimeLeft] = useState(45);
  const [dynamicToken, setDynamicToken] = useState(() => generateDynamicToken());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [recentScanNotice, setRecentScanNotice] = useState<string | null>(null);

  function generateDynamicToken() {
    const randomHex = Math.random().toString(36).substring(2, 8).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();
    return `UNIMEN-QR-${course.kode}-P${pertemuan.nomorPertemuan}-${randomHex}-${timestamp}`;
  }

  // Handle countdown & auto-rotation of dynamic QR token
  useEffect(() => {
    if (!isOpen || !autoRotate || pertemuan.isLocked) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Regenerate token on expiry
          setDynamicToken(generateDynamicToken());
          return rotationSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, autoRotate, rotationSeconds, pertemuan.isLocked, course.kode, pertemuan.nomorPertemuan]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Manual regenerate token
  const handleManualRegenerate = () => {
    setDynamicToken(generateDynamicToken());
    setTimeLeft(rotationSeconds);
    generateNewKodePresensi(pertemuan.nomorPertemuan);
    addNotification('Token QR Diperbarui', `Token presensi dinamis Pertemuan Ke-${pertemuan.nomorPertemuan} berhasil di-generate ulang.`, 'attendance');
  };

  // QR Payload String (Standard JSON payload for mobile scanning)
  const qrPayload = JSON.stringify({
    institution: 'UNIVERSITAS MUHAMMADIYAH ENREKANG',
    system: 'SIMPRODI_S2_PENDAS',
    courseKode: course.kode,
    courseNama: course.nama,
    pertemuanNo: pertemuan.nomorPertemuan,
    topik: pertemuan.topik,
    pin: pertemuan.kodePresensi,
    dynamicToken: dynamicToken,
    validDuration: `${timeLeft}s`,
    timestamp: new Date().toISOString()
  });

  // Calculate attendance statistics
  const totalStudents = mahasiswaList.length;
  const hadirRecords = pertemuan.presensiList.filter((r) => r.status === 'Hadir');
  const totalHadir = hadirRecords.length;
  const attendanceRate = totalStudents > 0 ? Math.round((totalHadir / totalStudents) * 100) : 0;

  // Simulator: Simulate a student scanning the QR code
  const handleSimulateStudentScan = () => {
    if (pertemuan.isLocked) {
      showToast({
        title: 'Presensi Kelas Dikunci',
        message: 'Presensi pertemuan ini sedang dikunci oleh dosen pengampu.',
        variant: 'warning',
        category: 'presensi',
      });
      return;
    }

    // Find student who is not marked 'Hadir' yet
    const unpresentStudents = mahasiswaList.filter((m) => {
      const rec = pertemuan.presensiList.find((r) => r.mahasiswaId === m.id);
      return !rec || rec.status !== 'Hadir';
    });

    if (unpresentStudents.length === 0) {
      setRecentScanNotice('Semua mahasiswa di kelas ini telah tercatat hadir!');
      setTimeout(() => setRecentScanNotice(null), 3500);
      return;
    }

    const randomStudent = unpresentStudents[Math.floor(Math.random() * unpresentStudents.length)];
    const timeNow = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WITA';

    updatePresensi(
      pertemuan.nomorPertemuan,
      randomStudent.id,
      'Hadir',
      `Presensi berhasil via Scan QR Code Dinamis [${dynamicToken.substring(0, 16)}...] pada ${timeNow}`,
      'QR Scan'
    );

    setRecentScanNotice(`✓ ${randomStudent.nama} (${randomStudent.nim}) berhasil scan QR Code (${timeNow})`);
    addNotification(
      'Presensi Mahasiswa Berhasil',
      `${randomStudent.nama} (${randomStudent.nim}) telah memindai QR Code dinamis Pertemuan Ke-${pertemuan.nomorPertemuan}.`,
      'attendance'
    );

    // Audio chime simulation
    if (soundEnabled && typeof window !== 'undefined' && 'AudioContext' in window) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5
        gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } catch {}
    }

    setTimeout(() => {
      setRecentScanNotice(null);
    }, 4000);
  };

  // Print QR Sheet for Classroom
  const handlePrintQrSheet = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>QR Code Presensi - [${course.kode}] Pertemuan ${pertemuan.nomorPertemuan}</title>
        <style>
          @page { size: A4 portrait; margin: 15mm; }
          body { font-family: 'Arial', sans-serif; color: #0f172a; margin: 0; padding: 20px; text-align: center; }
          .header { border-bottom: 3px double #059669; padding-bottom: 15px; margin-bottom: 25px; }
          .title { font-size: 18px; font-weight: 900; color: #065f46; margin: 0; text-transform: uppercase; }
          .subtitle { font-size: 13px; color: #475569; margin: 5px 0 0; }
          .qr-box { border: 4px solid #10b981; border-radius: 20px; padding: 25px; display: inline-block; background: #f0fdf4; margin: 20px auto; }
          .pin-box { background: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 12px 24px; margin: 15px auto; display: inline-block; font-size: 24px; font-weight: 900; letter-spacing: 4px; font-family: monospace; color: #047857; }
          .info { font-size: 13px; color: #334155; margin: 8px 0; }
          .instructions { margin-top: 30px; font-size: 12px; color: #64748b; text-align: left; background: #f8fafc; padding: 15px; border-radius: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">UNIVERSITAS MUHAMMADIYAH ENREKANG (UNIMEN)</h1>
          <p class="subtitle">PROGRAM PASCASARJANA • MAGISTER PENDIDIKAN DASAR (S2)</p>
          <p class="subtitle"><strong>PRESENSI DIGITAL PERKULIAHAN BERBASIS QR CODE DINAMIS</strong></p>
        </div>
        <div>
          <h2>[${course.kode}] ${course.nama}</h2>
          <p class="info"><strong>Pertemuan Ke-${pertemuan.nomorPertemuan}</strong> • ${pertemuan.topik}</p>
          <p class="info">${pertemuan.tanggal} • ${pertemuan.waktuMulai} - ${pertemuan.waktuSelesai} WITA • Ruang: ${pertemuan.ruang}</p>
          <p class="info">Dosen Pengampu: <strong>${dosen.nama}, ${dosen.gelar}</strong> (NIDN: ${dosen.nidn})</p>
        </div>
        <div class="qr-box">
          <div style="width: 260px; height: 260px; margin: 0 auto;">
            ${document.getElementById('dynamic-qr-svg-container')?.innerHTML || ''}
          </div>
          <p style="font-family: monospace; font-size: 11px; color: #64748b; margin-top: 10px;">${dynamicToken}</p>
        </div>
        <div>
          <span style="font-size: 12px; color: #475569; display: block;">KODE PIN ALTERNATIF KEHADIRAN:</span>
          <div class="pin-box">${pertemuan.kodePresensi}</div>
        </div>
        <div class="instructions">
          <strong>Petunjuk Mahasiswa:</strong>
          <ol>
            <li>Buka portal mahasiswa SIMPRODI Pascasarjana UNIMEN.</li>
            <li>Masuk ke menu <strong>Presensi Mandiri Perkuliahan</strong>.</li>
            <li>Scan QR Code di atas menggunakan kamera smartphone atau masukkan PIN 6-digit.</li>
            <li>Status kehadiran Anda otomatis tercatat di sistem berita acara resmi.</li>
          </ol>
        </div>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 backdrop-blur-xl animate-fadeIn ${
        isFullscreen ? 'bg-slate-950 p-0' : 'bg-black/80'
      }`}
    >
      <div
        className={`bg-slate-900 border border-slate-700 shadow-2xl flex flex-col transition-all duration-300 overflow-hidden ${
          isFullscreen
            ? 'w-full h-full rounded-none border-none'
            : 'w-full max-w-4xl max-h-[92vh] rounded-3xl'
        }`}
      >
        {/* ======================================================== */}
        {/* HEADER: UNIVERSITY BRANDING & CONTROLS                   */}
        {/* ======================================================== */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center border border-emerald-500/40 shadow">
              <img
                src="/logo_unimen.png"
                alt="Logo UNIMEN"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo_unimen.jpg';
                }}
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">
                  UNIMEN PASCASARJANA
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-black flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  QR DINAMIS AKTIF
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black text-white leading-tight">
                [{course.kode}] {course.nama} • Pertemuan Ke-{pertemuan.nomorPertemuan}
              </h2>
            </div>
          </div>

          {/* Action Buttons Header */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              title={soundEnabled ? 'Matikan Suara Chime' : 'Nyalakan Suara Chime'}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Keluar Layar Penuh' : 'Mode Proyektor Layar Penuh'}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              onClick={onClose}
              title="Tutup Modal"
              className="p-2 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* RECENT SCAN TOAST NOTIFICATION BANNER                    */}
        {/* ======================================================== */}
        {recentScanNotice && (
          <div className="bg-emerald-600 text-white px-5 py-2 text-xs font-black flex items-center justify-between shadow-lg animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-white" />
              <span>{recentScanNotice}</span>
            </div>
            <span className="text-[10px] bg-emerald-800/80 px-2 py-0.5 rounded-full font-mono">
              Real-time Sync
            </span>
          </div>
        )}

        {/* ======================================================== */}
        {/* BODY: QR CODE DISPLAY & REAL-TIME ATTENDANCE FEED        */}
        {/* ======================================================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* LEFT / CENTER: THE DYNAMIC QR CODE DISPLAY */}
          <div className="lg:col-span-7 flex flex-col items-center justify-between space-y-4">
            {/* Top Meeting Metadata */}
            <div className="w-full text-center space-y-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Topik Perkuliahan Hari Ini:
              </span>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight">
                {pertemuan.topik}
              </h3>
              <p className="text-xs text-slate-400">
                {pertemuan.tanggal} • {pertemuan.waktuMulai} - {pertemuan.waktuSelesai} WITA • {pertemuan.ruang}
              </p>
            </div>

            {/* High Contrast Dynamic QR Canvas Card */}
            <div className="relative p-6 sm:p-7 rounded-3xl bg-white border-4 border-emerald-500 shadow-2xl flex flex-col items-center justify-center max-w-sm sm:max-w-md w-full">
              {/* Dynamic QR SVG */}
              <div id="dynamic-qr-svg-container" className="p-2 bg-white rounded-2xl shadow-inner flex items-center justify-center">
                <QRCodeSVG
                  value={qrPayload}
                  size={isFullscreen ? 320 : 250}
                  level="H"
                  marginSize={2}
                  fgColor="#0f172a"
                  bgColor="#ffffff"
                  imageSettings={{
                    src: '/logo_unimen.png',
                    x: undefined,
                    y: undefined,
                    height: 48,
                    width: 48,
                    opacity: 1,
                    excavate: true,
                  }}
                />
              </div>

              {/* Dynamic Rotating Token Footer */}
              <div className="mt-3 text-center space-y-0.5">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                  Token Keamanan Dinamis:
                </span>
                <span className="text-xs font-mono font-black text-slate-800 break-all select-all">
                  {dynamicToken}
                </span>
              </div>

              {/* Locked Overlay if locked */}
              {pertemuan.isLocked && (
                <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <Lock className="w-12 h-12 text-rose-500" />
                  <span className="text-base font-black text-white">Presensi Ditutup / Terkunci</span>
                  <p className="text-xs text-slate-300">
                    Dosen telah mengunci presensi kelas untuk pertemuan ini.
                  </p>
                  <button
                    onClick={() => toggleLockPertemuan(pertemuan.nomorPertemuan)}
                    className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow cursor-pointer"
                  >
                    Buka Kunci Presensi Sekarang
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Countdown & Rotation Bar */}
            <div className="w-full max-w-md p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-300 font-bold">
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-400 ${autoRotate && !pertemuan.isLocked ? 'animate-spin' : ''}`} />
                  <span>Rotasi Token Anti-Screenshot:</span>
                </div>
                <span className="font-mono font-black text-emerald-400 text-xs">
                  {timeLeft} Detik
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-1000 rounded-full"
                  style={{ width: `${(timeLeft / rotationSeconds) * 100}%` }}
                />
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between pt-1 text-[11px]">
                <button
                  onClick={() => setAutoRotate(!autoRotate)}
                  className={`font-bold transition cursor-pointer ${
                    autoRotate ? 'text-emerald-400 hover:text-emerald-300' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {autoRotate ? '● Auto-Refresh Aktif (45s)' : '○ Auto-Refresh Nonaktif'}
                </button>

                <button
                  onClick={handleManualRegenerate}
                  className="text-teal-400 hover:text-teal-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Generate Token Baru
                </button>
              </div>
            </div>

            {/* Alternative 6-Digit PIN Banner */}
            <div className="w-full max-w-md p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                  PIN 6-Digit Cadangan:
                </span>
                <span className="text-[11px] text-slate-400">
                  (Jika kamera mahasiswa mengalami kendala cahaya)
                </span>
              </div>
              <span className="font-mono text-2xl font-black text-emerald-400 tracking-widest px-3 py-1 bg-slate-900 rounded-xl border border-emerald-500/30">
                {pertemuan.kodePresensi}
              </span>
            </div>
          </div>

          {/* RIGHT COLUMN: ATTENDANCE METRICS, SIMULATOR & LIVE FEED */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            {/* Live Attendance Metric Card */}
            <div className="p-4 rounded-3xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-emerald-400" />
                  Kehadiran Kelas Real-time
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black">
                  {totalHadir} / {totalStudents} Mahasiswa ({attendanceRate}%)
                </span>
              </div>

              {/* Progress Bar Attendance */}
              <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-700 rounded-full"
                  style={{ width: `${attendanceRate}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-center pt-1">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Telah Hadir:</span>
                  <span className="text-lg font-black text-emerald-400">{totalHadir}</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Belum Presensi:</span>
                  <span className="text-lg font-black text-amber-400">{totalStudents - totalHadir}</span>
                </div>
              </div>
            </div>

            {/* Quick Interactive Testing Tool: Simulate Student Scan */}
            <div className="p-4 rounded-3xl bg-gradient-to-br from-emerald-950/40 via-slate-900 to-teal-950/30 border border-emerald-500/30 space-y-2.5">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-black text-white">
                  Simulasi Presensi Digital Mahasiswa
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Tekan tombol di bawah untuk menyimulasikan seorang mahasiswa memindai QR Code ini secara langsung guna menguji sistem sinkronisasi:
              </p>
              <button
                type="button"
                onClick={handleSimulateStudentScan}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-lg transition flex items-center justify-center gap-2 cursor-pointer group"
              >
                <Sparkles className="w-3.5 h-3.5 group-hover:rotate-12 transition" />
                Simulasikan Mahasiswa Scan QR Ini
              </button>
            </div>

            {/* Live Student Check-In List */}
            <div className="p-4 rounded-3xl bg-slate-950 border border-slate-800 flex-1 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <span className="text-xs font-bold text-slate-300">
                    Daftar Hadir Terverifikasi:
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Update Otomatis
                  </span>
                </div>

                <div className="max-h-[170px] overflow-y-auto space-y-1.5 divide-y divide-slate-900 pr-1">
                  {hadirRecords.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      Belum ada mahasiswa yang memindai QR code pertemuan ini.
                    </div>
                  ) : (
                    hadirRecords.map((rec) => {
                      const student = mahasiswaList.find((m) => m.id === rec.mahasiswaId);
                      return (
                        <div key={rec.mahasiswaId} className="pt-1.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-bold text-white block">{student?.nama || 'Mahasiswa'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {student?.nim} • {rec.metode || 'QR Scan'}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] font-bold">
                              ✓ Hadir
                            </span>
                            <span className="text-[9px] text-slate-400 block mt-0.5">
                              {rec.waktuPresensi || 'Baru Saja'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Utility Actions: Lock & Print */}
              <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleLockPertemuan(pertemuan.nomorPertemuan)}
                  className={`w-1/2 py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    pertemuan.isLocked
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  {pertemuan.isLocked ? <Lock className="w-3.5 h-3.5 text-rose-400" /> : <Unlock className="w-3.5 h-3.5 text-emerald-400" />}
                  {pertemuan.isLocked ? 'Buka Presensi' : 'Kunci Presensi'}
                </button>

                <button
                  type="button"
                  onClick={handlePrintQrSheet}
                  className="w-1/2 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-400" />
                  Cetak Lembar QR
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* FOOTER: CLASSROOM PROJECTOR NOTICE                       */}
        {/* ======================================================== */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              Sistem Presensi Digital Terenkripsi Berbasis Outcome-Based Education (OBE) • Universitas Muhammadiyah Enrekang
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500">
              Dosen Pengampu: <strong>{dosen.nama}, {dosen.gelar}</strong>
            </span>
            <button
              onClick={onClose}
              className="px-3.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
            >
              Selesai & Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
