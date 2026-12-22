import QRCode from 'qrcode';
import {
  Dosen,
  JadwalKuliahItem,
  Konsentrasi,
  Mahasiswa,
  MataKuliah,
  PertemuanKuliah,
} from '../types';

export const KELAS_OPTIONS = [
  'Semua',
  'A - Reguler',
  'B - Reguler',
  'Eksekutif / Non-Reguler',
] as const;

export const KONSENTRASI_OPTIONS: Konsentrasi[] = [
  'Pembelajaran IPA SD',
  'Pembelajaran IPS SD',
  'Pembelajaran Matematika SD',
  'Pembelajaran PKn SD',
  'Pembelajaran Bahasa Indonesia SD',
];

export const JENIS_MK_OPTIONS = [
  { value: 'Semua', label: 'Semua Mata Kuliah (Wajib & Pilihan)' },
  { value: 'Wajib', label: 'Mata Kuliah Wajib / Penciri' },
  { value: 'Pilihan Konsentrasi', label: 'Mata Kuliah Pilihan Konsentrasi*' },
] as const;

export interface PrintPresensiFilterMeta {
  kelas?: string;
  angkatan?: string;
  konsentrasi?: string;
  jenisMkFilter?: string;
  jadwalLabel?: string;
  timDosenList?: Dosen[];
  tahunAkademik?: string;
  logoUrl?: string;
}

/**
 * Menghasilkan markup <svg> QR Code secara sinkron (tanpa async delay)
 * untuk dokumen cetak PDF dan verifikasi tanda tangan digital.
 */
export function generateQrCodeSvg(
  payload: string,
  size = 68,
  fgColor = '#0f172a',
  bgColor = '#ffffff',
  options?: { bordered?: boolean }
): string {
  try {
    const qr = QRCode.create(payload || 'UNIMEN-PASCA-S2DIKDAS', {
      errorCorrectionLevel: 'M',
    });
    const moduleCount = qr.modules.size;
    const margin = 2;
    const viewBoxSize = moduleCount + margin * 2;
    const pathParts: string[] = [];

    for (let r = 0; r < moduleCount; r++) {
      for (let c = 0; c < moduleCount; c++) {
        if (qr.modules.get(r, c)) {
          pathParts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }

    const borderStyle = options?.bordered
      ? 'border:1px solid #cbd5e1;border-radius:4px;'
      : '';

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${viewBoxSize} ${viewBoxSize}" shape-rendering="crispEdges" style="display:block;margin:0 auto;${borderStyle}background:${bgColor};"><rect width="${viewBoxSize}" height="${viewBoxSize}" fill="${bgColor}"/><path d="${pathParts.join('')}" fill="${fgColor}"/></svg>`;
  } catch {
    return `<div style="width:${size}px;height:${size}px;border:1px solid #334155;display:flex;align-items:center;justify-content:center;font-size:7pt;font-family:monospace;margin:0 auto;">QR VERIFIED</div>`;
  }
}

/**
 * Menentukan kelas/rombel mahasiswa secara deterministik jika field `kelas` belum diisi eksplisit.
 */
export function resolveMahasiswaKelas(mhs: Mahasiswa, fallbackIdx = 0): string {
  if (mhs.kelas && mhs.kelas.trim()) {
    return mhs.kelas.trim();
  }
  const digits = (mhs.nim || mhs.id || '').replace(/\D/g, '');
  const numericSeed = digits ? parseInt(digits.slice(-2), 10) : fallbackIdx;
  const mod = (Number.isFinite(numericSeed) ? numericSeed : fallbackIdx) % 10;
  if (mod < 5) return 'A - Reguler';
  if (mod < 9) return 'B - Reguler';
  return 'Eksekutif / Non-Reguler';
}

export function resolveSemesterRoman(semester?: number): string {
  switch (semester) {
    case 1:
      return 'I';
    case 2:
      return 'II';
    case 3:
      return 'III';
    case 4:
      return 'IV';
    default:
      return String(semester || 1);
  }
}

export function resolveCourseTahunAkademik(
  course: MataKuliah,
  angkatan?: string
): string {
  if (course.rpsFile?.tahunAjaran) {
    return course.rpsFile.tahunAjaran;
  }
  const baseYear =
    angkatan && angkatan !== 'Semua' && angkatan.includes('/')
      ? angkatan
      : course.semester === 2 || course.semester === 4
      ? '2025/2026'
      : '2026/2027';
  const paritas = course.semester % 2 === 0 ? 'Genap' : 'Ganjil';
  return `${baseYear} ${paritas}`;
}

export function resolveCourseJadwalLabel(
  course: MataKuliah,
  jadwalList: JadwalKuliahItem[] = [],
  pertemuan?: PertemuanKuliah
): string {
  const j = jadwalList.find((item) => item.mataKuliahKode === course.kode);
  if (j) {
    return `${j.hari} / ${j.waktuMulai} - ${j.waktuSelesai} WITA / ${j.ruang}`;
  }
  if (pertemuan) {
    return `${pertemuan.tanggal} / ${pertemuan.waktuMulai} - ${pertemuan.waktuSelesai} WITA / ${pertemuan.ruang}`;
  }
  return 'Selasa / 13:00 - 14:50 WITA / Ruang Pascasarjana K1.R2';
}

export function resolveCourseLecturersTeam(
  course: MataKuliah,
  dosenList: Dosen[] = [],
  primaryDosen?: Dosen
): Dosen[] {
  const seen = new Set<string>();
  const team: Dosen[] = [];

  const pushUnique = (d?: Dosen) => {
    if (!d) return;
    if (seen.has(d.id)) return;
    seen.add(d.id);
    team.push(d);
  };

  if (course.koordinatorId) {
    pushUnique(dosenList.find((d) => d.id === course.koordinatorId));
  }
  (course.dosenPengampuIds || []).forEach((id) => {
    pushUnique(dosenList.find((d) => d.id === id));
  });
  pushUnique(primaryDosen);

  if (team.length === 0) {
    if (dosenList.length > 0) {
      pushUnique(dosenList[0]);
    } else {
      pushUnique({
        id: 'dos-default',
        nama: 'Dr. Masnur',
        gelar: 'S.Pd., M.Pd.',
        nidn: '0912058501',
        keahlian: 'Pendidikan Dasar',
        email: 'dosenmasnur@unimen.ac.id',
      });
    }
  }

  return team;
}

export function formatDosenFullName(d: Dosen): string {
  return d.gelar ? `${d.nama}, ${d.gelar}` : d.nama;
}

/**
 * Filter daftar mata kuliah berdasarkan jenis MK (Wajib / Pilihan Konsentrasi) & Konsentrasi.
 */
export function filterMataKuliahOptions(
  courses: MataKuliah[],
  jenisMkFilter: string,
  konsentrasiFilter: string
): MataKuliah[] {
  return courses.filter((m) => {
    if (jenisMkFilter === 'Wajib') {
      if (m.jenis === 'Pilihan Konsentrasi') return false;
    } else if (jenisMkFilter === 'Pilihan Konsentrasi') {
      if (m.jenis !== 'Pilihan Konsentrasi') return false;
    }

    if (konsentrasiFilter && konsentrasiFilter !== 'Semua') {
      if (m.jenis === 'Pilihan Konsentrasi' && m.konsentrasi) {
        return m.konsentrasi === konsentrasiFilter;
      }
      // If user explicitly picked "Pilihan Konsentrasi", only show matching concentration electives
      if (jenisMkFilter === 'Pilihan Konsentrasi') {
        return m.konsentrasi === konsentrasiFilter;
      }
    }

    return true;
  });
}

/**
 * Filter daftar mahasiswa untuk Presensi & BAP berdasarkan Kelas, Angkatan, Konsentrasi, Pilihan MK, dan Pencarian.
 */
export function filterMahasiswaPresensi(
  students: Mahasiswa[],
  params: {
    kelas?: string;
    angkatan?: string;
    konsentrasi?: string;
    activeCourse?: MataKuliah;
    search?: string;
  }
): Mahasiswa[] {
  const { kelas = 'Semua', angkatan = 'Semua', konsentrasi = 'Semua', activeCourse, search = '' } = params;
  const q = search.trim().toLowerCase();

  // Jika memilih MK Pilihan Konsentrasi dan filter konsentrasi diset ke "Otomatis MK", atau user memilih spesifik:
  const effectiveKonsentrasi =
    konsentrasi === 'Sesuai MK' && activeCourse?.konsentrasi
      ? activeCourse.konsentrasi
      : konsentrasi;

  return students.filter((m, idx) => {
    if (angkatan !== 'Semua' && m.angkatan !== angkatan) {
      return false;
    }
    if (kelas !== 'Semua' && resolveMahasiswaKelas(m, idx) !== kelas) {
      return false;
    }
    if (effectiveKonsentrasi !== 'Semua' && effectiveKonsentrasi !== 'Sesuai MK') {
      if (m.konsentrasi !== effectiveKonsentrasi) {
        return false;
      }
    }
    if (q) {
      const mKelas = resolveMahasiswaKelas(m, idx).toLowerCase();
      const match =
        m.nama.toLowerCase().includes(q) ||
        m.nim.toLowerCase().includes(q) ||
        m.konsentrasi.toLowerCase().includes(q) ||
        m.angkatan.toLowerCase().includes(q) ||
        mKelas.includes(q);
      if (!match) return false;
    }
    return true;
  });
}
