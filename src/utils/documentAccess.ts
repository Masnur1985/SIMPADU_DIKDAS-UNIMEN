import { DokumenTugasKuliah, MataKuliah } from '../types';

/**
 * Memastikan dokumen RPS benar-benar telah diunggah oleh dosen pengampu
 * sebelum dapat dilihat, dicetak, atau diunduh oleh user mana pun.
 */
export function isRpsUploadedByDosen(mk?: MataKuliah | null): boolean {
  if (!mk || !mk.rpsFile) return false;
  if (mk.statusValidasiRps === 'Belum Diunggah') return false;

  const hasFileName = Boolean(mk.rpsFile.namaFile && mk.rpsFile.namaFile.trim().length > 0);
  const hasUploader = Boolean(
    mk.rpsFile.diunggahOlehNama && mk.rpsFile.diunggahOlehNama.trim().length > 0
  );
  const hasUploadDate = Boolean(
    mk.rpsFile.tanggalUnggah && mk.rpsFile.tanggalUnggah.trim().length > 0
  );
  const hasPayload = Boolean(
    (mk.rpsFile.fileDataUrl && mk.rpsFile.fileDataUrl.trim().length > 0) ||
      (mk.rpsFile.fileUrl && mk.rpsFile.fileUrl.trim().length > 0) ||
      (mk.rpsFile.tautanRps && mk.rpsFile.tautanRps.trim().length > 0)
  );

  return hasFileName && hasUploader && hasUploadDate && hasPayload;
}

/**
 * Memeriksa apakah record DokumenTugasKuliah memiliki berkas fisik atau tautan nyata yang diunggah dosen.
 */
export function hasInstrumenFilePayload(doc?: DokumenTugasKuliah | null): boolean {
  if (!doc) return false;
  const hasFileName = Boolean(doc.namaFile && doc.namaFile.trim().length > 0);
  const hasPayload = Boolean(
    (doc.fileData && doc.fileData.trim().length > 0) ||
      (doc.fileUrl && doc.fileUrl.trim().length > 0) ||
      (doc.tautanEksternal && doc.tautanEksternal.trim().length > 0)
  );
  return hasFileName && hasPayload;
}

/**
 * Memastikan dokumen instrumen soal/penugasan (Individu, Kelompok, UTS, UAS, Proyek, Praktik)
 * telah diunggah dan dipublikasikan ('Aktif') oleh dosen sebelum dapat dilihat/diunduh semua user.
 */
export function isInstrumenSoalUploadedByDosen(
  doc?: DokumenTugasKuliah | null,
  options?: { allowDraftPayload?: boolean }
): boolean {
  if (!doc) return false;
  if (!options?.allowDraftPayload && doc.status === 'Draft') return false;

  const hasDosenMeta = Boolean(
    doc.dosenId &&
      doc.dosenId.trim().length > 0 &&
      doc.dosenNama &&
      doc.dosenNama.trim().length > 0 &&
      doc.tanggalUnggah &&
      doc.tanggalUnggah.trim().length > 0
  );

  return hasDosenMeta && hasInstrumenFilePayload(doc);
}

/**
 * Mengunduh berkas DataURL yang diunggah langsung oleh dosen apabila tersedia.
 */
export function downloadDataUrlFile(dataUrl: string, fileName: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
