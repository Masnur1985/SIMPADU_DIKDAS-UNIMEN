import {
  Dosen,
  Mahasiswa,
  MataKuliah,
  NilaiKomponenMahasiswa,
  NilaiMahasiswaPertemuan,
  RpsBobotKomponen,
  RpsCpmkMapping,
  RpsPertemuanIndikator,
  UnggahanTugasMahasiswa,
} from '../types';
import { resolveCourseCode } from '../data/initialData';

export const isCurriculumMasterCourse = (kode?: string): boolean =>
  resolveCourseCode(kode || '') === 'MKPKP011301';

export const DEFAULT_PDS103_WEIGHTS: RpsBobotKomponen = {
  partisipasi: 10,
  tugas1: 10,
  uts: 20,
  tugas2: 14,
  proyekT3: 21,
  uas: 25,
};

export const DEFAULT_STANDARD_WEIGHTS: RpsBobotKomponen = {
  partisipasi: 10,
  tugas1: 15,
  uts: 20,
  tugas2: 15,
  proyekT3: 15,
  uas: 25,
};

export interface CpmkDynamicMeta {
  id: string;
  cpmkKode: string;
  cplKode: string;
  ikCpl: string;
  deskripsi: string;
  level: string;
  bobotPersen: number;
  subCpmkRange: string;
  komponenSumber: string;
}

export interface StudentCourseComputedNilai {
  partisipasi: number;
  tugas1: number;
  uts: number;
  tugas2: number;
  proyekT3: number;
  uas: number;
  sikapR8: number;
  nilaiAkhirAngka: number;
  nilaiMutu: number;
  hurufMutu: 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'E';
  isLulus: boolean;
  nilaiPertemuanList: NilaiMahasiswaPertemuan[];
  cpmkScores: Array<{ cpmkKode: string; cplKode: string; bobotPersen: number; skor: number }>;
  cplScores: Array<{ cplKode: string; bobotPersen: number; skor: number }>;
  sourceRecord?: NilaiKomponenMahasiswa;
}

export interface CourseClassSummary {
  avgNilaiAkhir: number;
  maxNilaiAkhir: number;
  minNilaiAkhir: number;
  avgNilaiMutu: number;
  passCount: number;
  passRate: number;
  cpmkClassAvg: Array<{ cpmkKode: string; cplKode: string; deskripsi: string; level: string; bobotPersen: number; avgSkor: number }>;
  cplClassAvg: Array<{ cplKode: string; bobotPersen: number; avgSkor: number }>;
}

const CPL_DESCRIPTIONS_MAP: Record<string, string> = {
  'CPL-1': 'Menguasai konsep, teori, dan struktur keilmuan pendidikan dasar multidisipliner berbasis riset dan nilai Islam berkemajuan.',
  'CPL-2': 'Mampu mengembangkan dan memvalidasi model kurikulum, inovasi pembelajaran inklusif-adaptif, serta teknologi pembelajaran SD.',
  'CPL-3': 'Mampu merancang, melaksanakan, dan mempublikasikan penelitian pendidikan dasar secara etis, reflektif, dan bermutu.',
  'CPL-4': 'Mampu memfasilitasi pembelajaran serta memimpin pengembangan profesionalitas pendidik sekolah dasar berbasis kearifan lokal.',
};

export function getCplDescription(cplKode: string): string {
  const normalized = normalizeCplCode(cplKode);
  return (
    CPL_DESCRIPTIONS_MAP[normalized] ||
    `Capaian Pembelajaran Lulusan (${normalized}) Program Studi Magister Pendidikan Dasar UNIMEN.`
  );
}

export function normalizeCplCode(raw: string): string {
  if (!raw) return 'CPL-1';
  const match = raw.toUpperCase().match(/CPL[\s\-_]*(\d+)/);
  if (match) return `CPL-${match[1]}`;
  return raw.trim().toUpperCase();
}

export function normalizeCpmkCode(raw: string, fallbackIndex = 1): string {
  if (!raw) return `CPMK-${fallbackIndex}`;
  const match = raw.toUpperCase().match(/CPMK[\s\-_]*(\d+)/);
  if (match) return `CPMK-${match[1]}`;
  return raw.trim().toUpperCase();
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function computeScoreMutuAndGrade(score: number): {
  nilaiMutu: number;
  hurufMutu: 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'E';
  isLulus: boolean;
} {
  if (score >= 85) return { nilaiMutu: 4.0, hurufMutu: 'A', isLulus: true };
  if (score >= 80) return { nilaiMutu: 3.75, hurufMutu: 'A-', isLulus: true };
  if (score >= 75) return { nilaiMutu: 3.25, hurufMutu: 'B+', isLulus: true };
  if (score >= 70) return { nilaiMutu: 3.0, hurufMutu: 'B', isLulus: true };
  if (score >= 65) return { nilaiMutu: 2.75, hurufMutu: 'B-', isLulus: false };
  if (score >= 60) return { nilaiMutu: 2.25, hurufMutu: 'C+', isLulus: false };
  if (score >= 55) return { nilaiMutu: 2.0, hurufMutu: 'C', isLulus: false };
  if (score >= 45) return { nilaiMutu: 1.0, hurufMutu: 'D', isLulus: false };
  return { nilaiMutu: 0.0, hurufMutu: 'E', isLulus: false };
}

export function getCourseLecturers(course: MataKuliah, dosenList: Dosen[]): Dosen[] {
  const idSet = new Set<string>();
  if (course.koordinatorId) idSet.add(course.koordinatorId);
  (course.dosenPengampuIds || []).forEach((id) => {
    if (id) idSet.add(id);
  });
  const resolved = Array.from(idSet)
    .map((id) => dosenList.find((d) => d.id === id))
    .filter((d): d is Dosen => Boolean(d));
  return resolved;
}

export function getCourseLecturersLabel(course: MataKuliah, dosenList: Dosen[]): string {
  const list = getCourseLecturers(course, dosenList);
  if (list.length === 0) return 'Tim Dosen S2 Pendidikan Dasar';
  return list
    .map((d) => (d.gelar ? `${d.nama}, ${d.gelar}` : d.nama))
    .join(' & ');
}

export function getCoursePrimaryLecturer(course: MataKuliah, dosenList: Dosen[]): Dosen | undefined {
  const list = getCourseLecturers(course, dosenList);
  return list[0] || dosenList[0];
}

export function getCourseRpsWeights(course: MataKuliah): RpsBobotKomponen {
  if (course.bobotPenilaianRps) {
    const w = course.bobotPenilaianRps;
    const sum =
      Number(w.partisipasi || 0) +
      Number(w.tugas1 || 0) +
      Number(w.uts || 0) +
      Number(w.tugas2 || 0) +
      Number(w.proyekT3 || 0) +
      Number(w.uas || 0);
    if (sum > 0) {
      if (Math.abs(sum - 100) < 0.01) {
        return {
          partisipasi: Number(w.partisipasi),
          tugas1: Number(w.tugas1),
          uts: Number(w.uts),
          tugas2: Number(w.tugas2),
          proyekT3: Number(w.proyekT3),
          uas: Number(w.uas),
        };
      }
      const factor = 100 / sum;
      const p = Math.round(w.partisipasi * factor);
      const t1 = Math.round(w.tugas1 * factor);
      const uts = Math.round(w.uts * factor);
      const t2 = Math.round(w.tugas2 * factor);
      const t3 = Math.round(w.proyekT3 * factor);
      const uas = Math.max(0, 100 - (p + t1 + uts + t2 + t3));
      return { partisipasi: p, tugas1: t1, uts, tugas2: t2, proyekT3: t3, uas };
    }
  }
  return isCurriculumMasterCourse(course.kode) ? DEFAULT_PDS103_WEIGHTS : DEFAULT_STANDARD_WEIGHTS;
}

export function getCourseCpmkMeta(course: MataKuliah): CpmkDynamicMeta[] {
  const rawCpmkList =
    course.cpmkList && course.cpmkList.length > 0
      ? course.cpmkList
      : [
          {
            id: `${course.kode}-cpmk1`,
            kode: 'CPMK-1',
            deskripsi: `Mampu menguasai konsep dan landasan teoritis ${course.nama}.`,
            ikCpl: course.cplTerkait?.[0] || 'CPL 1',
            level: 'C4',
          },
          {
            id: `${course.kode}-cpmk2`,
            kode: 'CPMK-2',
            deskripsi: `Mampu merancang perangkat atau instrumen riset pada ${course.nama}.`,
            ikCpl: course.cplTerkait?.[1] || course.cplTerkait?.[0] || 'CPL 2',
            level: 'C6',
          },
        ];

  const customMap: Record<string, RpsCpmkMapping> = {};
  (course.cpmkBobotMap || []).forEach((m, idx) => {
    customMap[normalizeCpmkCode(m.cpmkKode, idx + 1)] = m;
  });

  // Check if RPS meeting indicators give explicit weights per CPMK
  const indicatorWeightByCpmk: Record<string, number> = {};
  const indicatorMeetingsByCpmk: Record<string, number[]> = {};
  if (course.rpsIndikatorPertemuan && course.rpsIndikatorPertemuan.length > 0) {
    course.rpsIndikatorPertemuan.forEach((ind) => {
      const code = normalizeCpmkCode(ind.cpmkKode);
      indicatorWeightByCpmk[code] = (indicatorWeightByCpmk[code] || 0) + Number(ind.bobotPersen || 0);
      if (!indicatorMeetingsByCpmk[code]) indicatorMeetingsByCpmk[code] = [];
      indicatorMeetingsByCpmk[code].push(ind.pertemuanKe);
    });
  }

  const count = rawCpmkList.length;
  const rawWeights: number[] = rawCpmkList.map((c, idx) => {
    const normCode = normalizeCpmkCode(c.kode, idx + 1);
    if (customMap[normCode]?.bobotPersen > 0) {
      return Number(customMap[normCode].bobotPersen);
    }
    if (indicatorWeightByCpmk[normCode] > 0) {
      return Number(indicatorWeightByCpmk[normCode]);
    }
    if (isCurriculumMasterCourse(course.kode) && count === 3) {
      return idx === 0 ? 33 : idx === 1 ? 39 : 28;
    }
    return Math.round(100 / count);
  });

  const weightSum = rawWeights.reduce((a, b) => a + b, 0) || 100;
  const normalizedWeights = rawWeights.map((w) => Math.round((w / weightSum) * 100));
  const diff = 100 - normalizedWeights.reduce((a, b) => a + b, 0);
  if (normalizedWeights.length > 0 && diff !== 0) {
    normalizedWeights[normalizedWeights.length - 1] += diff;
  }

  return rawCpmkList.map((c, idx) => {
    const normCode = normalizeCpmkCode(c.kode, idx + 1);
    const custom = customMap[normCode];
    const cplKode = custom?.cplKode
      ? normalizeCplCode(custom.cplKode)
      : normalizeCplCode(c.ikCpl || course.cplTerkait?.[idx % Math.max(1, course.cplTerkait?.length || 1)] || 'CPL-1');

    const meetings = indicatorMeetingsByCpmk[normCode];
    let subCpmkRange = '';
    if (meetings && meetings.length > 0) {
      const minP = Math.min(...meetings);
      const maxP = Math.max(...meetings);
      subCpmkRange = minP === maxP ? `Pertemuan ${minP}` : `Pertemuan ${minP}–${maxP}`;
    } else {
      const startP = Math.floor((idx * 16) / count) + 1;
      const endP = idx === count - 1 ? 16 : Math.floor(((idx + 1) * 16) / count);
      subCpmkRange = `Sub-CPMK P${startP}–P${endP}`;
    }

    const defaultSource =
      idx === 0
        ? 'Partisipasi, Tugas T1 & UTS'
        : idx === count - 1 && count > 1
        ? 'Partisipasi Lapangan & UAS'
        : 'Tugas T2, Proyek T3 & Lokakarya';

    return {
      id: c.id || `${course.kode}-cpmk-${idx + 1}`,
      cpmkKode: c.kode || normCode,
      cplKode,
      ikCpl: c.ikCpl || cplKode,
      deskripsi: c.deskripsi,
      level: c.level || 'C4',
      bobotPersen: normalizedWeights[idx],
      subCpmkRange,
      komponenSumber: custom?.komponenSumber || defaultSource,
    };
  });
}

export function getCourseIndikatorPertemuan(course: MataKuliah): RpsPertemuanIndikator[] {
  if (course.rpsIndikatorPertemuan && course.rpsIndikatorPertemuan.length > 0) {
    return [...course.rpsIndikatorPertemuan].sort((a, b) => a.pertemuanKe - b.pertemuanKe);
  }

  const cpmks = getCourseCpmkMeta(course);
  const weights = getCourseRpsWeights(course);

  // Distribute 16 meetings cleanly across CPMKs; P8 = UTS, P16 = UAS
  const nonExamWeightTotal = weights.partisipasi + weights.tugas1 + weights.tugas2 + weights.proyekT3;
  const perRegularMeeting = Math.max(2, Math.round((nonExamWeightTotal / 14) * 10) / 10);

  const indicators: RpsPertemuanIndikator[] = Array.from({ length: 16 }, (_, idx) => {
    const p = idx + 1;
    const cpmkIdx = Math.min(cpmks.length - 1, Math.floor((idx / 16) * cpmks.length));
    const cpmk = cpmks[cpmkIdx];

    if (p === 8) {
      return {
        pertemuanKe: 8,
        topikMateri: `Evaluasi Tengah Semester (UTS) — ${course.nama}`,
        subCpmk: `Menguji penguasaan komprehensif ${cpmks[0]?.cpmkKode || 'CPMK-1'} pada paruh awal perkuliahan`,
        cpmkKode: cpmks[0]?.cpmkKode || 'CPMK-1',
        cplKode: cpmks[0]?.cplKode || normalizeCplCode(course.cplTerkait?.[0] || 'CPL-1'),
        taksonomiBloom: `${cpmks[0]?.level || 'C4'} (Analisis & Evaluasi Tengah Semester)`,
        indikatorPengukuran: `Ketepatan analisis konseptual, argumentasi berbasis literatur ilmiah mutakhir, dan ketuntasan menjawab butir UTS (>= 70.00).`,
        metodePenilaian: 'Ujian Tengah Semester (UTS / Rubrik R2)',
        bobotPersen: weights.uts,
        kriteriaRubrik: 'Kedalaman sintesis teori (40%), ketepatan metodologis/analisis kasus (40%), sitasi & etika akademik (20%).',
        isAiGenerated: false,
      };
    }

    if (p === 16) {
      const lastCpmk = cpmks[cpmks.length - 1] || cpmks[0];
      return {
        pertemuanKe: 16,
        topikMateri: `Evaluasi Akhir Semester (UAS) & Diseminasi Produk/Kajian — ${course.nama}`,
        subCpmk: `Mendemonstrasikan ketercapaian akhir ${lastCpmk?.cpmkKode || 'CPMK'} sesuai standar KKNI Level 8`,
        cpmkKode: lastCpmk?.cpmkKode || 'CPMK-1',
        cplKode: lastCpmk?.cplKode || normalizeCplCode(course.cplTerkait?.[0] || 'CPL-1'),
        taksonomiBloom: `${lastCpmk?.level || 'C5'} (Evaluasi / Kreasi Akhir)`,
        indikatorPengukuran: `Kualitas produk final / laporan kajian lapangan empiris, ketajaman penyajian seminar, dan pertanggungjawaban ilmiah.`,
        metodePenilaian: 'Ujian Akhir Semester (UAS / Rubrik R4)',
        bobotPersen: weights.uas,
        kriteriaRubrik: 'Kebaruan & ketuntasan solusi pendidikan dasar (40%), validitas bukti empiris (35%), presentasi & etika ilmiah R8 (25%).',
        isAiGenerated: false,
      };
    }

    let metode = 'Observasi Partisipasi & Diskusi Kelas (Rubrik R1)';
    if (p === 5 || p === 7) metode = 'Tugas Terstruktur 1 (T1 - Rubrik R1/R2)';
    else if (p === 11 || p === 12) metode = 'Tugas Terstruktur 2 (T2 - Peer Review & Rubrik R3)';
    else if (p === 14 || p === 15) metode = 'Tugas Proyek / Praktik Mikro (T3 - Rubrik R3)';

    return {
      pertemuanKe: p,
      topikMateri:
        p === 1
          ? `Kontrak Perkuliahan, Peta CPL-CPMK & Kerangka Konseptual ${course.nama}`
          : `Pertemuan ${p}: Kajian & Implementasi ${cpmk.cpmkKode} (${course.nama})`,
      subCpmk: `Sub-CPMK P${p}: ${cpmk.deskripsi.slice(0, 110)}${cpmk.deskripsi.length > 110 ? '...' : ''}`,
      cpmkKode: cpmk.cpmkKode,
      cplKode: cpmk.cplKode,
      taksonomiBloom: cpmk.level || 'C4',
      indikatorPengukuran: `Mahasiswa mampu menelaah dan mendemonstrasikan capaian ${cpmk.cpmkKode} pada sesi ke-${p} dengan ketepatan konseptual dan konteks sekolah dasar.`,
      metodePenilaian: metode,
      bobotPersen: perRegularMeeting,
      kriteriaRubrik: 'Ketepatan analisis (40%), keaktifan kolaborasi (30%), rujukan mutakhir & etika R8 (30%).',
      isAiGenerated: false,
    };
  });

  // Balance sum to exactly 100
  const sum = indicators.reduce((acc, item) => acc + item.bobotPersen, 0);
  const delta = Math.round((100 - sum) * 10) / 10;
  if (Math.abs(delta) > 0 && indicators[13]) {
    indicators[13].bobotPersen = Math.max(1, Math.round((indicators[13].bobotPersen + delta) * 10) / 10);
  }

  return indicators;
}

export function getStudentNilaiForCourse(
  course: MataKuliah,
  mhs: Mahasiswa,
  mhsIdx: number,
  nilaiList: NilaiKomponenMahasiswa[],
  unggahanTugasList: UnggahanTugasMahasiswa[] = []
): StudentCourseComputedNilai {
  const targetCourseCode = resolveCourseCode(course.kode);
  const exactRecord = nilaiList.find(
    (n) => n.mahasiswaId === mhs.id && resolveCourseCode(n.mataKuliahKode) === targetCourseCode
  );
  const weights = getCourseRpsWeights(course);
  const cpmkMeta = getCourseCpmkMeta(course);

  const studentTugas = unggahanTugasList.filter(
    (t) =>
      t.mahasiswaId === mhs.id &&
      resolveCourseCode(t.mataKuliahKode) === targetCourseCode &&
      t.nilaiAngka !== undefined
  );
  const tugasInd = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Individu');
  const tugasKel = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Kelompok');
  const kuisTgs = studentTugas.filter((t) => t.jenisPenilaian === 'Kuis');
  const utsTgs = studentTugas.find((t) => t.jenisPenilaian === 'UTS');
  const uasTgs = studentTugas.find((t) => t.jenisPenilaian === 'UAS');

  const avgFrom = (arr: UnggahanTugasMahasiswa[]) =>
    arr.length > 0 ? arr.reduce((a, b) => a + (b.nilaiAngka || 0), 0) / arr.length : null;

  const seed = hashSeed(`${course.kode}-${mhs.id}-${mhs.nim}`);
  const baseOffset = (seed % 11) - 4; // -4..+6
  const mhsBaseline = Math.min(95, Math.max(76, 86 + baseOffset - (mhsIdx % 3)));

  let partisipasi: number;
  let tugas1: number;
  let uts: number;
  let tugas2: number;
  let proyekT3: number;
  let uas: number;
  let sikapR8: number;
  let pertemuanList: NilaiMahasiswaPertemuan[];

  if (exactRecord) {
    pertemuanList = exactRecord.nilaiPertemuanList || [];
    const avgKeaktifan =
      pertemuanList.length > 0
        ? pertemuanList.reduce((acc, p) => acc + (p.nilaiKeaktifan || 85), 0) / pertemuanList.length
        : 88;
    partisipasi = Number((exactRecord.nilaiPartisipasi ?? avgKeaktifan).toFixed(1));
    tugas1 = Number((avgFrom(tugasInd) ?? exactRecord.nilaiTugas1 ?? exactRecord.tugas ?? 88).toFixed(1));
    uts = Number((utsTgs?.nilaiAngka ?? exactRecord.nilaiUts ?? exactRecord.uts ?? 88).toFixed(1));
    tugas2 = Number((avgFrom(kuisTgs) ?? exactRecord.nilaiTugas2 ?? 89).toFixed(1));
    proyekT3 = Number(
      (avgFrom(tugasKel) ?? exactRecord.nilaiTugas3Proyek ?? exactRecord.nilaiTugasProyek ?? exactRecord.proyek ?? 90).toFixed(1)
    );
    uas = Number((uasTgs?.nilaiAngka ?? exactRecord.nilaiUas ?? exactRecord.uas ?? 90).toFixed(1));
    sikapR8 = Number((exactRecord.nilaiSikapR8 ?? exactRecord.sikap ?? 90).toFixed(1));
  } else {
    partisipasi = Number((avgFrom(kuisTgs) ?? Math.min(97, Math.max(78, mhsBaseline + 2))).toFixed(1));
    tugas1 = Number((avgFrom(tugasInd) ?? Math.min(96, Math.max(75, mhsBaseline))).toFixed(1));
    uts = Number((utsTgs?.nilaiAngka ?? Math.min(96, Math.max(74, mhsBaseline - 1 + (seed % 4)))).toFixed(1));
    tugas2 = Number((Math.min(96, Math.max(76, mhsBaseline + 1))).toFixed(1));
    proyekT3 = Number((avgFrom(tugasKel) ?? Math.min(97, Math.max(78, mhsBaseline + 2 - (seed % 3)))).toFixed(1));
    uas = Number((uasTgs?.nilaiAngka ?? Math.min(98, Math.max(77, mhsBaseline + 3))).toFixed(1));
    sikapR8 = Number((Math.min(98, Math.max(82, mhsBaseline + 3))).toFixed(1));

    pertemuanList = [1, 2, 3, 4, 5, 6].map((p) => {
      const pVariance = ((seed + p * 7) % 7) - 3;
      return {
        mahasiswaId: mhs.id,
        pertemuan: p,
        nilaiKeaktifan: Math.min(98, Math.max(74, Math.round(partisipasi + pVariance))),
        nilaiTugas: Math.min(98, Math.max(74, Math.round(tugas1 + pVariance))),
        nilaiKuis: Math.min(98, Math.max(74, Math.round(tugas2 - pVariance))),
        catatanEvaluasi: `Evaluasi Pertemuan ${p} (${course.kode}) sesuai indikator RPS.`,
      };
    });
  }

  const weightedFinal =
    (partisipasi * weights.partisipasi +
      tugas1 * weights.tugas1 +
      uts * weights.uts +
      tugas2 * weights.tugas2 +
      proyekT3 * weights.proyekT3 +
      uas * weights.uas) /
    100;

  const nilaiAkhirAngka = Number(weightedFinal.toFixed(1));
  const { nilaiMutu, hurufMutu, isLulus } = computeScoreMutuAndGrade(nilaiAkhirAngka);

  // Compute dynamic CPMK scores tied to course components + course CPMKs
  const cpmkScores = cpmkMeta.map((cm, idx) => {
    const existingBreakdown = exactRecord?.nilaiCpmkBreakdown?.find(
      (b) => normalizeCpmkCode(b.cpmkKode, idx + 1) === normalizeCpmkCode(cm.cpmkKode, idx + 1)
    );
    let skor: number;
    if (exactRecord && isCurriculumMasterCourse(course.kode) && cpmkMeta.length === 3) {
      if (idx === 0) skor = (partisipasi * 3 + tugas1 * 10 + uts * 20) / 33;
      else if (idx === 1) skor = (partisipasi * 4 + tugas2 * 14 + proyekT3 * 21) / 39;
      else skor = (partisipasi * 3 + uas * 25) / 28;
    } else if (existingBreakdown && existingBreakdown.skor > 0) {
      skor = existingBreakdown.skor;
    } else {
      const len = cpmkMeta.length;
      if (idx === 0) {
        skor = (partisipasi * 0.25 + tugas1 * 0.35 + uts * 0.4);
      } else if (idx === len - 1) {
        skor = (partisipasi * 0.2 + proyekT3 * 0.3 + uas * 0.5);
      } else {
        skor = (partisipasi * 0.2 + tugas2 * 0.4 + proyekT3 * 0.4);
      }
    }
    return {
      cpmkKode: cm.cpmkKode,
      cplKode: cm.cplKode,
      bobotPersen: cm.bobotPersen,
      skor: Number(skor.toFixed(1)),
    };
  });

  // Aggregate CPL scores dynamically weighted by CPMK bobotPersen
  const cplMap = new Map<string, { weightedSum: number; totalWeight: number }>();
  cpmkScores.forEach((c) => {
    const prev = cplMap.get(c.cplKode) || { weightedSum: 0, totalWeight: 0 };
    cplMap.set(c.cplKode, {
      weightedSum: prev.weightedSum + c.skor * c.bobotPersen,
      totalWeight: prev.totalWeight + c.bobotPersen,
    });
  });

  // Ensure every cplTerkait appears even if no CPMK explicitly referenced it
  (course.cplTerkait || []).forEach((rawCpl) => {
    const code = normalizeCplCode(rawCpl);
    if (!cplMap.has(code)) {
      cplMap.set(code, { weightedSum: nilaiAkhirAngka * 10, totalWeight: 10 });
    }
  });

  const cplScores = Array.from(cplMap.entries()).map(([cplKode, agg]) => ({
    cplKode,
    bobotPersen: Math.round(agg.totalWeight),
    skor: Number((agg.totalWeight > 0 ? agg.weightedSum / agg.totalWeight : nilaiAkhirAngka).toFixed(1)),
  }));

  return {
    partisipasi,
    tugas1,
    uts,
    tugas2,
    proyekT3,
    uas,
    sikapR8,
    nilaiAkhirAngka,
    nilaiMutu,
    hurufMutu,
    isLulus,
    nilaiPertemuanList: pertemuanList,
    cpmkScores,
    cplScores,
    sourceRecord: exactRecord,
  };
}

export function getCourseClassCpmkCplSummary(
  course: MataKuliah,
  students: Mahasiswa[],
  nilaiList: NilaiKomponenMahasiswa[],
  unggahanTugasList: UnggahanTugasMahasiswa[] = []
): CourseClassSummary {
  const cpmkMeta = getCourseCpmkMeta(course);
  if (students.length === 0) {
    return {
      avgNilaiAkhir: 0,
      maxNilaiAkhir: 0,
      minNilaiAkhir: 0,
      avgNilaiMutu: 0,
      passCount: 0,
      passRate: 0,
      cpmkClassAvg: cpmkMeta.map((c) => ({
        cpmkKode: c.cpmkKode,
        cplKode: c.cplKode,
        deskripsi: c.deskripsi,
        level: c.level,
        bobotPersen: c.bobotPersen,
        avgSkor: 0,
      })),
      cplClassAvg: [],
    };
  }

  const computedList = students.map((m, idx) =>
    getStudentNilaiForCourse(course, m, idx, nilaiList, unggahanTugasList)
  );

  const finals = computedList.map((c) => c.nilaiAkhirAngka);
  const avgNilaiAkhir = Number((finals.reduce((a, b) => a + b, 0) / computedList.length).toFixed(2));
  const maxNilaiAkhir = Number(Math.max(...finals).toFixed(2));
  const minNilaiAkhir = Number(Math.min(...finals).toFixed(2));
  const avgNilaiMutu = Number(
    (computedList.reduce((a, b) => a + b.nilaiMutu, 0) / computedList.length).toFixed(2)
  );
  const passCount = computedList.filter((c) => c.isLulus).length;
  const passRate = Math.round((passCount / computedList.length) * 100);

  const cpmkClassAvg = cpmkMeta.map((cm, idx) => {
    const avg =
      computedList.reduce((acc, stu) => acc + (stu.cpmkScores[idx]?.skor ?? stu.nilaiAkhirAngka), 0) /
      computedList.length;
    return {
      cpmkKode: cm.cpmkKode,
      cplKode: cm.cplKode,
      deskripsi: cm.deskripsi,
      level: cm.level,
      bobotPersen: cm.bobotPersen,
      avgSkor: Number(avg.toFixed(1)),
    };
  });

  const cplKeys = Array.from(new Set(computedList[0]?.cplScores.map((c) => c.cplKode) || []));
  const cplClassAvg = cplKeys.map((cplKode) => {
    const vals = computedList.map(
      (stu) => stu.cplScores.find((x) => x.cplKode === cplKode)
    );
    const bobotPersen = vals[0]?.bobotPersen || Math.round(100 / Math.max(1, cplKeys.length));
    const avg = vals.reduce((acc, v) => acc + (v?.skor ?? avgNilaiAkhir), 0) / computedList.length;
    return {
      cplKode,
      bobotPersen,
      avgSkor: Number(avg.toFixed(1)),
    };
  });

  return {
    avgNilaiAkhir,
    maxNilaiAkhir,
    minNilaiAkhir,
    avgNilaiMutu,
    passCount,
    passRate,
    cpmkClassAvg,
    cplClassAvg,
  };
}
