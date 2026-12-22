import { UserRole } from './index';

export type AuditCategory =
  | 'Dokumen Akreditasi'
  | 'Penilaian & Nilai'
  | 'RPS & Asesmen OBE'
  | 'Jurnal & Tugas Akhir'
  | 'Master Data & Akun'
  | 'Kurikulum & Perkuliahan'
  | 'Keamanan & Sinkronisasi';

export type AuditActionType =
  | 'CREATE'
  | 'UPLOAD'
  | 'UPDATE'
  | 'GRADE_CHANGE'
  | 'VERIFY'
  | 'DELETE'
  | 'SYNC'
  | 'SECURITY'
  | 'RESTORE';

export type AuditSeverity = 'normal' | 'penting' | 'kritis';

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  tanggalLabel: string;
  waktuLabel: string;
  kategori: AuditCategory;
  aksi: AuditActionType;
  tingkat: AuditSeverity;
  judul: string;
  deskripsi: string;
  entitasTipe: string;
  entitasId: string;
  entitasNama: string;
  aktorId: string;
  aktorNama: string;
  aktorRole: UserRole | 'system';
  nilaiSebelum?: string;
  nilaiSesudah?: string;
  metadataRingkas?: string;
  checksumIntegritas: string;
}
