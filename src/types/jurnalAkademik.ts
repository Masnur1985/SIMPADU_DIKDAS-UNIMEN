export type TipeNaskahJurnal = 'Draft Tesis' | 'Artikel Jurnal Ilmiah';

export type StatusReviewJurnal =
  | 'Draf Pribadi'
  | 'Diajukan Review Pembimbing'
  | 'Dalam Penelaahan'
  | 'Perlu Revisi'
  | 'Disetujui Pembimbing'
  | 'Siap Publikasi / Ujian';

export type FrekuensiUnggahBerkala = 'Mingguan' | 'Dua Mingguan' | 'Per Bab / Tonggak';

export interface JurnalVersionSnapshot {
  id: string;
  versionTag: string; // misal: "v1.0", "v1.1", "v2.0"
  commitHash: string; // misal: "7f4a92c"
  uploadedAt: string; // ISO string
  tanggalLabel: string; // YYYY-MM-DD
  waktuLabel: string; // HH:mm WITA
  authorId: string;
  authorNama: string;
  authorRole: 'mahasiswa' | 'dosen';
  tahap: string;
  namaFile: string;
  ukuranFile: string;
  fileDataUrl?: string;
  tautanEksternal?: string;
  ringkasanPerubahan: string;
  kontenRingkasan: string; // Snapshot teks/abstrak/bagian inti untuk perbandingan versi (diff)
  jumlahKata: number;
  jumlahHalaman: number;
  persenKemiripanTurnitin?: number;
  statusSaatUnggah: StatusReviewJurnal;
  catatanReviewer?: string;
  reviewerId?: string;
  reviewerNama?: string;
  tanggalReview?: string;
  parentVersionId?: string;
}

export interface JurnalKomentar {
  id: string;
  versionTag: string;
  penulisId: string;
  penulisNama: string;
  penulisRole: 'mahasiswa' | 'dosen';
  pesan: string;
  tanggal: string;
  waktu: string;
}

export interface JurnalAkademikManuscript {
  id: string;
  pemilikId: string;
  pemilikNama: string;
  pemilikRole: 'mahasiswa' | 'dosen';
  pemilikIdentitas: string; // NIM atau NIDN
  angkatan?: string;
  konsentrasi?: string;
  tipeNaskah: TipeNaskahJurnal;
  judul: string;
  abstrakSingkat: string;
  targetJurnalAtauTahap: string;
  pembimbingIds: string[];
  pembimbingNames: string[];
  currentVersionId: string;
  currentVersionTag: string;
  statusTerakhir: StatusReviewJurnal;
  frekuensiUnggahBerkala: FrekuensiUnggahBerkala;
  createdAt: string;
  updatedAt: string;
  versions: JurnalVersionSnapshot[];
  komentarList: JurnalKomentar[];
}
