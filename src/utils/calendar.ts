import { PertemuanKuliah } from '../types';

export function generateIcsSchedule(courseName: string, courseCode: string, pertemuanList: PertemuanKuliah[]): string {
  const pad = (n: number) => (n < 10 ? '0' + n : n.toString());
  
  const formatDateToIcs = (dateStr: string, timeStr: string) => {
    // dateStr format: YYYY-MM-DD, timeStr: HH:mm
    const date = new Date(`${dateStr}T${timeStr}:00`);
    const year = date.getUTCFullYear();
    const month = pad(date.getUTCMonth() + 1);
    const day = pad(date.getUTCDate());
    const hours = pad(date.getUTCHours());
    const minutes = pad(date.getUTCMinutes());
    const seconds = pad(date.getUTCSeconds());
    return `${year}${month}${day}T${hours}${minutes}${seconds}Z`;
  };

  const now = new Date();
  const dtStamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;

  let icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SIMPRODI S2 PENDIDIKAN DASAR UNIMEN//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${courseCode} - ${courseName}`,
    'X-WR-TIMEZONE:Asia/Makassar',
  ];

  pertemuanList.forEach((p) => {
    const startIso = formatDateToIcs(p.tanggal, p.waktuMulai);
    const endIso = formatDateToIcs(p.tanggal, p.waktuSelesai);
    const uid = `pds-${p.nomorPertemuan}-${p.tanggal.replace(/-/g, '')}@unimen.ac.id`;

    icsContent.push(
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${startIso}`,
      `DTEND:${endIso}`,
      `SUMMARY:[${courseCode}] Pertemuan ${p.nomorPertemuan}: ${p.topik}`,
      `DESCRIPTION:Mata Kuliah: ${courseName}\\nSub Topik: ${p.subTopik}\\nMetode: ${p.metode}\\nKode Presensi: ${p.kodePresensi}`,
      `LOCATION:${p.ruang}, Pascasarjana Universitas Muhammadiyah Enrekang`,
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'TRIGGER:-PT30M',
      'ACTION:DISPLAY',
      `DESCRIPTION:Pengingat: Kuliah ${courseCode} Pertemuan ${p.nomorPertemuan} dalam 30 menit`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  icsContent.push('END:VCALENDAR');
  return icsContent.join('\r\n');
}

export function downloadIcsFile(filename: string, icsData: string) {
  const blob = new Blob([icsData], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a');
  link.href = window.URL.createObjectURL(blob);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function getGoogleCalendarLink(p: PertemuanKuliah, courseName: string, courseCode: string): string {
  // YYYYMMDDTHHmmss / YYYYMMDDTHHmmss
  const cleanDate = p.tanggal.replace(/-/g, '');
  const cleanStart = p.waktuMulai.replace(/:/g, '') + '00';
  const cleanEnd = p.waktuSelesai.replace(/:/g, '') + '00';

  const title = encodeURIComponent(`[${courseCode}] Pertemuan ${p.nomorPertemuan}: ${p.topik}`);
  const details = encodeURIComponent(
    `Mata Kuliah: ${courseName}\nSub-Topik: ${p.subTopik}\nMetode: ${p.metode}\nKode Presensi: ${p.kodePresensi}\nProgram Studi S2 Pendidikan Dasar UNIMEN`
  );
  const location = encodeURIComponent(`${p.ruang}, Pascasarjana Universitas Muhammadiyah Enrekang`);
  const dates = `${cleanDate}T${cleanStart}/${cleanDate}T${cleanEnd}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`;
}
