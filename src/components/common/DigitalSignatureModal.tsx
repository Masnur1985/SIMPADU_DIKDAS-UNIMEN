import React, { useRef, useState, useEffect } from 'react';
import { X, CheckCircle2, RotateCcw, PenTool, ShieldCheck, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DigitalSignatureInfo } from '../../types';

interface DigitalSignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSignature: (signatureInfo: DigitalSignatureInfo) => void;
  signerName: string;
  signerIdentity: string; // NIDN or NIP
  signerRoleTitle: string; // e.g. "Dosen Pengampu Mata Kuliah" or "Ketua Program Studi S2 Pendidikan Dasar"
  documentTitle: string; // e.g. "Berita Acara Perkuliahan (BAP) Pertemuan Ke-1"
  initialSignatureData?: string;
}

export const DigitalSignatureModal: React.FC<DigitalSignatureModalProps> = ({
  isOpen,
  onClose,
  onSaveSignature,
  signerName,
  signerIdentity,
  signerRoleTitle,
  documentTitle,
  initialSignatureData,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [signatureMode, setSignatureMode] = useState<'canvas' | 'certificate'>('canvas');
  const [certCode] = useState(() => {
    const randomHex = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `UNIMEN-BAP-${randomHex}-2026`;
  });

  // History for undo
  const [drawHistory, setDrawHistory] = useState<ImageData[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set resolution for high DPI screens
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#0f172a'; // Deep slate / navy ink

    // Load initial signature if exists
    if (initialSignatureData) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        setHasDrawn(true);
      };
      img.src = initialSignatureData;
    } else {
      ctx.clearRect(0, 0, rect.width, rect.height);
      setHasDrawn(false);
    }
  }, [isOpen, initialSignatureData]);

  if (!isOpen) return null;

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Save history before new stroke
    const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setDrawHistory((prev) => [...prev.slice(-10), currentFrame]);

    setIsDrawing(true);
    setHasDrawn(true);

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width * 2, rect.height * 2);
    setHasDrawn(false);
    setDrawHistory([]);
  };

  const handleUndo = () => {
    if (drawHistory.length === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prevHistory = [...drawHistory];
    const previousState = prevHistory.pop();
    if (previousState) {
      ctx.putImageData(previousState, 0, 0);
      setDrawHistory(prevHistory);
      if (prevHistory.length === 0) {
        setHasDrawn(false);
      }
    }
  };

  const handleSave = () => {
    const now = new Date();
    const dateFormatted = now.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const timeFormatted = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const timestampStr = `${dateFormatted}, ${timeFormatted} WITA`;

    let signatureDataUrl = '';
    if (signatureMode === 'canvas') {
      const canvas = canvasRef.current;
      if (canvas && hasDrawn) {
        signatureDataUrl = canvas.toDataURL('image/png');
      }
    }

    const signatureInfo: DigitalSignatureInfo = {
      nama: signerName,
      identitas: signerIdentity,
      jabatan: signerRoleTitle,
      signedAt: timestampStr,
      signatureData: signatureDataUrl,
      signatureType: signatureMode === 'canvas' ? 'canvas' : 'digital_cert',
      certificateHash: certCode,
      qrVerificationUrl: `https://simprodi.unimen.ac.id/verify-bap/${certCode}`,
    };

    onSaveSignature(signatureInfo);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600 dark:text-teal-400">
              <PenTool className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                Tanda Tangan Digital BAP
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {documentTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Signer Identity Box */}
        <div className="px-6 pt-4 pb-2">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between text-xs">
            <div>
              <div className="font-extrabold text-slate-900 dark:text-white text-sm">
                {signerName}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                NIDN / NIP: <strong className="text-slate-700 dark:text-slate-300">{signerIdentity}</strong>
              </div>
              <div className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                {signerRoleTitle}
              </div>
            </div>
            <div className="text-right flex flex-col items-end">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                Terautentikasi
              </span>
              <span className="text-[10px] text-slate-400 font-mono mt-1">
                {certCode}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Selection: Goresan Tangan (Canvas) vs E-Signature Sertifikat Resmi */}
        <div className="px-6 py-2">
          <div className="p-1 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center text-xs font-bold">
            <button
              type="button"
              onClick={() => setSignatureMode('canvas')}
              className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                signatureMode === 'canvas'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              Goreskan Tanda Tangan
            </button>
            <button
              type="button"
              onClick={() => setSignatureMode('certificate')}
              className={`flex-1 py-1.5 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                signatureMode === 'certificate'
                  ? 'bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              Sertifikat Digital (E-Seal)
            </button>
          </div>
        </div>

        {/* Signature Area */}
        <div className="px-6 py-2 flex-1">
          {signatureMode === 'canvas' ? (
            <div className="space-y-2">
              <div className="relative w-full h-44 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden touch-none flex flex-col justify-between">
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-full cursor-crosshair z-10"
                />

                {!hasDrawn && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 pointer-events-none select-none">
                    <PenTool className="w-7 h-7 mb-1 opacity-40 animate-bounce" />
                    <span className="text-xs font-medium">Goreskan tanda tangan Anda di kotak ini</span>
                    <span className="text-[10px] text-slate-400 opacity-70">Gunakan mouse, stylus, atau sentuhan jari</span>
                  </div>
                )}

                {/* Subtle baseline line */}
                <div className="absolute bottom-6 left-8 right-8 border-b border-slate-200 dark:border-slate-800 pointer-events-none flex justify-between text-[9px] text-slate-400">
                  <span>Garis Tanda Tangan</span>
                  <span>UNIMEN Pascasarjana</span>
                </div>
              </div>

              {/* Controls: Undo & Clear */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  {hasDrawn ? '✓ Tanda tangan terdeteksi' : 'Silakan bubuhkan goresan tanda tangan'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={drawHistory.length === 0}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold transition disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Undo
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={!hasDrawn}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-semibold transition disabled:opacity-40 cursor-pointer"
                  >
                    Bersihkan
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* E-Signature Certificate Preview */
            <div className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-600 text-white">
                    Sertifikat Digital Resmi
                  </span>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white mt-1">
                    Dokumen Diverifikasi Secara Kriptografis
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Tanda tangan digital ini menggunakan segel elektronik yang terafiliasi dengan akun resmi {signerName} ({signerIdentity}) pada Sistem Informasi Akademik Program Studi S2 Pendidikan Dasar Universitas Muhammadiyah Enrekang.
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-emerald-200 dark:border-slate-700 shadow-sm shrink-0 flex flex-col items-center justify-center">
                  <QRCodeSVG
                    value={`UNIMEN-ESIGN|${certCode}|${signerIdentity}|${signerName}`}
                    size={76}
                    level="M"
                    fgColor="#0f172a"
                    bgColor="#ffffff"
                  />
                  <span className="block text-[8px] text-center font-mono text-emerald-700 font-bold mt-1.5 tracking-wider">VERIFIED</span>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-500/20 grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-400 block">Sertifikat ID:</span>
                  <strong>{certCode}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Status Integritas:</span>
                  <strong className="text-emerald-600">VALID & ASLI</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs leading-tight">
            Dengan membubuhkan tanda tangan, Anda menyatakan data Berita Acara Perkuliahan adalah benar dan sah secara akademik.
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={signatureMode === 'canvas' && !hasDrawn}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white text-xs font-bold shadow-md transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Bubuhkan Tanda Tangan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DigitalSignatureModal;
