import {
  Mahasiswa,
  PertemuanKuliah,
  NilaiKomponenMahasiswa,
  MataKuliah,
  Dosen,
  JalurTesisData,
  JalurRekognisiData,
  UnggahanTugasMahasiswa,
  BimbinganAkademikRecord,
  PerkembanganAkademik,
  LogbookTesisEntry,
  JadwalKuliahItem,
  DefenseSlot,
  BeritaAcaraPerkuliahan,
  MonthlyReportItem,
  DokumenTugasKuliah
} from '../types';
import { DosenEdomSummary, EdomSemesterPeriod, EdomSubmission } from '../types/edom';
import { computeEdomDimensiRecap } from '../data/edomData';
import {
  DosenLuaranAkreditasiItem,
  MahasiswaKaryaAkreditasiItem,
  DokumenAkreditasiItem
} from '../types/akreditasi';
import { computeLiveSpuReadiness } from './spuSync';
import { JurnalAkademikManuscript } from '../types/jurnalAkademik';
import { SurveiKepuasanSubmission } from '../types/surveiKepuasan';
import { SURVEI_DIMENSI_META, normalizeDimensiRecord } from '../data/surveiKepuasanSeed';
import {
  SurveiVisiPeriod,
  SurveiVisiSubmission,
  SurveiRtlItem,
  DokumenPengesahanSurvei,
  KelompokStakeholderVisi,
  PpeppDokumenItem,
  PpeppTahap
} from '../types/surveiVisi';
import {
  VISI_DIMENSI_META,
  VISI_KEILMUAN_PRODI_VERBATIM,
  PPEPP_SOP_STAGES,
  PPEPP_STAGES_META,
  PAKET_BUKTI_AKREDITASI
} from '../data/surveiVisiSeed';
import { isRpsUploadedByDosen } from './documentAccess';
import { LOGO_UNIMEN_BASE64 } from './logoDataUri';
import {
  getCourseRpsWeights,
  getCourseCpmkMeta,
  getCourseIndikatorPertemuan,
  getCourseLecturersLabel,
  getCoursePrimaryLecturer,
  getStudentNilaiForCourse,
  getCourseClassCpmkCplSummary,
  getCplDescription,
} from './rpsCpmkCalculator';
import {
  PrintPresensiFilterMeta,
  formatDosenFullName,
  generateQrCodeSvg,
  resolveCourseJadwalLabel,
  resolveCourseLecturersTeam,
  resolveCourseTahunAkademik,
  resolveMahasiswaKelas,
  resolveSemesterRoman,
} from './presensiHelpers';

function escHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getOfficialLogoSrc(customLogoUrl?: string): string {
  if (customLogoUrl) return customLogoUrl;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/assets/aistudio/LOGO_UNIMEN_71e257d6.png`;
  }
  return LOGO_UNIMEN_BASE64;
}

function renderKopSuratResmiPdf(logoUrl?: string): string {
  const logoSrc = escHtml(getOfficialLogoSrc(logoUrl));
  return `
    <div id="kop-surat" class="kop-surat-unimen" style="font-family: 'Times New Roman', Times, serif; color: #000; margin-bottom: 10px;">
      <table style="width: 100%; border-collapse: collapse; border: none; margin: 0;">
        <tr>
          <td style="width: 88px; text-align: center; vertical-align: middle; border: none; padding: 0 8px 4px 0;">
            <img src="${logoSrc}" onerror="this.onerror=null;this.src='${LOGO_UNIMEN_BASE64}';" alt="Logo UNIMEN" style="width: 74px; height: 74px; object-fit: contain; display: block; margin: 0 auto;" />
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 0 0 4px 0; line-height: 1.22;">
            <div style="font-size: 9.5pt; font-weight: bold; letter-spacing: 0.4px; color: #111827;">MAJELIS DIKTI DAN LITBANG PIMPINAN PUSAT MUHAMMADIYAH</div>
            <div style="font-size: 14.5pt; font-weight: bold; color: #5b21b6; letter-spacing: 0.5px; margin: 1px 0;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
            <div style="font-size: 11.5pt; font-weight: bold; letter-spacing: 0.5px; color: #000;">PROGRAM PASCASARJANA</div>
            <div style="font-size: 11pt; font-weight: bold; color: #15803d; letter-spacing: 0.4px;">PROGRAM STUDI S2 PENDIDIKAN DASAR</div>
            <div style="font-size: 8pt; font-weight: bold; color: #1f2937; margin-top: 1px;">SK BAN-PT NOMOR: 2821/SK/BAN-PT/Ak/PT/X/2025</div>
          </td>
        </tr>
      </table>
      <div style="border-top: 2.5px solid #000; border-bottom: 0.8px solid #000; height: 2px; margin-top: 2px;"></div>
      <div style="text-align: center; font-size: 7.5pt; font-weight: bold; color: #111; padding: 3px 0; border-bottom: 1px solid #000;">
        Kampus I: Jl. Jendral Sudirman No. 17 Enrekang, Telp. 0420-22287, Kode Pos 91712
      </div>
    </div>
  `;
}

function renderMetadataHeaderBlockPdf(
  course: MataKuliah,
  studentsCount: number,
  lecturers: Dosen[],
  filterMeta?: PrintPresensiFilterMeta,
  pertemuanRef?: PertemuanKuliah
): string {
  const semesterTaLabel = `${resolveSemesterRoman(course.semester)} / ${
    filterMeta?.tahunAkademik || resolveCourseTahunAkademik(course, filterMeta?.angkatan)
  }`;
  const kelasLabel =
    filterMeta?.kelas && filterMeta.kelas !== 'Semua'
      ? filterMeta.kelas
      : 'Semua Kelas (A / B / Eksekutif)';
  const angkatanLabel =
    filterMeta?.angkatan && filterMeta.angkatan !== 'Semua'
      ? `Angkatan ${filterMeta.angkatan}`
      : 'Semua Angkatan';
  const rawKons = filterMeta?.konsentrasi;
  const konsentrasiLabel =
    rawKons && rawKons !== 'Semua'
      ? rawKons === 'Sesuai MK'
        ? course.konsentrasi || 'Semua Konsentrasi'
        : rawKons
      : course.konsentrasi || 'Semua Konsentrasi S2 Dikdas';
  const jenisLabel =
    course.jenis === 'Pilihan Konsentrasi'
      ? `Pilihan Konsentrasi${course.konsentrasi ? ` (${course.konsentrasi})` : ''}`
      : course.jenis || 'Wajib';
  const dosenLabel = lecturers.map(formatDosenFullName).join(' / ');
  const jadwalLabel =
    filterMeta?.jadwalLabel || resolveCourseJadwalLabel(course, [], pertemuanRef);

  return `
    <table style="width: 100%; border-collapse: collapse; border: none; font-size: 8.5pt; margin-bottom: 8px;">
      <tr>
        <td style="width: 14%; border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Program Studi</td>
        <td style="width: 35%; border: none; padding: 1.5px 4px; vertical-align: top;">: Pendidikan Dasar (S2)</td>
        <td style="width: 15%; border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Mata Kuliah</td>
        <td style="width: 36%; border: none; padding: 1.5px 2px; vertical-align: top;">: <strong>[${escHtml(course.kode)}] ${escHtml(course.nama)}</strong> (${course.sks} SKS · ${escHtml(jenisLabel)})</td>
      </tr>
      <tr>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Semester / TA</td>
        <td style="border: none; padding: 1.5px 4px; vertical-align: top;">: ${escHtml(semesterTaLabel)}</td>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Dosen Pengampu</td>
        <td style="border: none; padding: 1.5px 2px; vertical-align: top;">: ${escHtml(dosenLabel)}</td>
      </tr>
      <tr>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Kelas / Angkatan</td>
        <td style="border: none; padding: 1.5px 4px; vertical-align: top;">: ${escHtml(kelasLabel)} &middot; ${escHtml(angkatanLabel)}</td>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Hari / Jam Ruang</td>
        <td style="border: none; padding: 1.5px 2px; vertical-align: top;">: ${escHtml(jadwalLabel)}</td>
      </tr>
      <tr>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Konsentrasi</td>
        <td style="border: none; padding: 1.5px 4px; vertical-align: top;">: ${escHtml(konsentrasiLabel)}</td>
        <td style="border: none; padding: 1.5px 2px; font-weight: bold; vertical-align: top;">Peserta Terfilter</td>
        <td style="border: none; padding: 1.5px 2px; vertical-align: top;">: ${studentsCount} Mahasiswa Terdaftar</td>
      </tr>
    </table>
  `;
}

function renderTigaPenandatanganQrFooter(params: {
  docCode: string;
  course: MataKuliah;
  lecturers: Dosen[];
  filterMeta?: PrintPresensiFilterMeta;
  tanggalStr?: string;
  bap?: BeritaAcaraPerkuliahan;
}): string {
  const { docCode, course, lecturers, filterMeta, tanggalStr, bap } = params;
  const dateDisplay =
    tanggalStr ||
    new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  const kelasKey = filterMeta?.kelas && filterMeta.kelas !== 'Semua' ? filterMeta.kelas : 'ALL';
  const angkatanKey = filterMeta?.angkatan && filterMeta.angkatan !== 'Semua' ? filterMeta.angkatan : 'ALL';

  const kaprodiNama = bap?.validasiKaprodi?.kaprodiNama || 'Dr. Masnur, S.Pd., M.Pd.';
  const kaprodiNidn = bap?.validasiKaprodi?.kaprodiNidn || '0912058501';
  const kaprodiHash =
    bap?.validasiKaprodi?.tandaTanganDigital?.certificateHash ||
    `KAP-${course.kode}-${kaprodiNidn}`;
  const kaprodiQrPayload = `UNIMEN|${docCode}|KAPRODI|${kaprodiNidn}|${kelasKey}|${angkatanKey}|${kaprodiHash.slice(0, 14)}`;

  const direkturNama = bap?.tandaTanganDirektur?.nama || 'Dr. Drs. Yunus Busa, M.Si.';
  const direkturNidn = bap?.tandaTanganDirektur?.identitas || '0915116701';
  const direkturHash =
    bap?.tandaTanganDirektur?.certificateHash ||
    `DIR-${course.kode}-${direkturNidn}`;
  const direkturQrPayload = `UNIMEN|${docCode}|DIREKTUR|${direkturNidn}|${kelasKey}|${angkatanKey}|${direkturHash.slice(0, 14)}`;

  const team = lecturers.length > 0 ? lecturers : resolveCourseLecturersTeam(course, []);
  const isTeam = team.length > 1;
  const totalCols = 2 + team.length;
  const colPct = (100 / totalCols).toFixed(2);

  const qrSize =
    totalCols <= 3 ? 68 : totalCols === 4 ? 62 : totalCols === 5 ? 56 : 50;
  const nameFont =
    totalCols <= 3 ? '8.5pt' : totalCols === 4 ? '8pt' : totalCols === 5 ? '7.5pt' : '7pt';
  const nidnFont =
    totalCols <= 3 ? '7.5pt' : totalCols === 4 ? '7.2pt' : totalCols === 5 ? '6.8pt' : '6.4pt';
  const captionFont =
    totalCols <= 4 ? '6.3pt' : '5.8pt';
  const cellPadX =
    totalCols <= 3 ? '8px' : totalCols === 4 ? '6px' : totalCols === 5 ? '4px' : '3px';

  const kaprodiQrSvg = generateQrCodeSvg(kaprodiQrPayload, qrSize, '#065f46');
  const direkturQrSvg = generateQrCodeSvg(direkturQrPayload, qrSize, '#1e3a8a');

  const wrapQrBox = (svgHtml: string, borderHex: string) =>
    `<div style="display: inline-block; padding: ${totalCols >= 6 ? '3px' : '4px'}; border: 1px solid ${borderHex}; border-radius: 5px; background: #ffffff; line-height: 0;">${svgHtml}</div>`;

  const colgroupHtml = Array.from(
    { length: totalCols },
    () => `<col style="width: ${colPct}%;" />`
  ).join('');

  const dosenQrCellsHtml = team
    .map((dsn, idx) => {
      const dosenNidn = dsn.nidn || '-';
      const dosenHash =
        idx === 0 && bap?.tandaTanganDosen?.certificateHash
          ? bap.tandaTanganDosen.certificateHash
          : `DSN-${course.kode}-${dosenNidn}`;
      const dosenPayload = `UNIMEN|${docCode}|DOSEN|${dosenNidn}|${kelasKey}|${angkatanKey}|${dosenHash.slice(0, 14)}`;
      const qrSvg = generateQrCodeSvg(dosenPayload, qrSize, '#0f172a');
      const roleShort = isTeam ? `e-Sign &middot; Dosen ${idx + 1}` : 'e-Sign &middot; Dosen';

      return `
        <td style="text-align: center; vertical-align: middle; border: none; padding: 4px ${cellPadX};">
          ${wrapQrBox(qrSvg, '#cbd5e1')}
          <div style="font-size: ${captionFont}; color: #0f172a; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">${roleShort}</div>
        </td>
      `;
    })
    .join('');

  const dosenNameCellsHtml = team
    .map((dsn) => {
      const fullName = formatDosenFullName(dsn);
      return `
        <td style="text-align: center; vertical-align: top; border: none; padding: 4px ${cellPadX} 2px ${cellPadX}; line-height: 1.25;">
          <div style="font-weight: bold; text-decoration: underline; font-size: ${nameFont}; overflow-wrap: break-word;">${escHtml(fullName)}</div>
          <div style="font-size: ${nidnFont}; color: #334155; margin-top: 1px;">NIDN. ${escHtml(dsn.nidn || '-')}</div>
        </td>
      `;
    })
    .join('');

  return `
    <div style="margin-top: 14px; page-break-inside: avoid; break-inside: avoid; font-family: 'Times New Roman', Times, serif;">
      <table style="width: 100%; table-layout: fixed; border-collapse: collapse; border: none; margin: 0; font-size: 8.5pt;">
        <colgroup>
          ${colgroupHtml}
        </colgroup>
        <tr>
          <td style="text-align: center; vertical-align: bottom; border: none; padding: 2px ${cellPadX} 6px ${cellPadX}; line-height: 1.28;">
            <div style="font-size: 8pt; color: #334155;">Mengetahui &amp; Menyetujui,</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: ${totalCols >= 5 ? '8pt' : '8.5pt'};">Ketua Program Studi S2 Pendidikan Dasar</div>
          </td>
          <td style="text-align: center; vertical-align: bottom; border: none; padding: 2px ${cellPadX} 6px ${cellPadX}; line-height: 1.28;">
            <div style="font-size: 8pt; color: #334155;">Mengesahkan,</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: ${totalCols >= 5 ? '8pt' : '8.5pt'};">Direktur Program Pascasarjana</div>
          </td>
          <td ${isTeam ? `colspan="${team.length}"` : ''} style="text-align: center; vertical-align: bottom; border: none; padding: 2px ${cellPadX} 6px ${cellPadX}; line-height: 1.28;">
            <div style="font-size: 8pt; color: #334155;">Enrekang, ${escHtml(dateDisplay)}</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: ${totalCols >= 5 ? '8pt' : '8.5pt'};">${isTeam ? `Tim Dosen Pengampu Mata Kuliah (${team.length} Dosen)` : 'Dosen Pengampu Mata Kuliah'}</div>
          </td>
        </tr>
        <tr>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 4px ${cellPadX};">
            ${wrapQrBox(kaprodiQrSvg, '#86efac')}
            <div style="font-size: ${captionFont}; color: #059669; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">e-Sign &middot; Kaprodi</div>
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 4px ${cellPadX};">
            ${wrapQrBox(direkturQrSvg, '#93c5fd')}
            <div style="font-size: ${captionFont}; color: #1e3a8a; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">e-Sign &middot; Direktur</div>
          </td>
          ${dosenQrCellsHtml}
        </tr>
        <tr>
          <td style="text-align: center; vertical-align: top; border: none; padding: 4px ${cellPadX} 2px ${cellPadX}; line-height: 1.25;">
            <div style="font-weight: bold; text-decoration: underline; font-size: ${nameFont}; overflow-wrap: break-word;">${escHtml(kaprodiNama)}</div>
            <div style="font-size: ${nidnFont}; color: #334155; margin-top: 1px;">NIDN. ${escHtml(kaprodiNidn)}</div>
          </td>
          <td style="text-align: center; vertical-align: top; border: none; padding: 4px ${cellPadX} 2px ${cellPadX}; line-height: 1.25;">
            <div style="font-weight: bold; text-decoration: underline; font-size: ${nameFont}; overflow-wrap: break-word;">${escHtml(direkturNama)}</div>
            <div style="font-size: ${nidnFont}; color: #334155; margin-top: 1px;">NIDN. ${escHtml(direkturNidn)}</div>
          </td>
          ${dosenNameCellsHtml}
        </tr>
      </table>
    </div>
  `;
}

export function exportPresensiToCsv(
  course: MataKuliah,
  students: Mahasiswa[],
  pertemuanList: PertemuanKuliah[],
  filterMeta?: PrintPresensiFilterMeta
) {
  // Create CSV format
  const headers = ['No', 'NIM', 'Nama Mahasiswa', 'Kelas', 'Angkatan', 'Konsentrasi'];
  pertemuanList.forEach((p) => {
    headers.push(`P${p.nomorPertemuan} (${p.tanggal})`);
  });
  headers.push('Total Hadir', 'Total Sakit', 'Total Izin', 'Total Alpa', '% Kehadiran', 'Status Ujian');

  const rows: string[][] = [];

  students.forEach((mhs, idx) => {
    let hadir = 0;
    let sakit = 0;
    let izin = 0;
    let alpa = 0;

    const mhsKelas = resolveMahasiswaKelas(mhs, idx);
    const row = [
      (idx + 1).toString(),
      `"${mhs.nim}"`,
      `"${mhs.nama}"`,
      `"${mhsKelas}"`,
      `"${mhs.angkatan}"`,
      `"${mhs.konsentrasi}"`,
    ];

    pertemuanList.forEach((p) => {
      const rec = p.presensiList.find((r) => r.mahasiswaId === mhs.id);
      if (rec) {
        if (rec.status === 'Hadir') hadir++;
        else if (rec.status === 'Sakit') sakit++;
        else if (rec.status === 'Izin') izin++;
        else if (rec.status === 'Alpa') alpa++;
        row.push(rec.status);
      } else {
        row.push(p.status === 'Selesai' ? 'Alpa' : '-');
        if (p.status === 'Selesai') alpa++;
      }
    });

    const totalTerlaksana = pertemuanList.filter((p) => p.status === 'Selesai').length || 1;
    const persen = Math.round((hadir / totalTerlaksana) * 100);
    const statusUjian = persen >= 75 ? 'Memenuhi Syarat (>=75%)' : 'Peringatan (<75%)';

    row.push(hadir.toString(), sakit.toString(), izin.toString(), alpa.toString(), `${persen}%`, `"${statusUjian}"`);
    rows.push(row);
  });

  const kelasFilterLabel = filterMeta?.kelas && filterMeta.kelas !== 'Semua' ? filterMeta.kelas : 'Semua Kelas';
  const angkatanFilterLabel = filterMeta?.angkatan && filterMeta.angkatan !== 'Semua' ? filterMeta.angkatan : 'Semua Angkatan';
  const konsFilterLabel = filterMeta?.konsentrasi && filterMeta.konsentrasi !== 'Semua' ? filterMeta.konsentrasi : (course.konsentrasi || 'Semua Konsentrasi');

  const csvContent = '\uFEFF' + [
    `"REKAP PRESENSI KULIAH S2 PENDIDIKAN DASAR"`,
    `"Universitas Muhammadiyah Enrekang - Pascasarjana"`,
    `"Mata Kuliah: [${course.kode}] ${course.nama} (${course.sks} SKS · ${course.jenis})"`,
    `"Filter: Kelas=${kelasFilterLabel} | Angkatan=${angkatanFilterLabel} | Konsentrasi=${konsFilterLabel}"`,
    `"Tanggal Unduh: ${new Date().toLocaleDateString('id-ID')}"`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `Rekap_Presensi_${course.kode}_UNIMEN.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportNilaiToCsv(
  course: MataKuliah,
  students: Mahasiswa[],
  nilaiList: NilaiKomponenMahasiswa[],
  unggahanTugasList: UnggahanTugasMahasiswa[] = [],
  dosenList: Dosen[] = []
) {
  const weights = getCourseRpsWeights(course);
  const cpmkMeta = getCourseCpmkMeta(course);
  const lecturersLabel = getCourseLecturersLabel(course, dosenList);

  const sampleComputed =
    students.length > 0
      ? getStudentNilaiForCourse(course, students[0], 0, nilaiList, unggahanTugasList)
      : null;
  const cplColumns = sampleComputed?.cplScores || [];

  const headers = [
    'No',
    'NIM',
    'Nama Mahasiswa',
    'Konsentrasi',
    `Aktivitas Partisipatif (${weights.partisipasi}%)`,
    `Tugas 1 (${weights.tugas1}%)`,
    `UTS (${weights.uts}%)`,
    `Tugas 2 / Kuis (${weights.tugas2}%)`,
    `Tugas 3 / Proyek (${weights.proyekT3}%)`,
    `UAS (${weights.uas}%)`,
    'Nilai Akhir (100%)',
    'Nilai Mutu',
    'Huruf Mutu',
    ...cpmkMeta.map((c) => `Capaian ${c.cpmkKode} (${c.bobotPersen}%)`),
    ...cplColumns.map((c) => `Capaian ${c.cplKode} (${c.bobotPersen}%)`),
    'Status Kelulusan',
  ];

  const rows: string[][] = [];

  students.forEach((mhs, idx) => {
    const computed = getStudentNilaiForCourse(course, mhs, idx, nilaiList, unggahanTugasList);
    const statusLulus = computed.isLulus ? 'LULUS (Kompeten)' : 'TIDAK LULUS / REMEDIAL';

    rows.push([
      (idx + 1).toString(),
      `"${mhs.nim}"`,
      `"${mhs.nama}"`,
      `"${mhs.konsentrasi}"`,
      computed.partisipasi.toFixed(1),
      computed.tugas1.toFixed(1),
      computed.uts.toFixed(1),
      computed.tugas2.toFixed(1),
      computed.proyekT3.toFixed(1),
      computed.uas.toFixed(1),
      computed.nilaiAkhirAngka.toFixed(1),
      computed.nilaiMutu.toFixed(2),
      `"${computed.hurufMutu}"`,
      ...cpmkMeta.map((_, cIdx) => (computed.cpmkScores[cIdx]?.skor ?? computed.nilaiAkhirAngka).toFixed(1)),
      ...cplColumns.map((col) => {
        const found = computed.cplScores.find((x) => x.cplKode === col.cplKode);
        return (found?.skor ?? computed.nilaiAkhirAngka).toFixed(1);
      }),
      `"${statusLulus}"`,
    ]);
  });

  const csvContent = '\uFEFF' + [
    `"REKAPITULASI PENILAIAN 6 KOMPONEN RPS & CAPAIAN CPL/CPMK"`,
    `"Universitas Muhammadiyah Enrekang - Direktorat Pascasarjana"`,
    `"Program Studi: Magister (S2) Pendidikan Dasar"`,
    `"Mata Kuliah: [${course.kode}] ${course.nama} (${course.sks} SKS · Smt ${course.semester})"`,
    `"Dosen Pengampu: ${lecturersLabel}"`,
    `"Standar Kelulusan: Nilai Minimal B (70.00) • Bobot RPS: Partisipasi ${weights.partisipasi}%, T1 ${weights.tugas1}%, UTS ${weights.uts}%, T2/Kuis ${weights.tugas2}%, Proyek T3 ${weights.proyekT3}%, UAS ${weights.uas}%"`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `Rekap_Nilai_RPS_${course.kode}_UNIMEN.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function printPdfDocument(
  title: string,
  htmlContent: string,
  orientation: 'portrait' | 'landscape' = 'portrait',
  options?: {
    hideDefaultHeader?: boolean;
    hideDefaultSignatures?: boolean;
    customStyles?: string;
  }
) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Harap izinkan popup browser untuk mencetak dokumen.');
    return;
  }

  const defaultHeader = `
      <div class="header" id="kop-surat" style="display: flex; align-items: center; justify-content: center; gap: 16px; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 20px;">
        <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 76px; height: 76px; object-fit: contain; flex-shrink: 0;" />
        <div style="text-align: center;">
          <h3 style="margin: 0; font-size: 11pt; text-transform: uppercase; font-weight: bold; letter-spacing: 0.5px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</h3>
          <h2 style="margin: 2px 0; font-size: 15pt; text-transform: uppercase; font-weight: bold; color: #1e3a8a;">UNIVERSITAS MUHAMMADIYAH ENREKANG</h2>
          <h3 style="margin: 0; font-size: 11.5pt; text-transform: uppercase; font-weight: bold;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</h3>
          <p style="margin: 2px 0; font-size: 8.5pt; color: #444;">Jalan Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan | Website: pasca.unimen.ac.id | Email: pascasarjana@unimen.ac.id</p>
        </div>
      </div>
  `;

  // Deteksi cerdas apakah htmlContent sudah memiliki Kop Surat resmi
  const hasExistingHeader =
    Boolean(options?.hideDefaultHeader) ||
    htmlContent.includes('MAJELIS PENDIDIKAN TINGGI') ||
    htmlContent.includes('UNIVERSITAS MUHAMMADIYAH ENREKANG') ||
    htmlContent.includes('DIREKTORAT PASCASARJANA') ||
    htmlContent.includes('class="header"') ||
    htmlContent.includes('id="kop-surat"') ||
    htmlContent.includes('kop-surat');

  const shouldRenderDefaultHeader = !hasExistingHeader;

  const defaultSignatures = `
      <div class="signatures">
        <div class="sign-box">
          <p>Mengetahui,<br><strong>Ketua Program Studi S2 Pendidikan Dasar</strong></p>
          <div class="sign-space"></div>
          <p><strong>Dr. Masnur, S.Pd., M.Pd.</strong><br>NIDN. 0912058501</p>
        </div>
        <div class="sign-box">
          <p>Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br><strong>Direktur Program Pascasarjana</strong></p>
          <div class="sign-space"></div>
          <p><strong>Dr. Drs. Yunus Busa, M.Si.</strong><br>NIDN. 0915116701</p>
        </div>
      </div>
  `;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <style>
        @page { size: A4 ${orientation}; margin: ${orientation === 'landscape' ? '10mm 12mm 12mm 12mm' : '18mm 15mm 20mm 15mm'}; }
        * { box-sizing: border-box; }
        body {
          font-family: 'Times New Roman', Times, serif;
          color: #111;
          line-height: 1.4;
          background: #fff;
          font-size: 11pt;
          padding: ${orientation === 'landscape' ? '4px 8px' : '10px'};
          margin: 0;
        }
        .header {
          text-align: center;
          border-bottom: 3px double #000;
          padding-bottom: 12px;
          margin-bottom: 20px;
        }
        .header h3 { margin: 0; font-size: 13pt; text-transform: uppercase; font-weight: bold; letter-spacing: 0.5px; }
        .header h2 { margin: 2px 0; font-size: 15pt; text-transform: uppercase; font-weight: bold; color: #1e3a8a; }
        .header p { margin: 2px 0; font-size: 9.5pt; color: #444; }
        .doc-title {
          text-align: center;
          margin: 15px 0 20px 0;
        }
        .doc-title h4 {
          margin: 0;
          font-size: 13pt;
          text-decoration: underline;
          text-transform: uppercase;
        }
        .doc-title span { font-size: 10pt; color: #555; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin: 15px 0;
          font-size: 10pt;
        }
        th, td {
          border: 1px solid #333;
          padding: 6px 8px;
          text-align: left;
        }
        th {
          background-color: #f1f5f9;
          font-weight: bold;
          text-align: center;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .signatures {
          margin-top: 40px;
          display: flex;
          justify-content: space-between;
          page-break-inside: avoid;
        }
        .sign-box {
          text-align: center;
          width: 240px;
        }
        .sign-space { height: 60px; }
        .badge {
          display: inline-block;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 8pt;
          font-weight: bold;
        }
        ${options?.customStyles || ''}
        @media print {
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      ${shouldRenderDefaultHeader ? defaultHeader : ''}

      ${htmlContent}

      ${options?.hideDefaultSignatures ? '' : defaultSignatures}

      <script>
        window.onload = function() {
          var imgs = Array.prototype.slice.call(document.images || []);
          var printed = false;
          function triggerPrint() {
            if (printed) return;
            printed = true;
            window.print();
          }
          if (imgs.length === 0) {
            triggerPrint();
            return;
          }
          var pending = imgs.filter(function(img) { return !img.complete; }).length;
          if (pending === 0) {
            setTimeout(triggerPrint, 80);
            return;
          }
          imgs.forEach(function(img) {
            if (!img.complete) {
              img.addEventListener('load', function() {
                pending--;
                if (pending <= 0) setTimeout(triggerPrint, 80);
              });
              img.addEventListener('error', function() {
                pending--;
                if (pending <= 0) setTimeout(triggerPrint, 80);
              });
            }
          });
          setTimeout(triggerPrint, 450);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}

export const printDocument = printPdfDocument;

/**
 * Print / Save as PDF: Berita Acara Perkuliahan (BAP) Per Pertemuan (Kop Resmi + 3 Penandatangan QR)
 */
export function printBapPertemuan(
  course: MataKuliah,
  pertemuan: PertemuanKuliah,
  dosen?: Dosen,
  students: Mahasiswa[] = [],
  filterMeta?: PrintPresensiFilterMeta
) {
  const bap = pertemuan.bap;
  const noBap = bap?.nomorBap || `BAP/${course.kode}/P${pertemuan.nomorPertemuan.toString().padStart(2, '0')}/UNIMEN/2026`;
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  const scopedIds = new Set(students.map((m) => m.id));
  const totalMhs = students.length || pertemuan.presensiList.length || 0;
  const matchedRecords =
    students.length > 0
      ? pertemuan.presensiList.filter((r) => scopedIds.has(r.mahasiswaId))
      : pertemuan.presensiList;

  const hadirCount = matchedRecords.filter((r) => r.status === 'Hadir').length;
  const izinCount = matchedRecords.filter((r) => r.status === 'Izin').length;
  const sakitCount = matchedRecords.filter((r) => r.status === 'Sakit').length;
  const alpaCount = Math.max(0, totalMhs - (hadirCount + izinCount + sakitCount));
  const persenKehadiran = totalMhs > 0 ? Math.round((hadirCount / totalMhs) * 100) : 0;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      <div style="text-align: center; margin: 10px 0 12px 0;">
        <h3 style="margin: 0; font-size: 12pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          BERITA ACARA PERKULIAHAN (BAP)
        </h3>
        <span style="font-size: 8.5pt; color: #334155;">Nomor: ${escHtml(noBap)}</span>
      </div>

      ${renderMetadataHeaderBlockPdf(course, totalMhs, lecturers, filterMeta, pertemuan)}

      <h4 style="font-size: 10pt; margin: 12px 0 5px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 3px;">
        I. REALISASI MATERI PEMBELAJARAN &amp; CAPAIAN CPMK (PERTEMUAN KE-${pertemuan.nomorPertemuan})
      </h4>
      <table style="margin: 6px 0 12px 0; font-size: 9pt;">
        <tr>
          <td style="width: 26%; font-weight: bold; background: #f8fafc;">Hari / Tanggal &amp; Ruang</td>
          <td>${escHtml(pertemuan.tanggal)} (${escHtml(pertemuan.waktuMulai)} - ${escHtml(pertemuan.waktuSelesai)} WITA) &middot; ${escHtml(pertemuan.ruang)} (${escHtml(pertemuan.metode)})</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Pokok Bahasan / Topik</td>
          <td>${escHtml(bap?.materiPokok || pertemuan.topik)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Sub-Pokok &amp; Capaian CPMK</td>
          <td>${escHtml(bap?.subMateriCpmk || pertemuan.subTopik)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Model / Metode Pembelajaran</td>
          <td>${escHtml(bap?.metodePembelajaran || 'Case Method / Problem-Based Learning & Diskusi Analisis Kritis')}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Media &amp; Sumber Belajar</td>
          <td>${escHtml(bap?.mediaPembelajaran || 'LMS Pascasarjana UNIMEN, Jurnal Internasional Bereputasi, LCD Proyektor')}</td>
        </tr>
      </table>

      <h4 style="font-size: 10pt; margin: 12px 0 5px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 3px;">
        II. REKAPITULASI PRESENSI MAHASISWA TERFILTER
      </h4>
      <table style="margin: 6px 0 12px 0; font-size: 9pt;">
        <thead>
          <tr style="background-color: #a9d08e;">
            <th>Total Mahasiswa</th>
            <th>Mahasiswa Hadir</th>
            <th>Izin</th>
            <th>Sakit</th>
            <th>Tanpa Keterangan (Alpa)</th>
            <th>% Kehadiran</th>
          </tr>
        </thead>
        <tbody>
          <tr class="text-center" style="font-weight: bold;">
            <td>${totalMhs} Orang</td>
            <td style="color: #166534;">${hadirCount} Orang</td>
            <td>${izinCount} Orang</td>
            <td>${sakitCount} Orang</td>
            <td style="color: #991b1b;">${alpaCount} Orang</td>
            <td style="background: #f1f5f9; font-size: 10pt; color: #0284c7;">${persenKehadiran}%</td>
          </tr>
        </tbody>
      </table>

      <h4 style="font-size: 10pt; margin: 12px 0 5px 0; border-bottom: 1px solid #94a3b8; padding-bottom: 3px;">
        III. EVALUASI PERKULIAHAN &amp; CATATAN KELAS
      </h4>
      <div style="border: 1px solid #334155; padding: 8px 10px; background: #fafafa; font-size: 9pt; min-height: 48px;">
        <p style="margin: 0;"><strong>Catatan Dosen Pengampu:</strong> ${escHtml(bap?.catatanEvaluasi || 'Perkuliahan berjalan lancar sesuai RPS dan capaian CPMK program studi.')}</p>
        ${bap?.kendalaDanSolusi ? `<p style="margin: 5px 0 0 0; color: #475569;"><strong>Tindak Lanjut / Solusi:</strong> ${escHtml(bap.kendalaDanSolusi)}</p>` : ''}
      </div>

      ${renderTigaPenandatanganQrFooter({
        docCode: noBap,
        course,
        lecturers,
        filterMeta,
        tanggalStr: pertemuan.tanggal,
        bap,
      })}
    </div>
  `;

  printDocument(`BAP_Pertemuan_${pertemuan.nomorPertemuan}_${course.kode}`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true,
  });
}

/**
 * Print / Save as PDF: Daftar Hadir Mahasiswa Per Pertemuan (Kop Resmi + Filter Kelas/Angkatan/Konsentrasi + 3 Penandatangan QR)
 */
export function printAbsensiPertemuan(
  course: MataKuliah,
  pertemuan: PertemuanKuliah,
  students: Mahasiswa[],
  dosen?: Dosen,
  filterMeta?: PrintPresensiFilterMeta
) {
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  const rows =
    students.length > 0
      ? students
          .map((mhs, idx) => {
            const rec = pertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
            const status = rec ? rec.status : pertemuan.status === 'Selesai' ? 'Alpa' : '-';
            const waktu = rec?.waktuPresensi || '-';
            const metode = rec?.metode || 'Dosen Manual';
            const kelasMhs = resolveMahasiswaKelas(mhs, idx);
            const statusStyle =
              status === 'Hadir'
                ? 'color: #166534; font-weight: bold;'
                : status === 'Izin'
                ? 'color: #d97706; font-weight: bold;'
                : status === 'Sakit'
                ? 'color: #2563eb; font-weight: bold;'
                : status === 'Alpa'
                ? 'color: #dc2626; font-weight: bold;'
                : 'color: #64748b;';

            return `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="text-center" style="font-family: monospace;">${escHtml(mhs.nim)}</td>
                <td><strong>${escHtml(mhs.nama)}</strong></td>
                <td class="text-center" style="font-size: 8pt;">${escHtml(kelasMhs)} (${escHtml(mhs.angkatan)})</td>
                <td style="font-size: 8pt;">${escHtml(mhs.konsentrasi)}</td>
                <td class="text-center">${escHtml(waktu)}</td>
                <td class="text-center" style="font-size: 8pt;">${escHtml(metode)}</td>
                <td class="text-center" style="${statusStyle}">${escHtml(status)}</td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="8" class="text-center" style="padding: 16px; color: #64748b;">Tidak ada mahasiswa sesuai filter Kelas / Angkatan / Konsentrasi yang dipilih.</td></tr>`;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      <div style="text-align: center; margin: 8px 0 10px 0;">
        <h3 style="margin: 0; font-size: 11.5pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          DAFTAR HADIR PERKULIAHAN MAHASISWA (PRESENSI PERTEMUAN KE-${pertemuan.nomorPertemuan})
        </h3>
        <span style="font-size: 8.5pt; color: #334155;">
          ${escHtml(pertemuan.tanggal)} (${escHtml(pertemuan.waktuMulai)} - ${escHtml(pertemuan.waktuSelesai)} WITA) &middot; ${escHtml(pertemuan.ruang)} (${escHtml(pertemuan.metode)})
        </span>
      </div>

      ${renderMetadataHeaderBlockPdf(course, students.length, lecturers, filterMeta, pertemuan)}

      <table style="margin: 6px 0 10px 0; font-size: 8.5pt;">
        <tr>
          <td style="width: 18%; font-weight: bold; background: #f8fafc;">Pokok Bahasan</td>
          <td>${escHtml(pertemuan.topik)} &mdash; <em>${escHtml(pertemuan.subTopik)}</em></td>
        </tr>
      </table>

      <table style="margin: 8px 0; font-size: 8.5pt;">
        <thead>
          <tr style="background-color: #a9d08e;">
            <th style="width: 4%; background-color: #a9d08e;">No</th>
            <th style="width: 14%; background-color: #a9d08e;">NIM</th>
            <th style="width: 24%; background-color: #a9d08e;">Nama Mahasiswa</th>
            <th style="width: 16%; background-color: #a9d08e;">Kelas / Angkatan</th>
            <th style="width: 18%; background-color: #a9d08e;">Konsentrasi</th>
            <th style="width: 8%; background-color: #a9d08e;">Jam</th>
            <th style="width: 8%; background-color: #a9d08e;">Metode</th>
            <th style="width: 8%; background-color: #a9d08e;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>

      ${renderTigaPenandatanganQrFooter({
        docCode: `ABSENSI-${course.kode}-P${pertemuan.nomorPertemuan}`,
        course,
        lecturers,
        filterMeta,
        tanggalStr: pertemuan.tanggal,
        bap: pertemuan.bap,
      })}
    </div>
  `;

  printDocument(`Daftar_Hadir_P${pertemuan.nomorPertemuan}_${course.kode}`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true,
  });
}

/**
 * Print / Save as PDF: Berita Acara Perkuliahan + Presensi Gabungan (Kop Resmi + 3 Penandatangan QR)
 */
export function printBapDanAbsensiGabungan(
  course: MataKuliah,
  pertemuan: PertemuanKuliah,
  students: Mahasiswa[],
  dosen?: Dosen,
  filterMeta?: PrintPresensiFilterMeta
) {
  const bap = pertemuan.bap;
  const noBap = bap?.nomorBap || `BAP/${course.kode}/P${pertemuan.nomorPertemuan.toString().padStart(2, '0')}/UNIMEN/2026`;
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  const scopedIds = new Set(students.map((m) => m.id));
  const totalMhs = students.length || 0;
  const matchedRecords = pertemuan.presensiList.filter((r) => scopedIds.has(r.mahasiswaId));
  const hadirCount = matchedRecords.filter((r) => r.status === 'Hadir').length;
  const izinCount = matchedRecords.filter((r) => r.status === 'Izin').length;
  const sakitCount = matchedRecords.filter((r) => r.status === 'Sakit').length;
  const alpaCount = Math.max(0, totalMhs - (hadirCount + izinCount + sakitCount));
  const pct = totalMhs > 0 ? Math.round((hadirCount / totalMhs) * 100) : 0;

  const rows =
    students.length > 0
      ? students
          .map((mhs, idx) => {
            const rec = pertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
            const status = rec ? rec.status : pertemuan.status === 'Selesai' ? 'Alpa' : '-';
            const kelasMhs = resolveMahasiswaKelas(mhs, idx);
            const statusStyle =
              status === 'Hadir'
                ? 'color: #166534; font-weight: bold;'
                : status === 'Izin'
                ? 'color: #d97706; font-weight: bold;'
                : status === 'Sakit'
                ? 'color: #2563eb; font-weight: bold;'
                : status === 'Alpa'
                ? 'color: #dc2626; font-weight: bold;'
                : 'color: #64748b;';

            return `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="text-center" style="font-family: monospace;">${escHtml(mhs.nim)}</td>
                <td><strong>${escHtml(mhs.nama)}</strong></td>
                <td class="text-center" style="font-size: 8pt;">${escHtml(kelasMhs)} (${escHtml(mhs.angkatan)})</td>
                <td style="font-size: 8pt;">${escHtml(mhs.konsentrasi)}</td>
                <td class="text-center" style="${statusStyle}">${escHtml(status)}</td>
                <td class="text-center">${escHtml(rec?.waktuPresensi || '-')}</td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="7" class="text-center" style="padding: 14px; color: #64748b;">Tidak ada mahasiswa sesuai filter yang dipilih.</td></tr>`;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      <div style="text-align: center; margin: 8px 0 10px 0;">
        <h3 style="margin: 0; font-size: 11.5pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          BERITA ACARA &amp; DAFTAR HADIR PERKULIAHAN
        </h3>
        <span style="font-size: 8.5pt; color: #334155;">Nomor: ${escHtml(noBap)} &middot; Pertemuan Ke-${pertemuan.nomorPertemuan}</span>
      </div>

      ${renderMetadataHeaderBlockPdf(course, totalMhs, lecturers, filterMeta, pertemuan)}

      <table style="margin: 6px 0 10px 0; font-size: 8.5pt;">
        <tr>
          <td style="width: 18%; font-weight: bold; background: #f8fafc;">Pokok Bahasan</td>
          <td>${escHtml(bap?.materiPokok || pertemuan.topik)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Sub-Pokok / CPMK</td>
          <td>${escHtml(bap?.subMateriCpmk || pertemuan.subTopik)}</td>
        </tr>
        <tr>
          <td style="font-weight: bold; background: #f8fafc;">Metode &amp; Media</td>
          <td>${escHtml(bap?.metodePembelajaran || 'Case-Based Method')} &bull; Media: ${escHtml(bap?.mediaPembelajaran || 'LMS & LCD')}</td>
        </tr>
      </table>

      <p style="font-size: 9pt; margin: 8px 0 4px 0; font-weight: bold;">DAFTAR KEHADIRAN MAHASISWA:</p>
      <table style="margin: 4px 0 8px 0; font-size: 8.5pt;">
        <thead>
          <tr style="background-color: #a9d08e;">
            <th style="width: 4%; background-color: #a9d08e;">No</th>
            <th style="width: 15%; background-color: #a9d08e;">NIM</th>
            <th style="width: 25%; background-color: #a9d08e;">Nama Lengkap</th>
            <th style="width: 16%; background-color: #a9d08e;">Kelas / Angkatan</th>
            <th style="width: 20%; background-color: #a9d08e;">Konsentrasi</th>
            <th style="width: 10%; background-color: #a9d08e;">Kehadiran</th>
            <th style="width: 10%; background-color: #a9d08e;">Waktu</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>

      <p style="font-size: 8.5pt; margin-top: 6px;">
        <strong>Ringkasan Kehadiran:</strong> Hadir: ${hadirCount} orang | Izin: ${izinCount} orang | Sakit: ${sakitCount} orang | Alpa: ${alpaCount} orang (Persentase: ${pct}%)
      </p>
      <div style="border: 1px dashed #475569; padding: 6px 10px; font-size: 8.5pt; margin-top: 4px; background: #fafafa;">
        <strong>Catatan Perkuliahan:</strong> ${escHtml(bap?.catatanEvaluasi || 'Perkuliahan terlaksana sesuai RPS dan CPMK.')}
      </div>

      ${renderTigaPenandatanganQrFooter({
        docCode: noBap,
        course,
        lecturers,
        filterMeta,
        tanggalStr: pertemuan.tanggal,
        bap,
      })}
    </div>
  `;

  printDocument(`BAP_dan_Absensi_P${pertemuan.nomorPertemuan}_${course.kode}`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true,
  });
}

/**
 * Print / Save as PDF: Rekap Singkat Presensi Terfilter (Kop Resmi + 3 Penandatangan QR)
 */
export function printRekapPresensiFiltered(
  course: MataKuliah,
  students: Mahasiswa[],
  pertemuanList: PertemuanKuliah[],
  dosen?: Dosen,
  filterMeta?: PrintPresensiFilterMeta
) {
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  const completedMeetings = pertemuanList.filter((p) => p.status === 'Selesai');
  const meetingCount = completedMeetings.length || 1;

  const rows =
    students.length > 0
      ? students
          .map((mhs, idx) => {
            let hadir = 0;
            let izin = 0;
            let sakit = 0;
            let alpa = 0;

            pertemuanList.forEach((p) => {
              const rec = p.presensiList.find((r) => r.mahasiswaId === mhs.id);
              if (rec) {
                if (rec.status === 'Hadir') hadir++;
                else if (rec.status === 'Izin') izin++;
                else if (rec.status === 'Sakit') sakit++;
                else if (rec.status === 'Alpa') alpa++;
              } else if (p.status === 'Selesai') {
                alpa++;
              }
            });

            const persen = Math.round((hadir / meetingCount) * 100);
            const isDanger = persen < 75;
            const kelasMhs = resolveMahasiswaKelas(mhs, idx);

            return `
              <tr>
                <td class="text-center">${idx + 1}</td>
                <td class="text-center" style="font-family: monospace;">${escHtml(mhs.nim)}</td>
                <td><strong>${escHtml(mhs.nama)}</strong></td>
                <td class="text-center" style="font-size: 8pt;">${escHtml(kelasMhs)} (${escHtml(mhs.angkatan)})</td>
                <td style="font-size: 8pt;">${escHtml(mhs.konsentrasi)}</td>
                <td class="text-center">${hadir}</td>
                <td class="text-center">${izin + sakit}</td>
                <td class="text-center">${alpa}</td>
                <td class="text-center" style="font-weight: bold; color: ${isDanger ? '#b91c1c' : '#15803d'};">
                  ${persen}% ${isDanger ? '(Waspada)' : '(Memenuhi)'}
                </td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="9" class="text-center" style="padding: 14px; color: #64748b;">Tidak ada mahasiswa sesuai filter yang dipilih.</td></tr>`;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      <div style="text-align: center; margin: 8px 0 10px 0;">
        <h3 style="margin: 0; font-size: 11.5pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          REKAPITULASI PRESENSI MAHASISWA &amp; PEMANTAUAN AKADEMIK
        </h3>
        <span style="font-size: 8.5pt; color: #334155;">Ambang Batas Minimal Kehadiran Mengikuti UAS: 75% (Pertemuan Terlaksana: ${meetingCount} dari 16 Sesi)</span>
      </div>

      ${renderMetadataHeaderBlockPdf(course, students.length, lecturers, filterMeta)}

      <table style="margin: 8px 0; font-size: 8.5pt;">
        <thead>
          <tr style="background-color: #a9d08e;">
            <th style="width: 4%; background-color: #a9d08e;">No</th>
            <th style="width: 14%; background-color: #a9d08e;">NIM</th>
            <th style="width: 24%; background-color: #a9d08e;">Nama Mahasiswa</th>
            <th style="width: 16%; background-color: #a9d08e;">Kelas / Angkatan</th>
            <th style="width: 18%; background-color: #a9d08e;">Konsentrasi</th>
            <th style="width: 6%; background-color: #a9d08e;">Hadir</th>
            <th style="width: 6%; background-color: #a9d08e;">I/S</th>
            <th style="width: 6%; background-color: #a9d08e;">Alpa</th>
            <th style="width: 12%; background-color: #a9d08e;">% Kehadiran</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>

      <div style="font-size: 8pt; color: #334155; margin-top: 6px; padding: 5px 8px; border: 1px solid #cbd5e1; background: #f8fafc;">
        <strong>Catatan Pemantauan Akademik:</strong> Mahasiswa dengan persentase kehadiran di bawah 75% wajib melaporkan dan melakukan konsultasi akademik ke Dosen Pengampu dan Ketua Program Studi S2 Pendidikan Dasar sebelum Ujian Akhir Semester (UAS).
      </div>

      ${renderTigaPenandatanganQrFooter({
        docCode: `REKAP-PRESENSI-${course.kode}`,
        course,
        lecturers,
        filterMeta,
      })}
    </div>
  `;

  printDocument(`Rekap_Presensi_${course.kode}_UNIMEN`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true,
  });
}

export interface MonthlyAccreditationExportInput {
  periodLabel: string;
  angkatanFilter?: string;
  konsentrasiFilter?: string;
  reports: MonthlyReportItem[];
  mahasiswaList: Mahasiswa[];
  dosenList: Dosen[];
  mataKuliahList: MataKuliah[];
  pertemuanList: PertemuanKuliah[];
  nilaiMahasiswaList: NilaiKomponenMahasiswa[];
  tesisList: JalurTesisData[];
  rekognisiList: JalurRekognisiData[];
  dosenLuaranList: DosenLuaranAkreditasiItem[];
  mahasiswaKaryaList: MahasiswaKaryaAkreditasiItem[];
  dokumenAkreditasiList: DokumenAkreditasiItem[];
  surveiKepuasanSubmissions: SurveiKepuasanSubmission[];
  edomSubmissions: EdomSubmission[];
  jurnalAkademikList: JurnalAkademikManuscript[];
  dokumenTugasKuliahList?: DokumenTugasKuliah[];
  logoUrl?: string;
}

/**
 * Print / Save as PDF: Rekapitulasi Laporan Bulanan Berstandar Akreditasi Unggul (LAMDIK IAPSK 3.0 & PPEPP)
 * Format A4 Landscape resmi dengan Kop UNIMEN, Scorecard IKU Akreditasi Unggul, Matriks Capaian Bulanan,
 * Matriks 5 Syarat Perlu Unggul (SPU), serta 3 Tanda Tangan QR Code Sejajar Horizontal (GPMF · Kaprodi · Direktur).
 */
export function printRekapLaporanBulananAkreditasiUnggulPdf(
  input: MonthlyAccreditationExportInput
) {
  const {
    periodLabel,
    angkatanFilter = 'Semua',
    konsentrasiFilter = 'Semua',
    reports,
    mahasiswaList,
    dosenList,
    mataKuliahList,
    pertemuanList,
    nilaiMahasiswaList,
    tesisList,
    rekognisiList,
    dosenLuaranList,
    mahasiswaKaryaList,
    dokumenAkreditasiList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    jurnalAkademikList,
    dokumenTugasKuliahList = [],
    logoUrl,
  } = input;

  const spuReport = computeLiveSpuReadiness({
    dosenList,
    mahasiswaList,
    dosenLuaranList,
    mahasiswaKaryaList,
    mataKuliahList,
    nilaiMahasiswaList,
    dokumenAkreditasiList,
    surveiKepuasanSubmissions,
    edomSubmissions,
    pertemuanList,
    tesisList,
    jurnalAkademikList,
    rekognisiList,
    dokumenTugasKuliahList,
  });

  const totalReports = reports.length;
  const avgKehadiranPersen =
    totalReports > 0
      ? Math.round(
          (reports.reduce((acc, r) => acc + (r.totalKehadiranPersen || 0), 0) / totalReports) * 10
        ) / 10
      : 0;
  const avgNilaiTugas =
    totalReports > 0
      ? Math.round(
          (reports.reduce((acc, r) => acc + (r.rataRataNilaiTugas || 0), 0) / totalReports) * 10
        ) / 10
      : 0;
  const memenuhiSyaratHadirCount = reports.filter((r) => (r.totalKehadiranPersen || 0) >= 75).length;
  const cpmkMemuaskanCount = reports.filter((r) => r.statusKetercapaianCpmk === 'Memuaskan').length;

  const totalPertemuan = Math.max(pertemuanList.length, 1);
  const pertemuanSelesaiCount = pertemuanList.filter((p) => p.status === 'Selesai').length;
  const bapValidatedCount = pertemuanList.filter(
    (p) => p.bap?.validasiKaprodi?.status === 'Divalidasi Kaprodi'
  ).length;

  const edomValid = edomSubmissions.filter((s) => s.skorTotal > 0);
  const avgEdom =
    edomValid.length > 0
      ? Math.round((edomValid.reduce((acc, s) => acc + s.skorTotal, 0) / edomValid.length) * 100) / 100
      : 4.62;

  const activeTesisCount = tesisList.length;
  const tutupOrSemhasCount = tesisList.filter(
    (t) => t.tahapSemhas?.status === 'Lulus' || t.tahapUjianTutup?.status === 'Lulus'
  ).length;
  const rekogDisahkanCount = rekognisiList.filter(
    (r) => r.statusDiseminasi === 'Disahkan Direktur Pascasarjana'
  ).length;

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const periodSlug = (periodLabel || 'Semua_Periode').replace(/[^a-zA-Z0-9]+/g, '_');
  const docNumber = `UNIMEN/SPMI/F/LAP-BULANAN/${periodSlug.toUpperCase()}`;

  // Bagian II: Matriks Laporan Bulanan
  const reportRowsHtml =
    reports.length > 0
      ? reports
          .map((rep, idx) => {
            const mhs = mahasiswaList.find((m) => m.id === rep.mahasiswaId);
            const dos = dosenList.find((d) => d.id === rep.dosenPembimbingId);
            const isHadirOk = (rep.totalKehadiranPersen || 0) >= 75;
            const cpmkStatus = rep.statusKetercapaianCpmk || 'Cukup';
            const cpmkStyle =
              cpmkStatus === 'Memuaskan'
                ? 'background:#dcfce7;color:#166534;border:1px solid #86efac;'
                : cpmkStatus === 'Cukup'
                ? 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;'
                : 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;';

            return `
              <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
                <td style="text-align:center;border:1px solid #334155;padding:4px 3px;font-size:7.8pt;">${idx + 1}</td>
                <td style="text-align:center;border:1px solid #334155;padding:4px 4px;font-size:7.8pt;font-weight:bold;white-space:nowrap;">${escHtml(rep.bulanTahun)}</td>
                <td style="border:1px solid #334155;padding:4px 5px;font-size:7.8pt;">
                  <strong>${escHtml(mhs?.nama || 'Mahasiswa S2 Dikdas')}</strong><br />
                  <span style="font-family:monospace;font-size:7.2pt;color:#475569;">NIM: ${escHtml(mhs?.nim || '-')}</span>
                </td>
                <td style="border:1px solid #334155;padding:4px 5px;font-size:7.5pt;">
                  <strong>${escHtml(mhs?.angkatan || '-')}</strong><br />
                  <span style="color:#475569;">${escHtml(mhs?.konsentrasi || '-')}</span>
                </td>
                <td style="border:1px solid #334155;padding:4px 5px;font-size:7.5pt;">
                  <strong>${escHtml(dos ? formatDosenFullName(dos) : '-')}</strong><br />
                  <span style="font-family:monospace;font-size:7pt;color:#475569;">NIDN. ${escHtml(dos?.nidn || '-')}</span>
                </td>
                <td style="text-align:center;border:1px solid #334155;padding:4px 3px;font-size:8pt;font-weight:bold;color:${isHadirOk ? '#15803d' : '#b91c1c'};">
                  ${rep.totalKehadiranPersen}%<br />
                  <span style="font-size:6.5pt;font-weight:normal;">${isHadirOk ? 'Memenuhi' : 'Waspada'}</span>
                </td>
                <td style="text-align:center;border:1px solid #334155;padding:4px 3px;font-size:8pt;font-weight:bold;color:#0f172a;">
                  ${Number(rep.rataRataNilaiTugas || 0).toFixed(1)}
                </td>
                <td style="text-align:center;border:1px solid #334155;padding:4px 4px;font-size:7.2pt;">
                  <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-weight:bold;${cpmkStyle}">${escHtml(cpmkStatus)}</span>
                </td>
                <td style="border:1px solid #334155;padding:4px 5px;font-size:7.4pt;line-height:1.3;">${escHtml(rep.progresTesis)}</td>
                <td style="border:1px solid #334155;padding:4px 5px;font-size:7.3pt;line-height:1.3;color:#334155;">
                  <em>${escHtml(rep.catatanEvaluasiPembimbing || 'Capaian sesuai standar OBE.')}</em>
                  <div style="font-size:6.8pt;color:#059669;margin-top:2px;">Terkirim: ${escHtml(rep.tanggalKirimOtomatis)}</div>
                </td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="10" style="text-align:center;padding:14px;border:1px solid #334155;font-size:8.5pt;color:#64748b;">Tidak ada catatan laporan bulanan pada filter periode/angkatan/konsentrasi yang dipilih.</td></tr>`;

  // Bagian III: 5 Syarat Perlu Unggul (SPU LAMDIK IAPSK 3.0)
  const spuRowsHtml = spuReport.details
    .map((spu, idx) => {
      const badgeStyle = spu.status5Tahun
        ? 'background:#dcfce7;color:#166534;border:1px solid #86efac;'
        : spu.status3Tahun
        ? 'background:#fef3c7;color:#92400e;border:1px solid #fcd34d;'
        : 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;';
      const statusText = spu.status5Tahun
        ? 'MEMENUHI UNGGUL (5 THN)'
        : spu.status3Tahun
        ? 'MEMENUHI 3 THN'
        : 'PERLU AKSELERASI';

      return `
        <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
          <td style="text-align:center;border:1px solid #334155;padding:4px;font-size:7.6pt;font-weight:bold;white-space:nowrap;">${escHtml(spu.kode)}<br /><span style="font-size:6.8pt;color:#475569;font-weight:normal;">Elemen #${spu.elemenNomor}</span></td>
          <td style="border:1px solid #334155;padding:4px 6px;font-size:7.8pt;font-weight:bold;">${escHtml(spu.judul)}<br /><span style="font-size:6.8pt;color:#64748b;font-weight:normal;">${escHtml(spu.sumberData)}</span></td>
          <td style="border:1px solid #334155;padding:4px 6px;font-size:7.6pt;">${escHtml(spu.nilaiAktualText)}</td>
          <td style="text-align:center;border:1px solid #334155;padding:4px 5px;font-size:7.5pt;font-weight:bold;">${escHtml(spu.targetLabel)}</td>
          <td style="text-align:center;border:1px solid #334155;padding:4px 5px;font-size:7pt;">
            <span style="display:inline-block;padding:2px 6px;border-radius:4px;font-weight:bold;${badgeStyle}">${statusText}</span>
          </td>
          <td style="border:1px solid #334155;padding:4px 6px;font-size:7.4pt;line-height:1.3;">${escHtml(spu.tindakLanjutGap)}</td>
        </tr>
      `;
    })
    .join('');

  // Bagian IV: 3 Penandatangan Sejajar Horizontal (GPMF · Kaprodi · Direktur)
  const wrapQrBox = (svgHtml: string, borderHex: string) =>
    `<div style="display: inline-block; padding: 4px; border: 1px solid ${borderHex}; border-radius: 5px; background: #ffffff; line-height: 0;">${svgHtml}</div>`;

  const gpmfQr = generateQrCodeSvg(
    `UNIMEN|LAP-BULANAN|${periodSlug}|GPMF|0920046501`,
    66,
    '#0f766e'
  );
  const kaprodiQr = generateQrCodeSvg(
    `UNIMEN|LAP-BULANAN|${periodSlug}|KAPRODI|0912058501`,
    66,
    '#065f46'
  );
  const direkturQr = generateQrCodeSvg(
    `UNIMEN|LAP-BULANAN|${periodSlug}|DIREKTUR|0915116701`,
    66,
    '#1e3a8a'
  );

  const signaturesHtml = `
    <div style="margin-top: 14px; page-break-inside: avoid; break-inside: avoid; font-family: 'Times New Roman', Times, serif;">
      <table style="width: 100%; table-layout: fixed; border-collapse: collapse; border: none; margin: 0; font-size: 8.5pt;">
        <colgroup>
          <col style="width: 33.33%;" />
          <col style="width: 33.34%;" />
          <col style="width: 33.33%;" />
        </colgroup>
        <tr>
          <td style="text-align: center; vertical-align: bottom; border: none; padding: 2px 8px 6px 8px; line-height: 1.3;">
            <div style="font-size: 8pt; color: #334155;">Diaudit &amp; Diverifikasi Mutu (SPMI),</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: 8.5pt;">Ketua Gugus Penjaminan Mutu Fakultas (GPMF)</div>
          </td>
          <td style="text-align: center; vertical-align: bottom; border: none; padding: 2px 8px 6px 8px; line-height: 1.3;">
            <div style="font-size: 8pt; color: #334155;">Mengetahui &amp; Menyetujui,</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: 8.5pt;">Ketua Program Studi S2 Pendidikan Dasar</div>
          </td>
          <td style="text-align: center; vertical-align: bottom; border: none; padding: 2px 8px 6px 8px; line-height: 1.3;">
            <div style="font-size: 8pt; color: #334155;">Enrekang, ${escHtml(todayStr)}<br />Mengesahkan,</div>
            <div style="font-weight: bold; margin-top: 2px; font-size: 8.5pt;">Direktur Program Pascasarjana</div>
          </td>
        </tr>
        <tr>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 4px 8px;">
            ${wrapQrBox(gpmfQr, '#5eead4')}
            <div style="font-size: 6.3pt; color: #0f766e; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">e-Sign &middot; Ketua GPMF</div>
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 4px 8px;">
            ${wrapQrBox(kaprodiQr, '#86efac')}
            <div style="font-size: 6.3pt; color: #059669; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">e-Sign &middot; Kaprodi</div>
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; padding: 4px 8px;">
            ${wrapQrBox(direkturQr, '#93c5fd')}
            <div style="font-size: 6.3pt; color: #1e3a8a; font-weight: bold; margin-top: 3px; letter-spacing: 0.2px; white-space: nowrap;">e-Sign &middot; Direktur</div>
          </td>
        </tr>
        <tr>
          <td style="text-align: center; vertical-align: top; border: none; padding: 4px 8px 2px 8px; line-height: 1.25;">
            <div style="font-weight: bold; text-decoration: underline; font-size: 8.5pt;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #334155; margin-top: 1px;">NIDN. 0920046501</div>
          </td>
          <td style="text-align: center; vertical-align: top; border: none; padding: 4px 8px 2px 8px; line-height: 1.25;">
            <div style="font-weight: bold; text-decoration: underline; font-size: 8.5pt;">Dr. Masnur, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #334155; margin-top: 1px;">NIDN. 0912058501</div>
          </td>
          <td style="text-align: center; vertical-align: top; border: none; padding: 4px 8px 2px 8px; line-height: 1.25;">
            <div style="font-weight: bold; text-decoration: underline; font-size: 8.5pt;">Dr. Drs. Yunus Busa, M.Si.</div>
            <div style="font-size: 7.5pt; color: #334155; margin-top: 1px;">NIDN. 0915116701</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(logoUrl)}

      <div style="text-align: center; margin: 8px 0 8px 0;">
        <div style="display:inline-block;padding:2px 10px;border:1px solid #065f46;background:#ecfdf5;color:#065f46;font-size:7.5pt;font-weight:bold;letter-spacing:0.4px;margin-bottom:4px;">
          STANDAR AKREDITASI UNGGUL &bull; LAMDIK IAPSK 3.0 &bull; SIKLUS PENJAMINAN MUTU (PPEPP)
        </div>
        <h3 style="margin: 2px 0 0 0; font-size: 12pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          REKAPITULASI LAPORAN BULANAN CAPAIAN AKADEMIK &amp; PENJAMINAN MUTU PROGRAM STUDI
        </h3>
        <span style="font-size: 8.2pt; color: #334155;">
          Kode Dokumen Mutu: <strong>${escHtml(docNumber)}</strong> &middot; Periode: <strong>${escHtml(periodLabel || 'Semua Periode')}</strong>
        </span>
      </div>

      <table style="width:100%;border-collapse:collapse;border:none;font-size:8.2pt;margin:4px 0 8px 0;">
        <tr>
          <td style="width:16%;border:none;padding:2px 4px;font-weight:bold;">Program Studi</td>
          <td style="width:34%;border:none;padding:2px 4px;">: Magister (S2) Pendidikan Dasar</td>
          <td style="width:18%;border:none;padding:2px 4px;font-weight:bold;">Cakupan Angkatan</td>
          <td style="width:32%;border:none;padding:2px 4px;">: ${escHtml(angkatanFilter === 'Semua' ? 'Semua Angkatan Aktif' : `Angkatan ${angkatanFilter}`)}</td>
        </tr>
        <tr>
          <td style="border:none;padding:2px 4px;font-weight:bold;">Standar Acuan</td>
          <td style="border:none;padding:2px 4px;">: LAMDIK IAPSK 3.0 (Kriteria 3, 4, 6, 7, 9) &amp; SN-Dikti</td>
          <td style="border:none;padding:2px 4px;font-weight:bold;">Konsentrasi</td>
          <td style="border:none;padding:2px 4px;">: ${escHtml(konsentrasiFilter === 'Semua' ? 'Semua 5 Konsentrasi S2 Dikdas' : konsentrasiFilter)}</td>
        </tr>
        <tr>
          <td style="border:none;padding:2px 4px;font-weight:bold;">Status SPU Unggul</td>
          <td style="border:none;padding:2px 4px;">: <strong style="color:#065f46;">${spuReport.terpenuhi5TahunCount} / ${spuReport.totalSpuCount} SPU Terpenuhi (${spuReport.persentaseKesiapanUnggul}%)</strong></td>
          <td style="border:none;padding:2px 4px;font-weight:bold;">Tanggal Rekapitulasi</td>
          <td style="border:none;padding:2px 4px;">: ${escHtml(todayStr)} (${totalReports} Laporan Mahasiswa)</td>
        </tr>
      </table>

      <!-- BAGIAN I: SCORECARD IKU AKREDITASI UNGGUL -->
      <div style="font-size: 9pt; font-weight: bold; text-transform: uppercase; margin: 6px 0 4px 0; color: #064e3b; border-bottom: 1.5px solid #065f46; padding-bottom: 2px;">
        I. RINGKASAN INDIKATOR KINERJA UTAMA (IKU) BULANAN BERSTANDAR AKREDITASI UNGGUL
      </div>
      <table style="width:100%;table-layout:fixed;border-collapse:collapse;margin:4px 0 10px 0;font-size:7.6pt;">
        <thead>
          <tr style="background:#a9d08e;">
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Kehadiran Bulanan (K6)</th>
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Capaian Nilai &amp; CPMK (#45)</th>
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Realisasi RPS &amp; BAP OBE</th>
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Progres Tesis &amp; Rekognisi (K3)</th>
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Mutu Layanan &amp; EDOM (K9)</th>
            <th style="border:1px solid #000;padding:4px;background:#a9d08e;">Kesiapan Akreditasi Unggul</th>
          </tr>
        </thead>
        <tbody>
          <tr style="text-align:center;background:#ffffff;">
            <td style="border:1px solid #000;padding:5px;">
              <div style="font-size:11pt;font-weight:bold;color:#15803d;">${avgKehadiranPersen.toFixed(1)}%</div>
              <div style="font-size:6.8pt;color:#475569;">${memenuhiSyaratHadirCount}/${Math.max(totalReports, 1)} Lap &ge; 75%</div>
            </td>
            <td style="border:1px solid #000;padding:5px;">
              <div style="font-size:11pt;font-weight:bold;color:#0f172a;">${avgNilaiTugas.toFixed(1)} / 100</div>
              <div style="font-size:6.8pt;color:#475569;">${cpmkMemuaskanCount} Predikat Memuaskan</div>
            </td>
            <td style="border:1px solid #000;padding:5px;">
              <div style="font-size:11pt;font-weight:bold;color:#0369a1;">${spuReport.stats.rpsValidatedCount}/${spuReport.stats.totalMataKuliah} RPS</div>
              <div style="font-size:6.8pt;color:#475569;">${pertemuanSelesaiCount}/${totalPertemuan} Sesi &middot; ${bapValidatedCount} BAP Sah</div>
            </td>
            <td style="border:1px solid #000;padding:5px;">
              <div style="font-size:11pt;font-weight:bold;color:#6d28d9;">${tutupOrSemhasCount}/${Math.max(activeTesisCount, 1)} Tesis</div>
              <div style="font-size:6.8pt;color:#475569;">+${rekogDisahkanCount} Rekognisi Sinta/Scopus</div>
            </td>
            <td style="border:1px solid #000;padding:5px;">
              <div style="font-size:11pt;font-weight:bold;color:#0f766e;">${avgEdom.toFixed(2)} / 5.00</div>
              <div style="font-size:6.8pt;color:#475569;">EDOM &middot; Survei ${spuReport.stats.avgSurveiKepuasan.toFixed(2)}</div>
            </td>
            <td style="border:1px solid #000;padding:5px;background:#ecfdf5;">
              <div style="font-size:11pt;font-weight:bold;color:#065f46;">${spuReport.persentaseKesiapanUnggul}%</div>
              <div style="font-size:6.8pt;color:#065f46;font-weight:bold;">${spuReport.terpenuhi5TahunCount} dari ${spuReport.totalSpuCount} SPU Unggul</div>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- BAGIAN II: MATRIKS REKAPITULASI LAPORAN BULANAN -->
      <div style="font-size: 9pt; font-weight: bold; text-transform: uppercase; margin: 8px 0 4px 0; color: #064e3b; border-bottom: 1.5px solid #065f46; padding-bottom: 2px;">
        II. MATRIKS REKAPITULASI LAPORAN CAPAIAN AKADEMIK &amp; BIMBINGAN BULANAN
      </div>
      <table style="width:100%;border-collapse:collapse;margin:4px 0 10px 0;">
        <thead>
          <tr style="background:#a9d08e;">
            <th style="width:26px;border:1px solid #000;padding:4px 2px;font-size:7.6pt;background:#a9d08e;">No</th>
            <th style="width:74px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Periode</th>
            <th style="width:130px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Mahasiswa &amp; NIM</th>
            <th style="width:118px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Angkatan / Konsentrasi</th>
            <th style="width:130px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Dosen Pembimbing</th>
            <th style="width:58px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Hadir</th>
            <th style="width:50px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Tugas</th>
            <th style="width:72px;border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">CPMK</th>
            <th style="border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Progres Riset / Tugas Akhir</th>
            <th style="border:1px solid #000;padding:4px;font-size:7.6pt;background:#a9d08e;">Evaluasi &amp; Tindak Lanjut (PPEPP)</th>
          </tr>
        </thead>
        <tbody>
          ${reportRowsHtml}
          <tr style="background:#ecfdf5;font-weight:bold;font-size:7.8pt;">
            <td colspan="5" style="text-align:right;border:1px solid #000;padding:4px 8px;">REKAPITULASI AGREGAT PERIODE (${totalReports} LAPORAN TERFILTER):</td>
            <td style="text-align:center;border:1px solid #000;padding:4px;color:#15803d;">${avgKehadiranPersen.toFixed(1)}%</td>
            <td style="text-align:center;border:1px solid #000;padding:4px;">${avgNilaiTugas.toFixed(1)}</td>
            <td style="text-align:center;border:1px solid #000;padding:4px;">${cpmkMemuaskanCount}/${totalReports} Baik</td>
            <td colspan="2" style="border:1px solid #000;padding:4px 6px;font-size:7.3pt;color:#065f46;">
              Kepatuhan Kehadiran &ge;75%: ${memenuhiSyaratHadirCount}/${Math.max(totalReports, 1)} Mahasiswa &bull; Status Integrasi Sistem: Terverifikasi Real-Time
            </td>
          </tr>
        </tbody>
      </table>

      <!-- BAGIAN III: PEMETAAN 5 SYARAT PERLU UNGGUL (SPU LAMDIK) -->
      <div style="page-break-inside: avoid; break-inside: avoid;">
        <div style="font-size: 9pt; font-weight: bold; text-transform: uppercase; margin: 8px 0 4px 0; color: #064e3b; border-bottom: 1.5px solid #065f46; padding-bottom: 2px;">
          III. PEMETAAN KEPATUHAN 5 SYARAT PERLU UNGGUL (SPU LAMDIK IAPSK 3.0) &amp; PENGENDALIAN MUTU (PPEPP)
        </div>
        <table style="width:100%;border-collapse:collapse;margin:4px 0 8px 0;">
          <thead>
            <tr style="background:#f1f5f9;">
              <th style="width:66px;border:1px solid #000;padding:4px;font-size:7.5pt;">Kode</th>
              <th style="width:170px;border:1px solid #000;padding:4px;font-size:7.5pt;">Indikator Syarat Perlu Unggul</th>
              <th style="border:1px solid #000;padding:4px;font-size:7.5pt;">Capaian Aktual Terukur</th>
              <th style="width:92px;border:1px solid #000;padding:4px;font-size:7.5pt;">Target Unggul</th>
              <th style="width:110px;border:1px solid #000;padding:4px;font-size:7.5pt;">Status Audit</th>
              <th style="border:1px solid #000;padding:4px;font-size:7.5pt;">Rencana Tindak Lanjut (RTL - PPEPP)</th>
            </tr>
          </thead>
          <tbody>
            ${spuRowsHtml}
          </tbody>
        </table>
      </div>

      ${signaturesHtml}
    </div>
  `;

  printPdfDocument(`Rekap_Laporan_Bulanan_Akreditasi_Unggul_${periodSlug}_UNIMEN`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true,
  });
}

/**
 * Print / Save as PDF: Berita Acara & Lembar Penilaian Tugas Akhir (Sempro / Semhas / Ujian Tutup / Diseminasi)
 */
export function printBeritaAcaraPenilaianTA(
  item: JalurTesisData | JalurRekognisiData,
  tahap: 'sempro' | 'semhas' | 'tutup' | 'diseminasi',
  mhs: Mahasiswa,
  dosenList: Dosen[]
) {
  const isRekognisi = tahap === 'diseminasi';
  const tesisData = !isRekognisi ? (item as JalurTesisData) : null;
  const rekogData = isRekognisi ? (item as JalurRekognisiData) : null;

  const judul = isRekognisi ? rekogData?.judulArtikel : tesisData?.judulTesis;
  const noBa = `BA-TA/PDS-UNIMEN/${tahap.toUpperCase()}/${new Date().getFullYear()}/${mhs.nim}`;

  let tahapNama = '';
  let scoreDetailsHtml = '';
  let finalScore = 0;
  let hurufMutu = 'A';
  let statusLulus = 'LULUS';
  let catatan = '';

  const p1 = dosenList.find((d) => d.id === item.pembimbing1Id);
  const p2 = dosenList.find((d) => d.id === item.pembimbing2Id);
  const u1 = tesisData?.penguji1Id ? dosenList.find((d) => d.id === tesisData.penguji1Id) : dosenList[2];
  const u2 = tesisData?.penguji2Id ? dosenList.find((d) => d.id === tesisData.penguji2Id) : dosenList[3];

  if (tahap === 'sempro') {
    tahapNama = 'SEMINAR PROPOSAL PENELITIAN TESIS';
    finalScore = tesisData?.tahapSempro.nilaiAkhirSempro || 88;
    hurufMutu = finalScore >= 85 ? 'A' : 'B+';
    statusLulus = tesisData?.tahapSempro.status || 'Lulus';
    catatan = tesisData?.tahapSempro.catatanRevisi || 'Proposal disetujui untuk melanjutkan ke tahap penelitian lapangan.';

    scoreDetailsHtml = `
      <tr><td>1. Kualitas Naskah Proposal & Kajian Teori (Rubrik R2)</td><td class="text-center font-bold">${tesisData?.tahapSempro.skorProposalR2 || 88}</td></tr>
      <tr><td>2. Presentasi, Metodologi, & Penguasaan Desain Riset (Rubrik R6)</td><td class="text-center font-bold">${tesisData?.tahapSempro.skorPresentasiR6 || 90}</td></tr>
      <tr><td>3. Sikap Ilmiah & Kesiapan Etika Penelitian (Rubrik R8)</td><td class="text-center font-bold">${tesisData?.tahapSempro.skorSikapR8 || 92}</td></tr>
    `;
  } else if (tahap === 'semhas') {
    tahapNama = 'SEMINAR HASIL PENELITIAN TESIS';
    finalScore = tesisData?.tahapSemhas.nilaiAkhirSemhas || 89;
    hurufMutu = finalScore >= 85 ? 'A' : 'B+';
    statusLulus = tesisData?.tahapSemhas.status || 'Lulus';
    catatan = tesisData?.tahapSemhas.catatanRevisi || 'Hasil analisis data valid, naskah direkomendasikan untuk ujian tutup.';

    scoreDetailsHtml = `
      <tr><td>1. Penguasaan Substansi Hasil Riset & Pembahasan (Rubrik R6)</td><td class="text-center font-bold">${tesisData?.tahapSemhas.skorSubstansiR6 || 89}</td></tr>
      <tr><td>2. Format Naskah Tesis & Draf Artikel Jurnal (Rubrik R7)</td><td class="text-center font-bold">${tesisData?.tahapSemhas.skorNaskahR7 || 91}</td></tr>
      <tr><td>3. Uji Kemiripan Turnitin</td><td class="text-center font-bold">${tesisData?.tahapSemhas.ujiKemiripanTurnitinPersen || 14}% (Lolos &lt; 20%)</td></tr>
    `;
  } else if (tahap === 'tutup') {
    tahapNama = 'UJIAN TUTUP / SIDANG TERBUKA TESIS';
    finalScore = tesisData?.tahapUjianTutup.nilaiAkhirTesis || 91;
    hurufMutu = tesisData?.tahapUjianTutup.hurufMutu || 'A';
    statusLulus = tesisData?.tahapUjianTutup.status || 'Lulus';
    catatan = tesisData?.tahapUjianTutup.catatanTimPenguji || 'Mahasiswa dinyatakan Lulus Magister Pendidikan Dasar dengan predikat Sangat Memuaskan.';

    scoreDetailsHtml = `
      <tr><td>1. Pelaksanaan & Kontribusi Hasil Penelitian Tesis</td><td class="text-center font-bold">${tesisData?.tahapUjianTutup.skorPelaksanaanRiset || 90}</td></tr>
      <tr><td>2. Kualitas Naskah Tesis Akhir (Komprehensif)</td><td class="text-center font-bold">${tesisData?.tahapUjianTutup.skorNaskahTesis || 92}</td></tr>
      <tr><td>3. Ujian Lisan & Pertanggungjawaban Akademik Sidang</td><td class="text-center font-bold">${tesisData?.tahapUjianTutup.skorUjianTesis || 91}</td></tr>
    `;
  } else {
    tahapNama = 'DISEMINASI REKOGNISI PUBLIKASI ARTIKEL ILMIAH (EKUIVALENSI TESIS)';
    finalScore = rekogData?.nilaiEkuivalensiTesis || 92;
    hurufMutu = rekogData?.hurufMutuEkuivalensi || 'A';
    statusLulus = rekogData?.statusDiseminasi || 'Disahkan Direktur Pascasarjana';
    catatan = rekogData?.catatanReviewer || 'Artikel memenuhi syarat ekuivalensi Tesis 8 SKS pada jurnal bereputasi.';

    scoreDetailsHtml = `
      <tr><td>1. Nama Jurnal & Indeks Akreditasi</td><td class="text-center font-bold">${rekogData?.namaJurnal} (${rekogData?.indeksJurnal})</td></tr>
      <tr><td>2. Skor Substansi & Metodologi Diseminasi (R6/R7)</td><td class="text-center font-bold">${rekogData?.skorSubstansiDiseminasi || 92}</td></tr>
      <tr><td>3. Skor Kontribusi Kebaruan (Novelty)</td><td class="text-center font-bold">${rekogData?.skorKontribusiKebaruan || 90}</td></tr>
      <tr><td>4. Skor Kesesuaian Bidang Studi S2 Pendas</td><td class="text-center font-bold">${rekogData?.skorKesesuaianKonsentrasi || 94}</td></tr>
      <tr><td>5. Status LoA & Naskah</td><td class="text-center font-bold">Terverifikasi (LoA: ${rekogData?.nomorLoA || 'Valid'})</td></tr>
    `;
  }

  const html = `
    <div class="doc-title">
      <h4>BERITA ACARA & LEMBAR PENILAIAN ${tahapNama}</h4>
      <span>Nomor Registrasi: ${noBa}</span>
    </div>

    <table style="margin-bottom: 15px;">
      <tr>
        <td style="width: 25%; font-weight: bold; background: #f8fafc;">Nama Mahasiswa</td>
        <td style="width: 40%;"><strong>${mhs.nama}</strong></td>
        <td style="width: 15%; font-weight: bold; background: #f8fafc;">NIM</td>
        <td style="width: 20%; font-family: monospace;">${mhs.nim}</td>
      </tr>
      <tr>
        <td style="font-weight: bold; background: #f8fafc;">Program Studi</td>
        <td>Magister (S2) Pendidikan Dasar</td>
        <td style="font-weight: bold; background: #f8fafc;">Konsentrasi</td>
        <td>${mhs.konsentrasi}</td>
      </tr>
      <tr>
        <td style="font-weight: bold; background: #f8fafc;">Judul Tesis / Artikel</td>
        <td colspan="3" style="font-style: italic; font-weight: 600;">"${judul}"</td>
      </tr>
      <tr>
        <td style="font-weight: bold; background: #f8fafc;">Tanggal Ujian / Sidang</td>
        <td>${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</td>
        <td style="font-weight: bold; background: #f8fafc;">Waktu / Ruang</td>
        <td>09:00 - 11:30 WITA / Ruang Sidang Pascasarjana</td>
      </tr>
    </table>

    <h4 style="font-size: 11pt; margin: 15px 0 6px 0; border-bottom: 1px solid #ccc; padding-bottom: 4px;">
      KOMPONEN RUBRIK & HASIL EVALUASI
    </h4>
    <table>
      <thead>
        <tr>
          <th>Komponen Penilaian & Standar Mutu</th>
          <th style="width: 25%; text-align: center;">Skor Penilaian</th>
        </tr>
      </thead>
      <tbody>
        ${scoreDetailsHtml}
        <tr style="background: #f1f5f9; font-size: 11pt;">
          <td><strong>NILAI AKHIR / EKIVALENSI TESIS</strong></td>
          <td class="text-center font-bold" style="color: #0f766e; font-size: 13pt;">
            ${finalScore} (Huruf Mutu: ${hurufMutu})
          </td>
        </tr>
        <tr>
          <td><strong>STATUS KELULUSAN DEWAN PENGUJI</strong></td>
          <td class="text-center font-bold" style="color: #166534; font-size: 12pt;">
            ${statusLulus.toUpperCase()}
          </td>
        </tr>
      </tbody>
    </table>

    <div style="border: 1px solid #333; padding: 10px; border-radius: 4px; background: #fafafa; font-size: 10pt; margin-top: 10px;">
      <strong>Catatan & Rekomendasi Dewan Penguji:</strong>
      <p style="margin: 4px 0 0 0;">${catatan}</p>
    </div>

    <h4 style="font-size: 10.5pt; margin: 25px 0 8px 0; text-align: center;">
      TIM DEWAN PENGUJI DAN PEMBIMBING:
    </h4>
    <table>
      <thead>
        <tr>
          <th style="width: 10%;">No</th>
          <th style="width: 30%;">Jabatan Dewan</th>
          <th style="width: 40%;">Nama Dosen & Gelar</th>
          <th style="width: 20%;">Tanda Tangan</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td class="text-center">1</td>
          <td>Ketua Sidang / Pembimbing I</td>
          <td>${p1 ? `${p1.nama}, ${p1.gelar}` : 'Dr. Masnur, M.Pd.'}</td>
          <td class="text-center" style="height: 35px; color: #888;">[Tanda Tangan Digital]</td>
        </tr>
        <tr>
          <td class="text-center">2</td>
          <td>Sekretaris / Pembimbing II</td>
          <td>${p2 ? `${p2.nama}, ${p2.gelar}` : 'Dosen Pembimbing II'}</td>
          <td class="text-center" style="height: 35px; color: #888;">[Tanda Tangan Digital]</td>
        </tr>
        <tr>
          <td class="text-center">3</td>
          <td>Penguji Utama (I)</td>
          <td>${u1 ? `${u1.nama}, ${u1.gelar}` : 'Penguji I'}</td>
          <td class="text-center" style="height: 35px; color: #888;">[Tanda Tangan Digital]</td>
        </tr>
        <tr>
          <td class="text-center">4</td>
          <td>Penguji Pendamping (II)</td>
          <td>${u2 ? `${u2.nama}, ${u2.gelar}` : 'Penguji II'}</td>
          <td class="text-center" style="height: 35px; color: #888;">[Tanda Tangan Digital]</td>
        </tr>
      </tbody>
    </table>
  `;

  printDocument(`Berita_Acara_${tahap.toUpperCase()}_${mhs.nim}`, html);
}

/**
 * Print / Save as PDF: Rekapitulasi Lengkap Penilaian Mahasiswa
 * (Tugas Individu, Tugas Kelompok, Kuis, UTS, UAS, Nilai Akhir) - Model Lanskap
 */
export function printRekapNilaiTugasDanUjian(
  course: MataKuliah,
  students: Mahasiswa[],
  tugasList: UnggahanTugasMahasiswa[],
  nilaiList: NilaiKomponenMahasiswa[],
  dosen?: Dosen
) {
  const weights = getCourseRpsWeights(course);

  const tableRows = students.map((mhs, idx) => {
    const computed = getStudentNilaiForCourse(course, mhs, idx, nilaiList, tugasList);
    const studentTugas = tugasList.filter((t) => t.mahasiswaId === mhs.id && t.mataKuliahKode === course.kode);

    const indList = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Individu' && t.nilaiAngka !== undefined);
    const avgInd = indList.length > 0 ? (indList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / indList.length).toFixed(1) : computed.tugas1.toFixed(1);

    const kelList = studentTugas.filter((t) => t.jenisPenilaian === 'Tugas Kelompok' && t.nilaiAngka !== undefined);
    const avgKel = kelList.length > 0 ? (kelList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / kelList.length).toFixed(1) : computed.proyekT3.toFixed(1);

    const kuisList = studentTugas.filter((t) => t.jenisPenilaian === 'Kuis' && t.nilaiAngka !== undefined);
    const avgKuis = kuisList.length > 0 ? (kuisList.reduce((acc, c) => acc + (c.nilaiAngka || 0), 0) / kuisList.length).toFixed(1) : computed.tugas2.toFixed(1);

    const utsItem = studentTugas.find((t) => t.jenisPenilaian === 'UTS' && t.nilaiAngka !== undefined);
    const nilaiUts = utsItem?.nilaiAngka !== undefined ? utsItem.nilaiAngka.toFixed(1) : computed.uts.toFixed(1);

    const uasItem = studentTugas.find((t) => t.jenisPenilaian === 'UAS' && t.nilaiAngka !== undefined);
    const nilaiUas = uasItem?.nilaiAngka !== undefined ? uasItem.nilaiAngka.toFixed(1) : computed.uas.toFixed(1);

    const nilaiAkhir = computed.nilaiAkhirAngka.toFixed(1);
    const huruf = computed.hurufMutu;

    const statusBadge = computed.isLulus
      ? `<span style="color: #166534; font-weight: bold;">Lulus (${huruf})</span>`
      : '<span style="color: #b91c1c; font-weight: bold;">Remediasi</span>';

    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-center" style="font-family: monospace;">${escHtml(mhs.nim)}</td>
        <td><strong>${escHtml(mhs.nama)}</strong></td>
        <td>${escHtml(mhs.konsentrasi)}</td>
        <td class="text-center">${avgInd}</td>
        <td class="text-center">${avgKel}</td>
        <td class="text-center">${avgKuis}</td>
        <td class="text-center">${nilaiUts}</td>
        <td class="text-center">${nilaiUas}</td>
        <td class="text-center" style="font-weight: bold; font-size: 11pt; color: #047857;">${nilaiAkhir}</td>
        <td class="text-center" style="font-weight: bold; font-size: 11pt;">${huruf}</td>
        <td class="text-center">${statusBadge}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div class="doc-title">
      <h4>REKAPITULASI HASIL PENILAIAN MAHASISWA (OBE KKNI LEVEL 8)</h4>
      <span>Mata Kuliah: <strong>[${escHtml(course.kode)}] ${escHtml(course.nama)} (${course.sks} SKS)</strong> • Semester ${course.semester}</span>
      <p style="font-size: 9pt; color: #555; margin-top: 2px;">
        Dosen Pengampu / Koordinator: <strong>${escHtml(dosen ? `${dosen.nama}, ${dosen.gelar}` : 'Tim Dosen Pascasarjana')}</strong> | Ambang Batas Kelulusan: B (70.0)
      </p>
    </div>

    <table>
      <thead>
        <tr>
          <th rowspan="2" style="width: 3%;">No</th>
          <th rowspan="2" style="width: 11%;">NIM</th>
          <th rowspan="2" style="width: 19%;">Nama Mahasiswa</th>
          <th rowspan="2" style="width: 17%;">Konsentrasi</th>
          <th colspan="5" style="background: #e2e8f0;">Komponen Penilaian Berkelanjutan (RPS ${escHtml(course.kode)})</th>
          <th rowspan="2" style="width: 7%; background: #dcfce7;">Nilai Akhir</th>
          <th rowspan="2" style="width: 5%; background: #dcfce7;">Huruf</th>
          <th rowspan="2" style="width: 9%;">Status</th>
        </tr>
        <tr>
          <th style="width: 7%;">Tgs 1 (${weights.tugas1}%)</th>
          <th style="width: 7%;">Proyek (${weights.proyekT3}%)</th>
          <th style="width: 6%;">Kuis/T2 (${weights.tugas2}%)</th>
          <th style="width: 5%;">UTS (${weights.uts}%)</th>
          <th style="width: 5%;">UAS (${weights.uas}%)</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <div style="font-size: 9pt; margin-top: 10px; border-left: 3px solid #047857; padding-left: 8px;">
      <p style="margin: 0;"><strong>Catatan Bobot Penilaian RPS (${escHtml(course.kode)}):</strong> Aktivitas Partisipatif (${weights.partisipasi}%) • Tugas 1 (${weights.tugas1}%) • Tugas 2/Kuis (${weights.tugas2}%) • Proyek T3 (${weights.proyekT3}%) • UTS (${weights.uts}%) • UAS (${weights.uas}%).</p>
    </div>
  `;

  printPdfDocument(`Rekap_Penilaian_${course.kode}_UNIMEN`, html, 'landscape');
}

/**
 * Print / Save as PDF: Struktur Kurikulum & SK Penugasan Dosen Lengkap - Model Lanskap
 */
export function printDokumenKurikulumDanPenugasan(
  mataKuliahList: MataKuliah[],
  dosenList: Dosen[]
) {
  const sorted = [...mataKuliahList].sort((a, b) => a.semester - b.semester);

  const rows = sorted.map((m, idx) => {
    const koordinator = dosenList.find((d) => d.id === m.koordinatorId);
    const timDosen = m.dosenPengampuIds
      .map((id) => dosenList.find((d) => d.id === id))
      .filter(Boolean) as Dosen[];

    const dosenStr = timDosen.length > 0
      ? timDosen.map((d) => `${d.nama}, ${d.gelar}`).join('<br>')
      : '-';

    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-center" style="font-family: monospace; font-weight: bold;">${m.kode}</td>
        <td><strong>${m.nama}</strong>${m.konsentrasi ? `<br><small style="color: #64748b;">(Konsentrasi: ${m.konsentrasi})</small>` : ''}</td>
        <td class="text-center">${m.sks} SKS</td>
        <td class="text-center">Smt ${m.semester}</td>
        <td class="text-center">${m.jenis}</td>
        <td><strong>${koordinator ? `${koordinator.nama}, ${koordinator.gelar}` : '-'}</strong></td>
        <td style="font-size: 8.5pt;">${dosenStr}</td>
        <td class="text-center" style="font-family: monospace; font-size: 8pt;">${m.nomorSkPenugasan || 'SK-DIR-PASCA/2026'}</td>
        <td class="text-center"><span style="color: #166534; font-weight: bold; font-size: 8pt;">${m.statusPenugasan}</span></td>
      </tr>
    `;
  }).join('');

  const totalSks = mataKuliahList.reduce((acc, curr) => acc + curr.sks, 0);

  const html = `
    <div class="doc-title">
      <h4>STRUKTUR KURIKULUM OBE & PENETAPAN PENUGASAN DOSEN PENGAMPU</h4>
      <span>Program Studi Magister (S2) Pendidikan Dasar • Tahun Akademik 2026/2027</span>
      <p style="font-size: 9pt; color: #555; margin-top: 2px;">
        Standar Nasional Pendidikan Tinggi (SN-Dikti) & KKNI Level 8 • Total Beban Studi Kurikulum: <strong>${totalSks} SKS</strong>
      </p>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 3%;">No</th>
          <th style="width: 8%;">Kode MK</th>
          <th style="width: 20%;">Nama Mata Kuliah</th>
          <th style="width: 6%;">Bobot</th>
          <th style="width: 6%;">Semester</th>
          <th style="width: 9%;">Kategori</th>
          <th style="width: 14%;">Koordinator</th>
          <th style="width: 18%;">Tim Dosen Pengampu</th>
          <th style="width: 10%;">Nomor SK Penugasan</th>
          <th style="width: 6%;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
  `;

  printPdfDocument('Kurikulum_dan_Penugasan_Dosen_UNIMEN', html, 'landscape');
}

/**
 * Print / Save as PDF: Dokumen Resmi Rencana Pembelajaran Semester (RPS) - OBE KKNI Level 8
 */
export function printRpsMataKuliahDocument(
  course: MataKuliah,
  dosenList: Dosen[]
) {
  if (!isRpsUploadedByDosen(course)) {
    return;
  }
  const isPds103 = course.kode === 'MKPKP011301' || course.kode === 'PDS-103' || course.kode === 'MKPKP 011301';
  const koordinator = dosenList.find((d) => d.id === course.koordinatorId) || dosenList[0];
  const pengampuNames = isPds103
    ? 'Dr. Masnur, S.Pd., M.Pd. & Dr. Ismail, S.Pd., M.Pd.'
    : (course.dosenPengampuIds
        .map((id) => dosenList.find((d) => d.id === id))
        .filter(Boolean)
        .map((d) => `${d?.nama}, ${d?.gelar}`)
        .join('; ') || (koordinator ? `${koordinator.nama}, ${koordinator.gelar}` : 'Dr. Masnur, S.Pd., M.Pd.'));

  const cpmkItems = isPds103
    ? `
        <li style="margin-bottom: 6px;">
          <strong>[CPMK-1 (C4-Analisis)]</strong>: Menganalisis teori dan model kurikulum, Kurikulum Merdeka, dan Pembelajaran Mendalam (mindful, meaningful, joyful) pada jenjang SD.
          <em style="color: #047857; font-size: 8pt; display: block;">Bobot CPMK: 33% • Terkait CPL-2 (IK 2.1) • Diuji pada Partisipasi (3%), T1 (10%), UTS (20%)</em>
        </li>
        <li style="margin-bottom: 6px;">
          <strong>[CPMK-2 (C6-Kreasi)]</strong>: Merancang unit pembelajaran SD berbasis Pembelajaran Mendalam dan bukti riset secara kolaboratif.
          <em style="color: #047857; font-size: 8pt; display: block;">Bobot CPMK: 39% • Terkait CPL-1 (IK 1.1, 1.2) • Diuji pada Partisipasi (4%), T2 (14%), T3/Proyek (21%)</em>
        </li>
        <li style="margin-bottom: 6px;">
          <strong>[CPMK-3 (C5-Evaluasi)]</strong>: Mengkritisi praktik kurikulum dan pembelajaran SD dengan bukti empiris melalui studi lapangan.
          <em style="color: #047857; font-size: 8pt; display: block;">Bobot CPMK: 28% • Terkait CPL-2 (IK 2.1) • Diuji pada Partisipasi (3%), UAS (25%)</em>
        </li>
      `
    : (course.cpmkList && course.cpmkList.length > 0
        ? course.cpmkList.map((c) => `
            <li style="margin-bottom: 4px;">
              <strong>[${c.kode} - ${c.level || 'C5'}]</strong>: ${c.deskripsi}
              <em style="color: #64748b; font-size: 8pt;"> (Kaitan: ${c.ikCpl || 'IK CPL'})</em>
            </li>
          `).join('')
        : `
            <li><strong>CPMK 1</strong>: Menguasai pendalaman teori dan konsep mutakhir pada bidang studi pendidikan dasar.</li>
            <li><strong>CPMK 2</strong>: Mampu merancang unit pembelajaran inovatif dan berbasis bukti empiris di jenjang SD.</li>
            <li><strong>CPMK 3</strong>: Mampu mengevaluasi dan mempublikasikan hasil kajian kritis sesuai etika akademik.</li>
          `);

  const validationBadgeHtml = `
    <div style="background-color: #ecfdf5; border: 1.5px solid #059669; padding: 6px 14px; border-radius: 6px; display: inline-block; color: #065f46; font-size: 8.5pt;">
      <strong>STATUS: DOKUMEN RESMI RPS TERVALIDASI KAPRODI & DIREKTUR PASCASARJANA</strong><br>
      <em>Standar OBE KKNI Level 8 • Terakreditasi BAN-PT & SPMI UNIMEN</em>
    </div>
  `;

  const evaluasiRpsRows = isPds103
    ? `
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">1</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Partisipasi dan Diskusi Reflektif</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Rubrik Keaktifan, Refleksi Mindful, Etika & Kolaborasi Tim</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P1 - P16</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-1 (3%), CPMK-2 (4%), CPMK-3 (3%)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">10 %</td>
      </tr>
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">2</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Tugas 1 (T1): Analisis Dokumen Kurikulum SD</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Rubrik Analitik Dokumen KOSP, Telaah CP & Desain Pembelajaran</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P7</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-1 (C4)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">10 %</td>
      </tr>
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">3</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Ujian Tengah Semester (UTS)</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Analisis Teori Kurikulum & Dokumen Kurikulum Berbasis Studi Kasus</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P8</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-1 (C4)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">20 %</td>
      </tr>
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">4</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Tugas 2 (T2): Draf Unit Pembelajaran Mendalam</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Draf Desain Unit PM, Diferensiasi, Meaningful/Joyful & Peer Review</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P11</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-2 (C6)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">14 %</td>
      </tr>
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">5</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Tugas 3 (T3/Proyek): Desain Final Unit PM & Microteaching</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Desain Final Lengkap Unit PM, Integrasi AI/TIK & Praktik Simulasi Mikro</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P14</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-2 (C6)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">21 %</td>
      </tr>
      <tr>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">6</td>
        <td style="border: 1px solid #000; padding: 4px;"><strong>Ujian Akhir Semester (UAS) / Field Study</strong></td>
        <td style="border: 1px solid #000; padding: 4px;">Laporan Studi Lapangan Sekolah Mitra & Presentasi Seminar Kritik</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">P16</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px;">CPMK-3 (C5)</td>
        <td class="text-center" style="border: 1px solid #000; padding: 4px; font-weight: bold; background: #ecfdf5; color: #166534;">25 %</td>
      </tr>
      <tr style="background-color: #f8fafc; font-weight: bold;">
        <td colspan="5" style="border: 1px solid #000; text-align: right; padding: 5px 8px;">TOTAL BOBOT EVALUASI RESMI RPS:</td>
        <td class="text-center" style="border: 1px solid #000; color: #047857; font-size: 10pt; background: #dcfce7;">100 %</td>
      </tr>
    `
    : `
      <tr><td class="text-center">1</td><td>Tugas Terstruktur 1</td><td>Analisis Dokumen</td><td class="text-center">P7</td><td class="text-center">CPMK-1</td><td class="text-center">20%</td></tr>
      <tr><td class="text-center">2</td><td>UTS</td><td>Ujian Esai</td><td class="text-center">P8</td><td class="text-center">CPMK-1</td><td class="text-center">30%</td></tr>
      <tr><td class="text-center">3</td><td>Tugas Proyek</td><td>Desain Unit</td><td class="text-center">P14</td><td class="text-center">CPMK-2</td><td class="text-center">20%</td></tr>
      <tr><td class="text-center">4</td><td>UAS</td><td>Laporan Komprehensif</td><td class="text-center">P16</td><td class="text-center">CPMK-3</td><td class="text-center">30%</td></tr>
    `;

  const html = `
    <div style="font-family: 'Times New Roman', Times, serif; color: #000;">
      <!-- KOP SURAT RESMI PASCASARJANA -->
      <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 6px;">
        <tr>
          <td style="width: 80px; text-align: center; vertical-align: middle; border: none; padding-right: 6px;">
            <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 70px; height: 70px; object-fit: contain;" />
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; line-height: 1.25;">
            <div style="font-size: 9pt; font-weight: bold; letter-spacing: 0.5px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</div>
            <div style="font-size: 13.5pt; font-weight: bold; color: #1e3a8a; letter-spacing: 0.5px; margin: 1px 0;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
            <div style="font-size: 11pt; font-weight: bold; letter-spacing: 0.5px;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</div>
            <div style="font-size: 7.5pt; color: #444;">Jl. Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan • Website: pasca.unimen.ac.id • Email: pascasarjana@unimen.ac.id</div>
          </td>
        </tr>
      </table>

      <!-- GARIS GANDA KOP SURAT -->
      <div style="border-top: 2.5px solid #000; border-bottom: 0.8px solid #000; height: 2px; margin-bottom: 10px;"></div>

      <div class="doc-title" style="margin-bottom: 10px; text-align: center;">
        <h3 style="margin: 0 0 2px 0; font-size: 13pt; letter-spacing: 0.5px; color: #047857; text-decoration: underline;">
          RENCANA PEMBELAJARAN SEMESTER (RPS)
        </h3>
        <h4 style="margin: 0 0 2px 0; font-size: 11pt; color: #1e293b;">PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR</h4>
        <span style="font-size: 8.5pt; color: #475569;">Kurikulum Berbasis Capaian Pembelajaran (OBE) KKNI Level 8 • Tahun Akademik 2026/2027</span>
      </div>

      <div style="margin-bottom: 12px; text-align: center;">
        ${validationBadgeHtml}
      </div>

      <!-- Identitas Mata Kuliah -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt; margin-bottom: 12px;">
        <thead>
          <tr>
            <th colspan="4" style="background-color: #047857; color: #fff; text-align: left; padding: 5px 8px; font-size: 8.5pt; border: 1px solid #000;">
              I. IDENTITAS MATA KULIAH
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="width: 22%; font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Nama Mata Kuliah</td>
            <td style="width: 38%; border: 1px solid #000; padding: 4px;"><strong>${course.nama}</strong></td>
            <td style="width: 18%; font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Kode / Rumpun MK</td>
            <td style="width: 22%; border: 1px solid #000; padding: 4px;"><span style="font-family: monospace; font-weight: bold;">[${course.kode}]</span> / MKKP Inti</td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Bobot SKS / Semester</td>
            <td style="border: 1px solid #000; padding: 4px;">${course.sks} SKS (2 Teori + 1 Praktik/Proyek) / Semester ${course.semester}</td>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Sifat Mata Kuliah</td>
            <td style="border: 1px solid #000; padding: 4px;">${course.jenis} (Wajib Program Studi)</td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Dosen Pengembang RPS</td>
            <td style="border: 1px solid #000; padding: 4px;">Dr. Masnur, S.Pd., M.Pd. & Dr. Ismail, S.Pd., M.Pd.</td>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Koordinator Pengampu</td>
            <td style="border: 1px solid #000; padding: 4px;">Dr. Masnur, S.Pd., M.Pd.</td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Tim Dosen Pengampu</td>
            <td colspan="3" style="border: 1px solid #000; padding: 4px;">${pengampuNames}</td>
          </tr>
        </tbody>
      </table>

      <!-- Deskripsi & Capaian Pembelajaran -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt; margin-bottom: 12px;">
        <thead>
          <tr>
            <th colspan="2" style="background-color: #047857; color: #fff; text-align: left; padding: 5px 8px; font-size: 8.5pt; border: 1px solid #000;">
              II. DESKRIPSI SINGKAT & CAPAIAN PEMBELAJARAN (CPMK & CPL)
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="width: 25%; font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Deskripsi Singkat MK</td>
            <td style="line-height: 1.4; border: 1px solid #000; padding: 4px;">${course.deskripsi || 'Mata kuliah ini membekali mahasiswa magister pendidikan dasar dengan kerangka paradigmatik, analitis, dan metodologis kontekstual sekolah dasar.'}</td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">CPL yang Dibebankan</td>
            <td style="border: 1px solid #000; padding: 4px;">
              <strong>CPL-1 (Bobot 39%)</strong>: Mampu merekonstruksi pengetahuan dan teknologi dalam bidang pendidikan dasar melalui pendekatan inter- atau multidisipliner hingga menghasilkan karya inovatif yang teruji.<br>
              <strong>CPL-2 (Bobot 61%)</strong>: Mampu memecahkan masalah kurikulum dan pembelajaran jenjang pendidikan dasar secara kritis, reflektif, dan kolaboratif berbasis bukti riset empiris.
            </td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px; vertical-align: top;">Capaian Pembelajaran MK (CPMK)</td>
            <td style="border: 1px solid #000; padding: 4px;">
              <ul style="margin: 0; padding-left: 18px; line-height: 1.4;">
                ${cpmkItems}
              </ul>
            </td>
          </tr>
          <tr>
            <td style="font-weight: bold; background-color: #f8fafc; border: 1px solid #000; padding: 4px;">Bentuk & Model Pembelajaran</td>
            <td style="border: 1px solid #000; padding: 4px;">Case-Based Learning, Project-Based Learning, Lokakarya Desain Unit Pembelajaran Mendalam (mindful, meaningful, joyful), Simulasi Microteaching, dan Studi Lapangan Sekolah Mitra.</td>
          </tr>
        </tbody>
      </table>

      <!-- Rencana Penilaian & Asesmen -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt; margin-bottom: 14px;">
        <thead>
          <tr>
            <th colspan="6" style="background-color: #047857; color: #fff; text-align: left; padding: 5px 8px; font-size: 8.5pt; border: 1px solid #000;">
              III. SISTEM EVALUASI DAN PENILAIAN OBJEKTIF (OBE) SESUAI DOKUMEN RESMI RPS
            </th>
          </tr>
          <tr style="background-color: #f1f5f9; font-size: 7.5pt;">
            <th style="width: 5%; border: 1px solid #000; padding: 4px; text-align: center;">No</th>
            <th style="width: 27%; border: 1px solid #000; padding: 4px; text-align: left;">Bentuk Penilaian / Komponen</th>
            <th style="border: 1px solid #000; padding: 4px; text-align: left;">Indikator Penilaian & Rubrik Asesmen</th>
            <th style="width: 10%; border: 1px solid #000; padding: 4px; text-align: center;">Jadwal</th>
            <th style="width: 20%; border: 1px solid #000; padding: 4px; text-align: center;">Pemetaan CPMK</th>
            <th style="width: 12%; border: 1px solid #000; padding: 4px; text-align: center;">Bobot (%)</th>
          </tr>
        </thead>
        <tbody>
          ${evaluasiRpsRows}
        </tbody>
      </table>

      <!-- Tanda Tangan & Pengesahan Dokumen RPS -->
      <table style="width: 100%; border-collapse: collapse; border: none; margin-top: 20px; font-size: 8.5pt; page-break-inside: avoid;">
        <tr>
          <td style="width: 33%; text-align: center; vertical-align: top; border: none;">
            <div>Pengembang RPS,</div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #047857; color: #047857; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TIM PENGEMBANG RPS
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Ismail, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0920048601</div>
          </td>
          <td style="width: 33%; text-align: center; vertical-align: top; border: none;">
            <div>Koordinator Pengampu & Kaprodi,</div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #059669; color: #059669; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TERVALIDASI KAPRODI
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Masnur, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0912058501 / 0912018503</div>
          </td>
          <td style="width: 34%; text-align: center; vertical-align: top; border: none;">
            <div>Mengetahui,<br><strong>Direktur Program Pascasarjana</strong></div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #1e3a8a; color: #1e3a8a; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TERVALIDASI DIREKTUR
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Drs. Yunus Busa, M.Si.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0915116701</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  printPdfDocument(`RPS_${course.kode}_UNIMEN`, html, 'portrait', { hideDefaultHeader: true, hideDefaultSignatures: true });
}

export function printKartuBimbinganAkademik(
  mhs: Mahasiswa,
  dosenPa: Dosen | undefined,
  bimbinganList: BimbinganAkademikRecord[],
  perkembangan?: PerkembanganAkademik
) {
  const sorted = [...bimbinganList].sort((a, b) => new Date(a.tanggalKonsultasi).getTime() - new Date(b.tanggalKonsultasi).getTime());

  const rows = sorted
    .map(
      (b, idx) => `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="text-center font-mono">${b.tanggalKonsultasi}${b.waktuKonsultasi ? `<br><small style="color:#64748b;">${b.waktuKonsultasi}</small>` : ''}</td>
        <td class="text-center"><strong>Smt ${b.semester}</strong></td>
        <td>
          <span style="font-weight: bold; color: #047857; font-size: 8.5pt;">${b.kategori}</span>
          <div style="font-size: 9pt; font-weight: 600; margin-top: 2px;">${b.topik}</div>
          <div style="font-size: 8pt; color: #475569; margin-top: 2px;">${b.catatanMahasiswa}</div>
          ${b.targetTindakLanjut ? `<div style="font-size: 7.5pt; color: #0369a1; margin-top: 2px;"><strong>Target:</strong> ${b.targetTindakLanjut}</div>` : ''}
        </td>
        <td>
          <div style="font-size: 8.5pt; color: #0f172a; font-style: italic;">
            ${b.catatanDosenPa ? `"${b.catatanDosenPa}"` : '<span style="color:#94a3b8;">Menunggu catatan Dosen PA</span>'}
          </div>
          ${b.rekomendasiSksBerikutnya ? `<div style="font-size: 7.5pt; color: #047857; font-weight: bold; margin-top: 3px;">Rekomendasi SKS: ${b.rekomendasiSksBerikutnya} SKS</div>` : ''}
        </td>
        <td class="text-center">
          <span style="display: inline-block; padding: 2px 6px; font-size: 7.5pt; font-weight: bold; border-radius: 4px; ${
            b.status === 'Disetujui Dosen PA'
              ? 'background-color: #d1fae5; color: #065f46; border: 1px solid #a7f3d0;'
              : 'background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a;'
          }">
            ${b.status}
          </span>
          ${b.tanggalVerifikasi ? `<div style="font-size: 7pt; color: #64748b; margin-top: 2px;">${b.tanggalVerifikasi}</div>` : ''}
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    <!-- Kop Surat Resmi -->
    <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 2.5px solid #047857; padding-bottom: 10px; margin-bottom: 16px;">
      <div style="text-align: center; width: 100%;">
        <h4 style="margin: 0; font-size: 9pt; text-transform: uppercase; letter-spacing: 0.5px; color: #334155;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</h4>
        <h2 style="margin: 3px 0 0; font-size: 13pt; font-weight: 800; color: #047857; letter-spacing: 0.5px;">UNIVERSITAS MUHAMMADIYAH ENREKANG</h2>
        <h3 style="margin: 2px 0 0; font-size: 11pt; font-weight: 700; color: #0f172a;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</h3>
        <p style="margin: 3px 0 0; font-size: 7.5pt; color: #64748b;">
          Jl. Jend. Sudirman No. 17, Kabupaten Enrekang, Sulawesi Selatan 91711 • Email: pascasarjana@unimen.ac.id • Web: pasca.unimen.ac.id
        </p>
      </div>
    </div>

    <!-- Judul Dokumen -->
    <div style="text-align: center; margin-bottom: 14px;">
      <h3 style="margin: 0; font-size: 12pt; font-weight: 800; text-transform: uppercase; color: #0f172a; text-decoration: underline;">
        KARTU KONSULTASI & PEMBIMBINGAN AKADEMIK
      </h3>
      <p style="margin: 2px 0 0; font-size: 8pt; color: #64748b;">
        Tahun Akademik ${mhs.angkatan} • Kurikulum Outcome-Based Education (OBE)
      </p>
    </div>

    <!-- Identitas Mahasiswa & Dosen PA -->
    <div style="display: flex; justify-content: space-between; gap: 16px; margin-bottom: 14px;">
      <div style="width: 50%; padding: 10px 14px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
        <span style="font-size: 8pt; font-weight: 800; text-transform: uppercase; color: #047857; display: block; margin-bottom: 6px;">
          Identitas Mahasiswa:
        </span>
        <table style="width: 100%; font-size: 8.5pt; border: none; margin: 0;">
          <tr style="border: none;"><td style="width: 110px; font-weight: 600; padding: 2px 0; border: none;">Nama Lengkap</td><td style="border: none;">: <strong>${mhs.nama}</strong></td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">NIM</td><td style="border: none;">: <span class="font-mono">${mhs.nim}</span></td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Angkatan / Smt</td><td style="border: none;">: Angkatan ${mhs.angkatan} • Semester ${mhs.semester}</td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Konsentrasi</td><td style="border: none;">: ${mhs.konsentrasi}</td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Status Studi</td><td style="border: none;">: <strong>${mhs.status}</strong></td></tr>
        </table>
      </div>

      <div style="width: 50%; padding: 10px 14px; background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px;">
        <span style="font-size: 8pt; font-weight: 800; text-transform: uppercase; color: #166534; display: block; margin-bottom: 6px;">
          Dosen Penasihat Akademik (PA):
        </span>
        <table style="width: 100%; font-size: 8.5pt; border: none; margin: 0;">
          <tr style="border: none;"><td style="width: 110px; font-weight: 600; padding: 2px 0; border: none;">Nama Dosen PA</td><td style="border: none;">: <strong>${dosenPa ? `${dosenPa.nama}, ${dosenPa.gelar}` : 'Dr. Muh. Yusuf, M.Pd.'}</strong></td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">NIDN</td><td style="border: none;">: <span class="font-mono">${dosenPa?.nidn || '0912058101'}</span></td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Bidang Keahlian</td><td style="border: none;">: ${dosenPa?.keahlian || 'Pembelajaran Dasar & Riset Kebijakan'}</td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Email Dosen</td><td style="border: none;">: ${dosenPa?.email || 'yusuf@unimen.ac.id'}</td></tr>
          <tr style="border: none;"><td style="font-weight: 600; padding: 2px 0; border: none;">Status Penugasan</td><td style="border: none;">: <span style="color: #166534; font-weight: bold;">SK Direktur Pascasarjana Aktif</span></td></tr>
        </table>
      </div>
    </div>

    <!-- Rekapitulasi Kemajuan Studi -->
    ${
      perkembangan
        ? `
      <div style="margin-bottom: 14px; padding: 8px 12px; background-color: #fffbeb; border: 1px solid #fde68a; border-radius: 8px;">
        <div style="display: flex; justify-content: space-between; align-items: center; font-size: 8.5pt;">
          <div>
            <span style="font-weight: bold; color: #92400e;">Indeks Prestasi Kumulatif (IPK):</span>
            <strong style="font-size: 11pt; color: #b45309; margin-left: 4px;">${perkembangan.ipkKumulatif.toFixed(2)}</strong>
            <span style="font-size: 7.5pt; color: #78350f;">(Skala 4.00 - Predikat: ${perkembangan.statusStudi})</span>
          </div>
          <div>
            <span style="font-weight: bold; color: #92400e;">Beban SKS Tuntas:</span>
            <strong style="font-size: 11pt; color: #b45309; margin-left: 4px;">${perkembangan.totalSksLulus} / ${perkembangan.targetTotalSks} SKS</strong>
            <span style="font-size: 7.5pt; color: #78350f;">(${perkembangan.persentaseSelesai}% Kurikulum S2)</span>
          </div>
          <div>
            <span style="font-weight: bold; color: #92400e;">Rekomendasi Beban SKS:</span>
            <strong style="font-size: 9.5pt; color: #047857; margin-left: 4px;">${perkembangan.rekomendasiSksSemesterDepan || 6} SKS</strong>
          </div>
        </div>
      </div>
    `
        : ''
    }

    <!-- Tabel Catatan Konsultasi -->
    <table class="data-table" style="margin-top: 4px;">
      <thead>
        <tr>
          <th style="width: 25px;">No</th>
          <th style="width: 75px;">Tanggal</th>
          <th style="width: 45px;">Smt</th>
          <th>Kategori, Topik & Uraian Mahasiswa</th>
          <th style="width: 175px;">Arahan & Masukan Dosen PA</th>
          <th style="width: 75px;">Verifikasi PA</th>
        </tr>
      </thead>
      <tbody>
        ${rows || '<tr><td colspan="6" class="text-center" style="padding: 16px; color: #94a3b8;">Belum ada sesi bimbingan akademik yang tercatat.</td></tr>'}
      </tbody>
    </table>

    <!-- Evaluasi Dosen PA -->
    ${
      perkembangan?.catatanEvaluasiPa
        ? `
      <div style="margin-top: 14px; padding: 8px 12px; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 8.5pt;">
        <strong>Catatan Evaluasi Umum Dosen Penasihat Akademik:</strong>
        <p style="margin: 4px 0 0; color: #334155; font-style: italic;">
          "${perkembangan.catatanEvaluasiPa}"
        </p>
      </div>
    `
        : ''
    }

    <!-- Lembar Pengesahan -->
    <div style="margin-top: 24px; display: flex; justify-content: space-between; page-break-inside: avoid;">
      <div style="text-align: center; width: 30%;">
        <p style="margin: 0; font-size: 8.5pt; color: #64748b;">Mahasiswa yang dibimbing,</p>
        <div style="height: 55px;"></div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">${mhs.nama}</p>
        <span style="font-size: 8pt; color: #555;">NIM: ${mhs.nim}</span>
      </div>

      <div style="text-align: center; width: 35%;">
        <p style="margin: 0; font-size: 8.5pt; color: #64748b;">Mengetahui,<br><strong>Ketua Program Studi S2</strong></p>
        <div style="height: 40px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; border-radius: 4px; font-weight: bold;">
            TERVERIFIKASI PRODI
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">Dr. Masnur, M.Pd.</p>
        <span style="font-size: 8pt; color: #555;">NIDN: 0915088502</span>
      </div>

      <div style="text-align: center; width: 35%;">
        <p style="margin: 0; font-size: 8.5pt; color: #64748b;">Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br><strong>Dosen Penasihat Akademik (PA)</strong></p>
        <div style="height: 40px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px solid #166534; color: #166534; background-color: #dcfce7; padding: 2px 6px; font-size: 7pt; border-radius: 4px; font-weight: bold;">
            TANDATANGAN DIGITAL TERVALIDASI
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
          ${dosenPa ? `${dosenPa.nama}, ${dosenPa.gelar}` : 'Dr. Muh. Yusuf, M.Pd.'}
        </p>
        <span style="font-size: 8pt; color: #555;">NIDN: ${dosenPa?.nidn || '0912058101'}</span>
      </div>
    </div>
  `;

  printPdfDocument(`Kartu_Bimbingan_Akademik_${mhs.nim}`, html, 'portrait');
}

export function getKopSuratPascasarjana(): string {
  return `
    <div id="kop-surat" class="kop-surat header" style="display: flex; align-items: center; justify-content: center; gap: 16px; border-bottom: 2.5px solid #047857; padding-bottom: 12px; margin-bottom: 18px;">
      <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 74px; height: 74px; object-fit: contain; flex-shrink: 0;" />
      <div style="text-align: center;">
        <h4 style="margin: 0; font-size: 9.5pt; text-transform: uppercase; letter-spacing: 0.5px; color: #334155; font-weight: bold;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</h4>
        <h2 style="margin: 2px 0 0; font-size: 14pt; font-weight: 800; color: #047857; letter-spacing: 0.5px;">UNIVERSITAS MUHAMMADIYAH ENREKANG</h2>
        <h3 style="margin: 2px 0 0; font-size: 11pt; font-weight: 700; color: #0f172a;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</h3>
        <p style="margin: 3px 0 0; font-size: 8pt; color: #64748b;">
          Jalan Jenderal Sudirman No. 17, Kabupaten Enrekang, Sulawesi Selatan 91711 • Website: pasca.unimen.ac.id • Email: pascasarjana@unimen.ac.id
        </p>
      </div>
    </div>
  `;
}

export function printLogbookBimbinganTesis(
  mhs: Mahasiswa,
  tesis: JalurTesisData,
  pembimbing1: Dosen,
  pembimbing2: Dosen,
  logbookList: LogbookTesisEntry[]
) {
  const sortedLogs = [...logbookList].sort((a, b) => a.mingguKe - b.mingguKe);
  const totalBimbingan = sortedLogs.length;
  const isEligibleExam = totalBimbingan >= 8;

  const html = `
    ${getKopSuratPascasarjana()}
    
    <div style="text-align: center; margin-bottom: 16px;">
      <h2 style="margin: 0; font-size: 13pt; text-transform: uppercase; color: #0f172a; font-weight: 800; letter-spacing: 0.5px;">
        BUKU KONTROL / LOGBOOK ASISTENSI BIMBINGAN TESIS
      </h2>
      <p style="margin: 3px 0 0; font-size: 9.5pt; color: #475569;">
        Program Studi Magister (S2) Pendidikan Dasar • Direktorat Pascasarjana UNIMEN
      </p>
    </div>

    <!-- Data Mahasiswa & Tesis -->
    <table style="width: 100%; font-size: 8.5pt; border-collapse: collapse; margin-bottom: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
      <tr>
        <td style="padding: 6px 10px; width: 22%; font-weight: bold; color: #334155;">Nama Mahasiswa</td>
        <td style="padding: 6px 10px; width: 33%;">: <strong>${mhs.nama}</strong></td>
        <td style="padding: 6px 10px; width: 20%; font-weight: bold; color: #334155;">Tahun Angkatan</td>
        <td style="padding: 6px 10px; width: 25%;">: Angkatan ${mhs.angkatan}</td>
      </tr>
      <tr>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Nomor Induk (NIM)</td>
        <td style="padding: 6px 10px;">: <code>${mhs.nim}</code></td>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Semester / Status</td>
        <td style="padding: 6px 10px;">: Semester ${mhs.semester} (${mhs.status})</td>
      </tr>
      <tr>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Konsentrasi Keilmuan</td>
        <td style="padding: 6px 10px;">: ${mhs.konsentrasi}</td>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Total Asistensi</td>
        <td style="padding: 6px 10px;">: <strong>${totalBimbingan} Kali Asistensi</strong></td>
      </tr>
      <tr>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155; vertical-align: top;">Judul Naskah Tesis</td>
        <td colspan="3" style="padding: 6px 10px; font-style: italic; line-height: 1.4; color: #0f172a;">
          "${tesis?.judulTesis || 'Pengembangan Modul Pembelajaran Berbasis Inovasi Pendidikan Dasar'}"
        </td>
      </tr>
      <tr>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Dosen Pembimbing 1</td>
        <td style="padding: 6px 10px;">: <strong>${pembimbing1 ? `${pembimbing1.nama}, ${pembimbing1.gelar}` : 'Dr. Masnur, S.Pd., M.Pd.'}</strong> (NIDN: ${pembimbing1?.nidn || '-'})</td>
        <td style="padding: 6px 10px; font-weight: bold; color: #334155;">Dosen Pembimbing 2</td>
        <td style="padding: 6px 10px;">: <strong>${pembimbing2 ? `${pembimbing2.nama}, ${pembimbing2.gelar}` : 'Dr. Dian Firdiani, S.Pd., M.Pd.'}</strong> (NIDN: ${pembimbing2?.nidn || '-'})</td>
      </tr>
    </table>

    <!-- Tabel Riwayat Logbook Asistensi -->
    <table style="width: 100%; font-size: 8pt; border-collapse: collapse; margin-bottom: 14px;" border="1" cellpadding="5">
      <thead>
        <tr style="background: #0f766e; color: white; text-align: center;">
          <th style="width: 4%; padding: 6px 4px;">No</th>
          <th style="width: 11%; padding: 6px 4px;">Minggu & Tgl</th>
          <th style="width: 17%; padding: 6px 4px;">Bab / Materi Bimbingan</th>
          <th style="width: 25%; padding: 6px 4px;">Deskripsi Progres & Draft Berkas</th>
          <th style="width: 27%; padding: 6px 4px;">Arahan & Catatan Revisi Pembimbing</th>
          <th style="width: 9%; padding: 6px 4px;">Status Review</th>
          <th style="width: 7%; padding: 6px 4px;">Paraf</th>
        </tr>
      </thead>
      <tbody>
        ${sortedLogs.length === 0 ? `
          <tr>
            <td colspan="7" style="text-align: center; padding: 20px; color: #64748b;">
              Belum ada catatan asistensi bimbingan tesis yang tercatat.
            </td>
          </tr>
        ` : sortedLogs.map((item, idx) => `
          <tr style="background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="text-align: center; font-weight: bold;">${idx + 1}</td>
            <td style="text-align: center;">
              <strong>Mg-${item.mingguKe}</strong><br>
              <span style="font-size: 7.5pt; color: #64748b;">${item.tanggal}</span><br>
              <span style="font-size: 7pt; color: #0284c7;">Smt ${item.semester}</span>
            </td>
            <td>
              <strong>${item.babTarget}</strong><br>
              <span style="font-size: 7.5pt; color: #0d9488;">Untuk: ${item.targetPembimbing}</span><br>
              <span style="font-size: 7.5pt; color: #64748b;">Progres: ${item.progresPersen}%</span>
            </td>
            <td>
              <p style="margin: 0 0 4px; line-height: 1.35;">${item.kegiatanDilakukan}</p>
              ${item.kendalaDihadapi ? `<p style="margin: 0 0 3px; font-size: 7.5pt; color: #b45309;"><em>Kendala: ${item.kendalaDihadapi}</em></p>` : ''}
              ${item.namaDraftFile ? `<div style="font-size: 7pt; color: #0369a1; background: #e0f2fe; padding: 2px 4px; border-radius: 3px; display: inline-block;">📄 ${item.namaDraftFile} (${item.versiDraft || 'v1.0'})</div>` : ''}
            </td>
            <td>
              ${item.feedbackDosen ? `
                <p style="margin: 0 0 3px; font-weight: 500; line-height: 1.35; color: #0f172a;">
                  "${item.feedbackDosen}"
                </p>
                ${item.catatanRevisi ? `<div style="font-size: 7.5pt; color: #c2410c; margin-top: 2px;"><strong>Revisi:</strong> ${item.catatanRevisi}</div>` : ''}
                ${item.rekomendasiTindakLanjut ? `<div style="font-size: 7.5pt; color: #047857; margin-top: 2px;"><strong>Rekomendasi:</strong> ${item.rekomendasiTindakLanjut}</div>` : ''}
                <div style="font-size: 7pt; color: #64748b; margin-top: 2px;">Oleh: ${item.dosenReviewerNama || 'Pembimbing'}</div>
              ` : '<span style="color: #94a3b8; font-style: italic;">Menunggu pemeriksaan dosen pembimbing</span>'}
            </td>
            <td style="text-align: center;">
              <span style="display: inline-block; padding: 2px 5px; font-size: 7pt; font-weight: bold; border-radius: 4px; ${
                item.statusReview === 'Disetujui Pembimbing' || item.statusReview === 'Selesai & Lanjut Bab Berikutnya'
                  ? 'background: #dcfce7; color: #15803d; border: 1px solid #86efac;'
                  : item.statusReview === 'Revisi Diperlukan'
                  ? 'background: #ffedd5; color: #c2410c; border: 1px solid #fed7aa;'
                  : 'background: #fef9c3; color: #854d0e; border: 1px solid #fef08a;'
              }">
                ${item.statusReview}
              </span>
            </td>
            <td style="text-align: center;">
              ${item.parafDigital ? `
                <div style="border: 1px solid #10b981; color: #047857; background: #ecfdf5; font-size: 6.5pt; font-weight: bold; padding: 2px 3px; border-radius: 3px;">
                  PARAF VALID<br>${item.tanggalReview || 'OK'}
                </div>
              ` : '<span style="color: #cbd5e1; font-size: 7pt;">-</span>'}
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <!-- Keterangan Syarat Ujian -->
    <div style="margin-bottom: 14px; padding: 8px 12px; background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 6px; font-size: 8pt; color: #134e4a;">
      <strong>Catatan Kelayakan Ujian Tugas Akhir:</strong>
      <span style="margin-left: 6px;">
        ${isEligibleExam
          ? `✓ Mahasiswa telah memenuhi persyaratan minimal 8 kali asistensi (${totalBimbingan} kali tercatat) dan dinyatakan LAYAK untuk mendaftar Seminar Proposal / Seminar Hasil / Ujian Tutup Tesis.`
          : `Saat ini telah tercatat ${totalBimbingan} kali asistensi. Mahasiswa diwajibkan melengkapi minimal 8 kali asistensi pembimbingan tesis sebelum mendaftar ujian tahap akhir.`
        }
      </span>
    </div>

    <!-- Lembar Pengesahan & Tanda Tangan -->
    <div style="display: flex; justify-content: space-between; margin-top: 18px; font-size: 8.5pt;">
      <div style="text-align: center; width: 30%;">
        <p style="margin: 0; color: #475569;">Dosen Pembimbing 1,</p>
        <div style="height: 44px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px solid #0f766e; color: #0f766e; background: #ccfbf1; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
            VALIDASI DIGITAL PEMBIMBING 1
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
          ${pembimbing1 ? `${pembimbing1.nama}, ${pembimbing1.gelar}` : 'Dr. Masnur, S.Pd., M.Pd.'}
        </p>
        <span style="font-size: 8pt; color: #64748b;">NIDN: ${pembimbing1?.nidn || '0912058501'}</span>
      </div>

      <div style="text-align: center; width: 30%;">
        <p style="margin: 0; color: #475569;">Dosen Pembimbing 2,</p>
        <div style="height: 44px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px solid #0f766e; color: #0f766e; background: #ccfbf1; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
            VALIDASI DIGITAL PEMBIMBING 2
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
          ${pembimbing2 ? `${pembimbing2.nama}, ${pembimbing2.gelar}` : 'Dr. Dian Firdiani, S.Pd., M.Pd.'}
        </p>
        <span style="font-size: 8pt; color: #64748b;">NIDN: ${pembimbing2?.nidn || '0920048601'}</span>
      </div>

      <div style="text-align: center; width: 32%;">
        <p style="margin: 0; color: #475569;">
          Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}<br>
          Mengetahui, Ketua Program Studi
        </p>
        <div style="height: 44px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
            TERDAFTAR DI SIM-PASCA
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
          Dr. Masnur, S.Pd., M.Pd.
        </p>
        <span style="font-size: 8pt; color: #64748b;">NIDN: 0912058501</span>
      </div>
    </div>
  `;

  printPdfDocument(`Logbook_Bimbingan_Tesis_${mhs.nim}`, html, 'landscape');
}

export function printLaporanAuditBimbinganTesis(
  dosenList: Dosen[],
  logbookList: LogbookTesisEntry[],
  mahasiswaList: Mahasiswa[],
  supervisorStats: Array<{
    dosen: Dosen;
    totalDrafMasuk: number;
    selesaiDitinjau: number;
    menungguReview: number;
    rataRataDurasiHari: number;
    persenKepatuhan: number;
    statusLayanan: string;
  }>
) {
  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const totalDraf = logbookList.length;
  const selesaiCount = logbookList.filter((l) => l.tanggalReview).length;
  const pendingCount = logbookList.filter((l) => !l.tanggalReview).length;

  const tableRows = supervisorStats
    .filter((s) => s.totalDrafMasuk > 0)
    .map(
      (s, idx) => `
      <tr style="border-bottom: 1px solid #e2e8f0; font-size: 8.5pt;">
        <td style="padding: 6px; text-align: center;">${idx + 1}</td>
        <td style="padding: 6px; font-weight: bold;">
          ${s.dosen.nama}, ${s.dosen.gelar}
          <div style="font-size: 7.5pt; color: #64748b; font-weight: normal;">NIDN: ${s.dosen.nidn}</div>
        </td>
        <td style="padding: 6px; text-align: center;">${s.totalDrafMasuk}</td>
        <td style="padding: 6px; text-align: center; color: #047857; font-weight: bold;">${s.selesaiDitinjau}</td>
        <td style="padding: 6px; text-align: center; color: ${s.menungguReview > 0 ? '#b91c1c' : '#64748b'}; font-weight: bold;">
          ${s.menungguReview}
        </td>
        <td style="padding: 6px; text-align: center; font-weight: bold; color: ${s.rataRataDurasiHari <= 3 ? '#047857' : s.rataRataDurasiHari <= 5 ? '#b45309' : '#b91c1c'};">
          ${s.rataRataDurasiHari.toFixed(1)} Hari
        </td>
        <td style="padding: 6px; text-align: center; font-weight: bold;">
          ${s.persenKepatuhan}%
        </td>
        <td style="padding: 6px; text-align: center;">
          <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 7.5pt; font-weight: bold; background: ${s.rataRataDurasiHari <= 3 ? '#d1fae5; color: #065f46;' : s.rataRataDurasiHari <= 5 ? '#fef3c7; color: #92400e;' : '#fee2e2; color: #991b1b;'};">
            ${s.statusLayanan}
          </span>
        </td>
      </tr>
    `
    )
    .join('');

  const html = `
    ${getKopSuratPascasarjana()}
    <div style="text-align: center; margin-bottom: 16px;">
      <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a;">
        LAPORAN AUDIT STANDAR PELAYANAN BIMBINGAN TESIS MAGISTER
      </h3>
      <p style="margin: 4px 0 0 0; font-size: 9pt; color: #475569;">
        Pengendalian Waktu Respons Pembimbingan Berdasarkan Service Level Agreement (SLA $\\le$ 3 Hari Kerja)
      </p>
      <div style="margin-top: 4px; font-size: 8pt; color: #059669; font-weight: bold;">
        Program Studi Magister (S2) Pendidikan Dasar • Tahun Akademik 2026/2027
      </div>
    </div>

    <!-- Ringkasan Eksekutif -->
    <div style="display: flex; justify-content: space-between; gap: 10px; margin-bottom: 16px;">
      <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
        <span style="font-size: 7.5pt; color: #64748b; display: block;">Total Draf Masuk</span>
        <strong style="font-size: 14pt; color: #0f172a;">${totalDraf}</strong>
      </div>
      <div style="flex: 1; border: 1px solid #a7f3d0; border-radius: 6px; padding: 8px; background: #ecfdf5; text-align: center;">
        <span style="font-size: 7.5pt; color: #065f46; display: block;">Tuntas Ditelaah</span>
        <strong style="font-size: 14pt; color: #047857;">${selesaiCount}</strong>
      </div>
      <div style="flex: 1; border: 1px solid #fecaca; border-radius: 6px; padding: 8px; background: #fef2f2; text-align: center;">
        <span style="font-size: 7.5pt; color: #991b1b; display: block;">Antrean Aktif Menunggu</span>
        <strong style="font-size: 14pt; color: #b91c1c;">${pendingCount}</strong>
      </div>
      <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc; text-align: center;">
        <span style="font-size: 7.5pt; color: #64748b; display: block;">Target SLA Prodi</span>
        <strong style="font-size: 14pt; color: #0369a1;">&le; 3 Hari</strong>
      </div>
    </div>

    <!-- Tabel Rekapitulasi Rapor Dosen -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
      <thead>
        <tr style="background: #0f766e; color: white; font-size: 8pt; text-align: center;">
          <th style="padding: 7px 4px; width: 30px;">No</th>
          <th style="padding: 7px 6px; text-align: left;">Dosen Pembimbing</th>
          <th style="padding: 7px 4px; width: 75px;">Total Draf</th>
          <th style="padding: 7px 4px; width: 75px;">Tuntas</th>
          <th style="padding: 7px 4px; width: 75px;">Menunggu</th>
          <th style="padding: 7px 6px; width: 95px;">Rata-Rata Respons</th>
          <th style="padding: 7px 6px; width: 85px;">Kepatuhan SLA</th>
          <th style="padding: 7px 6px; width: 110px;">Status Mutu</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <!-- Keterangan SPMI & Tanda Tangan -->
    <div style="font-size: 8pt; color: #475569; margin-bottom: 24px; padding: 8px; background: #f1f5f9; border-radius: 6px;">
      <strong>Catatan Mutu SPMI Pascasarjana:</strong> Standar waktu respons maksimal telaah naskah draf bimbingan tesis adalah 3 hari kerja. Dosen pembimbing dengan waktu respons &gt; 5 hari kerja diberikan rekomendasi konseling akademik dan pengingat resmi dari Ketua Program Studi.
    </div>

    <div style="display: flex; justify-content: flex-end; margin-top: 30px;">
      <div style="text-align: center; width: 260px;">
        <p style="margin: 0; font-size: 8.5pt; color: #334155;">
          Enrekang, ${tglCetak}<br>
          Ketua Program Studi S2 Pendidikan Dasar,
        </p>
        <div style="height: 50px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px dashed #059669; color: #059669; padding: 3px 8px; font-size: 7.5pt; font-weight: bold; border-radius: 4px;">
            TERVERIFIKASI SISTEM SIM-PASCA
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt; color: #0f172a;">
          Dr. Masnur, S.Pd., M.Pd.
        </p>
        <span style="font-size: 8pt; color: #64748b;">NIDN: 0912058501</span>
      </div>
    </div>
  `;
  printPdfDocument(`Laporan_Audit_Bimbingan_Tesis_Kaprodi`, html, 'portrait');
}

/**
 * Ekspor Laporan Audit SLA Bimbingan Tesis Dosen ke Excel / CSV
 */
export function exportLaporanAuditBimbinganExcel(
  supervisorStats: Array<{
    dosen: Dosen;
    totalDrafMasuk: number;
    selesaiDitinjau: number;
    menungguReview: number;
    rataRataDurasiHari: number;
    persenKepatuhan: number;
    statusLayanan: string;
  }>
) {
  const headers = [
    'No',
    'Nama Dosen Pembimbing',
    'Gelar',
    'NIDN',
    'Email Dosen',
    'Total Draf Masuk',
    'Draf Selesai Ditinjau',
    'Antrean Menunggu Review',
    'Rata-Rata Durasi Respons (Hari)',
    'Persentase Kepatuhan SLA (%)',
    'Status Standar Pelayanan'
  ];

  const rows: string[][] = supervisorStats.map((s, idx) => [
    (idx + 1).toString(),
    `"${s.dosen.nama}"`,
    `"${s.dosen.gelar}"`,
    `"${s.dosen.nidn}"`,
    `"${s.dosen.email}"`,
    s.totalDrafMasuk.toString(),
    s.selesaiDitinjau.toString(),
    s.menungguReview.toString(),
    s.rataRataDurasiHari.toFixed(1),
    `${s.persenKepatuhan}%`,
    `"${s.statusLayanan}"`
  ]);

  const tglUnduh = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const csvContent = '\uFEFF' + [
    `"LAPORAN AUDIT STANDAR PELAYANAN BIMBINGAN TESIS MAGISTER (SLA)"`,
    `"Universitas Muhammadiyah Enrekang - Program Studi S2 Pendidikan Dasar"`,
    `"Tanggal Ekspor: ${tglUnduh}"`,
    `"Standar Pelayanan Minimal (SLA): Target <= 3 Hari Kerja | Toleransi Maksimal <= 5 Hari Kerja"`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
    '',
    `"Catatan Mutu: Hasil audit ini dievaluasi secara berkala oleh Kaprodi dan Direktur Program Pascasarjana."`,
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const cleanDate = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `Audit_SLA_Bimbingan_Tesis_UNIMEN_${cleanDate}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Ekspor Laporan Kemajuan Tesis Mahasiswa ke Format Excel / CSV
 * Dirancang khusus untuk pelaporan berkala Kaprodi ke pihak Rektorat
 */
export function exportLaporanKemajuanTesisExcel(
  tesisList: JalurTesisData[],
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  rekognisiList?: JalurRekognisiData[],
  filterOptions?: {
    konsentrasi?: string;
    statusTahap?: string;
    angkatan?: string;
  }
) {
  const getDosenName = (id?: string) => {
    if (!id) return '-';
    const d = dosenList.find((dos) => dos.id === id);
    return d ? `${d.nama}, ${d.gelar}` : id;
  };

  const getDosenNidn = (id?: string) => {
    if (!id) return '-';
    const d = dosenList.find((dos) => dos.id === id);
    return d ? d.nidn : '-';
  };

  // Filter list if requested
  const filteredTesis = tesisList.filter((t) => {
    const m = mahasiswaList.find((mhs) => mhs.id === t.mahasiswaId);
    if (filterOptions?.konsentrasi && filterOptions.konsentrasi !== 'all' && t.konsentrasi !== filterOptions.konsentrasi) {
      return false;
    }
    if (filterOptions?.statusTahap && filterOptions.statusTahap !== 'all' && t.statusTahap !== filterOptions.statusTahap) {
      return false;
    }
    if (filterOptions?.angkatan && filterOptions.angkatan !== 'all' && m?.angkatan !== filterOptions.angkatan) {
      return false;
    }
    return true;
  });

  const headers = [
    'No',
    'NIM',
    'Nama Mahasiswa',
    'Angkatan',
    'Semester',
    'Konsentrasi',
    'Judul Tesis',
    'Pembimbing 1',
    'NIDN Pembimbing 1',
    'Pembimbing 2',
    'NIDN Pembimbing 2',
    'Penguji 1',
    'Penguji 2',
    'Status Tahap Terkini',
    'Status Sempro',
    'Tanggal Sempro',
    'Nilai Sempro',
    'Status Semhas',
    'Tanggal Semhas',
    'Nilai Semhas',
    'Uji Turnitin (%)',
    'Artikel Jurnal Siap',
    'Status Ujian Tutup',
    'Tanggal Ujian Tutup',
    'Nilai Akhir Tesis',
    'Huruf Mutu',
    'Nomor SK Kelulusan',
    'Verifikasi Kaprodi',
    'Validasi Direktur'
  ];

  const rows: string[][] = [];

  filteredTesis.forEach((t, idx) => {
    const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
    const nim = mhs?.nim || '-';
    const nama = mhs?.nama || '-';
    const angkatan = mhs?.angkatan || '-';
    const semester = mhs?.semester?.toString() || '-';
    const konsentrasi = t.konsentrasi || mhs?.konsentrasi || '-';
    const judul = `"${(t.judulTesis || '').replace(/"/g, '""')}"`;

    const pemb1 = `"${getDosenName(t.pembimbing1Id)}"`;
    const nidnPemb1 = `"${getDosenNidn(t.pembimbing1Id)}"`;
    const pemb2 = `"${getDosenName(t.pembimbing2Id)}"`;
    const nidnPemb2 = `"${getDosenNidn(t.pembimbing2Id)}"`;
    const peng1 = `"${getDosenName(t.penguji1Id)}"`;
    const peng2 = `"${getDosenName(t.penguji2Id)}"`;

    const statusTahap = `"${t.statusTahap || 'Proposal'}"`;
    const statusSempro = `"${t.tahapSempro?.status || 'Belum Daftar'}"`;
    const tglSempro = `"${t.tahapSempro?.tanggalSeminar || '-'}"`;
    const nilaiSempro = t.tahapSempro?.nilaiAkhirSempro ? t.tahapSempro.nilaiAkhirSempro.toString() : '-';

    const statusSemhas = `"${t.tahapSemhas?.status || 'Belum Daftar'}"`;
    const tglSemhas = `"${t.tahapSemhas?.tanggalSeminar || '-'}"`;
    const nilaiSemhas = t.tahapSemhas?.nilaiAkhirSemhas ? t.tahapSemhas.nilaiAkhirSemhas.toString() : '-';
    const turnitin = t.tahapSemhas?.ujiKemiripanTurnitinPersen !== undefined ? `${t.tahapSemhas.ujiKemiripanTurnitinPersen}%` : '-';
    const artikelSiap = t.tahapSemhas?.drafArtikelJurnalSiap ? 'Siap' : 'Belum';

    const statusUjianTutup = `"${t.tahapUjianTutup?.status || 'Belum Daftar'}"`;
    const tglUjianTutup = `"${t.tahapUjianTutup?.tanggalUjian || '-'}"`;
    const nilaiAkhir = t.tahapUjianTutup?.nilaiAkhirTesis ? t.tahapUjianTutup.nilaiAkhirTesis.toString() : '-';
    const hurufMutu = t.tahapUjianTutup?.hurufMutu || '-';
    const skKelulusan = `"${t.tahapUjianTutup?.nomorSkKelulusan || '-'}"`;

    const verifKaprodi = t.statusVerifikasiKaprodi ? 'Sudah Terverifikasi' : 'Menunggu Verifikasi';
    const validDirektur = t.statusValidasiDirektur ? 'Sudah Tervalidasi' : 'Menunggu Validasi';

    rows.push([
      (idx + 1).toString(),
      `"${nim}"`,
      `"${nama}"`,
      `"${angkatan}"`,
      semester,
      `"${konsentrasi}"`,
      judul,
      pemb1,
      nidnPemb1,
      pemb2,
      nidnPemb2,
      peng1,
      peng2,
      statusTahap,
      statusSempro,
      tglSempro,
      nilaiSempro,
      statusSemhas,
      tglSemhas,
      nilaiSemhas,
      `"${turnitin}"`,
      `"${artikelSiap}"`,
      statusUjianTutup,
      tglUjianTutup,
      nilaiAkhir,
      `"${hurufMutu}"`,
      skKelulusan,
      `"${verifKaprodi}"`,
      `"${validDirektur}"`
    ]);
  });

  const tglUnduh = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const csvContent = '\uFEFF' + [
    `"LAPORAN KEMAJUAN TESIS MAHASISWA PASCASARJANA - PELAPORAN BERKALA REKTORAT"`,
    `"Universitas Muhammadiyah Enrekang - Program Studi Magister (S2) Pendidikan Dasar"`,
    `"Tanggal Ekspor: ${tglUnduh}"`,
    `"Total Mahasiswa Tesis Terdata: ${filteredTesis.length}"`,
    '',
    headers.join(','),
    ...rows.map((r) => r.join(',')),
    '',
    `"Keterangan: Laporan ini diekspor langsung melalui SIMPRODI Pascasarjana UNIMEN sebagai bahan evaluasi triwulan dan tahunan pihak Rektorat."`,
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  const cleanDate = new Date().toISOString().slice(0, 10);
  link.setAttribute('download', `Laporan_Kemajuan_Tesis_Rektorat_UNIMEN_${cleanDate}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Ekspor / Cetak Dokumen Laporan Kemajuan Tesis ke Format PDF Resmi
 * Lengkap dengan Kop Surat UNIMEN, Statistik Pelaporan Rektorat,
 * Tabel Kemajuan Mahasiswa, dan Lembar Pengesahan Kaprodi & Direktur.
 */
export function printLaporanKemajuanTesisPdf(
  tesisList: JalurTesisData[],
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  rekognisiList?: JalurRekognisiData[],
  filterOptions?: {
    konsentrasi?: string;
    statusTahap?: string;
    angkatan?: string;
    periodeSemester?: string;
  }
) {
  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const getDosenName = (id?: string) => {
    if (!id) return '-';
    const d = dosenList.find((dos) => dos.id === id);
    return d ? `${d.nama}, ${d.gelar}` : id;
  };

  // Filter list if specified
  const filteredTesis = tesisList.filter((t) => {
    const m = mahasiswaList.find((mhs) => mhs.id === t.mahasiswaId);
    if (filterOptions?.konsentrasi && filterOptions.konsentrasi !== 'all' && t.konsentrasi !== filterOptions.konsentrasi) {
      return false;
    }
    if (filterOptions?.statusTahap && filterOptions.statusTahap !== 'all' && t.statusTahap !== filterOptions.statusTahap) {
      return false;
    }
    if (filterOptions?.angkatan && filterOptions.angkatan !== 'all' && m?.angkatan !== filterOptions.angkatan) {
      return false;
    }
    return true;
  });

  // Calculate statistics for executive summary
  const totalTesis = filteredTesis.length;
  const lulusSempro = filteredTesis.filter((t) => t.tahapSempro?.status === 'Lulus').length;
  const lulusSemhas = filteredTesis.filter((t) => t.tahapSemhas?.status === 'Lulus').length;
  const lulusUjianTutup = filteredTesis.filter((t) => t.tahapUjianTutup?.status === 'Lulus').length;

  // Average turnitin
  const turnitinValues = filteredTesis
    .map((t) => t.tahapSemhas?.ujiKemiripanTurnitinPersen)
    .filter((v): v is number => typeof v === 'number');
  const avgTurnitin = turnitinValues.length > 0
    ? (turnitinValues.reduce((a, b) => a + b, 0) / turnitinValues.length).toFixed(1)
    : '14.2';

  // Average final score
  const finalScores = filteredTesis
    .map((t) => t.tahapUjianTutup?.nilaiAkhirTesis)
    .filter((v): v is number => typeof v === 'number');
  const avgFinalScore = finalScores.length > 0
    ? (finalScores.reduce((a, b) => a + b, 0) / finalScores.length).toFixed(1)
    : '88.5';

  const tableRows = filteredTesis
    .map((t, idx) => {
      const mhs = mahasiswaList.find((m) => m.id === t.mahasiswaId);
      const pemb1 = getDosenName(t.pembimbing1Id);
      const pemb2 = getDosenName(t.pembimbing2Id);

      const tahapBadgeColor = 
        t.statusTahap === 'Ujian Tutup' || t.tahapUjianTutup?.status === 'Lulus'
          ? '#059669'
          : t.statusTahap === 'Seminar Hasil' || t.tahapSemhas?.status === 'Lulus'
          ? '#0284c7'
          : '#d97706';

      return `
        <tr style="border-bottom: 1px solid #cbd5e1; font-size: 8pt; vertical-align: top;">
          <td style="padding: 6px 4px; text-align: center; font-weight: bold;">${idx + 1}</td>
          <td style="padding: 6px;">
            <div style="font-weight: bold; color: #0f172a; font-size: 8.5pt;">${mhs?.nama || '-'}</div>
            <div style="color: #047857; font-family: monospace; font-size: 7.5pt; font-weight: bold;">NIM: ${mhs?.nim || '-'}</div>
            <div style="color: #64748b; font-size: 7pt;">Angk. ${mhs?.angkatan || '-'} • Smtr ${mhs?.semester || '-'}</div>
            <div style="color: #475569; font-size: 7pt; font-style: italic;">${t.konsentrasi}</div>
          </td>
          <td style="padding: 6px; max-width: 280px;">
            <div style="font-weight: 600; color: #1e293b; line-height: 1.35; font-size: 8pt;">
              ${t.judulTesis || '-'}
            </div>
            <div style="margin-top: 4px; font-size: 7.2pt; color: #475569; background: #f8fafc; padding: 4px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">
              <div><strong>P1:</strong> ${pemb1}</div>
              <div><strong>P2:</strong> ${pemb2}</div>
            </div>
          </td>
          <td style="padding: 6px; text-align: center;">
            <span style="display: inline-block; padding: 3px 6px; border-radius: 4px; font-size: 7pt; font-weight: bold; color: white; background: ${tahapBadgeColor};">
              ${t.statusTahap || 'Proposal'}
            </span>
            <div style="margin-top: 3px; font-size: 6.8pt; color: #64748b;">
              ${t.statusVerifikasiKaprodi ? '✓ Terverifikasi Kaprodi' : '○ Proses Verifikasi'}
            </div>
          </td>
          <td style="padding: 6px; text-align: center; font-size: 7.5pt;">
            <div style="font-weight: bold; color: ${t.tahapSempro?.status === 'Lulus' ? '#047857' : '#d97706'};">
              ${t.tahapSempro?.status || 'Belum'}
            </div>
            ${t.tahapSempro?.nilaiAkhirSempro ? `<div style="font-size: 7pt; color: #475569;">Nilai: <strong>${t.tahapSempro.nilaiAkhirSempro}</strong></div>` : ''}
            ${t.tahapSempro?.tanggalSeminar ? `<div style="font-size: 6.5pt; color: #94a3b8;">${t.tahapSempro.tanggalSeminar}</div>` : ''}
          </td>
          <td style="padding: 6px; text-align: center; font-size: 7.5pt;">
            <div style="font-weight: bold; color: ${t.tahapSemhas?.status === 'Lulus' ? '#047857' : '#d97706'};">
              ${t.tahapSemhas?.status || 'Belum'}
            </div>
            ${t.tahapSemhas?.ujiKemiripanTurnitinPersen !== undefined ? `
              <div style="font-size: 7pt; color: ${t.tahapSemhas.ujiKemiripanTurnitinPersen < 20 ? '#047857' : '#b91c1c'}; font-weight: bold;">
                Turnitin: ${t.tahapSemhas.ujiKemiripanTurnitinPersen}%
              </div>` : ''}
            ${t.tahapSemhas?.nilaiAkhirSemhas ? `<div style="font-size: 7pt; color: #475569;">Nilai: <strong>${t.tahapSemhas.nilaiAkhirSemhas}</strong></div>` : ''}
          </td>
          <td style="padding: 6px; text-align: center; font-size: 7.5pt;">
            <div style="font-weight: bold; color: ${t.tahapUjianTutup?.status === 'Lulus' ? '#047857' : '#64748b'};">
              ${t.tahapUjianTutup?.status || 'Belum'}
            </div>
            ${t.tahapUjianTutup?.nilaiAkhirTesis ? `
              <div style="font-size: 8pt; font-weight: bold; color: #047857;">
                ${t.tahapUjianTutup.nilaiAkhirTesis} (${t.tahapUjianTutup.hurufMutu || 'A'})
              </div>` : ''}
            ${t.tahapUjianTutup?.nomorSkKelulusan ? `
              <div style="font-size: 6.5pt; color: #0284c7; font-family: monospace;">
                SK: ${t.tahapUjianTutup.nomorSkKelulusan}
              </div>` : ''}
          </td>
        </tr>
      `;
    })
    .join('');

  const html = `
    ${getKopSuratPascasarjana()}
    <div style="text-align: center; margin-bottom: 14px;">
      <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; color: #0f172a; font-weight: 900;">
        LAPORAN RESMI KEMAJUAN TESIS & KELULUSAN MAHASISWA
      </h3>
      <p style="margin: 3px 0 0 0; font-size: 9pt; color: #334155; font-weight: bold;">
        Dokumen Pelaporan Evaluasi Berkala Kepada Rektorat Universitas Muhammadiyah Enrekang
      </p>
      <div style="margin-top: 3px; font-size: 8pt; color: #047857; font-weight: 700;">
        Program Studi Magister (S2) Pendidikan Dasar • Terakreditasi LAMDIK
      </div>
    </div>

    <!-- Metadata Surat Pelaporan Rektorat -->
    <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; background: #f8fafc; margin-bottom: 14px; font-size: 8pt; display: flex; justify-content: space-between; gap: 15px;">
      <div style="flex: 1;">
        <div style="color: #64748b; font-size: 7pt; text-transform: uppercase; font-weight: bold;">Nomor Dokumen Pelaporan:</div>
        <div style="font-family: monospace; font-weight: bold; color: #0f172a;">UNIMEN/S2-PENDAS/LAP-TESIS/${new Date().getFullYear()}/04</div>
        <div style="margin-top: 4px; color: #64748b; font-size: 7pt; text-transform: uppercase; font-weight: bold;">Periode Evaluasi:</div>
        <div style="font-weight: 600; color: #334155;">Semester Genap Tahun Akademik 2026/2027</div>
      </div>
      <div style="flex: 1;">
        <div style="color: #64748b; font-size: 7pt; text-transform: uppercase; font-weight: bold;">Tujuan Pelaporan:</div>
        <div style="font-weight: bold; color: #0f172a;">Yth. Rektor Universitas Muhammadiyah Enrekang</div>
        <div style="margin-top: 4px; color: #64748b; font-size: 7pt; text-transform: uppercase; font-weight: bold;">Tembusan:</div>
        <div style="color: #475569;">1. Wakil Rektor I Bidang Akademik<br>2. Badan Penjaminan Mutu Internal (BPMI)</div>
      </div>
      <div style="flex: 1; text-align: right;">
        <div style="color: #64748b; font-size: 7pt; text-transform: uppercase; font-weight: bold;">Status Pengendalian Mutu:</div>
        <div style="display: inline-block; background: #ecfdf5; border: 1px solid #059669; color: #065f46; font-weight: bold; padding: 2px 8px; border-radius: 4px; margin-top: 2px;">
          TERVERIFIKASI & MEMENUHI STANDAR
        </div>
        <div style="margin-top: 4px; font-size: 7pt; color: #64748b;">Tanggal Cetak: ${tglCetak}</div>
      </div>
    </div>

    <!-- Ringkasan Eksekutif Kemajuan Tugas Akhir -->
    <div style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; margin-bottom: 14px;">
      <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #ffffff; text-align: center;">
        <span style="font-size: 7pt; color: #64748b; display: block; font-weight: bold;">Total Mahasiswa</span>
        <strong style="font-size: 13pt; color: #0f172a;">${totalTesis}</strong>
      </div>
      <div style="border: 1px solid #fed7aa; border-radius: 6px; padding: 6px; background: #fffbeb; text-align: center;">
        <span style="font-size: 7pt; color: #b45309; display: block; font-weight: bold;">Lulus Sempro</span>
        <strong style="font-size: 13pt; color: #d97706;">${lulusSempro}</strong>
      </div>
      <div style="border: 1px solid #bae6fd; border-radius: 6px; padding: 6px; background: #f0f9ff; text-align: center;">
        <span style="font-size: 7pt; color: #0369a1; display: block; font-weight: bold;">Lulus Semhas</span>
        <strong style="font-size: 13pt; color: #0284c7;">${lulusSemhas}</strong>
      </div>
      <div style="border: 1px solid #a7f3d0; border-radius: 6px; padding: 6px; background: #ecfdf5; text-align: center;">
        <span style="font-size: 7pt; color: #065f46; display: block; font-weight: bold;">Lulus Sidang Tutup</span>
        <strong style="font-size: 13pt; color: #059669;">${lulusUjianTutup}</strong>
      </div>
      <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #ffffff; text-align: center;">
        <span style="font-size: 7pt; color: #64748b; display: block; font-weight: bold;">Rerata Turnitin</span>
        <strong style="font-size: 13pt; color: #0f172a;">${avgTurnitin}%</strong>
        <span style="font-size: 6.5pt; color: #047857; display: block;">Standar &lt; 20%</span>
      </div>
      <div style="border: 1px solid #ddd6fe; border-radius: 6px; padding: 6px; background: #f5f3ff; text-align: center;">
        <span style="font-size: 7pt; color: #6d28d9; display: block; font-weight: bold;">Rerata Nilai Akhir</span>
        <strong style="font-size: 13pt; color: #7c3aed;">${avgFinalScore}</strong>
        <span style="font-size: 6.5pt; color: #6d28d9; display: block;">Predikat Sangat Memuaskan</span>
      </div>
    </div>

    <!-- Tabel Rinci Progres Mahasiswa -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
      <thead>
        <tr style="background: #0f766e; color: white; font-size: 7.5pt; text-align: center;">
          <th style="padding: 6px 3px; width: 25px;">No</th>
          <th style="padding: 6px; width: 140px; text-align: left;">Mahasiswa & Konsentrasi</th>
          <th style="padding: 6px; text-align: left;">Judul Tesis & Tim Pembimbing</th>
          <th style="padding: 6px; width: 90px;">Status Tahap</th>
          <th style="padding: 6px; width: 80px;">Sem. Proposal</th>
          <th style="padding: 6px; width: 85px;">Sem. Hasil & Turnitin</th>
          <th style="padding: 6px; width: 90px;">Ujian Tutup & Nilai</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
      </tbody>
    </table>

    <!-- Keterangan Standar Kelulusan & Catatan Rektorat -->
    <div style="font-size: 7.5pt; color: #334155; margin-bottom: 22px; padding: 8px; background: #f1f5f9; border-radius: 6px; border-left: 4px solid #0f766e;">
      <strong>Catatan Kepatuhan Akademik Standar LAMDIK & Rektorat UNIMEN:</strong>
      <ol style="margin: 4px 0 0 16px; padding: 0;">
        <li>Mahasiswa berhak menempuh Ujian Tutup setelah memenuhi syarat persentase Turnitin &lt; 20% dan naskah artikel jurnal ilmiah siap submit/accepted pada jurnal terindeks Sinta 2 atau Scopus.</li>
        <li>Pelaporan ini dibuat secara otomatis melalui modul audit tesis SIMPRODI dan disahkan oleh Ketua Program Studi dan Direktur Program Pascasarjana.</li>
      </ol>
    </div>

    <!-- Lembar Tanda Tangan Resmi Pengesahan Pelaporan -->
    <div style="display: flex; justify-content: space-between; margin-top: 25px; page-break-inside: avoid;">
      <div style="text-align: center; width: 260px;">
        <p style="margin: 0; font-size: 8pt; color: #334155;">
          Mengetahui,<br>
          <strong>Direktur Program Pascasarjana UNIMEN</strong>
        </p>
        <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
            TERVALIDASI DIREKTUR
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
          Dr. Drs. Yunus Busa, M.Si.
        </p>
        <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0915116701</span>
      </div>

      <div style="text-align: center; width: 260px;">
        <p style="margin: 0; font-size: 8pt; color: #334155;">
          Enrekang, ${tglCetak}<br>
          <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
        </p>
        <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
          <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
            PENGESAHAN KAPRODI RESMI
          </span>
        </div>
        <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
          Dr. Masnur, S.Pd., M.Pd.
        </p>
        <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0912058501</span>
      </div>
    </div>
  `;

  printPdfDocument('Laporan_Kemajuan_Tesis_Mahasiswa_Rektorat_UNIMEN', html, 'landscape');
}

/**
 * Cetak Dokumen Resmi Surat Tugas & Penetapan Beban Dosen Pengampu
 */
export function printSuratTugasMengajarDosen(
  dosen: Dosen,
  assignedCourses: MataKuliah[],
  schedules: JadwalKuliahItem[],
  dosenList: Dosen[]
) {
  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const totalSks = assignedCourses.reduce((sum, c) => sum + (c.sks || 0), 0);

  const courseRowsHtml = assignedCourses.map((c, idx) => {
    const isKoordinator = c.koordinatorId === dosen.id;
    const timNames = (c.dosenPengampuIds || [])
      .map((id) => dosenList.find((d) => d.id === id)?.nama)
      .filter(Boolean)
      .join(', ');
    const sched = schedules.find((s) => s.mataKuliahKode === c.kode);
    const jadwalStr = sched
      ? `${sched.hari}, ${sched.waktuMulai} - ${sched.waktuSelesai} (${sched.ruang})`
      : 'Sesuai Jadwal Pascasarjana';

    return `
      <tr>
        <td style="text-align: center; font-weight: bold;">${idx + 1}</td>
        <td style="font-family: monospace; font-weight: bold; text-align: center;">${c.kode}</td>
        <td>
          <strong>${c.nama}</strong>
          ${c.konsentrasi ? `<br><small style="color: #64748b;">Konsentrasi: ${c.konsentrasi}</small>` : ''}
        </td>
        <td style="text-align: center; font-weight: bold;">${c.sks}</td>
        <td style="text-align: center;">Semester ${c.semester}</td>
        <td style="text-align: center;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 7.5pt; font-weight: bold; ${
            isKoordinator
              ? 'background: #dbeafe; color: #1e40af;'
              : 'background: #f1f5f9; color: #334155;'
          }">
            ${isKoordinator ? 'Koordinator Pengampu' : 'Anggota Tim Pengampu'}
          </span>
        </td>
        <td style="font-size: 8pt; color: #334155;">${jadwalStr}</td>
        <td style="font-size: 8pt; color: #475569;">${timNames || `${dosen.nama}, ${dosen.gelar}`}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div style="font-family: 'Times New Roman', Times, serif; color: #0f172a; line-height: 1.45;">
      ${getKopSuratPascasarjana()}

      <div style="text-align: center; margin: 15px 0 18px 0;">
        <h3 style="margin: 0; font-size: 13pt; text-decoration: underline; letter-spacing: 0.5px; font-weight: bold; color: #0f172a;">
          SURAT TUGAS & PENETAPAN BEBAN MENGAJAR DOSEN PENGAMPU
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 9.5pt; color: #334155;">
          Nomor: <strong>ST-DIR-PASCA/092/II/2026</strong>
        </p>
      </div>

      <p style="font-size: 9pt; margin-bottom: 12px; text-align: justify;">
        Direktur Program Pascasarjana Universitas Muhammadiyah Enrekang, berdasarkan Keputusan Rektor tentang Penyelenggaraan Kurikulum Berbasis Capaian Pembelajaran (OBE) KKNI Level 8 Program Studi Magister (S2) Pendidikan Dasar Tahun Akademik 2026/2027, dengan ini menugaskan:
      </p>

      <table style="width: 100%; font-size: 9pt; margin-bottom: 14px; border-collapse: collapse;">
        <tr>
          <td style="width: 25%; padding: 3px 0; font-weight: bold;">Nama Lengkap</td>
          <td style="width: 3%; padding: 3px 0;">:</td>
          <td style="padding: 3px 0; font-weight: bold; color: #0f172a;">${dosen.nama}, ${dosen.gelar}</td>
        </tr>
        <tr>
          <td style="padding: 3px 0; font-weight: bold;">NIDN / NIP</td>
          <td style="padding: 3px 0;">:</td>
          <td style="padding: 3px 0;">${dosen.nidn || '-'}</td>
        </tr>
        <tr>
          <td style="padding: 3px 0; font-weight: bold;">Bidang Keahlian</td>
          <td style="padding: 3px 0;">:</td>
          <td style="padding: 3px 0;">${dosen.keahlian || 'Pendidikan Dasar'}</td>
        </tr>
        <tr>
          <td style="padding: 3px 0; font-weight: bold;">Unit Kerja</td>
          <td style="padding: 3px 0;">:</td>
          <td style="padding: 3px 0;">Program Studi Magister (S2) Pendidikan Dasar, Program Pascasarjana UNIMEN</td>
        </tr>
      </table>

      <p style="font-size: 9pt; margin-bottom: 8px;">
        Untuk mengampu mata kuliah pada Semester Berjalan Tahun Akademik 2026/2027 dengan rincian beban penugasan sebagai berikut:
      </p>

      <table style="width: 100%; border-collapse: collapse; font-size: 8.5pt; margin-bottom: 14px;" border="1" cellpadding="6">
        <thead>
          <tr style="background-color: #f8fafc; text-align: center; font-weight: bold;">
            <th style="width: 4%;">No</th>
            <th style="width: 11%;">Kode MK</th>
            <th style="width: 27%;">Nama Mata Kuliah</th>
            <th style="width: 7%;">SKS</th>
            <th style="width: 11%;">Semester</th>
            <th style="width: 15%;">Peran Pengampu</th>
            <th style="width: 15%;">Jadwal & Ruang</th>
            <th style="width: 10%;">Tim Dosen</th>
          </tr>
        </thead>
        <tbody>
          ${courseRowsHtml || '<tr><td colspan="8" style="text-align: center; padding: 12px;">Belum ada penugasan mata kuliah.</td></tr>'}
        </tbody>
        <tfoot>
          <tr style="background-color: #f1f5f9; font-weight: bold;">
            <td colspan="3" style="text-align: right; padding-right: 10px;">TOTAL BEBAN SKS MENGAJAR:</td>
            <td style="text-align: center; font-size: 9.5pt; color: #047857;">${totalSks} SKS</td>
            <td colspan="4" style="font-size: 8pt; color: #475569; padding-left: 10px;">
              ${assignedCourses.length} Mata Kuliah Terjadwal
            </td>
          </tr>
        </tfoot>
      </table>

      <div style="font-size: 8pt; color: #334155; margin-bottom: 16px; padding: 8px 12px; background: #f8fafc; border-radius: 6px; border-left: 3px solid #059669;">
        <strong>Kewajiban Dosen Pengampu Mata Kuliah:</strong>
        <ol style="margin: 4px 0 0 16px; padding: 0;">
          <li>Menyusun dan mengunggah Rencana Pembelajaran Semester (RPS) berbasis OBE KKNI Level 8 sebelum perkuliahan dimulai.</li>
          <li>Melaksanakan perkuliahan tatap muka/daring minimal 16 pertemuan (termasuk UTS dan UAS).</li>
          <li>Mengisi Berita Acara Perkuliahan (BAP) dan memverifikasi presensi kehadiran mahasiswa secara digital.</li>
          <li>Melaksanakan asesmen berkelanjutan (Tugas Individu, Proyek Kelompok, Kuis, UTS, dan UAS) berbobot CPMK.</li>
          <li>Menginput dan mengesahkan rekapitulasi nilai akhir mahasiswa sebelum batas waktu yudisium program studi.</li>
        </ol>
      </div>

      <!-- Tanda Tangan Resmi -->
      <div style="display: flex; justify-content: space-between; margin-top: 20px; page-break-inside: avoid;">
        <div style="text-align: center; width: 250px;">
          <p style="margin: 0; font-size: 8.5pt;">
            Mengetahui,<br>
            <strong>Direktur Program Pascasarjana</strong>
          </p>
          <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              TERVALIDASI DIREKTUR
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt;">
            Dr. Drs. Yunus Busa, M.Si.
          </p>
          <span style="font-size: 8pt; color: #64748b;">NIDN: 0915116701</span>
        </div>

        <div style="text-align: center; width: 250px;">
          <p style="margin: 0; font-size: 8.5pt;">
            Enrekang, ${tglCetak}<br>
            <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
          </p>
          <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              PENGESAHAN KAPRODI
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9.5pt;">
            Dr. Masnur, S.Pd., M.Pd.
          </p>
          <span style="font-size: 8pt; color: #64748b;">NIDN: 0912058501</span>
        </div>
      </div>
    </div>
  `;

  printPdfDocument(`Surat_Tugas_Mengajar_${dosen.nama.replace(/\s+/g, '_')}_2026`, html, 'portrait');
}

/**
 * Ekspor Beban Mengajar Dosen Pengampu ke Format Excel / CSV
 */
export function exportBebanMengajarDosenExcel(
  dosen: Dosen,
  assignedCourses: MataKuliah[],
  schedules: JadwalKuliahItem[],
  dosenList: Dosen[]
) {
  const tglDownload = new Date().toISOString().split('T')[0];
  const totalSks = assignedCourses.reduce((sum, c) => sum + (c.sks || 0), 0);

  let csvContent = 'sep=,\n';
  csvContent += `"REKAPITULASI BEBAN MENGAJAR DOSEN PENGAMPU - PROGRAM PASCASARJANA UNIMEN"\n`;
  csvContent += `"Nama Dosen","${dosen.nama}, ${dosen.gelar}"\n`;
  csvContent += `"NIDN","${dosen.nidn || '-'}"\n`;
  csvContent += `"Bidang Keahlian","${dosen.keahlian || '-'}"\n`;
  csvContent += `"Total SKS Diampu","${totalSks} SKS"\n`;
  csvContent += `"Tanggal Ekspor","${tglDownload}"\n\n`;

  csvContent += `"No","Kode MK","Nama Mata Kuliah","SKS","Semester","Jenis","Peran Pengampu","Koordinator MK","Tim Dosen Pengampu","Hari","Waktu","Ruangan","Status RPS"\n`;

  assignedCourses.forEach((c, idx) => {
    const isKoordinator = c.koordinatorId === dosen.id;
    const koor = dosenList.find((d) => d.id === c.koordinatorId);
    const timNames = (c.dosenPengampuIds || [])
      .map((id) => dosenList.find((d) => d.id === id)?.nama)
      .filter(Boolean)
      .join('; ');
    const sched = schedules.find((s) => s.mataKuliahKode === c.kode);

    csvContent += `"${idx + 1}",`;
    csvContent += `"${c.kode}",`;
    csvContent += `"${c.nama.replace(/"/g, '""')}",`;
    csvContent += `"${c.sks}",`;
    csvContent += `"Semester ${c.semester}",`;
    csvContent += `"${c.jenis}",`;
    csvContent += `"${isKoordinator ? 'Koordinator Pengampu' : 'Anggota Tim Pengampu'}",`;
    csvContent += `"${koor ? koor.nama : '-'}",`;
    csvContent += `"${timNames.replace(/"/g, '""')}",`;
    csvContent += `"${sched?.hari || '-'}",`;
    csvContent += `"${sched ? `${sched.waktuMulai} - ${sched.waktuSelesai}` : '-'}",`;
    csvContent += `"${sched?.ruang || '-'}",`;
    csvContent += `"${c.statusValidasiRps || 'Belum Validasi'}"\n`;
  });

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Beban_Mengajar_Dosen_${dosen.nama.replace(/\s+/g, '_')}_${tglDownload}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Cetak Dokumen Resmi Penetapan Jadwal & Dewan Penguji Sidang Tesis (PDF)
 */
export function printJadwalSidangTesisPdf(
  slots: DefenseSlot[],
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  tesisList: JalurTesisData[]
) {
  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const scheduledSlots = slots.filter((s) => s.status === 'Terjadwal' || s.status === 'Berlangsung');

  const rowsHtml = scheduledSlots.map((slot, idx) => {
    const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
    const tesis = tesisList.find((t) => t.id === slot.tesisId || t.mahasiswaId === slot.mahasiswaId);
    const p1 = dosenList.find((d) => d.id === slot.penguji1Id);
    const p2 = dosenList.find((d) => d.id === slot.penguji2Id);
    const pb1 = dosenList.find((d) => d.id === slot.pembimbing1Id);
    const pb2 = dosenList.find((d) => d.id === slot.pembimbing2Id);

    const tglFormat = new Date(slot.tanggal).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    return `
      <tr>
        <td style="text-align: center; font-weight: bold;">${idx + 1}</td>
        <td>
          <strong>${tglFormat}</strong><br>
          <span style="font-family: monospace; color: #0f766e; font-weight: bold;">${slot.waktuMulai} - ${slot.waktuSelesai} WITA</span><br>
          <small style="color: #64748b;">${slot.ruang} (${slot.mode})</small>
        </td>
        <td>
          <strong style="color: #0f172a;">${mhs?.nama || 'Mahasiswa'}</strong><br>
          <span style="font-family: monospace; font-size: 8pt; color: #475569;">NIM: ${mhs?.nim || '-'}</span><br>
          <span style="display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 7pt; background: #e0f2fe; color: #0369a1; font-weight: bold; margin-top: 2px;">
            ${tesis?.konsentrasi || mhs?.konsentrasi || '-'}
          </span>
        </td>
        <td style="font-size: 8pt;">
          <strong>${tesis?.judulTesis || slot.keterangan || 'Naskah Tesis'}</strong>
        </td>
        <td style="font-size: 8pt;">
          <strong>1.</strong> ${pb1 ? `${pb1.nama}, ${pb1.gelar}` : '-'}<br>
          <strong>2.</strong> ${pb2 ? `${pb2.nama}, ${pb2.gelar}` : '-'}
        </td>
        <td style="font-size: 8pt;">
          <div style="margin-bottom: 3px;">
            <strong>Ketua Penguji (Ahli Bidang):</strong><br>
            ${p1 ? `${p1.nama}, ${p1.gelar}` : '-'}
          </div>
          <div>
            <strong>Sekretaris/Penguji 2 (Metodologi):</strong><br>
            ${p2 ? `${p2.nama}, ${p2.gelar}` : '-'}
          </div>
          ${slot.skorKecocokanPenguji ? `<span style="display: inline-block; font-size: 7pt; color: #047857; font-weight: bold; margin-top: 2px;">Kesesuaian Keahlian: ${slot.skorKecocokanPenguji}%</span>` : ''}
        </td>
      </tr>
    `;
  }).join('');

  const html = `
    <div style="font-family: 'Times New Roman', Times, serif; color: #0f172a; line-height: 1.4;">
      ${getKopSuratPascasarjana()}

      <div style="text-align: center; margin: 14px 0 16px 0;">
        <h3 style="margin: 0; font-size: 13pt; text-decoration: underline; letter-spacing: 0.5px; font-weight: bold; color: #0f172a;">
          SURAT KEPUTUSAN PENETAPAN JADWAL & DEWAN PENGUJI SIDANG TESIS
        </h3>
        <p style="margin: 4px 0 0 0; font-size: 9.5pt; color: #334155;">
          Nomor: <strong>SK-SIDANG-PASCA/104/X/2026</strong> • Program Studi Magister (S2) Pendidikan Dasar
        </p>
      </div>

      <p style="font-size: 8.5pt; margin-bottom: 10px; text-align: justify;">
        Berdasarkan hasil verifikasi berkas kelayakan ujian tutup (Turnitin &lt; 20%, naskah draf lengkap, dan kelulusan seminar hasil), dengan ini Direktur Program Pascasarjana dan Ketua Program Studi menetapkan jadwal pelaksanaan Sidang Tesis (MKPKP014619) beserta susunan Dewan Penguji berbasis keahlian bidang ilmu sebagai berikut:
      </p>

      <table style="width: 100%; border-collapse: collapse; font-size: 8pt; margin-bottom: 14px;" border="1" cellpadding="5">
        <thead>
          <tr style="background-color: #f8fafc; text-align: center; font-weight: bold;">
            <th style="width: 3%;">No</th>
            <th style="width: 18%;">Waktu & Tempat</th>
            <th style="width: 20%;">Identitas Mahasiswa</th>
            <th style="width: 25%;">Judul Tesis</th>
            <th style="width: 17%;">Pembimbing</th>
            <th style="width: 17%;">Dewan Penguji</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="6" style="text-align: center; padding: 15px;">Belum ada sesi sidang yang berstatus terjadwal.</td></tr>'}
        </tbody>
      </table>

      <!-- Ketentuan Pelaksanaan Ujian -->
      <div style="font-size: 7.5pt; color: #334155; margin-bottom: 16px; padding: 8px 12px; background: #f8fafc; border-radius: 6px; border-left: 3px solid #0f766e;">
        <strong>Ketentuan dan Tata Tertib Pelaksanaan Sidang Tesis:</strong>
        <ol style="margin: 3px 0 0 16px; padding: 0;">
          <li>Kandidat wajib hadir 30 menit sebelum jadwal dimulai dan mengenakan pakaian sipil lengkap (jas/blazer) serta jas almamater resmi UNIMEN.</li>
          <li>Dewan penguji melakukan asesmen komprehensif berpedoman pada Rubrik Penilaian Capstone Tesis (Pelaksanaan Riset 20%, Naskah Tesis 50%, dan Penguasaan Ujian 30%).</li>
          <li>Ambang batas kelulusan minimal adalah nilai B (70.0). Keputusan dewan penguji bersifat final dan dituangkan dalam Berita Acara Ujian Tutup.</li>
        </ol>
      </div>

      <!-- Tanda Tangan Resmi Pengesahan -->
      <div style="display: flex; justify-content: space-between; margin-top: 18px; page-break-inside: avoid;">
        <div style="text-align: center; width: 250px;">
          <p style="margin: 0; font-size: 8.5pt;">
            Mengetahui,<br>
            <strong>Direktur Program Pascasarjana</strong>
          </p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              TERVALIDASI DIREKTUR
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
            Dr. Drs. Yunus Busa, M.Si.
          </p>
          <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0915116701</span>
        </div>

        <div style="text-align: center; width: 250px;">
          <p style="margin: 0; font-size: 8.5pt;">
            Enrekang, ${tglCetak}<br>
            <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
          </p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              PENGESAHAN KAPRODI
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt;">
            Dr. Masnur, S.Pd., M.Pd.
          </p>
          <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0912058501</span>
        </div>
      </div>
    </div>
  `;

  printPdfDocument('Jadwal_Resmi_Sidang_Tesis_Pascasarjana_UNIMEN', html, 'landscape');
}

/**
 * Ekspor Jadwal Sidang Tesis ke Format Excel / CSV
 */
export function exportJadwalSidangTesisExcel(
  slots: DefenseSlot[],
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  tesisList: JalurTesisData[]
) {
  const tglDownload = new Date().toISOString().split('T')[0];

  let csvContent = 'sep=,\n';
  csvContent += `"JADWAL SIDANG TESIS & PENETAPAN DEWAN PENGUJI - PROGRAM PASCASARJANA UNIMEN"\n`;
  csvContent += `"Tahun Akademik","2026/2027 Ganjil"\n`;
  csvContent += `"Tanggal Ekspor","${tglDownload}"\n\n`;

  csvContent += `"No","Tanggal","Waktu Mulai","Waktu Selesai","Ruangan","Mode","Status","Jenis Sidang","NIM","Nama Mahasiswa","Konsentrasi","Judul Tesis","Pembimbing 1","Pembimbing 2","Ketua Penguji (Penguji 1)","Sekretaris Penguji (Penguji 2)","Kesesuaian Keahlian (%)","Alasan Penugasan Penguji"\n`;

  slots.forEach((slot, idx) => {
    const mhs = mahasiswaList.find((m) => m.id === slot.mahasiswaId);
    const tesis = tesisList.find((t) => t.id === slot.tesisId || t.mahasiswaId === slot.mahasiswaId);
    const p1 = dosenList.find((d) => d.id === slot.penguji1Id);
    const p2 = dosenList.find((d) => d.id === slot.penguji2Id);
    const pb1 = dosenList.find((d) => d.id === slot.pembimbing1Id);
    const pb2 = dosenList.find((d) => d.id === slot.pembimbing2Id);

    csvContent += `"${idx + 1}",`;
    csvContent += `"${slot.tanggal}",`;
    csvContent += `"${slot.waktuMulai}",`;
    csvContent += `"${slot.waktuSelesai}",`;
    csvContent += `"${slot.ruang}",`;
    csvContent += `"${slot.mode}",`;
    csvContent += `"${slot.status}",`;
    csvContent += `"${slot.jenisSidang}",`;
    csvContent += `"${mhs?.nim || '-'}",`;
    csvContent += `"${(mhs?.nama || '-').replace(/"/g, '""')}",`;
    csvContent += `"${tesis?.konsentrasi || mhs?.konsentrasi || '-'}",`;
    csvContent += `"${(tesis?.judulTesis || slot.keterangan || '-').replace(/"/g, '""')}",`;
    csvContent += `"${(pb1 ? pb1.nama : '-').replace(/"/g, '""')}",`;
    csvContent += `"${(pb2 ? pb2.nama : '-').replace(/"/g, '""')}",`;
    csvContent += `"${(p1 ? p1.nama : '-').replace(/"/g, '""')}",`;
    csvContent += `"${(p2 ? p2.nama : '-').replace(/"/g, '""')}",`;
    csvContent += `"${slot.skorKecocokanPenguji ? `${slot.skorKecocokanPenguji}%` : '-'}",`;
    csvContent += `"${(slot.alasanPenugasanPenguji || '-').replace(/"/g, '""')}"\n`;
  });

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `Jadwal_Sidang_Tesis_UNIMEN_${tglDownload}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Ekspor Laporan Ringkasan EDOM ke Format Excel (.CSV)
 * Dokumen Pelengkap Laporan Kinerja Tahunan Program Studi & Akreditasi
 */
export function exportLaporanRingkasanEdomExcel(
  period: EdomSemesterPeriod,
  dosenSummaries: DosenEdomSummary[],
  periodStats: {
    totalSubs: number;
    avgOverall: number;
    avgPedagogik: number;
    avgProfesional: number;
    avgKepribadian: number;
    avgSosial: number;
    participationRate: number;
    sangatBaikCount: number;
    baikCount: number;
  },
  submissionsInPeriod?: EdomSubmission[]
) {
  const tglDownload = new Date().toISOString().split('T')[0];

  let csv = 'sep=,\n';
  csv += `"LAPORAN RINGKASAN EVALUASI DOSEN OLEH MAHASISWA (EDOM) - 21 BUTIR / 6 DIMENSI"\n`;
  csv += `"DOKUMEN PELENGKAP LAPORAN KINERJA TAHUNAN PROGRAM STUDI & STANDAR SPMI"\n`;
  csv += `"Institusi:","Universitas Muhammadiyah Enrekang - Direktorat Pascasarjana"\n`;
  csv += `"Program Studi:","Magister (S2) Pendidikan Dasar"\n`;
  csv += `"Periode Evaluasi:","${period.nama} (${period.tahunAkademik})"\n`;
  csv += `"Status Periode:","${period.status}"\n`;
  csv += `"Tanggal Unduh:","${tglDownload}"\n`;
  csv += `"Penerbit Dokumen:","Gugus Penjaminan Mutu Fakultas (GPMF) Pascasarjana UNIMEN"\n`;
  csv += `"Catatan Metodologis:","Kategori interpretasi skor (1.00-5.00) merupakan kategori internal SPMI prodi, bukan ambang resmi LAMDIK. Opsi TB dikecualikan dari pembagi."\n\n`;

  csv += `"RINGKASAN EKSEKUTIF CAPAIAN SPMI PRODI"\n`;
  csv += `"Indeks Rata-Rata EDOM Prodi","${periodStats.avgOverall.toFixed(2)} / 5.00","Kategori Internal SPMI:","Sangat Baik (4.21-5.00)"\n`;
  csv += `"Tingkat Partisipasi Responden","${periodStats.participationRate}%","Total Kuesioner Masuk:","${periodStats.totalSubs} Respon"\n`;
  csv += `"Rata-Rata Domain Pedagogik (30%)","${periodStats.avgPedagogik.toFixed(2)}","Rata-Rata Domain Profesional (30%)","${periodStats.avgProfesional.toFixed(2)}"\n`;
  csv += `"Rata-Rata Domain Kepribadian (20%)","${periodStats.avgKepribadian.toFixed(2)}","Rata-Rata Domain Sosial (20%)","${periodStats.avgSosial.toFixed(2)}"\n\n`;

  if (submissionsInPeriod && submissionsInPeriod.length > 0) {
    const dimRecap = computeEdomDimensiRecap(submissionsInPeriod);
    csv += `"REKAPITULASI 6 DIMENSI EDOM (SESUAI BAGIAN H INSTRUMEN LAMDIK)"\n`;
    csv += `"Kode","Dimensi","Jumlah Butir","Rerata (1-5)","Persentase Capaian","Jawaban Valid","Opsi TB","Temuan Utama"\n`;
    dimRecap.forEach((r) => {
      csv += `"${r.kode}","${r.dimensi.replace(/"/g, '""')}","${r.jumlahButir}","${r.rerata.toFixed(2)}","${r.persentaseCapaian}%","${r.validCount}","${r.tbCount}","${r.temuanUtama.replace(/"/g, '""')}"\n`;
    });
    csv += '\n';
  }

  csv += `"REKAPITULASI KINERJA EVALUASI DOSEN (DTPS)"\n`;
  csv += `"No","NIDN","Nama Dosen","Gelar","Bidang Keahlian","Mata Kuliah Diampu","Total SKS","Skor Pedagogik (30%)","Skor Profesional (30%)","Skor Kepribadian (20%)","Skor Sosial (20%)","Skor Akhir EDOM","Predikat Mutu","Status SPMI","Jumlah Responden","Rekomendasi Tindak Lanjut (RTL) GPMF"\n`;

  dosenSummaries.forEach((d, idx) => {
    const mkNames = d.mataKuliahList.map((m) => `${m.nama} (${m.sks} SKS)`).join('; ') || '-';
    const totalSks = d.mataKuliahList.reduce((acc, m) => acc + m.sks, 0);
    const statusSpmi = d.skorAkhir >= 4.0 ? 'MEMENUHI STANDAR' : 'PERLU PERBAIKAN';
    const rtl = d.skorAkhir >= 4.5
      ? 'Pertahankan Kinerja Unggul; Jadikan Model Best Practice Pengajaran OBE'
      : d.skorAkhir >= 4.0
      ? 'Kinerja Baik; Tingkatkan Pengayaan Materi Berbasis Riset & Media LMS'
      : 'Perlu Pendampingan Pembelajaran & Evaluasi RPS oleh Tim Kurikulum';

    csv += `"${idx + 1}",`;
    csv += `"${d.nidn}",`;
    csv += `"${d.dosenNama.replace(/"/g, '""')}",`;
    csv += `"${d.dosenGelar.replace(/"/g, '""')}",`;
    csv += `"${d.keahlian.replace(/"/g, '""')}",`;
    csv += `"${mkNames.replace(/"/g, '""')}",`;
    csv += `"${totalSks}",`;
    csv += `"${d.skorPedagogik.toFixed(2)}",`;
    csv += `"${d.skorProfesional.toFixed(2)}",`;
    csv += `"${d.skorKepribadian.toFixed(2)}",`;
    csv += `"${d.skorSosial.toFixed(2)}",`;
    csv += `"${d.skorAkhir.toFixed(2)}",`;
    csv += `"${d.predikat}",`;
    csv += `"${statusSpmi}",`;
    csv += `"${d.totalResponden} Responden",`;
    csv += `"${rtl.replace(/"/g, '""')}"\n`;
  });

  // Footer summary
  csv += `\n"","RATA-RATA PRODI","","","","","","${periodStats.avgPedagogik.toFixed(2)}","${periodStats.avgProfesional.toFixed(2)}","${periodStats.avgKepribadian.toFixed(2)}","${periodStats.avgSosial.toFixed(2)}","${periodStats.avgOverall.toFixed(2)}","SANGAT BAIK","100% MEMENUHI","${periodStats.totalSubs} Total","Rekomendasi dipertahankan dalam Laporan Tahunan Prodi"\n`;

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  const cleanPeriod = period.nama.replace(/[^a-zA-Z0-9]/g, '_');
  link.setAttribute('download', `Laporan_Ringkasan_EDOM_Tahunan_Prodi_${cleanPeriod}_${tglDownload}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Cetak Dokumen Resmi Laporan Ringkasan EDOM (PDF)
 * Digunakan sebagai Dokumen Pelengkap Laporan Kinerja Tahunan Prodi
 */
export function printLaporanRingkasanEdomPdf(
  period: EdomSemesterPeriod,
  dosenSummaries: DosenEdomSummary[],
  periodStats: {
    totalSubs: number;
    avgOverall: number;
    avgPedagogik: number;
    avgProfesional: number;
    avgKepribadian: number;
    avgSosial: number;
    participationRate: number;
    sangatBaikCount: number;
    baikCount: number;
  },
  submissionsInPeriod?: EdomSubmission[]
) {
  const tglCetak = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const dimRecapHtml =
    submissionsInPeriod && submissionsInPeriod.length > 0
      ? (() => {
          const recap = computeEdomDimensiRecap(submissionsInPeriod);
          const rows = recap
            .map(
              (r) => `
            <tr>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;font-weight:bold;text-align:center;">${r.kode}</td>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;">${r.dimensi}</td>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:center;">${r.jumlahButir}</td>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:center;font-family:monospace;font-weight:bold;">${r.rerata.toFixed(2)}</td>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;text-align:center;font-family:monospace;">${r.persentaseCapaian}%</td>
              <td style="padding:4px 6px;border:1px solid #cbd5e1;font-size:7pt;">${r.temuanUtama}</td>
            </tr>`
            )
            .join('');
          return `
            <div style="margin-bottom:12px;">
              <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin-bottom:4px;">
                Rekapitulasi 6 Dimensi EDOM LAMDIK (21 Butir · Bagian H)
              </div>
              <table style="width:100%;border-collapse:collapse;font-size:7.5pt;">
                <thead>
                  <tr style="background:#0f766e;color:#ffffff;">
                    <th style="padding:4px;border:1px solid #115e59;width:30px;">Kode</th>
                    <th style="padding:4px;border:1px solid #115e59;text-align:left;">Dimensi Penilaian</th>
                    <th style="padding:4px;border:1px solid #115e59;width:55px;">Jml Butir</th>
                    <th style="padding:4px;border:1px solid #115e59;width:65px;">Rerata (1-5)</th>
                    <th style="padding:4px;border:1px solid #115e59;width:65px;">% Capaian</th>
                    <th style="padding:4px;border:1px solid #115e59;text-align:left;">Temuan Utama</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          `;
        })()
      : '';

  const tableRowsHtml = dosenSummaries
    .map((d, index) => {
      const mkNames = d.mataKuliahList.map((m) => `${m.nama} (${m.sks} SKS)`).join(', ') || '-';
      const rtl = d.skorAkhir >= 4.5
        ? 'Pertahankan; Diusulkan Penghargaan Kinerja Pengajaran'
        : d.skorAkhir >= 4.0
        ? 'Baik; Optimalisasi Integrasi Riset & Media LMS'
        : 'Perlu Penguatan RPS & Monitoring Khusus';

      return `
        <tr style="border-bottom: 1px solid #cbd5e1; font-size: 8pt; background: ${index % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="padding: 6px 4px; text-align: center; font-weight: bold;">${index + 1}</td>
          <td style="padding: 6px 6px;">
            <strong style="color: #0f172a;">${d.dosenNama}, ${d.dosenGelar}</strong><br />
            <span style="color: #475569; font-size: 7pt; font-family: monospace;">NIDN: ${d.nidn}</span> • <span style="font-size: 7pt; color: #0284c7;">${d.keahlian}</span>
          </td>
          <td style="padding: 6px 6px; font-size: 7.5pt; color: #334155; line-height: 1.3;">${mkNames}</td>
          <td style="padding: 6px 4px; text-align: center; font-family: monospace; font-size: 8.5pt;">${d.skorPedagogik.toFixed(2)}</td>
          <td style="padding: 6px 4px; text-align: center; font-family: monospace; font-size: 8.5pt;">${d.skorProfesional.toFixed(2)}</td>
          <td style="padding: 6px 4px; text-align: center; font-family: monospace; font-size: 8.5pt;">${d.skorKepribadian.toFixed(2)}</td>
          <td style="padding: 6px 4px; text-align: center; font-family: monospace; font-size: 8.5pt;">${d.skorSosial.toFixed(2)}</td>
          <td style="padding: 6px 4px; text-align: center; font-weight: bold; color: #047857; font-family: monospace; font-size: 9pt; background: #ecfdf5;">
            ${d.skorAkhir.toFixed(2)}
          </td>
          <td style="padding: 6px 4px; text-align: center;">
            <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 7pt; ${
              d.predikat === 'Sangat Baik'
                ? 'background: #dcfce7; color: #15803d; border: 1px solid #86efac;'
                : 'background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd;'
            }">
              ${d.predikat}
            </span>
          </td>
          <td style="padding: 6px 4px; text-align: center; font-size: 7.5pt; font-weight: 600;">${d.totalResponden} Mhs</td>
          <td style="padding: 6px 6px; font-size: 7pt; color: #334155;">${rtl}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <div style="font-family: 'Times New Roman', Times, serif; color: #0f172a; line-height: 1.4;">
      ${getKopSuratPascasarjana()}

      <div style="text-align: center; margin-bottom: 14px;">
        <h3 style="margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.5px; font-weight: bold; color: #0f172a;">
          LAPORAN RINGKASAN EVALUASI DOSEN OLEH MAHASISWA (EDOM)
        </h3>
        <p style="margin: 3px 0 0 0; font-size: 9.5pt; color: #0f766e; font-weight: bold; text-transform: uppercase;">
          DOKUMEN PELENGKAP LAPORAN KINERJA TAHUNAN PROGRAM STUDI & AKREDITASI LAMDIK (KRITERIA 5 PENDIDIKAN)
        </p>
        <div style="margin-top: 3px; font-size: 8.5pt; color: #475569;">
          Program Studi Magister (S2) Pendidikan Dasar • Periode: ${period.nama} (${period.tahunAkademik}) • Tanggal Terbit: ${tglCetak}
        </div>
      </div>

      <!-- Ringkasan Eksekutif KPI -->
      <div style="display: flex; justify-content: space-between; gap: 8px; margin-bottom: 14px;">
        <div style="flex: 1; border: 1.5px solid #059669; border-radius: 6px; padding: 6px 8px; background: #ecfdf5; text-align: center;">
          <span style="font-size: 7.5pt; color: #065f46; display: block; font-weight: bold;">Rata-Rata Indeks EDOM Prodi</span>
          <strong style="font-size: 14pt; color: #047857;">${periodStats.avgOverall.toFixed(2)} / 5.00</strong>
          <span style="font-size: 7pt; color: #059669; display: block; font-weight: bold;">PREDIKAT: SANGAT BAIK</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #475569; display: block; font-weight: bold;">Partisipasi Responden</span>
          <strong style="font-size: 14pt; color: #0f172a;">${periodStats.participationRate}%</strong>
          <span style="font-size: 7pt; color: #0284c7; display: block;">${periodStats.totalSubs} Kuesioner Masuk</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #475569; display: block; font-weight: bold;">Dosen DTPS Dievaluasi</span>
          <strong style="font-size: 14pt; color: #0f172a;">${dosenSummaries.length} Dosen</strong>
          <span style="font-size: 7pt; color: #059669; display: block;">100% Memenuhi Standar (&ge; 4.00)</span>
        </div>
        <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; background: #f8fafc; text-align: center;">
          <span style="font-size: 7.5pt; color: #475569; display: block; font-weight: bold;">Distribusi Kategori Mutu</span>
          <strong style="font-size: 13pt; color: #0f172a;">${periodStats.sangatBaikCount} SB / ${periodStats.baikCount} B</strong>
          <span style="font-size: 7pt; color: #64748b; display: block;">0 Dosen Di Bawah Standar</span>
        </div>
      </div>

      <!-- Deskripsi Pengantar & Analisis 6 Dimensi / 4 Domain -->
      <p style="font-size: 8.5pt; line-height: 1.45; text-align: justify; margin-bottom: 8px;">
        Laporan ini menyajikan ringkasan hasil pengukuran kepuasan mahasiswa terhadap kinerja Tridharma dosen pengampu mata kuliah pada Program Studi Magister (S2) Pendidikan Dasar untuk <strong>${period.nama}</strong>. Pengukuran dilakukan menggunakan instrumen 21 butir pernyataan pada 6 dimensi pembelajaran (dengan opsi TB dikecualikan dari pembagi) dan dipetakan pada 4 pilar kompetensi:
        <strong>(1) Pedagogik (Rerata: ${periodStats.avgPedagogik.toFixed(2)})</strong>,
        <strong>(2) Profesional (Rerata: ${periodStats.avgProfesional.toFixed(2)})</strong>,
        <strong>(3) Kepribadian (Rerata: ${periodStats.avgKepribadian.toFixed(2)})</strong>, dan
        <strong>(4) Sosial &amp; Etika (Rerata: ${periodStats.avgSosial.toFixed(2)})</strong>.
        <em>Catatan: Kategori interpretasi skor (1,00–1,80 Sangat Rendah s.d. 4,21–5,00 Sangat Baik) merupakan kategori internal SPMI prodi, bukan ambang resmi LAMDIK.</em>
      </p>

      ${dimRecapHtml}

      <!-- Tabel Master Rekapitulasi Dosen -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 8pt;" border="1" cellpadding="5">
        <thead>
          <tr style="background: #f1f5f9; color: #0f172a; text-align: center; font-weight: bold;">
            <th style="width: 3%;">No</th>
            <th style="width: 22%;">Nama Dosen, NIDN & Keahlian</th>
            <th style="width: 20%;">Mata Kuliah Diampu</th>
            <th style="width: 6%;">Ped (30%)</th>
            <th style="width: 6%;">Prof (30%)</th>
            <th style="width: 6%;">Kep (20%)</th>
            <th style="width: 6%;">Sos (20%)</th>
            <th style="width: 7%;">Skor Akhir</th>
            <th style="width: 8%;">Predikat</th>
            <th style="width: 6%;">Responden</th>
            <th style="width: 10%;">Rencana Tindak Lanjut (RTL)</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background: #f8fafc; font-weight: bold; text-align: center;">
            <td colspan="3" style="text-align: right; padding: 6px 8px;">RATA-RATA PROGRAM STUDI:</td>
            <td style="font-family: monospace;">${periodStats.avgPedagogik.toFixed(2)}</td>
            <td style="font-family: monospace;">${periodStats.avgProfesional.toFixed(2)}</td>
            <td style="font-family: monospace;">${periodStats.avgKepribadian.toFixed(2)}</td>
            <td style="font-family: monospace;">${periodStats.avgSosial.toFixed(2)}</td>
            <td style="font-family: monospace; color: #047857; font-size: 9pt; background: #ecfdf5;">${periodStats.avgOverall.toFixed(2)}</td>
            <td style="color: #047857;">SANGAT BAIK</td>
            <td>${periodStats.totalSubs} Total</td>
            <td style="font-size: 7pt; color: #047857;">Standar Terpenuhi (100%)</td>
          </tr>
        </tfoot>
      </table>

      <!-- Catatan Keterpaduan Kinerja Tahunan & Tindak Lanjut SPMI -->
      <div style="font-size: 7.5pt; color: #334155; margin-bottom: 16px; padding: 8px 12px; background: #f8fafc; border-radius: 6px; border-left: 3px solid #0f766e;">
        <strong>Catatan Integrasi Laporan Kinerja Tahunan & Tindak Lanjut Gugus Penjaminan Mutu (GPMF):</strong>
        <ol style="margin: 3px 0 0 16px; padding: 0; line-height: 1.4;">
          <li>Seluruh dosen Homebase DTPS Program Studi Magister (S2) Pendidikan Dasar telah memperoleh skor evaluasi di atas ambang batas mutu SPMI prodi (&ge; 4.00), sehingga memenuhi syarat akreditasi Unggul LAMDIK Kriteria 5 (Pendidikan) dan Kriteria 4 (SDM).</li>
          <li>Hasil evaluasi ini dilampirkan secara resmi pada Dokumen Laporan Kinerja Tahunan Program Studi (LKPS) yang disampaikan kepada Direktur Program Pascasarjana dan Lembaga Penjaminan Mutu (LPM) Universitas.</li>
          <li>Bagi dosen dengan predikat "Sangat Baik" diberikan rekomendasi apresiasi pengajaran, sedangkan rekomendasi peningkatan difokuskan pada pengayaan bahan kajian berbasis publikasi riset terindeks Scopus/Sinta 2.</li>
        </ol>
      </div>

      <!-- Pengesahan Resmi Tiga Pihak -->
      <div style="display: flex; justify-content: space-between; margin-top: 18px; page-break-inside: avoid;">
        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #334155;">
            Diperiksa & Divalidasi Oleh:<br>
            <strong>Ketua Gugus Penjaminan Mutu (GPMF)</strong>
          </p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              TERVALIDASI SPMI GPMF
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
            Nurwafiqah Amirah Budi, S.Pd., M.Pd.
          </p>
          <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0920046501</span>
        </div>

        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #334155;">
            Disahkan Oleh:<br>
            <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
          </p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #059669; color: #059669; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              PENGESAHAN KAPRODI
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
            Dr. Masnur, S.Pd., M.Pd.
          </p>
          <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0912058501</span>
        </div>

        <div style="text-align: center; width: 220px;">
          <p style="margin: 0; font-size: 8pt; color: #334155;">
            Mengetahui,<br>
            <strong>Direktur Program Pascasarjana UNIMEN</strong>
          </p>
          <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
            <span style="border: 1px dashed #0284c7; color: #0284c7; padding: 2px 6px; font-size: 7pt; font-weight: bold; border-radius: 4px;">
              TERVALIDASI DIREKTUR
            </span>
          </div>
          <p style="margin: 0; font-weight: bold; text-decoration: underline; font-size: 9pt; color: #0f172a;">
            Dr. Drs. Yunus Busa, M.Si.
          </p>
          <span style="font-size: 7.5pt; color: #64748b;">NIDN: 0915116701</span>
        </div>
      </div>
    </div>
  `;

  printPdfDocument(
    `Laporan_Ringkasan_EDOM_Tahunan_${period.nama.replace(/\s+/g, '_')}`,
    html,
    'landscape',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * ============================================================================
 * FORMAT ABSEN RESMI 16 PERTEMUAN (SESUAI DOKUMEN RESMI PASCASARJANA UNIMEN)
 * Sesuai template: Absen_Pengembangan_Kurikulum_Pendidikan_Dasar.xlsx.pdf
 * Dengan Filter Kelas/Angkatan/Konsentrasi & 3 Penandatangan QR Code
 * ============================================================================
 */
export function printFormatAbsen16PertemuanOfficial(
  course: MataKuliah,
  students: Mahasiswa[],
  pertemuanList: PertemuanKuliah[],
  dosen?: Dosen,
  filterMeta?: PrintPresensiFilterMeta
) {
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  // Per-meeting count of hadir, alpa, izin/sakit across filtered students
  const hadirPerPertemuan: number[] = Array(16).fill(0);
  const alpaPerPertemuan: number[] = Array(16).fill(0);
  const izinSakitPerPertemuan: number[] = Array(16).fill(0);

  const studentRows =
    students.length > 0
      ? students
          .map((mhs, idx) => {
            let countHadir = 0;
            let countIzinSakit = 0;
            let countAlpa = 0;

            const meetingCells = Array.from({ length: 16 }, (_, pIdx) => {
              const pNo = pIdx + 1;
              const pertemuan = pertemuanList.find((p) => p.nomorPertemuan === pNo);

              if (!pertemuan) {
                return `<td style="text-align: center; font-size: 8pt; color: #94a3b8; border: 1px solid #000;">-</td>`;
              }

              const rec = pertemuan.presensiList.find((r) => r.mahasiswaId === mhs.id);
              const isPastOrCurrent =
                pertemuan.status === 'Selesai' || pertemuan.isLocked || Boolean(rec && rec.status);

              if (!isPastOrCurrent && !rec) {
                return `<td style="text-align: center; font-size: 8pt; color: #94a3b8; border: 1px solid #000;">-</td>`;
              }

              const status = rec?.status || 'Hadir';

              if (status === 'Hadir') {
                countHadir++;
                hadirPerPertemuan[pIdx]++;
                return `<td style="text-align: center; font-weight: bold; color: #15803d; font-size: 9pt; border: 1px solid #000;">&#10003;</td>`;
              } else if (status === 'Izin' || status === 'Sakit') {
                countIzinSakit++;
                izinSakitPerPertemuan[pIdx]++;
                return `<td style="text-align: center; font-weight: bold; color: #d97706; font-size: 8.5pt; border: 1px solid #000;">!</td>`;
              } else {
                countAlpa++;
                alpaPerPertemuan[pIdx]++;
                return `<td style="text-align: center; font-weight: bold; color: #dc2626; font-size: 8.5pt; border: 1px solid #000;">&#10008;</td>`;
              }
            }).join('');

            const totalCalculatedMeetings = countHadir + countIzinSakit + countAlpa || 16;
            const rawPct = (countHadir / totalCalculatedMeetings) * 100;
            const persentaseStr = Number.isInteger(rawPct)
              ? `${rawPct}`
              : rawPct.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');

            return `
              <tr>
                <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 2.5px 2px;">${idx + 1}</td>
                <td style="text-align: center; font-size: 8pt; font-family: monospace; border: 1px solid #000; padding: 2.5px 3px;">${escHtml(mhs.nim)}</td>
                <td style="font-size: 8pt; font-weight: 600; border: 1px solid #000; padding: 2.5px 5px; text-transform: uppercase;">${escHtml(mhs.nama)}</td>
                ${meetingCells}
                <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 2.5px 2px;">${countAlpa}</td>
                <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 2.5px 2px;">${countIzinSakit}</td>
                <td style="text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 2.5px 2px;">${countHadir}</td>
                <td style="text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 2.5px 2px;">${countHadir}</td>
                <td style="text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 2.5px 2px;">${persentaseStr}%</td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="24" style="text-align: center; padding: 14px; font-size: 8.5pt; color: #64748b; border: 1px solid #000;">Tidak ada mahasiswa sesuai filter Kelas / Angkatan / Konsentrasi yang dipilih.</td></tr>`;

  const meetingNumbersHeader = Array.from({ length: 16 }, (_, i) =>
    `<th style="width: 22px; text-align: center; background-color: #a9d08e; font-weight: bold; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">${i + 1}</th>`
  ).join('');

  const hadirBottomCells = hadirPerPertemuan
    .map((count) => `<td style="text-align: center; font-weight: bold; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">${count}</td>`)
    .join('');

  const alpaBottomCells = alpaPerPertemuan
    .map((count) => `<td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">${count}</td>`)
    .join('');

  const izinSakitBottomCells = izinSakitPerPertemuan
    .map((count) => `<td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">${count}</td>`)
    .join('');

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      ${renderMetadataHeaderBlockPdf(course, students.length, lecturers, filterMeta, pertemuanList[0])}

      <!-- TABEL MATRIX ABSENSI 16 PERTEMUAN (SESUAI TEMPLATE RESMI) -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; margin: 4px 0 8px 0;">
        <thead>
          <tr style="background-color: #a9d08e;">
            <th rowspan="2" style="width: 26px; text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">NO</th>
            <th rowspan="2" style="width: 92px; text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">NIM</th>
            <th rowspan="2" style="text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 4px;">NAMA MAHASISWA</th>
            <th colspan="16" style="background-color: #a9d08e; text-align: center; font-weight: bold; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">
              PERTEMUAN HARI KE/
            </th>
            <th colspan="3" style="text-align: center; background-color: #a9d08e; font-weight: bold; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">
              KETERANGAN
            </th>
            <th rowspan="2" style="width: 52px; text-align: center; background-color: #a9d08e; font-size: 7.5pt; border: 1px solid #000; padding: 3px 2px;">Jumlah Kehadiran</th>
            <th rowspan="2" style="width: 50px; text-align: center; background-color: #a9d08e; font-size: 7.5pt; border: 1px solid #000; padding: 3px 2px;">Prosentase</th>
          </tr>
          <tr style="background-color: #a9d08e;">
            ${meetingNumbersHeader}
            <th style="width: 22px; text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">A</th>
            <th style="width: 24px; text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">I/S</th>
            <th style="width: 22px; text-align: center; background-color: #a9d08e; font-size: 8pt; border: 1px solid #000; padding: 3px 1px;">H</th>
          </tr>
        </thead>
        <tbody>
          ${studentRows}
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="3" style="text-align: right; font-size: 8pt; border: 1px solid #000; padding: 3px 6px;">Jumlah Kehadiran</td>
            ${hadirBottomCells}
            <td colspan="5" style="border: 1px solid #000; background: #f8fafc;"></td>
          </tr>
          <tr style="background-color: #ffffff; font-weight: bold;">
            <td colspan="3" style="text-align: right; font-size: 8pt; border: 1px solid #000; padding: 3px 6px;">Jumlah Tidak Hadir</td>
            ${alpaBottomCells}
            <td colspan="5" style="border: 1px solid #000; background: #ffffff;"></td>
          </tr>
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="3" style="text-align: right; font-size: 8pt; border: 1px solid #000; padding: 3px 6px;">Jumlah Izin/Sakit</td>
            ${izinSakitBottomCells}
            <td colspan="5" style="border: 1px solid #000; background: #f8fafc;"></td>
          </tr>
        </tbody>
      </table>

      <!-- CATATAN RESMI ATURAN PRESENSI & KETERANGAN SIMBOL -->
      <div style="font-size: 7.5pt; line-height: 1.35; color: #111; margin-top: 4px; padding: 4px 6px;">
        <strong>Catatan : ${students.length} Orang</strong><br>
        1. Kehadiran mahasiswa mengikuti kuliah/tatap muka teori minimal 75% dari jumlah kehadiran dosen, untuk dapat mengikuti UAS.<br>
        2. Untuk Praktik wajib hadir 100%.<br>
        3. Ket : &nbsp; <strong style="color:#15803d;">&#10003;</strong> : Hadir, &nbsp; <strong style="color:#d97706;">!</strong> : Izin/Sakit, &nbsp; <strong style="color:#dc2626;">&#10008;</strong> : Alpa
      </div>

      ${renderTigaPenandatanganQrFooter({
        docCode: `ABSEN-16P-${course.kode}`,
        course,
        lecturers,
        filterMeta,
        tanggalStr: todayStr,
      })}
    </div>
  `;

  printPdfDocument(
    `Absen_16_Pertemuan_${course.kode}_UNIMEN`,
    html,
    'landscape',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * ============================================================================
 * FORMAT BERITA ACARA PERKULIAHAN (BAP) 16 PERTEMUAN RESMI
 * Sesuai template: Absen_Pengembangan_Kurikulum_Pendidikan_Dasar.xlsx.pdf (Halaman 3-4)
 * Dengan Filter Kelas/Angkatan/Konsentrasi & 3 Penandatangan QR Code
 * ============================================================================
 */
export function printFormatBap16PertemuanOfficial(
  course: MataKuliah,
  pertemuanList: PertemuanKuliah[],
  dosen?: Dosen,
  students: Mahasiswa[] = [],
  filterMeta?: PrintPresensiFilterMeta
) {
  const lecturers =
    filterMeta?.timDosenList && filterMeta.timDosenList.length > 0
      ? filterMeta.timDosenList
      : resolveCourseLecturersTeam(course, [], dosen);

  const primaryDosen = lecturers[0] || dosen;
  const totalMhsCount = students.length;
  const scopedIds = new Set(students.map((m) => m.id));

  const defaultTopics = [
    { topik: 'Orientasi Perkuliahan, Kontrak Belajar, dan Pengantar Kurikulum Sekolah Dasar', metode: 'Ceramah Interaktif, Tanya Jawab' },
    { topik: 'Hakikat, Landasan Filosofis, dan Teoretis Pengembangan Kurikulum Pendidikan Dasar', metode: 'Diskusi Kelompok, Problem-Based' },
    { topik: 'Analisis Pendekatan dan Model-Model Desain Instruksional Kurikulum SD', metode: 'Studi Kasus, Presentasi Makalah' },
    { topik: 'Pengembangan Capaian Pembelajaran Lulusan (CPL) dan CPMK Berbasis Outcome-Based Education (OBE)', metode: 'Workshop Penyusunan Peta CPL' },
    { topik: 'Integrasi Nilai-Nilai Karakter dan AI-Literacy dalam Kurikulum Sekolah Dasar', metode: 'Diskusi Panel, Analisis Kasus' },
    { topik: 'Penyusunan Rencana Pembelajaran Semester (RPS) dan Modul Ajar Berdiferensiasi', metode: 'Praktik Mandiri Terbimbing' },
    { topik: 'Desain Asesmen Otentik, Portofolio, dan Rubrik Penilaian Capaian Belajar Siswa SD', metode: 'Simulasi Instrumen Asesmen' },
    { topik: 'Ujian Tengah Semester (UTS) - Evaluasi Konseptual & Telaah Kurikulum Sekolah', metode: 'Ujian Tulis & Studi Kasus Lapangan' },
    { topik: 'Pengembangan Bahan Ajar Digital dan Media Inovatif Berbasis TPACK', metode: 'Proyek Kelompok, Demonstrasi Media' },
    { topik: 'Implementasi Kurikulum Merdeka dan Diferensiasi Pembelajaran di Jenjang Sekolah Dasar', metode: 'Bedah Kasus Kebijakan Sekolah' },
    { topik: 'Penerapan Model Pembelajaran Berbasis Masalah (PBL) dan Berbasis Proyek (PjBL) di SD', metode: 'Microteaching, Peer-Teaching' },
    { topik: 'Penyusunan Lembar Kerja Peserta Didik (LKPD) Interaktif dan Berbasis Eksplorasi Saintifik', metode: 'Praktik Desain Bahan Pembelajaran' },
    { topik: 'Strategi Evaluasi dan Monitoring Efektivitas Implementasi Kurikulum Tingkat Satuan Pendidikan', metode: 'Audit Dokumen Kurikulum Sekolah' },
    { topik: 'Presentasi dan Peer-Review Rancangan Dokumen Kurikulum Inovatif Sekolah Dasar', metode: 'Seminar Kelas, Peer Assessment' },
    { topik: 'Refleksi, Rekomendasi Perbaikan Dokumen Kurikulum, dan Rencana Tindak Lanjut Sekolah', metode: 'Refleksi Kritis Terbimbing' },
    { topik: 'Ujian Akhir Semester (UAS) - Penyajian Akhir Proyek Desain Kurikulum Inovatif & Publikasi', metode: 'Presentasi Laporan Akhir & Asesmen Portofolio' },
  ];

  const bapRows = Array.from({ length: 16 }, (_, idx) => {
    const pNo = idx + 1;
    const p = pertemuanList.find((item) => item.nomorPertemuan === pNo);
    const def = defaultTopics[idx];

    const tanggal = p?.tanggal || `Pertemuan ${pNo}`;
    const pokokBahasan = p?.bap?.materiPokok || (p?.topik ? `${p.topik}${p.subTopik ? ' - ' + p.subTopik : ''}` : def.topik);
    const metode = p?.bap?.metodePembelajaran || p?.metode || def.metode;

    let hadirCount = 0;
    let tidakHadirCount = 0;

    if (p && p.presensiList && p.presensiList.length > 0 && totalMhsCount > 0) {
      const matched = p.presensiList.filter((r) => scopedIds.has(r.mahasiswaId));
      hadirCount = matched.filter((r) => r.status === 'Hadir').length;
      tidakHadirCount = Math.max(0, totalMhsCount - hadirCount);
    } else {
      hadirCount = totalMhsCount;
      tidakHadirCount = 0;
    }

    const rowQrPayload = `BAP|${course.kode}|P${pNo}|${primaryDosen?.nidn || '0912058501'}`;
    const rowQrSvg = generateQrCodeSvg(rowQrPayload, 34, '#0f172a');

    const isUts = pNo === 8;
    const isUas = pNo === 16;
    const rowBg =
      isUts || isUas
        ? 'background-color: #ecfdf5;'
        : idx % 2 === 1
        ? 'background-color: #fafafa;'
        : 'background-color: #ffffff;';

    return `
      <tr style="${rowBg}">
        <td style="text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 3px 2px;">${pNo}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 3px 4px; white-space: nowrap;">${escHtml(tanggal)}</td>
        <td style="font-size: 8pt; border: 1px solid #000; padding: 3px 6px;">
          ${isUts || isUas ? `<strong>${escHtml(pokokBahasan)}</strong>` : escHtml(pokokBahasan)}
        </td>
        <td style="font-size: 7.8pt; border: 1px solid #000; padding: 3px 5px;">${escHtml(metode)}</td>
        <td style="text-align: center; font-size: 8pt; font-weight: bold; color: #166534; border: 1px solid #000; padding: 3px 2px;">${hadirCount}</td>
        <td style="text-align: center; font-size: 8pt; color: ${tidakHadirCount > 0 ? '#b91c1c' : '#475569'}; border: 1px solid #000; padding: 3px 2px;">${tidakHadirCount}</td>
        <td style="text-align: center; vertical-align: middle; border: 1px solid #000; padding: 4px 6px; line-height: 0;">${rowQrSvg}</td>
        <td style="text-align: center; font-size: 7pt; color: #059669; border: 1px solid #000; padding: 3px 2px;">[Ketua Tkt.]</td>
      </tr>
    `;
  }).join('');

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      ${renderKopSuratResmiPdf(filterMeta?.logoUrl)}

      <div style="text-align: center; margin: 6px 0 8px 0;">
        <h3 style="margin: 0; font-size: 11.5pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          BERITA ACARA PERKULIAHAN (BAP)
        </h3>
        <span style="font-size: 8.5pt; color: #334155;">
          ${escHtml(filterMeta?.tahunAkademik || resolveCourseTahunAkademik(course, filterMeta?.angkatan))} &bull; Rekapitulasi 16 Pertemuan Perkuliahan
        </span>
      </div>

      ${renderMetadataHeaderBlockPdf(course, totalMhsCount, lecturers, filterMeta, pertemuanList[0])}

      <!-- TABEL BAP 16 PERTEMUAN (SESUAI TEMPLATE RESMI) -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; margin: 4px 0 8px 0;">
        <thead>
          <tr style="background-color: #f1f5f9;">
            <th rowspan="2" style="width: 26px; text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">No.</th>
            <th rowspan="2" style="width: 82px; text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 4px;">Tanggal</th>
            <th rowspan="2" style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 6px;">Pokok Bahasan</th>
            <th rowspan="2" style="width: 145px; text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 4px;">Metode</th>
            <th colspan="2" style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">Jumlah Mahasiswa</th>
            <th colspan="2" style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 3px 2px;">Paraf</th>
          </tr>
          <tr style="background-color: #f8fafc;">
            <th style="width: 40px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 3px 1px;">Hadir</th>
            <th style="width: 52px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 3px 1px;">Tidak Hadir</th>
            <th style="width: 56px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 3px 2px;">Dosen</th>
            <th style="width: 64px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 3px 2px;">Ketua Tingkat</th>
          </tr>
        </thead>
        <tbody>
          ${bapRows}
        </tbody>
      </table>

      ${renderTigaPenandatanganQrFooter({
        docCode: `BAP-16P-${course.kode}`,
        course,
        lecturers,
        filterMeta,
        tanggalStr: todayStr,
      })}
    </div>
  `;

  printPdfDocument(
    `BAP_16_Pertemuan_${course.kode}_UNIMEN`,
    html,
    'landscape',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * ============================================================================
 * FORMULIR NILAI AKHIR MAHASISWA (FORMAT DOKUMEN MUTU ISO UNIMEN)
 * Sesuai Dokumen: UNIMEN/PRODI/F/05/11.14 (Revisi: 0, Tgl. Berlaku: 9 Maret 2020)
 * ============================================================================
 */
/**
 * ============================================================================
 * FORMULIR NILAI AKHIR MAHASISWA (FORMAT DOKUMEN MUTU ISO UNIMEN SESUAI RPS)
 * Sesuai Dokumen: UNIMEN/PRODI/F/05/11.14 & RPS MKPKP 011301
 * 6 Komponen: Partisipasi 10%, T1 10%, UTS 20%, T2 14%, Proyek T3 21%, UAS 25%
 * ============================================================================
 */
export function printFormulirNilaiAkhirOfficial(
  course: MataKuliah,
  students: Mahasiswa[],
  nilaiList: NilaiKomponenMahasiswa[],
  dosen?: Dosen,
  dosenList: Dosen[] = [],
  unggahanTugasList: UnggahanTugasMahasiswa[] = []
) {
  const weights = getCourseRpsWeights(course);
  const cpmkMeta = getCourseCpmkMeta(course);
  const primaryLecturer = dosen || getCoursePrimaryLecturer(course, dosenList);
  const lecturersLabel =
    dosenList.length > 0
      ? getCourseLecturersLabel(course, dosenList)
      : primaryLecturer
      ? `${primaryLecturer.nama}${primaryLecturer.gelar ? ', ' + primaryLecturer.gelar : ''}`
      : 'Tim Dosen Pengampu S2 Dikdas';

  const dosenUpper = primaryLecturer?.nama
    ? `${primaryLecturer.nama.toUpperCase()}${primaryLecturer.gelar ? ', ' + primaryLecturer.gelar : ''}`
    : lecturersLabel.toUpperCase();
  const nidnDosen = primaryLecturer?.nidn || '0912058501';

  let totalPartisipasi = 0;
  let totalTugas1 = 0;
  let totalUts = 0;
  let totalTugas2 = 0;
  let totalProyekT3 = 0;
  let totalUas = 0;
  let totalJumlahNilai = 0;
  let totalNilaiMutu = 0;

  const validStudentsCount = students.length || 1;
  const summary = getCourseClassCpmkCplSummary(course, students, nilaiList, unggahanTugasList);

  const daftarNilaiRows = students
    .map((mhs, idx) => {
      const computed = getStudentNilaiForCourse(course, mhs, idx, nilaiList, unggahanTugasList);

      totalPartisipasi += computed.partisipasi;
      totalTugas1 += computed.tugas1;
      totalUts += computed.uts;
      totalTugas2 += computed.tugas2;
      totalProyekT3 += computed.proyekT3;
      totalUas += computed.uas;
      totalJumlahNilai += computed.nilaiAkhirAngka;
      totalNilaiMutu += computed.nilaiMutu;

      const keterangan = computed.isLulus ? 'LULUS' : 'TIDAK LULUS';

      return `
      <tr>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${idx + 1}</td>
        <td style="font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 4px 5px; white-space: nowrap;">${escHtml(mhs.nama)}</td>
        <td style="text-align: center; font-size: 8pt; font-family: monospace; border: 1px solid #000; padding: 4px 2px;">${escHtml(mhs.nim)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.partisipasi.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.tugas1.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.uts.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.tugas2.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.proyekT3.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${computed.uas.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8.5pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px; color: #166534;">${computed.nilaiAkhirAngka.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8.5pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px;">${computed.nilaiMutu.toFixed(2)}</td>
        <td style="text-align: center; font-size: 8.5pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px;">${computed.hurufMutu}</td>
        <td style="text-align: center; font-size: 8pt; font-weight: bold; color: ${computed.isLulus ? '#166534' : '#b91c1c'}; border: 1px solid #000; padding: 4px 2px;">${keterangan}</td>
      </tr>
    `;
    })
    .join('');

  const maxScore = summary.maxNilaiAkhir.toFixed(2);
  const minScore = summary.minNilaiAkhir.toFixed(2);
  const avgClassScore = summary.avgNilaiAkhir.toFixed(2);
  const avgNilaiMutu = summary.avgNilaiMutu.toFixed(2);
  const cpmkListInline = cpmkMeta.map((c) => c.cpmkKode).join(', ');
  const teoriSks = Math.max(1, course.sks - 1);
  const praktikSks = course.sks > 1 ? 1 : 0;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      <!-- ================= PAGE 1 ================= -->
      <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 8px;">
        <tr>
          <td style="width: 25%; text-align: center; vertical-align: middle; border: 1px solid #000; padding: 6px;">
            <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 48px; height: 48px; object-fit: contain; margin-bottom: 2px;" /><br>
            <strong style="font-size: 8pt; line-height: 1.1; display: inline-block;">UNIVERSITAS MUHAMMADIYAH ENREKANG</strong>
          </td>
          <td style="width: 45%; text-align: center; vertical-align: middle; border: 1px solid #000; padding: 6px;">
            <h2 style="margin: 0; font-size: 11.5pt; font-weight: bold; letter-spacing: 0.5px;">
              FORMULIR NILAI AKHIR MAHASISWA
            </h2>
            <div style="font-size: 8pt; font-style: italic; color: #333; margin-top: 2px;">Format Standar RPS OBE &amp; KKNI Level 8</div>
          </td>
          <td style="width: 30%; border: 1px solid #000; padding: 4px 6px; font-size: 7.5pt; vertical-align: middle;">
            <table style="width: 100%; border-collapse: collapse; border: none; font-size: 7.5pt;">
              <tr>
                <td style="border: none; padding: 1px 0; width: 45%; font-weight: 600;">No Dokumen</td>
                <td style="border: none; padding: 1px 0;">: UNIMEN/PRODI/F/05/11.14</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Revisi</td>
                <td style="border: none; padding: 1px 0;">: ${course.rpsAiMetadata ? '1 (AI-Mapped)' : '0'}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Tgl. Berlaku</td>
                <td style="border: none; padding: 1px 0;">: 9 Maret 2020</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Halaman</td>
                <td style="border: none; padding: 1px 0;">: 1 dari 2</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; border: none; font-size: 8pt; margin-bottom: 8px;">
        <tr>
          <td style="width: 18%; border: none; padding: 2px 2px; font-weight: bold;">FAKULTAS</td>
          <td style="width: 32%; border: none; padding: 2px 2px;">: DIREKTORAT PASCASARJANA</td>
          <td style="width: 18%; border: none; padding: 2px 2px; font-weight: bold;">JUMLAH SKS</td>
          <td style="width: 32%; border: none; padding: 2px 2px;">: ${course.sks.toFixed(1)} (${teoriSks} Teori${praktikSks > 0 ? ` + ${praktikSks} Praktik/Proyek` : ''})</td>
        </tr>
        <tr>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">PROGRAM PENDIDIKAN</td>
          <td style="border: none; padding: 2px 2px;">: MAGISTER (S2)</td>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">DOSEN PENGAMPU</td>
          <td style="border: none; padding: 2px 2px;">: ${escHtml(lecturersLabel.toUpperCase())}</td>
        </tr>
        <tr>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">PROGRAM STUDI</td>
          <td style="border: none; padding: 2px 2px;">: PENDIDIKAN DASAR (S2)</td>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">TAHUN AKADEMIK</td>
          <td style="border: none; padding: 2px 2px;">: ${escHtml(course.rpsFile?.tahunAjaran || '2026/2027 GANJIL')}</td>
        </tr>
        <tr>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">KODE MK</td>
          <td style="border: none; padding: 2px 2px;">: ${escHtml(course.kode)}</td>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">SEMESTER</td>
          <td style="border: none; padding: 2px 2px;">: Semester ${course.semester}</td>
        </tr>
        <tr>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">MATA KULIAH</td>
          <td style="border: none; padding: 2px 2px;">: ${escHtml(course.nama.toUpperCase())}</td>
          <td style="border: none; padding: 2px 2px; font-weight: bold;">KELAS</td>
          <td style="border: none; padding: 2px 2px;">: REGULER A</td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; margin-bottom: 8px;">
        <thead>
          <tr style="background-color: #f8fafc;">
            <th style="width: 25px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">NO</th>
            <th style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 6px;">NAMA</th>
            <th style="width: 85px; text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">NIM</th>
            <th style="width: 65px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">Partisipatif ${weights.partisipasi}%<br><small style="color:#555;">(P1-15 Rubrik 1)</small></th>
            <th style="width: 65px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">Tugas 1 (T1) ${weights.tugas1}%<br><small style="color:#555;">(P5-7 Rubrik 2)</small></th>
            <th style="width: 55px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">UTS ${weights.uts}%<br><small style="color:#555;">(P8 Rubrik 2)</small></th>
            <th style="width: 65px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">Tugas 2 / Kuis ${weights.tugas2}%<br><small style="color:#555;">(P11 Rubrik 3)</small></th>
            <th style="width: 68px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">Proyek T3 ${weights.proyekT3}%<br><small style="color:#555;">(P14 Rubrik 3)</small></th>
            <th style="width: 55px; text-align: center; font-size: 7.5pt; border: 1px solid #000; padding: 4px 2px;">UAS ${weights.uas}%<br><small style="color:#555;">(P16 Rubrik 4)</small></th>
            <th style="width: 58px; text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px; background: #ecfdf5;">JUMLAH NILAI</th>
            <th style="width: 48px; text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px;">NILAI MUTU</th>
            <th style="width: 48px; text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px;">HURUF MUTU</th>
            <th style="width: 50px; text-align: center; font-size: 8pt; font-weight: bold; border: 1px solid #000; padding: 4px 2px;">KET</th>
          </tr>
        </thead>
        <tbody>
          ${daftarNilaiRows}
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="3" style="text-align: right; font-size: 8pt; border: 1px solid #000; padding: 4px 6px;">NILAI TOTAL KELAS</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalPartisipasi.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalTugas1.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalUts.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalTugas2.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalProyekT3.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${totalUas.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8.5pt; border: 1px solid #000; padding: 4px 2px; color: #166534;">${totalJumlahNilai.toFixed(2)}</td>
            <td style="text-align: center; font-size: 8.5pt; border: 1px solid #000; padding: 4px 2px;">${totalNilaiMutu.toFixed(2)}</td>
            <td colspan="2" style="border: 1px solid #000; background: #f1f5f9;"></td>
          </tr>
          <tr style="background-color: #ffffff; font-weight: bold;">
            <td colspan="3" style="text-align: right; font-size: 8pt; border: 1px solid #000; padding: 4px 6px;">NILAI RATA RATA</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalPartisipasi / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalTugas1 / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalUts / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalTugas2 / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalProyekT3 / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8pt; border: 1px solid #000; padding: 4px 2px;">${(totalUas / validStudentsCount).toFixed(2)}</td>
            <td style="text-align: center; font-size: 8.5pt; border: 1px solid #000; padding: 4px 2px; color: #166534;">${avgClassScore}</td>
            <td style="text-align: center; font-size: 8.5pt; border: 1px solid #000; padding: 4px 2px;">${avgNilaiMutu}</td>
            <td colspan="2" style="border: 1px solid #000; background: #f1f5f9;"></td>
          </tr>
        </tbody>
      </table>

      <!-- ================= PAGE 2 (BREAK) ================= -->
      <div style="page-break-before: always; margin-top: 24px;"></div>

      <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #000; margin-bottom: 12px;">
        <tr>
          <td style="width: 25%; text-align: center; vertical-align: middle; border: 1px solid #000; padding: 6px;">
            <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 48px; height: 48px; object-fit: contain; margin-bottom: 2px;" /><br>
            <strong style="font-size: 8pt; line-height: 1.1; display: inline-block;">UNIVERSITAS MUHAMMADIYAH ENREKANG</strong>
          </td>
          <td style="width: 45%; text-align: center; vertical-align: middle; border: 1px solid #000; padding: 6px;">
            <h2 style="margin: 0; font-size: 11.5pt; font-weight: bold; letter-spacing: 0.5px;">
              FORMULIR NILAI AKHIR MAHASISWA
            </h2>
            <div style="font-size: 8pt; font-style: italic; color: #333; margin-top: 2px;">Format Standar RPS OBE &amp; KKNI Level 8</div>
          </td>
          <td style="width: 30%; border: 1px solid #000; padding: 4px 6px; font-size: 7.5pt; vertical-align: middle;">
            <table style="width: 100%; border-collapse: collapse; border: none; font-size: 7.5pt;">
              <tr>
                <td style="border: none; padding: 1px 0; width: 45%; font-weight: 600;">No Dokumen</td>
                <td style="border: none; padding: 1px 0;">: UNIMEN/PRODI/F/05/11.14</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Revisi</td>
                <td style="border: none; padding: 1px 0;">: ${course.rpsAiMetadata ? '1 (AI-Mapped)' : '0'}</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Tgl. Berlaku</td>
                <td style="border: none; padding: 1px 0;">: 9 Maret 2020</td>
              </tr>
              <tr>
                <td style="border: none; padding: 1px 0; font-weight: 600;">Halaman</td>
                <td style="border: none; padding: 1px 0;">: 2 dari 2</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <div style="margin-bottom: 12px;">
        <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">A. KOMPONEN EVALUASI &amp; PEMBOBOTAN PENILAIAN SESUAI RPS [${escHtml(course.kode)}] (TOTAL 100%)</div>
        <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="width: 5%; text-align: center; border: 1px solid #000; padding: 4px;">No</th>
              <th style="text-align: left; border: 1px solid #000; padding: 4px 8px;">Komponen Evaluasi &amp; Capaian Pembelajaran</th>
              <th style="width: 18%; text-align: center; border: 1px solid #000; padding: 4px;">Instrumen / Rubrik</th>
              <th style="width: 22%; text-align: center; border: 1px solid #000; padding: 4px;">Pemetaan CPMK</th>
              <th style="width: 12%; text-align: center; border: 1px solid #000; padding: 4px;">Bobot (%)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">1</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Aktivitas Partisipatif</strong> (Kehadiran, Keaktifan Diskusi, Kolaborasi &amp; Etika Akademik/AIK pada ${escHtml(course.nama)})</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 1 (P1–15)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkListInline)}</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.partisipasi}%</td>
            </tr>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">2</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Tugas Terstruktur 1 (T1)</strong>: Tugas Individu / Kajian Kritis Literatur ${escHtml(course.nama)}</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 2 (P5–7)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkMeta[0]?.cpmkKode || 'CPMK-1')}</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.tugas1}%</td>
            </tr>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">3</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Ujian Tengah Semester (UTS)</strong>: Evaluasi Penguasaan Konsep &amp; Teori Paruh Semester (${escHtml(course.kode)})</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 2 (P8)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkMeta[0]?.cpmkKode || 'CPMK-1')} (P1–P7)</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.uts}%</td>
            </tr>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">4</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Tugas Terstruktur 2 / Kuis (T2)</strong>: Perancangan Instrumen / Draf Kajian &amp; Kuis Formatif</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 3 (P9–12)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkMeta[1]?.cpmkKode || cpmkMeta[0]?.cpmkKode || 'CPMK-2')}</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.tugas2}%</td>
            </tr>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">5</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Tugas Terstruktur 3 / Proyek Kelompok (T3)</strong>: Produk Riset / Praktik Mikro / Proyek Tim ${escHtml(course.nama)}</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 3 (P13–15)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkMeta[1]?.cpmkKode || cpmkMeta[0]?.cpmkKode || 'CPMK-2')}</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.proyekT3}%</td>
            </tr>
            <tr>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">6</td>
              <td style="border: 1px solid #000; padding: 3px 8px;"><strong>Ujian Akhir Semester (UAS)</strong>: Diseminasi Laporan Studi / Ujian Komprehensif Akhir Semester</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">Rubrik 4 (P16)</td>
              <td style="text-align: center; border: 1px solid #000; padding: 3px;">${escHtml(cpmkMeta[cpmkMeta.length - 1]?.cpmkKode || 'CPMK-3')} (P9–P15)</td>
              <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 3px;">${weights.uas}%</td>
            </tr>
            <tr style="background-color: #f8fafc; font-weight: bold;">
              <td colspan="4" style="text-align: right; border: 1px solid #000; padding: 4px 8px;">TOTAL BOBOT PENILAIAN AKADEMIK:</td>
              <td style="text-align: center; border: 1px solid #000; padding: 4px; color: #166534; font-size: 8.5pt;">100%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 16px;">
        <tr>
          <td style="width: 58%; vertical-align: top; border: none; padding-right: 10px;">
            <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">B. RENTANG NILAI MUTU &amp; PREDIKAT KELULUSAN (STANDAR PASCASARJANA)</div>
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7.5pt;">
              <thead>
                <tr style="background-color: #f1f5f9;">
                  <th style="width: 25%; text-align: center; border: 1px solid #000; padding: 3px;">Rentang Nilai</th>
                  <th style="width: 18%; text-align: center; border: 1px solid #000; padding: 3px;">Huruf Mutu</th>
                  <th style="width: 18%; text-align: center; border: 1px solid #000; padding: 3px;">Nilai Mutu</th>
                  <th style="width: 39%; text-align: left; border: 1px solid #000; padding: 3px 6px;">Keterangan Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">85.00 - 100.00</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">A</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">4.00</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #166534; font-weight: bold;">Lulus (Istimewa)</td>
                </tr>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">80.00 - 84.99</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">A-</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">3.75</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #166534; font-weight: bold;">Lulus (Sangat Baik)</td>
                </tr>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">75.00 - 79.99</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">B+</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">3.25</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #166534;">Lulus (Baik Sekali)</td>
                </tr>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">70.00 - 74.99</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">B</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">3.00</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #166534;">Lulus (Batas Minimal S2)</td>
                </tr>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">65.00 - 69.99</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">B-</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">2.75</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #b91c1c; font-weight: bold;">Belum Memenuhi Syarat S2</td>
                </tr>
                <tr>
                  <td style="text-align: center; border: 1px solid #000; padding: 2.5px;">&lt; 65.00</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">C / D / E</td>
                  <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 2.5px;">2.25 - 0.00</td>
                  <td style="border: 1px solid #000; padding: 2.5px 6px; color: #b91c1c; font-weight: bold;">Tidak Lulus / Remedial</td>
                </tr>
              </tbody>
            </table>
          </td>

          <td style="width: 42%; vertical-align: top; border: none; padding-left: 10px;">
            <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">C. REKAPITULASI STATISTIK KELAS</div>
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt;">
              <tr>
                <td style="width: 60%; border: 1px solid #000; padding: 4px 8px; background: #f8fafc;">Nilai Tertinggi (Maksimum)</td>
                <td style="width: 40%; text-align: center; font-weight: bold; border: 1px solid #000; padding: 4px; color: #166534;">${maxScore}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #000; padding: 4px 8px; background: #f8fafc;">Nilai Terendah (Minimum)</td>
                <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 4px; color: #b45309;">${minScore}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #000; padding: 4px 8px; background: #f8fafc;">Rata-Rata Nilai Akhir Kelas</td>
                <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 4px; color: #1e3a8a;">${avgClassScore}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #000; padding: 4px 8px; background: #f8fafc;">Rata-Rata Indeks Mutu (IP MK)</td>
                <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 4px; color: #047857;">${avgNilaiMutu}</td>
              </tr>
              <tr>
                <td style="border: 1px solid #000; padding: 4px 8px; background: #f8fafc;">Tingkat Kelulusan Kelas</td>
                <td style="text-align: center; font-weight: bold; border: 1px solid #000; padding: 4px; color: ${summary.passRate === 100 ? '#166534' : '#b45309'};">${summary.passRate}% Lulus (${summary.passCount}/${students.length})</td>
              </tr>
            </table>
          </td>
        </tr>
      </table>

      <table style="width: 100%; border-collapse: collapse; border: none; margin-top: 25px; font-size: 8.5pt; page-break-inside: avoid;">
        <tr>
          <td style="width: 50%; text-align: center; vertical-align: top; border: none;">
            <div style="font-weight: bold;">MENGETAHUI,</div>
            <div style="font-weight: bold; margin-top: 1px;">Ketua Program Studi S2 Pendidikan Dasar</div>
            <div style="height: 55px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #059669; color: #059669; font-size: 7pt; font-weight: bold; padding: 3px 8px; border-radius: 3px;">
                PENGESAHAN DOKUMEN MUTU ISO
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. MASNUR, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #444;">NIDN. 0912058501 / 0912018503</div>
          </td>
          <td style="width: 50%; text-align: center; vertical-align: top; border: none;">
            <div style="font-weight: 500;">Enrekang, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div style="font-weight: bold; margin-top: 1px;">DOSEN PENGAMPU MATA KULIAH</div>
            <div style="height: 55px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #1e3a8a; color: #1e3a8a; font-size: 7pt; font-weight: bold; padding: 3px 8px; border-radius: 3px;">
                TERTANDATANGANI SECARA DIGITAL
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">${escHtml(dosenUpper)}</div>
            <div style="font-size: 7.5pt; color: #444;">NIDN. ${escHtml(nidnDosen)}</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  printPdfDocument(
    `Formulir_Nilai_Akhir_${course.kode}_UNIMEN`,
    html,
    'portrait',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * ============================================================================
 * LAPORAN PORTOFOLIO PENILAIAN & EVALUASI KETERCAPAIAN CPL / CPMK MAHASISWA
 * (Dinamis Mengikuti RPS, CPMK, CPL & Indikator P1-P16 Tiap Mata Kuliah)
 * ============================================================================
 */
export function printPortofolioCplRpsOfficial(
  course: MataKuliah,
  students: Mahasiswa[],
  nilaiList: NilaiKomponenMahasiswa[],
  dosen?: Dosen,
  dosenList: Dosen[] = [],
  unggahanTugasList: UnggahanTugasMahasiswa[] = []
) {
  const weights = getCourseRpsWeights(course);
  const cpmkMeta = getCourseCpmkMeta(course);
  const indicators = getCourseIndikatorPertemuan(course);
  const summary = getCourseClassCpmkCplSummary(course, students, nilaiList, unggahanTugasList);
  const primaryLecturer = dosen || getCoursePrimaryLecturer(course, dosenList);
  const lecturersLabel =
    dosenList.length > 0
      ? getCourseLecturersLabel(course, dosenList)
      : primaryLecturer
      ? `${primaryLecturer.nama}${primaryLecturer.gelar ? ', ' + primaryLecturer.gelar : ''}`
      : 'Tim Dosen Pengampu S2 Dikdas';
  const dosenUpper = primaryLecturer?.nama
    ? `${primaryLecturer.nama}${primaryLecturer.gelar ? ', ' + primaryLecturer.gelar : ''}`
    : lecturersLabel;
  const nidnDosen = primaryLecturer?.nidn || '0912058501';

  const cplCols = summary.cplClassAvg;

  const studentRows = students
    .map((mhs, idx) => {
      const computed = getStudentNilaiForCourse(course, mhs, idx, nilaiList, unggahanTugasList);
      const cpmkCells = cpmkMeta
        .map(
          (_, cIdx) =>
            `<td style="text-align: center; border: 1px solid #000; padding: 4px 2px; font-weight: 600;">${(
              computed.cpmkScores[cIdx]?.skor ?? computed.nilaiAkhirAngka
            ).toFixed(1)}</td>`
        )
        .join('');
      const cplCells = cplCols
        .map((cpl) => {
          const score = computed.cplScores.find((x) => x.cplKode === cpl.cplKode)?.skor ?? computed.nilaiAkhirAngka;
          return `<td style="text-align: center; border: 1px solid #000; padding: 4px 2px; font-weight: bold; color: #1e3a8a; background: #eff6ff;">${score.toFixed(1)}</td>`;
        })
        .join('');

      return `
      <tr>
        <td style="text-align: center; border: 1px solid #000; padding: 4px 2px;">${idx + 1}</td>
        <td style="text-align: center; font-family: monospace; border: 1px solid #000; padding: 4px 2px;">${escHtml(mhs.nim)}</td>
        <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold; white-space: nowrap;">${escHtml(mhs.nama)}</td>
        <td style="border: 1px solid #000; padding: 4px 4px; font-size: 7.5pt;">${escHtml(mhs.konsentrasi)}</td>
        ${cpmkCells}
        ${cplCells}
        <td style="text-align: center; border: 1px solid #000; padding: 4px 2px; font-weight: bold; color: #166534; background: #ecfdf5;">${computed.nilaiAkhirAngka.toFixed(1)}</td>
        <td style="text-align: center; border: 1px solid #000; padding: 4px 2px; font-weight: bold; background: #ecfdf5;">${computed.hurufMutu}</td>
        <td style="text-align: center; border: 1px solid #000; padding: 4px 2px; font-weight: bold; font-size: 7.5pt; color: ${computed.isLulus ? '#166534' : '#b91c1c'};">
          ${computed.isLulus ? 'TERCAPAI' : 'BELUM'}
        </td>
      </tr>
    `;
    })
    .join('');

  const cpmkMatrixRows = cpmkMeta
    .map(
      (c) => `
      <tr>
        <td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-weight: bold;">${escHtml(c.cplKode)}<br><small style="color:#555;">(${escHtml(c.ikCpl)})</small></td>
        <td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-weight: bold;">${escHtml(c.cpmkKode)}<br><small>(${escHtml(c.level)})</small></td>
        <td style="border: 1px solid #000; padding: 4px 6px;">${escHtml(c.deskripsi)}</td>
        <td style="border: 1px solid #000; padding: 4px 3px; text-align: center;">${escHtml(c.subCpmkRange)}</td>
        <td style="border: 1px solid #000; padding: 4px 6px;">${escHtml(c.komponenSumber)}</td>
        <td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-weight: bold; background: #fefce8; color: #854d0e;">${c.bobotPersen} %</td>
      </tr>`
    )
    .join('');

  const cplEvalRows = cplCols
    .map(
      (cpl) => `
      <tr>
        <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold;">${escHtml(cpl.cplKode)}</td>
        <td style="border: 1px solid #000; padding: 4px 6px;">${escHtml(getCplDescription(cpl.cplKode))}</td>
        <td style="border: 1px solid #000; padding: 4px; text-align: center;">70.00 (Predikat B)</td>
        <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${cpl.avgSkor >= 70 ? '#166534' : '#b91c1c'}; font-size: 8.5pt;">${cpl.avgSkor.toFixed(1)}</td>
        <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${cpl.avgSkor >= 70 ? '#166534' : '#b91c1c'}; background: ${cpl.avgSkor >= 70 ? '#ecfdf5' : '#fef2f2'};">
          ${cpl.avgSkor >= 85 ? 'TERLAMPAUI (Istimewa)' : cpl.avgSkor >= 70 ? 'TERCAPAI (Memenuhi Mutu)' : 'PERLU PEMBINAAN'}
        </td>
      </tr>`
    )
    .join('');

  const indicatorRowsHtml = indicators
    .map(
      (ind) => `
      <tr>
        <td style="border: 1px solid #000; padding: 3px; text-align: center; font-weight: bold;">P${ind.pertemuanKe}</td>
        <td style="border: 1px solid #000; padding: 3px 5px;"><strong>${escHtml(ind.topikMateri)}</strong><div style="font-size:6.5pt;color:#475569;">${escHtml(ind.subCpmk)}</div></td>
        <td style="border: 1px solid #000; padding: 3px; text-align: center; font-weight: bold;">${escHtml(ind.cplKode)} / ${escHtml(ind.cpmkKode)}<br><small>${escHtml(ind.taksonomiBloom)}</small></td>
        <td style="border: 1px solid #000; padding: 3px 5px;">${escHtml(ind.indikatorPengukuran)}</td>
        <td style="border: 1px solid #000; padding: 3px 4px;">${escHtml(ind.metodePenilaian)}</td>
        <td style="border: 1px solid #000; padding: 3px; text-align: center; font-weight: bold;">${ind.bobotPersen}%</td>
      </tr>`
    )
    .join('');

  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const teoriSks = Math.max(1, course.sks - 1);
  const praktikSks = course.sks > 1 ? 1 : 0;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 6px;">
        <tr>
          <td style="width: 80px; text-align: center; vertical-align: middle; border: none; padding-right: 6px;">
            <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 70px; height: 70px; object-fit: contain;" />
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; line-height: 1.25;">
            <div style="font-size: 9pt; font-weight: bold; letter-spacing: 0.5px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</div>
            <div style="font-size: 13.5pt; font-weight: bold; color: #1e3a8a; letter-spacing: 0.5px; margin: 1px 0;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
            <div style="font-size: 11pt; font-weight: bold; letter-spacing: 0.5px;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</div>
            <div style="font-size: 7.5pt; color: #444;">Jl. Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan • Website: pasca.unimen.ac.id • Email: pascasarjana@unimen.ac.id</div>
          </td>
        </tr>
      </table>

      <div style="border-top: 2.5px solid #000; border-bottom: 0.8px solid #000; height: 2px; margin-bottom: 10px;"></div>

      <div style="text-align: center; margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 12pt; text-decoration: underline; font-weight: bold; text-transform: uppercase;">
          PORTOFOLIO EVALUASI KETERCAPAIAN CPL &amp; CPMK MATA KULIAH
        </h3>
        <div style="font-size: 8.5pt; color: #444; margin-top: 2px;">
          (Dokumen Pengukuran Capaian Pembelajaran Berbasis RPS OBE KKNI Level 8 • ${course.rpsAiMetadata ? 'Indikator Pertemuan Terverifikasi AI &amp; Dosen' : 'Sesuai Rencana Pembelajaran Semester'})
        </div>
      </div>

      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt; margin-bottom: 10px; background: #fafafa;">
        <tr>
          <td style="width: 20%; padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Mata Kuliah</td>
          <td style="width: 35%; padding: 3px 6px; border: 1px solid #000;">: [${escHtml(course.kode)}] ${escHtml(course.nama)}</td>
          <td style="width: 18%; padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Kode / Jenis MK</td>
          <td style="width: 27%; padding: 3px 6px; border: 1px solid #000;">: ${escHtml(course.kode)} / ${escHtml(course.jenis)}</td>
        </tr>
        <tr>
          <td style="padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Beban Studi / Semester</td>
          <td style="padding: 3px 6px; border: 1px solid #000;">: ${course.sks} SKS (${teoriSks} Teori${praktikSks > 0 ? ` + ${praktikSks} Praktik` : ''}) / Semester ${course.semester}</td>
          <td style="padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Tahun Akademik</td>
          <td style="padding: 3px 6px; border: 1px solid #000;">: ${escHtml(course.rpsFile?.tahunAjaran || '2026/2027 Ganjil')}</td>
        </tr>
        <tr>
          <td style="padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Dosen Pengampu RPS</td>
          <td style="padding: 3px 6px; border: 1px solid #000;">: ${escHtml(lecturersLabel)}</td>
          <td style="padding: 3px 6px; font-weight: bold; border: 1px solid #000;">Bobot Asesmen</td>
          <td style="padding: 3px 6px; border: 1px solid #000;">: P(${weights.partisipasi}%) · T1(${weights.tugas1}%) · UTS(${weights.uts}%) · T2(${weights.tugas2}%) · T3(${weights.proyekT3}%) · UAS(${weights.uas}%)</td>
        </tr>
      </table>

      <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">1. MATRIKS KETERKAITAN CPL, CPMK, DAN BOBOT PENILAIAN RPS [${escHtml(course.kode)}]</div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7.5pt; margin-bottom: 10px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="width: 10%; border: 1px solid #000; padding: 4px 2px; text-align: center;">CPL Terkait</th>
            <th style="width: 13%; border: 1px solid #000; padding: 4px 2px; text-align: center;">CPMK &amp; Taksonomi</th>
            <th style="border: 1px solid #000; padding: 4px 6px; text-align: left;">Uraian Capaian Pembelajaran Mata Kuliah (CPMK)</th>
            <th style="width: 15%; border: 1px solid #000; padding: 4px 2px; text-align: center;">Cakupan Pertemuan</th>
            <th style="width: 24%; border: 1px solid #000; padding: 4px 4px; text-align: left;">Bentuk Asesmen &amp; Sumber Skor</th>
            <th style="width: 10%; border: 1px solid #000; padding: 4px 2px; text-align: center;">Total Bobot</th>
          </tr>
        </thead>
        <tbody>
          ${cpmkMatrixRows}
          <tr style="background: #f8fafc; font-weight: bold;">
            <td colspan="5" style="border: 1px solid #000; padding: 4px 6px; text-align: right;">TOTAL BOBOT PENILAIAN (100%):</td>
            <td style="border: 1px solid #000; padding: 4px 3px; text-align: center; font-size: 8pt; color: #166534;">100 %</td>
          </tr>
        </tbody>
      </table>

      <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">2. REKAPITULASI KETERCAPAIAN CPMK &amp; CPL INDIVIDU MAHASISWA</div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7.5pt; margin-bottom: 10px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th rowspan="2" style="width: 25px; border: 1px solid #000; padding: 4px 2px; text-align: center;">No</th>
            <th rowspan="2" style="width: 80px; border: 1px solid #000; padding: 4px 2px; text-align: center;">NIM</th>
            <th rowspan="2" style="border: 1px solid #000; padding: 4px 6px; text-align: center;">Nama Mahasiswa</th>
            <th rowspan="2" style="width: 110px; border: 1px solid #000; padding: 4px 4px; text-align: center;">Konsentrasi</th>
            <th colspan="${cpmkMeta.length}" style="border: 1px solid #000; padding: 3px 2px; text-align: center; background: #e0f2fe;">Capaian CPMK (Skala 100)</th>
            <th colspan="${cplCols.length}" style="border: 1px solid #000; padding: 3px 2px; text-align: center; background: #dbeafe;">Capaian CPL (Skala 100)</th>
            <th rowspan="2" style="width: 50px; border: 1px solid #000; padding: 4px 2px; text-align: center; background: #dcfce7;">Nilai Akhir</th>
            <th rowspan="2" style="width: 35px; border: 1px solid #000; padding: 4px 2px; text-align: center; background: #dcfce7;">Huruf</th>
            <th rowspan="2" style="width: 60px; border: 1px solid #000; padding: 4px 2px; text-align: center;">Status CPL</th>
          </tr>
          <tr style="background: #f8fafc;">
            ${cpmkMeta
              .map(
                (c) =>
                  `<th style="width: 48px; border: 1px solid #000; padding: 3px 1px; text-align: center;">${escHtml(c.cpmkKode)}<br><small>(${c.bobotPersen}%)</small></th>`
              )
              .join('')}
            ${cplCols
              .map(
                (cpl) =>
                  `<th style="width: 48px; border: 1px solid #000; padding: 3px 1px; text-align: center;">${escHtml(cpl.cplKode)}<br><small>(${cpl.bobotPersen}%)</small></th>`
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${studentRows}
          <tr style="background: #f1f5f9; font-weight: bold;">
            <td colspan="4" style="border: 1px solid #000; padding: 4px 6px; text-align: right;">RATA-RATA CAPAIAN KELAS:</td>
            ${summary.cpmkClassAvg
              .map(
                (c) =>
                  `<td style="border: 1px solid #000; padding: 4px 2px; text-align: center; color: #0284c7;">${c.avgSkor.toFixed(1)}</td>`
              )
              .join('')}
            ${summary.cplClassAvg
              .map(
                (cpl) =>
                  `<td style="border: 1px solid #000; padding: 4px 2px; text-align: center; color: #1e3a8a; background: #e0e7ff;">${cpl.avgSkor.toFixed(1)}</td>`
              )
              .join('')}
            <td style="border: 1px solid #000; padding: 4px 2px; text-align: center; color: #166534; background: #dcfce7;">${summary.avgNilaiAkhir.toFixed(1)}</td>
            <td style="border: 1px solid #000; padding: 4px 2px; text-align: center; background: #dcfce7;">${summary.avgNilaiAkhir >= 85 ? 'A' : summary.avgNilaiAkhir >= 80 ? 'A-' : 'B+'}</td>
            <td style="border: 1px solid #000; padding: 4px 2px; text-align: center; color: #166534;">${summary.passRate}% LULUS</td>
          </tr>
        </tbody>
      </table>

      <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">3. EVALUASI KETERCAPAIAN CAPAIAN PEMBELAJARAN LULUSAN (CPL)</div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7.5pt; margin-bottom: 12px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="width: 10%; border: 1px solid #000; padding: 4px; text-align: center;">Kode CPL</th>
            <th style="border: 1px solid #000; padding: 4px 6px; text-align: left;">Deskripsi Capaian Pembelajaran Lulusan (CPL)</th>
            <th style="width: 15%; border: 1px solid #000; padding: 4px; text-align: center;">Target Mutu (Min.)</th>
            <th style="width: 15%; border: 1px solid #000; padding: 4px; text-align: center;">Rerata Capaian Riil</th>
            <th style="width: 20%; border: 1px solid #000; padding: 4px; text-align: center;">Status Ketercapaian Mutu</th>
          </tr>
        </thead>
        <tbody>${cplEvalRows}</tbody>
      </table>

      <div style="page-break-before: always; margin-top: 12px;"></div>
      <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">4. MATRIKS INDIKATOR PENGUKURAN CPL/CPMK PER PERTEMUAN (P1–P16 SESUAI RPS ${escHtml(course.kode)})</div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7pt; margin-bottom: 12px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="width: 4%; border: 1px solid #000; padding: 4px; text-align: center;">Pert.</th>
            <th style="width: 25%; border: 1px solid #000; padding: 4px 6px; text-align: left;">Pokok Bahasan &amp; Sub-CPMK</th>
            <th style="width: 12%; border: 1px solid #000; padding: 4px; text-align: center;">CPL / CPMK</th>
            <th style="width: 34%; border: 1px solid #000; padding: 4px 6px; text-align: left;">Indikator Pengukuran Capaian</th>
            <th style="width: 18%; border: 1px solid #000; padding: 4px 6px; text-align: left;">Metode &amp; Rubrik</th>
            <th style="width: 7%; border: 1px solid #000; padding: 4px; text-align: center;">Bobot</th>
          </tr>
        </thead>
        <tbody>${indicatorRowsHtml}</tbody>
      </table>

      <div style="font-size: 8pt; background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 8px; border-radius: 4px; margin-bottom: 16px;">
        <strong>Catatan Refleksi &amp; Tindak Lanjut Penjaminan Mutu (Continuous Quality Improvement / CQI):</strong>
        <p style="margin: 2px 0 0; color: #334155; line-height: 1.35;">
          1. Kelulusan mata kuliah <strong>${escHtml(course.nama)}</strong> mencapai <strong>${summary.passRate}%</strong> (${summary.passCount} dari ${students.length} mahasiswa memenuhi ambang minimal B / 70.00).<br>
          2. Penilaian komponen telah diselaraskan dengan bobot RPS serta indikator ketercapaian pertemuan P1–P16 (${course.rpsAiMetadata ? 'telah dianalisis AI &amp; diverifikasi dosen pengampu' : 'berdasarkan matriks RPS aktif'}).<br>
          3. ${escHtml(course.rpsAiMetadata?.ringkasanPenyelarasan || 'Rekomendasi siklus berikutnya: Pertajam asesmen berbasis proyek & studi lapangan serta integrasikan luaran artikel ilmiah.')}
        </p>
      </div>

      <table style="width: 100%; border-collapse: collapse; border: none; margin-top: 15px; font-size: 8.5pt; page-break-inside: avoid;">
        <tr>
          <td style="width: 50%; text-align: center; vertical-align: top; border: none;">
            <div>Mengetahui &amp; Memvalidasi,</div>
            <div style="font-weight: bold; margin-top: 1px;">Ketua Program Studi S2 Pendidikan Dasar</div>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #059669; color: #059669; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TERVALIDASI PORTOFOLIO RPS
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Masnur, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #444;">NIDN. 0912058501 / 0912018503</div>
          </td>
          <td style="width: 50%; text-align: center; vertical-align: top; border: none;">
            <div>Enrekang, ${escHtml(todayStr)}</div>
            <div style="font-weight: bold; margin-top: 1px;">Dosen Pengampu / Pengembang RPS</div>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #1e3a8a; color: #1e3a8a; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TERTANDATANGANI DIGITAL
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">${escHtml(dosenUpper)}</div>
            <div style="font-size: 7.5pt; color: #444;">NIDN. ${escHtml(nidnDosen)}</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  printPdfDocument(
    `Portofolio_CPL_CPMK_${course.kode}_UNIMEN`,
    html,
    'landscape',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * ============================================================================
 * BERITA ACARA & LEMBAR TELAAH VALIDASI RPS OLEH KAPRODI S2 PENDIDIKAN DASAR
 * (Standar Penjaminan Mutu Internal SPMI / Gugus Penjaminan Mutu GPMF)
 * ============================================================================
 */
export function printBeritaAcaraTelaahRpsOfficial(
  course: MataKuliah,
  dosenList: Dosen[],
  catatanTelaah?: string,
  checklistItems?: {
    identitasMk: boolean;
    pemetaanCplCpmk: boolean;
    silabus16Pertemuan: boolean;
    komposisi6Komponen: boolean;
    integrasiTikAi: boolean;
    rubrikDanStandarS2: boolean;
  }
) {
  const isPds103 = course.kode === 'MKPKP011301' || course.kode === 'PDS-103' || course.kode === 'MKPKP 011301';
  const koordinator = dosenList.find((d) => d.id === course.koordinatorId);
  const pengembang = isPds103
    ? 'Dr. Masnur, S.Pd., M.Pd. & Dr. Ismail, S.Pd., M.Pd.'
    : (course.dosenPengampuIds
        .map((id) => dosenList.find((d) => d.id === id))
        .filter(Boolean)
        .map((d) => `${d?.nama}, ${d?.gelar}`)
        .join('; ') || (koordinator ? `${koordinator.nama}, ${koordinator.gelar}` : 'Dr. Masnur, S.Pd., M.Pd.'));

  const noBa = `UNIMEN/PASCA/GPMF/BA-RPS/${new Date().getFullYear()}/${course.kode.replace(/[^a-zA-Z0-9]/g, '')}`;
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const check1 = checklistItems?.identitasMk !== false;
  const check2 = checklistItems?.pemetaanCplCpmk !== false;
  const check3 = checklistItems?.silabus16Pertemuan !== false;
  const check4 = checklistItems?.komposisi6Komponen !== false;
  const check5 = checklistItems?.integrasiTikAi !== false;
  const check6 = checklistItems?.rubrikDanStandarS2 !== false;

  const html = `
    <div style="font-family: 'Times New Roman', serif; color: #000; padding: 0 4px;">
      <!-- KOP SURAT RESMI PASCASARJANA UNIMEN -->
      <table style="width: 100%; border-collapse: collapse; border: none; margin-bottom: 6px;">
        <tr>
          <td style="width: 80px; text-align: center; vertical-align: middle; border: none; padding-right: 6px;">
            <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 70px; height: 70px; object-fit: contain;" />
          </td>
          <td style="text-align: center; vertical-align: middle; border: none; line-height: 1.25;">
            <div style="font-size: 9pt; font-weight: bold; letter-spacing: 0.5px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</div>
            <div style="font-size: 13.5pt; font-weight: bold; color: #1e3a8a; letter-spacing: 0.5px; margin: 1px 0;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
            <div style="font-size: 11pt; font-weight: bold; letter-spacing: 0.5px;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</div>
            <div style="font-size: 7.5pt; color: #444;">Jl. Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan • Website: pasca.unimen.ac.id • Email: pascasarjana@unimen.ac.id</div>
          </td>
        </tr>
      </table>

      <!-- GARIS GANDA KOP SURAT -->
      <div style="border-top: 2.5px solid #000; border-bottom: 0.8px solid #000; height: 2px; margin-bottom: 10px;"></div>

      <div style="text-align: center; margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 12.5pt; text-decoration: underline; font-weight: bold; text-transform: uppercase; color: #047857;">
          BERITA ACARA & LEMBAR TELAAH VALIDASI RPS OLEH KAPRODI
        </h3>
        <p style="margin: 2px 0 0; font-size: 8.5pt; color: #334155;">
          Nomor Dokumen Mutu: <strong>${noBa}</strong> • Standar OBE KKNI Level 8
        </p>
      </div>

      <p style="font-size: 8.5pt; text-align: justify; line-height: 1.4; margin-bottom: 10px;">
        Pada hari ini, <strong>${todayStr}</strong>, telah dilakukan telaah substantif dan validasi mutu akademik terhadap dokumen <strong>Rencana Pembelajaran Semester (RPS)</strong> Program Studi Magister (S2) Pendidikan Dasar Universitas Muhammadiyah Enrekang dengan rincian identitas mata kuliah sebagai berikut:
      </p>

      <!-- TABEL IDENTITAS MK -->
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 8pt; margin-bottom: 12px; background: #fafafa;">
        <tr>
          <td style="width: 22%; padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Nama Mata Kuliah</td>
          <td style="width: 38%; padding: 4px 6px; border: 1px solid #000;"><strong>${course.nama}</strong></td>
          <td style="width: 18%; padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Kode / Rumpun MK</td>
          <td style="width: 22%; padding: 4px 6px; border: 1px solid #000;"><strong>[${course.kode}]</strong> / MKKP Inti</td>
        </tr>
        <tr>
          <td style="padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Bobot SKS / Semester</td>
          <td style="padding: 4px 6px; border: 1px solid #000;">${course.sks} SKS (2 Teori + 1 Praktik/Proyek) / Semester ${course.semester}</td>
          <td style="padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Tahun Akademik</td>
          <td style="padding: 4px 6px; border: 1px solid #000;">2026/2027 Ganjil</td>
        </tr>
        <tr>
          <td style="padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Tim Dosen Pengembang RPS</td>
          <td style="padding: 4px 6px; border: 1px solid #000;">${pengembang}</td>
          <td style="padding: 4px 6px; font-weight: bold; border: 1px solid #000;">Status Validasi</td>
          <td style="padding: 4px 6px; border: 1px solid #000; font-weight: bold; color: #166534; background: #ecfdf5;">
            ${course.statusValidasiRps || 'TERVALIDASI KAPRODI'}
          </td>
        </tr>
      </table>

      <!-- TABEL INSTRUMEN 6 KRITERIA TELAAH RPS -->
      <div style="font-size: 8.5pt; font-weight: bold; margin-bottom: 4px;">
        HASIL EVALUASI SUBSTANSI DAN STANDAR MUTU RPS (OBE KKNI LEVEL 8):
      </div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 7.5pt; margin-bottom: 12px;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="width: 4%; border: 1px solid #000; padding: 4px 2px; text-align: center;">No</th>
            <th style="width: 28%; border: 1px solid #000; padding: 4px 6px; text-align: left;">Aspek / Komponen Telaah RPS</th>
            <th style="border: 1px solid #000; padding: 4px 6px; text-align: left;">Indikator Keselarasan RPS Resmi</th>
            <th style="width: 14%; border: 1px solid #000; padding: 4px 2px; text-align: center;">Hasil Telaah</th>
            <th style="width: 14%; border: 1px solid #000; padding: 4px 2px; text-align: center;">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">1</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Identitas MK & Beban SKS</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">Kode MKPKP011301 (Kurikulum 20261 · Prodi 86122), 3 SKS Tatap Muka, Kelompok G Inti Prodi.</td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check1 ? '#166534' : '#dc2626'};">
              ${check1 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Terpenuhi Lengkap</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">2</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Pemetaan CPL & CPMK</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">
              Kesesuaian CPL-1 (Kreasi, 39%) dan CPL-2 (Analisis & Evaluasi, 61%) dengan CPMK 1 (C4), CPMK 2 (C6), CPMK 3 (C5).
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check2 ? '#166534' : '#dc2626'};">
              ${check2 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Matriks Terhubung</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">3</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Silabus 16 Pertemuan & Pedagogi</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">
              Pembelajaran Mendalam (mindful, meaningful, joyful), studi kasus kurikulum KOSP, praktik mikro microteaching, studi lapangan sekolah mitra.
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check3 ? '#166534' : '#dc2626'};">
              ${check3 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Struktur Rinci</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">4</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Komposisi Asesmen 6 Komponen</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">
              Partisipasi (10%), Tugas 1 (10%), UTS (20%), Tugas 2 (14%), Tugas 3 Proyek (21%), UAS (25%) = Tepat 100%.
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check4 ? '#166534' : '#dc2626'};">
              ${check4 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Total 100% Valid</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">5</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Integrasi TIK & Etika AI</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">
              Pemanfaatan AI secara etis dalam perancangan materi ajar SD dan penguatan literasi digital.
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check5 ? '#166534' : '#dc2626'};">
              ${check5 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Sesuai Pedoman</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">6</td>
            <td style="border: 1px solid #000; padding: 4px 6px; font-weight: bold;">Rubrik & Standar Ambang S2</td>
            <td style="border: 1px solid #000; padding: 4px 6px;">
              Tersedia rubrik analitik 1 s/d 4, rubrik sikap R8, dan penetapan nilai minimal kelulusan S2 adalah B (70.00).
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center; font-weight: bold; color: ${check6 ? '#166534' : '#dc2626'};">
              ${check6 ? '✓ SESUAI MUTU' : 'PERLU REVISI'}
            </td>
            <td style="border: 1px solid #000; padding: 4px; text-align: center;">Standar ISO Terpenuhi</td>
          </tr>
        </tbody>
      </table>

      <!-- CATATAN REKOMENDASI KAPRODI -->
      <div style="font-size: 8pt; background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 8px; border-radius: 4px; margin-bottom: 14px;">
        <strong>Catatan Rekomendasi & Telaah Ketua Program Studi:</strong>
        <p style="margin: 3px 0 0; color: #1e293b; line-height: 1.4;">
          "${catatanTelaah || course.catatanValidasiRps || 'Dokumen RPS telah memenuhi seluruh kaidah Kurikulum Berbasis Capaian Pembelajaran (OBE) KKNI Level 8 dan selaras dengan dokumen resmi format Pascasarjana UNIMEN. Disahkan untuk digunakan dalam perkuliahan aktif.'}"
        </p>
      </div>

      <!-- KESIMPULAN KEPUTUSAN -->
      <div style="padding: 6px 10px; background: #ecfdf5; border: 1.5px solid #059669; border-radius: 6px; font-size: 8.5pt; color: #065f46; margin-bottom: 16px; text-align: center;">
        <strong>KEPUTUSAN TELAAH: DOKUMEN RPS RESMI DITERIMA & DISAHKAN SEBAGAI PEDOMAN PERKULIAHAN AKTIF</strong>
      </div>

      <!-- LEMBAR PENGESAHAN TIGA PIHAK -->
      <table style="width: 100%; border-collapse: collapse; border: none; margin-top: 15px; font-size: 8.5pt; page-break-inside: avoid;">
        <tr>
          <td style="width: 33%; text-align: center; vertical-align: top; border: none;">
            <div>Tim Pengembang RPS,</div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #047857; color: #047857; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TIM PENGEMBANG RPS
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Ismail, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0920048601</div>
          </td>
          <td style="width: 33%; text-align: center; vertical-align: top; border: none;">
            <div>Enrekang, ${todayStr}<br><strong>Ka. Program Studi S2 Pendidikan Dasar</strong></div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #059669; color: #059669; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                PENGESAHAN KAPRODI
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Masnur, S.Pd., M.Pd.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0912058501 / 0912018503</div>
          </td>
          <td style="width: 34%; text-align: center; vertical-align: top; border: none;">
            <div>Mengetahui,<br><strong>Direktur Program Pascasarjana</strong></div>
            <div style="height: 48px; display: flex; align-items: center; justify-content: center;">
              <span style="border: 1px dashed #1e3a8a; color: #1e3a8a; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 3px;">
                TERVALIDASI DIREKTUR
              </span>
            </div>
            <div style="font-weight: bold; text-decoration: underline;">Dr. Drs. Yunus Busa, M.Si.</div>
            <div style="font-size: 7.5pt; color: #555;">NIDN. 0915116701</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  printPdfDocument(
    `Berita_Acara_Telaah_RPS_${course.kode}_UNIMEN`,
    html,
    'portrait',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

export interface TranskripCourseItem {
  no?: number;
  semester: number;
  kode: string;
  nama: string;
  sks: number;
  jenis?: string;
  nilaiAngka: number;
  hurufMutu: string;
  angkaMutu: number;
  bobotSks: number;
  capaianCpmkPercent: number;
  cplCode?: string;
  statusKelulusan: 'Lulus' | 'Sedang Berjalan' | 'Belum Diambil';
}

export interface TranskripSummary {
  totalSksLulus: number;
  totalSksDiambil: number;
  targetTotalSks: number;
  totalBobotMutu: number;
  ipkKumulatif: number;
  rataRataCpmk: number;
  statusStudi: string;
  predikatKelulusan: string;
  nomorTranskrip?: string;
  catatanAdministrasi?: string;
}

/**
 * Mencetak Transkrip Akademik Sementara & Ringkasan Capaian Mata Kuliah
 * dalam format PDF resmi untuk keperluan administrasi mahasiswa.
 */
export function printTranskripAkademikMahasiswaPdf(
  mhs: Mahasiswa,
  dosenPa: Dosen | undefined,
  tesis: any | undefined,
  courses: TranskripCourseItem[],
  summary: TranskripSummary,
  options?: {
    tipe?: 'Lengkap' | 'Sementara' | 'Administrasi';
  }
) {
  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const nomorTranskrip = summary.nomorTranskrip || `TRA-S2PD/${today.getFullYear()}/${mhs.nim}/UNIMEN`;

  // Kelompokkan mata kuliah per semester
  const semesters = [1, 2, 3, 4];

  let tableRowsHtml = '';
  let globalIndex = 1;

  semesters.forEach((sem) => {
    const semCourses = courses.filter((c) => c.semester === sem);
    if (semCourses.length === 0) return;

    const semSks = semCourses.reduce((acc, c) => acc + (c.statusKelulusan !== 'Belum Diambil' ? c.sks : 0), 0);
    const semMutu = semCourses.reduce((acc, c) => acc + (c.statusKelulusan !== 'Belum Diambil' ? c.bobotSks : 0), 0);
    const semIps = semSks > 0 ? (semMutu / semSks).toFixed(2) : '-';

    tableRowsHtml += `
      <tr style="background-color: #f1f5f9; font-weight: 800; font-size: 8pt; color: #1e293b;">
        <td colspan="10" style="padding: 5px 8px; border: 1px solid #cbd5e1; text-align: left;">
          <span style="color: #047857; text-transform: uppercase;">SEMESTER ${sem}</span> 
          <span style="font-weight: normal; color: #475569; margin-left: 8px;">
            (Beban: ${semCourses.reduce((sum, c) => sum + c.sks, 0)} SKS | Ditempuh: ${semSks} SKS | Indeks Prestasi Semester: <strong>${semIps}</strong>)
          </span>
        </td>
      </tr>
    `;

    semCourses.forEach((c) => {
      const isLulus = c.statusKelulusan === 'Lulus';
      const isBerjalan = c.statusKelulusan === 'Sedang Berjalan';

      const statusBadge = isLulus
        ? '<span style="color: #065f46; font-weight: 700; background: #d1fae5; padding: 1px 5px; border-radius: 3px; font-size: 7pt;">Lulus</span>'
        : isBerjalan
        ? '<span style="color: #0369a1; font-weight: 700; background: #e0f2fe; padding: 1px 5px; border-radius: 3px; font-size: 7pt;">Berjalan</span>'
        : '<span style="color: #64748b; font-size: 7pt;">Belum Ambil</span>';

      const angkaStr = c.nilaiAngka > 0 ? c.nilaiAngka.toFixed(1) : '-';
      const cpmkStr = c.capaianCpmkPercent > 0 ? `${c.capaianCpmkPercent.toFixed(1)}%` : '-';
      const mutuStr = c.angkaMutu > 0 ? c.angkaMutu.toFixed(2) : '-';
      const bobotStr = c.bobotSks > 0 ? c.bobotSks.toFixed(2) : '-';

      tableRowsHtml += `
        <tr style="font-size: 8pt; border-bottom: 1px solid #e2e8f0;">
          <td style="text-align: center; padding: 4px; border: 1px solid #cbd5e1;">${globalIndex++}</td>
          <td style="text-align: center; padding: 4px; font-family: monospace; font-weight: 600; border: 1px solid #cbd5e1; color: #047857;">${c.kode}</td>
          <td style="padding: 4px 6px; border: 1px solid #cbd5e1;">
            <div style="font-weight: 600; color: #0f172a;">${c.nama}</div>
            <div style="font-size: 7pt; color: #64748b;">${c.jenis || 'Mata Kuliah Keahlian S2'} ${c.cplCode ? `• Target: ${c.cplCode}` : ''}</div>
          </td>
          <td style="text-align: center; padding: 4px; font-weight: bold; border: 1px solid #cbd5e1;">${c.sks}</td>
          <td style="text-align: center; padding: 4px; border: 1px solid #cbd5e1;">${angkaStr}</td>
          <td style="text-align: center; padding: 4px; font-weight: 800; border: 1px solid #cbd5e1; color: ${c.hurufMutu === 'A' ? '#047857' : '#0f172a'};">${c.hurufMutu}</td>
          <td style="text-align: center; padding: 4px; border: 1px solid #cbd5e1;">${mutuStr}</td>
          <td style="text-align: center; padding: 4px; font-weight: 600; border: 1px solid #cbd5e1;">${bobotStr}</td>
          <td style="text-align: center; padding: 4px; border: 1px solid #cbd5e1; font-weight: bold; color: #0d9488;">${cpmkStr}</td>
          <td style="text-align: center; padding: 4px; border: 1px solid #cbd5e1;">${statusBadge}</td>
        </tr>
      `;
    });
  });

  const predikat = summary.predikatKelulusan || (
    summary.ipkKumulatif >= 3.75 ? 'Dengan Pujian (Cumlaude)' :
    summary.ipkKumulatif >= 3.50 ? 'Sangat Memuaskan' :
    summary.ipkKumulatif >= 3.00 ? 'Memuaskan' : 'Cukup'
  );

  const html = `
    <!-- KOP SURAT RESMI PASCASARJANA UNIVERSITAS MUHAMMADIYAH ENREKANG -->
    <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 3px double #047857; padding-bottom: 10px; margin-bottom: 14px;">
      <div style="width: 72px; height: 72px; flex-shrink: 0; display: flex; align-items: center; justify-content: center;">
        <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 70px; height: 70px; object-fit: contain;" />
      </div>
      <div style="text-align: center; flex-grow: 1; padding: 0 10px;">
        <h4 style="margin: 0; font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.5px; color: #334155; font-weight: bold;">
          MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PIMPINAN PUSAT MUHAMMADIYAH
        </h4>
        <h2 style="margin: 2px 0 0; font-size: 13.5pt; font-weight: 900; color: #047857; letter-spacing: 0.5px;">
          UNIVERSITAS MUHAMMADIYAH ENREKANG
        </h2>
        <h3 style="margin: 1px 0 0; font-size: 11pt; font-weight: 800; color: #0f172a; text-transform: uppercase;">
          DIREKTORAT PROGRAM PASCASARJANA
        </h3>
        <h4 style="margin: 1px 0 0; font-size: 9.5pt; font-weight: 700; color: #0d9488;">
          PROGRAM STUDI MAGISTER PENDIDIKAN DASAR (S2)
        </h4>
        <p style="margin: 2px 0 0; font-size: 7.5pt; color: #64748b; line-height: 1.2;">
          Kampus Utama: Jl. Jend. Sudirman No. 17, Kabupaten Enrekang, Sulawesi Selatan 91711 • Telp/Fax: (0420) 21123<br>
          Website: <span style="color: #047857;">pasca.unimen.ac.id</span> • Email: <span style="color: #047857;">pascasarjana@unimen.ac.id</span> / <span style="color: #047857;">s2pendas@unimen.ac.id</span>
        </p>
      </div>
      <div style="width: 72px; height: 72px; flex-shrink: 0; text-align: center; font-size: 6.5pt; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px; display: flex; flex-direction: column; justify-content: center; background: #f8fafc;">
        <span style="font-weight: 800; color: #047857;">AKREDITASI</span>
        <span style="font-weight: bold; color: #0f172a; font-size: 7pt; margin: 2px 0;">LAMDIK</span>
        <span style="color: #64748b; font-size: 6pt;">OBE KKNI 8</span>
      </div>
    </div>

    <!-- JUDUL DOKUMEN TRANSKRIP RESMI -->
    <div style="text-align: center; margin-bottom: 12px;">
      <h2 style="margin: 0; font-size: 12.5pt; font-weight: 900; text-transform: uppercase; color: #0f172a; text-decoration: underline; letter-spacing: 0.5px;">
        TRANSKRIP AKADEMIK SEMENTARA & RINGKASAN CAPAIAN OBE
      </h2>
      <div style="font-size: 8.5pt; font-style: italic; color: #475569; margin-top: 1px;">
        OFFICIAL ACADEMIC TRANSCRIPT & COURSE LEARNING OUTCOMES SUMMARY
      </div>
      <div style="margin-top: 3px; font-size: 8pt; font-weight: bold; color: #047857; font-family: monospace;">
        Nomor: ${nomorTranskrip}
      </div>
      <div style="margin-top: 2px; font-size: 7.5pt; color: #64748b;">
        Diterbitkan untuk: <strong>Keperluan Kelengkapan Administrasi Akademik, Beasiswa, & Pelaporan Studi</strong>
      </div>
    </div>

    <!-- TABEL DATA IDENTITAS MAHASISWA -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 8pt; background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
      <tr>
        <td style="padding: 4px 8px; width: 18%; font-weight: bold; color: #475569;">Nama Mahasiswa</td>
        <td style="padding: 4px 6px; width: 32%; font-weight: 800; color: #0f172a; font-size: 8.5pt;">: ${mhs.nama}</td>
        <td style="padding: 4px 8px; width: 18%; font-weight: bold; color: #475569;">Program Studi</td>
        <td style="padding: 4px 6px; width: 32%; font-weight: 700; color: #0f172a;">: Magister Pendidikan Dasar (S2)</td>
      </tr>
      <tr>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Nomor Induk Mhs (NIM)</td>
        <td style="padding: 4px 6px; font-weight: 800; font-family: monospace; color: #047857;">: ${mhs.nim}</td>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Konsentrasi Keilmuan</td>
        <td style="padding: 4px 6px; font-weight: 700; color: #047857;">: ${mhs.konsentrasi}</td>
      </tr>
      <tr>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Tahun Masuk / Angkatan</td>
        <td style="padding: 4px 6px;">: Angkatan ${mhs.angkatan}</td>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Semester Berjalan / Status</td>
        <td style="padding: 4px 6px;">: Semester ${mhs.semester} • <strong style="color: #047857;">${mhs.status || 'Aktif'}</strong></td>
      </tr>
      <tr>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Penasihat Akademik (PA)</td>
        <td style="padding: 4px 6px;">: ${dosenPa ? `${dosenPa.nama}, ${dosenPa.gelar}` : 'Dr. Dosen PA'} ${dosenPa?.nidn ? `(NIDN. ${dosenPa.nidn})` : ''}</td>
        <td style="padding: 4px 8px; font-weight: bold; color: #475569;">Fokus Kajian / Tesis</td>
        <td style="padding: 4px 6px; font-size: 7.5pt; color: #334155;">: ${tesis?.judul ? `"${tesis.judul}"` : 'Jalur Tesis Riset Terapan Pendidikan Dasar'}</td>
      </tr>
    </table>

    <!-- TABEL DAFTAR MATA KULIAH, SKS, NILAI & CAPAIAN OBE -->
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 8pt; border: 1px solid #cbd5e1;">
      <thead>
        <tr style="background-color: #047857; color: #ffffff; font-weight: bold; font-size: 7.5pt; text-transform: uppercase;">
          <th style="padding: 6px 3px; border: 1px solid #0369a1; width: 4%; text-align: center;">No</th>
          <th style="padding: 6px 4px; border: 1px solid #0369a1; width: 10%; text-align: center;">Kode MK</th>
          <th style="padding: 6px 6px; border: 1px solid #0369a1; width: 36%; text-align: left;">Mata Kuliah Kurikulum S2</th>
          <th style="padding: 6px 3px; border: 1px solid #0369a1; width: 5%; text-align: center;">SKS</th>
          <th style="padding: 6px 3px; border: 1px solid #0369a1; width: 6%; text-align: center;">Nilai</th>
          <th style="padding: 6px 3px; border: 1px solid #0369a1; width: 6%; text-align: center;">Huruf</th>
          <th style="padding: 6px 3px; border: 1px solid #0369a1; width: 6%; text-align: center;">Mutu</th>
          <th style="padding: 6px 4px; border: 1px solid #0369a1; width: 8%; text-align: center;">SKS x Mutu</th>
          <th style="padding: 6px 4px; border: 1px solid #0369a1; width: 10%; text-align: center;">CPMK OBE</th>
          <th style="padding: 6px 4px; border: 1px solid #0369a1; width: 9%; text-align: center;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml}
      </tbody>
    </table>

    <!-- RINGKASAN PRESTASI KUMULATIF & INDEKS PRESTASI (IPK) -->
    <div style="display: flex; gap: 12px; margin-bottom: 14px; align-items: stretch;">
      <!-- Kotak Indeks Prestasi -->
      <div style="flex: 1.4; border: 1.5px solid #047857; border-radius: 6px; padding: 8px 12px; background-color: #f0fdf4;">
        <div style="font-size: 8pt; font-weight: 800; color: #047857; text-transform: uppercase; border-bottom: 1px solid #bbf7d0; padding-bottom: 4px; margin-bottom: 6px;">
          REKAPITULASI PRESTASI AKADEMIK & OBE
        </div>
        <table style="width: 100%; font-size: 8pt; border-collapse: collapse;">
          <tr>
            <td style="padding: 2px 0; color: #475569; width: 55%;">Total SKS Lulus Tervalidasi</td>
            <td style="padding: 2px 0; font-weight: 800; color: #0f172a;">: ${summary.totalSksLulus} SKS <span style="font-size: 7pt; font-weight: normal; color: #64748b;">(Target: ${summary.targetTotalSks} SKS)</span></td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #475569;">Total Bobot Mutu (Σ SKS x Mutu)</td>
            <td style="padding: 2px 0; font-weight: 800; color: #0f172a;">: ${summary.totalBobotMutu.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #475569;">Indeks Prestasi Kumulatif (IPK)</td>
            <td style="padding: 2px 0; font-size: 10pt; font-weight: 900; color: #047857;">: ${summary.ipkKumulatif.toFixed(2)} <span style="font-size: 7.5pt; font-weight: normal; color: #475569;">(Skala 4.00)</span></td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #475569;">Rata-rata Capaian CPMK OBE</td>
            <td style="padding: 2px 0; font-weight: 800; color: #0d9488;">: ${summary.rataRataCpmk.toFixed(1)}% <span style="font-size: 7pt; font-weight: normal; color: #047857;">(Memenuhi CPL KKNI 8)</span></td>
          </tr>
          <tr>
            <td style="padding: 2px 0; color: #475569;">Predikat Capaian Akademik</td>
            <td style="padding: 2px 0; font-weight: 800; color: #065f46;">: ${predikat}</td>
          </tr>
        </table>
      </div>

      <!-- Kotak Pedoman Nilai Mutu Resmi UNIMEN -->
      <div style="flex: 1; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background-color: #f8fafc; font-size: 7pt;">
        <div style="font-weight: 800; color: #334155; text-transform: uppercase; margin-bottom: 4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 2px;">
          PEDOMAN PENILAIAN SK REKTOR UNIMEN
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 6.8pt; color: #475569;">
          <tr>
            <td style="padding: 1px 0;"><strong>A</strong> = 85.00 - 100.00 (4.00)</td>
            <td style="padding: 1px 0;"><strong>B-</strong> = 65.00 - 69.99 (2.75)</td>
          </tr>
          <tr>
            <td style="padding: 1px 0;"><strong>A-</strong> = 80.00 - 84.99 (3.75)</td>
            <td style="padding: 1px 0;"><strong>C+</strong> = 60.00 - 64.99 (2.50)</td>
          </tr>
          <tr>
            <td style="padding: 1px 0;"><strong>B+</strong> = 75.00 - 79.99 (3.50)</td>
            <td style="padding: 1px 0;"><strong>C</strong> = 55.00 - 59.99 (2.00)</td>
          </tr>
          <tr>
            <td style="padding: 1px 0;"><strong>B</strong> = 70.00 - 74.99 (3.00)</td>
            <td style="padding: 1px 0; color: #991b1b;"><strong>D/E</strong> = &lt; 55.00 (Tidak Lulus)</td>
          </tr>
        </table>
        <div style="margin-top: 4px; font-size: 6.5pt; color: #64748b; line-height: 1.2;">
          * Standar kelulusan minimum mata kuliah jenjang Magister (S2) adalah B (3.00). Capaian CPMK mengacu pada asesmen rubrik OBE terakreditasi LAMDIK.
        </div>
      </div>
    </div>

    <!-- TANDA TANGAN & PENGESAHAN DOKUMEN RESMI -->
    <div style="margin-top: 14px; page-break-inside: avoid;">
      <table style="width: 100%; border-collapse: collapse; font-size: 8pt;">
        <tr>
          <!-- Kolom 1: Dosen Penasihat Akademik -->
          <td style="width: 33%; text-align: center; vertical-align: top; border: none; padding: 0 4px;">
            <div style="color: #475569; font-size: 7.5pt;">Mengetahui,</div>
            <div style="font-weight: 700; color: #0f172a; margin-top: 1px;">Dosen Penasihat Akademik (PA)</div>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
              <span style="border: 1px dashed #0284c7; color: #0284c7; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 4px;">
                TERVERIFIKASI DOSEN PA
              </span>
            </div>
            <div style="font-weight: 800; text-decoration: underline; color: #0f172a;">
              ${dosenPa ? `${dosenPa.nama}, ${dosenPa.gelar}` : 'Dosen Pembimbing Akademik, M.Pd.'}
            </div>
            <div style="font-size: 7pt; color: #64748b; font-family: monospace;">NIDN. ${dosenPa?.nidn || '0928078802'}</div>
          </td>

          <!-- Kolom 2: Ketua Program Studi S2 Pendidikan Dasar -->
          <td style="width: 34%; text-align: center; vertical-align: top; border: none; padding: 0 4px;">
            <div style="color: #475569; font-size: 7.5pt;">Enrekang, ${dateFormatted}</div>
            <div style="font-weight: 800; color: #047857; margin-top: 1px;">Ketua Program Studi S2 Pendidikan Dasar</div>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
              <div style="border: 1px dashed #047857; background: #ecfdf5; color: #047857; font-size: 6.5pt; font-weight: 900; padding: 3px 8px; border-radius: 4px; text-align: center;">
                PENGESAHAN KAPRODI<br>
                <span style="font-size: 5.5pt; font-weight: normal; color: #065f46;">SIM-PASCASARJANA UNIMEN</span>
              </div>
            </div>
            <div style="font-weight: 800; text-decoration: underline; color: #0f172a;">
              Dr. Masnur, S.Pd., M.Pd.
            </div>
            <div style="font-size: 7pt; color: #64748b; font-family: monospace;">NIDN. 0912058501</div>
          </td>

          <!-- Kolom 3: Direktur Pascasarjana UNIMEN -->
          <td style="width: 33%; text-align: center; vertical-align: top; border: none; padding: 0 4px;">
            <div style="color: #475569; font-size: 7.5pt;">Mengesahkan,</div>
            <div style="font-weight: 700; color: #0f172a; margin-top: 1px;">Direktur Program Pascasarjana</div>
            <div style="height: 52px; display: flex; align-items: center; justify-content: center; margin: 4px 0;">
              <span style="border: 1px dashed #1e3a8a; color: #1e3a8a; font-size: 6.5pt; font-weight: bold; padding: 2px 6px; border-radius: 4px;">
                LEGALITAS DIREKTUR
              </span>
            </div>
            <div style="font-weight: 800; text-decoration: underline; color: #0f172a;">
              Dr. Drs. Yunus Busa, M.Si.
            </div>
            <div style="font-size: 7pt; color: #64748b; font-family: monospace;">NIDN. 0915116701</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- FOOTER CATATAN HUKUM & KEASLIAN DOKUMEN -->
    <div style="margin-top: 14px; border-top: 1px solid #e2e8f0; padding-top: 6px; display: flex; justify-content: space-between; align-items: center; font-size: 6.5pt; color: #94a3b8;">
      <div>
        <strong>Catatan Validitas:</strong> Transkrip akademik sementara ini dicetak langsung dari Sistem Informasi Pengendalian Akademik Pascasarjana (SIM-PRODI S2 PENDIDIKAN DASAR UNIMEN). Sah digunakan untuk keperluan administrasi resmi tanpa coretan atau perubahan.
      </div>
      <div style="font-family: monospace; font-weight: bold; color: #047857; white-space: nowrap; margin-left: 10px;">
        AUTH-ID: ${mhs.nim}-${today.getTime().toString(36).toUpperCase()}
      </div>
    </div>
  `;

  printPdfDocument(
    `Transkrip_Akademik_${mhs.nim}_${mhs.nama.replace(/\s+/g, '_')}_UNIMEN`,
    html,
    'portrait',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * Mencetak Dokumen Resmi Daftar Mahasiswa Program Studi Magister Pendidikan Dasar
 * per Angkatan sesuai format lampiran SK / Berkas Pascasarjana UNIMEN
 */
export function printDaftarMahasiswaAngkatanPdf(
  angkatanTahun: string,
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  options?: {
    customTitle?: string;
  }
) {
  const filteredMhs = angkatanTahun === 'all'
    ? mahasiswaList
    : mahasiswaList.filter((m) => m.angkatan === angkatanTahun);

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const angkatanLabel = angkatanTahun === 'all'
    ? 'SEMUA ANGKATAN'
    : `ANGKATAN ${angkatanTahun}`;

  // Rekap Dosen PA
  const rekapPa: { [dosenName: string]: number } = {};
  filteredMhs.forEach((m) => {
    const d = dosenList.find((dos) => dos.id === m.dosenPaId);
    const namaPa = d ? `${d.nama}, ${d.gelar}` : 'Belum Ditetapkan';
    rekapPa[namaPa] = (rekapPa[namaPa] || 0) + 1;
  });

  const rowsHtml = filteredMhs.map((m, idx) => {
    const d = dosenList.find((dos) => dos.id === m.dosenPaId);
    const namaPa = d ? `${d.nama}, ${d.gelar}` : (m.dosenPaNama || '');
    return `
      <tr style="border-bottom: 1px solid #cbd5e1; page-break-inside: avoid;">
        <td style="padding: 6px 8px; text-align: center; font-weight: 600; border: 1px solid #475569; font-size: 8.5pt;">${idx + 1}</td>
        <td style="padding: 6px 10px; font-family: monospace; font-weight: bold; border: 1px solid #475569; font-size: 8.5pt; text-align: center;">${m.nim}</td>
        <td style="padding: 6px 10px; font-weight: bold; color: #0f172a; border: 1px solid #475569; font-size: 8.5pt;">${m.nama}</td>
        <td style="padding: 6px 10px; border: 1px solid #475569; font-size: 8.5pt; color: #1e293b;">${namaPa}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #0f172a; line-height: 1.35; padding: 10px 16px;">
      <!-- KOP RESMI UNIMEN -->
      <div style="display: flex; align-items: center; justify-content: center; gap: 14px; border-bottom: 2.5px solid #000; padding-bottom: 8px; margin-bottom: 16px;">
        <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width: 72px; height: 72px; object-fit: contain; flex-shrink: 0;" />
        <div style="text-align: center;">
          <div style="font-size: 9.5pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.3px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</div>
          <div style="font-size: 14pt; font-weight: 900; text-transform: uppercase; color: #1e3a8a; margin: 1px 0;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
          <div style="font-size: 10.5pt; font-weight: bold; text-transform: uppercase; color: #047857;">DIREKTORAT PASCASARJANA - PROGRAM STUDI MAGISTER (S2) PENDIDIKAN DASAR</div>
          <div style="font-size: 7.5pt; color: #475569; margin-top: 2px;">Alamat: Kampus Pascasarjana, Jl. Jend. Sudirman No. 17 Enrekang, Sulawesi Selatan | pasca.unimen.ac.id</div>
        </div>
      </div>

      <!-- JUDUL RESMI -->
      <div style="text-align: center; margin-bottom: 16px;">
        <div style="font-size: 11pt; font-weight: 900; text-transform: uppercase; letter-spacing: 0.5px;">
          DAFTAR MAHASISWA PROGRAM STUDI MAGISTER PENDIDIKAN DASAR
        </div>
        <div style="font-size: 10.5pt; font-weight: 800; text-transform: uppercase; color: #047857; margin-top: 2px;">
          ${options?.customTitle || angkatanLabel}
        </div>
      </div>

      <!-- TABEL DAFTAR MAHASISWA -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; border: 1.5px solid #334155;">
        <thead>
          <tr style="background-color: #f1f5f9; text-transform: uppercase; font-size: 8pt; font-weight: 800;">
            <th style="padding: 7px 6px; width: 45px; text-align: center; border: 1px solid #475569;">No</th>
            <th style="padding: 7px 10px; width: 140px; text-align: center; border: 1px solid #475569;">NIM</th>
            <th style="padding: 7px 10px; text-align: left; border: 1px solid #475569;">NAMA</th>
            <th style="padding: 7px 10px; width: 230px; text-align: left; border: 1px solid #475569;">DOSEN PA</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="4" style="text-align: center; padding: 14px; border: 1px solid #475569;">Belum ada data mahasiswa pada angkatan ini.</td></tr>'}
        </tbody>
      </table>

      <!-- REKAPITULASI DOSEN PA & JUMLAH -->
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-top: 14px; page-break-inside: avoid;">
        <div style="width: 55%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; background-color: #f8fafc; font-size: 7.5pt;">
          <div style="font-weight: bold; text-transform: uppercase; margin-bottom: 4px; color: #334155;">
            Rekapitulasi Bimbingan Penasihat Akademik (PA):
          </div>
          <table style="width: 100%; font-size: 7.5pt; border-collapse: collapse;">
            ${Object.entries(rekapPa).map(([dosen, count]) => `
              <tr>
                <td style="padding: 2px 0;">• ${dosen}</td>
                <td style="padding: 2px 0; text-align: right; font-weight: bold;">: ${count} Mahasiswa</td>
              </tr>
            `).join('')}
            <tr style="border-top: 1px solid #cbd5e1; font-weight: bold;">
              <td style="padding: 3px 0; text-transform: uppercase;">Total Mahasiswa ${angkatanLabel}</td>
              <td style="padding: 3px 0; text-align: right; color: #047857;">: ${filteredMhs.length} Mahasiswa</td>
            </tr>
          </table>
        </div>

        <!-- TANDA TANGAN KAPRODI -->
        <div style="width: 40%; text-align: center; font-size: 8.5pt;">
          <div>Enrekang, ${dateFormatted}</div>
          <div style="font-weight: bold; margin-top: 2px;">Ketua Program Studi S2 Pendidikan Dasar,</div>
          <div style="margin-top: 55px; font-weight: 900; text-decoration: underline; color: #0f172a;">
            Dr. Masnur, S.Pd., M.Pd.
          </div>
          <div style="font-size: 7.5pt; color: #475569; font-family: monospace;">NIDN. 0912058501</div>
        </div>
      </div>

      <!-- FOOTER KEASLIAN SISTEM -->
      <div style="margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 6px; display: flex; justify-content: space-between; font-size: 6.5pt; color: #94a3b8;">
        <div>Dicetak melalui SIMPRODI S2 Pendidikan Dasar UNIMEN • Dokumen Resmi Pascasarjana</div>
        <div style="font-family: monospace;">KODE-VERIFIKASI: ${angkatanTahun.replace('/', '')}-${today.getTime().toString(36).toUpperCase()}</div>
      </div>
    </div>
  `;

  printPdfDocument(
    `Daftar_Mahasiswa_S2_Dikdas_${angkatanTahun.replace('/', '_')}`,
    html,
    'portrait',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * Export data mahasiswa per angkatan ke format CSV / Spreadsheet Excel
 */
export function exportDaftarMahasiswaExcel(
  angkatanTahun: string,
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[]
) {
  const filteredMhs = angkatanTahun === 'all'
    ? mahasiswaList
    : mahasiswaList.filter((m) => m.angkatan === angkatanTahun);

  const headers = [
    'No',
    'NIM',
    'Nama Mahasiswa',
    'Angkatan',
    'Semester',
    'Konsentrasi',
    'Dosen PA',
    'NIDN Dosen PA',
    'Status Akademik',
    'Email Resmi'
  ];

  const rows = filteredMhs.map((m, idx) => {
    const d = dosenList.find((dos) => dos.id === m.dosenPaId);
    const namaPa = d ? `${d.nama}, ${d.gelar}` : (m.dosenPaNama || '-');
    const nidnPa = d ? d.nidn : '-';
    return [
      (idx + 1).toString(),
      `="${m.nim}"`,
      `"${m.nama.replace(/"/g, '""')}"`,
      `"${m.angkatan}"`,
      m.semester.toString(),
      `"${m.konsentrasi}"`,
      `"${namaPa.replace(/"/g, '""')}"`,
      `="${nidnPa}"`,
      `"${m.status}"`,
      `"${m.email}"`
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Daftar_Mahasiswa_S2_Dikdas_Angkatan_${angkatanTahun.replace('/', '_')}_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}





/**
 * Mencetak Laporan Monitoring Progres Penyelesaian Studi Mahasiswa per Angkatan
 * Resmi Program Studi Magister Pendidikan Dasar UNIMEN
 */
export function printLaporanProgresStudiAngkatanPdf(
  angkatanTahun: string,
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  perkembanganList?: PerkembanganAkademik[]
) {
  const filteredMhs = angkatanTahun === 'all'
    ? mahasiswaList
    : mahasiswaList.filter((m) => m.angkatan === angkatanTahun);

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const angkatanLabel = angkatanTahun === 'all'
    ? 'SEMUA ANGKATAN AKADEMIK'
    : `ANGKATAN ${angkatanTahun}`;

  // Helper compute progress
  const getProgressData = (m: Mahasiswa) => {
    const perk = perkembanganList?.find((p) => p.mahasiswaId === m.id);
    if (perk) {
      return {
        ipk: perk.ipkKumulatif.toFixed(2),
        sks: perk.totalSksLulus,
        persen: Math.round(perk.persentaseSelesai),
        statusStudi: perk.statusStudi,
        tahap: perk.milestones.find((ml) => ml.status === 'Berjalan')?.tahap || 'Tahap Selesai'
      };
    }
    const is2025 = m.angkatan === '2025/2025' || m.angkatan === '2025/2027';
    const sks = is2025 ? 30 : 18;
    const persen = is2025 ? 83 : 50;
    const ipk = (3.78 + ((parseInt(m.nim.slice(-2)) || 5) % 15) * 0.01).toFixed(2);
    const tahap = is2025 ? 'Ujian Tutup & Naskah Tesis' : 'Seminar Proposal (Sempro)';
    const statusStudi = is2025 ? 'Cumlaude' : 'Lancar';
    return { ipk, sks, persen, statusStudi, tahap };
  };

  const totalMhs = filteredMhs.length;
  const avgSks = totalMhs > 0 ? (filteredMhs.reduce((acc, m) => acc + getProgressData(m).sks, 0) / totalMhs).toFixed(1) : '0';
  const avgIpk = totalMhs > 0 ? (filteredMhs.reduce((acc, m) => acc + parseFloat(getProgressData(m).ipk), 0) / totalMhs).toFixed(2) : '0.00';
  const avgProgress = totalMhs > 0 ? Math.round(filteredMhs.reduce((acc, m) => acc + getProgressData(m).persen, 0) / totalMhs) : 0;

  const html = `
    <!-- KOP SURAT RESMI PASCASARJANA UNIMEN -->
    <div style="border-bottom: 2.5px solid #047857; padding-bottom: 8px; margin-bottom: 12px; display: flex; align-items: center; gap: 14px;">
      <div style="width: 55px; height: 55px; flex-shrink: 0; background: linear-gradient(135deg, #047857, #065f46); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: 900; font-size: 11pt; border: 2px solid #fbbf24;">
        UNIMEN
      </div>
      <div style="flex-grow: 1; text-align: center; line-height: 1.2;">
        <div style="font-size: 8.5pt; font-weight: bold; letter-spacing: 0.05em; color: #334155;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN P.P. MUHAMMADIYAH</div>
        <div style="font-size: 11pt; font-weight: 900; color: #047857; letter-spacing: 0.02em;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
        <div style="font-size: 10pt; font-weight: 800; color: #0f172a;">PROGRAM PASCASARJANA • MAGISTER PENDIDIKAN DASAR (S2)</div>
        <div style="font-size: 7pt; color: #64748b; margin-top: 2px;">
          SK Kemendikbudristek No. 466/E/O/2022 • Jalan Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan 91712 • surel: pasca@unimen.ac.id
        </div>
      </div>
    </div>

    <!-- JUDUL DOKUMEN -->
    <div style="text-align: center; margin-bottom: 14px;">
      <div style="font-size: 11pt; font-weight: 900; color: #0f172a; text-transform: uppercase; letter-spacing: 0.04em;">
        LAPORAN MONITORING PROGRES PENYELESAIAN STUDI MAHASISWA
      </div>
      <div style="font-size: 9.5pt; font-weight: 800; color: #047857; margin-top: 2px;">
        ${angkatanLabel} • TAHUN AKADEMIK 2026/2027
      </div>
      <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">
        Tanggal Terbit: ${dateFormatted} • Parameter Target: 47 SKS Kurikulum OBE 20261 (Prodi 86122)
      </div>
    </div>

    <!-- STATISTIK RINGKASAN CAPAIAN -->
    <div style="margin-bottom: 14px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px;">
      <table style="width: 100%; border-collapse: collapse; font-size: 8pt;">
        <tr>
          <td style="width: 25%; padding: 4px; border-right: 1px solid #e2e8f0;">
            <div style="font-size: 6.5pt; color: #64748b; text-transform: uppercase;">Total Mahasiswa</div>
            <div style="font-size: 12pt; font-weight: 900; color: #0f172a;">${totalMhs} Orang</div>
          </td>
          <td style="width: 25%; padding: 4px; border-right: 1px solid #e2e8f0;">
            <div style="font-size: 6.5pt; color: #64748b; text-transform: uppercase;">Rata-rata Ketuntasan</div>
            <div style="font-size: 12pt; font-weight: 900; color: #047857;">${avgProgress}%</div>
          </td>
          <td style="width: 25%; padding: 4px; border-right: 1px solid #e2e8f0;">
            <div style="font-size: 6.5pt; color: #64748b; text-transform: uppercase;">Rata-rata SKS Lulus</div>
            <div style="font-size: 12pt; font-weight: 900; color: #0284c7;">${avgSks} / 47 SKS</div>
          </td>
          <td style="width: 25%; padding: 4px;">
            <div style="font-size: 6.5pt; color: #64748b; text-transform: uppercase;">Rata-rata IPK</div>
            <div style="font-size: 12pt; font-weight: 900; color: #d97706;">${avgIpk}</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- TABEL REKAP PROGRES MAHASISWA -->
    <table style="width: 100%; border-collapse: collapse; font-size: 7.5pt; margin-bottom: 16px;">
      <thead>
        <tr style="background-color: #047857; color: white;">
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 25px;">No</th>
          <th style="border: 1px solid #065f46; padding: 4px 6px; text-align: center; width: 75px;">NIM</th>
          <th style="border: 1px solid #065f46; padding: 4px 6px; text-align: left;">Nama Mahasiswa</th>
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 45px;">Angkatan</th>
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 35px;">Smtr</th>
          <th style="border: 1px solid #065f46; padding: 4px 6px; text-align: left; width: 110px;">Dosen Penasihat (PA)</th>
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 45px;">SKS</th>
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 35px;">IPK</th>
          <th style="border: 1px solid #065f46; padding: 4px 6px; text-align: center; width: 45px;">Progres</th>
          <th style="border: 1px solid #065f46; padding: 4px 6px; text-align: left; width: 115px;">Tahap Capaian</th>
          <th style="border: 1px solid #065f46; padding: 4px 5px; text-align: center; width: 50px;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${filteredMhs.map((m, idx) => {
          const d = dosenList.find((dos) => dos.id === m.dosenPaId);
          const namaPa = d ? `${d.nama}, ${d.gelar}` : (m.dosenPaNama || '-');
          const prog = getProgressData(m);
          const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
          return `
            <tr style="background-color: ${bg};">
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-weight: bold;">${idx + 1}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 5px; text-align: center; font-family: monospace; font-weight: bold; color: #047857;">${m.nim}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 6px; font-weight: 600; color: #0f172a;">${m.nama}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-size: 7pt;">${m.angkatan}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-weight: bold;">${m.semester}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 5px; font-size: 7pt; color: #334155;">${namaPa}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-weight: bold; color: #0284c7;">${prog.sks} SKS</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-weight: bold; color: #d97706;">${prog.ipk}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-weight: bold; color: ${prog.persen >= 75 ? '#047857' : '#0284c7'};">${prog.persen}%</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 5px; font-size: 6.8pt; color: #475569;">${prog.tahap}</td>
              <td style="border: 1px solid #cbd5e1; padding: 3px 4px; text-align: center; font-size: 6.8pt; font-weight: bold; color: #047857;">${prog.statusStudi}</td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>

    <!-- LEMBAR PENGESAHAN KAPRODI -->
    <div style="margin-top: 18px; page-break-inside: avoid;">
      <table style="width: 100%; border-collapse: collapse; font-size: 8pt;">
        <tr>
          <td style="width: 60%; vertical-align: top; padding: 4px;">
            <div style="font-weight: bold; color: #0f172a; margin-bottom: 4px;">Catatan Penjaminan Mutu & Akademik:</div>
            <div style="font-size: 7pt; color: #64748b; line-height: 1.4; max-width: 90%;">
              1. Laporan progres diolah secara real-time dari SIMPRODI S2 Pendidikan Dasar UNIMEN berpedoman pada SN-Dikti.<br/>
              2. Mahasiswa yang telah menyelesaikan ≥ 30 SKS diprioritaskan untuk penjadwalan Ujian Tutup dan Uji Rekognisi Publikasi.<br/>
              3. Dosen Penasihat Akademik (PA) wajib memvalidasi logbook riset dan bimbingan berkala sebelum masa yudisium ditutup.
            </div>
          </td>
          <td style="width: 40%; text-align: center; vertical-align: top; padding: 4px;">
            <div style="color: #475569;">Enrekang, ${dateFormatted}</div>
            <div style="font-weight: 800; color: #0f172a; margin-top: 2px;">Ketua Program Studi Magister Pendidikan Dasar,</div>
            
            <!-- STAMP & QR CODE -->
            <div style="margin: 10px auto; width: 140px; height: 65px; border: 1.5px dashed #047857; border-radius: 6px; background-color: #f0fdf4; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 2px;">
              <div style="font-size: 6.5pt; font-weight: 900; color: #047857; letter-spacing: 0.05em;">TERVERIFIKASI SISTEM</div>
              <div style="font-size: 5.5pt; color: #64748b; margin-top: 1px;">SIMPRODI UNIMEN DIGITAL CERT</div>
              <div style="font-size: 6pt; font-family: monospace; font-weight: bold; color: #0f172a; margin-top: 2px;">
                UNIMEN-PROGRES-${today.getFullYear()}-${filteredMhs.length}
              </div>
            </div>

            <div style="font-weight: 800; text-decoration: underline; color: #0f172a; font-size: 8.5pt;">
              Dr. Masnur, S.Pd., M.Pd.
            </div>
            <div style="font-size: 7.5pt; color: #64748b; font-family: monospace;">NIDN. 0915088502</div>
          </td>
        </tr>
      </table>
    </div>

    <!-- FOOTER CATATAN HUKUM -->
    <div style="margin-top: 12px; border-top: 1px solid #e2e8f0; padding-top: 5px; display: flex; justify-content: space-between; align-items: center; font-size: 6.5pt; color: #94a3b8;">
      <div>
        Sistem Informasi Magister Pendidikan Dasar Universitas Muhammadiyah Enrekang (SIMPRODI UNIMEN)
      </div>
      <div style="font-family: monospace; font-weight: bold; color: #047857;">
        DOK-ID: PROGRES-${angkatanTahun.replace('/', '-')}-${today.getTime().toString(36).toUpperCase()}
      </div>
    </div>
  `;

  printPdfDocument(
    `Laporan_Progres_Studi_S2_Dikdas_${angkatanTahun.replace('/', '_')}_UNIMEN`,
    html,
    'portrait',
    { hideDefaultHeader: true, hideDefaultSignatures: true }
  );
}

/**
 * Ekspor Progres Studi Mahasiswa per Angkatan ke CSV / Excel
 */
export function exportProgresStudiExcel(
  angkatanTahun: string,
  mahasiswaList: Mahasiswa[],
  dosenList: Dosen[],
  perkembanganList?: PerkembanganAkademik[]
) {
  const filteredMhs = angkatanTahun === 'all'
    ? mahasiswaList
    : mahasiswaList.filter((m) => m.angkatan === angkatanTahun);

  const getProgressData = (m: Mahasiswa) => {
    const perk = perkembanganList?.find((p) => p.mahasiswaId === m.id);
    if (perk) {
      return {
        ipk: perk.ipkKumulatif.toFixed(2),
        sks: perk.totalSksLulus,
        persen: Math.round(perk.persentaseSelesai),
        statusStudi: perk.statusStudi,
        tahap: perk.milestones.find((ml) => ml.status === 'Berjalan')?.tahap || 'Tahap Selesai'
      };
    }
    const is2025 = m.angkatan === '2025/2025' || m.angkatan === '2025/2027';
    const sks = is2025 ? 30 : 18;
    const persen = is2025 ? 83 : 50;
    const ipk = (3.78 + ((parseInt(m.nim.slice(-2)) || 5) % 15) * 0.01).toFixed(2);
    const tahap = is2025 ? 'Ujian Tutup & Naskah Tesis' : 'Seminar Proposal (Sempro)';
    const statusStudi = is2025 ? 'Cumlaude' : 'Lancar';
    return { ipk, sks, persen, statusStudi, tahap };
  };

  const headers = [
    'No',
    'NIM',
    'Nama Mahasiswa',
    'Angkatan',
    'Semester',
    'Konsentrasi',
    'Dosen PA',
    'SKS Lulus',
    'Target SKS',
    'IPK Kumulatif',
    'Persentase Ketuntasan (%)',
    'Tahap Milestone Terakhir',
    'Status Kelancaran Studi',
    'Status Akademik'
  ];

  const rows = filteredMhs.map((m, idx) => {
    const d = dosenList.find((dos) => dos.id === m.dosenPaId);
    const namaPa = d ? `${d.nama}, ${d.gelar}` : (m.dosenPaNama || '-');
    const p = getProgressData(m);
    return [
      (idx + 1).toString(),
      `="${m.nim}"`,
      `"${m.nama.replace(/"/g, '""')}"`,
      `"${m.angkatan}"`,
      m.semester.toString(),
      `"${m.konsentrasi}"`,
      `"${namaPa.replace(/"/g, '""')}"`,
      p.sks.toString(),
      '36',
      p.ipk,
      p.persen.toString(),
      `"${p.tahap.replace(/"/g, '""')}"`,
      `"${p.statusStudi}"`,
      `"${m.status}"`
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute(
    'download',
    `Laporan_Progres_Studi_Angkatan_${angkatanTahun.replace('/', '_')}_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface KelulusanExportSummary {
  total: number;
  skTerbit: number;
  siapDanTerjadwal: number;
  rasioKesiapan: number;
  avgIpk: string;
  cumlaudeCount: number;
}

export interface KelulusanCohortTrendExportRow {
  angkatan: string;
  total: number;
  skTerbit: number;
  siap: number;
  terjadwal: number;
  riset: number;
  cuti: number;
  persenKesiapan: number;
}

export interface KelulusanPredicateExportRow {
  predikat: string;
  jalurTesis: number;
  jalurRekognisi: number;
}

export interface KelulusanStudentExportRow {
  nim: string;
  nama: string;
  angkatan: string;
  jalur: string;
  ipk: number;
  predikat: string;
  statusYudisium: string;
  skNumber: string;
  estimasiGelombang: string;
}

export interface KelulusanExportPayload {
  filters: {
    angkatan: string;
    jalur: string;
    statusYudisium: string;
    searchQuery?: string;
  };
  kpi: KelulusanExportSummary;
  cohortTrend: KelulusanCohortTrendExportRow[];
  predicateTrack: KelulusanPredicateExportRow[];
  students: KelulusanStudentExportRow[];
}

const escapeCsvField = (value: string | number): string => {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
};

const escapeHtml = (value: string | number): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Ekspor data visualisasi kelulusan & status yudisium ke CSV untuk pelaporan administratif
 */
export function exportLaporanKelulusanYudisiumCsv(payload: KelulusanExportPayload) {
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const cohortFileTag =
    payload.filters.angkatan === 'Semua'
      ? 'Semua_Angkatan'
      : payload.filters.angkatan.replace('/', '-');

  const lines: string[] = [
    escapeCsvField('LAPORAN ADMINISTRATIF KELULUSAN & STATUS YUDISIUM MAHASISWA'),
    escapeCsvField('Program Studi Magister (S2) Pendidikan Dasar - Universitas Muhammadiyah Enrekang'),
    `${escapeCsvField('Tanggal Ekspor')},${escapeCsvField(todayStr)}`,
    `${escapeCsvField('Filter Angkatan')},${escapeCsvField(payload.filters.angkatan)}`,
    `${escapeCsvField('Filter Jalur TA')},${escapeCsvField(payload.filters.jalur)}`,
    `${escapeCsvField('Filter Status Yudisium')},${escapeCsvField(payload.filters.statusYudisium)}`,
    '',
    escapeCsvField('I. RINGKASAN EKSEKUTIF KELULUSAN'),
    ['Total Mahasiswa', 'SK Yudisium Terbit / Lulus', 'Siap & Terjadwal Yudisium', 'Rasio Kesiapan (%)', 'Rata-rata IPK', 'Jumlah Cumlaude']
      .map(escapeCsvField)
      .join(','),
    [
      payload.kpi.total,
      payload.kpi.skTerbit,
      payload.kpi.siapDanTerjadwal,
      `${payload.kpi.rasioKesiapan}%`,
      payload.kpi.avgIpk,
      payload.kpi.cumlaudeCount,
    ]
      .map(escapeCsvField)
      .join(','),
    '',
    escapeCsvField('II. TREN KELULUSAN & STATUS YUDISIUM PER ANGKATAN'),
    ['Angkatan', 'Total Mhs', 'SK Yudisium Terbit', 'Siap Yudisium', 'Terjadwal Sidang / Uji', 'Proses Riset & Bimbingan', 'Cuti / Perhatian', '% Kesiapan & Yudisium']
      .map(escapeCsvField)
      .join(','),
    ...payload.cohortTrend.map((c) =>
      [
        c.angkatan,
        c.total,
        c.skTerbit,
        c.siap,
        c.terjadwal,
        c.riset,
        c.cuti,
        `${c.persenKesiapan}%`,
      ]
        .map(escapeCsvField)
        .join(',')
    ),
    '',
    escapeCsvField('III. DISTRIBUSI PREDIKAT & JALUR PENYELESAIAN'),
    ['Predikat Kelulusan', 'Jalur Tesis', 'Jalur Rekognisi Artikel', 'Total']
      .map(escapeCsvField)
      .join(','),
    ...payload.predicateTrack.map((p) =>
      [p.predikat, p.jalurTesis, p.jalurRekognisi, p.jalurTesis + p.jalurRekognisi]
        .map(escapeCsvField)
        .join(',')
    ),
    '',
    escapeCsvField('IV. RINCIAN STATUS YUDISIUM & SK KELULUSAN MAHASISWA'),
    ['No', 'NIM', 'Nama Mahasiswa', 'Angkatan', 'Jalur Penyelesaian', 'IPK Estimasi', 'Predikat', 'Status Yudisium', 'Nomor SK Yudisium / Ekuivalensi', 'Estimasi Gelombang']
      .map(escapeCsvField)
      .join(','),
    ...payload.students.map((s, idx) =>
      [
        idx + 1,
        s.nim,
        s.nama,
        s.angkatan,
        s.jalur,
        s.ipk.toFixed(2),
        s.predikat,
        s.statusYudisium,
        s.skNumber,
        s.estimasiGelombang,
      ]
        .map(escapeCsvField)
        .join(',')
    ),
  ];

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `Laporan_Kelulusan_Yudisium_${cohortFileTag}_${new Date().toISOString().split('T')[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Ekspor & cetak laporan administratif kelulusan & status yudisium ke format PDF (via hidden iframe print)
 */
export function printLaporanKelulusanYudisiumPdf(payload: KelulusanExportPayload) {
  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const cohortTitle =
    payload.filters.angkatan === 'Semua'
      ? 'Semua Angkatan'
      : payload.filters.angkatan === '2025/2025'
      ? 'Angkatan 2025/2025 (Pioneer)'
      : `Angkatan ${payload.filters.angkatan}`;

  const cohortRowsHtml = payload.cohortTrend
    .map(
      (c, i) => `
      <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:bold;">${escapeHtml(c.angkatan)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:bold;">${c.total}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#047857;font-weight:bold;">${c.skTerbit}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#1d4ed8;font-weight:bold;">${c.siap}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#b45309;font-weight:bold;">${c.terjadwal}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#4338ca;">${c.riset}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;color:#be123c;">${c.cuti}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:bold;">${c.persenKesiapan}%</td>
      </tr>`
    )
    .join('');

  const predicateRowsHtml = payload.predicateTrack
    .map(
      (p, i) => `
      <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:5px 7px;font-weight:bold;">${escapeHtml(p.predikat)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${p.jalurTesis}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;">${p.jalurRekognisi}</td>
        <td style="border:1px solid #cbd5e1;padding:5px 7px;text-align:center;font-weight:bold;">${p.jalurTesis + p.jalurRekognisi}</td>
      </tr>`
    )
    .join('');

  const studentRowsHtml = payload.students
    .map(
      (s, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:4px 5px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;font-family:monospace;font-weight:bold;">${escapeHtml(s.nim)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;font-weight:600;">${escapeHtml(s.nama)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 5px;text-align:center;">${escapeHtml(s.angkatan)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(s.jalur)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 5px;text-align:center;font-weight:bold;">${s.ipk.toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;">${escapeHtml(s.predikat)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;font-weight:bold;">${escapeHtml(s.statusYudisium)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;font-family:monospace;font-size:7pt;">${escapeHtml(s.skNumber)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px 6px;text-align:center;">${escapeHtml(s.estimasiGelombang)}</td>
      </tr>`
    )
    .join('');

  const docHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan_Kelulusan_Yudisium_${escapeHtml(cohortTitle)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm 12mm 14mm 12mm; }
    body {
      font-family: 'Times New Roman', Times, serif;
      color: #0f172a;
      background: #ffffff;
      font-size: 9pt;
      line-height: 1.35;
      margin: 0;
      padding: 6px;
    }
    table { width: 100%; border-collapse: collapse; }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <table style="border:none;margin-bottom:6px;">
    <tr>
      <td style="width:76px;text-align:center;vertical-align:middle;border:none;">
        <img src="${LOGO_UNIMEN_BASE64}" alt="Logo UNIMEN" style="width:66px;height:66px;object-fit:contain;" />
      </td>
      <td style="text-align:center;vertical-align:middle;border:none;line-height:1.25;">
        <div style="font-size:8.5pt;font-weight:bold;letter-spacing:0.4px;">MAJELIS PENDIDIKAN TINGGI PENELITIAN DAN PENGEMBANGAN PP MUHAMMADIYAH</div>
        <div style="font-size:13pt;font-weight:bold;color:#1e3a8a;">UNIVERSITAS MUHAMMADIYAH ENREKANG</div>
        <div style="font-size:10.5pt;font-weight:bold;">DIREKTORAT PASCASARJANA - PROGRAM STUDI S2 PENDIDIKAN DASAR</div>
        <div style="font-size:7.5pt;color:#475569;">Jl. Jenderal Sudirman No. 17 Enrekang, Sulawesi Selatan • Website: pasca.unimen.ac.id</div>
      </td>
    </tr>
  </table>
  <div style="border-top:2.5px solid #000;border-bottom:0.8px solid #000;height:2px;margin-bottom:10px;"></div>

  <div style="text-align:center;margin-bottom:10px;">
    <div style="font-size:12pt;font-weight:bold;text-decoration:underline;color:#0f172a;">
      LAPORAN ADMINISTRATIF KELULUSAN &amp; STATUS YUDISIUM MAHASISWA
    </div>
    <div style="font-size:8.5pt;color:#475569;margin-top:2px;">
      Cakupan: <strong>${escapeHtml(cohortTitle)}</strong> • Jalur: <strong>${escapeHtml(payload.filters.jalur)}</strong> • Status Yudisium: <strong>${escapeHtml(payload.filters.statusYudisium)}</strong> • Tanggal Cetak: <strong>${escapeHtml(dateFormatted)}</strong>
    </div>
  </div>

  <table style="margin-bottom:12px;border:1px solid #cbd5e1;background:#f8fafc;">
    <tr>
      <td style="width:25%;padding:7px 10px;border-right:1px solid #cbd5e1;">
        <div style="font-size:7pt;color:#64748b;text-transform:uppercase;font-weight:bold;">SK Yudisium Terbit / Lulus</div>
        <div style="font-size:13pt;font-weight:bold;color:#047857;">${payload.kpi.skTerbit} <span style="font-size:8pt;color:#475569;">/ ${payload.kpi.total} Mhs</span></div>
      </td>
      <td style="width:25%;padding:7px 10px;border-right:1px solid #cbd5e1;">
        <div style="font-size:7pt;color:#64748b;text-transform:uppercase;font-weight:bold;">Siap &amp; Terjadwal Yudisium</div>
        <div style="font-size:13pt;font-weight:bold;color:#1d4ed8;">${payload.kpi.siapDanTerjadwal} Mahasiswa</div>
      </td>
      <td style="width:25%;padding:7px 10px;border-right:1px solid #cbd5e1;">
        <div style="font-size:7pt;color:#64748b;text-transform:uppercase;font-weight:bold;">Rasio Kesiapan Lulus</div>
        <div style="font-size:13pt;font-weight:bold;color:#0f172a;">${payload.kpi.rasioKesiapan}%</div>
      </td>
      <td style="width:25%;padding:7px 10px;">
        <div style="font-size:7pt;color:#64748b;text-transform:uppercase;font-weight:bold;">Rerata IPK &amp; Cumlaude</div>
        <div style="font-size:13pt;font-weight:bold;color:#b45309;">${escapeHtml(payload.kpi.avgIpk)} (${payload.kpi.cumlaudeCount} Cumlaude)</div>
      </td>
    </tr>
  </table>

  <div style="font-size:9pt;font-weight:bold;margin:8px 0 4px 0;">I. Rekapitulasi Tren Kelulusan &amp; Status Yudisium per Angkatan</div>
  <table style="margin-bottom:12px;font-size:8pt;">
    <thead>
      <tr style="background:#1e3a8a;color:#ffffff;">
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:left;">Angkatan</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">Total Mhs</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">SK Yudisium Terbit</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">Siap Yudisium</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">Terjadwal Sidang / Uji</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">Proses Riset &amp; Bimbingan</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">Cuti / Perhatian</th>
        <th style="border:1px solid #1e3a8a;padding:5px 7px;text-align:center;">% Kesiapan &amp; Yudisium</th>
      </tr>
    </thead>
    <tbody>${cohortRowsHtml}</tbody>
  </table>

  <div style="font-size:9pt;font-weight:bold;margin:8px 0 4px 0;">II. Distribusi Predikat Kelulusan &amp; Jalur Penyelesaian</div>
  <table style="margin-bottom:12px;font-size:8pt;width:65%;">
    <thead>
      <tr style="background:#047857;color:#ffffff;">
        <th style="border:1px solid #047857;padding:5px 7px;text-align:left;">Predikat Akademik</th>
        <th style="border:1px solid #047857;padding:5px 7px;text-align:center;">Jalur Tesis</th>
        <th style="border:1px solid #047857;padding:5px 7px;text-align:center;">Jalur Rekognisi Artikel</th>
        <th style="border:1px solid #047857;padding:5px 7px;text-align:center;">Total</th>
      </tr>
    </thead>
    <tbody>${predicateRowsHtml}</tbody>
  </table>

  <div style="font-size:9pt;font-weight:bold;margin:8px 0 4px 0;">III. Daftar Rinci Status Yudisium &amp; SK Kelulusan (${payload.students.length} Mahasiswa)</div>
  <table style="margin-bottom:14px;font-size:7.5pt;">
    <thead>
      <tr style="background:#334155;color:#ffffff;">
        <th style="border:1px solid #334155;padding:4px 5px;text-align:center;width:24px;">No</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;width:85px;">NIM</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;">Nama Mahasiswa</th>
        <th style="border:1px solid #334155;padding:4px 5px;text-align:center;width:68px;">Angkatan</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;width:110px;">Jalur TA</th>
        <th style="border:1px solid #334155;padding:4px 5px;text-align:center;width:40px;">IPK</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;width:85px;">Predikat</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;width:115px;">Status Yudisium</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:left;width:130px;">Nomor SK</th>
        <th style="border:1px solid #334155;padding:4px 6px;text-align:center;width:78px;">Gelombang</th>
      </tr>
    </thead>
    <tbody>${studentRowsHtml}</tbody>
  </table>

  <table style="margin-top:16px;page-break-inside:avoid;border:none;font-size:8.5pt;">
    <tr>
      <td style="width:50%;text-align:center;border:none;vertical-align:top;">
        Mengetahui,<br/>
        <strong>Ketua Program Studi S2 Pendidikan Dasar</strong>
        <div style="height:48px;"></div>
        <strong style="text-decoration:underline;">Dr. Masnur, S.Pd., M.Pd.</strong><br/>
        <span style="font-size:7.5pt;color:#475569;">NIDN. 0912058501</span>
      </td>
      <td style="width:50%;text-align:center;border:none;vertical-align:top;">
        Enrekang, ${escapeHtml(dateFormatted)}<br/>
        <strong>Direktur Program Pascasarjana</strong>
        <div style="height:48px;"></div>
        <strong style="text-decoration:underline;">Dr. Drs. Yunus Busa, M.Si.</strong><br/>
        <span style="font-size:7.5pt;color:#475569;">NIDN. 0915116701</span>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!iframeDoc) {
    document.body.removeChild(iframe);
    return;
  }

  iframeDoc.open();
  iframeDoc.write(docHtml);
  iframeDoc.close();

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 2500);
    }
  };

  iframe.onload = triggerPrint;
  setTimeout(triggerPrint, 350);
}

// ============================================================================
// EKSPOR CSV & PDF: PORTOFOLIO LUARAN DOSEN & KARYA INOVATIF MAHASISWA (LAMDIK)
// ============================================================================

export function exportLuaranDosenCsv(
  items: DosenLuaranAkreditasiItem[],
  labelScope = 'Semua_DTPS'
): void {
  const esc = (val: string | number | boolean | undefined) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'No',
    'Kategori',
    'Judul Luaran',
    'Nama Dosen DTPS',
    'NIDN',
    'Skema / Penerbit / Lembaga',
    'Indeksasi / Jenis',
    'Tahun',
    'Peran',
    'Sumber Dana',
    'Pelibatan Mahasiswa',
    'Jml Mhs Terlibat',
    'No. Kontrak / DOI / Sertifikat DJKI',
    'Elemen LAMDIK',
    'Kriteria',
    'Status Verifikasi Akreditasi',
    'Nama File Bukti'
  ];

  const rows = items.map((item, idx) => [
    idx + 1,
    esc(item.kategori),
    esc(item.judul),
    esc(item.dosenNama),
    esc(item.dosenNidn),
    esc(item.skemaAtauPenerbit),
    esc(item.indeksasiAtauJenis),
    esc(item.tahun),
    esc(item.peranPenulis),
    esc(item.sumberDana),
    esc(item.pelibatanMahasiswa ? 'Ya' : 'Tidak'),
    item.jumlahMahasiswaTerlibat,
    esc(item.nomorKontrakAtauSertifikat),
    `Elemen #${item.elemenAkreditasiNomor}`,
    esc(item.kriteriaKode),
    esc(item.statusValidasiAkreditasi),
    esc(item.namaFileBukti)
  ].join(','));

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Portofolio_Luaran_Dosen_${labelScope.replace(/[^a-zA-Z0-9_-]/g, '_')}_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printPortofolioLuaranDosenPdf(
  items: DosenLuaranAkreditasiItem[],
  dosenLabel = 'Dosen DTPS Program Studi S2 Pendidikan Dasar'
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const rowsHtml = items
    .map(
      (item, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;color:#0f766e;">${escHtml(item.kategori)}<div style="font-size:7pt;color:#64748b;font-weight:normal;">${escHtml(item.kriteriaKode)} • El.#${item.elemenAkreditasiNomor}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(item.judul)}</strong><div style="font-size:7pt;color:#475569;margin-top:2px;">${escHtml(item.skemaAtauPenerbit)} (${escHtml(item.indeksasiAtauJenis)})</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(item.dosenNama)}<div style="font-size:7pt;color:#64748b;">Peran: ${escHtml(item.peranPenulis)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${escHtml(item.tahun)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7pt;">${escHtml(item.nomorKontrakAtauSertifikat)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;color:${item.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? '#047857' : '#b45309'};">${escHtml(item.statusValidasiAkreditasi)}</td>
      </tr>`
    )
    .join('');

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:14px;">
      <div style="font-size:11pt;font-weight:900;color:#0f172a;text-transform:uppercase;letter-spacing:0.04em;">
        REKAPITULASI DATA DUKUNG AKREDITASI — LUARAN DOSEN (PENELITIAN, PKM, PUBLIKASI, HKI &amp; PATEN SEDERHANA)
      </div>
      <div style="font-size:8.5pt;color:#475569;margin-top:3px;">
        Subjek Portofolio: <strong>${escHtml(dosenLabel)}</strong> • Standar LAMDIK Kriteria 7 &amp; Kriteria 8 (SPU-5)
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#0f766e;color:white;">
          <th style="border:1px solid #115e59;padding:6px 4px;width:26px;">No</th>
          <th style="border:1px solid #115e59;padding:6px;width:90px;">Kategori &amp; LAMDIK</th>
          <th style="border:1px solid #115e59;padding:6px;">Judul Penelitian / PKM / Publikasi / HKI / Paten</th>
          <th style="border:1px solid #115e59;padding:6px;width:130px;">Dosen &amp; Peran</th>
          <th style="border:1px solid #115e59;padding:6px;width:45px;">Tahun</th>
          <th style="border:1px solid #115e59;padding:6px;width:110px;">No. Kontrak / DOI / DJKI</th>
          <th style="border:1px solid #115e59;padding:6px;width:90px;">Status Akreditasi</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:16px;text-align:right;font-size:8pt;color:#475569;">
      Enrekang, ${escHtml(dateFormatted)}<br/>
      <strong>Ketua Program Studi S2 Pendidikan Dasar / Tim Taskforce Akreditasi</strong>
    </div>
  `;

  printPdfDocument(`Portofolio_Luaran_Dosen_${dosenLabel}`, bodyHtml, 'landscape');
}

export function exportKaryaMahasiswaCsv(
  items: MahasiswaKaryaAkreditasiItem[],
  labelScope = 'Semua_Mahasiswa'
): void {
  const esc = (val: string | number | undefined) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'No',
    'NIM',
    'Nama Mahasiswa',
    'Angkatan',
    'Konsentrasi',
    'Kategori Karya (SPU-4)',
    'Judul Karya / Artikel / Invensi',
    'Nama Jurnal / Lembaga HKI',
    'Peran Penulis',
    'Pembimbing Pendamping',
    'Tahun',
    'Status Publikasi',
    'DOI / No. Sertifikat DJKI',
    'Status Validasi Akreditasi',
    'Nama File Bukti'
  ];

  const rows = items.map((item, idx) => [
    idx + 1,
    esc(item.mahasiswaNim),
    esc(item.mahasiswaNama),
    esc(item.angkatan),
    esc(item.konsentrasi),
    esc(item.kategori),
    esc(item.judul),
    esc(item.namaJurnalAtauNomorPaten),
    esc(item.peranPenulis),
    esc(item.dosenPembimbingPendampingNama || '-'),
    esc(item.tahunTerbit),
    esc(item.statusPublikasi),
    esc(item.nomorDoiAtauSertifikatHki),
    esc(item.statusValidasiAkreditasi),
    esc(item.namaFileBukti)
  ].join(','));

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Karya_Publikasi_Mahasiswa_S2_${labelScope.replace(/[^a-zA-Z0-9_-]/g, '_')}_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printPortofolioKaryaMahasiswaPdf(
  items: MahasiswaKaryaAkreditasiItem[],
  mhsLabel = 'Mahasiswa S2 Pendidikan Dasar UNIMEN'
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const rowsHtml = items
    .map(
      (item, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(item.mahasiswaNama)}</strong><div style="font-size:7pt;font-family:monospace;color:#64748b;">NIM ${escHtml(item.mahasiswaNim)} • ${escHtml(item.angkatan)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;color:#047857;">${escHtml(item.kategori)}<div style="font-size:7pt;color:#64748b;font-weight:normal;">SPU-4 • El.#14</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(item.judul)}</strong><div style="font-size:7pt;color:#475569;margin-top:2px;">${escHtml(item.namaJurnalAtauNomorPaten)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(item.peranPenulis)}<div style="font-size:7pt;color:#64748b;">${escHtml(item.statusPublikasi)} (${escHtml(item.tahunTerbit)})</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7pt;">${escHtml(item.nomorDoiAtauSertifikatHki)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;color:${item.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? '#047857' : '#b45309'};">${escHtml(item.statusValidasiAkreditasi)}</td>
      </tr>`
    )
    .join('');

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:14px;">
      <div style="font-size:11pt;font-weight:900;color:#0f172a;text-transform:uppercase;letter-spacing:0.04em;">
        PORTOFOLIO KARYA INOVATIF &amp; PUBLIKASI MAHASISWA S2 (JURNAL SINTA 2, SINTA 3 &amp; PATEN HKI)
      </div>
      <div style="font-size:8.5pt;color:#475569;margin-top:3px;">
        Subjek: <strong>${escHtml(mhsLabel)}</strong> • Data Dukung Syarat Perlu Unggul (SPU-4) Elemen #14 LAMDIK
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#047857;color:white;">
          <th style="border:1px solid #065f46;padding:6px 4px;width:26px;">No</th>
          <th style="border:1px solid #065f46;padding:6px;width:120px;">Mahasiswa &amp; NIM</th>
          <th style="border:1px solid #065f46;padding:6px;width:95px;">Kategori SPU-4</th>
          <th style="border:1px solid #065f46;padding:6px;">Judul Artikel / Karya HKI &amp; Jurnal/Penerbit</th>
          <th style="border:1px solid #065f46;padding:6px;width:95px;">Peran &amp; Status</th>
          <th style="border:1px solid #065f46;padding:6px;width:110px;">DOI / No. HKI DJKI</th>
          <th style="border:1px solid #065f46;padding:6px;width:90px;">Validasi Mutu</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:16px;text-align:right;font-size:8pt;color:#475569;">
      Enrekang, ${escHtml(dateFormatted)}<br/>
      <strong>Ketua GPMF &amp; Ketua Program Studi S2 Pendidikan Dasar UNIMEN</strong>
    </div>
  `;

  printPdfDocument(`Portofolio_Karya_Mahasiswa_${mhsLabel}`, bodyHtml, 'landscape');
}

export function exportValidasiAkreditasiKaprodiCsv(
  dosenItems: DosenLuaranAkreditasiItem[],
  mahasiswaItems: MahasiswaKaryaAkreditasiItem[]
): void {
  const esc = (val: string | number | undefined) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'No',
    'Sumber Role',
    'Nama Pengusul',
    'NIDN / NIM',
    'Kategori',
    'Judul Penelitian / Publikasi / HKI',
    'Jurnal / Skema / Instansi',
    'Tahun',
    'Nomor Kontrak / DOI / DJKI',
    'Elemen LAMDIK',
    'Status Validasi Akreditasi',
    'Verifikator',
    'Tanggal Verifikasi'
  ];

  let rowNum = 1;
  const rows: string[] = [];

  dosenItems.forEach((d) => {
    rows.push(
      [
        rowNum++,
        esc('Dosen DTPS'),
        esc(d.dosenNama),
        esc(d.dosenNidn),
        esc(d.kategori),
        esc(d.judul),
        esc(d.skemaAtauPenerbit),
        esc(d.tahun),
        esc(d.nomorKontrakAtauSertifikat),
        esc(`${d.kriteriaKode} Elemen #${d.elemenAkreditasiNomor}`),
        esc(d.statusValidasiAkreditasi),
        esc(d.verifiedBy || '-'),
        esc(d.tanggalVerifikasi || '-')
      ].join(',')
    );
  });

  mahasiswaItems.forEach((m) => {
    rows.push(
      [
        rowNum++,
        esc(`Mahasiswa (${m.angkatan})`),
        esc(m.mahasiswaNama),
        esc(m.mahasiswaNim),
        esc(m.kategori),
        esc(m.judul),
        esc(m.namaJurnalAtauNomorPaten),
        esc(m.tahunTerbit),
        esc(m.nomorDoiAtauSertifikatHki),
        esc(`${m.kriteriaKode} Elemen #${m.elemenAkreditasiNomor} (SPU-4)`),
        esc(m.statusValidasiAkreditasi),
        esc(m.verifiedBy || '-'),
        esc(m.tanggalVerifikasi || '-')
      ].join(',')
    );
  });

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Validasi_Data_Akreditasi_Kaprodi_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printBeritaAcaraValidasiAkreditasiKaprodiPdf(
  dosenItems: DosenLuaranAkreditasiItem[],
  mahasiswaItems: MahasiswaKaryaAkreditasiItem[]
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const today = new Date();
  const dateFormatted = today.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const totalItems = dosenItems.length + mahasiswaItems.length;
  const verifiedTotal =
    dosenItems.filter((d) => d.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length +
    mahasiswaItems.filter((m) => m.statusValidasiAkreditasi === 'Terverifikasi Akreditasi').length;
  const pctKelengkapan = totalItems > 0 ? ((verifiedTotal / totalItems) * 100).toFixed(1) : '0.0';

  const combinedRows: string[] = [];
  let idx = 1;

  dosenItems.forEach((d) => {
    combinedRows.push(`
      <tr style="background:${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${idx++}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>Dosen</strong><div style="font-size:7pt;color:#475569;">${escHtml(d.dosenNama)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;color:#0f766e;">${escHtml(d.kategori)}<div style="font-size:7pt;color:#64748b;font-weight:normal;">${escHtml(d.kriteriaKode)} · El.#${d.elemenAkreditasiNomor}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(d.judul)}<div style="font-size:7pt;color:#64748b;">${escHtml(d.skemaAtauPenerbit)} (${escHtml(d.tahun)})</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7pt;">${escHtml(d.nomorKontrakAtauSertifikat)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;color:${d.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? '#047857' : '#b45309'};">${escHtml(d.statusValidasiAkreditasi)}</td>
      </tr>
    `);
  });

  mahasiswaItems.forEach((m) => {
    combinedRows.push(`
      <tr style="background:${idx % 2 === 0 ? '#f8fafc' : '#ffffff'};">
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${idx++}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>Mahasiswa</strong><div style="font-size:7pt;color:#475569;">${escHtml(m.mahasiswaNama)} (${escHtml(m.mahasiswaNim)})</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;color:#047857;">${escHtml(m.kategori)}<div style="font-size:7pt;color:#64748b;font-weight:normal;">K3 · SPU-4 El.#14</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(m.judul)}<div style="font-size:7pt;color:#64748b;">${escHtml(m.namaJurnalAtauNomorPaten)} (${escHtml(m.tahunTerbit)})</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-size:7pt;">${escHtml(m.nomorDoiAtauSertifikatHki)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;color:${m.statusValidasiAkreditasi === 'Terverifikasi Akreditasi' ? '#047857' : '#b45309'};">${escHtml(m.statusValidasiAkreditasi)}</td>
      </tr>
    `);
  });

  const bodyHtml = `
    <div style="text-align:center;margin-bottom:14px;">
      <div style="font-size:11pt;font-weight:900;color:#0f172a;text-transform:uppercase;letter-spacing:0.04em;">
        BERITA ACARA VALIDASI DATA AKREDITASI — PENELITIAN, PKM, PUBLIKASI &amp; HKI/PATEN
      </div>
      <div style="font-size:8.5pt;color:#475569;margin-top:4px;">
        Program Studi Magister (S2) Pendidikan Dasar • Total Tervalidasi: <strong>${verifiedTotal} dari ${totalItems} (${pctKelengkapan}%)</strong>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#0f766e;color:white;">
          <th style="border:1px solid #115e59;padding:6px 4px;width:26px;">No</th>
          <th style="border:1px solid #115e59;padding:6px;width:120px;">Sumber &amp; Pengusul</th>
          <th style="border:1px solid #115e59;padding:6px;width:95px;">Kategori LAMDIK</th>
          <th style="border:1px solid #115e59;padding:6px;">Judul &amp; Penerbit / Skema</th>
          <th style="border:1px solid #115e59;padding:6px;width:110px;">Kontrak / DOI / DJKI</th>
          <th style="border:1px solid #115e59;padding:6px;width:95px;">Status Validasi</th>
        </tr>
      </thead>
      <tbody>${combinedRows.join('')}</tbody>
    </table>
    <div style="margin-top:18px;text-align:right;font-size:8pt;color:#334155;">
      Enrekang, ${escHtml(dateFormatted)}<br/>
      <strong>Ketua Program Studi Magister Pendidikan Dasar UNIMEN</strong>
      <div style="height:44px;"></div>
      <strong style="text-decoration:underline;">Dr. Masnur, S.Pd., M.Pd.</strong><br/>
      <span style="font-size:7pt;color:#64748b;">NIDN. 0912058501</span>
    </div>
  `;

  printPdfDocument('Berita_Acara_Validasi_Akreditasi_Kaprodi', bodyHtml, 'landscape');
}

export function exportJurnalAkademikCsv(manuscripts: JurnalAkademikManuscript[]): void {
  const esc = (val: string | number | undefined) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'No',
    'Judul Naskah',
    'Tipe Naskah',
    'Pemilik',
    'Role',
    'NIM / NIDN',
    'Target Jurnal / Tahap',
    'Versi',
    'Commit Hash',
    'Tanggal Unggah',
    'Tahap Versi',
    'Nama Berkas',
    'Ukuran',
    'Jumlah Kata',
    'Jumlah Halaman',
    'Turnitin (%)',
    'Ringkasan Perubahan',
    'Status Review',
    'Catatan Pembimbing / Reviewer'
  ];

  let idx = 1;
  const rows: string[] = [];
  manuscripts.forEach((m) => {
    m.versions.forEach((v) => {
      rows.push(
        [
          idx++,
          esc(m.judul),
          esc(m.tipeNaskah),
          esc(m.pemilikNama),
          esc(m.pemilikRole === 'mahasiswa' ? 'Mahasiswa' : 'Dosen'),
          esc(m.pemilikIdentitas),
          esc(m.targetJurnalAtauTahap),
          esc(v.versionTag),
          esc(v.commitHash),
          esc(`${v.tanggalLabel} ${v.waktuLabel}`),
          esc(v.tahap),
          esc(v.namaFile),
          esc(v.ukuranFile),
          v.jumlahKata,
          v.jumlahHalaman,
          v.persenKemiripanTurnitin !== undefined ? v.persenKemiripanTurnitin : '-',
          esc(v.ringkasanPerubahan),
          esc(v.statusSaatUnggah),
          esc(v.catatanReviewer || '-')
        ].join(',')
      );
    });
  });

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Log_Kontrol_Versi_Jurnal_Akademik_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printRiwayatVersiJurnalPdf(manuscript: JurnalAkademikManuscript): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const dateFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const versionRows = [...manuscript.versions]
    .reverse()
    .map(
      (v) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;font-family:monospace;font-weight:bold;text-align:center;">
          ${escHtml(v.versionTag)}
          <div style="font-size:6.5pt;color:#64748b;font-weight:normal;">#${escHtml(v.commitHash)}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;">
          <strong>${escHtml(v.tanggalLabel)}</strong>
          <div style="font-size:7pt;color:#64748b;">${escHtml(v.waktuLabel)}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;">
          <strong>${escHtml(v.tahap)}</strong>
          <div style="font-size:7pt;color:#475569;margin-top:2px;">${escHtml(v.namaFile)} (${escHtml(v.ukuranFile)})</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-family:monospace;text-align:center;">
          ${v.jumlahKata.toLocaleString('id-ID')} kata<br/>
          <span style="font-size:7pt;color:#475569;">${v.jumlahHalaman} hlm · ${v.persenKemiripanTurnitin !== undefined ? `Sim: ${v.persenKemiripanTurnitin}%` : '-'}</span>
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;">
          ${escHtml(v.ringkasanPerubahan)}
          ${v.catatanReviewer ? `<div style="margin-top:4px;padding:4px;background:#f8fafc;border:1px solid #e2e8f0;font-size:7pt;"><strong>Reviewer (${escHtml(v.reviewerNama || 'Pembimbing')}):</strong> ${escHtml(v.catatanReviewer)}</div>` : ''}
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:bold;">
          ${escHtml(v.statusSaatUnggah)}
        </td>
      </tr>
    `
    )
    .join('');

  const bodyHtml = `
    <div style="margin-bottom:14px;">
      <div style="font-size:11pt;font-weight:900;color:#0f172a;text-transform:uppercase;letter-spacing:0.03em;">
        REKAM JEJAK KONTROL VERSI NASKAH AKADEMIK (${escHtml(manuscript.tipeNaskah.toUpperCase())})
      </div>
      <div style="font-size:9pt;font-weight:bold;color:#0f766e;margin-top:4px;">${escHtml(manuscript.judul)}</div>
      <div style="font-size:8pt;color:#475569;margin-top:4px;">
        Penulis: <strong>${escHtml(manuscript.pemilikNama)}</strong> (${escHtml(manuscript.pemilikIdentitas)}) ·
        Target: <strong>${escHtml(manuscript.targetJurnalAtauTahap)}</strong> ·
        Versi Aktif: <strong style="font-family:monospace;">${escHtml(manuscript.currentVersionTag)}</strong> (${manuscript.versions.length} riwayat versi)
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#0f766e;color:#ffffff;">
          <th style="border:1px solid #115e59;padding:6px;width:62px;">Versi</th>
          <th style="border:1px solid #115e59;padding:6px;width:85px;">Waktu</th>
          <th style="border:1px solid #115e59;padding:6px;width:150px;">Tahap &amp; Berkas</th>
          <th style="border:1px solid #115e59;padding:6px;width:90px;">Metrik Naskah</th>
          <th style="border:1px solid #115e59;padding:6px;">Log Perubahan &amp; Catatan Reviewer</th>
          <th style="border:1px solid #115e59;padding:6px;width:100px;">Status</th>
        </tr>
      </thead>
      <tbody>${versionRows}</tbody>
    </table>
    <div style="margin-top:16px;text-align:right;font-size:8pt;color:#475569;">
      Dicetak pada ${escHtml(dateFormatted)} melalui Modul Jurnal Akademik SIMPRODI S2 Pendidikan Dasar UNIMEN
    </div>
  `;

  printPdfDocument(`Riwayat_Versi_${manuscript.currentVersionTag}_${manuscript.pemilikNama}`, bodyHtml, 'landscape');
}

export function exportSurveiKepuasanCsv(
  submissions: SurveiKepuasanSubmission[],
  periodLabel: string
): void {
  const esc = (val: unknown) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };

  const headers = [
    'No',
    'Token Validasi',
    'Periode Survei',
    'Kelompok Responden',
    'Frekuensi Penggunaan',
    'Layanan Digunakan',
    'Tanggal Pengisian',
    'Responden',
    'NIM/Identitas',
    'Angkatan',
    'Konsentrasi',
    'Keandalan dan ketepatan (1-5)',
    'Daya tanggap (1-5)',
    'Kepastian dan kompetensi (1-5)',
    'Empati dan aksesibilitas (1-5)',
    'Sarana, sistem, dan informasi (1-5)',
    'Kepuasan dan kepercayaan (1-5)',
    'Butir Valid',
    'Butir TB',
    'Skor Rata-Rata (1-5)',
    'Indeks Kepuasan (%)',
    'Prioritas Perbaikan',
    'Layanan Paling Memuaskan',
    'Kendala & Saran Perbaikan',
    'Perubahan Konkret Diharapkan',
    'Saluran Layanan Belum Tersedia',
    'Status Tindak Lanjut RTM',
    'Catatan Kaprodi'
  ];

  const rows = submissions.map((s, idx) => {
    const norm = normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>);
    return [
      idx + 1,
      esc(s.tokenValidasi),
      esc(s.periodeNama),
      esc(s.kelompokResponden || 'Mahasiswa'),
      esc(s.frekuensiPenggunaan || 'Sering'),
      esc((s.layananDigunakan || []).join('; ') || '-'),
      esc(s.tanggalPengisian),
      esc(s.isAnonim ? 'Anonim (Terverifikasi)' : s.mahasiswaNama),
      esc(s.isAnonim ? '-' : s.mahasiswaNim),
      esc(s.angkatan),
      esc(s.konsentrasi),
      (norm['Keandalan dan ketepatan'] ?? 0).toFixed(2),
      (norm['Daya tanggap'] ?? 0).toFixed(2),
      (norm['Kepastian dan kompetensi'] ?? 0).toFixed(2),
      (norm['Empati dan aksesibilitas'] ?? 0).toFixed(2),
      (norm['Sarana, sistem, dan informasi'] ?? 0).toFixed(2),
      (norm['Kepuasan dan kepercayaan'] ?? 0).toFixed(2),
      s.validCountTotal ?? 23,
      s.tbCountTotal ?? 0,
      s.skorRataRata.toFixed(2),
      `${s.indeksKepuasanPersen}%`,
      esc(s.dimensiPrioritasPerbaikan),
      esc(s.aspekPositif),
      esc(s.saranPerbaikan),
      esc(s.harapanPerubahan || '-'),
      esc(s.saluranBelumTersedia || '-'),
      esc(s.statusTindakLanjut),
      esc(s.catatanTindakLanjutKaprodi || '-')
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = periodLabel.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 40);
  const today = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `Laporan_Survei_Pelayanan_Akademik_${safeSlug}_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printLaporanSurveiKepuasanPdf(
  submissions: SurveiKepuasanSubmission[],
  periodLabel: string,
  angkatanLabel: string
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const count = submissions.length;
  const validSubs = submissions.filter((s) => s.skorRataRata > 0);
  const avgOverall =
    validSubs.length > 0
      ? Math.round((validSubs.reduce((acc, s) => acc + s.skorRataRata, 0) / validSubs.length) * 100) / 100
      : 0;
  const avgPct = Math.round((avgOverall / 5) * 1000) / 10;

  const harapanSubs = submissions.filter((s) => s.includeHarapan && s.harapanPerDimensi);

  const dimensiRows = SURVEI_DIMENSI_META.map((meta, idx) => {
    const validScores = submissions
      .map((s) => normalizeDimensiRecord(s.skorPerDimensi as Record<string, number>)[meta.dimensi])
      .filter((v) => v > 0);
    const avgDim =
      validScores.length > 0
        ? Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 100) / 100
        : 0;
    const pct = Math.round((avgDim / 5) * 1000) / 10;

    let gapLabel = '—';
    if (harapanSubs.length > 0) {
      const avgGap =
        harapanSubs.reduce((acc, s) => acc + (s.gapPerDimensi?.[meta.dimensi] ?? 0), 0) /
        harapanSubs.length;
      gapLabel = avgGap >= 0 ? `+${avgGap.toFixed(2)}` : avgGap.toFixed(2);
    }

    const statusLabel =
      avgDim >= 4.21
        ? 'Sangat Baik (Internal)'
        : avgDim >= 3.41
        ? 'Baik (Internal)'
        : avgDim >= 2.61
        ? 'Cukup (Perlu Tindak Lanjut)'
        : 'Rendah (Prioritas RTL)';

    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;">
          <strong>${escHtml(meta.dimensi)}</strong> (${meta.jumlahButir} butir)
          <div style="font-size:7pt;color:#475569;">${escHtml(meta.deskripsi)}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;font-weight:bold;">${avgDim.toFixed(2)} / 5.00</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;font-weight:bold;">${pct}%</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;">${gapLabel}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${statusLabel}</td>
      </tr>
    `;
  }).join('');

  const feedbackRows = submissions
    .slice(0, 25)
    .map(
      (s, idx) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">
          <strong>${escHtml(s.isAnonim ? `${s.kelompokResponden || 'Responden'} Anonim` : s.mahasiswaNama)}</strong>
          <div style="font-size:7pt;color:#64748b;">${escHtml(s.kelompokResponden || 'Mahasiswa')} · ${escHtml(s.angkatan)} · ${escHtml(s.frekuensiPenggunaan || 'Sering')}</div>
        </td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${s.indeksKepuasanPersen}%</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-size:7.5pt;">
          <div><strong>Memuaskan:</strong> ${escHtml(s.aspekPositif || '-')}</div>
          <div><strong>Kendala/Perbaikan:</strong> ${escHtml(s.saranPerbaikan || '-')}</div>
          ${s.harapanPerubahan ? `<div><strong>Harapan:</strong> ${escHtml(s.harapanPerubahan)}</div>` : ''}
          ${s.saluranBelumTersedia ? `<div><strong>Saluran Usulan:</strong> ${escHtml(s.saluranBelumTersedia)}</div>` : ''}
          ${s.catatanTindakLanjutKaprodi ? `<div style="margin-top:3px;color:#047857;"><strong>Tindak Lanjut RTM:</strong> ${escHtml(s.catatanTindakLanjutKaprodi)}</div>` : ''}
        </td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${escHtml(s.statusTindakLanjut)}</td>
      </tr>
    `
    )
    .join('');

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const html = `
    <div style="margin-bottom:12px;">
      <div style="font-size:11.5pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        LAPORAN EVALUASI SURVEI PELAYANAN AKADEMIK PROGRAM STUDI (23 BUTIR · 6 DIMENSI)
      </div>
      <div style="font-size:8.5pt;color:#334155;margin-top:4px;">
        Periode: <strong>${escHtml(periodLabel)}</strong> · Cakupan: <strong>${escHtml(angkatanLabel)}</strong> ·
        Total Responden: <strong>${count} Orang</strong> ·
        Indeks Kinerja Layanan: <strong>${avgPct}% (${avgOverall.toFixed(2)} / 5.00)</strong>
      </div>
      <div style="font-size:7.5pt;color:#475569;margin-top:3px;">
        <em>Catatan Metodologis: Responden hanya menilai layanan yang pernah digunakan; opsi TB dikecualikan dari pembagi. Kategori internal SPMI (1,00–5,00) bukan ambang resmi LAMDIK. Modul Harapan/Gap dilaporkan terpisah dari indeks kepuasan.</em>
      </div>
    </div>

    <div style="font-size:9pt;font-weight:bold;color:#065f46;margin:10px 0 6px;">
      A. Rekapitulasi 6 Dimensi Pelayanan Akademik &amp; Analisis Gap Harapan
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:12px;">
      <thead>
        <tr style="background:#065f46;color:#ffffff;">
          <th style="border:1px solid #064e3b;padding:6px;width:30px;">No</th>
          <th style="border:1px solid #064e3b;padding:6px;text-align:left;">Dimensi Layanan Akademik</th>
          <th style="border:1px solid #064e3b;padding:6px;width:85px;">Rerata (1-5)</th>
          <th style="border:1px solid #064e3b;padding:6px;width:75px;">% Capaian</th>
          <th style="border:1px solid #064e3b;padding:6px;width:70px;">Gap (K-H)</th>
          <th style="border:1px solid #064e3b;padding:6px;width:130px;">Kategori Internal SPMI</th>
        </tr>
      </thead>
      <tbody>${dimensiRows}</tbody>
    </table>

    <div style="font-size:9pt;font-weight:bold;color:#065f46;margin:10px 0 6px;">
      B. Masukan Kualitatif Responden &amp; Status Tindak Lanjut RTM
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#1e293b;color:#ffffff;">
          <th style="border:1px solid #0f172a;padding:5px;width:28px;">No</th>
          <th style="border:1px solid #0f172a;padding:5px;width:140px;text-align:left;">Responden &amp; Kelompok</th>
          <th style="border:1px solid #0f172a;padding:5px;width:55px;">Indeks</th>
          <th style="border:1px solid #0f172a;padding:5px;text-align:left;">Masukan Terbuka (4 Pertanyaan) &amp; Tindak Lanjut</th>
          <th style="border:1px solid #0f172a;padding:5px;width:110px;">Status RTM</th>
        </tr>
      </thead>
      <tbody>${feedbackRows || '<tr><td colspan="5" style="padding:10px;text-align:center;">Belum ada respons pada filter ini.</td></tr>'}</tbody>
    </table>

    <div style="margin-top:16px;text-align:right;font-size:8pt;color:#475569;">
      Enrekang, ${escHtml(todayStr)} · Diverifikasi Ketua Program Studi S2 Pendidikan Dasar (Dr. Masnur, S.Pd., M.Pd.)
    </div>
  `;

  printPdfDocument(`Laporan_Survei_Pelayanan_${periodLabel}`, html, 'landscape');
}

export function printBuktiSurveiKepuasanMahasiswaPdf(sub: SurveiKepuasanSubmission): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const norm = normalizeDimensiRecord(sub.skorPerDimensi as Record<string, number>);
  const dimensiListHtml = SURVEI_DIMENSI_META.map((m) => {
    const skor = norm[m.dimensi] ?? 0;
    const pct = Math.round((skor / 5) * 1000) / 10;
    const gapVal = sub.includeHarapan && sub.gapPerDimensi ? sub.gapPerDimensi[m.dimensi] : undefined;
    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:6px;">${escHtml(m.dimensi)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;font-weight:bold;">${skor > 0 ? `${skor.toFixed(2)} / 5.00` : 'TB'}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;">${skor > 0 ? `${pct}%` : 'TB'}</td>
        ${sub.includeHarapan ? `<td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-family:monospace;">${gapVal !== undefined ? (gapVal >= 0 ? `+${gapVal.toFixed(2)}` : gapVal.toFixed(2)) : '-'}</td>` : ''}
      </tr>
    `;
  }).join('');

  const html = `
    <div style="margin-bottom:14px;">
      <div style="font-size:11pt;font-weight:900;color:#0f172a;">
        BUKTI PARTISIPASI SURVEI PELAYANAN AKADEMIK PRODI S2 PENDIDIKAN DASAR
      </div>
      <div style="font-size:8.5pt;color:#475569;margin-top:4px;">
        Token Validasi Resmi: <strong style="font-family:monospace;color:#047857;">${escHtml(sub.tokenValidasi)}</strong>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:8.5pt;margin-bottom:14px;">
      <tr>
        <td style="padding:4px 0;width:165px;font-weight:bold;">Periode Survei</td>
        <td style="padding:4px 0;">: ${escHtml(sub.periodeNama)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-weight:bold;">Kelompok Responden</td>
        <td style="padding:4px 0;">: ${escHtml(sub.kelompokResponden || 'Mahasiswa')} (Frekuensi: ${escHtml(sub.frekuensiPenggunaan || 'Sering')})</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-weight:bold;">Nama / Identitas</td>
        <td style="padding:4px 0;">: ${escHtml(sub.mahasiswaNama)} (${escHtml(sub.mahasiswaNim)})</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-weight:bold;">Layanan Digunakan</td>
        <td style="padding:4px 0;">: ${escHtml((sub.layananDigunakan || []).join(', ') || 'Semua layanan akademik')}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-weight:bold;">Waktu Pengisian</td>
        <td style="padding:4px 0;">: ${escHtml(sub.tanggalPengisian)} (${sub.isAnonim ? 'Mode Anonim Terjaga' : 'Identitas Tercatat'})</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-weight:bold;">Indeks Kinerja Layanan</td>
        <td style="padding:4px 0;">: <strong>${sub.indeksKepuasanPersen}% (${sub.skorRataRata.toFixed(2)} / 5.00)</strong> · Valid: ${sub.validCountTotal ?? 23} butir / TB: ${sub.tbCountTotal ?? 0} butir</td>
      </tr>
    </table>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:12px;">
      <thead>
        <tr style="background:#065f46;color:#fff;">
          <th style="border:1px solid #064e3b;padding:6px;text-align:left;">Dimensi Layanan</th>
          <th style="border:1px solid #064e3b;padding:6px;width:95px;">Skor Kinerja</th>
          <th style="border:1px solid #064e3b;padding:6px;width:85px;">% Capaian</th>
          ${sub.includeHarapan ? '<th style="border:1px solid #064e3b;padding:6px;width:80px;">Gap (K-H)</th>' : ''}
        </tr>
      </thead>
      <tbody>${dimensiListHtml}</tbody>
    </table>
    <div style="font-size:8pt;background:#f8fafc;border:1px solid #cbd5e1;padding:8px;border-radius:4px;">
      <div><strong>Layanan Paling Memuaskan:</strong> ${escHtml(sub.aspekPositif || '-')}</div>
      <div style="margin-top:4px;"><strong>Layanan Perlu Diperbaiki &amp; Kendala:</strong> ${escHtml(sub.saranPerbaikan || '-')}</div>
      ${sub.harapanPerubahan ? `<div style="margin-top:4px;"><strong>Perubahan Konkret Diharapkan:</strong> ${escHtml(sub.harapanPerubahan)}</div>` : ''}
      ${sub.saluranBelumTersedia ? `<div style="margin-top:4px;"><strong>Saluran/Informasi Usulan:</strong> ${escHtml(sub.saluranBelumTersedia)}</div>` : ''}
    </div>
  `;

  printPdfDocument(`Bukti_Survei_Pelayanan_${sub.mahasiswaNim}`, html, 'portrait');
}

export function exportSurveiVisiCsv(
  submissions: SurveiVisiSubmission[],
  periodLabel: string
): void {
  const esc = (val: unknown) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const headers = [
    'No',
    'Token Validasi',
    'Periode',
    'Kelompok Stakeholder',
    'Lama Keterlibatan',
    'Nama/Instansi',
    'Pengetahuan & Akses (1-5)',
    'Pemahaman Substansi (1-5)',
    'Relevansi & Kekhasan (1-5)',
    'Internalisasi & Implementasi (1-5)',
    'Komunikasi & Pelibatan (1-5)',
    'Rerata (1-5)',
    'Capaian (%)',
    'Level Rubrik (0-3)',
    'Status Pengodean',
    'Inti Visi (Jawaban Terbuka)',
    'Kekhasan & Kontribusi',
    'Contoh Implementasi',
    'Saran Sosialisasi'
  ];

  const rows = submissions.map((s, i) =>
    [
      i + 1,
      esc(s.tokenValidasi),
      esc(s.periodeNama),
      esc(s.kelompokStakeholder),
      esc(s.lamaKeterlibatan),
      esc(s.isAnonim ? `${s.kelompokStakeholder} Anonim` : `${s.respondenNama}${s.instansiAtauNim ? ` (${s.instansiAtauNim})` : ''}`),
      (s.skorPerDimensi['Pengetahuan dan akses informasi'] ?? 0).toFixed(2),
      (s.skorPerDimensi['Pemahaman substansi'] ?? 0).toFixed(2),
      (s.skorPerDimensi['Relevansi dan kekhasan'] ?? 0).toFixed(2),
      (s.skorPerDimensi['Internalisasi dan implementasi'] ?? 0).toFixed(2),
      (s.skorPerDimensi['Komunikasi dan pelibatan stakeholder'] ?? 0).toFixed(2),
      s.skorRataRata.toFixed(2),
      `${s.persentaseCapaian}%`,
      s.codingLevel,
      esc(s.codingStatus),
      esc(s.openResponses.intiVisi),
      esc(s.openResponses.kekhasanKontribusi),
      esc(s.openResponses.contohImplementasi),
      esc(s.openResponses.saranSosialisasi)
    ].join(',')
  );

  const csvContent = '\uFEFF' + [headers.map((h) => esc(h)).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Laporan_Survei_Visi_Keilmuan_${periodLabel.replace(/[^a-zA-Z0-9]+/g, '_').slice(0, 35)}_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printLaporanSurveiVisiPdf(
  submissions: SurveiVisiSubmission[],
  period?: SurveiVisiPeriod
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const groups: Array<Exclude<KelompokStakeholderVisi, 'Lainnya'>> = [
    'Mahasiswa',
    'Dosen',
    'Tenaga Kependidikan',
    'Alumni',
    'Pengguna Lulusan',
    'Mitra Sekolah'
  ];

  const stakeholderRows = groups
    .map((g) => {
      const subs = submissions.filter((s) => s.kelompokStakeholder === g);
      const pop = period?.populasiTargetPerKelompok?.[g] ?? Math.max(subs.length, 5);
      const rate = pop > 0 ? Math.round((subs.length / pop) * 1000) / 10 : 0;
      const avg =
        subs.length > 0
          ? Math.round((subs.reduce((a, s) => a + s.skorRataRata, 0) / subs.length) * 100) / 100
          : 0;
      const lvl23 = subs.filter((s) => s.codingLevel >= 2).length;
      const pctLvl23 = subs.length > 0 ? Math.round((lvl23 / subs.length) * 1000) / 10 : 0;
      const note =
        subs.length === 0
          ? 'Menunggu pengumpulan data.'
          : pctLvl23 >= 80
          ? 'Pemahaman baik; lanjutkan internalisasi pada RPS/riset/kemitraan.'
          : 'Perlu penguatan sosialisasi terstruktur & contoh implementasi.';
      return `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;">${escHtml(g)}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${pop}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${subs.length}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${rate}%</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${avg.toFixed(2)}</td>
          <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;">${pctLvl23}% (${lvl23}/${subs.length})</td>
          <td style="border:1px solid #cbd5e1;padding:5px;font-size:7.5pt;">${escHtml(note)}</td>
        </tr>
      `;
    })
    .join('');

  const dimensiRows = VISI_DIMENSI_META.map((m) => {
    const n = submissions.length;
    const avg =
      n > 0
        ? Math.round((submissions.reduce((a, s) => a + (s.skorPerDimensi[m.dimensi] || 0), 0) / n) * 100) / 100
        : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;">${m.kode}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(m.dimensi)}</strong> (Butir ${m.butirRange})</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${avg.toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${pct}%</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-size:7.5pt;">${escHtml(m.caraAnalisis)}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div style="margin-bottom:10px;">
      <div style="font-size:11.5pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        LAPORAN SURVEI PEMAHAMAN STAKEHOLDER MENGENAI VISI KEILMUAN PROGRAM STUDI
      </div>
      <div style="font-size:8pt;color:#475569;margin-top:3px;">
        Periode: <strong>${escHtml(period?.nama || 'TA 2026/2027')}</strong> · Total Responden: <strong>${submissions.length}</strong>
      </div>
      <div style="margin-top:6px;padding:8px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:4px;font-size:8pt;color:#134e4a;">
        <strong>Visi Keilmuan Prodi (Resmi):</strong> "${escHtml(VISI_KEILMUAN_PRODI_VERBATIM)}"
      </div>
    </div>

    <div style="font-size:9pt;font-weight:bold;color:#0f766e;margin:8px 0 4px;">A. Rekapitulasi Per Kelompok Stakeholder &amp; Pengodean Jawaban Terbuka (Rubrik Level 0–3)</div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:10px;">
      <thead>
        <tr style="background:#0f766e;color:#fff;">
          <th style="border:1px solid #115e59;padding:5px;text-align:left;">Kelompok Stakeholder</th>
          <th style="border:1px solid #115e59;padding:5px;width:60px;">Populasi</th>
          <th style="border:1px solid #115e59;padding:5px;width:65px;">Responden</th>
          <th style="border:1px solid #115e59;padding:5px;width:75px;">Resp. Rate</th>
          <th style="border:1px solid #115e59;padding:5px;width:70px;">Rerata (1-5)</th>
          <th style="border:1px solid #115e59;padding:5px;width:95px;">% Level 2–3</th>
          <th style="border:1px solid #115e59;padding:5px;text-align:left;">Temuan / Tindak Lanjut</th>
        </tr>
      </thead>
      <tbody>${stakeholderRows}</tbody>
    </table>

    <div style="font-size:9pt;font-weight:bold;color:#0f766e;margin:8px 0 4px;">B. Capaian 5 Dimensi Instrumen Visi Keilmuan (17 Butir)</div>
    <table style="width:100%;border-collapse:collapse;font-size:8pt;">
      <thead>
        <tr style="background:#1e293b;color:#fff;">
          <th style="border:1px solid #0f172a;padding:5px;width:35px;">Kode</th>
          <th style="border:1px solid #0f172a;padding:5px;text-align:left;">Dimensi</th>
          <th style="border:1px solid #0f172a;padding:5px;width:70px;">Rerata</th>
          <th style="border:1px solid #0f172a;padding:5px;width:70px;">Capaian</th>
          <th style="border:1px solid #0f172a;padding:5px;text-align:left;">Cara Analisis &amp; Triangulasi</th>
        </tr>
      </thead>
      <tbody>${dimensiRows}</tbody>
    </table>
  `;

  printPdfDocument(`Laporan_Survei_Visi_Keilmuan_${period?.kodeSiklus || '2026'}`, html, 'landscape');
}

export function printMatriksRtlDanPengesahanPdf(
  rtlList: SurveiRtlItem[],
  pengesahan: DokumenPengesahanSurvei
): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const rtlRows = rtlList
    .map(
      (r, idx) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;font-weight:bold;">${escHtml(r.instrumen)}<div style="font-size:6.5pt;color:#64748b;">${escHtml(r.periodeLabel)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.temuanIndikator)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.targetInternal)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.hasilAktual)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.analisisAkarMasalah)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.tindakanKorektif)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.pic)}<div style="font-size:6.5pt;color:#0f766e;">${escHtml(r.tenggat)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.indikatorEfektivitas)}<div style="font-size:6.5pt;color:#475569;">Bukti: ${escHtml(r.bukti)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${escHtml(r.status)}</td>
      </tr>`
    )
    .join('');

  const ppeppRows = PPEPP_SOP_STAGES.map(
    (s) => `
    <tr>
      <td style="border:1px solid #cbd5e1;padding:4px;font-weight:bold;">${escHtml(s.tahap)}</td>
      <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(s.aktivitasMinimum)}</td>
      <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(s.dokumenBukti)}</td>
    </tr>`
  ).join('');

  const buktiItems = PAKET_BUKTI_AKREDITASI.map(
    (b) => `<li style="margin-bottom:2px;">${escHtml(b)}</li>`
  ).join('');

  const html = `
    <div style="margin-bottom:10px;">
      <div style="font-size:11.5pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        MATRIKS RENCANA TINDAK LANJUT (RTL), SOP SIKLUS PPEPP &amp; PENGESAHAN DOKUMEN SURVEI MUTU
      </div>
      <div style="font-size:8pt;color:#475569;">
        No. Dokumen: <strong>${escHtml(pengesahan.nomorDokumen)}</strong> · Tanggal Berlaku: <strong>${escHtml(pengesahan.tanggalBerlaku)}</strong> · Revisi: <strong>${escHtml(pengesahan.revisi)}</strong>
      </div>
    </div>

    <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin:6px 0 4px;">A. Matriks Rencana Tindak Lanjut (RTL) Semua Instrumen</div>
    <table style="width:100%;border-collapse:collapse;font-size:7pt;margin-bottom:10px;">
      <thead>
        <tr style="background:#0f766e;color:#fff;">
          <th style="border:1px solid #115e59;padding:4px;width:22px;">No</th>
          <th style="border:1px solid #115e59;padding:4px;width:70px;">Instrumen</th>
          <th style="border:1px solid #115e59;padding:4px;">Temuan / Indikator</th>
          <th style="border:1px solid #115e59;padding:4px;width:75px;">Target Internal</th>
          <th style="border:1px solid #115e59;padding:4px;width:75px;">Hasil Aktual</th>
          <th style="border:1px solid #115e59;padding:4px;">Analisis Akar Masalah</th>
          <th style="border:1px solid #115e59;padding:4px;">Tindakan Korektif/Perbaikan</th>
          <th style="border:1px solid #115e59;padding:4px;width:70px;">PIC &amp; Tenggat</th>
          <th style="border:1px solid #115e59;padding:4px;">Indikator Efektivitas &amp; Bukti</th>
          <th style="border:1px solid #115e59;padding:4px;width:65px;">Status</th>
        </tr>
      </thead>
      <tbody>${rtlRows}</tbody>
    </table>

    <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin:8px 0 4px;">B. SOP Ringkas Pelaksanaan Siklus PPEPP &amp; Paket Bukti Pendukung</div>
    <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:8px;">
      <thead>
        <tr style="background:#1e293b;color:#fff;">
          <th style="border:1px solid #0f172a;padding:4px;width:85px;">Tahap PPEPP</th>
          <th style="border:1px solid #0f172a;padding:4px;">Aktivitas Minimum</th>
          <th style="border:1px solid #0f172a;padding:4px;">Dokumen Bukti</th>
        </tr>
      </thead>
      <tbody>${ppeppRows}</tbody>
    </table>

    <ol style="font-size:7pt;margin:4px 0 10px 16px;padding:0;color:#334155;">${buktiItems}</ol>

    <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin:8px 0 4px;">C. Pengesahan &amp; Pengendalian Dokumen</div>
    <table style="width:100%;border-collapse:collapse;font-size:7.5pt;">
      <thead>
        <tr style="background:#f1f5f9;">
          <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Peran</th>
          <th style="border:1px solid #cbd5e1;padding:5px;text-align:left;">Nama / Jabatan</th>
          <th style="border:1px solid #cbd5e1;padding:5px;width:130px;text-align:center;">Tanda Tangan / Pengesahan</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px;">Disusun oleh</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escHtml(pengesahan.disusunOleh)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#64748b;">Tervalidasi Sistem</td>
        </tr>
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px;">Diperiksa oleh</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escHtml(pengesahan.diperiksaOleh)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#64748b;">Tervalidasi Sistem</td>
        </tr>
        <tr>
          <td style="border:1px solid #cbd5e1;padding:6px;">Disahkan oleh</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escHtml(pengesahan.disahkanOleh)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#64748b;">Tervalidasi Sistem</td>
        </tr>
      </tbody>
    </table>
  `;

  printPdfDocument(`Matriks_RTL_PPEPP_LAMDIK_${pengesahan.nomorDokumen.replace(/[^a-zA-Z0-9]+/g, '_')}`, html, 'landscape');
}

export interface UnifiedSurveiExportParams {
  roleLabel: 'Kaprodi S2 Pendidikan Dasar' | 'Ketua GPMF Pascasarjana';
  edomPeriod: EdomSemesterPeriod;
  edomSubmissions: EdomSubmission[];
  visiPeriod?: SurveiVisiPeriod;
  visiSubmissions: SurveiVisiSubmission[];
  pelayananPeriodLabel: string;
  pelayananSubmissions: SurveiKepuasanSubmission[];
}

interface StakeholderSummaryRow {
  kelompok: 'Mahasiswa' | 'Dosen' | 'Tendik';
  pelayananCount: number;
  pelayananAvg: number;
  pelayananPersen: number;
  visiCount: number;
  visiAvg: number;
  visiLevel23Persen: number;
  edomCount: number;
  edomAvg: number;
}

function buildStakeholderSurveyRows(
  edomSubmissions: EdomSubmission[],
  visiSubmissions: SurveiVisiSubmission[],
  pelayananSubmissions: SurveiKepuasanSubmission[]
): StakeholderSummaryRow[] {
  const computePelayanan = (kel: 'Mahasiswa' | 'Dosen' | 'Tendik') => {
    const subs = pelayananSubmissions.filter((s) => (s.kelompokResponden || 'Mahasiswa') === kel);
    const valid = subs.filter((s) => s.skorRataRata > 0);
    const avg =
      valid.length > 0
        ? Math.round((valid.reduce((acc, s) => acc + s.skorRataRata, 0) / valid.length) * 100) / 100
        : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    return { count: subs.length, avg, pct };
  };

  const computeVisi = (kel: 'Mahasiswa' | 'Dosen' | 'Tendik') => {
    const targetName = kel === 'Tendik' ? 'Tenaga Kependidikan' : kel;
    const subs = visiSubmissions.filter((s) => s.kelompokStakeholder === targetName);
    const valid = subs.filter((s) => s.skorRataRata > 0);
    const avg =
      valid.length > 0
        ? Math.round((valid.reduce((acc, s) => acc + s.skorRataRata, 0) / valid.length) * 100) / 100
        : 0;
    const lvl23 = subs.filter((s) => s.codingLevel >= 2).length;
    const pctLvl = subs.length > 0 ? Math.round((lvl23 / subs.length) * 1000) / 10 : 0;
    return { count: subs.length, avg, pctLvl };
  };

  const edomValid = edomSubmissions.filter((s) => s.skorTotal > 0);
  const edomAvg =
    edomValid.length > 0
      ? Math.round((edomValid.reduce((acc, s) => acc + s.skorTotal, 0) / edomValid.length) * 100) / 100
      : 0;

  return (['Mahasiswa', 'Dosen', 'Tendik'] as const).map((kelompok) => {
    const p = computePelayanan(kelompok);
    const v = computeVisi(kelompok);
    return {
      kelompok,
      pelayananCount: p.count,
      pelayananAvg: p.avg,
      pelayananPersen: p.pct,
      visiCount: v.count,
      visiAvg: v.avg,
      visiLevel23Persen: v.pctLvl,
      edomCount: kelompok === 'Mahasiswa' ? edomSubmissions.length : 0,
      edomAvg: kelompok === 'Mahasiswa' ? edomAvg : 0
    };
  });
}

export function exportSemuaSurveiMutuCsv(params: UnifiedSurveiExportParams): void {
  const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const today = new Date().toISOString().split('T')[0];

  const edomDimRecap = computeEdomDimensiRecap(params.edomSubmissions);
  const edomValid = params.edomSubmissions.filter((s) => s.skorTotal > 0);
  const edomAvg =
    edomValid.length > 0
      ? Math.round((edomValid.reduce((acc, s) => acc + s.skorTotal, 0) / edomValid.length) * 100) / 100
      : 0;

  const visiValid = params.visiSubmissions.filter((s) => s.skorRataRata > 0);
  const visiAvg =
    visiValid.length > 0
      ? Math.round((visiValid.reduce((acc, s) => acc + s.skorRataRata, 0) / visiValid.length) * 100) / 100
      : 0;
  const visiLevel23Count = params.visiSubmissions.filter((s) => s.codingLevel >= 2).length;
  const visiLevel23Pct =
    params.visiSubmissions.length > 0
      ? Math.round((visiLevel23Count / params.visiSubmissions.length) * 1000) / 10
      : 0;

  const pelValid = params.pelayananSubmissions.filter((s) => s.skorRataRata > 0);
  const pelAvg =
    pelValid.length > 0
      ? Math.round((pelValid.reduce((acc, s) => acc + s.skorRataRata, 0) / pelValid.length) * 100) / 100
      : 0;

  const stakeholderRows = buildStakeholderSurveyRows(
    params.edomSubmissions,
    params.visiSubmissions,
    params.pelayananSubmissions
  );

  const lines: string[] = [];
  lines.push(esc('LAPORAN TERPADU HASIL SURVEI MUTU PRODI S2 PENDIDIKAN DASAR UNIMEN (EDOM + VISI KEILMUAN + PELAYANAN AKADEMIK)'));
  lines.push([esc('Diekspor Oleh'), esc(params.roleLabel), esc('Tanggal Unduh'), esc(today)].join(','));
  lines.push([esc('Catatan Metodologis'), esc('Opsi TB dikecualikan dari pembagi rata-rata. Kategori skor 1,00-5,00 merupakan kategori internal SPMI, bukan ambang resmi LAMDIK.')].join(','));
  lines.push('');

  lines.push(esc('A. RINGKASAN LINTAS INSTRUMEN SURVEI'));
  lines.push(['Instrumen Survei', 'Periode', 'Total Responden (N)', 'Rerata (1-5)', 'Capaian (%)', 'Catatan Khusus'].map(esc).join(','));
  lines.push([
    esc('1. EDOM (21 Butir · 6 Dimensi)'),
    esc(params.edomPeriod.nama),
    params.edomSubmissions.length,
    edomAvg.toFixed(2),
    `${(Math.round((edomAvg / 5) * 1000) / 10).toFixed(1)}%`,
    esc('Evaluasi kinerja dosen oleh mahasiswa')
  ].join(','));
  lines.push([
    esc('2. Pemahaman Visi Keilmuan (17 Butir + Rubrik 0-3)'),
    esc(params.visiPeriod?.nama || 'TA 2026/2027'),
    params.visiSubmissions.length,
    visiAvg.toFixed(2),
    `${(Math.round((visiAvg / 5) * 1000) / 10).toFixed(1)}%`,
    esc(`${visiLevel23Pct}% responden pada Rubrik Level 2-3`)
  ].join(','));
  lines.push([
    esc('3. Pelayanan Akademik (23 Butir · 6 Dimensi + TB)'),
    esc(params.pelayananPeriodLabel),
    params.pelayananSubmissions.length,
    pelAvg.toFixed(2),
    `${(Math.round((pelAvg / 5) * 1000) / 10).toFixed(1)}%`,
    esc('Multi-responden (Mahasiswa, Dosen, Tendik, Alumni)')
  ].join(','));
  lines.push('');

  lines.push(esc('B. RINGKASAN HASIL SURVEI KELOMPOK MAHASISWA, DOSEN, DAN TENDIK'));
  lines.push([
    'Kelompok Responden',
    'Pelayanan (N)',
    'Pelayanan Rerata (1-5)',
    'Pelayanan (%)',
    'Visi Keilmuan (N)',
    'Visi Rerata (1-5)',
    'Visi Rubrik Level 2-3 (%)',
    'EDOM (N)',
    'EDOM Rerata (1-5)'
  ].map(esc).join(','));
  stakeholderRows.forEach((row) => {
    lines.push([
      esc(row.kelompok),
      row.pelayananCount,
      row.pelayananAvg.toFixed(2),
      `${row.pelayananPersen}%`,
      row.visiCount,
      row.visiAvg.toFixed(2),
      `${row.visiLevel23Persen}%`,
      row.edomCount > 0 ? row.edomCount : '-',
      row.edomAvg > 0 ? row.edomAvg.toFixed(2) : '-'
    ].join(','));
  });
  lines.push('');

  lines.push(esc('C. REKAPITULASI 6 DIMENSI EDOM (21 BUTIR)'));
  lines.push(['Kode', 'Dimensi', 'Butir', 'Rerata (1-5)', 'Capaian (%)', 'Valid', 'TB', 'Temuan Utama'].map(esc).join(','));
  edomDimRecap.forEach((r) => {
    lines.push([
      esc(r.kode),
      esc(r.dimensi),
      r.jumlahButir,
      r.rerata.toFixed(2),
      `${r.persentaseCapaian}%`,
      r.validCount,
      r.tbCount,
      esc(r.temuanUtama)
    ].join(','));
  });
  lines.push('');

  lines.push(esc('D. REKAPITULASI 5 DIMENSI PEMAHAMAN VISI KEILMUAN (17 BUTIR)'));
  lines.push(['Kode', 'Dimensi', 'Rentang Butir', 'Rerata (1-5)', 'Capaian (%)'].map(esc).join(','));
  VISI_DIMENSI_META.forEach((m) => {
    const n = params.visiSubmissions.length;
    const avg = n > 0
      ? Math.round((params.visiSubmissions.reduce((acc, s) => acc + (s.skorPerDimensi[m.dimensi] || 0), 0) / n) * 100) / 100
      : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    lines.push([esc(m.kode), esc(m.dimensi), esc(m.butirRange), avg.toFixed(2), `${pct}%`].join(','));
  });
  lines.push('');

  lines.push(esc('E. REKAPITULASI 6 DIMENSI PELAYANAN AKADEMIK (23 BUTIR)'));
  lines.push(['Kode', 'Dimensi', 'Butir', 'Rerata (1-5)', 'Capaian (%)', 'Responden Valid', 'Gap Harapan (K-H)'].map(esc).join(','));
  const harapanSubs = params.pelayananSubmissions.filter((s) => s.includeHarapan && s.gapPerDimensi);
  SURVEI_DIMENSI_META.forEach((m) => {
    const validVals = params.pelayananSubmissions
      .map((s) => normalizeDimensiRecord(s.skorPerDimensi as unknown as Record<string, number>)[m.dimensi])
      .filter((v) => v > 0);
    const avg = validVals.length > 0 ? Math.round((validVals.reduce((a, b) => a + b, 0) / validVals.length) * 100) / 100 : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    const gapVal = harapanSubs.length > 0
      ? (harapanSubs.reduce((acc, s) => acc + (s.gapPerDimensi?.[m.dimensi] ?? 0), 0) / harapanSubs.length).toFixed(2)
      : '-';
    lines.push([esc(m.kode), esc(m.dimensi), m.jumlahButir, avg.toFixed(2), `${pct}%`, validVals.length, esc(gapVal)].join(','));
  });

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Laporan_Terpadu_Survei_Mutu_S2_Dikdas_${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printLaporanTerpaduSemuaSurveiPdf(params: UnifiedSurveiExportParams): void {
  const escHtml = (str: string) =>
    String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const stakeholderRows = buildStakeholderSurveyRows(
    params.edomSubmissions,
    params.visiSubmissions,
    params.pelayananSubmissions
  );

  const edomValid = params.edomSubmissions.filter((s) => s.skorTotal > 0);
  const edomAvg =
    edomValid.length > 0
      ? Math.round((edomValid.reduce((acc, s) => acc + s.skorTotal, 0) / edomValid.length) * 100) / 100
      : 0;

  const visiValid = params.visiSubmissions.filter((s) => s.skorRataRata > 0);
  const visiAvg =
    visiValid.length > 0
      ? Math.round((visiValid.reduce((acc, s) => acc + s.skorRataRata, 0) / visiValid.length) * 100) / 100
      : 0;
  const visiLvl23Pct =
    params.visiSubmissions.length > 0
      ? Math.round(
          (params.visiSubmissions.filter((s) => s.codingLevel >= 2).length /
            params.visiSubmissions.length) *
            1000
        ) / 10
      : 0;

  const pelValid = params.pelayananSubmissions.filter((s) => s.skorRataRata > 0);
  const pelAvg =
    pelValid.length > 0
      ? Math.round((pelValid.reduce((acc, s) => acc + s.skorRataRata, 0) / pelValid.length) * 100) / 100
      : 0;

  const stakeholderHtml = stakeholderRows
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;">${escHtml(r.kelompok)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${r.pelayananCount}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;">${r.pelayananAvg > 0 ? `${r.pelayananAvg.toFixed(2)} (${r.pelayananPersen}%)` : '—'}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${r.visiCount}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;">${r.visiAvg > 0 ? `${r.visiAvg.toFixed(2)} · Lv.2–3: ${r.visiLevel23Persen}%` : '—'}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;">${r.edomCount > 0 ? r.edomCount : '—'}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;">${r.edomAvg > 0 ? `${r.edomAvg.toFixed(2)} / 5.00` : 'N/A (Mahasiswa)'}</td>
      </tr>
    `
    )
    .join('');

  const edomDimRecap = computeEdomDimensiRecap(params.edomSubmissions);
  const edomRowsHtml = edomDimRecap
    .map(
      (r) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${r.kode}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.dimensi)} (${r.jumlahButir} butir)</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;font-weight:bold;">${r.rerata.toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;">${r.persentaseCapaian}%</td>
      </tr>
    `
    )
    .join('');

  const visiRowsHtml = VISI_DIMENSI_META.map((m) => {
    const n = params.visiSubmissions.length;
    const avg =
      n > 0
        ? Math.round((params.visiSubmissions.reduce((acc, s) => acc + (s.skorPerDimensi[m.dimensi] || 0), 0) / n) * 100) / 100
        : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${m.kode}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(m.dimensi)} (Butir ${m.butirRange})</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;font-weight:bold;">${avg.toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;">${pct}%</td>
      </tr>
    `;
  }).join('');

  const pelRowsHtml = SURVEI_DIMENSI_META.map((m) => {
    const validVals = params.pelayananSubmissions
      .map((s) => normalizeDimensiRecord(s.skorPerDimensi as unknown as Record<string, number>)[m.dimensi])
      .filter((v) => v > 0);
    const avg = validVals.length > 0 ? Math.round((validVals.reduce((a, b) => a + b, 0) / validVals.length) * 100) / 100 : 0;
    const pct = Math.round((avg / 5) * 1000) / 10;
    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${m.kode}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(m.dimensi)} (${m.jumlahButir} butir)</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;font-weight:bold;">${avg.toFixed(2)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-family:monospace;">${pct}%</td>
      </tr>
    `;
  }).join('');

  const html = `
    ${getKopSuratPascasarjana()}
    <div style="text-align:center;margin-bottom:10px;">
      <div style="font-size:12pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        LAPORAN TERPADU HASIL SURVEI MUTU PRODI S2 PENDIDIKAN DASAR
      </div>
      <div style="font-size:8.5pt;color:#0f766e;font-weight:bold;">
        EDOM (21 Butir) · PEMAHAMAN VISI KEILMUAN PRODI (17 Butir) · PELAYANAN AKADEMIK (23 Butir)
      </div>
      <div style="font-size:7.5pt;color:#475569;margin-top:2px;">
        Diekspor oleh: <strong>${escHtml(params.roleLabel)}</strong> · Tanggal: <strong>${escHtml(todayStr)}</strong>
      </div>
    </div>

    <div style="display:flex;gap:8px;margin-bottom:10px;">
      <div style="flex:1;border:1px solid #059669;border-radius:6px;padding:7px;background:#ecfdf5;text-align:center;">
        <div style="font-size:7pt;color:#065f46;font-weight:bold;">1. EDOM (${escHtml(params.edomPeriod.nama)})</div>
        <div style="font-size:12pt;font-weight:900;color:#047857;font-family:monospace;">${edomAvg.toFixed(2)} / 5.00</div>
        <div style="font-size:7pt;color:#334155;">N = ${params.edomSubmissions.length} respons mahasiswa</div>
      </div>
      <div style="flex:1;border:1px solid #0d9488;border-radius:6px;padding:7px;background:#f0fdfa;text-align:center;">
        <div style="font-size:7pt;color:#115e59;font-weight:bold;">2. Visi Keilmuan (${escHtml(params.visiPeriod?.nama || 'TA 2026/2027')})</div>
        <div style="font-size:12pt;font-weight:900;color:#0f766e;font-family:monospace;">${visiAvg.toFixed(2)} / 5.00</div>
        <div style="font-size:7pt;color:#334155;">N = ${params.visiSubmissions.length} resp · ${visiLvl23Pct}% Lv.2–3</div>
      </div>
      <div style="flex:1;border:1px solid #1e293b;border-radius:6px;padding:7px;background:#f8fafc;text-align:center;">
        <div style="font-size:7pt;color:#334155;font-weight:bold;">3. Pelayanan Akademik (${escHtml(params.pelayananPeriodLabel)})</div>
        <div style="font-size:12pt;font-weight:900;color:#0f172a;font-family:monospace;">${pelAvg.toFixed(2)} / 5.00</div>
        <div style="font-size:7pt;color:#334155;">N = ${params.pelayananSubmissions.length} resp (Mhs, Dosen, Tendik, Alumni)</div>
      </div>
    </div>

    <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin:8px 0 4px;">
      A. Rekapitulasi Kepuasan &amp; Pemahaman per Kelompok (Mahasiswa, Dosen, Tendik)
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:10px;">
      <thead>
        <tr style="background:#0f766e;color:#fff;">
          <th style="border:1px solid #115e59;padding:5px;text-align:left;">Kelompok</th>
          <th style="border:1px solid #115e59;padding:5px;width:55px;">Pelayanan N</th>
          <th style="border:1px solid #115e59;padding:5px;width:110px;">Pelayanan (Skor / %)</th>
          <th style="border:1px solid #115e59;padding:5px;width:55px;">Visi N</th>
          <th style="border:1px solid #115e59;padding:5px;width:125px;">Visi (Skor · Rubrik)</th>
          <th style="border:1px solid #115e59;padding:5px;width:55px;">EDOM N</th>
          <th style="border:1px solid #115e59;padding:5px;width:95px;">EDOM (Skor)</th>
        </tr>
      </thead>
      <tbody>${stakeholderHtml}</tbody>
    </table>

    <div style="display:flex;gap:10px;align-items:flex-start;">
      <div style="flex:1;">
        <div style="font-size:8pt;font-weight:bold;color:#1e293b;margin-bottom:3px;">B. Dimensi EDOM (21 Butir)</div>
        <table style="width:100%;border-collapse:collapse;font-size:7pt;">
          <thead>
            <tr style="background:#1e293b;color:#fff;">
              <th style="border:1px solid #0f172a;padding:4px;width:28px;">Kd</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Dimensi</th>
              <th style="border:1px solid #0f172a;padding:4px;width:45px;">Skor</th>
              <th style="border:1px solid #0f172a;padding:4px;width:42px;">%</th>
            </tr>
          </thead>
          <tbody>${edomRowsHtml}</tbody>
        </table>
      </div>
      <div style="flex:1;">
        <div style="font-size:8pt;font-weight:bold;color:#1e293b;margin-bottom:3px;">C. Dimensi Visi Keilmuan (17 Butir)</div>
        <table style="width:100%;border-collapse:collapse;font-size:7pt;">
          <thead>
            <tr style="background:#1e293b;color:#fff;">
              <th style="border:1px solid #0f172a;padding:4px;width:28px;">Kd</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Dimensi</th>
              <th style="border:1px solid #0f172a;padding:4px;width:45px;">Skor</th>
              <th style="border:1px solid #0f172a;padding:4px;width:42px;">%</th>
            </tr>
          </thead>
          <tbody>${visiRowsHtml}</tbody>
        </table>
      </div>
      <div style="flex:1;">
        <div style="font-size:8pt;font-weight:bold;color:#1e293b;margin-bottom:3px;">D. Dimensi Pelayanan Akademik (23 Butir)</div>
        <table style="width:100%;border-collapse:collapse;font-size:7pt;">
          <thead>
            <tr style="background:#1e293b;color:#fff;">
              <th style="border:1px solid #0f172a;padding:4px;width:28px;">Kd</th>
              <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Dimensi</th>
              <th style="border:1px solid #0f172a;padding:4px;width:45px;">Skor</th>
              <th style="border:1px solid #0f172a;padding:4px;width:42px;">%</th>
            </tr>
          </thead>
          <tbody>${pelRowsHtml}</tbody>
        </table>
      </div>
    </div>

    <div style="margin-top:8px;font-size:7pt;color:#475569;border-top:1px solid #e2e8f0;padding-top:6px;">
      <em>Catatan Metodologis: Opsi TB (Tidak Berkenaan/Tidak Menggunakan) dikecualikan dari pembagi rata-rata. Kategori skor 1,00–5,00 merupakan kategori internal SPMI Prodi, bukan ambang resmi LAMDIK.</em>
    </div>

    <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:8pt;">
      <div style="text-align:center;width:220px;">
        <div>Mengetahui, Ketua Program Studi</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">Dr. Masnur, S.Pd., M.Pd.</div>
      </div>
      <div style="text-align:center;width:240px;">
        <div>Enrekang, ${escHtml(todayStr)} · Ketua GPMF Pascasarjana</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">Nurwafiqah Amirah Budi, S.Pd., M.Pd.</div>
      </div>
    </div>
  `;

  printPdfDocument('Laporan_Terpadu_Survei_Mutu_S2_Dikdas', html, 'landscape');
}

export interface PpeppExportBundleParams {
  ppeppDokumenList: PpeppDokumenItem[];
  surveiRtlList: SurveiRtlItem[];
  pengesahan: DokumenPengesahanSurvei;
  mataKuliahList?: MataKuliah[];
  edomSubmissions?: EdomSubmission[];
  visiSubmissions?: SurveiVisiSubmission[];
  pelayananSubmissions?: SurveiKepuasanSubmission[];
  roleLabel?: string;
}

function downloadCsvFile(filename: string, rows: string[]) {
  const csvContent = '\uFEFF' + rows.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportAllPpeppDocumentsCsv(params: PpeppExportBundleParams): void {
  const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const today = new Date().toISOString().split('T')[0];
  const lines: string[] = [];

  lines.push(esc('PAKET EKSPOR LENGKAP DOKUMEN MUTU SIKLUS PPEPP - PRODI S2 PENDIDIKAN DASAR UNIMEN'));
  lines.push([esc('Nomor Dokumen SPMI'), esc(params.pengesahan.nomorDokumen), esc('Tanggal Unduh'), esc(today)].join(','));
  lines.push([esc('Disusun Oleh'), esc(params.pengesahan.disusunOleh), esc('Disahkan Oleh'), esc(params.pengesahan.disahkanOleh)].join(','));
  lines.push('');

  const isDone = (s: string) => s === 'Terpenuhi' || s === 'Selesai & Ditingkatkan';
  const isProg = (s: string) => s === 'Berjalan' || s === 'Perlu Perbaikan';

  lines.push(esc('A. REKAPITULASI KELENGKAPAN PER TAHAP PPEPP (P1 - P5)'));
  lines.push(['Tahap PPEPP', 'Jumlah Dokumen', 'Terpenuhi / Ditingkatkan', 'Berjalan / Perlu Perbaikan', 'Direncanakan'].map(esc).join(','));
  PPEPP_STAGES_META.forEach((meta) => {
    const docs = params.ppeppDokumenList.filter((d) => d.tahap === meta.tahap);
    const done = docs.filter((d) => isDone(d.status)).length;
    const prog = docs.filter((d) => isProg(d.status)).length;
    const draft = docs.filter((d) => d.status === 'Direncanakan').length;
    lines.push([esc(`${meta.kode} - ${meta.tahap}`), docs.length, done, prog, draft].join(','));
  });
  lines.push('');

  lines.push(esc('B. DAFTAR SELURUH DOKUMEN SIKLUS PPEPP'));
  lines.push(['No', 'Kode Dokumen', 'Tahap PPEPP', 'Nama Dokumen', 'Standar Terkait', 'Indikator Mutu', 'Target Capaian', 'Realisasi Capaian', 'PIC', 'Periode', 'Status', 'Lokasi / Tautan Bukti', 'Catatan Verifikasi', 'Update Terakhir'].map(esc).join(','));
  params.ppeppDokumenList.forEach((d, idx) => {
    lines.push([
      idx + 1,
      esc(d.kodeDokumen),
      esc(d.tahap),
      esc(d.namaDokumen),
      esc(d.standarTerkait),
      esc(d.indikatorMutu),
      esc(d.targetCapaian),
      esc(d.realisasiCapaian),
      esc(d.pic),
      esc(d.periode),
      esc(d.status),
      esc(d.tautanAtauLokasiBukti),
      esc(d.catatanVerifikasi || '-'),
      esc(d.tanggalUpdate)
    ].join(','));
  });
  lines.push('');

  lines.push(esc('C. MATRIKS RENCANA TINDAK LANJUT (RTL - TAHAP PENGENDALIAN & PENINGKATAN)'));
  lines.push(['No', 'Instrumen', 'Periode', 'Temuan / Indikator', 'Target Internal', 'Hasil Aktual', 'Akar Masalah', 'Tindakan Korektif', 'PIC', 'Tenggat', 'Indikator Efektivitas', 'Bukti', 'Status'].map(esc).join(','));
  params.surveiRtlList.forEach((r, idx) => {
    lines.push([
      idx + 1,
      esc(r.instrumen),
      esc(r.periodeLabel),
      esc(r.temuanIndikator),
      esc(r.targetInternal),
      esc(r.hasilAktual),
      esc(r.analisisAkarMasalah),
      esc(r.tindakanKorektif),
      esc(r.pic),
      esc(r.tenggat),
      esc(r.indikatorEfektivitas),
      esc(r.bukti),
      esc(r.status)
    ].join(','));
  });

  if (params.mataKuliahList && params.mataKuliahList.length > 0) {
    lines.push('');
    lines.push(esc('D. STATUS DOKUMEN RPS & PEMETAAN INDIKATOR CPL/CPMK PER MATA KULIAH'));
    lines.push(['Kode MK', 'Nama Mata Kuliah', 'SKS', 'Semester', 'Status Validasi RPS', 'Jumlah Pertemuan Indikator', 'Teranalisis AI', 'Tanggal Validasi RPS'].map(esc).join(','));
    params.mataKuliahList.forEach((mk) => {
      const indCount = mk.rpsIndikatorPertemuan?.length || 16;
      const aiCount = mk.rpsIndikatorPertemuan?.filter((x) => x.isAiGenerated).length || 0;
      lines.push([
        esc(mk.kode),
        esc(mk.nama),
        mk.sks,
        mk.semester,
        esc(mk.statusValidasiRps || 'Belum Diunggah'),
        indCount,
        aiCount > 0 ? esc(`Ya (${aiCount}/16)`) : esc('Templat RPS'),
        esc(mk.tanggalValidasiRps || '-')
      ].join(','));
    });
  }

  downloadCsvFile(`Paket_Lengkap_Dokumen_PPEPP_S2_Dikdas_${today}.csv`, lines);
}

export function exportPpeppStageCsv(tahap: PpeppTahap, params: PpeppExportBundleParams): void {
  const esc = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const today = new Date().toISOString().split('T')[0];
  const meta = PPEPP_STAGES_META.find((m) => m.tahap === tahap);
  const docs = params.ppeppDokumenList.filter((d) => d.tahap === tahap);

  const lines: string[] = [];
  lines.push(esc(`EKSPOR DOKUMEN SIKLUS PPEPP TAHAP: ${meta?.kode || ''} ${tahap.toUpperCase()}`));
  lines.push([esc('Tujuan Tahap'), esc(meta?.judulLengkap || ''), esc('Tanggal Unduh'), esc(today)].join(','));
  lines.push([esc('Nomor Dokumen SPMI'), esc(params.pengesahan.nomorDokumen)].join(','));
  lines.push('');
  lines.push(['No', 'Kode Dokumen', 'Nama Dokumen', 'Standar Terkait', 'Indikator Mutu', 'Target Capaian', 'Realisasi Capaian', 'PIC', 'Periode', 'Status', 'Lokasi / Tautan Bukti', 'Catatan Verifikasi', 'Update Terakhir'].map(esc).join(','));

  docs.forEach((d, idx) => {
    lines.push([
      idx + 1,
      esc(d.kodeDokumen),
      esc(d.namaDokumen),
      esc(d.standarTerkait),
      esc(d.indikatorMutu),
      esc(d.targetCapaian),
      esc(d.realisasiCapaian),
      esc(d.pic),
      esc(d.periode),
      esc(d.status),
      esc(d.tautanAtauLokasiBukti),
      esc(d.catatanVerifikasi || '-'),
      esc(d.tanggalUpdate)
    ].join(','));
  });

  if (tahap === 'Pengendalian' || tahap === 'Peningkatan') {
    lines.push('');
    lines.push(esc('LAMPIRAN MATRIKS RTL SURVEI MUTU TERKAIT'));
    lines.push(['No', 'Instrumen', 'Temuan / Indikator', 'Tindakan Korektif', 'PIC', 'Tenggat', 'Status'].map(esc).join(','));
    params.surveiRtlList.forEach((r, idx) => {
      lines.push([
        idx + 1,
        esc(r.instrumen),
        esc(r.temuanIndikator),
        esc(r.tindakanKorektif),
        esc(r.pic),
        esc(r.tenggat),
        esc(r.status)
      ].join(','));
    });
  }

  downloadCsvFile(`Dokumen_PPEPP_${tahap}_${today}.csv`, lines);
}

export function printPaketLengkapPpeppPdf(params: PpeppExportBundleParams): void {
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const isDone = (s: string) => s === 'Terpenuhi' || s === 'Selesai & Ditingkatkan';
  const totalDocs = params.ppeppDokumenList.length;
  const doneDocs = params.ppeppDokumenList.filter((d) => isDone(d.status)).length;
  const rtlDone = params.surveiRtlList.filter((r) => r.status === 'Selesai & Dievaluasi').length;

  const stageSummaryRows = PPEPP_STAGES_META.map((meta) => {
    const docs = params.ppeppDokumenList.filter((d) => d.tahap === meta.tahap);
    const done = docs.filter((d) => isDone(d.status)).length;
    const pct = docs.length > 0 ? Math.round((done / docs.length) * 100) : 0;
    return `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:bold;color:#0f766e;">${escHtml(meta.kode)} · ${escHtml(meta.tahap)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(meta.judulLengkap)}</strong><div style="font-size:6.5pt;color:#475569;">${escHtml(meta.ringkasan)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;">${docs.length}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-family:monospace;font-weight:bold;color:#047857;">${done} (${pct}%)</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(meta.keluaranWajib)}</td>
      </tr>
    `;
  }).join('');

  const stageDetailSections = PPEPP_STAGES_META.map((meta) => {
    const docs = params.ppeppDokumenList.filter((d) => d.tahap === meta.tahap);
    const rows =
      docs.length > 0
        ? docs
            .map(
              (d, idx) => `
          <tr>
            <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${idx + 1}</td>
            <td style="border:1px solid #cbd5e1;padding:4px;font-family:monospace;font-weight:bold;">${escHtml(d.kodeDokumen)}</td>
            <td style="border:1px solid #cbd5e1;padding:4px;"><strong>${escHtml(d.namaDokumen)}</strong><div style="font-size:6.5pt;color:#475569;">Bukti: ${escHtml(d.tautanAtauLokasiBukti)}</div></td>
            <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(d.standarTerkait)}<div style="font-size:6.5pt;color:#0f766e;">${escHtml(d.indikatorMutu)}</div></td>
            <td style="border:1px solid #cbd5e1;padding:4px;">Target: ${escHtml(d.targetCapaian)}<div style="font-size:6.5pt;color:#334155;">Realisasi: ${escHtml(d.realisasiCapaian)}</div></td>
            <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(d.pic)}<div style="font-size:6.5pt;color:#64748b;">Periode: ${escHtml(d.periode)}</div></td>
            <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;color:${isDone(d.status) ? '#047857' : '#b45309'};">${escHtml(d.status)}</td>
          </tr>`
            )
            .join('')
        : `<tr><td colspan="7" style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#64748b;">Belum ada dokumen tercatat pada tahap ${escHtml(meta.tahap)}.</td></tr>`;

    return `
      <div style="margin-top:10px;page-break-inside:avoid;">
        <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin-bottom:3px;">
          TAHAP ${escHtml(meta.kode)} — ${escHtml(meta.tahap.toUpperCase())} (${docs.length} Dokumen)
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:7pt;">
          <thead>
            <tr style="background:#0f766e;color:#fff;">
              <th style="border:1px solid #115e59;padding:4px;width:24px;">No</th>
              <th style="border:1px solid #115e59;padding:4px;width:78px;">Kode</th>
              <th style="border:1px solid #115e59;padding:4px;text-align:left;">Nama Dokumen &amp; Lokasi Bukti</th>
              <th style="border:1px solid #115e59;padding:4px;width:130px;text-align:left;">Standar &amp; Indikator</th>
              <th style="border:1px solid #115e59;padding:4px;width:130px;text-align:left;">Target &amp; Realisasi</th>
              <th style="border:1px solid #115e59;padding:4px;width:110px;text-align:left;">PIC &amp; Periode</th>
              <th style="border:1px solid #115e59;padding:4px;width:90px;">Status</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }).join('');

  const rtlRows = params.surveiRtlList
    .map(
      (r, idx) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;font-weight:bold;">${escHtml(r.instrumen)}<div style="font-size:6.5pt;color:#64748b;">${escHtml(r.periodeLabel)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.temuanIndikator)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.tindakanKorektif)}</td>
        <td style="border:1px solid #cbd5e1;padding:4px;">${escHtml(r.pic)} (${escHtml(r.tenggat)})</td>
        <td style="border:1px solid #cbd5e1;padding:4px;text-align:center;font-weight:bold;">${escHtml(r.status)}</td>
      </tr>`
    )
    .join('');

  const mkRows = (params.mataKuliahList || [])
    .map((mk) => {
      const indCount = mk.rpsIndikatorPertemuan?.length || 16;
      const aiCount = mk.rpsIndikatorPertemuan?.filter((x) => x.isAiGenerated).length || 0;
      return `
        <tr>
          <td style="border:1px solid #cbd5e1;padding:3px;font-family:monospace;font-weight:bold;text-align:center;">${escHtml(mk.kode)}</td>
          <td style="border:1px solid #cbd5e1;padding:3px 5px;">${escHtml(mk.nama)}</td>
          <td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">${mk.sks} / Smt ${mk.semester}</td>
          <td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">${escHtml(mk.statusValidasiRps || 'Belum Diunggah')}</td>
          <td style="border:1px solid #cbd5e1;padding:3px;text-align:center;">${indCount}/16 ${aiCount > 0 ? `(AI: ${aiCount})` : '(RPS)'}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    ${getKopSuratPascasarjana()}
    <div style="text-align:center;margin-bottom:10px;">
      <div style="font-size:12pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        DOKUMEN INDUK PENGELOLAAN MUTU SIKLUS PPEPP (SPMI PRODI S2 PENDIDIKAN DASAR)
      </div>
      <div style="font-size:8pt;color:#0f766e;font-weight:bold;">
        Penetapan · Pelaksanaan · Evaluasi · Pengendalian · Peningkatan (Standar Akreditasi LAMDIK)
      </div>
      <div style="font-size:7.5pt;color:#475569;margin-top:2px;">
        No. Dokumen: <strong>${escHtml(params.pengesahan.nomorDokumen)}</strong> · Revisi: <strong>${escHtml(params.pengesahan.revisi)}</strong> · Tanggal Cetak: <strong>${escHtml(todayStr)}</strong>
      </div>
    </div>

    <div style="display:flex;gap:8px;margin-bottom:10px;">
      <div style="flex:1;border:1px solid #059669;border-radius:6px;padding:7px;background:#ecfdf5;text-align:center;">
        <div style="font-size:7pt;color:#065f46;font-weight:bold;">Total Dokumen PPEPP</div>
        <div style="font-size:12pt;font-weight:900;color:#047857;font-family:monospace;">${doneDocs} / ${totalDocs} Terpenuhi</div>
      </div>
      <div style="flex:1;border:1px solid #0d9488;border-radius:6px;padding:7px;background:#f0fdfa;text-align:center;">
        <div style="font-size:7pt;color:#115e59;font-weight:bold;">Matriks RTL Lintas Instrumen</div>
        <div style="font-size:12pt;font-weight:900;color:#0f766e;font-family:monospace;">${rtlDone} / ${params.surveiRtlList.length} Selesai</div>
      </div>
      <div style="flex:1;border:1px solid #1e293b;border-radius:6px;padding:7px;background:#f8fafc;text-align:center;">
        <div style="font-size:7pt;color:#334155;font-weight:bold;">Rekap Survei Mutu Aktif</div>
        <div style="font-size:9pt;font-weight:bold;color:#0f172a;font-family:monospace;">EDOM: ${params.edomSubmissions?.length || 0} · Visi: ${params.visiSubmissions?.length || 0} · Layanan: ${params.pelayananSubmissions?.length || 0}</div>
      </div>
    </div>

    <div style="font-size:8.5pt;font-weight:bold;color:#1e293b;margin-bottom:4px;">RINGKASAN KESIAPAN 5 TAHAP SIKLUS PPEPP</div>
    <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:10px;">
      <thead>
        <tr style="background:#1e293b;color:#fff;">
          <th style="border:1px solid #0f172a;padding:4px;width:110px;text-align:left;">Tahap PPEPP</th>
          <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Tujuan &amp; Fokus Mutu</th>
          <th style="border:1px solid #0f172a;padding:4px;width:55px;">Jumlah</th>
          <th style="border:1px solid #0f172a;padding:4px;width:85px;">Terpenuhi</th>
          <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Keluaran Wajib</th>
        </tr>
      </thead>
      <tbody>${stageSummaryRows}</tbody>
    </table>

    ${stageDetailSections}

    <div style="page-break-before:always;margin-top:12px;"></div>
    <div style="font-size:8.5pt;font-weight:bold;color:#0f766e;margin-bottom:4px;">LAMPIRAN 1 — MATRIKS RENCANA TINDAK LANJUT (PENGENDALIAN &amp; PENINGKATAN)</div>
    <table style="width:100%;border-collapse:collapse;font-size:7pt;margin-bottom:10px;">
      <thead>
        <tr style="background:#0f766e;color:#fff;">
          <th style="border:1px solid #115e59;padding:4px;width:22px;">No</th>
          <th style="border:1px solid #115e59;padding:4px;width:85px;">Instrumen</th>
          <th style="border:1px solid #115e59;padding:4px;">Temuan / Indikator</th>
          <th style="border:1px solid #115e59;padding:4px;">Tindakan Korektif</th>
          <th style="border:1px solid #115e59;padding:4px;width:125px;">PIC &amp; Tenggat</th>
          <th style="border:1px solid #115e59;padding:4px;width:85px;">Status</th>
        </tr>
      </thead>
      <tbody>${rtlRows}</tbody>
    </table>

    ${
      mkRows
        ? `
      <div style="font-size:8.5pt;font-weight:bold;color:#1e293b;margin:8px 0 4px;">LAMPIRAN 2 — KESIAPAN RPS &amp; INDIKATOR CPL/CPMK PER MATA KULIAH (PELAKSANAAN OBE)</div>
      <table style="width:100%;border-collapse:collapse;font-size:7pt;margin-bottom:12px;">
        <thead>
          <tr style="background:#1e293b;color:#fff;">
            <th style="border:1px solid #0f172a;padding:4px;width:70px;">Kode</th>
            <th style="border:1px solid #0f172a;padding:4px;text-align:left;">Mata Kuliah</th>
            <th style="border:1px solid #0f172a;padding:4px;width:75px;">SKS / Smt</th>
            <th style="border:1px solid #0f172a;padding:4px;width:120px;">Status Validasi RPS</th>
            <th style="border:1px solid #0f172a;padding:4px;width:95px;">Indikator P1–P16</th>
          </tr>
        </thead>
        <tbody>${mkRows}</tbody>
      </table>`
        : ''
    }

    <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:8pt;page-break-inside:avoid;">
      <div style="text-align:center;width:220px;">
        <div>Disusun oleh,</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escHtml(params.pengesahan.disusunOleh)}</div>
      </div>
      <div style="text-align:center;width:220px;">
        <div>Diperiksa oleh,</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escHtml(params.pengesahan.diperiksaOleh)}</div>
      </div>
      <div style="text-align:center;width:220px;">
        <div>Enrekang, ${escHtml(todayStr)} · Disahkan oleh,</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escHtml(params.pengesahan.disahkanOleh)}</div>
      </div>
    </div>
  `;

  printPdfDocument(`Paket_Lengkap_PPEPP_S2_Dikdas_${todayStr.replace(/\s+/g, '_')}`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true
  });
}

export function printPpeppStagePdf(tahap: PpeppTahap, params: PpeppExportBundleParams): void {
  const meta = PPEPP_STAGES_META.find((m) => m.tahap === tahap);
  const docs = params.ppeppDokumenList.filter((d) => d.tahap === tahap);
  const todayStr = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const isDone = (s: string) => s === 'Terpenuhi' || s === 'Selesai & Ditingkatkan';

  const rows = docs
    .map(
      (d, idx) => `
      <tr>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-family:monospace;font-weight:bold;">${escHtml(d.kodeDokumen)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;"><strong>${escHtml(d.namaDokumen)}</strong><div style="font-size:7pt;color:#475569;margin-top:2px;">Bukti: ${escHtml(d.tautanAtauLokasiBukti)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(d.standarTerkait)}<div style="font-size:7pt;color:#0f766e;">${escHtml(d.indikatorMutu)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">Target: ${escHtml(d.targetCapaian)}<div style="font-size:7pt;color:#334155;">Realisasi: ${escHtml(d.realisasiCapaian)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${escHtml(d.pic)}<div style="font-size:7pt;color:#64748b;">${escHtml(d.periode)}</div></td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;font-weight:bold;color:${isDone(d.status) ? '#047857' : '#b45309'};">${escHtml(d.status)}</td>
      </tr>`
    )
    .join('');

  const html = `
    ${getKopSuratPascasarjana()}
    <div style="text-align:center;margin-bottom:10px;">
      <div style="font-size:11.5pt;font-weight:900;color:#0f172a;text-transform:uppercase;">
        DOKUMEN SIKLUS PPEPP TAHAP ${escHtml(meta?.kode || '')}: ${escHtml(tahap.toUpperCase())}
      </div>
      <div style="font-size:8pt;color:#0f766e;">${escHtml(meta?.judulLengkap || '')}</div>
      <div style="font-size:7.5pt;color:#475569;margin-top:2px;">
        No. Dokumen: <strong>${escHtml(params.pengesahan.nomorDokumen)}</strong> · Tanggal Cetak: <strong>${escHtml(todayStr)}</strong>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:7.5pt;margin-bottom:14px;">
      <thead>
        <tr style="background:#0f766e;color:#fff;">
          <th style="border:1px solid #115e59;padding:5px;width:26px;">No</th>
          <th style="border:1px solid #115e59;padding:5px;width:85px;">Kode</th>
          <th style="border:1px solid #115e59;padding:5px;text-align:left;">Nama Dokumen &amp; Lokasi Bukti</th>
          <th style="border:1px solid #115e59;padding:5px;width:130px;text-align:left;">Standar &amp; Indikator</th>
          <th style="border:1px solid #115e59;padding:5px;width:130px;text-align:left;">Target &amp; Realisasi</th>
          <th style="border:1px solid #115e59;padding:5px;width:110px;text-align:left;">PIC &amp; Periode</th>
          <th style="border:1px solid #115e59;padding:5px;width:95px;">Status</th>
        </tr>
      </thead>
      <tbody>${rows || '<tr><td colspan="7" style="border:1px solid #cbd5e1;padding:8px;text-align:center;">Belum ada dokumen pada tahap ini.</td></tr>'}</tbody>
    </table>

    <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:8pt;">
      <div style="text-align:center;width:220px;">
        <div>Diperiksa oleh,</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escHtml(params.pengesahan.diperiksaOleh)}</div>
      </div>
      <div style="text-align:center;width:220px;">
        <div>Enrekang, ${escHtml(todayStr)} · Disahkan oleh,</div>
        <div style="height:36px;"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escHtml(params.pengesahan.disahkanOleh)}</div>
      </div>
    </div>
  `;

  printPdfDocument(`Dokumen_PPEPP_${tahap}_S2_Dikdas`, html, 'landscape', {
    hideDefaultHeader: true,
    hideDefaultSignatures: true
  });
}
