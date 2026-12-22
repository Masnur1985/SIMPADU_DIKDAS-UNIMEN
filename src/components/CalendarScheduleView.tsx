import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ExternalLink,
  Download,
  Bell,
  CheckCircle2,
  BookOpen,
  Award,
  Sparkles
} from 'lucide-react';
import { downloadIcsFile, generateIcsSchedule, getGoogleCalendarLink } from '../utils/calendar';

export const CalendarScheduleView: React.FC = () => {
  const {
    activeCourse,
    pertemuanList,
    tesisList,
    addNotification,
  } = useApp();

  const [notificationStatus, setNotificationStatus] = useState<string>('idle');

  const handleDownloadAllIcs = () => {
    const icsData = generateIcsSchedule(activeCourse.nama, activeCourse.kode, pertemuanList);
    downloadIcsFile(`Jadwal_Perkuliahan_${activeCourse.kode}_UNIMEN.ics`, icsData);
  };

  const handleTestPushNotification = async () => {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification('Pengingat Kuliah SIMPRODI S2 PENDAS', {
          body: 'Pertemuan rutin MKPKP011301 dimulai pukul 08:00 WITA di Ruang Pascasarjana 201.',
          icon: '/favicon.ico',
        });
        setNotificationStatus('granted');
      } else if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          new Notification('Pengingat Kuliah SIMPRODI S2 PENDAS', {
            body: 'Pengingat otomatis aktif! Jadwal perkuliahan telah disinkronkan.',
          });
          setNotificationStatus('granted');
        }
      }
    }

    addNotification(
      'Push Notification Disimulasikan',
      'Pengingat jadwal kuliah dan tenggat tugas telah disinkronkan ke perangkat aktif.',
      'reminder'
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-emerald-600" />
            Integrasi Jadwal & Kalender Pribadi
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Sinkronkan 16 pertemuan kuliah & tenggat tugas ke Google Calendar, Apple iCal, dan Android
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadAllIcs}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow"
          >
            <Download className="w-4 h-4" />
            Unduh Semua Jadwal (.ics)
          </button>
          <button
            onClick={handleTestPushNotification}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 hover:bg-blue-100 text-xs font-bold transition border border-blue-200 dark:border-blue-800"
          >
            <Bell className="w-4 h-4 text-blue-600" />
            Aktifkan Push Pengingat
          </button>
        </div>
      </div>

      {/* Synchronized Events Feed */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pertemuanList.map((p) => {
          const isDone = p.status === 'Selesai';
          const isOngoing = p.status === 'Sedang Berlangsung';
          const gcalUrl = getGoogleCalendarLink(p, activeCourse.nama, activeCourse.kode);

          return (
            <div
              key={p.nomorPertemuan}
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                isOngoing
                  ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20 shadow-md ring-2 ring-amber-400/20'
                  : isDone
                  ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    P{p.nomorPertemuan} • {activeCourse.kode}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isDone
                        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        : isOngoing
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-2.5 line-clamp-2">
                  {p.topik}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                  Sub-topik: {p.subTopik}
                </p>

                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{p.tanggal} • {p.waktuMulai} - {p.waktuSelesai} WITA</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    <span className="truncate">{p.ruang} ({p.metode})</span>
                  </div>
                </div>
              </div>

              {/* Action sync to Google Cal */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[10px] font-mono text-slate-400">
                  PIN: <strong>{p.kodePresensi}</strong>
                </span>

                <a
                  href={gcalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline"
                >
                  <ExternalLink className="w-3 h-3" />
                  + Google Calendar
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
